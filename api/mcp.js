// Read-only MCP endpoint for Joker AI. No repository writes, deployments, or secret access.
const PROTOCOL_VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26"];
const SERVER_INFO = { name: "joker-ai-mcp", version: "0.1.0" };

const TOOLS = [
  {
    name: "joker_project_status",
    description: "Returns the public Joker AI project identity, active development branch, and current integration boundaries. Read-only; does not inspect private accounts or execute changes.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false }
  },
  {
    name: "joker_agent_capabilities",
    description: "Explains what the Joker planning agent is designed to do and which actions remain disabled pending explicit setup and review.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false }
  }
];

const STATUS = {
  project: "Joker AI",
  repository: "https://github.com/midomohamid166-hash/joker-ai-app",
  developmentBranch: "feature/joker-full-upgrade",
  protectedBranches: ["main"],
  deploymentPolicy: "Preview only; no Production deployment or direct main writes",
  mcpAccess: "read-only",
  execution: "disabled"
};

const CAPABILITIES = {
  planningEndpoint: "A separate planning-only endpoint exists under server/api/agent/task.js.",
  planningEndpointRequirements: ["JOKER_AGENT_TOKEN configured in the server Preview environment", "A configured Groq or Gemini provider key"],
  currentMcpPermissions: ["Read project metadata", "Read agent capability boundaries"],
  unavailableThroughThisMcp: ["Read repository files", "Write or commit files", "Run commands or tests", "Change GitHub settings", "Deploy Preview or Production", "Read or change secrets"],
  approval: "Any future write capability must be separately implemented, tested, and gated by explicit human approval."
};

function rpcError(id, code, message) {
  return { jsonrpc: "2.0", id: id === undefined ? null : id, error: { code, message } };
}

function result(id, value) {
  return { jsonrpc: "2.0", id, result: value };
}

function toolResult(value) {
  return { content: [{ type: "text", text: JSON.stringify(value, null, 2) }], structuredContent: value, isError: false };
}

function handleMessage(message) {
  if (!message || typeof message !== "object" || Array.isArray(message) || message.jsonrpc !== "2.0" || typeof message.method !== "string") {
    return rpcError(message && message.id, -32600, "Invalid JSON-RPC request.");
  }
  const hasId = Object.prototype.hasOwnProperty.call(message, "id");
  if (message.method === "notifications/initialized" || message.method === "notifications/cancelled") return null;
  if (message.method === "initialize") {
    const requested = message.params && message.params.protocolVersion;
    const protocolVersion = PROTOCOL_VERSIONS.includes(requested) ? requested : PROTOCOL_VERSIONS[0];
    return result(message.id, {
      protocolVersion,
      capabilities: { tools: { listChanged: false } },
      serverInfo: SERVER_INFO,
      instructions: "Joker MCP is read-only. It exposes public project status and capability boundaries only."
    });
  }
  if (!hasId) return null;
  if (message.method === "ping") return result(message.id, {});
  if (message.method === "tools/list") return result(message.id, { tools: TOOLS });
  if (message.method === "tools/call") {
    const params = message.params || {};
    if (params.name === "joker_project_status") return result(message.id, toolResult(STATUS));
    if (params.name === "joker_agent_capabilities") return result(message.id, toolResult(CAPABILITIES));
    return result(message.id, { content: [{ type: "text", text: "Unknown tool." }], isError: true });
  }
  return rpcError(message.id, -32601, "Method not found.");
}

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Vary", "Accept");
  res.setHeader("MCP-Protocol-Version", PROTOCOL_VERSIONS[0]);
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "MCP Streamable HTTP endpoint accepts POST requests only." });
  }

  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); }
    catch { return res.status(400).json(rpcError(null, -32700, "Parse error.")); }
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return res.status(400).json(rpcError(null, -32600, "Invalid request body."));
  }

  const response = handleMessage(body);
  if (response === null) return res.status(202).end();
  return res.status(200).json(response);
};

module.exports.handleMessage = handleMessage;
module.exports.TOOLS = TOOLS;
