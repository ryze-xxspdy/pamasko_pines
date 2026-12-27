// Runs on Vercel. The Supabase key stays here and is never sent to the browser.
const KNOWN = ['notfound', 'wrongkey', 'full', 'empty'];
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const path = [].concat(req.query.path || '').join('/');
  if (path === 'admin') return res.status(400).json({ error: 'supabase' });
  const url = (process.env.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const key = (process.env.SUPABASE_KEY || '').trim();
  if (!url || !key) return res.status(500).json({ error: 'bad', hint: 'Set SUPABASE_URL and SUPABASE_KEY in Vercel, then redeploy.' });
  if (!['GET', 'POST', 'DELETE'].includes(req.method) || !/^(time|visits|trees(\/[a-z0-9]+)*)$/i.test(path))
    return res.status(404).json({ error: 'notfound' });
  try {
    const headers = { apikey: key, 'Content-Type': 'application/json' };
    if (key.startsWith('eyJ')) headers.Authorization = 'Bearer ' + key;
    const r = await fetch(url + '/rest/v1/rpc/pp_api', {
      method: 'POST', headers,
      body: JSON.stringify({ path, key: req.headers['x-access'] || '', body: req.body || null, method: req.method }),
    });
    const out = await r.json().catch(() => ({}));
    if (r.ok) return res.status(200).json(out);
    res.status(400).json({ error: KNOWN.includes(out.message) ? out.message : 'bad' });
  } catch (e) {
    res.status(502).json({ error: 'bad' });
  }
};
