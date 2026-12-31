// Fungsi Vercel: perantara ke tikwm.com (layanan pihak ketiga, bukan API resmi TikTok).
const { Readable } = require('node:stream');
const cocok = (alamat, daftar) => {
  try {
    const u = new URL(alamat);
    return u.protocol === 'https:' && daftar.some(d => u.hostname === d || u.hostname.endsWith('.' + d));
  } catch { return false; }
};
const MEDIA = ['tikwm.com', 'tiktokcdn.com', 'tiktokcdn-us.com', 'tiktokcdn-eu.com', 'tiktokv.com', 'muscdn.com'];

module.exports = async (req, res) => {
  const { url, media } = req.query;
  try {
    if (media) {
      if (!cocok(media, MEDIA)) return res.status(400).json({ error: 'Alamat media tidak diizinkan' });
      const r = await fetch(media);
      if (!r.ok || !cocok(r.url, MEDIA)) return res.status(502).json({ error: 'Media tidak bisa diambil' });
      res.setHeader('Content-Type', r.headers.get('content-type') || 'application/octet-stream');
      return Readable.fromWeb(r.body).pipe(res);
    }
    if (!cocok(url, ['tiktok.com'])) return res.status(400).json({ error: 'Tempel link TikTok yang benar' });
    const r = await fetch('https://www.tikwm.com/api/?url=' + encodeURIComponent(url));
    const j = await r.json();
    if (j.code !== 0 || !j.data) return res.status(502).json({ error: j.msg || 'Video tidak ditemukan' });
    const penuh = a => a && new URL(a, 'https://www.tikwm.com').href;
    res.json({ judul: j.data.title || 'TikTok', pembuat: j.data.author?.unique_id || '', video: penuh(j.data.play), audio: penuh(j.data.music) });
  } catch { res.status(502).json({ error: 'Layanan TikTok sedang tidak bisa dihubungi' }); }
};
