import { chromium } from '/private/tmp/claude-501/s/210697016820/scratchpad/pw/node_modules/playwright-core/index.mjs';
import { pathToFileURL, fileURLToPath } from 'url';
import path from 'path';
const dir = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(dir, '..');
const jobs = {
  ether: ['ether.html', '', 1440, 900],
  'ether-mobile': ['ether.html', '?m=1', 390, 844],
  orbitas: ['orbitas.html', '', 1440, 900],
  laroia: ['laroia.html', '', 1440, 900],
};
const only = process.argv.slice(2);
const b = await chromium.launch({ executablePath: process.env.HOME + '/Library/Caches/ms-playwright/chromium-1259/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing' });
for (const [name, [file, q, w, h]] of Object.entries(jobs)) {
  if (only.length && !only.includes(name)) continue;
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: name === 'ether-mobile' ? 3 : 2 });
  const p = await ctx.newPage();
  await p.goto(pathToFileURL(path.join(dir, file)).href + q, { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(400);
  await p.screenshot({ path: path.join(out, name + '.png') });
  await ctx.close();
}
await b.close();
