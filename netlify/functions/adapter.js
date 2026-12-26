// Adapt the existing request/response handlers to Netlify Functions.
const chat = require("../../api/chat.js");
const health = require("../../api/health.js");
function wrap(handler) {
  return async (event) => {
    const headers = {};
    let statusCode = 200, body = "";
    const res = {
      setHeader(name, value) { headers[name] = String(value); return this; },
      status(code) { statusCode = code; return this; },
      json(value) { headers["Content-Type"] = "application/json; charset=utf-8"; body = JSON.stringify(value); return this; }
    };
    try {
      const raw = event.isBase64Encoded ? Buffer.from(event.body || "", "base64").toString("utf8") : (event.body || "");
      await handler({ method: event.httpMethod, headers: event.headers || {}, body: raw }, res);
    } catch (_) {
      statusCode = 500; headers["Content-Type"] = "application/json"; headers["Cache-Control"] = "no-store";
      body = JSON.stringify({ ok: false, error: "Internal server error" });
    }
    return { statusCode, headers, body };
  };
}
exports.wrap = wrap;
exports.chat = wrap(chat);
exports.health = wrap(health);
