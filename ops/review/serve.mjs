// The review viewer, ported from the portfolio (18 Dec). Every Loadout review happens here.
// Serves ops/review/viewer.html on http://127.0.0.1:4421/ and passes everything else to the site on :4420.
// Start the site first: npm run build, then npx next start -p 4420. No dependencies.
import { createServer, request } from 'node:http';
import { readFile } from 'node:fs/promises';
const file = new URL('./viewer.html', import.meta.url);
const listing = new URL('../../data/listing.json', import.meta.url);
const SITE = Number(process.env.REVIEW_SITE_PORT || 4420), PORT = Number(process.env.REVIEW_PORT || 4421);
createServer(async (req, res) => {
  const viewer = (req.url === '/' || req.url.startsWith('/?')) && req.headers['sec-fetch-dest'] === 'document';
  if (!viewer) {
    const up = request({ host: '127.0.0.1', port: SITE, path: req.url, method: req.method, headers: { ...req.headers, host: `127.0.0.1:${SITE}` } }, (r) => {
      const h = { ...r.headers }; if (h.location) h.location = h.location.replace(/^https?:\/\/127\.0\.0\.1:\d+/, '');
      res.writeHead(r.statusCode, h); r.pipe(res);
    });
    up.on('error', () => { res.writeHead(502, { 'content-type': 'text/plain' }).end(`the site is not running on :${SITE} (npm run build, then npx next start -p ${SITE})`); });
    req.pipe(up);
    return;
  }
  // the skill pages in the picker come from the listing, so a new skill shows up without editing the viewer
  let ids = [];
  try { ids = JSON.parse(await readFile(listing, 'utf8')).skills; } catch {}
  const html = (await readFile(file, 'utf8')).replace('__SKILLS__', JSON.stringify(ids));
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
  res.end(html);
}).listen(PORT, '127.0.0.1', () => console.log(`review viewer: http://127.0.0.1:${PORT}/ (the site from :${SITE})`));
