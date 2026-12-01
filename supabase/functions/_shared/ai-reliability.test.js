import assert from "node:assert/strict";
import test from "node:test";
import {
  AI_MESSAGES,
  AIRequestError,
  ProviderFailure,
  generateWithFallback,
  handleAIRequest,
} from "./ai-reliability.js";

const config = {
  maxRetries: 0,
  requestTimeoutMs: 1_000,
  maxRetryDelayMs: 10,
  maxMessageLength: 8_000,
  maxSystemPromptLength: 20_000,
  maxAttachmentBytes: 3,
  maxBodyBytes: 1_000,
  rateLimitPerMinute: 5,
  rateLimitPerDay: 50,
};

test("retries network failures and switches providers after primary failure", async () => {
  const calls = [];
  const result = await generateWithFallback({
    payload: { prompt: "Explain gravity" },
    primary: async () => {
      calls.push("primary");
      throw new TypeError("network unavailable");
    },
    fallback: async () => {
      calls.push("fallback");
      return "Gravity attracts mass.";
    },
    maxRetries: 0,
    timeoutMs: 1_000,
  });

  assert.equal(result, "Gravity attracts mass.");
  assert.deepEqual(calls, ["primary", "fallback"]);
});

test("does not retry or fall back on permanent provider errors", async () => {
  let fallbackCalls = 0;
  await assert.rejects(
    generateWithFallback({
      payload: { prompt: "Explain gravity" },
      primary: async () => {
        throw new ProviderFailure({ status: 401 });
      },
      fallback: async () => {
        fallbackCalls += 1;
        return "unexpected";
      },
      maxRetries: 2,
      timeoutMs: 1_000,
    }),
    (error) =>
      error instanceof AIRequestError &&
      error.message === AI_MESSAGES.unexpected,
  );
  assert.equal(fallbackCalls, 0);
});

test("honors Retry-After and retries a transient provider response", async () => {
  let attempts = 0;
  const delays = [];
  const result = await generateWithFallback({
    payload: { prompt: "Explain gravity" },
    primary: async () => {
      attempts += 1;
      if (attempts === 1) {
        throw new ProviderFailure({ status: 429, retryAfterMs: 2_500 });
      }
      return "Gravity attracts mass.";
    },
    maxRetries: 1,
    timeoutMs: 10_000,
    sleep: async (delayMs) => delays.push(delayMs),
    random: () => 0,
  });

  assert.equal(result, "Gravity attracts mass.");
  assert.deepEqual(delays, [2_500]);
});

test("falls back immediately when the primary provider quota is exhausted", async () => {
  const calls = [];
  const result = await generateWithFallback({
    payload: { prompt: "Explain gravity" },
    primary: async () => {
      calls.push("primary");
      throw new ProviderFailure({
        status: 429,
        quotaExhausted: true,
      });
    },
    fallback: async () => {
      calls.push("fallback");
      return "Gravity attracts mass.";
    },
    maxRetries: 2,
    timeoutMs: 1_000,
  });

  assert.equal(result, "Gravity attracts mass.");
  assert.deepEqual(calls, ["primary", "fallback"]);
});

test("returns the high-demand message when both providers are unavailable", async () => {
  await assert.rejects(
    generateWithFallback({
      payload: { prompt: "Explain gravity" },
      primary: async () => {
        throw new ProviderFailure({ status: 503 });
      },
      fallback: async () => {
        throw new ProviderFailure({ status: 503 });
      },
      maxRetries: 0,
      timeoutMs: 1_000,
    }),
    (error) =>
      error instanceof AIRequestError &&
      error.code === "high_demand" &&
      error.message === AI_MESSAGES.highDemand,
  );
});

test("clears the attempt timeout before waiting between retries", async () => {
  const attemptSignals = [];
  let attempts = 0;
  const result = await generateWithFallback({
    payload: { prompt: "Explain gravity" },
    primary: async (_payload, { signal }) => {
      attemptSignals.push(signal);
      attempts += 1;
      if (attempts === 1) {
        throw new ProviderFailure({ status: 503 });
      }
      return "Gravity attracts mass.";
    },
    maxRetries: 1,
    timeoutMs: 1_000,
    sleep: async () => new Promise((resolve) => setTimeout(resolve, 400)),
    random: () => 0,
  });

  assert.equal(result, "Gravity attracts mass.");
  assert.equal(attemptSignals[0].aborted, false);
});

test("rejects oversized attachment data before invoking the limiter", async () => {
  let limitCalls = 0;
  const response = await handleAIRequest(
    new Request("https://example.test/ai", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt: "Summarize this",
        attachment: { data: "YWJjZA==", mimeType: "text/plain" },
      }),
    }),
    {
      config,
      authenticate: async () => ({ id: "user-1" }),
      consumeLimit: async () => {
        limitCalls += 1;
        return { allowed: true };
      },
      generatePrimary: async () => "unused",
    },
  );

  assert.equal(response.status, 400);
  assert.equal(limitCalls, 0);
});

test("enforces the configured prompt character limit before rate limiting", async () => {
  let limitCalls = 0;
  const response = await handleAIRequest(
    new Request("https://example.test/ai", {
      method: "POST",
      body: JSON.stringify({ prompt: "x".repeat(8_001) }),
    }),
    {
      config: { ...config, maxBodyBytes: 10_000 },
      authenticate: async () => ({ id: "user-1" }),
      consumeLimit: async () => {
        limitCalls += 1;
        return { allowed: true };
      },
      generatePrimary: async () => "unused",
    },
  );

  assert.equal(response.status, 400);
  assert.equal(limitCalls, 0);
});

test("requires authentication and reports rate limits with the exact message", async () => {
  const unauthenticated = await handleAIRequest(
    new Request("https://example.test/ai", {
      method: "POST",
      body: JSON.stringify({ prompt: "Explain gravity" }),
    }),
    { config, authenticate: async () => null },
  );
  assert.equal(unauthenticated.status, 401);

  const limited = await handleAIRequest(
    new Request("https://example.test/ai", {
      method: "POST",
      body: JSON.stringify({ prompt: "Explain gravity" }),
    }),
    {
      config,
      authenticate: async () => ({ id: "user-1" }),
      consumeLimit: async () => ({
        allowed: false,
        retryAfterSeconds: 30,
      }),
      generatePrimary: async () => "unused",
    },
  );
  assert.equal(limited.status, 429);
  assert.deepEqual(await limited.json(), {
    code: "usage_limit",
    message: AI_MESSAGES.usageLimit,
  });
  assert.equal(limited.headers.get("retry-after"), "30");
});
