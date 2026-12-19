const { chromium } = require('playwright');
(async()=>{const [,,url,out,...ts]=process.argv;const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>console.log('LOG',m.text()));
await p.goto('file://'+url);
if(!ts.length){await p.screenshot({path:out});}
else for(const t of ts){await p.evaluate(t=>window.draw(+t),t);await p.screenshot({path:out.replace('.png','_'+t+'.png')});}
await b.close();})();
