export const AI_MESSAGES = Object.freeze({
  highDemand:
    "ZicZo AI is experiencing high demand right now. Please wait a moment and try again.",
  usageLimit: "You've reached your AI usage limit. Please try again later.",
  unexpected:
    "Something went wrong while generating your response. Please try again.",
  invalidRequest: "Your AI request is invalid or too long. Please review it and try again.",
});

export class AIRequestError extends Error {
  constructor(code, status, message, retryAfterSeconds) {
    super(message);
    this.name = "AIRequestError";
    this.code = code;
    this.status = status;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

/**
 * @typedef {Object} ProviderFailureOptions
 * @property {number} [status]
 * @property {string} [reason]
 * @property {string} [message]
 * @property {number} [retryAfterMs]
 * @property {boolean} [quotaExhausted]
 * @property {boolean} [retryable]
 */

export class ProviderFailure extends Error {
  /** @param {ProviderFailureOptions} [options] */
  constructor(options = {}) {
    const {
      status = 0,
      reason = "http",
      message = "",
      retryAfterMs = 0,
      quotaExhausted = false,
      retryable,
    } = options;
    super(message);
    this.name = "ProviderFailure";
    this.status = status;
    this.reason = reason;
    this.retryAfterMs = retryAfterMs;
    this.quotaExhausted = quotaExhausted;
    this.retryable =
      typeof retryable === "boolean"
        ? retryable
        : reason === "network" ||
          reason === "timeout" ||
          ((status === 408 || status === 429 || status >= 500) &&
            !quotaExhausted);
    this.fallbackEligible =
      this.retryable || (status === 429 && quotaExhausted);
  }
}

export function parseRetryAfter(value, now = Date.now()) {
  if (!value) return 0;

  const seconds = Number(value.trim());
  if (Number.isFinite(seconds) && seconds >= 0) {
    return Math.ceil(seconds * 1000);
  }

  const date = Date.parse(value);
  return Number.isFinite(date) ? Math.max(0, date - now) : 0;
}

export function isQuotaExhausted(details) {
  const text =
    typeof details === "string" ? details : JSON.stringify(details ?? "");
  return /\b(per[_\s-]?day|daily|billing|spend[_\s-]?cap|insufficient[_\s-]?credits|payment required|quota[_\s-]?exhausted|resource[_\s-]?exhausted|hard[_\s-]?limit)\b/i.test(
    text,
  );
}

function assertPayload(payload, config) {
  if (
    !payload ||
    typeof payload !== "object" ||
    Array.isArray(payload) ||
    Object.keys(payload).some(
      (key) => !["prompt", "systemPrompt", "attachment"].includes(key),
    )
  ) {
    throw new AIRequestError("invalid_request", 400, AI_MESSAGES.invalidRequest);
  }

  if (typeof payload.prompt !== "string") {
    throw new AIRequestError("invalid_request", 400, AI_MESSAGES.invalidRequest);
  }

  const prompt = payload.prompt.trim();
  if (
    !prompt ||
    Array.from(prompt).length > config.maxMessageLength
  ) {
    throw new AIRequestError("invalid_request", 400, AI_MESSAGES.invalidRequest);
  }

  let systemPrompt;
  if (payload.systemPrompt !== undefined) {
    if (
      typeof payload.systemPrompt !== "string" ||
      Array.from(payload.systemPrompt).length > config.maxSystemPromptLength
    ) {
      throw new AIRequestError("invalid_request", 400, AI_MESSAGES.invalidRequest);
    }
    systemPrompt = payload.systemPrompt;
  }

  let attachment;
  if (payload.attachment !== undefined) {
    const candidate = payload.attachment;
    if (
      !candidate ||
      typeof candidate !== "object" ||
      Array.isArray(candidate) ||
      Object.keys(candidate).some(
        (key) => !["data", "mimeType"].includes(key),
      ) ||
      typeof candidate.data !== "string" ||
      !candidate.data ||
      typeof candidate.mimeType !== "string" ||
      ![
        "application/pdf",
        "image/png",
        "image/jpeg",
        "image/jpg",
        "text/plain",
      ].includes(candidate.mimeType) ||
      candidate.data.length > Math.ceil(config.maxAttachmentBytes / 3) * 4 ||
      !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(
        candidate.data,
      )
    ) {
      throw new AIRequestError("invalid_request", 400, AI_MESSAGES.invalidRequest);
    }
    const paddingLength = candidate.data.endsWith("==")
      ? 2
      : candidate.data.endsWith("=")
        ? 1
        : 0;
    if (candidate.data.length / 4 * 3 - paddingLength > config.maxAttachmentBytes) {
      throw new AIRequestError("invalid_request", 400, AI_MESSAGES.invalidRequest);
    }
    attachment = {
      data: candidate.data,
      mimeType:
        candidate.mimeType === "image/jpg" ? "image/jpeg" : candidate.mimeType,
    };
  }

  return { prompt, systemPrompt, attachment };
}

async function readJsonBody(request, maxBodyBytes) {
  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > maxBodyBytes) {
    throw new AIRequestError("payload_too_large", 413, AI_MESSAGES.invalidRequest);
  }

  if (!request.body) {
    throw new AIRequestError("invalid_request", 400, AI_MESSAGES.invalidRequest);
  }

  const reader = request.body.getReader();
  const chunks = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxBodyBytes) {
        await reader.cancel();
        throw new AIRequestError(
          "payload_too_large",
          413,
          AI_MESSAGES.invalidRequest,
        );
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    throw new AIRequestError("invalid_request", 400, AI_MESSAGES.invalidRequest);
  }
}

function providerFailureFrom(error) {
  if (error instanceof ProviderFailure) return error;
  if (error instanceof AIRequestError) throw error;

  const status = Number(error?.status ?? error?.code ?? 0);
  const message =
    typeof error?.providerMessage === "string"
      ? error.providerMessage
      : typeof error?.message === "string"
        ? error.message
        : "";
  const timedOut =
    error?.name === "AbortError" || error?.reason === "timeout";
  const reason = timedOut ? "timeout" : status ? "http" : "network";
  const quotaExhausted = status === 429 && isQuotaExhausted(message);

  return new ProviderFailure({
    status,
    reason,
    message,
    retryAfterMs: Number(error?.retryAfterMs) || 0,
    quotaExhausted,
    retryable:
      !quotaExhausted &&
      (timedOut ||
        error?.retryable === true ||
        status === 408 ||
        status === 429 ||
        status >= 500 ||
        reason === "network" ||
        (status === 402 && Number(error?.retryAfterMs) > 0)),
  });
}

function getRetryDelay(failure, retryIndex, random, maxRetryDelayMs) {
  const exponentialDelay = Math.min(
    1000 * 2 ** retryIndex,
    maxRetryDelayMs,
  );
  const jitteredDelay = Math.round(exponentialDelay * (0.5 + random()));
  return Math.max(jitteredDelay, failure.retryAfterMs);
}

function sleep(ms, signal, sleepFn) {
  if (signal?.aborted) {
    return Promise.reject(new AIRequestError("request_cancelled", 499, AI_MESSAGES.unexpected));
  }
  if (sleepFn) return sleepFn(ms, signal);

  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timeout);
      reject(new AIRequestError("request_cancelled", 499, AI_MESSAGES.unexpected));
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

async function attemptProvider(provider, payload, options) {
  let lastFailure;

  for (let retryIndex = 0; retryIndex <= options.maxRetries; retryIndex += 1) {
    if (options.signal?.aborted) {
      throw new AIRequestError("request_cancelled", 499, AI_MESSAGES.unexpected);
    }

    const remainingMs = options.deadline - options.now();
    if (remainingMs <= 0) {
      lastFailure = new ProviderFailure({ status: 408, reason: "timeout" });
      break;
    }

    const retriesLeft = options.maxRetries - retryIndex;
    const slotsLeft =
      retriesLeft +
      1 +
      (options.hasFallback && provider === options.primary
        ? options.maxRetries + 1
        : 0) +
      retriesLeft +
      (options.hasFallback && provider === options.primary
        ? options.maxRetries
        : 0);
    const attemptTimeoutMs = Math.max(
      1,
      Math.min(remainingMs, Math.floor(remainingMs / Math.max(1, slotsLeft))),
    );
    const controller = new AbortController();
    const onExternalAbort = () => controller.abort();
    options.signal?.addEventListener("abort", onExternalAbort, { once: true });
    const timeout = setTimeout(() => controller.abort(), attemptTimeoutMs);
    let retryDelayMs;

    try {
      const text = await provider(payload, {
        signal: controller.signal,
        timeoutMs: attemptTimeoutMs,
      });
      if (typeof text !== "string" || !text.trim()) {
        throw new ProviderFailure({
          status: 502,
          reason: "invalid_response",
        });
      }
      return text;
    } catch (error) {
      if (options.signal?.aborted) {
        throw new AIRequestError("request_cancelled", 499, AI_MESSAGES.unexpected);
      }
      lastFailure = controller.signal.aborted
        ? new ProviderFailure({ status: 408, reason: "timeout" })
        : providerFailureFrom(error);

      if (!lastFailure.fallbackEligible) throw lastFailure;
      if (!lastFailure.retryable || retryIndex >= options.maxRetries) break;

      const delayMs = getRetryDelay(
        lastFailure,
        retryIndex,
        options.random,
        options.maxRetryDelayMs,
      );
      if (delayMs >= options.deadline - options.now()) break;
      retryDelayMs = delayMs;
    } finally {
      clearTimeout(timeout);
      options.signal?.removeEventListener("abort", onExternalAbort);
    }

    if (retryDelayMs !== undefined) {
      await sleep(retryDelayMs, options.signal, options.sleep);
    }
  }

  throw lastFailure ?? new ProviderFailure({ status: 408, reason: "timeout" });
}

export async function generateWithFallback({
  payload,
  primary,
  fallback,
  maxRetries = 1,
  timeoutMs = 30_000,
  maxRetryDelayMs = 10_000,
  now = Date.now,
  random = Math.random,
  sleep: sleepFn,
  signal,
}) {
  const deadline = now() + timeoutMs;
  let primaryFailure;
  const options = {
    deadline,
    hasFallback: typeof fallback === "function",
    maxRetries,
    maxRetryDelayMs,
    now,
    primary,
    random,
    signal,
    sleep: sleepFn,
  };

  try {
    return await attemptProvider(primary, payload, options);
  } catch (error) {
    if (error instanceof AIRequestError) throw error;
    primaryFailure = providerFailureFrom(error);
    if (!primaryFailure.fallbackEligible) {
      throw new AIRequestError("unexpected", 500, AI_MESSAGES.unexpected);
    }
  }

  if (typeof fallback !== "function") {
    if (primaryFailure.retryable) {
      throw new AIRequestError("high_demand", 503, AI_MESSAGES.highDemand);
    }
    throw new AIRequestError("unexpected", 500, AI_MESSAGES.unexpected);
  }

  try {
    return await attemptProvider(fallback, payload, {
      ...options,
      hasFallback: false,
    });
  } catch (error) {
    if (error instanceof AIRequestError) throw error;
    const fallbackFailure = providerFailureFrom(error);
    if (primaryFailure.retryable && fallbackFailure.retryable) {
      throw new AIRequestError("high_demand", 503, AI_MESSAGES.highDemand);
    }
    throw new AIRequestError("unexpected", 500, AI_MESSAGES.unexpected);
  }
}

function jsonResponse(status, body, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers":
        "authorization, apikey, x-client-info, content-type",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Content-Type": "application/json",
      "X-Content-Type-Options": "nosniff",
      ...headers,
    },
  });
}

export async function handleAIRequest(request, dependencies) {
  const config = dependencies.config;

  if (request.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers":
          "authorization, apikey, x-client-info, content-type",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
      },
    });
  }
  if (request.method !== "POST") {
    return jsonResponse(405, {
      code: "method_not_allowed",
      message: "Method not allowed.",
    });
  }

  try {
    const contentLength = Number(request.headers.get("content-length"));
    if (
      Number.isFinite(contentLength) &&
      contentLength > config.maxBodyBytes
    ) {
      throw new AIRequestError(
        "payload_too_large",
        413,
        AI_MESSAGES.invalidRequest,
      );
    }

    const user = await dependencies.authenticate(request);
    if (!user?.id) {
      return jsonResponse(401, {
        code: "unauthenticated",
        message: "Authentication required.",
      });
    }

    const rawPayload = await readJsonBody(request, config.maxBodyBytes);
    const payload = assertPayload(rawPayload, config);
    const limit = await dependencies.consumeLimit(
      user.id,
      config.rateLimitPerMinute,
      config.rateLimitPerDay,
    );

    if (!limit?.allowed) {
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil(Number(limit?.retryAfterSeconds) || 60),
      );
      return jsonResponse(
        429,
        { code: "usage_limit", message: AI_MESSAGES.usageLimit },
        { "Retry-After": String(retryAfterSeconds) },
      );
    }

    const text = await generateWithFallback({
      payload,
      primary: dependencies.generatePrimary,
      fallback: dependencies.generateFallback,
      maxRetries: config.maxRetries,
      timeoutMs: config.requestTimeoutMs,
      maxRetryDelayMs: config.maxRetryDelayMs,
      now: dependencies.now ?? Date.now,
      random: dependencies.random ?? Math.random,
      sleep: dependencies.sleep,
      signal: request.signal,
    });

    return jsonResponse(200, { text });
  } catch (error) {
    if (error instanceof AIRequestError) {
      return jsonResponse(
        error.status,
        { code: error.code, message: error.message },
        error.retryAfterSeconds
          ? { "Retry-After": String(error.retryAfterSeconds) }
          : {},
      );
    }

    dependencies.log?.("AI request failed", {
      category: error?.name === "ProviderFailure" ? "provider" : "internal",
    });
    return jsonResponse(500, {
      code: "unexpected",
      message: AI_MESSAGES.unexpected,
    });
  }
}
