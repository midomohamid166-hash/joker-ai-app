module.exports = function handler(req, res) {
  res.setHeader("Cache-Control","no-store");
  if (req.method !== "GET") { res.setHeader("Allow","GET"); return res.status(405).json({ok:false,error:"Method not allowed"}); }
  const configured = Boolean(process.env.GROQ_API_KEY);
  return res.status(configured ? 200 : 503).json({ok:configured,provider:"Groq",configured});
};
