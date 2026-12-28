// Paid media generation is intentionally disabled. No provider calls or credit usage are allowed.
module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Allow", "GET, POST");
  if (req.method !== "GET" && req.method !== "POST") return res.status(405).json({ ok: false, error: "Method not allowed" });
  return res.status(503).json({
    ok: false,
    configured: false,
    disabled: true,
    error: "التوليد الحي المدفوع متوقف. لم يتم الاتصال بأي مزود أو استهلاك رصيد. يلزم اعتمادك قبل تفعيله."
  });
};
