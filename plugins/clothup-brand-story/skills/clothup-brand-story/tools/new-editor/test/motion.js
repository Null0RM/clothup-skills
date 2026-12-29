const OUT=(process.env.OUT||'/tmp/clothup-test').replace(/\/$/,'')+'/',URL_=process.env.URL_||'http://127.0.0.1:8123/';require('fs').mkdirSync(OUT,{recursive:true});
const {chromium}=require('./browser.js'),fs=require('fs');(async()=>{
const b=await chromium.launch();
await Promise.all(JSON.parse(process.argv[2]).map(async([ep,i])=>{const p=await b.newPage({viewport:{width:1440,height:900}});p.on('pageerror',e=>console.log('ERR',e.message));
 await p.goto(URL_);await p.waitForFunction(()=>window.editor&&document.querySelector('#strip canvas'));await p.evaluate(e=>editor.go(e),ep);await p.waitForTimeout(800);
 const r=await p.evaluate(async i=>{const a=new Uint8Array(await (await editor.make(i)).arrayBuffer());let s='';for(let k=0;k<a.length;k+=32768)s+=String.fromCharCode(...a.subarray(k,k+32768));return [btoa(s),editor.deck.cards.map(c=>Draw.moves(c,editor.res))]},i);
 fs.writeFileSync(OUT+`mv-${ep}-${i+1}.mp4`,Buffer.from(r[0],'base64'));console.log(ep,i+1,r[1].join())}));await b.close()})()
