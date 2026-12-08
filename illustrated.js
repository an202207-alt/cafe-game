/* illustrated.js — مشاهد مرسومة يمشيها اللاعب بنفسه (افتتاحية الفصل ٠٠، وبعدين ممكن النهاية بنفس الطريقة)
   --------------------------------------------------------------------------
   Illustrated.play(scene) shows full-frame pictures over the café, one line at a time, through the game's own
   dialogue box (CAFE.say): the same advance input (click / tap / Space / Enter / controller A), the same typewriter
   (one press finishes the line, the next moves on) and the same anti double-tap gap. Nothing advances by itself.
   A scene is plain data, so another illustrated scene only needs a new object:
     {id, who, music,
      frames:{key:'file.png'},
      beats:[{frame:'key', sfx:['wipe'], stop:['wipe'], onEnter:'sigh', text:'...'}],   // one beat = one line
      rain:[[x0,y0,x1,y1],...],            // optional: glass areas (picture pixels) that get a fine moving rain
      end:{title:'...', hold:2000, door:true}}
   frame   = switch to that picture before the line. The pictures share one fixed camera and are identical outside
             the character, so the switch only changes the pose (a direct local swap, no dissolve).
   sfx/stop = start/stop a short sound pattern by name;  onEnter = a one-shot sound the moment that frame first
             appears (once per playthrough, whatever the text speed).
   end     = after the last line: a short full-screen title card, then one door bell, then the café.
   Sounds: see SFX below and AUDIO_LICENSES.md (recordings live in sfx/).
   Illustrated.abort() closes it at once (used when the chapter is left or restarted). */
(()=>{'use strict';
const css=`.ill{position:absolute;inset:0;z-index:3;background:#000;pointer-events:none;overflow:hidden}
.ill[hidden]{display:none}
.ill .stage{position:absolute;left:0;top:50%;width:100%;aspect-ratio:1672/941;transform:translateY(-50%);opacity:0;transition:opacity 1.3s ease}
.ill.on .stage{opacity:1}
.ill.out{opacity:0;transition:opacity .9s ease}
.ill img,.ill canvas{position:absolute;inset:0;width:100%;height:100%;visibility:hidden}
.ill img.show,.ill canvas{visibility:visible}
.ill canvas{image-rendering:pixelated;background:transparent;aspect-ratio:auto;cursor:inherit}
.ill .card{position:absolute;inset:0;display:grid;place-items:center;background:radial-gradient(80% 70% at 50% 50%,#0d1414,#050707 75%);opacity:0;transition:opacity .7s ease}
.ill .card.show{opacity:1}
.ill .card b{font:800 clamp(28px,6cqi,84px)/1 Tajawal,sans-serif;letter-spacing:.06em;color:#e9dcc4;text-shadow:0 3px 18px #000}
body.ill-open .dlg{left:2%;right:72.5%;bottom:5%;min-height:0}
body.ill-open .dlg .txt{font-size:clamp(15px,2cqi,23px)}
@media (max-width:700px){body.ill-open .dlg{right:42%}}`;
let el,stage,rainCv,card,run=null;
const imgs={};
function ensure(frame){if(el)return;const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
 el=document.createElement('div');el.className='ill';el.hidden=true;el.innerHTML='<div class="stage"><canvas width="418" height="235"></canvas></div><div class="card"><b></b></div>';
 frame.insertBefore(el,frame.querySelector('.dlg'));stage=el.querySelector('.stage');rainCv=el.querySelector('canvas');card=el.querySelector('.card')}
function load(scene){return Promise.all(Object.values(scene.frames).map(src=>{let i=imgs[src];
 if(!i){i=imgs[src]=new Image();i.alt='';i.decoding='async';i.src=src}if(i.parentNode!==stage)stage.insertBefore(i,rainCv);
 return(i.decode?i.decode():Promise.resolve()).catch(()=>{})}))}
function show(scene,k){const src=scene.frames[k];for(const i of stage.querySelectorAll('img'))i.classList.toggle('show',i.getAttribute('src')===src);if(run)run.frame=k}

// ── fine rain on the glass: thin pixel streaks, only inside the window panes (never over عبدالرحمن) ──
let drops=[],rainOn=false,lastT=0;
function rainStart(areas){const g=rainCv.getContext('2d');drops=[];const S=4;
 const A=areas.map(([x0,y0,x1,y1])=>({x0:x0/S,y0:y0/S,x1:x1/S,y1:y1/S}));
 for(const a of A)for(let i=0;i<(a.x1-a.x0)*(a.y1-a.y0)/70;i++)drops.push({a,x:a.x0+Math.random()*(a.x1-a.x0),y:a.y0+Math.random()*(a.y1-a.y0),v:38+Math.random()*30,l:2+(Math.random()*3|0),al:.08+Math.random()*.1});
 rainOn=true;lastT=performance.now();
 const tick=now=>{if(!rainOn)return;const dt=Math.min(.05,(now-lastT)/1000);lastT=now;g.clearRect(0,0,rainCv.width,rainCv.height);
  for(const d of drops){d.y+=d.v*dt;d.x+=d.v*dt*.06;if(d.y>d.a.y1){d.y=d.a.y0-Math.random()*6;d.x=d.a.x0+Math.random()*(d.a.x1-d.a.x0)}
   if(d.y<d.a.y0||d.x>d.a.x1)continue;g.fillStyle=`rgba(176,222,214,${d.al})`;g.fillRect(d.x|0,d.y|0,1,Math.min(d.l,(d.a.y1-d.y)|0))}
  requestAnimationFrame(tick)};requestAnimationFrame(tick)}
function rainStop(){rainOn=false;if(rainCv)rainCv.getContext('2d').clearRect(0,0,rainCv.width,rainCv.height)}

// ── sounds ──
let A=null,bus=null;const bufs={};
function audio(C){if(!A){A=C.ac();bus=C.sfxBus()}return A}
async function buf(src){if(bufs[src])return bufs[src];bufs[src]=fetch(src).then(r=>r.arrayBuffer()).then(b=>A.decodeAudioData(b)).catch(()=>null);return bufs[src]}
const live=new Set();
// play [from, from+dur] of a recording, with short fades so a cut never clicks
function play(b,t,{from=0,dur,gain=1,rate=1,fadeIn=.02,fadeOut=.06,lp=0,hp=0}={}){if(!b)return null;const s=A.createBufferSource();s.buffer=b;s.playbackRate.value=rate;
 const len=(dur||b.duration-from)/rate,g=A.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+fadeIn);g.gain.setValueAtTime(gain,t+Math.max(fadeIn,len-fadeOut));g.gain.linearRampToValueAtTime(0,t+len);
 let n=s;if(hp){const f=A.createBiquadFilter();f.type='highpass';f.frequency.value=hp;n.connect(f);n=f}if(lp){const f=A.createBiquadFilter();f.type='lowpass';f.frequency.value=lp;n.connect(f);n=f}
 n.connect(g).connect(bus);s.start(t,from,dur||undefined);const node={s,g};live.add(node);s.onended=()=>live.delete(node);return node}
function silence(nodes){const t=A.currentTime;for(const x of nodes){try{x.g.gain.cancelScheduledValues(t);x.g.gain.setValueAtTime(x.g.gain.value,t);x.g.gain.linearRampToValueAtTime(0,t+.04);x.s.stop(t+.06)}catch(e){}live.delete(x)}}
// The wipe recording (sfx/, CC0) is mostly squeaky glass; only one stretch is a soft damp swish. We use only that stroke,
// a little faster or slower each time, in pairs ("fmat, fmat") with gaps, and never as an endless loop.
const WIPE={src:'sfx/wipe_windowwipe_mitchanary_cc0.mp3',from:24.72,dur:.62};
// The sigh recording (sfx/, CC0): a short inhale, then the "haaah" exhale at ~1.15 s. We start just before the exhale so
// the sound lands with the pose (and the little puff) the moment Frame 3 appears.
const SIGH={src:'sfx/sigh_long_sigh_1_everydayeldritch_cc0.mp3',from:.98,dur:1.9};
const SFX={
 wipe:{async start(){const st={nodes:new Set(),timers:[],dead:false};const b=await buf(WIPE.src);if(st.dead||!b)return st;
   let t=.45;
   for(let pair=0;pair<3;pair++){const n=pair===1?3:2;
    for(let j=0;j<n;j++){const rate=.9+Math.random()*.16,gain=(.55+Math.random()*.2)*(j?.85:1),at=t;
     st.timers.push(setTimeout(()=>{if(!st.dead)st.nodes.add(play(b,A.currentTime+.02,{from:WIPE.from,dur:WIPE.dur,rate,gain,hp:140,lp:5200,fadeIn:.03,fadeOut:.12}))},at*1000));
     t+=WIPE.dur/rate*.82+.06+Math.random()*.1}
    t+=1.8+Math.random()*1.4}
   return st},
  stop(st){st.dead=true;st.timers.forEach(clearTimeout);silence(st.nodes)}},
 sigh:{async once(){const b=await buf(SIGH.src);play(b,A.currentTime+.01,{from:SIGH.from,dur:SIGH.dur,gain:.75,fadeIn:.015,fadeOut:.35})}}};
const running={};
function sfxStart(k){if(running[k])return;const s=SFX[k];if(!s||!s.start)return;const p={stop:false};running[k]=p;
 s.start().then(st=>{if(p.stop)SFX[k].stop(st);else p.st=st})}
function sfxStop(k){const p=running[k];if(!p)return;delete running[k];if(p.st)SFX[k].stop(p.st);else p.stop=true}
function sfxStopAll(){for(const k in running)sfxStop(k)}
function sfxOnce(k){const s=SFX[k];if(s&&s.once)s.once()}

async function playScene(scene){const C=window.CAFE;ensure(C.frame);audio(C);abort();
 const me={dead:false,frame:null,beat:-1,id:scene.id,entered:new Set(),phase:'load'};run=me;
 // warm the recordings while the pictures load, so the first wipe and the sigh are ready on time
 buf(WIPE.src);buf(SIGH.src);
 await load(scene);if(me.dead)return false;
 C.hideDialogue();document.body.classList.add('ill-open');el.classList.remove('on','out');card.classList.remove('show');el.hidden=false;me.phase='lines';
 if(window.Music&&scene.music)Music.cue(scene.music,{fade:3});
 const enter=b=>{if(!b.frame||b.frame===me.frame)return;show(scene,b.frame);if(b.onEnter&&!me.entered.has(b.frame)){me.entered.add(b.frame);sfxOnce(b.onEnter)}};
 enter(scene.beats[0]);if(scene.rain)rainStart(scene.rain);
 requestAnimationFrame(()=>requestAnimationFrame(()=>{if(!me.dead)el.classList.add('on')}));
 await C.wait(900);if(me.dead)return false;
 for(let i=0;i<scene.beats.length;i++){const b=scene.beats[i];me.beat=i;
  (b.stop||[]).forEach(sfxStop);enter(b);(b.sfx||[]).forEach(sfxStart);
  await C.say(b.who||scene.who,b.text,b.cls||'',undefined,b.mood,{quiet:true});
  if(me.dead)return false}
 // the last press is used up here: the dialogue closes, nothing in the café hears it
 me.beat=scene.beats.length;me.phase='title';C.hideDialogue();sfxStopAll();
 const end=scene.end||{};
 if(window.Music)Music.cue(null,{fade:2.4});
 if(end.title){card.querySelector('b').textContent=end.title;card.classList.add('show');await C.wait(700);if(me.dead)return false;rainStop();
  await C.wait(end.hold||1800);if(me.dead)return false}
 me.phase='out';if(end.door)C.door();
 el.classList.add('out');await C.wait(1000);if(me.dead)return false;
 close();return true}
function close(){rainStop();if(el){el.hidden=true;el.classList.remove('on','out')}if(card)card.classList.remove('show');document.body.classList.remove('ill-open');run=null}
function abort(){if(run){run.dead=true;sfxStopAll();if(window.CAFE)CAFE.hideDialogue()}close()}
window.Illustrated={play:playScene,abort,get running(){return!!run},
 debug:()=>run?[`illustrated: ${run.id} phase=${run.phase} beat=${run.beat} frame=${run.frame} sfx=${Object.keys(running).join(',')||'—'} entered=${[...run.entered].join(',')||'—'}`]:[]};
})();
