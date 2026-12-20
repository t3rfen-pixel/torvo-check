// بيستقبل لقطة JPEG صغيرة ويسأل Sightengine. المفاتيح في السيرفر بس.
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const fail = (status, error) => res.status(status).json({ error });
  const { SIGHTENGINE_USER: user, SIGHTENGINE_SECRET: secret } = process.env;
  if (req.method !== 'POST') return fail(405, 'service');
  if (!user || !secret) return fail(500, 'config');
  try {
    const image = req.body && req.body.image;
    if (typeof image !== 'string' || !image || image.length > 2000000) return fail(400, 'size');
    const form = new FormData();
    form.append('media', new Blob([Buffer.from(image, 'base64')], { type: 'image/jpeg' }), 'image.jpg');
    form.append('models', 'genai');
    form.append('api_user', user);
    form.append('api_secret', secret);
    const r = await fetch('https://api.sightengine.com/1.0/check.json', { method: 'POST', body: form, signal: AbortSignal.timeout(8000) });
    const d = await r.json().catch(() => ({}));
    const score = d.type && d.type.ai_generated;
    if (r.ok && d.status === 'success' && typeof score === 'number') return res.status(200).json({ score });
    console.error('sightengine', r.status, d.error);
    if (d.error && d.error.type === 'usage_limit') return fail(429, 'quota');
    return fail(502, 'service');
  } catch (e) {
    console.error(e);
    return fail(502, 'service');
  }
};
