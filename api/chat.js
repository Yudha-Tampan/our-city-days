const API = 'https://api.nexray.eu.cc/ai/chatgpt';

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') return res.status(405).json({ result: '' });
  const text = String((req.query && req.query.text) || '').slice(0, 1500);
  if (!text) return res.status(400).json({ result: '' });
  try {
    const r = await fetch(API + '?text=' + encodeURIComponent(text), { signal: AbortSignal.timeout(20000) });
    if (!r.ok) return res.status(502).json({ result: '' });
    const data = await r.json();
    const out = data && typeof data.result === 'string' ? data.result.trim() : '';
    return res.status(out ? 200 : 502).json({ result: out });
  } catch (err) {
    return res.status(502).json({ result: '' });
  }
};
