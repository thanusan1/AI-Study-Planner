import { GoogleGenAI } from "@google/genai";
import { createClient } from "@supabase/supabase-js";
import {
  AI_MESSAGES,
  AIRequestError,
  ProviderFailure,
  handleAIRequest,
  isQuotaExhausted,
  parseRetryAfter,
} from "../_shared/ai-reliability.js";

const JSON_BODY_LIMIT = 30 * 1024 * 1024;
const ATTACHMENT_LIMIT = 20 * 1024 * 1024;
const SYSTEM_PROMPT_LIMIT = 20_000;

const readInteger = (
  name: string,
  fallback: number,
  minimum: number,
  maximum: number,
): number => {
  const raw = Deno.env.get(name);
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < minimum || value > maximum) {
    throw new Error(`Invalid server configuration: ${name}`);
  }
  return value;
};

const requiredEnv = (name: string): string => {
  const value = Deno.env.get(name)?.trim();
  if (!value) throw new Error(`Missing server configuration: ${name}`);
  return value;
};

const readConfig = () => ({
  maxRetries: readInteger("AI_MAX_RETRIES", 1, 0, 5),
  requestTimeoutMs: readInteger("AI_REQUEST_TIMEOUT_MS", 30_000, 1_000, 120_000),
  rateLimitPerMinute: readInteger("AI_RATE_LIMIT_PER_MINUTE", 5, 1, 10_000),
  rateLimitPerDay: readInteger("AI_RATE_LIMIT_PER_DAY", 50, 1, 1_000_000),
  maxMessageLength: readInteger("AI_MAX_MESSAGE_LENGTH", 8_000, 1, 100_000),
  maxSystemPromptLength: SYSTEM_PROMPT_LIMIT,
  maxAttachmentBytes: ATTACHMENT_LIMIT,
  maxBodyBytes: JSON_BODY_LIMIT,
  maxRetryDelayMs: 10_000,
});

function validateProviderConfig(): void {
  if (
    !Deno.env.get("GEMINI_API_KEY")?.trim() ||
    !Deno.env.get("GEMINI_MODEL")?.trim()
  ) {
    throw new Error("Gemini provider configuration is incomplete.");
  }
  if (
    Deno.env.get("OPENROUTER_API_KEY")?.trim() &&
    !Deno.env.get("OPENROUTER_FALLBACK_MODEL")?.trim()
  ) {
    throw new Error("OpenRouter provider configuration is incomplete.");
  }
}

const systemPromptFallback =
  "You are ZicZo AI, a helpful study assistant. Answer clearly and accurately.";

function providerFailureFromResponse(
  status: number,
  body: unknown,
  retryAfterMs: number,
): ProviderFailure {
  const details =
    body && typeof body === "object" && "error" in body
      ? (body as { error?: { message?: unknown; details?: unknown } }).error
      : undefined;
  const message =
    typeof details?.message === "string" ? details.message : "";
  const quotaDetails = {
    message,
    details: details?.details,
  };
  return new ProviderFailure({
    status,
    message: JSON.stringify(quotaDetails),
    retryAfterMs,
    quotaExhausted: status === 429 && isQuotaExhausted(quotaDetails),
  });
}

function createGeminiProvider() {
  return async (
    payload: {
      prompt: string;
      systemPrompt?: string;
      attachment?: { data: string; mimeType: string };
    },
    options: { signal: AbortSignal; timeoutMs: number },
  ): Promise<string> => {
    const apiKey = Deno.env.get("GEMINI_API_KEY")?.trim();
    const model = Deno.env.get("GEMINI_MODEL")?.trim();
    if (!apiKey || !model) {
      throw new AIRequestError(
        "configuration",
        500,
        AI_MESSAGES.unexpected,
      );
    }

    let responseDetails:
      | { status: number; body: unknown; retryAfterMs: number }
      | undefined;
    let networkFailure = false;
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        retryOptions: { attempts: 1 },
        timeout: options.timeoutMs,
        fetch: async (input: RequestInfo | URL, init?: RequestInit) => {
          try {
            const response = await fetch(input, init);
            responseDetails = {
              status: response.status,
              body: response.ok
                ? undefined
                : await response.clone().json().catch(() => undefined),
              retryAfterMs: parseRetryAfter(
                response.headers.get("retry-after"),
              ),
            };
            return response;
          } catch (error) {
            networkFailure = true;
            throw error;
          }
        },
      },
    });

    const parts: Array<{
      text?: string;
      inlineData?: { mimeType: string; data: string };
    }> = [
      { text: payload.prompt },
    ];
    if (payload.attachment) {
      parts.unshift({
        inlineData: {
          mimeType: payload.attachment.mimeType,
          data: payload.attachment.data,
        },
      });
    }

    try {
      const response = await ai.models.generateContent({
        model,
        contents: [{ role: "user", parts }],
        config: {
          systemInstruction: payload.systemPrompt || systemPromptFallback,
          temperature: 0.7,
          abortSignal: options.signal,
        },
      });
      if (typeof response.text !== "string" || !response.text.trim()) {
        throw new ProviderFailure({
          status: 502,
          reason: "invalid_response",
        });
      }
      return response.text;
    } catch (error) {
      if (error instanceof AIRequestError || error instanceof ProviderFailure) {
        throw error;
      }
      if (networkFailure) {
        throw new ProviderFailure({ reason: "network" });
      }
      const status = Number((error as { status?: unknown })?.status) || 0;
      if (responseDetails) {
        throw providerFailureFromResponse(
          responseDetails.status || status,
          responseDetails.body,
          responseDetails.retryAfterMs,
        );
      }
      throw new ProviderFailure({
        status,
        reason: status ? "http" : "network",
      });
    }
  };
}

function decodeBase64Text(data: string): string {
  const binary = atob(data);
  const bytes = Uint8Array.from(binary, (character) =>
    character.charCodeAt(0),
  );
  return new TextDecoder().decode(bytes);
}

function makeOpenRouterContent(payload: {
  prompt: string;
  attachment?: { data: string; mimeType: string };
}) {
  if (!payload.attachment) return payload.prompt;
  const { data, mimeType } = payload.attachment;

  if (mimeType === "text/plain") {
    return `${payload.prompt}\n\nDOCUMENT CONTENT:\n${decodeBase64Text(data)}`;
  }

  const content: Array<Record<string, unknown>> = [
    { type: "text", text: payload.prompt },
  ];
  const dataUrl = `data:${mimeType};base64,${data}`;
  if (mimeType === "application/pdf") {
    content.push({
      type: "file",
      file: { filename: "study-document.pdf", file_data: dataUrl },
    });
  } else {
    content.push({
      type: "image_url",
      image_url: { url: dataUrl },
    });
  }
  return content;
}

function createOpenRouterProvider() {
  return async (
    payload: {
      prompt: string;
      systemPrompt?: string;
      attachment?: { data: string; mimeType: string };
    },
    options: { signal: AbortSignal },
  ): Promise<string> => {
    const apiKey = Deno.env.get("OPENROUTER_API_KEY")?.trim();
    const model = Deno.env.get("OPENROUTER_FALLBACK_MODEL")?.trim();
    if (!apiKey || !model) {
      throw new AIRequestError(
        "configuration",
        500,
        AI_MESSAGES.unexpected,
      );
    }

    let response: Response;
    try {
      response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "X-Title": "ZicZo AI",
        },
        signal: options.signal,
        body: JSON.stringify({
          model,
          messages: [
            {
              role: "system",
              content: payload.systemPrompt || systemPromptFallback,
            },
            { role: "user", content: makeOpenRouterContent(payload) },
          ],
          temperature: 0.7,
          ...(payload.attachment?.mimeType === "application/pdf"
            ? {
                plugins: [
                  {
                    id: "file-parser",
                    pdf: { engine: "cloudflare-ai" },
                  },
                ],
              }
            : {}),
        }),
      });
    } catch (error) {
      if ((error as Error)?.name === "AbortError") throw error;
      throw new ProviderFailure({ reason: "network" });
    }

    const retryAfterMs = parseRetryAfter(
      response.headers.get("retry-after"),
    );
    const body = await response.json().catch(() => undefined);
    const errorBody =
      body && typeof body === "object" && "error" in body
        ? (body as {
            error?: {
              code?: unknown;
              message?: unknown;
              metadata?: Record<string, unknown>;
            };
          }).error
        : undefined;
    const choiceError =
      body &&
      typeof body === "object" &&
      "choices" in body &&
      Array.isArray((body as { choices?: unknown }).choices)
        ? (
            body as {
              choices: Array<{ error?: { code?: unknown; message?: unknown } }>;
            }
          ).choices[0]?.error
        : undefined;
    const providerError = errorBody ?? choiceError;

    if (!response.ok || providerError) {
      const status = Number(providerError?.code) || response.status;
      const metadata =
        errorBody && typeof errorBody.metadata === "object"
          ? errorBody.metadata
          : undefined;
      const quotaDetails = {
        message: providerError?.message,
        metadata,
      };
      throw new ProviderFailure({
        status,
        message: JSON.stringify(quotaDetails),
        retryAfterMs,
        quotaExhausted:
          (status === 429 || status === 402) &&
          isQuotaExhausted(quotaDetails),
        retryable:
          status === 402
            ? metadata?.limit_source === "openrouter_in_flight_budget" &&
              retryAfterMs > 0
            : undefined,
      });
    }

    const content = (
      body as {
        choices?: Array<{ message?: { content?: unknown } }>;
      }
    )?.choices?.[0]?.message?.content;
    const text = Array.isArray(content)
      ? content
          .filter(
            (part): part is { type: string; text: string } =>
              Boolean(
                part &&
                  typeof part === "object" &&
                  "text" in part &&
                  typeof (part as { text?: unknown }).text === "string",
              ),
          )
          .map((part) => part.text)
          .join("")
      : content;
    if (typeof text !== "string" || !text.trim()) {
      throw new ProviderFailure({
        status: 502,
        reason: "invalid_response",
      });
    }
    return text;
  };
}

const jsonClient = (message: string) => {
  return new Response(JSON.stringify({ code: "unexpected", message }), {
    status: 500,
    headers: {
      "Content-Type": "application/json",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers":
        "authorization, apikey, x-client-info, content-type",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "X-Content-Type-Options": "nosniff",
    },
  });
};

Deno.serve(async (request) => {
  try {
    const config = readConfig();
    validateProviderConfig();
    const supabaseUrl = requiredEnv("SUPABASE_URL");
    const supabaseAnonKey = requiredEnv("SUPABASE_ANON_KEY");
    const serviceRoleKey = requiredEnv("SUPABASE_SERVICE_ROLE_KEY");
    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    return await handleAIRequest(request, {
      config,
      authenticate: async (incomingRequest: Request) => {
        const authorization = incomingRequest.headers.get("authorization");
        const match = authorization?.match(/^Bearer\s+(.+)$/i);
        if (!match) return null;

        const userClient = createClient(supabaseUrl, supabaseAnonKey, {
          auth: { autoRefreshToken: false, persistSession: false },
        });
        const {
          data: { user },
          error,
        } = await userClient.auth.getUser(match[1]);
        if (
          error &&
          (error.status === undefined ||
            error.status === 0 ||
          error.status === 408 ||
            error.status >= 429 ||
            error.name === "AuthRetryableFetchError")
        ) {
          throw new Error("Supabase authentication is temporarily unavailable.");
        }
        if (error || !user) return null;
        return { id: user.id };
      },
      consumeLimit: async (
        userId: string,
        perMinute: number,
        perDay: number,
      ) => {
        const { data, error } = await adminClient.rpc(
          "consume_ai_request_limit",
          {
            p_user_id: userId,
            p_per_minute_limit: perMinute,
            p_per_day_limit: perDay,
          },
        );
        if (error) throw new Error("AI rate limit store unavailable.");
        const result = Array.isArray(data) ? data[0] : data;
        if (!result || typeof result.allowed !== "boolean") {
          throw new Error("AI rate limit store returned an invalid result.");
        }
        return {
          allowed: result.allowed,
          retryAfterSeconds: Number(result.retry_after_seconds) || 0,
        };
      },
      generatePrimary: createGeminiProvider(),
      generateFallback: Deno.env.get("OPENROUTER_API_KEY")?.trim()
        ? createOpenRouterProvider()
        : undefined,
      log: (event: string, metadata: Record<string, unknown>) => {
        console.error(event, metadata);
      },
    });
  } catch (error) {
    console.error("AI function setup failed", {
      category: error instanceof Error ? error.name : "internal",
    });
    return jsonClient(AI_MESSAGES.unexpected);
  }
});
