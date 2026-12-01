import { supabase } from "../lib/supabase";

const AI_ERROR_MESSAGES = {
  highDemand:
    "ZicZo AI is experiencing high demand right now. Please wait a moment and try again.",
  usageLimit: "You've reached your AI usage limit. Please try again later.",
  unexpected:
    "Something went wrong while generating your response. Please try again.",
  invalidRequest:
    "Your AI request is invalid or too long. Please review it and try again.",
  unauthenticated: "Your session has expired. Please sign in again.",
};

type AIRequest = {
  prompt: string;
  systemPrompt?: string;
  attachment?: {
    data: string;
    mimeType: string;
  };
};

type AIResponse = {
  text?: unknown;
};

type AIErrorResponse = {
  code?: unknown;
};

function getErrorMessage(code: unknown, status: number): string {
  switch (code) {
    case "high_demand":
      return AI_ERROR_MESSAGES.highDemand;
    case "usage_limit":
      return AI_ERROR_MESSAGES.usageLimit;
    case "invalid_request":
    case "payload_too_large":
      return AI_ERROR_MESSAGES.invalidRequest;
    case "unauthenticated":
      return AI_ERROR_MESSAGES.unauthenticated;
    case "unexpected":
      return AI_ERROR_MESSAGES.unexpected;
    default:
      if (status === 401) return AI_ERROR_MESSAGES.unauthenticated;
      if (status === 429) return AI_ERROR_MESSAGES.usageLimit;
      if (status === 413) return AI_ERROR_MESSAGES.invalidRequest;
      return AI_ERROR_MESSAGES.unexpected;
  }
}

export async function requestAI(input: AIRequest): Promise<string> {
  const { data, error } = await supabase.functions.invoke<AIResponse>(
    "ai-generate",
    { body: input },
  );

  if (error) {
    const response =
      typeof error === "object" &&
      error !== null &&
      "context" in error &&
      error.context instanceof Response
        ? error.context
        : undefined;
    let responseBody: AIErrorResponse | undefined;
    if (response) {
      responseBody = await response
        .clone()
        .json()
        .catch(() => undefined) as AIErrorResponse | undefined;
    }
    throw new Error(
      getErrorMessage(responseBody?.code, response?.status ?? 0),
    );
  }

  if (typeof data?.text !== "string" || !data.text.trim()) {
    throw new Error(AI_ERROR_MESSAGES.unexpected);
  }
  return data.text;
}
