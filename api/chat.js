const API = 'https://api.siputzx.my.id/api/ai/glm47flash';
const BAD = /older version|update to the latest version|latest version of the app|\bGLM\b|Z\.ai|model bahasa|saya adalah/i;

// Rate limit sederhana per IP (instance serverless, best-effort).
const hits = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const arr = (hits.get(ip) || []).filter(t => now - t < 60000);
  arr.push(now);
  hits.set(ip, arr);
  if (hits.size > 500) hits.clear();
  return arr.length > 20;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ result: '' });
  // Hanya terima permintaan dari origin game ini sendiri.
  const origin = req.headers.origin || req.headers.referer || '';
  const host = req.headers.host || '';
  if (origin && host && !origin.includes(host)) return res.status(403).json({ result: '' });
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  if (rateLimited(ip)) return res.status(429).json({ result: '' });
  const body = typeof req.body === 'string' ? safeParse(req.body) : (req.body || {});
  const prompt = String(body.prompt || '').slice(0, 1200);
  const system = String(body.system || '').slice(0, 1500);
  if (!prompt) return res.status(400).json({ result: '' });
  try {
    const url = API + '?prompt=' + encodeURIComponent(prompt) + '&system=' + encodeURIComponent(system) + '&temperature=0.7';
    const r = await fetch(url, { signal: AbortSignal.timeout(45000) });
    if (!r.ok) return res.status(502).json({ result: '' });
    const data = await r.json();
    const raw = data && data.data && typeof data.data.response === 'string' ? data.data.response.trim() : '';
    const out = BAD.test(raw) ? '' : raw;
    return res.status(out ? 200 : 502).json({ result: out });
  } catch (err) {
    return res.status(502).json({ result: '' });
  }
};

function safeParse(s) {
  try { return JSON.parse(s); } catch (e) { return {}; }
}
