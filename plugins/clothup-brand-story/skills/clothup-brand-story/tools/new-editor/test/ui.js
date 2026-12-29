const OUT=(process.env.OUT||'/tmp/clothup-test').replace(/\/$/,'')+'/',URL_=process.env.URL_||'http://127.0.0.1:8123/';require('fs').mkdirSync(OUT,{recursive:true});
const {chromium}=require('./browser.js'),fs=require('fs');(async()=>{
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1440,height:900}});const errs=[];p.on('pageerror',e=>errs.push(e.stack));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
await p.addInitScript(()=>{const docs={},subs={};window.__docs=docs;const blobs={};window.claude={use:async n=>({
 db:{doc:k=>({onSnapshot(f){(subs[k]??=[]).push(f);setTimeout(()=>f({exists:k in docs,data:()=>docs[k],metadata:{fromCache:false}}),50)},async set(v){docs[k]=v;(subs[k]||[]).forEach(f=>f({exists:true,data:()=>v,metadata:{}}))}})},
 sample:{limits:async()=>({images:true}),json:async(t)=>{window.__prompt=t;return {say:'고쳤어요.',edits:[{card:1,id:editor.deck.cards[0].items[3].id,set:{size:70}},{card:2,copy:true},{card:3,set:{bg:'#ffffff'}},{card:1,moveTo:2},{card:99,delete:true}]}}},
 comments:{openComposer:async()=>{}},downloads:{save:async({filename,data})=>{window.__saved=[filename,data.size,data]}},assets:{upload:async()=>({id:'up1'})}})[n]};window.__subs=subs;});
await p.goto(URL_);await p.waitForFunction(()=>window.editor&&document.querySelector('#strip canvas'));await p.waitForTimeout(1200);
const out={};const q=(f,a)=>p.evaluate(f,a);const order=()=>q(()=>editor.deck.cards.map(c=>c.key).join());
out.saved0=await p.textContent('#saved');
const box=await (await p.$('#card')).boundingBox();
const px0=await q(()=>editor.deck.cards[0].items[0].py);await p.mouse.move(box.x+200,box.y+120);await p.mouse.down();await p.mouse.move(box.x+200,box.y+60,{steps:5});await p.mouse.up();out.drag=[px0,await q(()=>editor.deck.cards[0].items[0].py)];
await p.waitForTimeout(1100);out.saved=await p.textContent('#saved');out.docs=await q(()=>Object.keys(__docs));
await p.click('#undo');out.undone=await q(()=>editor.deck.cards[0].items[0].py);
await p.click('text=복사');await p.click('text=뒤로');out.order=await order();out.strip=await p.$$eval('#strip button',x=>x.length);out.all=await p.textContent('#all');
await p.click('#undo');await p.click('#undo');out.order2=await order();
await p.click('#eps button:last-child');out.tab=await q(()=>[editor.ep,document.querySelector('#saved').textContent]);
await p.click('#eps button:nth-child(1)');await p.fill('#wish','제목 줄여줘');await p.click('#send');await p.waitForFunction(()=>/고쳤어요/.test(document.querySelector('#answer').textContent),null,{timeout:15000}).catch(async()=>console.log('ANS',await p.textContent('#answer'),errs));out.ask=[await order(),await q(()=>editor.deck.cards[1].items[3].size),await q(()=>editor.deck.cards[2].bg),await p.textContent('#answer')];out.promptLen=await q(()=>__prompt.length);
await p.click('#undo');out.afterAskUndo=await order();
// photo swap
await p.click('.item .name');await p.waitForTimeout(200);await p.screenshot({path:OUT+'ui2.png'});const [fc]=await Promise.all([p.waitForEvent('filechooser'),p.click('text=사진 바꾸기')]);await fc.setFiles(require('path').join(__dirname,'../base/img/mood.jpg'));await p.waitForTimeout(800);out.swap=await q(()=>[editor.deck.cards[0].items[0].src,!!editor.res('up1')]);await p.click('#undo');
// remote change
await q(()=>{const d=JSON.parse(JSON.stringify(editor.deck));d.cards[0].items[3].text='원격';d.cards.pop();const v={deck:JSON.stringify(d),by:'claude'};__docs['deck/ep1']=v});await p.waitForTimeout(1200);
await q(()=>{const d=JSON.parse(JSON.stringify(editor.deck));d.cards[0].items[3].text='원격';d.cards.pop();const v={deck:JSON.stringify(d),by:'claude'};__subs['deck/ep1'].forEach(f=>f({exists:true,data:()=>v,metadata:{}}))});await p.waitForTimeout(300);out.remote=await q(()=>[editor.deck.cards[0].items[3].text,editor.deck.cards.length,document.querySelectorAll('#strip button').length]);await p.click('#undo');out.remoteUndo=await q(()=>editor.deck.cards.length);
for(const [e,i] of [['ep1',await q(()=>editor.deck.cards.findIndex(c=>Draw.moves(c,editor.res)))]].filter(x=>x[1]>=0)){await q(e=>editor.go(e),e);await p.waitForTimeout(500);const r=await p.evaluate(async i=>{const bl=await editor.make(i);const a=new Uint8Array(await bl.arrayBuffer());let s='';for(let k=0;k<a.length;k+=32768)s+=String.fromCharCode(...a.subarray(k,k+32768));return btoa(s)},i).catch(e=>'ERR '+e.message.slice(0,200));if(r.startsWith('ERR'))out['mp4'+e]=r;else fs.writeFileSync(OUT+`${e}-${i+1}.mp4`,Buffer.from(r,'base64'))}
await q(()=>{for(const k of Object.keys(START).reverse())editor.go(k)});out.mv=await q(()=>editor.deck.cards.map(c=>Draw.moves(c,editor.res)));
await p.click('#one');await p.waitForFunction(()=>window.__saved,null,{timeout:60000});out.one=await q(()=>__saved?.slice(0,2));out.playHidden=await q(()=>document.querySelector('#play').hidden);
await p.click('#strip button:last-child');out.last=await q(()=>[document.querySelector('#one').textContent,document.querySelector('#play').hidden,document.querySelector('#owner').hidden]);
await p.click('#all');await p.waitForFunction(()=>/zip/.test(window.__saved?.[0]||''),null,{timeout:60000});const z=await p.evaluate(async()=>{const a=new Uint8Array(await __saved[2].arrayBuffer());let s='';for(let k=0;k<a.length;k+=32768)s+=String.fromCharCode(...a.subarray(k,k+32768));return btoa(s)});fs.writeFileSync(OUT+'a.zip',Buffer.from(z,'base64'));
out.mobile=await (async()=>{await p.setViewportSize({width:390,height:844});await p.waitForTimeout(300);await p.screenshot({path:OUT+'m.png'});return q(()=>document.documentElement.scrollWidth)})();
console.log(JSON.stringify(out,null,1),errs.join('\n')||'no errors');await b.close()})()
