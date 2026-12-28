const test = require("node:test");
const assert = require("node:assert/strict");
const handler = require("../api/mcp.js");

function response() {
  return {
    statusCode: 200,
    headers: {},
    body: undefined,
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    json(value) { this.body = value; return this; },
    end() { return this; }
  };
}

test("MCP endpoint rejects non-POST methods", async () => {
  const res = response();
  await handler({ method: "GET" }, res);
  assert.equal(res.statusCode, 405);
  assert.equal(res.headers.Allow, "POST");
});

test("MCP initialize negotiates a supported protocol version", async () => {
  const res = response();
  await handler({ method: "POST", body: { jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18" } } }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.result.protocolVersion, "2025-06-18");
  assert.equal(res.body.result.capabilities.tools.listChanged, false);
});

test("MCP tools/list exposes only the two read-only tools", async () => {
  const res = response();
  await handler({ method: "POST", body: { jsonrpc: "2.0", id: 2, method: "tools/list" } }, res);
  assert.deepEqual(res.body.result.tools.map(tool => tool.name), ["joker_project_status", "joker_agent_capabilities"]);
});

test("MCP status tool is read-only and reports the development branch", async () => {
  const res = response();
  await handler({ method: "POST", body: { jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "joker_project_status", arguments: {} } } }, res);
  const value = res.body.result.structuredContent;
  assert.equal(value.developmentBranch, "feature/joker-full-upgrade");
  assert.equal(value.mcpAccess, "read-only");
  assert.equal(value.execution, "disabled");
});

test("MCP notifications return 202 without a JSON-RPC response body", async () => {
  const res = response();
  await handler({ method: "POST", body: { jsonrpc: "2.0", method: "notifications/initialized" } }, res);
  assert.equal(res.statusCode, 202);
});

test("MCP rejects malformed JSON-RPC requests", async () => {
  const res = response();
  await handler({ method: "POST", body: { method: "tools/list" } }, res);
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.error.code, -32600);
});
