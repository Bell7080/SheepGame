// 화면을 눌러 끝까지 돌려 보는 점검: npm i --no-save puppeteer-core 후 node tools/autoplay.mjs <씨앗> <도움 0~1>. 도움은 적 리더 체력을 1로 만들 확률
import p from 'puppeteer-core';
const seed=+process.argv[2],help=+process.argv[3];
const b=await p.launch({executablePath:process.env.CHROME??'/usr/bin/google-chrome',args:['--no-sandbox','--mute-audio'],headless:true});const g=await b.newPage();await g.setViewport({width:1280,height:720});g.on('pageerror',e=>console.log(seed,'ERR',e.message,e.stack?.slice(0,400)));
await g.goto('file://'+process.cwd()+'/dist/index.html');await g.waitForFunction(()=>window.__game&&document.querySelector('.start'));
const r=await g.evaluate(async(seed,help)=>{const G=__game;G.clock.speed=0;G.seed=seed;const S=()=>new Promise(r=>setTimeout(r,4));const q=s=>[...document.querySelectorAll(s)].filter(e=>!e.disabled&&e.offsetParent!==null);const R=Math.random,pick=a=>a[Math.floor(R()*a.length)];const seen={},foes={};let t0=Date.now(),last=null;
const tap=(e,x,y)=>{const r=e.getBoundingClientRect();x??=r.x+r.width/2;y??=r.y+r.height/2;e.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:x,clientY:y,button:0}))};
for(let i=0;Date.now()-t0<40000;i++){await S();const sc=document.getElementById('stage').dataset.scene;seen[sc]=(seen[sc]??0)+1;
 const ov=q('.overlay button, .overlay .btn');if(ov.length){ov[ov.length-1].click();continue}
 if(sc==='title'){q('.start')[0]?.click();continue}
 if(sc==='ending')return {seen,foes,done:G.run.done,region:G.run.region,i,deck:G.run.deck.length};
 if(sc==='map'){pick(q('.node.open'))?.click();continue}
 if(sc==='battle'){const v=G.battle,b=v?.b;const sp=q('.spoils button');if(sp.length){pick(sp).click();seen.spoils=(seen.spoils??0)+1;continue}const hk=q('.tray.hookable .die');if(hk.length&&!v.busy&&R()<.5){hk[0].click();continue}const rb=q('.result button');if(rb.length){rb[0].click();continue}if(!b||v.busy||b.over)continue;const ok=q('.guide .btn');if(ok.length){ok[0].click();continue}
  if(b!==last){last=b;foes[b.foe.name]=(foes[b.foe.name]??0)+1;}if(R()<help&&b.e.hp>1)b.e.hp=1;
  const ui=document.querySelectorAll('.unit').length,si=b.p.board.length+b.e.board.length;if(ui!==si)return{MISMATCH:[ui,si]};if(document.querySelectorAll('.hcard').length!==b.p.hand.length)return{HAND:1};
  const h=q('.hcard.can');if(h.length&&R()<.9){tap(pick(h));await S();const gr=document.querySelector('.boardbg');const r=document.getElementById('stage').getBoundingClientRect();tap(gr,r.x+640,r.y+440);continue}
  const u=q('.unit.mine');if(u.length>1&&R()<.4){const e=pick(u),r=e.getBoundingClientRect(),o=(t,x)=>e.dispatchEvent(new PointerEvent(t,{bubbles:true,clientX:x,clientY:r.y+40,button:0}));tap(e,r.x+40,r.y+40);await S();const x=200+R()*900;o('pointermove',x);await S();o('pointerup',x);continue}
  const t=q('.more');if(t.length){t[0].click();continue}
  if(R()<.1){pick(q('.item'))?.click();await S();const k=q('.unit.target');if(k.length&&!v.busy)tap(pick(k));continue}
  const tw=[...b.p.board].find(a=>b.p.board.some(c=>c!==a&&c.id===a.id));if(tw&&R()<.6){const o=b.p.board.find(c=>c!==tw&&c.id===tw.id),E=x=>document.querySelector('.unit[data-uid="'+x.uid+'"]'),A=E(tw).getBoundingClientRect(),C=E(o).getBoundingClientRect(),F=E(tw),oo=(t,x,y)=>F.dispatchEvent(new PointerEvent(t,{bubbles:true,clientX:x,clientY:y,button:0}));oo('pointerdown',A.x+A.width/2,A.y+60);await S();const st=document.getElementById('stage').getBoundingClientRect();oo('pointermove',parseFloat(E(o).style.left)+st.x,368+st.y);await S();oo('pointerup',parseFloat(E(o).style.left)+st.x,368+st.y);seen.merge=(seen.merge??0)+1;continue}const mo=q('.more');if(mo.length&&R()<.6){mo[0].click();seen.more=(seen.more??0)+1;continue}q('.endturn')[0]?.click();continue}
 pick(q('.scene .choice,.scene button'))?.click();}
return {TIMEOUT:document.getElementById('stage').dataset.scene,seen,foes,busy:G.battle?.busy,over:G.battle?.b.over,html:document.querySelector('.scene').innerText.slice(0,300)}},seed,help);
console.log(seed,JSON.stringify(r));await b.close();
