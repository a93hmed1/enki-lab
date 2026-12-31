// ENKI LAB weekly Shorts: plans the publishing slots for a range of days, records every Short
// from the site in a headless browser, converts it to MP4 and writes a thumbnail and plan.json.
// Publishing is done afterwards through vidIQ (see .github/workflows/auto-publish.yml).
// Env: SITE_URL (default http://localhost:8080/), START (YYYY-MM-DD, default tomorrow in Baghdad),
//      DAYS (default 7), OUT_DIR (default out), MIN_LEAD_MIN (skip slots sooner than this, default 45).
import { chromium } from 'playwright';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync, statSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const env = process.env;
const SITE = env.SITE_URL || 'http://localhost:8080/';
const OUT = env.OUT_DIR || 'out';
const TZ = '+03:00'; // Baghdad
const bagNow = () => new Date(Date.now() + 3 * 3600e3);
const addDays = (k, n) => new Date(Date.parse(k + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const START = env.START || addDays(bagNow().toISOString().slice(0, 10), 1);
const DAYS = +(env.DAYS || 7);
const LEAD = +(env.MIN_LEAD_MIN || 45) * 60e3;
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({
  args: ['--autoplay-policy=no-user-gesture-required', '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'],
});
const page = await browser.newPage({ viewport: { width: 430, height: 900 } });
page.on('pageerror', e => console.log('page error:', e.message));
async function open() {
  await page.goto(SITE + '?t=' + Date.now(), { waitUntil: 'load' });
  await page.waitForFunction(() => typeof window.enkiAuto === 'function', null, { timeout: 30000 });
  await page.waitForTimeout(1500); // events.json
}

// ---------- 1. plan the slots ----------
await open();
const missing = await page.evaluate(([k]) => window.enkiNoBadge(k, 45), [START]);
if (missing.length) console.log(`::warning::No badge for: ${missing.join(', ')}`);
const big = e => e.emoji === '🔥' || e.kind === 'tournament';
const slots = [];
for (let i = 0; i < DAYS; i++) {
  const k = addDays(START, i);
  const E = await page.evaluate(d => window.enkiDay(d), k);
  const T = (await page.evaluate(d => window.enkiDay(d), addDays(k, 1))).filter(e => big(e) && e.date === addDays(k, 1));
  const at = (d, h) => `${d}T${h}:00${TZ}`;
  // 18:00 main slot: the day's top event, else a free battle or simulation
  slots.push({ date: k, publishAt: at(k, '18:00'), evId: E[0]?.id, vi: 0 });
  // 12:00 only on busy days (two or more events)
  if (E.length >= 2) slots.push({ date: k, publishAt: at(k, '12:00'), evId: E[1].id, vi: 0 });
  // 01:00 night slot: third event of a busy day, else tomorrow's big match preview, else free
  const night = E[2] ? { evId: E[2].id, vi: 0 } : T[0] ? { evId: T[0].id, vi: 1, preview: true } : { free: true };
  slots.push({ date: k, publishAt: at(addDays(k, 1), '01:00'), ...night });
}
const now = Date.now();
const todo = slots.filter(s => Date.parse(s.publishAt) - now > LEAD).sort((a, b) => a.publishAt.localeCompare(b.publishAt));
console.log(`Planned ${todo.length} Shorts from ${START} for ${DAYS} days`);

// ---------- 2. record each slot ----------
const probe = f => {
  const st = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,width,height', '-of', 'json', f]).toString()).streams || [];
  const v = st.find(x => x.codec_type === 'video') || {}, hasA = st.some(x => x.codec_type === 'audio');
  let mean = -99;
  if (hasA) { const o = String(spawnSync('ffmpeg', ['-hide_banner', '-i', f, '-af', 'volumedetect', '-vn', '-f', 'null', '-']).stderr); const m = o.match(/mean_volume: (-?[\d.]+) dB/); if (m) mean = +m[1]; }
  return { w: v.width, h: v.height, hasA, mean };
};
const plan = [];
const used = [];
for (const [n, s] of todo.entries()) {
  const id = s.publishAt.slice(0, 16).replace(/[-:]/g, '').replace('T', '-');
  let res = null, raw, mp4, jpg, pr;
  for (let tr = 0; tr < 3; tr++) {
    res = null;
    try {
      await open();
      res = await page.evaluate(([k, o]) => window.enkiAuto(k, o),
        [s.preview ? addDays(s.date, 1) : s.date, { evId: s.evId, vi: s.vi, free: !!s.free, avoid: used, dur: 30, q: '1080', fps: 30, wm: 'both', handle: '@enkilab1' }]);
    } catch (e) { console.log(`retry ${id}: ${e.message}`); continue; }
    raw = join(OUT, `${id}.raw.${res.ext}`); mp4 = join(OUT, `${id}.mp4`); jpg = join(OUT, `${id}.jpg`);
    writeFileSync(raw, Buffer.from(res.b64, 'base64'));
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', raw,
      '-vf', 'scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2,fps=30',
      '-af', 'volume=-1dB,alimiter=limit=0.794:level=false', // measured peaks about -1.3 dBFS after AAC
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p',
      '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', mp4], { stdio: 'inherit' });
    pr = probe(mp4);
    if (pr.w === 1080 && pr.h === 1920 && pr.hasA && pr.mean > -50) break;
    console.log(`::warning::${id} failed checks (size ${pr.w}x${pr.h}, audio ${pr.hasA ? pr.mean + ' dB' : 'none'}), recording again`);
    res = null;
  }
  if (!res) { console.log(`::warning::Could not record ${id}`); continue; }
  if (!s.evId) { used.push(res.key); if (used.filter(x => x.startsWith('s:')).length >= 10) used.splice(0, used.length); }
  // thumbnail: the frame the site picked while recording, else a frame from the middle
  if (res.thumb) {
    const t = join(OUT, `${id}.thumb`); writeFileSync(t, Buffer.from(res.thumb, 'base64'));
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', t, '-vf', 'scale=1080:-2', '-q:v', '3', jpg]);
  } else {
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String(Math.max(1, res.dur * 0.6)), '-i', mp4, '-frames:v', '1', '-q:v', '3', jpg]);
  }
  const meta = res.meta;
  const description = (meta.split(/Description:\n/)[1] || meta).trim().slice(0, 4900);
  const tags = [...new Set(meta.match(/#[\p{L}\p{N}_]+/gu) || [])].map(t => t.slice(1)).filter(t => t.length <= 30).slice(0, 15);
  let title = res.title.replace(/[<>]/g, '').trim();
  if (!/#shorts/i.test(title) && title.length + 8 <= 100) title += ' #shorts';
  plan.push({ id, publishAt: s.publishAt, title: title.slice(0, 100), description, tags,
    event: res.ev ? res.ev.name : null, preview: !!s.preview, code: res.code, dur: res.dur,
    file: `${id}.mp4`, thumb: `${id}.jpg`, mb: +(statSync(mp4).size / 1048576).toFixed(1), audioDb: pr.mean, size: `${pr.w}x${pr.h}` });
  console.log(`[${n + 1}/${todo.length}] ${s.publishAt}  ${title}`);
}
// ---------- 3. contact sheet: one picture with every thumbnail, its time and title ----------
if (plan.length) {
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const day = iso => new Date(iso).toLocaleString('en-GB', { timeZone: 'Asia/Baghdad', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false });
  const { resolve } = await import('node:path');
  const cells = plan.map((p, i) => `<figure><img src="data:image/jpeg;base64,${readFileSync(resolve(OUT, p.thumb)).toString('base64')}"><figcaption><b>${i + 1}. ${esc(day(p.publishAt))}</b><br>${esc(p.title.replace(/ #shorts$/i, ''))}</figcaption></figure>`).join('');
  const sheet = await browser.newPage({ viewport: { width: 1400, height: 800 } });
  await sheet.setContent(`<html><body style="margin:0;padding:20px;background:#0f1320;color:#e8ecf5;font:600 15px DejaVu Sans,sans-serif">
    <div style="font-size:22px;margin:0 0 14px">ENKI LAB · Shorts ${esc(day(plan[0].publishAt))} → ${esc(day(plan[plan.length - 1].publishAt))} (Baghdad time)</div>
    <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:14px">${cells}</div>
    <style>figure{margin:0;background:#1a2033;border-radius:10px;overflow:hidden}img{width:100%;aspect-ratio:9/16;object-fit:cover;display:block}figcaption{padding:8px 10px 10px;line-height:1.35}</style></body></html>`, { waitUntil: 'load' });
  await sheet.screenshot({ path: join(OUT, 'contact.jpg'), fullPage: true, type: 'jpeg', quality: 82 });
}
await browser.close();
writeFileSync(join(OUT, 'plan.json'), JSON.stringify({ start: START, days: DAYS, missingBadges: missing, items: plan }, null, 1));
console.log(`Done: ${plan.length} Shorts`);
