"use strict";

// Test-only provider failure simulator. It is never imported by application code.
function createProviderFailureSimulator({ keyMap, failures }) {
  const calls = [];
  const fetch = async (input, options = {}) => {
    const url = new URL(String(input));
    const provider = url.hostname === "api.groq.com" ? "Groq"
      : url.hostname === "generativelanguage.googleapis.com" ? "Gemini"
      : url.hostname === "openrouter.ai" ? "OpenRouter" : "Unknown";
    const headers = options.headers || {};
    const credential = provider === "Gemini"
      ? headers["x-goog-api-key"]
      : String(headers.Authorization || "").replace(/^Bearer\s+/i, "");
    const keyName = Object.entries(keyMap[provider] || {})
      .find(([, value]) => value === credential)?.[0] || "UNKNOWN_KEY";
    const status = failures[keyName] ?? failures[provider] ?? 200;
    calls.push({ provider, keyName, httpStatus: status, elapsedMs: 0 });

    let body;
    if (status >= 400) {
      body = {
        error: {
          code: status === 401 ? "invalid_api_key" : status === 429 ? "rate_limit_exceeded" : "simulated_provider_failure",
          message: "simulated provider failure"
        }
      };
    } else if (provider === "Gemini") {
      body = { candidates: [{ content: { parts: [{ text: "SIMULATED_CLOUD_REPLY" }] } }] };
    } else {
      body = { choices: [{ message: { content: "SIMULATED_CLOUD_REPLY" } }] };
    }

    return {
      ok: status >= 200 && status < 300,
      status,
      headers: { get: () => null },
      text: async () => JSON.stringify(body)
    };
  };
  return { fetch, calls };
}

module.exports = { createProviderFailureSimulator };
