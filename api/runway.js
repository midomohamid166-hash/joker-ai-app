// Server-side Runway bridge. The API secret never reaches the browser.
const VERSION = "2024-11-06";
const BASE = "https://api.dev.runwayml.com/v1";
const VIDEO_RATIOS = new Set(["1280:720","720:1280","1920:1080","1080:1920","1440:1440","3840:2160","2160:3840","3840:3840"]);
const IMAGE_RATIOS = new Set(["1024:1024","1920:1080","1080:1920","1530:2720","2048:2048"]);
const TASK_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const starts = new Map();

function send(res, status, body) {
  return res.status(status).json(body);
}
function parseBody(body) {
  if (typeof body === "string") {
    try { return JSON.parse(body); } catch { return null; }
  }
  return body && typeof body === "object" ? body : null;
}
function validImageData(value) {
  return typeof value === "string" &&
    value.length <= 4_300_000 &&
    /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(value);
}
function rateLimited(req) {
  const ip = String(req.headers?.["x-forwarded-for"] || req.socket?.remoteAddress || "unknown").split(",")[0].trim();
  const now = Date.now();
  const recent = (starts.get(ip) || []).filter(t => now - t < 60_000);
  if (recent.length >= 3) return true;
  recent.push(now);
  starts.set(ip, recent);
  if (starts.size > 500) {
    for (const [key, times] of starts) if (!times.some(t => now - t < 60_000)) starts.delete(key);
  }
  return false;
}
async function verifySupabaseUser(auth) {
  if (!auth || typeof auth.url !== "string" || typeof auth.anonKey !== "string" ||
      typeof auth.accessToken !== "string" || auth.anonKey.length > 2048 || auth.accessToken.length > 4096) return false;
  let base;
  try {
    const parsed = new URL(auth.url);
    if (parsed.protocol !== "https:" || !/^[a-z0-9-]+\\.supabase\\.co$/i.test(parsed.hostname) || parsed.username || parsed.password) return false;
    base = parsed.origin;
  } catch { return false; }
  try {
    const response = await fetch(base + "/auth/v1/user", {
      headers: { apikey: auth.anonKey, Authorization: "Bearer " + auth.accessToken },
      signal: AbortSignal.timeout(10_000)
    });
    const user = await response.json().catch(() => ({}));
    return response.ok && typeof user.id === "string" && TASK_ID.test(user.id);
  } catch { return false; }
}
async function runway(path, key, options = {}) {
  const response = await fetch(BASE + path, {
    ...options,
    headers: {
      Authorization: "Bearer " + key,
      "X-Runway-Version": VERSION,
      "Content-Type": "application/json",
      ...(options.headers || {})
    },
    signal: AbortSignal.timeout(25_000)
  });
  const data = await response.json().catch(() => ({}));
  return { response, data };
}
module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "GET") {
    return send(res, 200, {
      ok: true,
      provider: "Runway",
      configured: !!(process.env.RUNWAYML_API_SECRET || process.env.RUNWAY_API_KEY),
      capabilities: ["text-to-image", "image-edit", "text-to-video", "image-to-video", "task-status"]
    });
  }
  if (req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return send(res, 405, { ok: false, error: "Method not allowed" });
  }
  const headers = req.headers || {};
  const origin = headers.origin;
  const host = headers.host;
  if (origin && host) {
    try { if (new URL(origin).host !== host) return send(res, 403, { ok: false, error: "Origin not allowed" }); }
    catch { return send(res, 403, { ok: false, error: "Origin not allowed" }); }
  }
  const body = parseBody(req.body);
  if (!body || typeof body.action !== "string") return send(res, 400, { ok: false, error: "Invalid request" });
  const key = (process.env.RUNWAYML_API_SECRET || process.env.RUNWAY_API_KEY || "").trim();
  if (!key) return send(res, 503, { ok: false, error: "Runway is not connected. Configure RUNWAYML_API_SECRET in the server environment." });
  if (!(await verifySupabaseUser(body.auth))) return send(res, 401, { ok: false, error: "Sign in to Joker with a connected Supabase account before using media generation." });

  if (body.action === "status") {
    const id = String(body.taskId || "");
    if (!TASK_ID.test(id)) return send(res, 400, { ok: false, error: "Invalid task ID" });
    try {
      const { response, data } = await runway("/tasks/" + id, key);
      if (!response.ok) return send(res, response.status === 429 ? 429 : 502, { ok: false, error: "Could not retrieve the Runway task status." });
      return send(res, 200, {
        ok: true,
        taskId: id,
        status: String(data.status || "UNKNOWN"),
        output: Array.isArray(data.output) ? data.output.filter(x => typeof x === "string" && /^https:\/\//.test(x)).slice(0, 4) : [],
        failure: data.failure ? "The provider reported a generation failure." : undefined
      });
    } catch {
      return send(res, 502, { ok: false, error: "Runway status request failed. Retry in a few seconds." });
    }
  }

  if (!["image", "video"].includes(body.action)) return send(res, 400, { ok: false, error: "Unsupported action" });
  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  if (!prompt || prompt.length > 1000) return send(res, 400, { ok: false, error: "Prompt must contain 1–1000 characters." });
  if (rateLimited(req)) return send(res, 429, { ok: false, error: "Generation limit reached. Wait one minute before starting another task." });

  let path, payload;
  if (body.action === "image") {
    const ratio = IMAGE_RATIOS.has(body.ratio) ? body.ratio : "1024:1024";
    path = "/text_to_image";
    payload = { model: "nano_banana_3", promptText: prompt, ratio, outputFormat: "png" };
    if (body.referenceImage !== undefined) {
      if (!validImageData(body.referenceImage)) return send(res, 400, { ok: false, error: "Reference image must be PNG, JPEG, or WebP and no larger than 3 MB." });
      payload.referenceImages = [{ uri: body.referenceImage }];
    }
  } else {
    const ratio = VIDEO_RATIOS.has(body.ratio) ? body.ratio : "1920:1080";
    const duration = Number(body.duration);
    if (!Number.isInteger(duration) || duration < 4 || duration > 30) return send(res, 400, { ok: false, error: "Video duration must be between 4 and 30 seconds." });
    const frame = body.startFrame;
    if (frame !== undefined && !validImageData(frame)) return send(res, 400, { ok: false, error: "The first frame must be a PNG, JPEG, or WebP image no larger than 3 MB." });
    path = frame ? "/image_to_video" : "/text_to_video";
    payload = frame
      ? { model: "seedance2_5", promptText: prompt, promptImage: [{ uri: frame, position: "first" }], ratio, duration, audio: body.audio !== false }
      : { model: "seedance2_5", promptText: prompt, ratio, duration, audio: body.audio !== false };
  }

  try {
    const { response, data } = await runway(path, key, { method: "POST", body: JSON.stringify(payload) });
    if (!response.ok || typeof data.id !== "string" || !TASK_ID.test(data.id)) {
      const status = response.status === 429 ? 429 : response.status === 400 ? 400 : 502;
      return send(res, status, { ok: false, error: status === 429 ? "Runway rate limit reached. Wait before retrying." : "Runway rejected this generation request. Check the prompt and selected settings." });
    }
    return send(res, 200, { ok: true, taskId: data.id, status: data.status || "PENDING", kind: body.action });
  } catch {
    return send(res, 502, { ok: false, error: "Runway could not be reached. Retry later." });
  }
};
