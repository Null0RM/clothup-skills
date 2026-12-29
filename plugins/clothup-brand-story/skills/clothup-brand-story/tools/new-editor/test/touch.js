// 휴대폰에서 화면을 넘길 때 글이 딸려 가지 않는지, 고른 것만 옮겨지는지, 카드 밖으로 안 나가는지
const {chromium}=require('./browser.js');(async()=>{const b=await chromium.launch();const x=await b.newContext({viewport:{width:390,height:760},hasTouch:true,isMobile:true,deviceScaleFactor:2});const p=await x.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.stack));
await p.goto(process.env.URL_||'http://127.0.0.1:8123/');await p.waitForFunction(()=>window.editor&&document.querySelector('#strip canvas'));await p.waitForTimeout(1500);
const cdp=await x.newCDPSession(p),pos=()=>p.evaluate(()=>{const c=editor.deck.cards[0],t=c.items.find(i=>i.size===88);return{y:t.y,x:t.x,py:c.items[0].py,scroll:Math.round(scrollY)}});
const pt=async(cx,cy)=>p.evaluate(([cx,cy])=>{const r=document.querySelector('#card').getBoundingClientRect();return[r.left+cx*r.width/1080,r.top+cy*r.height/1350]},[cx,cy]);
const swipe=async(from,dy)=>{const[a,c]=from;await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:a,y:c}]});for(let i=1;i<=12;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:a,y:c+dy*i/12}]});await p.waitForTimeout(16)}await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.waitForTimeout(500)};
const s0=await pos();await swipe(await pt(400,1100),-200);const s1=await pos();
await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(200);const t=await pt(400,1100);await p.touchscreen.tap(...t);await p.waitForTimeout(500);const tap=await p.evaluate(()=>[scrollY,document.querySelector("#panel .on textarea")?.value,document.activeElement.id||document.activeElement.tagName]);
await swipe(await pt(400,1100),-120);const s2=await pos();await swipe(await pt(400,s2.y+60),600);const s3=await pos();
console.log(JSON.stringify({처음:s0,누름:tap,'그냥 쓸기':s1,'고르고 끌기':s2,'밖으로 끌기':s3}),errs.join('\n')||'ok');await b.close()})()
