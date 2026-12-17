const { chromium } = require('/Users/mozi/.nvm/versions/node/v25.9.0/lib/node_modules/@playwright/cli/node_modules/playwright-core');
const path=require('path');
(async()=>{
 const b=await chromium.launch({executablePath:'/Users/mozi/Library/Caches/ms-playwright/chromium_headless_shell-1259/chrome-headless-shell-mac-arm64/chrome-headless-shell'});
 const p=await b.newPage({viewport:{width:1440,height:900},deviceScaleFactor:2});
 for(const n of ['criador','influencia','advocacia','agentes','whatsapp']){
  await p.goto('file://'+path.join(__dirname,n+'.html'));
  await p.screenshot({path:path.join(__dirname,'..',n+'.png')});
 }
 await b.close();
})();
