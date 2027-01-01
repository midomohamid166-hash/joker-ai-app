"use strict";
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const port = Number(process.env.PORT || 8765);
process.env.VERCEL_GIT_COMMIT_SHA ||= process.env.GITHUB_SHA || "local-dev";
process.env.VERCEL_GIT_COMMIT_REF ||= process.env.GITHUB_REF_NAME || "feature/joker-full-upgrade";
process.env.VERCEL_ENV ||= "preview";
process.env.NODE_ENV ||= "test";
const healthHandler = require("../api/health.js");
const chatHandler = require("../api/chat.js");

const types = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp",
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".woff2": "font/woff2"
};

function apiResponse(res) {
  return {
    statusCode: 200,
    setHeader(name, value) { res.setHeader(name, value); return this; },
    status(code) { this.statusCode = code; return this; },
    json(data) {
      res.statusCode = this.statusCode;
      if (!res.hasHeader("content-type")) res.setHeader("content-type", "application/json; charset=utf-8");
      res.end(JSON.stringify(data));
      return this;
    },
    end(data) { res.statusCode = this.statusCode; res.end(data); return this; }
  };
}

async function readJson(req, limit = 5_000_000) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw Object.assign(new Error("Request body too large"), { statusCode: 413 });
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString("utf8");
  try { return raw ? JSON.parse(raw) : {}; }
  catch { throw Object.assign(new Error("Invalid JSON"), { statusCode: 400 }); }
}

async function health(req, res) {
  return healthHandler(req, apiResponse(res));
}

async function chat(req, res) {
  if (req.method !== "POST") {
    res.statusCode = 405; res.setHeader("allow", "POST"); return res.end("Method not allowed");
  }
  try { req.body = await readJson(req); }
  catch (error) {
    res.statusCode = error.statusCode || 400;
    res.setHeader("content-type", "application/json; charset=utf-8");
    return res.end(JSON.stringify({ ok: false, error: error.message }));
  }
  try { return await chatHandler(req, apiResponse(res)); }
  catch (error) {
    res.statusCode = 500;
    res.setHeader("content-type", "application/json; charset=utf-8");
    return res.end(JSON.stringify({ ok: false, error: "LOCAL_APP_HANDLER_FAILED" }));
  }
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");
  if (url.pathname === "/api/health") return health(req, res);
  if (url.pathname === "/api/chat") return chat(req, res);
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.statusCode = 405; res.setHeader("allow", "GET, HEAD"); return res.end("Method not allowed");
  }
  let pathname;
  try { pathname = decodeURIComponent(url.pathname === "/" ? "/home.html" : url.pathname); }
  catch { res.statusCode = 400; return res.end("Bad path"); }
  const file = path.resolve(root, "." + pathname);
  if (!file.startsWith(root + path.sep)) { res.statusCode = 403; return res.end("Forbidden"); }
  fs.readFile(file, (error, bytes) => {
    if (error) { res.statusCode = 404; return res.end("Not found"); }
    res.statusCode = 200;
    res.setHeader("content-type", types[path.extname(file).toLowerCase()] || "application/octet-stream");
    res.setHeader("cache-control", "no-store");
    res.end(req.method === "HEAD" ? undefined : bytes);
  });
});
server.listen(port, "127.0.0.1", () => process.stdout.write("Joker local app server listening on " + port + "\n"));
process.on("SIGTERM", () => server.close(() => process.exit(0)));
process.on("SIGINT", () => server.close(() => process.exit(0)));
