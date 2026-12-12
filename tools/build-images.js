// Gera assets/og.png (1200x630) e assets/apple-touch-icon.png (180x180) a partir de tools/og.html.
// Uso: node tools/build-images.js   (precisa de playwright instalado)
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  await p.goto('file://' + path.resolve(__dirname, 'og.html'));
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: path.resolve(__dirname, '../assets/og.png'), clip: { x: 0, y: 0, width: 1200, height: 630 } });
  await p.evaluate(() => document.body.classList.add('icon-mode'));
  await p.screenshot({ path: path.resolve(__dirname, '../assets/apple-touch-icon.png'), clip: { x: 0, y: 0, width: 180, height: 180 } });
  await b.close();
})();
