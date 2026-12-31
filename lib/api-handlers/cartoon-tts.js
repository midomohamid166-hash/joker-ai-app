// Server-side speech synthesis. No provider credentials are sent to the browser.
module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({error:'Method not allowed'});
  const body = req.body || {};
  const text = typeof body.text === 'string' ? body.text.trim() : '';
  const voice = Number(body.voice);
  const ids = ['ELEVENLABS_VOICE_CHILD','ELEVENLABS_VOICE_MAN','ELEVENLABS_VOICE_WOMAN','ELEVENLABS_VOICE_ROBOT','ELEVENLABS_VOICE_MONSTER'];
  if (!text || text.length > 500 || !Number.isInteger(voice) || voice < 0 || voice >= ids.length)
    return res.status(400).json({error:'INVALID_INPUT'});
  // Free local synthesis is the default; paid synthesis requires explicit selection.
  if (body.provider !== 'elevenlabs') {
    try {
      const { createEspeak, encodeWav } = await import('@spelling-creator/spellophone');
      const espeak = await createEspeak();
      espeak.setVoice('ar');
      const pitches = [75, 38, 62, 48, 25];
      const result = espeak.synthesize(text, {pitch:pitches[voice], rate: [185, 145, 170, 135, 115][voice]});
      if (!result.samples.length) return res.status(502).json({error:'TTS_EMPTY_AUDIO'});
      res.setHeader('Content-Type','audio/wav');
      return res.status(200).send(Buffer.from(encodeWav(result.samples, result.sampleRate)));
    } catch (_) { return res.status(503).json({error:'FREE_TTS_UNAVAILABLE'}); }
  }
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) return res.status(503).json({error:'TTS_NOT_CONFIGURED'});
  const id = process.env[ids[voice]];
  if (!id) return res.status(503).json({error:'TTS_VOICE_NOT_CONFIGURED'});
  try {
    const r = await fetch('https://api.elevenlabs.io/v1/text-to-speech/' + encodeURIComponent(id), {
      method:'POST', headers:{'xi-api-key':key,'Content-Type':'application/json',Accept:'audio/mpeg'},
      body:JSON.stringify({text,model_id:'eleven_multilingual_v2',voice_settings:{stability:0.5,similarity_boost:0.75}})
    });
    if (!r.ok) return res.status(502).json({error:'TTS_PROVIDER_ERROR',provider_status:r.status});
    const type = r.headers.get('content-type') || '';
    if (!type.startsWith('audio/')) return res.status(502).json({error:'TTS_INVALID_RESPONSE'});
    const audio = Buffer.from(await r.arrayBuffer());
    if (!audio.length) return res.status(502).json({error:'TTS_EMPTY_AUDIO'});
    res.setHeader('Content-Type','audio/mpeg');
    return res.status(200).send(audio);
  } catch (_) { return res.status(502).json({error:'TTS_UNAVAILABLE'}); }
};
