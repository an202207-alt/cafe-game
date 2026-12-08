/* music.js — موسيقى اللعبة (كلها مؤلفة ومسوّاة بالكود، بدون ملفات صوت ولا عينات)
   --------------------------------------------------------------------------
   Music.cue('name')          crossfade to a cue (same cue again = nothing happens, so dialogue never restarts it)
   Music.cue(null)            fade to deliberate silence
   Music.setVolume(v)         music volume 0..1 (saved); Music.duck(on) lowers it a little while someone talks
   Every cue is an arrangement of one of three themes (leitmotifs):
     café theme      – warm soft jazz (Rhodes, upright bass, brushes)            cues: cafe, cafe_soft, night_end
     closing shift   – felt piano, a two-note sigh motif (Chapter 00 opening)    cue: closing
     Abdullah theme  – Hijaz on D, a plucked oud-like string                     cues: abd_warm, abd_story, abd_heavy,
                       mem_office, mem_tension, mem_danger, mem_manager, mem_after, abd_after
     The Girl theme  – a 3/4 waltz in A minor, vibraphone / music box             cues: g2_warm, g2_flirt, g2_intimate,
                       g2_mem, g2_chat, g2_after
   All instruments are synthesised here (oscillators, filtered noise, Karplus-Strong plucked strings). */
(()=>{'use strict';
let AC,master,duckG,comp,rev,revIn,vol=0.6,on=true,cur=null,curName=null,timer=0;const live=new Set();
try{const v=localStorage.getItem('cafe.musicVol');if(v!=null)vol=+v}catch(e){}
const mf=m=>440*Math.pow(2,(m-69)/12);
const R=Math.random;

function init(ac){if(AC)return;AC=ac;
 master=AC.createGain();master.gain.value=on?vol:0;duckG=AC.createGain();duckG.gain.value=1;
 comp=AC.createDynamicsCompressor();comp.threshold.value=-18;comp.ratio.value=3;comp.attack.value=.02;comp.release.value=.3;
 master.connect(duckG).connect(comp).connect(AC.destination);
 // one shared room reverb (generated impulse)
 const len=AC.sampleRate*3.2,ir=AC.createBuffer(2,len,AC.sampleRate);for(let c=0;c<2;c++){const d=ir.getChannelData(c);for(let i=0;i<len;i++)d[i]=(R()*2-1)*Math.pow(1-i/len,2.6)}
 rev=AC.createConvolver();rev.buffer=ir;revIn=AC.createGain();revIn.gain.value=1;const rvOut=AC.createGain();rvOut.gain.value=.5;revIn.connect(rev).connect(rvOut).connect(master);
 timer=setInterval(tick,90)}

// ── instruments ── each plays into `o` (a cue's output: {dry, wet}) at time t
function out(o,g,wet=.3){g.connect(o.dry);if(wet>0){const s=AC.createGain();s.gain.value=wet;g.connect(s).connect(o.wet)}}
function envGain(t,a,peak,decay,end){const g=AC.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(Math.max(.0001,peak*.0001),t+decay);return g}
function osc(type,f,t,end,detune=0){const o=AC.createOscillator();o.type=type;o.frequency.value=f;o.detune.value=detune;o.start(t);o.stop(end+.05);return o}
const KS={};
// plucked string (Karplus-Strong): oud / upright bass; cached per note and brightness
function ksBuf(m,bright,len){const k=m+'|'+bright+'|'+len;if(KS[k])return KS[k];const sr=AC.sampleRate,N=Math.round(sr/mf(m)),n=Math.floor(sr*len),b=AC.createBuffer(1,n,sr),d=b.getChannelData(0),line=new Float32Array(N);
 for(let i=0;i<N;i++)line[i]=(R()*2-1)*(1-bright*.5)+(i<N/2?bright*.6:-bright*.6)*(R()*.5+.5);
 let p=0,prev=0;const fb=m<45?.9965:.9985;for(let i=0;i<n;i++){const v=line[p];const nx=(v+prev)*.5*fb;prev=v;line[p]=nx;d[i]=v;p=(p+1)%N}
 let mx=1e-6;for(let i=0;i<n;i++)mx=Math.max(mx,Math.abs(d[i]));for(let i=0;i<n;i++)d[i]/=mx;return KS[k]=b}
const I={
 rhodes(o,t,m,dur,v){const f=mf(m),end=t+dur+1.2,c=osc('sine',f,t,end),c2=osc('sine',f*2,t,end),mod=osc('sine',f,t,end),mg=AC.createGain();
  mg.gain.setValueAtTime(f*1.6*v,t);mg.gain.exponentialRampToValueAtTime(f*.08,t+.9);mod.connect(mg).connect(c.frequency);
  const g=envGain(t,.006,.16*v,dur+1.1),g2=AC.createGain();g2.gain.value=.12;c.connect(g);c2.connect(g2).connect(g);out(o,g,.35)},
 piano(o,t,m,dur,v){const f=mf(m),end=t+dur+1.6,g=envGain(t,.004,.14*v,Math.min(4,dur+1.5));
  [[1,1,0],[2,.45,3],[3,.2,-4],[4,.08,6]].forEach(([h,a,dt])=>{const x=osc(h<3?'triangle':'sine',f*h,t,end,dt),xg=AC.createGain();xg.gain.setValueAtTime(a,t);xg.gain.exponentialRampToValueAtTime(a*.05,t+ (h>1?1.2:2.5));x.connect(xg).connect(g)});
  const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=Math.min(5000,f*6);g.connect(lp);out(o,lp,.45)},
 oud(o,t,m,dur,v,bend){const s=AC.createBufferSource();s.buffer=ksBuf(m,.85,2.4);if(bend){s.playbackRate.setValueAtTime(Math.pow(2,-bend/12),t);s.playbackRate.exponentialRampToValueAtTime(1,t+.12)}
  const bp=AC.createBiquadFilter();bp.type='peaking';bp.frequency.value=900;bp.gain.value=5;bp.Q.value=1.2;const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=3200;
  const g=AC.createGain();g.gain.setValueAtTime(.32*v,t);g.gain.setTargetAtTime(.0001,t+Math.max(.25,dur),.35);s.connect(bp).connect(lp).connect(g);s.start(t);s.stop(t+2.4);out(o,g,.4)},
 bass(o,t,m,dur,v){const s=AC.createBufferSource();s.buffer=ksBuf(m,.35,2.2);const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=520;const g=AC.createGain();g.gain.setValueAtTime(.55*v,t);g.gain.setTargetAtTime(.0001,t+dur*.9,.12);s.connect(lp).connect(g);s.start(t);s.stop(t+2.2);out(o,g,.08)},
 brush(o,t,v,long){const n=AC.sampleRate*.4,b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=R()*2-1;const s=AC.createBufferSource();s.buffer=b;
  const bp=AC.createBiquadFilter();bp.type='bandpass';bp.frequency.value=long?2600:5200;bp.Q.value=.7;const g=AC.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.05*v,t+(long?.06:.004));g.gain.exponentialRampToValueAtTime(.0001,t+(long?.32:.09));s.connect(bp).connect(g);s.start(t);s.stop(t+.4);out(o,g,.15)},
 pad(o,t,notes,dur,v,bright=900,att=1.2){const g=AC.createGain(),end=t+dur+2.2;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.05*v,t+att);g.gain.setValueAtTime(.05*v,t+dur);g.gain.linearRampToValueAtTime(.0001,end);
  const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=bright;lp.Q.value=.4;
  notes.forEach(m=>[-7,7].forEach(dt=>{const x=osc('sawtooth',mf(m),t,end,dt);x.connect(lp)}));lp.connect(g);out(o,g,.6)},
 bell(o,t,m,dur,v,vib){const f=mf(m),end=t+dur+2,g=envGain(t,.003,.17*v,dur+1.8);
  [[1,1],[3.01,.28],[5.4,.08]].forEach(([h,a])=>{const x=osc('sine',f*h,t,end),xg=AC.createGain();xg.gain.setValueAtTime(a,t);xg.gain.exponentialRampToValueAtTime(a*.02,t+(h>1?.5:dur+1.5));x.connect(xg).connect(g)});
  if(vib){const l=osc('sine',5.2,t,end),lg=AC.createGain();lg.gain.value=.35;const tg=AC.createGain();tg.gain.value=.65;l.connect(lg).connect(tg.gain);g.connect(tg);out(o,tg,.5)}else out(o,g,.55)},
 drone(o,t,m,dur,v,beat=.6){const g=AC.createGain(),end=t+dur+3;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.09*v,t+2.5);g.gain.setValueAtTime(.09*v,t+dur);g.gain.linearRampToValueAtTime(.0001,end);
  const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=380;[0,beat].forEach(d=>osc('sine',mf(m)+d,t,end).connect(lp));osc('triangle',mf(m+12),t,end,4).connect(lp);lp.connect(g);out(o,g,.4)},
 glass(o,t,m,dur,v,beat=3){const g=AC.createGain(),end=t+dur+3;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.025*v,t+3);g.gain.setValueAtTime(.025*v,t+dur);g.gain.linearRampToValueAtTime(.0001,end);
  [0,beat].forEach(d=>osc('sine',mf(m)+d,t,end).connect(g));out(o,g,.8)},
 thump(o,t,v){const x=osc('sine',58,t,t+.5),g=AC.createGain();x.frequency.setValueAtTime(70,t);x.frequency.exponentialRampToValueAtTime(38,t+.3);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.3*v,t+.015);g.gain.exponentialRampToValueAtTime(.0001,t+.4);x.connect(g);out(o,g,.05)},
 trem(o,t,notes,dur,v,rate=7){const g=AC.createGain(),end=t+dur+1.5;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.035*v,t+1.5);g.gain.setValueAtTime(.035*v,t+dur);g.gain.linearRampToValueAtTime(.0001,end);
  const am=AC.createGain();am.gain.value=.5;const l=osc('sine',rate,t,end),lg=AC.createGain();lg.gain.value=.5;l.connect(lg).connect(am.gain);
  const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1400;notes.forEach(m=>osc('sawtooth',mf(m),t,end,R()*8-4).connect(lp));lp.connect(am).connect(g);out(o,g,.5)},
 // felt piano: a piano with a felt strip over the strings — soft hammer, dark top, a little thump, close and warm
 felt(o,t,m,dur,v){const f=mf(m),end=t+dur+2,g=AC.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.15*v,t+.012);g.gain.exponentialRampToValueAtTime(.06*v,t+.5);g.gain.exponentialRampToValueAtTime(.0001,t+Math.min(5,dur+1.8));
  [[1,1,0],[2,.32,2],[3,.09,-3]].forEach(([h,a,dt])=>{const x=osc(h===1?'triangle':'sine',f*h,t,end,dt),xg=AC.createGain();xg.gain.setValueAtTime(a,t);xg.gain.exponentialRampToValueAtTime(a*.04,t+(h>1?.9:2.8));x.connect(xg).connect(g)});
  const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.setValueAtTime(Math.min(2400,f*4),t);lp.frequency.exponentialRampToValueAtTime(Math.min(1200,f*2.2),t+.6);lp.Q.value=.3;g.connect(lp);
  const n=AC.sampleRate*.05,b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(R()*2-1)*Math.pow(1-i/n,4);const s=AC.createBufferSource();s.buffer=b;const bp=AC.createBiquadFilter();bp.type='lowpass';bp.frequency.value=420;const tg=AC.createGain();tg.gain.value=.05*v;s.connect(bp).connect(tg);s.start(t);
  out(o,lp,.5);out(o,tg,.2)},
 snap(o,t,v){const n=AC.sampleRate*.05,b=AC.createBuffer(1,n,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(R()*2-1)*Math.pow(1-i/n,6);const s=AC.createBufferSource();s.buffer=b;const bp=AC.createBiquadFilter();bp.type='bandpass';bp.frequency.value=2200;bp.Q.value=3;const g=AC.createGain();g.gain.value=.14*v;s.connect(bp).connect(g);s.start(t);out(o,g,.3)}};

// ── the three themes (original melodies written for this game). [beat, midi, length] ──
// Abdullah — Hijaz on D (D Eb F# G A Bb C): a falling phrase that keeps landing back on D, then a rising answer that doesn't resolve
const ABD_A=[[0,69,1.5],[1.5,67,.5],[2,66,1],[3,63,1],[4,62,3]];
const ABD_B=[[0,62,.5],[.5,63,.5],[1,66,1],[2,67,1],[3,69,1],[4,70,1.5],[5.5,69,.5],[6,67,2]];
// The Girl — 3/4 waltz in A minor: reaches up, hesitates, comes back down
const G2_M=[[0,76,1],[1,79,1],[2,81,1],[3,84,1.5],[4.5,83,.5],[5,81,1],[6,79,2],[8,76,1],[9,74,1],[10,76,2]];
// Café — a lazy F-major line
const CAFE_M=[[0,69,1],[1,72,.5],[1.5,74,1.5],[3,76,1],[4,74,.5],[4.5,72,1],[5.5,69,2.5]];
// Closing shift (Chapter 00 opening, عبدالرحمن alone at the counter) — F major, felt piano.
// A two-note sigh (falling third) and, now and then, a little lifted note after it: tired, a bit amused, not sad.
const CLOSE_CH=[[41,48,52,57],[38,45,52,53],[34,41,45,50],[36,43,46,53],[41,48,52,57],[33,40,43,48],[34,41,48,50],[36,43,46,50]];
const CLOSE_M=[[[0,72,1],[1,69,2.2],[3.5,70,.5]],null,[[0,69,1],[1,65,2.8]],null,[[0,72,1],[1,69,1.6],[2.75,67,1]],null,[[0,72,1],[1,74,3]],null];
const tr=(mel,k)=>mel.map(([b,m,l])=>[b,m+k,l]);

// chords (midi) for each progression
const CAFE_CH=[[53,57,60,64],[50,53,57,60,64],[55,58,62,65,69],[48,52,58,62],[57,60,64,67],[50,54,60,63],[55,58,62,65],[48,53,58,62]];
const CAFE_BASS=[[41,45,48,40],[38,41,45,43],[43,46,50,47],[36,40,43,40],[45,48,52,50],[38,42,45,44],[43,46,50,47],[36,41,43,40]];
const ABD_CH=[[50,54,57,60,63],[50,54,57,60,63],[55,58,62,65],[55,58,62,65],[48,51,55,58],[51,55,58,62],[50,54,57,60,63],[50,54,57,63]];
const ABD_ROOT=[38,38,43,43,36,39,38,38];
const G2_CH=[[57,60,64,67,71],[53,57,60,64],[48,52,55,59,64],[52,56,59,62]];
const G2_ROOT=[45,41,48,40];

// helpers to schedule a melody across bars
function melody(o,inst,mel,startBeat,bar,bpb,t0,spb,v,opt={}){for(const[b,m,l]of mel){const gb=b-startBeat;if(gb>=bar*bpb&&gb<(bar+1)*bpb){const tt=t0+(gb-bar*bpb)*spb;inst(o,tt+(opt.hum?R()*.02:0),m,l*spb*(opt.legato||1),v*(opt.vel?opt.vel():1),opt.bend&&R()<opt.bend?1:0)}}}
const sw=(spb,s)=>spb*s; // swung off-beat position

// ── cues: {bpm, bpb (beats per bar), bars (loop length), bar(o, barIndex, loopIndex, t0, spb)} ──
const CUES={
 cafe:{bpm:74,bpb:4,bars:8,bar(o,b,L,t,s){
  const ch=CAFE_CH[b];I.rhodes(o,t,ch[0],s*1.6,.7);ch.slice(1).forEach(m=>I.rhodes(o,t+.01,m,s*1.6,.55));if(R()<.55)ch.slice(1).forEach(m=>I.rhodes(o,t+s*1.66,m,s*.9,.4));
  CAFE_BASS[b].forEach((m,i)=>I.bass(o,t+i*s,m,s*.95,.8));
  for(let i=0;i<4;i++){I.brush(o,t+i*s,.35,i%2===1);I.brush(o,t+i*s+s*.66,.18)}
  if(L%2===1)melody(o,I.rhodes,tr(CAFE_M,12),0,b%4,4,t,s,.55,{hum:1})}},
 cafe_soft:{bpm:68,bpb:4,bars:8,bar(o,b,L,t,s){const ch=CAFE_CH[b];ch.forEach((m,i)=>I.rhodes(o,t+i*.04,m,s*3.5,.45));I.bass(o,t,CAFE_BASS[b][0],s*1.8,.6);I.bass(o,t+s*2,CAFE_BASS[b][2],s*1.8,.45);I.brush(o,t+s,.15,1);I.brush(o,t+s*3,.15,1)}},
 // the illustrated opening: late, worn out, quietly funny. Low rolled chords, the sigh motif every other bar, lots of room.
 // The lifted note only sometimes (and never twice in a row), so the loop doesn't feel mechanical while the player reads.
 closing:{bpm:54,bpb:4,bars:8,bar(o,b,L,t,s){const ch=CLOSE_CH[b];I.felt(o,t,ch[0],s*3.6,.62);ch.slice(1).forEach((m,i)=>I.felt(o,t+.07+i*.06,m,s*3.2,.36));
  if(R()<.35)ch.slice(2).forEach((m,i)=>I.felt(o,t+s*2.5+i*.05,m,s*1.2,.2));
  const mel=CLOSE_M[b];if(mel){const lift=b===0&&L%2===0;mel.forEach(([k,m,l],i)=>{if(i===2&&b===0&&!lift)return;I.felt(o,t+k*s+R()*.02,m,l*s,i===0?.5:.42)})}}},
 night_end:{bpm:56,bpb:4,bars:8,bar(o,b,L,t,s){const ch=CAFE_CH[b];ch.forEach((m,i)=>I.rhodes(o,t+i*.09,m,s*3.8,.35));if(b<4)melody(o,I.rhodes,tr(CAFE_M,12),0,b,4,t,s*1.15,.45)}},
 // Abdullah, warm: his theme on oud over the café trio, in his key
 abd_warm:{bpm:70,bpb:4,bars:8,bar(o,b,L,t,s){const ch=ABD_CH[b];ch.forEach(m=>I.rhodes(o,t+.01,m,s*2.5,.42));I.bass(o,t,ABD_ROOT[b],s*1.9,.7);I.bass(o,t+s*2,ABD_ROOT[b]+7,s*1.9,.55);
  I.brush(o,t+s,.22,1);I.brush(o,t+s*3,.22,1);for(let i=0;i<4;i++)I.brush(o,t+i*s+s*.66,.1);
  if(b<2)melody(o,I.oud,ABD_A,0,b,4,t,s,.75,{bend:.3});else if(b>=4&&b<6)melody(o,I.oud,ABD_B,0,b-4,4,t,s,.7,{bend:.3})}},
 // when he starts telling his story: slower, no drums, piano under the oud
 abd_story:{bpm:60,bpb:4,bars:8,bar(o,b,L,t,s){const ch=ABD_CH[b];ch.forEach((m,i)=>I.piano(o,t+i*s*.5,m,s*2,.4));I.pad(o,t,[ch[0]-12,ch[2]],s*4,.6,700);I.bass(o,t,ABD_ROOT[b],s*3.5,.5);
  if(b<2)melody(o,I.oud,ABD_A,0,b,4,t,s,.7,{bend:.4});else if(b>=4&&b<6)melody(o,I.oud,ABD_B,0,b-4,4,t,s,.6,{bend:.4})}},
 // the truth coming: low drone, minor colours, only the first notes of his theme
 abd_heavy:{bpm:52,bpb:4,bars:4,bar(o,b,L,t,s){if(b===0)I.drone(o,t,38,s*16,.5);const P=[[50,53,57],[55,58,62],[46,50,53],[45,49,52]][b];I.pad(o,t,P,s*4,.7,520,2);
  if(b%2===0)melody(o,I.piano,ABD_A.slice(0,3),0,0,4,t,s*1.3,.5)}},
 // memory: the empty office. restrained, cold, the theme far away
 mem_office:{bpm:56,bpb:4,bars:4,bar(o,b,L,t,s){I.pad(o,t,[[50,57,64],[46,53,57,64],[50,57,62],[43,50,58]][b],s*4,.55,600,2);
  [0,1.5,3].forEach((k,i)=>{if(R()<.7)I.bell(o,t+k*s,[74,81,76,79][(b+i)%4],s,.25)});if(b===2&&L%2===0)melody(o,I.oud,tr(ABD_A,-12),0,0,4,t,s*1.2,.35)}},
 // after the scream: a low pulse like a heartbeat, a held semitone that won't resolve
 mem_tension:{bpm:64,bpb:4,bars:4,bar(o,b,L,t,s){I.thump(o,t,.8);I.thump(o,t+s*.45,.5);I.thump(o,t+s*2,.7);I.thump(o,t+s*2.45,.45);
  if(b===0)I.trem(o,t,[38,39],s*16,.7,5);I.pad(o,t,[62,63+(b>1?0:0)],s*4,.35,900,2.5)}},
 // hiding: tremolo cluster, rising pulse, a high thin tone
 mem_danger:{bpm:84,bpb:4,bars:4,bar(o,b,L,t,s){for(let i=0;i<4;i++){I.thump(o,t+i*s,.75);I.thump(o,t+i*s+s*.4,.45)}
  if(b===0){I.trem(o,t,[38,39,45],s*16,.9,9);I.glass(o,t,86,s*16,.6,2)}I.pad(o,t,[50+b,51+b],s*4,.3,1200,1)}},
 // the manager walks out: almost nothing. detuned glass, a floor-deep drone, a few irregular dull hits
 mem_manager:{bpm:50,bpb:4,bars:4,bar(o,b,L,t,s){if(b===0){I.drone(o,t,26,s*16,.5,1.3);I.glass(o,t+s,87,s*14,.9,4.5);I.glass(o,t+s*3,88,s*12,.6,6)}
  if(R()<.5)I.thump(o,t+R()*s*3,.35);if(b===3)I.trem(o,t,[39,40],s*4,.4,3)}},
 // aftermath: his theme alone on the oud, slow, with space around it
 mem_after:{bpm:46,bpb:4,bars:4,bar(o,b,L,t,s){if(b===0)I.pad(o,t,[38,45,50],s*16,.5,420,3);if(b<2)melody(o,I.oud,ABD_A,0,b,4,t,s,.6,{bend:.5,legato:1.4})}},
 // back in the café after the memory: his theme on piano, tragic and quiet
 abd_after:{bpm:50,bpb:4,bars:8,bar(o,b,L,t,s){const P=[[50,53,57],[50,53,57],[55,58,62],[55,58,62],[46,50,53],[51,55,58],[45,49,52],[50,53,57]][b];I.pad(o,t,P,s*4,.45,600,2);I.bass(o,t,P[0]-12,s*3.5,.4);
  if(b<2)melody(o,I.piano,ABD_A,0,b,4,t,s,.45);else if(b>=4&&b<6)melody(o,I.piano,ABD_B,0,b-4,4,t,s,.4)}},
 // The Girl, warm: her waltz on vibraphone over a soft jazz waltz
 g2_warm:{bpm:96,bpb:3,bars:8,bar(o,b,L,t,s){const ch=G2_CH[b%4];I.bass(o,t,G2_ROOT[b%4],s*.95,.75);ch.slice(1).forEach(m=>{I.rhodes(o,t+s,m,s*.8,.32);I.rhodes(o,t+s*2,m,s*.8,.28)});I.brush(o,t,.2,1);I.brush(o,t+s,.12);I.brush(o,t+s*2,.12);
  melody(o,(o2,tt,m,d,v)=>I.bell(o2,tt,m,d,v,1),G2_M,0,b%4,3,t,s,.6)}},
 // lighter: her theme an octave up, finger snaps, little grace notes
 g2_flirt:{bpm:104,bpb:3,bars:8,bar(o,b,L,t,s){const ch=G2_CH[b%4];I.bass(o,t,G2_ROOT[b%4],s*.9,.7);ch.slice(1).forEach(m=>I.rhodes(o,t+s,m+12,s*.6,.25));I.snap(o,t+s,.7);I.snap(o,t+s*2,.6);
  melody(o,(o2,tt,m,d,v)=>{I.bell(o2,tt,m+12,d,v,1);if(R()<.25)I.bell(o2,tt-.05,m+14,.1,v*.4)},G2_M,0,b%4,3,t,s,.5)}},
 // intimate: music box alone with a breath of pad
 g2_intimate:{bpm:76,bpb:3,bars:4,bar(o,b,L,t,s){if(b===0)I.pad(o,t,[57,64],s*12,.4,700,2.5);melody(o,I.bell,G2_M,0,b,3,t,s,.55)}},
 // her room, a year of the same nights: slower music box, slightly out of tune, low piano notes
 g2_mem:{bpm:62,bpb:3,bars:4,bar(o,b,L,t,s){melody(o,(o2,tt,m,d,v)=>I.bell(o2,tt,m-0.12+R()*.08,d,v),G2_M,0,b,3,t,s,.45);I.piano(o,t,G2_ROOT[b]-12,s*3,.35);if(b===0)I.pad(o,t,[45,52,57],s*12,.35,500,3)}},
 // reading the old chat: only a few high notes and air
 g2_chat:{bpm:54,bpb:3,bars:4,bar(o,b,L,t,s){if(b===0)I.pad(o,t,[64,69],s*12,.3,900,3);if(b%2===0)melody(o,I.bell,tr(G2_M.slice(0,3),12),0,0,3,t,s*1.4,.5)}},
 // after her memory: her waltz on piano, slow, warm underneath
 g2_after:{bpm:66,bpb:3,bars:4,bar(o,b,L,t,s){const ch=G2_CH[b];I.piano(o,t,G2_ROOT[b],s*2.8,.4);ch.slice(1,3).forEach(m=>I.piano(o,t+s,m,s*1.8,.25));if(b===0)I.pad(o,t,[57,64,69],s*12,.35,650,2);melody(o,I.piano,G2_M,0,b,3,t,s,.6)}}};

// ── scheduler: each running cue keeps its own clock; a cue fades in/out on its own gain ──
function start(name,fade){const def=CUES[name];const g=AC.createGain();g.gain.value=0;g.connect(master);const wet=AC.createGain();wet.connect(revIn);wet.gain.value=0;
 const c={name,def,g,wet,o:{dry:g,wet},next:AC.currentTime+.15,bar:0,loop:0,spb:60/def.bpm,dead:false};
 const T=AC.currentTime;g.gain.setValueAtTime(0,T);g.gain.linearRampToValueAtTime(1,T+fade);wet.gain.setValueAtTime(0,T);wet.gain.linearRampToValueAtTime(1,T+fade);
 // route the cue's reverb send through a gain we can fade too
 c.o={dry:g,wet};live.add(c);return c}
function stop(c,fade){if(!c||c.dead)return;c.dead=true;const T=AC.currentTime;[c.g,c.wet].forEach(x=>{x.gain.cancelScheduledValues(T);x.gain.setValueAtTime(x.gain.value,T);x.gain.linearRampToValueAtTime(0,T+fade)});setTimeout(()=>{live.delete(c);try{c.g.disconnect();c.wet.disconnect()}catch(e){}},fade*1000+4000)}
function tick(){if(!AC)return;const ahead=AC.currentTime+.6;for(const c of live){if(c.dead)continue;while(c.next<ahead){try{c.def.bar(c.o,c.bar,c.loop,c.next,c.spb)}catch(e){console.error(e)}c.next+=c.spb*c.def.bpb;c.bar++;if(c.bar>=c.def.bars){c.bar=0;c.loop++}}}}

window.Music={init,CUES,
 get current(){return curName},
 cue(name,o={}){if(!AC||name===curName)return;const fade=o.fade!=null?o.fade:3;curName=name;stop(cur,fade);cur=name&&CUES[name]?start(name,Math.max(.05,fade*(o.inFade||.8))):null},
 setVolume(v){vol=v;try{localStorage.setItem('cafe.musicVol',v)}catch(e){}if(master)master.gain.setTargetAtTime(on?v:0,AC.currentTime,.1)},
 get volume(){return vol},
 setOn(v){on=v;if(master)master.gain.setTargetAtTime(on?vol:0,AC.currentTime,.4)},
 duck(d){if(duckG)duckG.gain.setTargetAtTime(d?.72:1,AC.currentTime,d?.25:.8)},
 debug(){return[`music: ${curName||'(silence)'}  playing=${[...live].filter(c=>!c.dead).map(c=>c.name).join(',')||'—'}  vol=${vol}`]}};
})();
