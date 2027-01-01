"use strict";
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const port = Number(process.env.PORT || 8765);
process.env.VERCEL_GIT_COMMIT_SHA ||= process.env.GITHUB_SHA || "local-dev";
process.env.VERCEL_GIT_COMMIT_REF ||= process.env.GITHUB_REF_NAME || "feature/joker-full-upgrade";
process.env.VERCEL_ENV ||= "preview";
const healthHandler = require("../api/health.js");

const types = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp",
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".woff2": "font/woff2"
};

function health(req, res) {
  const apiRes = {
    statusCode: 200,
    setHeader(name, value) { res.setHeader(name, value); return this; },
    status(code) { this.statusCode = code; return this; },
    json(data) {
      res.statusCode = this.statusCode;
      if (!res.hasHeader("content-type")) res.setHeader("content-type", "application/json; charset=utf-8");
      res.end(JSON.stringify(data));
      return this;
    }
  };
  return healthHandler(req, apiRes);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");
  if (url.pathname === "/api/health") return health(req, res);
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
