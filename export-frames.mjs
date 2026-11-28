/* Frame exporter for the GitHub Actions render test — lorong sempit.
   Based on export-frames-local.mjs (kamar-kecil 3D), whose --disable-gpu fix
   kills the stale-tile ghosting on software GL. Added --disable-dev-shm-usage
   for GitHub runners (small /dev/shm). Renders a frame RANGE so matrix jobs
   can split the clip: START/END env vars, frames named f%05d.png globally.
   Usage (local):  URL="http://127.0.0.1:5178/index.html?clean=1" FPS=30 OUT=frames \
      START=0 END=30 node export-frames.mjs
   Then: ffmpeg -y -framerate 30 -i frames/f%05d.png -c:v libx264 -pix_fmt yuv420p -crf 18 -an out.mp4 */
import puppeteer from 'puppeteer';
import { mkdir } from 'node:fs/promises';

const URL   = process.env.URL   || 'http://127.0.0.1:5178/index.html?clean=1';
const FPS   = Number(process.env.FPS   || 30);
const OUT   = process.env.OUT   || 'frames';
const START = Number(process.env.START || 0);
const END   = Number(process.env.END   || 0); // 0 = full duration
await mkdir(OUT, { recursive: true });

const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu', '--disable-dev-shm-usage'] });
const page = await browser.newPage();
await page.setViewport({ width: 1080, height: 1920, deviceScaleFactor: 1 });
await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
// NB: networkidle0 never fires against python http.server (HTTP/1.1 keep-alive
// holds idle connections open); OPENER.ready below is the real readiness gate.
await page.waitForFunction('window.OPENER && window.OPENER.ready && (!window.OPENER.clipsReady || window.OPENER.clipsReady())', { timeout: 120000 });
await page.evaluate(() => document.fonts.ready);
await page.evaluate(() => { window.OPENER.tl.pause(0); });

const { VW, VH } = await page.evaluate(() => ({ VW: window.OPENER.W || 1080, VH: window.OPENER.H || 1920 }));
const DURATION = await page.evaluate(() => window.OPENER.DURATION);
const total = END > 0 ? END : Math.ceil(DURATION * FPS);
console.log(`${total - START} frames @ ${FPS} fps (${DURATION}s) -> ${OUT}/ [${START}..${total})`);

for (let i = START; i < total; i++) {
    const t = i / FPS;
    // double-seek, snap.mjs style: GSAP writes styles, render loop draws, seek again
  await page.evaluate(async (time) => {
        window.OPENER.seek(time);
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        window.OPENER.seek(time);
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  }, t);
    await page.screenshot({
          path: `${OUT}/f${String(i).padStart(5, '0')}.png`,
          clip: { x: 0, y: 0, width: VW, height: VH },
          fromSurface: false, // forces a fresh paint; default reuses the compositor surface (stale-tile ghost)
    });
    if (i % 10 === 0) process.stdout.write(`\r${i}/${total}  ${t.toFixed(1)}s`);
}
console.log(`\nselesai — ${total - START} frame di ${OUT}/`);
await browser.close();
