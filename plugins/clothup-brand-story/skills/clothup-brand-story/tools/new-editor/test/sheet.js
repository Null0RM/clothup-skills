const OUT=(process.env.OUT||'/tmp/clothup-test').replace(/\/$/,'')+'/',URL_=process.env.URL_||'http://127.0.0.1:8123/';require('fs').mkdirSync(OUT,{recursive:true});
const {chromium}=require('./browser.js');(async()=>{
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.stack));
await p.goto(URL_);await p.waitForFunction(()=>window.editor&&document.querySelector('#strip canvas'));await p.waitForTimeout(2000);
for(const ep of await p.evaluate(()=>Object.keys(START))){const d=await p.evaluate(async ep=>{editor.go(ep);const cards=editor.deck.cards;for(let i=0;i<60&&cards.flatMap(c=>c.items).some(x=>x.src&&!editor.res(x.src));i++)await new Promise(r=>setTimeout(r,200));
 const w=480,h=600,S=document.createElement('canvas');S.width=w*4;S.height=h*Math.ceil(cards.length/4);const g=S.getContext('2d'),c=document.createElement('canvas');c.width=1080;c.height=1350;g.fillStyle='#888';g.fillRect(0,0,9999,9999);
 const over=[];cards.forEach(k=>k.items.forEach(it=>{if(it.t==='text'&&/\[[^\]]*\]/.test(it.text))over.push([k.key,'자리 표시',it.text.slice(0,14)])}));cards.forEach((k,i)=>{Draw.drawCard(c.getContext('2d'),k,.7,editor.res);g.drawImage(c,i%4*w+4,(i>>2)*h+4,w-8,h-8);for(const it of k.items.filter(x=>x.t==='text')){const bx=editor.box(it);if(bx.x+bx.w>1020||bx.y+bx.h>1320)over.push([k.key,it.text.slice(0,12),Math.round(bx.x+bx.w),Math.round(bx.y+bx.h)])}
  const T=k.items.filter(x=>x.t==='text').map(x=>[x.text.slice(0,10),editor.box(x)]);T.forEach(([n,a],q)=>T.slice(q+1).forEach(([m,b])=>{if(a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h-4&&b.y<a.y+a.h-4)over.push([k.key,'겹침',n,m])}))});return [S.toDataURL('image/jpeg',.88),over]},ep);
 console.log(ep,JSON.stringify(d[1]));require('fs').writeFileSync(OUT+`s_${ep}.jpg`,Buffer.from(d[0].split(',')[1],'base64'))}
console.log(errs.join('\n')||'ok');await b.close()})()
