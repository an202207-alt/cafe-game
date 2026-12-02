/* memory.js — نظام الذكريات اللي تنلعب (المقهى)
   --------------------------------------------------------------------------
   A memory is a small playable room drawn on its own canvas over the café. The café keeps running underneath
   (dimmed), so when the memory ends everything is exactly where it was: people, cups, the card, music, dialogue.
     await Memory.run(def)           // def = a memory from memories.js
   def: {id, title, sub, hint, floor, minX, maxX, spawn, speed, music:[level,lowpass], rain,
         draw(g,S,M) background, drawFront(g,S,M) things in front of the player, player(g,x,y,dir,frame,pose,S),
         objects:[{id,x,y,w,h, reach, label, when(S), use(M)}], ambience(M), script(M)}
   Inside script/use, M gives: say, choose, wait, lock(), unlock(), goal(text), used(id), until(fn), walkTo(x),
   set(k,v)/S (state the drawing reads), flash(), sfx.*, loop(name,stopFn), card(title,sub,ms), dom (the frame).
   Controls: ← → or A D (or touch the floor) to walk, E / Space / ↑ (or touch the thing) to use, ↓ / S = crouch.
   All art and sound here are drawn / synthesised in code (temporary until final assets). */
(()=>{'use strict';
const GW=344,GH=192;
let host,cv,g,tip,goalEl,hintEl,cardEl,def,S,M,running=false,raf=0,abortFn=null;
const keys={};let lastBusy=0,wasBusy=false;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,rnd=(a,b)=>a+Math.random()*(b-a);

function css(){if(document.getElementById('memcss'))return;const s=document.createElement('style');s.id='memcss';s.textContent=`
.mem{position:absolute;inset:0;width:100%;height:100%;z-index:2;image-rendering:pixelated;opacity:0;transition:opacity .9s;cursor:pointer;touch-action:none}
.mem.on{opacity:1}
.mtip{position:absolute;z-index:3;transform:translate(-50%,-115%);background:#0d1220e6;color:#e8eefc;border:1px solid #5a6c96;border-radius:6px;padding:1px 10px;font:700 clamp(12px,1.6cqi,17px) Tajawal,sans-serif;white-space:nowrap;pointer-events:none}
.mtip small{color:#9fb0d6;font-weight:500;margin-inline-start:6px}
.mtip[hidden],.mgoal[hidden],.mhint[hidden],.mcard[hidden]{display:none}
.mgoal{position:absolute;z-index:3;top:3%;inset-inline-start:2.5%;background:#0d1220cc;color:#ffd79a;border-inline-start:3px solid #ffb35c;padding:2px 12px;font:700 clamp(13px,1.7cqi,18px) Tajawal,sans-serif;border-radius:4px;pointer-events:none}
.mhint{position:absolute;z-index:3;top:3%;inset-inline-end:2.5%;max-width:46%;background:#0d1220cc;color:#c9d3ea;padding:4px 12px;font:500 clamp(12px,1.45cqi,15px)/1.5 Tajawal,sans-serif;border-radius:6px;pointer-events:none;transition:opacity 1s}
.mcard{position:absolute;inset:0;z-index:5;display:grid;place-items:center;text-align:center;background:#05070dee;color:#e8eefc;transition:opacity .8s}
.mcard h2{font-size:clamp(22px,4cqi,44px);margin:0 0 8px}.mcard p{margin:0;color:#aeb9d4;font-size:clamp(15px,2.1cqi,22px)}
.mtouch{position:absolute;z-index:3;bottom:3%;display:flex;gap:8px;inset-inline-start:2.5%}
.mtouch[hidden]{display:none}
.mtouch button{font:800 18px Tajawal,sans-serif;min-width:52px;min-height:46px;border-radius:10px;border:1px solid #5a6c96;background:#0d1220d9;color:#e8eefc}
.frame.debug .mem{outline:1px dashed #f0f}`;document.head.appendChild(s)}

function build(){if(cv)return;css();const f=host.frame;
 cv=document.createElement('canvas');cv.className='mem';cv.width=GW;cv.height=GH;cv.setAttribute('aria-label','ذكرى');g=cv.getContext('2d');g.imageSmoothingEnabled=false;
 f.insertBefore(cv,host.canvas.nextSibling);
 tip=div('mtip');goalEl=div('mgoal');hintEl=div('mhint');cardEl=div('mcard');
 [cv,tip,goalEl,hintEl,cardEl].forEach(e=>{e.hidden=true});cv.hidden=true;
 cv.addEventListener('pointerdown',onPointer);cv.addEventListener('pointermove',e=>{const p=grid(e);if(S)S.hover=hitObj(p.x,p.y)});
 addEventListener('keydown',e=>{if(!running)return;keys[e.code]=true;
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault();
  if(e.repeat)return;
  if(e.code==='KeyE'||e.code==='ArrowUp'||e.code==='KeyW'||((e.code==='Space'||e.code==='Enter')&&canAct()))useNear();
  if(e.code==='ArrowDown'||e.code==='KeyS')crouch()});
 addEventListener('keyup',e=>{keys[e.code]=false});
 function div(c){const d=document.createElement('div');d.className=c;f.appendChild(d);return d}}

// screen → room coordinates (the memory canvas fills the frame, same shape as the café picture)
function grid(e){const r=cv.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*GW,y:(e.clientY-r.top)/r.height*GH}}
const inR=(x,y,o)=>x>=o.x&&x<=o.x+o.w&&y>=o.y&&y<=o.y+o.h;
const active=o=>!o.done&&(!o.when||o.when(S));
function hitObj(x,y){if(!def)return null;for(let i=def.objects.length-1;i>=0;i--){const o=def.objects[i];if(active(o)&&inR(x,y,o))return o}return null}
// dialogue just closed → ignore the same Space/click so it doesn't also "use" something
const canAct=()=>S&&S.ctrl&&!host.busy&&performance.now()-lastBusy>260;
function onPointer(e){if(!canAct())return;const p=grid(e),o=hitObj(p.x,p.y);
 if(o){S.pending=o;S.target=clamp(o.x+o.w/2,def.minX,def.maxX);if(S.pose==='crouch'&&!o.fromCrouch)S.pose='stand';return}
 if(S.pose==='crouch')return;S.pending=null;S.target=clamp(p.x,def.minX,def.maxX)}
function nearest(){let best=null,bd=1e9;for(const o of def.objects){if(!active(o))continue;const d=Math.abs(S.x-(o.x+o.w/2));if(d<=(o.reach||16)&&d<bd){bd=d;best=o}}return best}
function useNear(){if(!canAct())return;const o=nearest();if(o)use(o)}
async function use(o){if(!S.ctrl)return;S.pending=null;S.target=null;S.ctrl=false;tip.hidden=true;
 const cx=o.x+o.w/2;if(Math.abs(cx-S.x)>2)S.dir=cx>S.x?1:-1;
 try{if(o.use)await o.use(M,o)}finally{o.count=(o.count||0)+1;if(o.once!==false&&!o.repeat)o.done=true;(S.waiters[o.id]||[]).forEach(f=>f(o));delete S.waiters[o.id];if(!S.locked)S.ctrl=true}}
function crouch(){if(!canAct())return;if(def.onDown)def.onDown(M)}

function tick(){if(!running)return;raf=requestAnimationFrame(tick);S.t++;
 const busy=host.busy;if(wasBusy&&!busy)lastBusy=performance.now();wasBusy=busy;
 let mv=0;
 if(S.ctrl&&!busy&&S.pose!=='crouch'){
  if(keys.ArrowLeft||keys.KeyA)mv=-1;else if(keys.ArrowRight||keys.KeyD)mv=1;
  if(mv){S.target=null;S.pending=null}}
 if(S.auto!=null){const d=S.auto-S.x;if(Math.abs(d)<1){S.x=S.auto;S.auto=null}else mv=Math.sign(d)}
 else if(!mv&&S.target!=null&&S.ctrl&&!busy){const d=S.target-S.x;if(Math.abs(d)<1.2){S.x=S.target;S.target=null;if(S.pending){const o=S.pending;S.pending=null;if(active(o))use(o)}}else mv=Math.sign(d)}
 if(mv){S.x=clamp(S.x+mv*(def.speed||.9),def.minX,def.maxX);S.dir=mv;S.walk+=.18;S.moving=true;if(Math.floor(S.walk/Math.PI)!==S.lastStep){S.lastStep=Math.floor(S.walk/Math.PI);if(def.step)def.step(M)}}else{S.moving=false}
 if(def.update)def.update(S,M);
 draw();
 const o=S.ctrl&&!busy?nearest():null;
 if(o&&o.label){const r=cv.getBoundingClientRect(),fr=host.frame.getBoundingClientRect();tip.hidden=false;tip.innerHTML=`${o.label}<small>${matchMedia('(hover:none)').matches?'المس':'E'}</small>`;tip.style.left=(r.left-fr.left+(o.x+o.w/2)/GW*r.width)+'px';tip.style.top=(r.top-fr.top+o.y/GH*r.height)+'px'}else tip.hidden=true;
 cv.style.cursor=S.hover&&active(S.hover)&&S.ctrl?'pointer':'default'}

function draw(){g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,GW,GH);
 def.draw(g,S,M);
 if(S.showPlayer!==false)def.player(g,Math.round(S.x),def.floor,S.dir,S.moving?Math.floor(S.walk/Math.PI*2)%4:0,S.pose,S);
 if(def.drawFront)def.drawFront(g,S,M);
 // the thing you can use glows softly
 const o=S.ctrl&&!host.busy?nearest():null;if(o){const a=.25+.2*Math.sin(S.t*.12);g.strokeStyle=`rgba(255,220,150,${a})`;g.lineWidth=1;g.strokeRect(o.x+.5,o.y+.5,o.w-1,o.h-1)}
 if(S.flashA>0){g.fillStyle=`rgba(190,210,255,${S.flashA})`;g.fillRect(0,0,GW,GH);S.flashA-=.03}
 if(host.DBG.on){g.lineWidth=1;for(const ob of def.objects){g.strokeStyle=active(ob)?'#0f0':'rgba(0,255,0,.25)';g.strokeRect(ob.x+.5,ob.y+.5,ob.w-1,ob.h-1);g.strokeStyle='rgba(255,255,0,.35)';const c=ob.x+ob.w/2,r=ob.reach||16;g.beginPath();g.moveTo(c-r,def.floor+2);g.lineTo(c+r,def.floor+2);g.stroke()}
  g.fillStyle='#f0f';g.fillRect(Math.round(S.x)-1,def.floor-1,2,2)}}

// ── sounds (synthesised, temporary) ──
function A(){return host.ac()}
const out=()=>{const a=A();if(!S.bus){S.bus=a.createGain();S.bus.gain.value=1;S.bus.connect(a.destination)}return S.bus};
function nz(d,f,q,v,type='bandpass',t0=0){const a=A(),n=Math.floor(a.sampleRate*d),b=a.createBuffer(1,n,a.sampleRate),c=b.getChannelData(0);for(let i=0;i<n;i++)c[i]=Math.random()*2-1;
 const s=a.createBufferSource();s.buffer=b;const fl=a.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const gg=a.createGain(),t=a.currentTime+t0;gg.gain.setValueAtTime(.0001,t);gg.gain.linearRampToValueAtTime(v,t+.008);gg.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(fl).connect(gg).connect(out());s.start(t);s.stop(t+d+.05)}
function osc(f,d,v,type='sine',t0=0,f2){const a=A(),o=a.createOscillator(),gg=a.createGain(),t=a.currentTime+t0;o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);gg.gain.setValueAtTime(.0001,t);gg.gain.linearRampToValueAtTime(v,t+.01);gg.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(gg).connect(out());o.start(t);o.stop(t+d+.05)}
const sfx={
 step:(v=.05)=>{nz(.09,420,1.2,v,'lowpass');osc(70,.08,v*.6,'sine')},          // soft shoe on carpet
 hardStep:(v=.1)=>{nz(.07,1800,2,v*.7);osc(90,.1,v*.8,'sine',0,60)},             // someone else's steps
 heart:(v=.12)=>{osc(55,.16,v,'sine',0,40);osc(52,.16,v*.7,'sine',.22,38)},
 click:()=>{osc(1800,.02,.03,'square');nz(.03,3000,3,.03)},
 key:()=>nz(.03,2600+Math.random()*900,4,.025),
 print:()=>{for(let i=0;i<10;i++)nz(.09,900+i*30,3,.018,'bandpass',i*.12)},
 paper:()=>nz(.25,4200,.7,.03,'highpass'),
 thud:()=>{osc(60,.35,.18,'sine',0,35);nz(.2,200,1,.08,'lowpass')},
 door:()=>{osc(180,.25,.03,'triangle',0,120);nz(.18,600,2,.05)},
 buzz:()=>{for(let i=0;i<3;i++)osc(150,.14,.05,'square',i*.2)},
 tick:()=>osc(2400,.015,.012,'square'),
 chime:()=>{osc(880,.8,.02);osc(1320,.6,.015,'sine',.08)},
 glass:()=>{osc(2100,.4,.015);osc(2900,.3,.01,'sine',.03)},
 swish:()=>nz(.4,1200,.6,.03)};
// a looping ambience made by `make(dest)`; returns a stop function. Every loop stops when the memory ends.
function loop(name,make){if(S.loops[name])return;const a=A(),gg=a.createGain();gg.gain.value=0;gg.gain.setTargetAtTime(1,a.currentTime,.6);gg.connect(out());const stop=make(gg,a);S.loops[name]=()=>{try{gg.gain.setTargetAtTime(0,a.currentTime,.3);setTimeout(()=>{try{stop&&stop();gg.disconnect()}catch(e){}},900)}catch(e){}}}
function unloop(name){if(S.loops[name]){S.loops[name]();delete S.loops[name]}}
// common ambience building blocks
const amb={
 hum:(f=58,v=.02)=>loop('hum',(d,a)=>{const o=a.createOscillator(),o2=a.createOscillator(),gg=a.createGain();o.frequency.value=f;o2.frequency.value=f*2.01;gg.gain.value=v;o.connect(gg);o2.connect(gg);gg.connect(d);o.start();o2.start();return()=>{o.stop();o2.stop()}}),
 noise:(name,f,v,type='lowpass')=>loop(name,(d,a)=>{const n=a.sampleRate*2,b=a.createBuffer(1,n,a.sampleRate),c=b.getChannelData(0);let l=0;for(let i=0;i<n;i++){const w=Math.random()*2-1;l=(l+.02*w)/1.02;c[i]=w*.5+l*3}const s=a.createBufferSource();s.buffer=b;s.loop=true;const fl=a.createBiquadFilter();fl.type=type;fl.frequency.value=f;const gg=a.createGain();gg.gain.value=v;s.connect(fl).connect(gg).connect(d);s.start();return()=>s.stop()}),
 every:(name,ms,fn)=>loop(name,()=>{const id=setInterval(()=>{if(running)fn()},ms);return()=>clearInterval(id)})};

// ── script helpers ──
function mkM(){return{
 S,sfx,amb,loop,unloop,dom:host.frame,
 say:(...a)=>host.say(...a),choose:(...a)=>host.choose(...a),wait:ms=>host.wait(ms),hide:()=>host.hideDialogue(),
 lock(){S.locked=true;S.ctrl=false;S.target=null;S.pending=null;tip.hidden=true},
 unlock(){S.locked=false;S.ctrl=true},
 goal(t){goalEl.hidden=!t;goalEl.textContent=t||''},
 set(k,v){S[k]=v},
 used:id=>new Promise(r=>{(S.waiters[id]=S.waiters[id]||[]).push(r)}),
 until:fn=>new Promise(r=>{const c=()=>{if(!running||fn())r();else setTimeout(c,60)};c()}),
 walkTo:x=>new Promise(r=>{S.auto=x;const c=()=>{if(S.auto==null||!running)r();else setTimeout(c,40)};c()}),
 flash(a=.7){S.flashA=a},
 card(title,sub,ms=2600){return new Promise(r=>{cardEl.innerHTML=`<div><h2>${title}</h2>${sub?`<p>${sub}</p>`:''}</div>`;cardEl.hidden=false;cardEl.style.opacity=1;setTimeout(()=>{cardEl.style.opacity=0;setTimeout(()=>{cardEl.hidden=true;r()},800)},ms)})},
 hint(t,ms=9000){hintEl.textContent=t;hintEl.hidden=false;hintEl.style.opacity=1;clearTimeout(S.hintT);S.hintT=setTimeout(()=>{hintEl.style.opacity=0},ms)},
 obj:id=>def.objects.find(o=>o.id===id),
 reset(id){const o=def.objects.find(x=>x.id===id);if(o){o.done=false}}}}

async function run(d){if(running)throw new Error('memory already running');host=window.CAFE;build();def=d;
 // fresh room state every time (restarting a memory never duplicates anything)
 for(const o of def.objects){o.done=false;o.count=0}
 S={t:0,x:def.spawn,dir:def.spawnDir||1,walk:0,moving:false,pose:'stand',ctrl:false,locked:true,target:null,pending:null,auto:null,waiters:{},loops:{},flashA:0,hover:null,lastStep:0};
 Object.assign(S,def.state?JSON.parse(JSON.stringify(def.state)):{});
 M=mkM();running=true;lastBusy=0;wasBusy=false;
 let aborted=false;const ab=new Promise(r=>{abortFn=()=>{aborted=true;r()}});
 host.frame.scrollTop=0;host.hideDialogue();host.dim(1);host.setMusic(...(def.music||[0,700]));host.rain(def.rain!=null?def.rain:.03);
 await host.wait(1000);
 cv.hidden=false;void cv.offsetWidth;cv.classList.add('on');tick();
 if(window.matchMedia&&matchMedia('(hover:none)').matches){/* touch: tapping the floor/things is enough */}
 try{
  if(def.ambience)def.ambience(M);
  await Promise.race([def.script(M),ab]);
 }finally{
  // leave nothing behind: controls, labels, sounds, dialogue
  running=false;cancelAnimationFrame(raf);for(const k in S.loops)S.loops[k]();S.loops={};
  for(const k in keys)keys[k]=false;goalEl.hidden=tip.hidden=hintEl.hidden=cardEl.hidden=true;if(def.cleanup)def.cleanup(M);
  if(!aborted){host.hideDialogue();cv.classList.remove('on');await host.wait(900)}
  cv.hidden=true;cv.classList.remove('on');host.dim(-1);host.musicLevel();host.rain(.1);
  if(!aborted){await host.wait(1100)}host.dim(0);abortFn=null}
 return aborted?null:S}

window.Memory={run,abort(){if(abortFn)abortFn()},get running(){return running},
 debug(){if(!running||!S)return[];return[`memory: ${def.id}  x=${S.x.toFixed(1)} pose=${S.pose} control=${S.ctrl?'on':'off'}${S.locked?' (scripted)':''}  near=${(nearest()||{}).id||'—'}`,`memory state: ${Object.keys(S).filter(k=>!['t','x','dir','walk','moving','pose','ctrl','locked','target','pending','auto','waiters','loops','flashA','hover','lastStep','bus','hintT'].includes(k)).map(k=>k+'='+JSON.stringify(S[k])).join(' ')}`]}};
})();
