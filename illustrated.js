/* illustrated.js — مشاهد مرسومة يمشيها اللاعب بنفسه (افتتاحية الفصل ٠٠، وبعدين ممكن النهاية بنفس الطريقة)
   --------------------------------------------------------------------------
   Illustrated.play(scene) shows full-frame pictures over the café, one line at a time, through the game's own
   dialogue box (CAFE.say), so the advance input, the typewriter (one press finishes the line, the next moves on)
   and the anti double-tap gap are the same as everywhere else. Nothing advances by itself.
   A scene is plain data, so another illustrated scene only needs a new object:
     {who, title, music, rain, endRain,
      frames:{key:'file.png'},
      beats:[{frame:'key', sfx:['wipe'], stop:['wipe'], text:'...', onShown:'sigh'}],   // one beat = one line
      end:{door:true, fade:.8}}
   frame   = switch to that picture before the line (a hard cut: the pose change on the press is the animation)
   sfx/stop = start/stop a loop-like sound by name;  onShown = a one-shot sound when the line is fully shown
   All sounds here are made in code (Web Audio), like the rest of the game: see AUDIO_LICENSES.md.
   Illustrated.abort() closes it at once (used when the chapter is left or restarted). */
(()=>{'use strict';
const css=`.ill{position:absolute;inset:0;z-index:3;background:#000;pointer-events:none}
.ill[hidden]{display:none}
.ill .pics{position:absolute;inset:0;opacity:0;transition:opacity 1.3s ease}
.ill.on .pics{opacity:1}
.ill.out{opacity:0;transition:opacity .8s ease}
.ill img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;visibility:hidden}
.ill img.show{visibility:visible}
.ill .ttl{position:absolute;top:7%;left:5%;font:700 clamp(16px,2.6cqi,34px)/1 Tajawal,sans-serif;letter-spacing:.08em;color:#e8d6b8;text-shadow:0 2px 12px #000c;opacity:0;transition:opacity 1.4s ease}
.ill .ttl.show{opacity:.9}
body.ill-open .dlg{left:2.5%;right:70%;bottom:5%;min-height:0}
body.ill-open .dlg .txt{font-size:clamp(15px,2cqi,23px)}
@media (max-width:700px){body.ill-open .dlg{right:42%}}`;
let el,pics,ttl,run=null;
const imgs={};
function ensure(frame){if(el)return;const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
 el=document.createElement('div');el.className='ill';el.hidden=true;el.innerHTML='<div class="pics"></div><div class="ttl"></div>';
 frame.insertBefore(el,frame.querySelector('.dlg'));pics=el.querySelector('.pics');ttl=el.querySelector('.ttl')}
function load(scene){return Promise.all(Object.entries(scene.frames).map(([k,src])=>{let i=imgs[src];
 if(!i){i=imgs[src]=new Image();i.alt='';i.decoding='async';i.src=src}i.dataset.k=k;if(i.parentNode!==pics)pics.appendChild(i);
 return(i.decode?i.decode():Promise.resolve()).catch(()=>{})}))}
function show(scene,k){const src=scene.frames[k];for(const i of pics.querySelectorAll('img'))i.classList.toggle('show',i.getAttribute('src')===src);if(run)run.frame=k}

// ── sounds (synthesised; no files) ──
let A=null,bus=null;
function audio(C){if(!A){A=C.ac();bus=C.sfxBus()}return A}
function resonate(x,sr,f,bw){const T=1/sr,c=-Math.exp(-2*Math.PI*bw*T),b=2*Math.exp(-Math.PI*bw*T)*Math.cos(2*Math.PI*f*T),a=1-b-c;let y1=0,y2=0;for(let i=0;i<x.length;i++){const y=a*x[i]+b*y1+c*y2;y2=y1;y1=y;x[i]=y}}
function buffer(d){const b=A.createBuffer(1,d.length,A.sampleRate);b.copyToChannel(d,0);return b}
function norm(d,peak){let m=1e-6;for(const v of d)m=Math.max(m,Math.abs(v));const k=peak/m;for(let i=0;i<d.length;i++)d[i]*=k;return d}
// a cloth stroke on wood: soft filtered noise with a fabric "grain", swelling in and out; dir changes the colour a little
function strokeBuf(dur,dir){const sr=A.sampleRate,n=Math.floor(sr*dur),lo=new Float32Array(n),hi=new Float32Array(n);let g=0,gt=0;
 for(let i=0;i<n;i++){if(i%Math.floor(sr*.004)===0)gt=.55+Math.random()*.45;g+=(gt-g)*.02;const w=(Math.random()*2-1)*g;lo[i]=w;hi[i]=w}
 resonate(lo,sr,dir>0?620:720,520);resonate(hi,sr,dir>0?1900:2300,1500);
 const d=new Float32Array(n);for(let i=0;i<n;i++){const t=i/n,env=Math.sin(Math.PI*Math.pow(t,.8))**1.6;d[i]=(lo[i]*1.2+hi[i]*.5)*env}
 return buffer(norm(d,.9))}
// «هاااه»: a short tired half-laugh breath, then one long relaxed sigh falling in pitch, ending in plain breath
function sighBuf(){const sr=A.sampleRate,n=Math.floor(sr*1.75),voice=new Float32Array(n),air=new Float32Array(n);let ph=0;
 for(let i=0;i<n;i++){const t=i/sr;
  // amplitudes: two little "h" puffs (the laugh), then the sigh
  const puff=(c,w)=>Math.exp(-Math.pow((t-c)/w,2));
  const laugh=puff(.07,.035)*.55+puff(.2,.04)*.45;
  const sig=t<.3?0:Math.min(1,(t-.3)/.09)*Math.max(0,1-Math.pow(Math.max(0,t-.45)/1.2,1.4));
  const f0=(t<.3?150:138-38*Math.min(1,(t-.3)/1.1))*(1+.012*Math.sin(t*31));
  ph+=f0/sr;if(ph>=1)ph-=1;const oq=.62;let gl=0;if(ph<oq){const x=ph/oq;gl=2*x-3*x*x}
  const voicedAmt=t<.3?.35:.9*Math.max(0,1-Math.max(0,t-.5)/1.0); // breathier and breathier toward the end
  voice[i]=gl*(laugh*.5+sig)*voicedAmt;
  air[i]=(Math.random()*2-1)*(laugh*.9+sig*(1.05-voicedAmt*.6)+(t>1.2&&t<1.7?.25*Math.sin(Math.PI*(t-1.2)/.5):0))}
 const v1=Float32Array.from(voice),v2=Float32Array.from(voice),v3=Float32Array.from(voice);resonate(v1,sr,720,110);resonate(v2,sr,1150,130);resonate(v3,sr,2450,200);
 const a1=Float32Array.from(air),a2=Float32Array.from(air);resonate(a1,sr,820,500);resonate(a2,sr,1500,900);
 const d=new Float32Array(n);let hp=0,prev=0;
 for(let i=0;i<n;i++){const v=v1[i]+v2[i]*.6+v3[i]*.25+(a1[i]+a2[i]*.7)*.55;hp=.996*(hp+v-prev);prev=v;d[i]=hp}
 const f=Math.floor(sr*.01);for(let i=0;i<f;i++){d[i]*=i/f;d[n-1-i]*=i/f}
 return buffer(norm(d,.85))}
const live=new Set();
function play(buf,t,gain,rate=1){const s=A.createBufferSource();s.buffer=buf;s.playbackRate.value=rate;const g=A.createGain();g.gain.value=gain;s.connect(g).connect(bus);s.start(t);const node={s,g};live.add(node);s.onended=()=>live.delete(node);return node}
function silence(nodes){const t=A.currentTime;for(const x of nodes){try{x.g.gain.cancelScheduledValues(t);x.g.gain.setTargetAtTime(0,t,.02);x.s.stop(t+.12)}catch(e){}live.delete(x)}}
const SFX={
 // wiping: a few short strokes, a pause, a few more; at most three groups, then he just leans there. Never an endless loop.
 wipe:{start(){const st={nodes:new Set(),timers:[]};let t=A.currentTime+.5,dir=1;
   for(let grp=0;grp<3;grp++){const k=grp===0?3:2+(Math.random()*2|0);
    for(let j=0;j<k;j++){const dur=.3+Math.random()*.14,b=strokeBuf(dur,dir);dir=-dir;
     const at=t;st.timers.push(setTimeout(()=>{if(!st.dead)st.nodes.add(play(b,Math.max(A.currentTime,at),.16*(.8+Math.random()*.3)))},Math.max(0,(at-A.currentTime-.15)*1000)));
     t+=dur+.06+Math.random()*.1}
    t+=1.9+Math.random()*1.6}
   return st},
  stop(st){st.dead=true;st.timers.forEach(clearTimeout);silence(st.nodes)}},
 sigh:{once(){play(sighBuf(),A.currentTime+.05,.5)}}};
const running={};
function sfxStart(k){if(running[k])return;const s=SFX[k];if(s&&s.start)running[k]=s.start()}
function sfxStop(k){const r=running[k];if(r){SFX[k].stop(r);delete running[k]}}
function sfxStopAll(){for(const k in running)sfxStop(k)}
function sfxOnce(k){const s=SFX[k];if(s&&s.once)s.once()}

async function playScene(scene){const C=window.CAFE;ensure(C.frame);audio(C);abort();
 const me={dead:false,frame:null,beat:-1,id:scene.id};run=me;
 await load(scene);if(me.dead)return false;
 C.hideDialogue();document.body.classList.add('ill-open');el.classList.remove('on','out');el.hidden=false;
 if(window.Music&&scene.music)Music.cue(scene.music,{fade:2.5});if(scene.rain!=null)C.rain(scene.rain);
 show(scene,scene.beats[0].frame);requestAnimationFrame(()=>requestAnimationFrame(()=>{if(!me.dead)el.classList.add('on')}));
 if(scene.title){ttl.textContent=scene.title;setTimeout(()=>{if(!me.dead)ttl.classList.add('show')},500);setTimeout(()=>ttl.classList.remove('show'),3800)}
 await C.wait(1200);if(me.dead)return false;
 for(let i=0;i<scene.beats.length;i++){const b=scene.beats[i];me.beat=i;
  if(b.frame&&b.frame!==me.frame)show(scene,b.frame);
  (b.stop||[]).forEach(sfxStop);(b.sfx||[]).forEach(sfxStart);
  await C.say(b.who||scene.who,b.text,b.cls||'',undefined,b.mood,{quiet:true,onShown:b.onShown?()=>{if(!me.dead)sfxOnce(b.onShown)}:null});
  if(me.dead)return false}
 // the last press is used up here: the dialogue closes, nothing else hears it
 me.beat=scene.beats.length;C.hideDialogue();sfxStopAll();
 const end=scene.end||{};if(end.door)C.door();
 if(window.Music)Music.cue(null,{fade:1.6});if(scene.endRain!=null)C.rain(scene.endRain);
 el.classList.add('out');ttl.classList.remove('show');
 await C.wait((end.fade||.8)*1000+250);if(me.dead)return false;
 close();return true}
function close(){if(el){el.hidden=true;el.classList.remove('on','out')}document.body.classList.remove('ill-open');if(ttl)ttl.classList.remove('show');run=null}
function abort(){if(run){run.dead=true;sfxStopAll();if(window.CAFE)CAFE.hideDialogue()}close()}
window.Illustrated={play:playScene,abort,get running(){return!!run},
 debug:()=>run?[`illustrated: ${run.id} beat=${run.beat} frame=${run.frame} sfx=${Object.keys(running).join(',')||'—'}`]:[]};
})();
