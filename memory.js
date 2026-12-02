/* memory.js — نظام الذكريات اللي تنلعب (المقهى)
   --------------------------------------------------------------------------
   A memory is a small playable room drawn on its own canvas over the café. The café keeps running underneath
   (dimmed), so when the memory ends everything is exactly where it was: people, cups, the card, dialogue.
     await Memory.run(def)           // def = a memory from memories.js
   def: {id, floor (y of the walking lane), minX, maxX, spawn, speed, music (cue), returnCue, rain,
         draw(g,S,M) room behind the player, drawFront(g,S,M) things in front of the player,
         player(g,x,y,dir,frame,pose,S), objects:[{id,x,y,w,h, reach, label, when(S), use(M)}], ambience(M), script(M)}
   Inside script/use, M gives: say, choose, wait, lock(), unlock(), goal(text), used(id), until(fn), walkTo(x),
   S (state the drawing reads), flash(), sfx.*, amb.*, loop(name,..), music(cue), cam(x,y,zoom), bars(on), card().
   Controls (unchanged): ← → or A D (or touch the floor) to walk, E / Space / ↑ (or touch the thing) to use, ↓ / S = crouch.
   Movement eases in and out; the walk cycle follows the distance actually walked.
   All art and sound here are drawn / synthesised in code. */
(()=>{'use strict';
const GW=344,GH=192;
let host,cv,g,tip,goalEl,hintEl,cardEl,def,S,M,running=false,raf=0,abortFn=null;
const keys={};let lastBusy=0,wasBusy=false;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t;

function css(){if(document.getElementById('memcss'))return;const s=document.createElement('style');s.id='memcss';s.textContent=`
.mem{position:absolute;inset:0;width:100%;height:100%;z-index:2;image-rendering:pixelated;opacity:0;transition:opacity 1.1s;cursor:default;touch-action:none}
.mem.on{opacity:1}
.mtip{position:absolute;z-index:3;transform:translate(-50%,-125%);background:#0b0f1ae8;color:#eef2fc;border:1px solid #6b7da6;border-radius:6px;padding:1px 10px;font:700 clamp(12px,1.6cqi,17px) Tajawal,sans-serif;white-space:nowrap;pointer-events:none;box-shadow:0 4px 14px #000a}
.mtip small{color:#ffcf8a;font-weight:800;margin-inline-start:8px;border:1px solid #ffcf8a88;border-radius:4px;padding:0 5px}
.mtip[hidden],.mgoal[hidden],.mhint[hidden],.mcard[hidden]{display:none}
.mgoal{position:absolute;z-index:3;top:3%;inset-inline-start:2.5%;background:#0b0f1acc;color:#ffd79a;border-inline-start:3px solid #ffb35c;padding:2px 12px;font:700 clamp(13px,1.7cqi,18px) Tajawal,sans-serif;border-radius:4px;pointer-events:none;transition:opacity .5s}
.mhint{position:absolute;z-index:3;top:3%;inset-inline-end:2.5%;max-width:46%;background:#0b0f1acc;color:#c9d3ea;padding:4px 12px;font:500 clamp(12px,1.45cqi,15px)/1.5 Tajawal,sans-serif;border-radius:6px;pointer-events:none;transition:opacity 1s}
.mcard{position:absolute;inset:0;z-index:5;display:grid;place-items:center;text-align:center;background:#04060bf2;color:#e8eefc;transition:opacity 1s}
.mcard h2{font-size:clamp(22px,4cqi,44px);margin:0 0 8px;letter-spacing:.02em}.mcard p{margin:0;color:#9eaacb;font-size:clamp(15px,2.1cqi,22px)}
.frame.debug .mem{outline:1px dashed #f0f}`;document.head.appendChild(s)}

function build(){if(cv)return;css();const f=host.frame;
 cv=document.createElement('canvas');cv.className='mem';cv.width=GW;cv.height=GH;cv.setAttribute('aria-label','ذكرى');g=cv.getContext('2d');g.imageSmoothingEnabled=false;
 f.insertBefore(cv,host.canvas.nextSibling);
 tip=div('mtip');goalEl=div('mgoal');hintEl=div('mhint');cardEl=div('mcard');
 [cv,tip,goalEl,hintEl,cardEl].forEach(e=>{e.hidden=true});
 cv.addEventListener('pointerdown',onPointer);cv.addEventListener('pointermove',e=>{const p=grid(e);if(S)S.hover=hitObj(p.x,p.y)});
 addEventListener('keydown',e=>{if(!running)return;keys[e.code]=true;
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault();
  if(e.repeat)return;
  if(e.code==='KeyE'||e.code==='ArrowUp'||e.code==='KeyW'||((e.code==='Space'||e.code==='Enter')&&canAct()))useNear();
  if(e.code==='ArrowDown'||e.code==='KeyS')crouch()});
 addEventListener('keyup',e=>{keys[e.code]=false});
 function div(c){const d=document.createElement('div');d.className=c;f.appendChild(d);return d}}

// camera: room point → canvas pixel and back (the canvas fills the frame, same shape as the café picture)
function camT(){const z=S.cam.z,hx=GW/2/z,hy=GH/2/z;const cx=clamp(S.cam.x,hx,GW-hx),cy=clamp(S.cam.y,hy,GH-hy);return{z,ox:GW/2-cx*z,oy:GH/2-cy*z}}
function toScreen(x,y){const c=camT();return{x:x*c.z+c.ox,y:y*c.z+c.oy}}
function grid(e){const r=cv.getBoundingClientRect(),px=(e.clientX-r.left)/r.width*GW,py=(e.clientY-r.top)/r.height*GH,c=camT();return{x:(px-c.ox)/c.z,y:(py-c.oy)/c.z}}
const inR=(x,y,o)=>x>=o.x&&x<=o.x+o.w&&y>=o.y&&y<=o.y+o.h;
const active=o=>!o.done&&(!o.when||o.when(S));
function hitObj(x,y){if(!def)return null;for(let i=def.objects.length-1;i>=0;i--){const o=def.objects[i];if(active(o)&&inR(x,y,o))return o}return null}
// dialogue just closed → ignore the same Space/click so it doesn't also "use" something
const canAct=()=>S&&S.ctrl&&!host.busy&&performance.now()-lastBusy>260;
function onPointer(e){if(!canAct())return;const p=grid(e),o=hitObj(p.x,p.y);
 if(o){S.pending=o;S.target=clamp(o.x+o.w/2,def.minX,def.maxX);if(S.pose==='crouch'&&!o.fromCrouch)standUp();return}
 if(S.pose==='crouch')return;S.pending=null;S.target=clamp(p.x,def.minX,def.maxX)}
function nearest(){let best=null,bd=1e9;for(const o of def.objects){if(!active(o))continue;const d=Math.abs(S.x-(o.x+o.w/2));if(d<=(o.reach||16)&&d<bd){bd=d;best=o}}return best}
function useNear(){if(!canAct())return;const o=nearest();if(o)use(o)}
async function use(o){if(!S.ctrl)return;S.pending=null;S.target=null;S.ctrl=false;tip.hidden=true;S.v=0;S.pulse={id:o.id,t:0};sfx.touch();
 const cx=o.x+o.w/2;if(Math.abs(cx-S.x)>2)S.dir=cx>S.x?1:-1;
 if(S.pose==='stand'&&o.reachPose!==false)S.pose='reach';
 try{if(o.use)await o.use(M,o)}finally{if(S.pose==='reach')S.pose='stand';o.count=(o.count||0)+1;if(o.once!==false&&!o.repeat)o.done=true;(S.waiters[o.id]||[]).forEach(f=>f(o));delete S.waiters[o.id];if(!S.locked)S.ctrl=true}}
function crouch(){if(!canAct())return;if(def.onDown)def.onDown(M)}
function standUp(){S.pose='stand';S.y=def.floor}

// movement uses real time (same pace at any frame rate) and the shared walking settings in locomotion.js
const LC=()=>LOCO.mem[def.loco]||LOCO.mem.abd;
const ease=(k,dt)=>1-Math.pow(1-k,dt*60);   // a per-frame smoothing factor turned into a per-second one
let lastNow=0;
function tick(){if(!running)return;raf=requestAnimationFrame(tick);S.t++;
 const now=performance.now(),dt=Math.min(LOCO.maxDt,lastNow?(now-lastNow)/1000:1/60);lastNow=now;S.time+=dt;
 const busy=host.busy;if(wasBusy&&!busy)lastBusy=performance.now();wasBusy=busy;
 const c=LC();let want=0;
 if(S.ctrl&&!busy&&S.pose!=='crouch'&&S.pose!=='phone'&&S.pose!=='fear'){
  if(keys.ArrowLeft||keys.KeyA)want=-1;else if(keys.ArrowRight||keys.KeyD)want=1;
  if(want){S.target=null;S.pending=null}}
 // where we're heading: a scripted spot, a touched spot, or (keys) the wall ahead; on key release, the natural stopping point
 let goal=null;
 if(S.auto!=null)goal=S.auto;
 else if(want)goal=want>0?def.maxX:def.minX;
 else if(S.target!=null&&S.ctrl&&!busy)goal=S.target;
 else if(Math.abs(S.v)>.5)goal=clamp(S.x+Math.sign(S.v)*S.v*S.v/(2*c.decel),def.minX,def.maxX);
 const f0=LOCO.frame(S,c);
 if(goal!=null){S.goalX=goal;const arrived=LOCO.move({get x(){return S.x},set x(v){S.x=v},get v(){return S.v},set v(v){S.v=v},get dist(){return S.dist},set dist(v){S.dist=v},target:clamp(goal,def.minX,def.maxX)},dt,c);
  if(arrived){S.v=0;if(S.auto!=null&&Math.abs(S.auto-S.x)<.5)S.auto=null;
   else if(S.target!=null&&!want){S.target=null;if(S.pending){const o=S.pending;S.pending=null;if(active(o))use(o)}}}}
 else S.v=0;
 // turn only once the step has slowed (no instant flip mid-stride)
 if(Math.abs(S.v)>c.speed*.15)S.dir=Math.sign(S.v);else if(want&&Math.abs(S.v)<c.speed*.15)S.dir=want;
 S.moving=Math.abs(S.v)>c.speed*.08;
 // a footstep exactly when a foot lands
 if(S.moving&&LOCO.stepNow(f0,LOCO.frame(S,c),c)&&def.step)def.step(M);
 // camera and letterbox ease toward their targets
 const k=ease(S.camT.k,dt);S.cam.x=lerp(S.cam.x,S.camT.x,k);S.cam.y=lerp(S.cam.y,S.camT.y,k);S.cam.z=lerp(S.cam.z,S.camT.z,k);
 S.barsA=lerp(S.barsA,S.bars?1:0,ease(.06,dt));
 if(S.pulse){S.pulse.t++;if(S.pulse.t>24)S.pulse=null}
 if(def.update)def.update(S,M,dt);
 draw();
 const o=S.ctrl&&!busy?nearest():null;
 if(o&&o.label){const r=cv.getBoundingClientRect(),fr=host.frame.getBoundingClientRect(),p=toScreen(o.x+o.w/2,o.y-4);tip.hidden=false;tip.innerHTML=`${typeof o.label==='function'?o.label(S):o.label}<small>${matchMedia('(hover:none)').matches?'المس':'E'}</small>`;tip.style.left=(r.left-fr.left+p.x/GW*r.width)+'px';tip.style.top=(r.top-fr.top+p.y/GH*r.height)+'px'}else tip.hidden=true;
 cv.style.cursor=S.hover&&active(S.hover)&&S.ctrl?'pointer':'default'}

// walking frames follow the distance walked (feet don't slide); standing breathes slowly
function frameName(){if(S.pose!=='stand')return S.pose;if(S.moving)return'walk'+LOCO.frame(S,LC());return'idle'+(Math.floor(S.time/1.4)%2)}
function draw(){g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,GW,GH);
 const c=camT();g.setTransform(c.z,0,0,c.z,c.ox,c.oy);
 def.draw(g,S,M);
 if(S.showPlayer!==false&&!S.playerFront)def.player(g,Math.round(S.x),Math.round(S.y),S.dir,frameName(),S.pose,S);
 if(def.drawFront)def.drawFront(g,S,M);
 if(S.showPlayer!==false&&S.playerFront)def.player(g,Math.round(S.x),Math.round(S.y),S.dir,frameName(),S.pose,S);
 // what you can use: a soft outline and a small bobbing marker above it
 const o=S.ctrl&&!host.busy?nearest():null;
 if(o){const a=.35+.25*Math.sin(S.t*.12);g.strokeStyle=`rgba(255,214,150,${a})`;g.lineWidth=1;g.strokeRect(o.x+.5,o.y+.5,o.w-1,o.h-1);
  const mx=Math.round(o.x+o.w/2),my=Math.round(o.y-6+Math.sin(S.t*.1)*1.5);g.fillStyle='#ffd08a';g.fillRect(mx-2,my,5,1);g.fillRect(mx-1,my+1,3,1);g.fillRect(mx,my+2,1,1)}
 if(S.hover&&S.hover!==o&&active(S.hover)&&S.ctrl){const h=S.hover;g.strokeStyle='rgba(255,255,255,.18)';g.strokeRect(h.x+.5,h.y+.5,h.w-1,h.h-1)}
 if(S.pulse){const p=def.objects.find(x=>x.id===S.pulse.id);if(p){g.strokeStyle=`rgba(255,230,180,${.6*(1-S.pulse.t/24)})`;const k=S.pulse.t/6;g.strokeRect(p.x-k+.5,p.y-k+.5,p.w+k*2-1,p.h+k*2-1)}}
 if(host.DBG.on){g.lineWidth=1;for(const ob of def.objects){g.strokeStyle=active(ob)?'#0f0':'rgba(0,255,0,.25)';g.strokeRect(ob.x+.5,ob.y+.5,ob.w-1,ob.h-1);g.strokeStyle='rgba(255,255,0,.35)';const cx=ob.x+ob.w/2,r=ob.reach||16;g.beginPath();g.moveTo(cx-r,def.floor+2);g.lineTo(cx+r,def.floor+2);g.stroke()}
  g.fillStyle='#f0f';g.fillRect(Math.round(S.x)-1,S.y-1,2,2)}
 g.setTransform(1,0,0,1,0,0);
 if(def.post)def.post(g,S,M);
 if(S.flashA>0){g.fillStyle=`rgba(200,215,255,${S.flashA})`;g.fillRect(0,0,GW,GH);S.flashA-=.025}
 if(S.barsA>.01){const h=Math.round(20*S.barsA);g.fillStyle='#000';g.fillRect(0,0,GW,h);g.fillRect(0,GH-h,GW,h)}}

// ── sounds (synthesised) — routed through the game's sound-effects volume ──
function A(){return host.ac()}
const out=()=>{const a=A();if(!S.bus){S.bus=a.createGain();S.bus.gain.value=1;S.bus.connect(host.sfxBus?host.sfxBus():a.destination)}return S.bus};
function nz(d,f,q,v,type='bandpass',t0=0){const a=A(),n=Math.floor(a.sampleRate*d),b=a.createBuffer(1,n,a.sampleRate),c=b.getChannelData(0);for(let i=0;i<n;i++)c[i]=Math.random()*2-1;
 const s=a.createBufferSource();s.buffer=b;const fl=a.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const gg=a.createGain(),t=a.currentTime+t0;gg.gain.setValueAtTime(.0001,t);gg.gain.linearRampToValueAtTime(v,t+.008);gg.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(fl).connect(gg).connect(out());s.start(t);s.stop(t+d+.05)}
function osc(f,d,v,type='sine',t0=0,f2){const a=A(),o=a.createOscillator(),gg=a.createGain(),t=a.currentTime+t0;o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);gg.gain.setValueAtTime(.0001,t);gg.gain.linearRampToValueAtTime(v,t+.01);gg.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(gg).connect(out());o.start(t);o.stop(t+d+.05)}
const sfx={
 step:(v=.05)=>{nz(.08,380,1.1,v,'lowpass');osc(68,.07,v*.5,'sine')},             // soft shoe on carpet
 woodStep:(v=.05)=>{nz(.05,900,1.4,v*.8);osc(120,.05,v*.5,'sine',0,80)},          // on a wooden floor
 hardStep:(v=.1)=>{nz(.07,1500,2,v*.6);osc(90,.11,v*.8,'sine',0,55)},              // someone else's heavy steps
 heart:(v=.12)=>{osc(55,.16,v,'sine',0,40);osc(52,.16,v*.7,'sine',.22,38)},
 click:()=>{osc(1800,.02,.03,'square');nz(.03,3000,3,.03)},
 touch:()=>{osc(1250,.05,.012,'sine');osc(1870,.07,.008,'sine',.03)},              // soft "you used something"
 key:()=>nz(.03,2600+Math.random()*900,4,.025),
 print:()=>{for(let i=0;i<12;i++)nz(.09,900+i*30,3,.018,'bandpass',i*.11);osc(320,1.3,.006,'square')},
 paper:()=>nz(.25,4200,.7,.03,'highpass'),
 thud:()=>{osc(60,.45,.2,'sine',0,32);nz(.25,180,1,.09,'lowpass')},
 door:()=>{osc(170,.5,.025,'triangle',0,110);nz(.35,500,2,.04);nz(.2,2400,6,.012,'bandpass',.15)},    // slow creak
 handle:()=>{osc(2200,.03,.02,'square');osc(1400,.04,.015,'square',.06);nz(.06,3500,5,.02,'bandpass',.04)},
 latch:()=>{osc(900,.04,.03,'square');nz(.08,1200,3,.04)},
 buzz:()=>{for(let i=0;i<3;i++)osc(150,.14,.05,'square',i*.2)},
 tick:()=>osc(2400,.015,.01,'square'),
 drip:(v=.03)=>{osc(1300,.06,v,'sine',0,500)},
 glass:()=>{osc(2100,.4,.015);osc(2900,.3,.01,'sine',.03)},
 swish:()=>nz(.4,1200,.6,.03),
 breath:(v=.025)=>nz(.6,900,.5,v,'bandpass'),
 murmur:(v=.03)=>{for(let i=0;i<4;i++){nz(.16+Math.random()*.1,300+Math.random()*200,3,v,'bandpass',i*.22+Math.random()*.05)}}};
// a looping ambience made by `make(dest)`; returns a stop function. Every loop stops when the memory ends.
function loop(name,make){if(S.loops[name])return;const a=A(),gg=a.createGain();gg.gain.value=0;gg.gain.setTargetAtTime(1,a.currentTime,.6);gg.connect(out());const stop=make(gg,a);S.loops[name]=()=>{try{gg.gain.setTargetAtTime(0,a.currentTime,.3);setTimeout(()=>{try{stop&&stop();gg.disconnect()}catch(e){}},900)}catch(e){}}}
function unloop(name){if(S.loops[name]){S.loops[name]();delete S.loops[name]}}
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
 walkTo:x=>new Promise(r=>{S.auto=x;const c=()=>{if(S.auto==null||!running)r();else setTimeout(c,40)};c()}),   // resolves when he actually arrives
 flash(a=.7){S.flashA=a},
 music:(name,o)=>{if(window.Music)Music.cue(name,o)},
 // camera: look at (x,y) with zoom z; k = how fast it moves (.02 slow … .2 quick); cam() = back to the whole room
 cam(x=GW/2,y=GH/2,z=1,k=.05){S.camT={x,y,z,k}},
 cut(x=GW/2,y=GH/2,z=1){S.camT={x,y,z,k:.05};S.cam={x,y,z}},
 bars(on){S.bars=on},
 card(title,sub,ms=2600){return new Promise(r=>{cardEl.innerHTML=`<div><h2>${title}</h2>${sub?`<p>${sub}</p>`:''}</div>`;cardEl.hidden=false;cardEl.style.opacity=1;setTimeout(()=>{cardEl.style.opacity=0;setTimeout(()=>{cardEl.hidden=true;r()},1000)},ms)})},
 hint(t,ms=10000){hintEl.textContent=t;hintEl.hidden=false;hintEl.style.opacity=1;clearTimeout(S.hintT);S.hintT=setTimeout(()=>{hintEl.style.opacity=0},ms)},
 obj:id=>def.objects.find(o=>o.id===id),
 reset(id){const o=def.objects.find(x=>x.id===id);if(o){o.done=false}}}}

async function run(d){if(running)throw new Error('memory already running');host=window.CAFE;build();def=d;
 // fresh room state every time (restarting a memory never duplicates anything)
 for(const o of def.objects){o.done=false;o.count=0}
 lastNow=0;
 S={t:0,time:0,x:def.spawn,y:def.floor,v:0,dist:0,dir:def.spawnDir||1,moving:false,pose:'stand',ctrl:false,locked:true,target:null,pending:null,auto:null,waiters:{},loops:{},flashA:0,hover:null,
    cam:{x:GW/2,y:GH/2,z:1},camT:{x:GW/2,y:GH/2,z:1,k:.05},bars:false,barsA:0,pulse:null};
 Object.assign(S,def.state?JSON.parse(JSON.stringify(def.state)):{});
 M=mkM();running=true;lastBusy=0;wasBusy=false;
 let aborted=false;const ab=new Promise(r=>{abortFn=()=>{aborted=true;r()}});
 host.frame.scrollTop=0;host.hideDialogue();host.dim(1);
 if(window.Music)Music.cue(def.music||null,{fade:2.5});host.rain(def.rain!=null?def.rain:.03);
 await host.wait(1100);
 cv.hidden=false;void cv.offsetWidth;cv.classList.add('on');tick();
 try{
  if(def.ambience)def.ambience(M);
  await Promise.race([def.script(M),ab]);
 }finally{
  // leave nothing behind: controls, labels, sounds, dialogue
  running=false;cancelAnimationFrame(raf);for(const k in S.loops)S.loops[k]();S.loops={};
  for(const k in keys)keys[k]=false;goalEl.hidden=tip.hidden=hintEl.hidden=cardEl.hidden=true;if(def.cleanup)def.cleanup(M);
  if(!aborted){host.hideDialogue();cv.classList.remove('on');await host.wait(1100)}
  cv.hidden=true;cv.classList.remove('on');host.dim(-1);host.rain(.1);
  if(window.Music&&def.returnCue&&!aborted)Music.cue(def.returnCue,{fade:6});
  if(!aborted){await host.wait(1200)}host.dim(0);abortFn=null}
 return aborted?null:S}

window.Memory={run,abort(){if(abortFn)abortFn()},get running(){return running},
 debug(){if(!running||!S)return[];return[`memory: ${def.id}  x=${S.x.toFixed(1)} y=${S.y} v=${S.v.toFixed(1)} pose=${S.pose} frame=${frameName()} control=${S.ctrl?'on':'off'}${S.locked?' (scripted)':''}  near=${(nearest()||{}).id||'—'}  cam=${S.cam.z.toFixed(2)}`,`memory state: ${Object.keys(S).filter(k=>!['t','time','goalX','x','y','v','dist','dir','moving','pose','ctrl','locked','target','pending','auto','waiters','loops','flashA','hover','bus','hintT','cam','camT','bars','barsA','pulse','drops','rain'].includes(k)).map(k=>k+'='+JSON.stringify(S[k])).join(' ')}`]}};
})();
