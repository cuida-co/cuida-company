// Converte social/destaques/*.svg em PNG 1080x1920 e gera _conferencia-circulo.png (como o Instagram recorta). Uso: node tools/render-destaques.js
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const dir = path.resolve(__dirname, '../social/destaques');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  const names = fs.readdirSync(dir).filter(f => f.endsWith('.svg')).map(f => f.replace(/\.svg$/, '')).sort();
  for (const n of names) { await p.goto('file://' + path.join(dir, n + '.svg')); await p.screenshot({ path: path.join(dir, n + '.png') }); fs.unlinkSync(path.join(dir, n + '.svg')); }
  const cells = names.map(n => `<div class="c"><img src="${n}.png"><span>${n.replace('destaque-','')}</span></div>`).join('');
  fs.writeFileSync(path.join(dir, '_folha.html'), `<style>body{margin:0;padding:30px;background:#e9e9e9;font:13px monospace;display:flex;flex-wrap:wrap;gap:26px}
  .c{text-align:center}.c img{width:170px;height:170px;object-fit:cover;object-position:center;border-radius:50%;display:block}.c span{display:block;margin-top:6px}</style>${cells}`);
  const q = await b.newPage({ viewport: { width: 1000, height: 480 } }); await q.goto('file://' + path.join(dir, '_folha.html'));
  await q.screenshot({ path: path.join(dir, '_conferencia-circulo.png') }); fs.unlinkSync(path.join(dir, '_folha.html'));
  await b.close(); console.log(names.length, 'capas em', dir);
})();
