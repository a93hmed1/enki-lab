// ENKI LAB auto-publish: records today's Short from the site in a headless browser,
// converts it to MP4 and uploads it to YouTube.
// Env: SITE_URL (default http://localhost:8080/), DATE (YYYY-MM-DD, default today in Baghdad),
//      DRY_RUN=1 (record only, no upload), YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN,
//      YT_PRIVACY (public | unlisted | private, default public), OUT_DIR (default out).
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const env = process.env;
const SITE = env.SITE_URL || 'http://localhost:8080/';
const OUT = env.OUT_DIR || 'out';
const NO_KEYS = !env.YT_REFRESH_TOKEN;
const DRY = env.DRY_RUN === '1' || env.DRY_RUN === 'true' || NO_KEYS;
if (NO_KEYS && !(env.DRY_RUN === '1' || env.DRY_RUN === 'true')) console.log('::warning::YouTube secrets are not set yet: recording only, no upload.');
const day = env.DATE || new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10); // Baghdad = UTC+3
mkdirSync(OUT, { recursive: true });

// ---------- 1. record ----------
console.log(`Recording ENKI LAB Short for ${day} from ${SITE}`);
const browser = await chromium.launch({
  args: ['--autoplay-policy=no-user-gesture-required', ...(env.CHROME_ARGS || '').split(' ').filter(Boolean), '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'],
});
let res;
try {
  const page = await browser.newPage({ viewport: { width: 430, height: 900 } });
  page.on('pageerror', e => console.log('page error:', e.message));
  await page.goto(SITE, { waitUntil: 'load' });
  await page.waitForFunction(() => typeof window.enkiAuto === 'function', null, { timeout: 30000 });
  await page.waitForTimeout(1500); // let events.json load
  res = await page.evaluate(
    ([k, o]) => window.enkiAuto(k, o),
    [day, { dur: +(env.DUR || 30), q: env.QUALITY || '1080', fps: +(env.FPS || 30) }],
  );
} finally {
  await browser.close();
}
const raw = join(OUT, `raw.${res.ext}`);
writeFileSync(raw, Buffer.from(res.b64, 'base64'));
console.log(`Recorded "${res.title}" (${res.dur}s, ${res.ext}, ${(statSync(raw).size / 1048576).toFixed(1)} MB)`);

try {
  const fr = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=avg_frame_rate', '-of', 'csv=p=0', raw]).toString().trim();
  const [n, d] = fr.split('/').map(Number);
  console.log(`Recorded frame rate: ${d ? (n / d).toFixed(1) : fr} fps`);
} catch {}

// ---------- 2. convert to a clean MP4 (H.264 + AAC, 1080x1920) ----------
const mp4 = join(OUT, 'short.mp4');
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', raw,
  '-vf', 'scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2,fps=30',
  '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p',
  '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', mp4], { stdio: 'inherit' });

// small copy under 5 MB (Make.com free plan limit), two-pass so quality stays close to the original
const small = join(OUT, 'short-small.mp4');
{
  const dur = parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp4]).toString()) || 30;
  const vb = Math.floor((4.4 * 8 * 1048576 / dur - 96000) / 1000);
  const base = ['-y', '-loglevel', 'error', '-i', mp4, '-c:v', 'libx264', '-preset', 'slow', '-b:v', `${vb}k`, '-passlogfile', join(OUT, 'ff2pass')];
  execFileSync('ffmpeg', [...base, '-pass', '1', '-an', '-f', 'null', '/dev/null'], { stdio: 'inherit' });
  execFileSync('ffmpeg', [...base, '-pass', '2', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', small], { stdio: 'inherit' });
  console.log(`Small copy: ${(statSync(small).size / 1048576).toFixed(2)} MB`);
}

// ---------- 3. title, description, tags from the site's own text ----------
const meta = res.meta;
const descPart = (meta.split(/Description:\n/)[1] || meta).trim();
const hashtags = [...new Set(meta.match(/#[\p{L}\p{N}_]+/gu) || [])];
let title = res.title.replace(/[<>]/g, '').trim();
if (!/#shorts/i.test(title) && title.length + 8 <= 100) title += ' #shorts';
title = title.slice(0, 100);
const tags = hashtags.map(t => t.slice(1)).filter(t => t.length <= 30).slice(0, 15);
const info = { date: day, title, description: descPart.slice(0, 4900), tags, event: res.ev, code: res.code };
writeFileSync(join(OUT, 'info.json'), JSON.stringify(info, null, 2));
console.log('Title:', title);

if (DRY) { console.log('DRY_RUN: skipping upload. Files in', OUT); process.exit(0); }

// ---------- 4. upload to YouTube ----------
for (const k of ['YT_CLIENT_ID', 'YT_CLIENT_SECRET', 'YT_REFRESH_TOKEN'])
  if (!env[k]) { console.error(`Missing secret ${k}`); process.exit(1); }

const tok = await fetch('https://oauth2.googleapis.com/token', {
  method: 'POST',
  headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  body: new URLSearchParams({ client_id: env.YT_CLIENT_ID, client_secret: env.YT_CLIENT_SECRET,
    refresh_token: env.YT_REFRESH_TOKEN, grant_type: 'refresh_token' }),
}).then(r => r.json());
if (!tok.access_token) { console.error('Token error:', JSON.stringify(tok)); process.exit(1); }

const body = readFileSync(mp4);
const init = await fetch('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', {
  method: 'POST',
  headers: { Authorization: `Bearer ${tok.access_token}`, 'Content-Type': 'application/json; charset=UTF-8',
    'X-Upload-Content-Type': 'video/mp4', 'X-Upload-Content-Length': String(body.length) },
  body: JSON.stringify({
    snippet: { title, description: info.description, tags, categoryId: '28', defaultLanguage: 'en' },
    status: { privacyStatus: env.YT_PRIVACY || 'public', selfDeclaredMadeForKids: false },
  }),
});
const loc = init.headers.get('location');
if (!init.ok || !loc) { console.error('Upload init failed:', init.status, await init.text()); process.exit(1); }
const up = await fetch(loc, { method: 'PUT', headers: { 'Content-Type': 'video/mp4' }, body });
const out = await up.json();
if (!up.ok) { console.error('Upload failed:', up.status, JSON.stringify(out)); process.exit(1); }
console.log(`Uploaded: https://youtube.com/shorts/${out.id} (privacy: ${out.status?.privacyStatus})`);
writeFileSync(join(OUT, 'info.json'), JSON.stringify({ ...info, videoId: out.id }, null, 2));
