// bar2.js — the new bar (Dahoom's brewing prototype, "1-prototype-bar" v9 + the new V60), used in Chapter 00 only.
// Every other night still uses barista.js. Opened from brew() in index.html while Chapter00.running is true.
// API: await Bar2.start({customer, recipe | accept[], suggest, note}) → {orderMatch, reaction, score, madeName, mismatches, drink:null, steps}
// The customer's reaction lines stay authored in the story; this screen only makes the drink.
(function(){
const ROOT=document.createElement('div');ROOT.id='b2';ROOT.hidden=true;ROOT.setAttribute('role','dialog');ROOT.setAttribute('aria-label','البار');
ROOT.innerHTML=`<style>
#b2{position:fixed;inset:0;z-index:1000;overflow:auto;direction:rtl;color:#f6ecdf;font:16px/1.6 Tajawal,system-ui,sans-serif;background:radial-gradient(120% 80% at 50% 0%,#24170e,#120c08 70%)}
#b2[hidden],#b2 [hidden]{display:none!important}
#b2 *{box-sizing:border-box;min-width:0}
#b2 .b2wrap{width:min(1180px,calc((100vh - 150px)*16/9),96vw);margin:0 auto;padding:10px 0 20px}
#b2 .b2steps{display:flex;gap:6px;margin-bottom:8px;flex-wrap:wrap;min-height:28px}
#b2 .b2steps span{font-size:13px;padding:2px 10px;border-radius:20px;background:#2c1b10;color:#b9a48d;border:1px solid #4a3020}
#b2 .b2steps span.on{background:#ffb35c;color:#2a1606;border-color:#ffb35c;font-weight:700}
#b2 .b2steps span.done{color:#9fd36b;border-color:#3f5a2a}
#b2 .b2frame{position:relative;border-radius:12px;overflow:hidden;box-shadow:0 30px 80px -30px #000,0 0 0 1px #3a2618;user-select:none;-webkit-user-select:none}
#b2 canvas{display:block;width:100%;height:auto;aspect-ratio:16/9;background:#1a120c;touch-action:none}
#b2 .b2panel{margin-top:10px;background:#1a100a;border:1px solid #4a3020;border-radius:10px;padding:12px 16px;display:grid;gap:10px}
#b2 .b2say{font-size:clamp(15px,2vw,19px);font-weight:500;margin:0;min-height:1.6em}
#b2 .b2row{display:flex;gap:10px;flex-wrap:wrap;align-items:center;justify-content:space-between}
#b2 .b2pick{display:flex;gap:8px;flex-wrap:wrap}
#b2 button{font:700 16px Tajawal,sans-serif;min-height:46px;padding:0 22px;border-radius:10px;border:1px solid #6b4426;background:#2c1b10;color:#f6ecdf;cursor:pointer}
#b2 button.go{background:#ffb35c;color:#2a1606;border-color:#ffb35c}
#b2 button:focus-visible{outline:3px solid #fff;outline-offset:2px}
#b2 .b2hctl{display:flex;align-items:center;gap:12px;font-weight:700;flex:1;min-width:240px}
#b2 .b2hctl input{flex:1;accent-color:#ffb35c;height:28px}
#b2 .b2hctl b{color:#ffb35c;min-width:52px}
#b2 .b2note{color:#b9a48d;font-size:14px;margin:0}
</style>
<div class="b2wrap">
 <div class="b2steps" id="b2-steps"></div>
 <div class="b2frame" id="b2-frame"><canvas id="b2-c" width="1280" height="720" aria-label="البار وشاشات التحضير"></canvas></div>
 <div class="b2panel">
  <p class="b2say" id="b2-say"></p>
  <div class="b2pick" id="b2-pick" hidden></div>
  <div class="b2row">
   <label class="b2hctl" id="b2-hwrap" hidden><span>ارتفاع الإبريق</span><input type="range" id="b2-hgt" min="0" max="100" value="100" aria-label="ارتفاع الإبريق"><b id="b2-hlbl">عالي</b></label>
   <span class="b2note" id="b2-note"></span>
   <span style="display:flex;gap:8px;margin-inline-start:auto"><button id="b2-alt" hidden></button><button class="go" id="b2-next" hidden>التالي</button></span>
  </div>
 </div>
</div>`;
document.body.appendChild(ROOT);
let ACT=false,RES=null;
const $=id=>document.getElementById("b2-"+id);
const C=$('c'),W=1280,H=720;let g=C.getContext('2d');const MAING=g;
const LO=document.createElement('canvas');LO.width=640;LO.height=360;const loX=LO.getContext('2d');
function lowres(fn,f=.5){loX.setTransform(1,0,0,1,0,0);loX.clearRect(0,0,LO.width,LO.height);loX.setTransform(f,0,0,f,0,0);g=loX;try{fn()}finally{g=MAING}MAING.save();MAING.imageSmoothingEnabled=false;MAING.drawImage(LO,0,0,LO.width,LO.height,0,0,LO.width/f,LO.height/f);MAING.restore()}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rnd=(a,b)=>a+Math.random()*(b-a),lerp=(a,b,t)=>a+(b-a)*t;
const sst=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const say=t=>$('say').textContent=t,note=t=>$('note').textContent=t;
const FONT='Tajawal,system-ui,sans-serif';

// ================= audio =================
let AC,noiseG,hissG;
function ac(){if(!AC){AC=new (window.AudioContext||window.webkitAudioContext)();
 const mk=(f,q,type='bandpass')=>{const len=AC.sampleRate,b=AC.createBuffer(1,len,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;const s=AC.createBufferSource();s.buffer=b;s.loop=true;const f1=AC.createBiquadFilter();f1.type=type;f1.frequency.value=f;f1.Q.value=q;const gg=AC.createGain();gg.gain.value=0;s.connect(f1).connect(gg).connect(AC.destination);s.start();return{g:gg,f:f1}};
 noiseG=mk(700,.9);hissG=mk(4200,1.2)}if(AC.state==='suspended')AC.resume()}
const setG=(n,v,f)=>{if(!AC||!n)return;n.g.gain.setTargetAtTime(v,AC.currentTime,.04);if(f)n.f.frequency.setTargetAtTime(f,AC.currentTime,.05)};
function tone(f,d,v=.05,type='sine'){if(!AC)return;const o=AC.createOscillator(),gg=AC.createGain(),t=AC.currentTime;o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*.6,t+d);gg.gain.setValueAtTime(v,t);gg.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(gg).connect(AC.destination);o.start(t);o.stop(t+d)}
function quiet(){setG(noiseG,0);setG(hissG,0);if(AC){if(SND.gr)grinderSet(false);if(SND.sc)scrapeSet(0);if(SND.pu)pumpSet(false,0)}}
const SND={};
function mkNoise(){const len=AC.sampleRate*2,b=AC.createBuffer(1,len,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1;const s=AC.createBufferSource();s.buffer=b;s.loop=true;s.start();return s}
function grinderSnd(){if(SND.gr)return SND.gr;const out=AC.createGain();out.gain.value=0;out.connect(AC.destination);
 const m=AC.createOscillator();m.type='sawtooth';m.frequency.value=30;const m2=AC.createOscillator();m2.type='square';m2.frequency.value=60;
 const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=650;const mg=AC.createGain();mg.gain.value=.32;const m2g=AC.createGain();m2g.gain.value=.07;
 m.connect(lp);m2.connect(m2g).connect(lp);lp.connect(mg).connect(out);m.start();m2.start();
 const n=mkNoise();const bp=AC.createBiquadFilter();bp.type='bandpass';bp.frequency.value=2400;bp.Q.value=.8;const ng=AC.createGain();ng.gain.value=0;n.connect(bp).connect(ng).connect(out);
 SND.gr={out,m,m2,ng,bp};return SND.gr}
function grinderSet(on){if(!AC)return;const s=grinderSnd(),t=AC.currentTime;
 if(on){s.out.gain.setTargetAtTime(.12,t,.05);s.m.frequency.setTargetAtTime(96,t,.12);s.m2.frequency.setTargetAtTime(192,t,.12);s.ng.gain.setTargetAtTime(.35+.55*Math.random(),t,.015);s.bp.frequency.setTargetAtTime(1600+Math.random()*1800,t,.015)}
 else{s.m.frequency.setTargetAtTime(28,t,.35);s.m2.frequency.setTargetAtTime(56,t,.35);s.ng.gain.setTargetAtTime(0,t,.06);s.out.gain.setTargetAtTime(0,t,.5)}}
function scrapeSnd(){if(SND.sc)return SND.sc;const n=mkNoise();const hp=AC.createBiquadFilter();hp.type='highpass';hp.frequency.value=700;const bp=AC.createBiquadFilter();bp.type='bandpass';bp.frequency.value=2600;bp.Q.value=.7;const gn=AC.createGain();gn.gain.value=0;n.connect(hp).connect(bp).connect(gn).connect(AC.destination);SND.sc={gn,bp};return SND.sc}
function scrapeSet(v){if(!AC)return;const s=scrapeSnd();s.gn.gain.setTargetAtTime(v,AC.currentTime,.03);s.bp.frequency.setTargetAtTime(1800+v*9000,AC.currentTime,.05)}
function tick(v=.02){if(!AC)return;const o=AC.createOscillator(),gg=AC.createGain(),t=AC.currentTime;o.type='triangle';o.frequency.value=3000+Math.random()*900;gg.gain.setValueAtTime(v,t);gg.gain.exponentialRampToValueAtTime(.0001,t+.03);o.connect(gg).connect(AC.destination);o.start(t);o.stop(t+.035)}
function pumpSnd(){if(SND.pu)return SND.pu;const out=AC.createGain();out.gain.value=0;out.connect(AC.destination);const o=AC.createOscillator();o.type='sawtooth';o.frequency.value=50;const lp=AC.createBiquadFilter();lp.type='lowpass';lp.frequency.value=360;o.connect(lp).connect(out);o.start();
 const n=mkNoise();const bp=AC.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1100;bp.Q.value=2.5;const tg=AC.createGain();tg.gain.value=0;n.connect(bp).connect(tg).connect(AC.destination);SND.pu={out,tg,bp};return SND.pu}
function pumpSet(on,flow){if(!AC)return;const s=pumpSnd(),t=AC.currentTime;s.out.gain.setTargetAtTime(on?.08:0,t,.06);s.tg.gain.setTargetAtTime(on?flow*(.05+.05*Math.random()):0,t,.03);s.bp.frequency.setTargetAtTime(800+Math.random()*600,t,.03)}

// ================= pointer =================
const P={x:-999,y:-999,down:false,vx:0,vy:0,lx:0,ly:0};
function loc(e){const r=C.getBoundingClientRect();return{x:(e.clientX-r.left)/r.width*W,y:(e.clientY-r.top)/r.height*H}}
C.addEventListener('pointerdown',e=>{ac();C.setPointerCapture(e.pointerId);const p=loc(e);
 if(TK.big){TK.big=false;tone(500,.05,.03);return}const tr=ticketRect();if(D&&p.x>tr.x&&p.x<tr.x+tr.w&&p.y>tr.y-10&&p.y<tr.y+tr.h){TK.big=true;tone(700,.05,.03);return}
 if(cur&&cur.pdown&&cur.pdown(e.pointerId,p))return;P.x=p.x;P.y=p.y;P.down=true;P.id=e.pointerId;cur&&cur.down&&cur.down()});
C.addEventListener('pointermove',e=>{const p=loc(e);if(cur&&cur.pmove&&cur.pmove(e.pointerId,p))return;P.x=p.x;P.y=p.y;cur&&cur.move&&cur.move()});
const up=e=>{if(cur&&cur.pup&&cur.pup(e.pointerId))return;if(!P.down)return;P.down=false;cur&&cur.up&&cur.up()};C.addEventListener('pointerup',up);C.addEventListener('pointercancel',up);
addEventListener('keydown',e=>{if(!ACT)return;cur&&cur.key&&cur.key(e)});
C.addEventListener('wheel',e=>{if(cur&&cur.wheel){e.preventDefault();cur.wheel(e.deltaY)}},{passive:false});

// ================= shared drawing =================
const woodC=document.createElement('canvas');woodC.width=W;woodC.height=H;{const w=woodC.getContext('2d');
 const gr=w.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#5a3820');gr.addColorStop(1,'#3a2414');w.fillStyle=gr;w.fillRect(0,0,W,H);
 for(let y=0;y<H;y+=90){w.fillStyle='rgba(0,0,0,.18)';w.fillRect(0,y,W,2);for(let i=0;i<40;i++){w.strokeStyle=`rgba(${rnd(0,1)<.5?'255,220,180':'20,10,5'},${rnd(.03,.07)})`;w.lineWidth=rnd(1,3);w.beginPath();const yy=y+rnd(6,84);w.moveTo(0,yy);for(let x=0;x<=W;x+=80)w.lineTo(x,yy+Math.sin(x*.004+i)*rnd(1,4));w.stroke()}}
 const v=w.createRadialGradient(W/2,H/2,200,W/2,H/2,820);v.addColorStop(0,'rgba(255,190,120,.10)');v.addColorStop(1,'rgba(0,0,0,.55)');w.fillStyle=v;w.fillRect(0,0,W,H)}
function bg(){g.drawImage(woodC,0,0)}
function circ(x,y,r,f){g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=f;g.fill()}
function radial(x,y,r0,r1,stops){const gr=g.createRadialGradient(x,y,r0,x,y,r1);stops.forEach(([o,c])=>gr.addColorStop(o,c));return gr}
function shadow(x,y,r,a=.45){circ(x+10,y+16,r,`rgba(0,0,0,${a})`)}
function rr(x,y,w,h,r){g.beginPath();g.roundRect(x,y,w,h,r)}
function scale(x,y,w,grams,extra){g.save();shadow(x+w/2,y+40,0);rr(x,y,w,64,14);g.fillStyle='#17171b';g.fill();rr(x+6,y+6,w-12,52,10);g.fillStyle='#222228';g.fill();
 rr(x+w/2-92,y+12,184,40,6);g.fillStyle='#0d1a10';g.fill();g.fillStyle='#8dff9e';g.shadowColor='#5dff7e';g.shadowBlur=8;g.font=`700 28px ${FONT}`;g.textAlign='center';g.textBaseline='middle';g.direction='ltr';
 g.fillText(grams.toFixed(1)+' g'+(extra?'   '+extra:''),x+w/2,y+33);g.restore()}
function label(t,x,y,size=26,col='#f6ecdf',align='center'){g.save();g.font=`700 ${size}px ${FONT}`;g.textAlign=align;g.textBaseline='middle';g.direction='rtl';g.fillStyle='rgba(0,0,0,.55)';g.fillText(t,x+2,y+2);g.fillStyle=col;g.fillText(t,x,y);g.restore()}
function meter(x,y,h,v,zone,title,col='#ffb35c'){g.save();rr(x,y,34,h,17);g.fillStyle='rgba(10,6,4,.75)';g.fill();g.strokeStyle='#6b4426';g.lineWidth=2;g.stroke();
 if(zone){const z0=y+h-h*zone[1],z1=y+h-h*zone[0];g.fillStyle='rgba(159,211,107,.28)';g.fillRect(x+3,z0,28,z1-z0);g.fillStyle='#9fd36b';g.fillRect(x+3,z0,28,2);g.fillRect(x+3,z1-2,28,2)}
 const fh=(h-8)*clamp(v,0,1);rr(x+7,y+h-4-fh,20,fh,10);g.fillStyle=col;g.fill();g.restore();label(title,x+17,y+h+22,18,'#e8d9c2')}
function kettle(x,y,pouring,s=1){g.save();g.translate(x,y);g.scale(s,s);g.globalAlpha=.92;
 g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(40,90,70,40,0,0,7);g.fill();
 const mg=g.createLinearGradient(-30,0,110,0);mg.addColorStop(0,'#1c1c20');mg.addColorStop(.4,'#4a4a52');mg.addColorStop(1,'#141417');
 g.fillStyle=mg;g.beginPath();g.ellipse(60,-60,58,46,0,0,7);g.fill();g.fillStyle='#2a2a30';g.beginPath();g.ellipse(60,-64,30,22,0,0,7);g.fill();
 g.strokeStyle='#2c2c33';g.lineWidth=10;g.lineCap='round';g.beginPath();g.moveTo(14,-42);g.quadraticCurveTo(-14,-20,0,-4);g.stroke();
 g.strokeStyle='#55555e';g.lineWidth=3;g.beginPath();g.moveTo(14,-44);g.quadraticCurveTo(-12,-22,0,-6);g.stroke();g.restore()}

// ================= drink data =================
const DRINKS={
 espresso:{name:'إسبريسو',cup:'demi',steps:['grind','level','tamp','shot'],ticket:['١٨ جرام بن','٣٦ جرام شوت']},
 americano:{name:'أمريكانو',cup:'mug',steps:['grind','level','tamp','shot','water'],ticket:['شوت دبل','١٨٠ جرام ماي حار'],water:180},
 latte:{name:'لاتيه',cup:'latte',steps:['grind','level','tamp','shot','steam','pour'],ticket:['شوت دبل','حليب، رغوة خفيفة','رسمة'],foam:[.25,.42]},
 flat:{name:'فلات وايت',cup:'flat',steps:['grind','level','tamp','shot','steam','pour'],ticket:['شوت دبل','حليب، رغوة قليلة','رسمة صغيرة'],foam:[.12,.26]},
 cappuccino:{name:'كابتشينو',cup:'latte',steps:['grind','level','tamp','shot','steam','pour'],ticket:['شوت دبل','حليب، رغوة كثيفة','رسمة'],foam:[.5,.72]},
 v60:{name:'V60',cup:'mug',steps:['vfilter','vgrind','bloom','vpour'],ticket:['فلتر جديد','١٥ جرام بن','تزهير ٣٠–٤٥ جرام','صب على دفعات لين ٢٥٠'],vw:250},
 mlatte:{name:'ماتشا',cup:'latte',steps:['sift','mwater','whisk','steam','pour'],ticket:['٢ جرام ماتشا','شوية ماي حار للخفق','حليب مبخّر ورسمة'],mw:40,foam:[.25,.42],green:true},
 karkade:{name:'كركديه',cup:'clear',coldOnly:true,iced:true,steps:['kice','kpour','kshake','kserve'],ticket:['ثلج في الشيكر','٢٠٠ جرام كركديه من الجق','رج ١٢–٢٠ مرة','صبه في الكوب'],ice:7}};
const ESP=['grind','level','tamp','shot'];
const ICED={americano:{steps:[...ESP,'ice','cwater','addshot'],ticket:['شوت دبل','ثلج لين الخط','١٥٠ جرام ماي بارد','الشوت فوق'],ice:8,cw:150},
 latte:{steps:[...ESP,'ice','cmilk','addshot'],ticket:['شوت دبل','ثلج لين الخط','٢٠٠ جرام حليب بارد','الشوت فوق'],ice:7,cm:200},
 v60:{steps:['vice','vfilter','vgrind','bloom','vpour'],ticket:['١٥٠ جرام ثلج في السيرفر','فلتر جديد','١٥ جرام بن','صب ١٢٠ جرام بس على دفعات'],vw:120,paper:true},
 mlatte:{steps:['sift','mwater','whisk','ice','cmilk','addmatcha'],ticket:['٢ جرام ماتشا','٤٠ جرام ماي','ثلج و١٨٠ جرام حليب بارد'],mw:40,ice:7,cm:180,green:true}};
const STEPN={grind:'الطحن',level:'الموزّع',tamp:'الكبس',shot:'الاستخلاص',water:'الماي الحار',steam:'تبخير الحليب',pour:'الرسمة',vgrind:'الطحن',bloom:'التزهير',vpour:'الصب',sift:'نخل الماتشا',mwater:'الماي',whisk:'الخفق',ice:'الثلج',cmilk:'الحليب البارد',cwater:'الماي البارد',addshot:'صب الشوت',addmatcha:'صب الماتشا',addhib:'صب الكركديه',vice:'ثلج السيرفر',vfilter:'الفلتر',kice:'ثلج الشيكر',kpour:'الكركديه',kshake:'الرج',kserve:'الصب بالكوب'};
const STATION={grind:'espresso',level:'espresso',tamp:'espresso',shot:'espresso',water:'v60',steam:'milk',pour:'milk',vgrind:'v60',bloom:'v60',vpour:'v60',sift:'matcha',mwater:'matcha',whisk:'matcha',ice:'cold',cmilk:'cold',cwater:'cold',addshot:'cold',addmatcha:'cold',addhib:'cold',vice:'cold',vfilter:'v60',kice:'cold',kpour:'cold',kshake:'cold',kserve:'cold'};
const CUSTS=['عبدالله','الزبونة','أبو فهد','ريم','سلطان'];
const LINES={espresso:'إسبريسو دبل، لو سمحت.',americano:'أمريكانو، بدون سكر.',latte:'لاتيه... وإذا فيه رسمة يكون أحلى.',flat:'فلات وايت. اليوم كان طويل.',cappuccino:'كابتشينو، رغوته كثيرة لو سمحت.',v60:'V60، أي محصول عندك.',matcha:'ماتشا حار، الله يعافيك.',mlatte:'ماتشا لو سمحت.',karkade:'كركديه بارد لو سمحت... أبي شي يبرّد على القلب.'};
let WANT='mix';

// ================= game state =================
let D=null,O={},cur=null,stepI=0,fade=0,fadeTo=null;
function setSteps(){if(!D){$('steps').innerHTML='';return}$('steps').innerHTML=D.steps.map((s,i)=>`<span class="${i<stepI?'done':i===stepI&&cur!==SC.bar?'on':''}">${'١٢٣٤٥٦'[i]} ${STEPN[s]}</span>`).join('')+`<span class="${stepI>=D.steps.length?'on':''}">✓ التسليم</span>`}
function newOrder(id,opt={}){quiet();let ids=Object.keys(DRINKS);if(WANT==='cold')ids=ids.filter(k=>ICED[k]||DRINKS[k].coldOnly);if(WANT==='hot')ids=ids.filter(k=>!DRINKS[k].coldOnly);id=id||ids[Math.floor(Math.random()*ids.length)];
 const iced=!!(DRINKS[id].coldOnly||ICED[id]&&(WANT==='cold'||WANT!=='hot'&&Math.random()<.4));D=Object.assign({id,iced},DRINKS[id],iced&&ICED[id]?ICED[id]:{});
 if(iced&&!DRINKS[id].coldOnly){D.name='آيس '+D.name;D.cup=D.paper?'paper':'clear'}else if(!iced)D.cup=D.cup;
 O={id,cust:opt.cust||CUSTS[Math.floor(Math.random()*CUSTS.length)],line0:opt.line,res:[],ready:false,served:false,no:(O.no||0)+1,dose:0,yield:0,foam:0,green:!!D.green,art:null,glass:{cubes:[],layers:[]},iced:D.iced};
 stepI=0;go(SC.bar)}
const SNAP=document.createElement('canvas');SNAP.width=W;SNAP.height=H;const snapX=SNAP.getContext('2d');let xf=0;
function go(sc){if(fadeTo)return;fadeTo=sc}
function enter(sc){cur=sc;TK.big=false;$('next').hidden=true;$('alt').hidden=true;$('hwrap').hidden=true;note('');quiet();sc.enter&&sc.enter();setSteps()}
function nextBtn(t,fn){const b=$('next');b.hidden=false;b.textContent=t;b.onclick=()=>{ac();b.hidden=true;fn()}}
function altBtn(t,fn){const b=$('alt');b.hidden=false;b.textContent=t;b.onclick=()=>{ac();fn()}}
function done(score,txt){if(fadeTo)return;O.res.push({step:D.steps[stepI],score:clamp(score,0,1),txt});stepI++;
 if(stepI>=D.steps.length){O.ready=true;go(SC.present);return}
 const st=STATION[D.steps[stepI]];if(st!==STATION[D.steps[stepI-1]])go(SC.bar);else go(SC[D.steps[stepI]])}

// ================= TICKET =================
const TK={big:false};
function ticketRect(){return cur===SC.bar?{x:858,y:44,w:150,h:84}:{x:24,y:20,w:150,h:84}}
function drawTicket(){if(!D||!cur||O.served)return;const r=ticketRect(),T=performance.now()/1000;
 g.save();g.translate(r.x+r.w/2,r.y);g.rotate(Math.sin(T*1.3)*.03);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(-r.w/2+5,6,r.w,r.h);g.fillStyle='#fbf5e8';g.fillRect(-r.w/2,0,r.w,r.h);g.fillStyle='#d9b77a';g.fillRect(-10,-10,20,18);
 label('طلب '+O.no,0,22,14,'#8a6a4a');label(D.name,0,52,24,'#2a1606');label(O.ready?'✓ جاهز':'اضغط للتفاصيل',0,74,12,O.ready?'#2e7d32':'#9a7a5a');g.restore();
 if(TK.big){g.save();g.fillStyle='rgba(8,5,3,.62)';g.fillRect(0,0,W,H);const w=480,h=170+D.ticket.length*42,y=H/2-h/2;g.translate(W/2,y);g.rotate(-.012);
  g.fillStyle='rgba(0,0,0,.4)';g.fillRect(-w/2+12,14,w,h);g.fillStyle='#fbf5e8';g.fillRect(-w/2,0,w,h);g.fillStyle='#d9b77a';g.fillRect(-18,-16,36,28);
  label('طلب رقم '+O.no+'  ·  '+O.cust,0,40,20,'#8a6a4a');label(D.name,0,92,42,'#2a1606');g.fillStyle='#e6d6bd';g.fillRect(-w/2+40,122,w-80,2);
  D.ticket.forEach((t,i)=>label(t,0,156+i*42,26,'#4a2a16'));label('اضغط أي مكان عشان تسكّرها',0,h-22,15,'#a08060');g.restore()}}
// ================= BAR =================
const BAR=new Image();BAR.src='bar2.jpg';const BS=W/1179,BY=-4;
const HOT={cold:[712,496,150,104],espresso:[85,165,355,290],milk:[450,340,145,110],matcha:[628,325,235,125],v60:[872,245,258,195],serve:[928,462,220,82]};
const hot=k=>{const[a,b,c,d]=HOT[k];return[a*BS,b*BS+BY,c*BS,d*BS]};
const inHot=(k,x,y)=>{const[a,b,c,d]=hot(k);return x>=a&&x<=a+c&&y>=b&&y<=b+d};
const SC={};
SC.bar={enter(){this.t=0;if(O.ready&&!O.served){say('المشروب جاهز. اضغط عليه عشان تسلّمه للزبون.');note('التسليم')}
  else if(O.served){}else{const st=STATION[D.steps[stepI]];say(stepI===0?`${O.cust}: ${D.iced&&!D.coldOnly?D.name+' لو سمحت.':(O.line0||LINES[D.id])}`:'كمّل من المحطة اللي تنور.');note(stepI===0?'وصل طلب. اضغط المحطة اللي تنور.':'')}},
 update(dt){this.t+=dt},
 down(){if(O.served)return;if(O.ready){if(inHot('serve',P.x,P.y))serve();return}
  const st=STATION[D.steps[stepI]];if(inHot(st,P.x,P.y)){tone(330,.12,.04,'triangle');go(SC[D.steps[stepI]])}
  else{for(const k of ['espresso','milk','matcha','v60','cold'])if(inHot(k,P.x,P.y)){say('هذي المحطة مو لهالخطوة. شوف المحطة اللي تنور.');return}}},
 draw(){g.drawImage(BAR,0,BY,W,671*BS);const T=this.t;
  if(!O.ready){const[a,b,c,d]=hot(STATION[D.steps[stepI]]);const al=.5+.4*Math.sin(T*4);g.save();g.strokeStyle=`rgba(255,179,92,${al})`;g.lineWidth=4;g.shadowColor='#ffb35c';g.shadowBlur=18;rr(a,b,c,d,14);g.stroke();g.restore();
   const ax=a+c/2,ay=b-18+Math.sin(T*5)*6;g.fillStyle='#ffb35c';g.beginPath();g.moveTo(ax-14,ay-18);g.lineTo(ax+14,ay-18);g.lineTo(ax,ay);g.fill()}
  else if(!O.served){const[a,b,c,d]=hot('serve');const cx=a+c/2,cy=b+d/2;circ(cx,cy,70,radial(cx,cy,0,70,[[0,`rgba(255,210,140,${.35+.15*Math.sin(T*4)})`],[1,'rgba(255,210,140,0)']]));drawCupMini(cx,cy-6)}
  else if(O.served)drawResult()}};
function drawCupMini(x,y){const c=D.cup;if(c==='clear'||c==='paper'&&D.iced){shadow(x,y,44,.4);const col=glassMix();
 if(c==='clear'){circ(x,y,46,'rgba(225,238,248,.55)');circ(x,y,40,`rgb(${col.join(',')})`)}else{circ(x,y,48,'#f4f1ea');circ(x,y,40,'#3a2012')}
 for(let k=0;k<5;k++){const a=k*1.3,r=k?20:0;g.fillStyle='rgba(240,248,255,.75)';g.save();g.translate(x+Math.cos(a)*r,y+Math.sin(a)*r);g.rotate(a);g.fillRect(-9,-9,18,18);g.restore()}
 g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=3;g.beginPath();g.arc(x,y,44,Math.PI*1.1,Math.PI*1.6);g.stroke();return}
 shadow(x,y,c==='demi'?26:40,.4);
 if(c==='bowl'){circ(x,y,46,'#e9dccb');circ(x,y,38,'#8fb35a');circ(x,y,38,radial(x-8,y-8,2,40,[[0,'rgba(220,240,180,.5)'],[1,'rgba(0,0,0,0)']]))}
 else{const r=c==='demi'?24:c==='flat'?34:40;circ(x,y,r+8,'#f6f3ec');g.strokeStyle='#d8d2c6';g.lineWidth=3;g.beginPath();g.arc(x,y,r+4,0,7);g.stroke();
  if(O.artImg){g.save();g.beginPath();g.arc(x,y,r,0,7);g.clip();g.drawImage(O.artImg,x-r,y-r,r*2,r*2);g.restore()}else circ(x,y,r,c==='mug'?'#3a2012':'#7a4422')}}
function serve(){O.served=true;tone(880,.15,.05);setTimeout(()=>tone(1175,.2,.04),120);const avg=O.res.reduce((a,r)=>a+r.score,0)/O.res.length;O.avg=avg;
 O.line=avg>.82?'(يبتسم) يا سلام... من زمان ما شربت شي بهالطعم.':avg>.6?'حلو، تسلم يدك.':avg>.4?'مممم... مشكور.':'(يحط الكوب على جنب) ...';
 say('');note('');setSteps();setTimeout(finish,900)}
function drawResult(){g.save();g.fillStyle='rgba(8,5,3,.72)';g.fillRect(0,0,W,H);const w=560,h=120+O.res.length*46,x=W/2-w/2,y=H/2-h/2;
 rr(x,y,w,h,18);g.fillStyle='#1d120b';g.fill();g.strokeStyle='#7a4a2a';g.lineWidth=2;g.stroke();
 label(D.name+' — '+'★'.repeat(Math.round(O.avg*5))+'☆'.repeat(5-Math.round(O.avg*5)),W/2,y+48,30,'#ffb35c');
 O.res.forEach((r,i)=>{const yy=y+100+i*46;label(STEPN[r.step],x+w-30,yy,20,'#e8d9c2','right');label(r.txt,x+w/2,yy,18,'#b9a48d');label('★'.repeat(Math.round(r.score*3))+'☆'.repeat(3-Math.round(r.score*3)),x+60,yy,20,'#ffb35c')});g.restore()}

// ================= ESPRESSO: grind / level / tamp =================
const BN=64,BR=84,BCX=640,BCY=232;let HM=new Float32Array(BN*BN);const hmC=document.createElement('canvas');hmC.width=BN;hmC.height=BN;const hmX=hmC.getContext('2d');
const inB=(i,j)=>Math.hypot(i-BN/2+.5,j-BN/2+.5)<BN/2-.5;
function fillEven(amt){const ox=rnd(-1.5,1.5),oy=rnd(-1.5,1.5),sg=BN*.3;for(let j=0;j<BN;j++)for(let i=0;i<BN;i++){if(!inB(i,j))continue;const d2=(i-BN/2-ox)**2+(j-BN/2-oy)**2;HM[j*BN+i]+=amt*.0105*(.62+.38*Math.exp(-d2/(2*sg*sg)))*(0.75+Math.random()*.5)}}
function addPile(cx,cy,amt){for(let j=0;j<BN;j++)for(let i=0;i<BN;i++){if(!inB(i,j))continue;HM[j*BN+i]+=amt*Math.exp(-((i-cx)**2+(j-cy)**2)/(2*9*9))}}
function hmMean(){let n=0,s=0;for(let j=0;j<BN;j++)for(let i=0;i<BN;i++)if(inB(i,j)){n++;s+=HM[j*BN+i]}return s/n}
function evenness(){let n=0,s=0,s2=0;for(let j=0;j<BN;j++)for(let i=0;i<BN;i++)if(inB(i,j)){const h=HM[j*BN+i];n++;s+=h;s2+=h*h}const m=s/n;if(m<.01)return 0;return clamp(1-Math.sqrt(Math.max(0,s2/n-m*m))/m*.9,0,1)}
const MESH=document.createElement('canvas');MESH.width=MESH.height=200;{const m=MESH.getContext('2d');m.fillStyle='#cdd2d8';m.fillRect(0,0,200,200);for(let y=3;y<200;y+=5.2)for(let x=3+((Math.round(y/5.2))%2)*2.6;x<200;x+=5.2){m.fillStyle='#7d838c';m.beginPath();m.arc(x,y,1.25,0,7);m.fill()}
 const gr=m.createRadialGradient(70,60,10,100,100,110);gr.addColorStop(0,'rgba(255,255,255,.4)');gr.addColorStop(1,'rgba(0,0,0,.3)');m.fillStyle=gr;m.fillRect(0,0,200,200)}
const CF=document.createElement('canvas');CF.width=CF.height=128;const cfX=CF.getContext('2d');
function hmAt(x,y){x=clamp(x,0,BN-1.001);y=clamp(y,0,BN-1.001);const i=x|0,j=y|0,fx=x-i,fy=y-j,k=j*BN+i;return(HM[k]*(1-fx)+HM[k+1]*fx)*(1-fy)+(HM[k+BN]*(1-fx)+HM[k+BN+1]*fx)*fy}
function hash(i,j){const s=Math.sin(i*127.1+j*311.7)*43758.5453;return s-Math.floor(s)}
function drawBasket(mode){drawPF(BCX,BCY,mode.hang??Math.PI/2,mode)}
function drawPF(cx,cy,ang,mode){const Rb=BR+20;
 g.save();g.translate(cx,cy);g.rotate(ang-Math.PI/2);
 g.save();g.translate(16,22);g.fillStyle='rgba(0,0,0,.33)';g.beginPath();g.arc(0,0,Rb+4,0,7);g.fill();rr(-30,Rb,60,480,30);g.fill();g.restore();
 const ng=g.createLinearGradient(-18,0,18,0);ng.addColorStop(0,'#5a5f66');ng.addColorStop(.3,'#f6f8fa');ng.addColorStop(.55,'#a6acb4');ng.addColorStop(1,'#43474e');
 g.fillStyle=ng;g.fillRect(-16,Rb-12,32,124);g.fillStyle='rgba(20,22,26,.55)';g.fillRect(-4,Rb+6,8,100);
 const y0=Rb+108,hg=g.createLinearGradient(-32,0,32,0);hg.addColorStop(0,'#030304');hg.addColorStop(.28,'#2c2c32');hg.addColorStop(.42,'#5a5a63');hg.addColorStop(.58,'#17171b');hg.addColorStop(1,'#030304');
 g.fillStyle=hg;g.beginPath();g.moveTo(-25,y0);g.lineTo(25,y0);g.lineTo(29,y0+262);g.quadraticCurveTo(25,y0+274,27,y0+288);g.lineTo(32,y0+340);g.quadraticCurveTo(32,y0+386,0,y0+388);g.quadraticCurveTo(-32,y0+386,-32,y0+340);g.lineTo(-27,y0+288);g.quadraticCurveTo(-25,y0+274,-29,y0+262);g.closePath();g.fill();
 g.fillStyle='rgba(0,0,0,.6)';g.fillRect(-28,y0+268,56,7);g.fillStyle='rgba(255,255,255,.10)';rr(-11,y0+16,6,240,3);g.fill();rr(-12,y0+294,6,70,3);g.fill();
 g.fillStyle=ng;rr(-23,y0-8,46,14,5);g.fill();
 for(const sx of[-1,1]){const eg=g.createLinearGradient(0,-28,0,28);eg.addColorStop(0,'#eef0f3');eg.addColorStop(1,'#8d939c');g.fillStyle=eg;g.beginPath();g.moveTo(sx*(Rb-4),-28);g.lineTo(sx*(Rb+16),-22);g.lineTo(sx*(Rb+16),22);g.lineTo(sx*(Rb-4),28);g.closePath();g.fill()}
 g.restore();
 circ(cx,cy,Rb,radial(cx-Rb*.45,cy-Rb*.5,4,Rb,[[0,'#ffffff'],[.5,'#c3c8cf'],[1,'#6b717a']]));
 circ(cx,cy,Rb-7,'#80868f');circ(cx,cy,Rb-10,radial(cx+Rb*.25,cy+Rb*.3,4,Rb,[[0,'#eef0f3'],[1,'#8d939c']]));
 circ(cx,cy,BR+4,'#4f545b');const wg=g.createLinearGradient(0,cy-BR,0,cy+BR);wg.addColorStop(0,'#3a3e44');wg.addColorStop(.55,'#a6acb4');wg.addColorStop(1,'#dfe3e7');circ(cx,cy,BR+1,wg);
 g.save();g.beginPath();g.arc(cx,cy+3,BR*.84,0,7);g.clip();g.drawImage(MESH,cx-BR*.84,cy-BR*.84+3,BR*1.68,BR*1.68);g.restore();
 // coffee
 const N=128,img=cfX.createImageData(N,N),d=img.data,lp=mode.levelP||0,tamped=mode.tamped,sc=BN/N;
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const q=(y*N+x)*4,dx=x-N/2+.5,dy=y-N/2+.5,r=Math.hypot(dx,dy)/(N/2);if(r>=1){d[q+3]=0;continue}
  const u=x*sc,v=y*sc,h=hmAt(u,v);if(h<.015){d[q+3]=0;continue}const gx=hmAt(u+1,v)-hmAt(u-1,v),gy=hmAt(u,v+1)-hmAt(u,v-1),n=hash(x,y);
  const gr=hash(x>>1,y>>1),gr2=hash(x+57,y+13);let l=clamp(.55+(-gx-gy)*1.9+h*.04,.18,1)+(gr-.5)*.34+(gr2>.93?-.25:gr2<.06?.18:0);
  if(lp>0&&!tamped){const th=Math.atan2(dy,dx),rr2=r*BN/2;l=lerp(l,.56+.06*Math.sin(th*3+rr2*.42+(mode.ang||0))+.025*Math.sin(th*28)+(n-.5)*.06,lp)}
  if(tamped){const sw=((mode.tt||0)-.3)*220-60,band=Math.exp(-(((x+y*.5)-sw)**2)/120)*clamp(1-((mode.tt||0)-.3)*.8,0,1);l=.5+band*.42+(r>.96?-.22:0)+(n-.5)*.035}
  const cov=tamped||lp>.5?clamp(h*6,0,1):(hash(x*3+1,y*7+2)<h*7?1:clamp(h*3-.1,0,1));d[q]=48+l*96;d[q+1]=27+l*58;d[q+2]=14+l*32;d[q+3]=255*cov*(r>.985?(1-r)/.015:1)}
 cfX.putImageData(img,0,0);g.save();g.beginPath();g.arc(cx,cy,BR+1,0,7);g.clip();g.imageSmoothingEnabled=true;g.drawImage(CF,cx-BR,cy-BR,BR*2,BR*2);
 g.fillStyle=radial(cx,cy,BR*.75,BR+1,[[0,'rgba(0,0,0,0)'],[1,'rgba(0,0,0,.28)']]);g.fillRect(cx-BR,cy-BR,BR*2,BR*2);g.restore()}
const PF0={x:1080,y:200};
const PSC=document.createElement('canvas');PSC.width=124;PSC.height=140;const psX=PSC.getContext('2d');
const SCALE_O={x:BCX-62*3,y:BCY-52*3};
function pxText(c,t,x,y,col,size=9,align='center'){const T=document.createElement('canvas');T.width=80;T.height=16;const tx=T.getContext('2d');tx.font=`700 ${size}px monospace`;tx.textAlign=align==='right'?'right':'center';tx.textBaseline='middle';tx.fillStyle='#fff';tx.fillText(t,align==='right'?78:40,8);
 const im=tx.getImageData(0,0,80,16),d=im.data;const [r,g2,b]=col;for(let k=0;k<d.length;k+=4){const on=d[k+3]>110;d[k]=r;d[k+1]=g2;d[k+2]=b;d[k+3]=on?255:0}tx.putImageData(im,0,0);c.drawImage(T,align==='right'?x-78:x-40,y-8)}
function drawGrindScale(reading,tared,on,o=SCALE_O){const c=psX,w=124,h=140;c.clearRect(0,0,w,h);c.imageSmoothingEnabled=false;
 c.fillStyle='rgba(0,0,0,.45)';c.fillRect(5,6,w-5,h-6);
 c.fillStyle='#1b1b20';c.fillRect(0,0,w-4,h-6);c.fillStyle='#26262c';c.fillRect(1,1,w-6,h-8);c.fillStyle='#303037';c.fillRect(1,1,w-6,1);
 c.fillStyle='#202026';c.fillRect(8,8,w-20,92);c.fillStyle='#2b2b32';c.fillRect(9,9,w-22,1);c.fillRect(9,9,1,90);c.fillStyle='#17171b';c.fillRect(9,99,w-22,1);c.fillRect(w-13,9,1,91);
 for(let yy=14;yy<96;yy+=6)for(let xx=14;xx<w-16;xx+=6){c.fillStyle='#24242a';c.fillRect(xx,yy,1,1)}
 c.fillStyle='#141418';c.fillRect(6,106,w-16,26);c.fillStyle='#1d1d22';c.fillRect(6,106,w-16,1);
 c.fillStyle=on?'#5a8a4a':'#3a3a40';c.fillRect(6,112,9,9);c.fillStyle=on?'#7fbf63':'#4a4a52';c.fillRect(7,113,7,1);pxText(c,on?'ON':'OFF',10.5,127,on?[150,200,130]:[120,120,128],7);
 c.fillStyle=on&&!tared?'#a8662c':'#3a3a42';c.fillRect(18,111,22,12);c.fillStyle=on&&!tared?'#c98040':'#4a4a52';c.fillRect(19,112,20,1);pxText(c,'TARE',29,117,on&&!tared?[40,20,8]:[140,140,150],7);
 c.fillStyle='#0b140d';c.fillRect(66,110,44,16);c.fillStyle='#0f1c12';c.fillRect(67,111,42,1);
 if(on){pxText(c,reading.toFixed(1),100,118,[110,200,125],10,'right');pxText(c,'g',105,119,[90,160,100],7)}
 g.save();g.imageSmoothingEnabled=false;g.drawImage(PSC,o.x,o.y,w*3,h*3);g.restore();
 return{tb:{x:o.x+18*3,y:o.y+111*3,w:22*3,h:12*3},pb:{x:o.x+6*3,y:o.y+112*3,w:9*3,h:9*3}}}
SC.grind={enter(){HM=new Float32Array(BN*BN);this.g=0;this.on=false;this.gx=BN/2;this.gy=BN/2;this.parts=[];O.dose=0;this.pf={x:PF0.x,y:PF0.y,held:false,placed:false};this.tare=0;this.tared=false;this.t=0;this.pw=true;this.tb={x:0,y:0,w:0,h:0};this.pb={x:0,y:0,w:0,h:0};
  say('اسحب البورتافلتر وحطه على الميزان.');note('الطحن')},
 raw(){return this.pf.placed?486.2+this.g:0},reading(){return this.pf.placed?this.raw()-this.tare:0},
 down(){const pf=this.pf,tb=this.tb,pb=this.pb;if(P.x>pb.x-6&&P.x<pb.x+pb.w+6&&P.y>pb.y-6&&P.y<pb.y+pb.h+6){this.pw=!this.pw;this.tared=false;this.tare=0;tick(.04);if(!this.pw)say('الميزان طافي. شغّله من زر ON.');return}
  if(!this.pw&&P.x>tb.x&&P.x<tb.x+tb.w&&P.y>tb.y&&P.y<tb.y+tb.h){say('الميزان طافي. شغّله من زر ON.');return}
  if(P.x>tb.x&&P.x<tb.x+tb.w&&P.y>tb.y&&P.y<tb.y+tb.h){if(pf.placed){this.tare=this.raw();this.tared=true;tone(1800,.06,.035);setTimeout(()=>tone(1800,.06,.035),90);say('الميزان صار صفر. الحين اضغط وثبّت عشان تطحن، ووقّف عند ١٨ جرام.')}else say('حط البورتافلتر على الميزان أول.');return}
  if(!pf.placed&&(Math.hypot(P.x-pf.x,P.y-pf.y)<BR+40||(Math.abs(P.x-pf.x)<40&&P.y>pf.y&&P.y<pf.y+520))){pf.held=true;pf.dx=pf.x-P.x;pf.dy=pf.y-P.y;return}
  if(pf.placed){if(!this.pw){say('الميزان طافي. شغّله أول.');return}if(!this.tared){say('صفّر الميزان أول من زر TARE، عشان يحسب البن بس.');tone(200,.15,.04,'square');return}this.on=true}},
 move(){const pf=this.pf;if(pf.held){pf.x=P.x+pf.dx;pf.y=P.y+pf.dy}},
 up(){const pf=this.pf;if(pf.held){pf.held=false;if(Math.hypot(pf.x-BCX,pf.y-BCY)<130){pf.placed=true;pf.x=BCX;pf.y=BCY;tone(150,.14,.1,'triangle');tick(.03);say('الميزان يقرأ وزن البورتافلتر نفسه. اضغط TARE عشان تصفّره.')}else{pf.x=PF0.x;pf.y=PF0.y}return}
  if(this.on){this.on=false;grinderSet(false);if(this.g>2)nextBtn('خلاص',()=>{O.dose=this.g;done(clamp(1-Math.abs(this.g-18)/3,0,1),this.g.toFixed(1)+' جرام')})}},
 update(dt){this.t+=dt;if(this.on){const rate=this.g<15?4.2:2.2;this.g+=rate*dt;this.gx=clamp(this.gx+rnd(-.5,.5),BN/2-8,BN/2+8);this.gy=clamp(this.gy+rnd(-.5,.5),BN/2-8,BN/2+8);fillEven(rate*dt);
  for(let k=0;k<8;k++)this.parts.push({x:BCX+rnd(-9,9),y:96,v:rnd(450,750),s:rnd(2,4),tx:rnd(-.5,.5)});grinderSet(true)}
  this.parts=this.parts.filter(p=>{p.y+=p.v*dt;p.x+=p.tx*p.v*dt*.18;return p.y<BCY+rnd(-50,40)})},
 draw(){bg();const sb=drawGrindScale(this.reading(),this.tared,this.pw);this.tb=sb.tb;this.pb=sb.pb;const pf=this.pf;
  g.save();g.translate(pf.x-BCX,pf.y-BCY);if(pf.held){g.translate(-6,-10)}drawBasket({hang:Math.PI/2});g.restore();
  for(const p of this.parts){g.fillStyle=p.s>3?'#4a2c18':'#2e1a0e';g.fillRect(p.x,p.y,p.s,p.s*1.8)}
  g.save();g.translate(0,-24);g.fillStyle='rgba(0,0,0,.35)';rr(BCX-80+10,-30+12,160,150,24);g.fill();const gg2=g.createLinearGradient(BCX-80,0,BCX+80,0);gg2.addColorStop(0,'#1b1b1f');gg2.addColorStop(.5,'#4a4a52');gg2.addColorStop(1,'#1b1b1f');g.fillStyle=gg2;rr(BCX-80,-30,160,150,24);g.fill();g.fillStyle='#101013';rr(BCX-24,104,48,22,8);g.fill();
  if(this.on){g.fillStyle='rgba(255,179,92,.9)';circ(BCX+56,20,7,'#ffb35c')}g.restore();
  if(this.tared&&this.reading()>18.6)label('زيادة!',BCX+290,BCY+180,24,'#ff8a6a')}};
SC.level={enter(){this.L={x:1080,y:BCY,held:false,placed:false,rot:0,ang:0,last:null,rotating:false,lift:-1};say('اسحب الموزّع وحطه على البورتافلتر.');note('التوزيع')},
 prog(){return clamp(this.L.rot/(Math.PI*2*1.15),0,1)},
 down(){const L=this.L;if(!L.placed&&Math.hypot(P.x-L.x,P.y-L.y)<BR+30){L.held=true;L.dx=L.x-P.x;L.dy=L.y-P.y}else if(L.placed&&L.lift<0){L.rotating=true;L.last=Math.atan2(P.y-BCY,P.x-BCX)}},
 move(){const L=this.L;if(L.held){L.x=P.x+L.dx;L.y=P.y+L.dy}else if(L.rotating&&Math.hypot(P.x-BCX,P.y-BCY)>20){const a=Math.atan2(P.y-BCY,P.x-BCX);let d=a-L.last;if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;L.last=a;L.ang+=d;L.rot+=Math.abs(d);L.tk=(L.tk||0)+Math.abs(d);if(L.tk>Math.PI/24){L.tk=0;tick(.012+Math.min(.02,Math.abs(d)*.2))}
  const m=hmMean(),k=clamp(Math.abs(d)*.5,0,1);for(let q=0;q<HM.length;q++)HM[q]+=(m-HM[q])*k;scrapeSet(Math.min(.14,Math.abs(d)*1.6));if(this.prog()>.3&&$('next').hidden)nextBtn('ارفع الموزّع',()=>this.lift());if(this.prog()>=1)this.lift()}},
 up(){const L=this.L;if(L.held){L.held=false;if(Math.hypot(L.x-BCX,L.y-BCY)<80){L.placed=true;L.x=BCX;L.y=BCY;tone(260,.12,.07,'triangle');tick(.04);say('الحين لفّه: اضغط وحرّك حوالين البورتافلتر.')}else{L.x=1080;L.y=BCY}}L.rotating=false;scrapeSet(0)},
 lift(){if(this.L.lift>=0)return;$('next').hidden=true;this.L.lift=0;scrapeSet(0);tone(660,.12,.04);this.ev=evenness();say(this.prog()>.95?'شوف كيف صار مستوي!':'رفعته بدري، فيه أماكن مو مستوية.')},
 update(dt){if(this.L.lift>=0){this.L.lift+=dt;if(this.L.lift>1.3)done(clamp((this.ev-.55)/.4,0,1),'مستوي '+Math.round(this.ev*100)+'٪')}},
 draw(){bg();const L=this.L;drawBasket({levelP:L.placed?this.prog():0,ang:L.ang});
  const lk=L.lift>=0?clamp(L.lift/.85,0,1):0;if(lk>=1)return;const e=lk*lk*(3-2*lk),x=L.x+e*560,y=L.y-e*420,r=(BR+24)*(1+e*.35);g.save();
  circ(x+12+e*70,y+18+e*90,r,`rgba(0,0,0,${.42*(1-e*.6)})`);circ(x,y,r,radial(x-r*.35,y-r*.35,6,r,[[0,'#62626c'],[1,'#22222a']]));
  for(let k=0;k<44;k++){const a=L.ang+k*Math.PI/22;g.fillStyle=k%2?'#777784':'#18181e';g.beginPath();g.arc(x+Math.cos(a)*(r-6),y+Math.sin(a)*(r-6),3.4*(r/(BR+24)),0,7);g.fill()}
  circ(x,y,r-15,'#34343c');for(let k=0;k<3;k++){const a=L.ang+k*Math.PI*2/3;g.strokeStyle='#58586a';g.lineWidth=6;g.lineCap='round';g.beginPath();g.arc(x,y,r*.6,a,a+.8);g.stroke()}
  circ(x,y,r*.26,'#17171b');circ(x,y,r*.2,radial(x-6,y-6,2,r*.2,[[0,'#f3ddb0'],[1,'#9c7440']]));circ(x+Math.cos(L.ang)*(r-20),y+Math.sin(L.ang)*(r-20),6,'#ffb35c');g.restore()}};
SC.tamp={enter(){this.T={x:1080,y:BCY,held:false,placed:false,off:0};this.p=0;this.pressing=false;this.q=null;this.tt=-1;this.shake=0;this.puffs=[];say('اسحب الكبّاس وحطه في نص البورتافلتر.');note('الكبس')},
 down(){const t=this.T;if(!t.placed&&Math.hypot(P.x-t.x,P.y-t.y)<BR+30){t.held=true;t.dx=t.x-P.x;t.dy=t.y-P.y}else if(t.placed&&this.q===null)this.pressing=true},
 move(){const t=this.T;if(t.held){t.x=P.x+t.dx;t.y=P.y+t.dy}},
 up(){const t=this.T;if(t.held){t.held=false;const off=Math.hypot(t.x-BCX,t.y-BCY);if(off<50){t.placed=true;t.off=off;t.x=lerp(t.x,BCX,.6);t.y=lerp(t.y,BCY,.6);tone(220,.08,.05,'triangle');say('اضغط وثبّت عشان تكبس، وفكّ لما المؤشر يكون في المنطقة الخضرا.')}else{t.x=1080;t.y=BCY}}else if(this.pressing){this.pressing=false;this.release()}},
 release(){const p=this.p,inZ=p>=55&&p<=75,pq=inZ?1:clamp(1-Math.min(Math.abs(p-55),Math.abs(p-75))/30,0,1),lv=clamp(1-this.T.off/50,0,1);this.q=pq*.7+lv*.3;
  this.txt=inZ?(lv>.6?'مضبوط ومستوي':'القوة صح بس مايل'):p<55?'خفيف':'قوي زيادة';tone(110,.3,.14,'triangle');this.tt=0;this.shake=1;
  for(let k=0;k<40;k++){const a=rnd(0,Math.PI*2);this.puffs.push({x:BCX+Math.cos(a)*(BR+4),y:BCY+Math.sin(a)*(BR+4),vx:Math.cos(a)*rnd(40,120),vy:Math.sin(a)*rnd(40,120),a:0})}
  say(inZ?'كبسة حلوة!':p<55?'الكبسة خفيفة.':'كبست زيادة.');setTimeout(()=>tone(180,.4,.03),350)},
 update(dt){if(this.pressing){this.p=Math.min(100,this.p+dt*(32+this.p*.9));if(this.p>=100){this.pressing=false;this.release()}}if(this.tt>=0){this.tt+=dt;if(this.tt>1.9){this.tt=-9;O.tamp=this.q;done(this.q,this.txt)}}
  this.shake=Math.max(0,this.shake-dt*5);for(const p of this.puffs){p.a+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.92;p.vy*=.92}this.puffs=this.puffs.filter(p=>p.a<.9)},
 draw(){g.save();if(this.shake>0)g.translate(rnd(-6,6)*this.shake,rnd(-6,6)*this.shake);bg();drawBasket({tamped:this.q!==null,tt:this.tt});
  for(const p of this.puffs){g.fillStyle=`rgba(110,70,40,${.6*(1-p.a/.9)})`;g.fillRect(p.x,p.y,5,5)}
  const t=this.T,k=this.tt>=0?clamp((this.tt-.15)/.8,0,1):0;if(k<1){const e=k*k*(3-2*k),pr=this.q!==null?1:this.p/100,x=t.x+e*560,y=t.y-e*430-(this.q!==null&&this.tt<.15?0:0),sc=(1+e*.38)*(1-pr*.03),r=BR*sc;
   circ(x+12+e*80,y+18+e*100,r,`rgba(0,0,0,${.45*(1-e*.6)})`);circ(x,y,r,radial(x-r*.4,y-r*.4,6,r,[[0,'#f2f4f7'],[.65,'#a9afb8'],[1,'#757b84']]));
   g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=2;g.beginPath();g.arc(x,y,r-6,Math.PI*1.1,Math.PI*1.7);g.stroke();
   circ(x,y,r*.46,'#2a170c');circ(x,y,r*.4,radial(x-r*.12,y-r*.12,2,r*.4,[[0,'#c08a58'],[1,'#5a3420']]));g.strokeStyle='rgba(255,220,180,.25)';g.lineWidth=2;g.beginPath();g.arc(x,y,r*.3,Math.PI*1.1,Math.PI*1.6);g.stroke()}
  g.restore();if(this.T.placed&&this.q===null)meter(1120,180,360,this.p/100,[.55,.75],'القوة')}};
// ================= ESPRESSO STATION (grind + level + tamp together) =================
const SP={scale:{x:262,y:330},seat:{x:690,y:300},lev:{x:1030,y:236},tmp:{x:1030,y:500}};
const SCO={x:SP.scale.x-54*3,y:SP.scale.y-49*3};
function drawMat(){const x=540,y=104,w=650,h=560;g.save();
 g.fillStyle='rgba(0,0,0,.4)';rr(x+12,y+16,w,h,46);g.fill();
 g.fillStyle='#232833';rr(x,y,w,h,46);g.fill();g.fillStyle='#2c3240';rr(x+6,y+6,w-12,h-12,40);g.fill();
 g.strokeStyle='#394052';g.lineWidth=6;g.beginPath();g.moveTo(x+40,y+10);g.lineTo(x+w-40,y+10);g.stroke();
 // step / notch for the portafilter handle
 g.fillStyle='#1c2029';rr(SP.seat.x-46,y+h-80,92,90,18);g.fill();
 // portafilter seat ring
 circ(SP.seat.x,SP.seat.y,BR+34,'#20242e');circ(SP.seat.x,SP.seat.y,BR+26,'#2a303d');
 // leveler slot
 circ(SP.lev.x,SP.lev.y,BR+40,'#1d212a');circ(SP.lev.x,SP.lev.y,BR+32,'#252a35');g.strokeStyle='#353c4b';g.lineWidth=4;g.beginPath();g.arc(SP.lev.x,SP.lev.y,BR+38,Math.PI*1.1,Math.PI*1.9);g.stroke();
 // tamper slot with dimples
 circ(SP.tmp.x,SP.tmp.y,BR+18,'#1d212a');circ(SP.tmp.x,SP.tmp.y,BR+10,'#252a35');for(let k=0;k<18;k++){const a=k*Math.PI*2/18,r=(k%2?.45:.7)*BR;circ(SP.tmp.x+Math.cos(a)*r,SP.tmp.y+Math.sin(a)*r,5,'#1b1f27')}
 g.strokeStyle='#353c4b';g.lineWidth=4;g.beginPath();g.arc(SP.tmp.x,SP.tmp.y,BR+16,Math.PI*1.1,Math.PI*1.9);g.stroke();g.restore()}
function drawGrinder(on){g.save();g.fillStyle='rgba(0,0,0,.35)';rr(SP.scale.x-80+12,-40+14,160,150,24);g.fill();const gg2=g.createLinearGradient(SP.scale.x-80,0,SP.scale.x+80,0);gg2.addColorStop(0,'#1b1b1f');gg2.addColorStop(.5,'#4a4a52');gg2.addColorStop(1,'#1b1b1f');g.fillStyle=gg2;rr(SP.scale.x-80,-40,160,150,24);g.fill();g.fillStyle='#101013';rr(SP.scale.x-24,94,48,22,8);g.fill();
 circ(SP.scale.x+52,20,9,on?'#ffb35c':'#3a3a40');g.restore()}
function drawLevelerAt(x,y,ang,lift=0){const r=(BR+24)*(1+lift*.3);g.save();circ(x+12+lift*60,y+18+lift*70,r,`rgba(0,0,0,${.42*(1-lift*.5)})`);circ(x,y,r,radial(x-r*.35,y-r*.35,6,r,[[0,'#62626c'],[1,'#22222a']]));
 for(let k=0;k<44;k++){const a=ang+k*Math.PI/22;g.fillStyle=k%2?'#777784':'#18181e';g.beginPath();g.arc(x+Math.cos(a)*(r-6),y+Math.sin(a)*(r-6),3.6,0,7);g.fill()}
 circ(x,y,r-15,'#34343c');for(let k=0;k<3;k++){const a=ang+k*Math.PI*2/3;g.strokeStyle='#58586a';g.lineWidth=7;g.lineCap='round';g.beginPath();g.arc(x,y,r*.6,a,a+.8);g.stroke()}
 circ(x,y,r*.26,'#17171b');circ(x,y,r*.2,radial(x-6,y-6,2,r*.2,[[0,'#f3ddb0'],[1,'#9c7440']]));circ(x+Math.cos(ang)*(r-20),y+Math.sin(ang)*(r-20),7,'#ffb35c');g.restore()}
function drawTamperAt(x,y,pr=0,lift=0){const r=BR*(1+lift*.32)*(1-pr*.03);circ(x+12+lift*70,y+18+lift*80,r,`rgba(0,0,0,${.45*(1-lift*.5)})`);circ(x,y,r,radial(x-r*.4,y-r*.4,6,r,[[0,'#f2f4f7'],[.65,'#a9afb8'],[1,'#757b84']]));
 g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=3;g.beginPath();g.arc(x,y,r-7,Math.PI*1.1,Math.PI*1.7);g.stroke();circ(x,y,r*.46,'#2a170c');circ(x,y,r*.4,radial(x-r*.12,y-r*.12,2,r*.4,[[0,'#c08a58'],[1,'#5a3420']]))}
const ease=t=>t*t*(3-2*t);
function animPos(a){const e=ease(clamp(a.t/a.d,0,1));return{x:lerp(a.fx,a.tx,e),y:lerp(a.fy,a.ty,e),lift:Math.sin(Math.PI*e)}}
SC.station={enter(){HM=new Float32Array(BN*BN);this.ph='place';this.pf={x:SP.seat.x,y:SP.seat.y,held:false,anim:null};this.g=0;this.on=false;this.parts=[];this.pw=true;this.tare=0;this.tared=false;this.t=0;
  this.L={x:SP.lev.x,y:SP.lev.y,held:false,placed:false,rot:0,ang:0,anim:null,rotating:false,tk:0};this.T={x:SP.tmp.x,y:SP.tmp.y,held:false,placed:false,off:0,anim:null};this.p=0;this.pressing=false;this.q=null;this.tt=-1;this.shake=0;this.puffs=[];this.tb={x:0,y:0,w:0,h:0};this.pb={x:0,y:0,w:0,h:0};
  O.dose=0;say('اسحب البورتافلتر من الماتة وحطه على الميزان تحت الطاحونة.');note('الطحن')},
 phase(score,txt){O.res.push({step:D.steps[stepI],score:clamp(score,0,1),txt});stepI++;setSteps()},
 raw(){return this.pfOnScale()?486.2+this.g:0},reading(){return this.raw()-this.tare},pfOnScale(){return !this.pf.held&&!this.pf.anim&&Math.hypot(this.pf.x-SP.scale.x,this.pf.y-SP.scale.y)<4},
 nearPF(){const pf=this.pf;return Math.hypot(P.x-pf.x,P.y-pf.y)<BR+40||(Math.abs(P.x-pf.x)<40&&P.y>pf.y&&P.y<pf.y+520)},
 down(){const pf=this.pf,tb=this.tb,pb=this.pb,L=this.L,T=this.T;
  if(P.x>pb.x-6&&P.x<pb.x+pb.w+6&&P.y>pb.y-6&&P.y<pb.y+pb.h+6){this.pw=!this.pw;this.tared=false;this.tare=0;tick(.04);if(!this.pw)say('الميزان طافي. شغّله من زر ON.');return}
  if(P.x>tb.x&&P.x<tb.x+tb.w&&P.y>tb.y&&P.y<tb.y+tb.h){if(!this.pw){say('الميزان طافي. شغّله من زر ON.');return}if(this.pfOnScale()){this.tare=this.raw();this.tared=true;tone(1800,.06,.035);setTimeout(()=>tone(1800,.06,.035),90);if(this.ph==='grind')say('الميزان صار صفر. اضغط وثبّت عشان تطحن، ووقّف عند ١٨ جرام.')}else say('حط البورتافلتر على الميزان أول.');return}
  if((this.ph==='place'||this.ph==='back')&&!pf.anim&&this.nearPF()){pf.held=true;if(this.ph==='back'){this.tare=0;this.tared=false}pf.dx=pf.x-P.x;pf.dy=pf.y-P.y;return}
  if(this.ph==='grind'&&this.nearPF()){if(!this.pw){say('الميزان طافي. شغّله أول.');return}if(!this.tared){say('صفّر الميزان أول من زر TARE.');tone(200,.15,.04,'square');return}this.on=true;return}
  if(this.ph==='level'&&!L.anim){if(!L.placed&&Math.hypot(P.x-L.x,P.y-L.y)<BR+30){L.held=true;L.dx=L.x-P.x;L.dy=L.y-P.y}else if(L.placed){L.rotating=true;L.last=Math.atan2(P.y-pf.y,P.x-pf.x)}return}
  if(this.ph==='tamp'&&!T.anim){if(!T.placed&&Math.hypot(P.x-T.x,P.y-T.y)<BR+30){T.held=true;T.dx=T.x-P.x;T.dy=T.y-P.y}else if(T.placed&&this.q===null)this.pressing=true}},
 move(){const pf=this.pf,L=this.L,T=this.T;if(pf.held){pf.x=P.x+pf.dx;pf.y=P.y+pf.dy}if(L.held){L.x=P.x+L.dx;L.y=P.y+L.dy}if(T.held){T.x=P.x+T.dx;T.y=P.y+T.dy}
  if(L.rotating&&Math.hypot(P.x-pf.x,P.y-pf.y)>20){const a=Math.atan2(P.y-pf.y,P.x-pf.x);let d=a-L.last;if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;L.last=a;L.ang+=d;L.rot+=Math.abs(d);L.tk+=Math.abs(d);if(L.tk>Math.PI/24){L.tk=0;tick(.012+Math.min(.02,Math.abs(d)*.2))}
   const m=hmMean(),k=clamp(Math.abs(d)*.5,0,1);for(let q=0;q<HM.length;q++)HM[q]+=(m-HM[q])*k;scrapeSet(Math.min(.14,Math.abs(d)*1.6));if(this.lprog()>.3&&$('next').hidden)nextBtn('ارفع الموزّع',()=>this.liftLev());if(this.lprog()>=1)this.liftLev()}},
 up(){const pf=this.pf,L=this.L,T=this.T;
  if(pf.held){pf.held=false;const goal=this.ph==='place'?SP.scale:SP.seat,from=this.ph==='place'?SP.seat:SP.scale;
   if(Math.hypot(pf.x-goal.x,pf.y-goal.y)<140){pf.anim={fx:pf.x,fy:pf.y,tx:goal.x,ty:goal.y,t:0,d:.18};tone(150,.14,.1,'triangle');tick(.03);
    if(this.ph==='place'){this.ph='grind';say(this.pw?'الميزان يقرأ وزن البورتافلتر. اضغط TARE عشان تصفّره.':'شغّل الميزان من زر ON، وبعدها TARE.')}else{this.ph='level';say('الحين اسحب الموزّع من الماتة وحطه على البورتافلتر.');note('التوزيع')}}
   else pf.anim={fx:pf.x,fy:pf.y,tx:from.x,ty:from.y,t:0,d:.35};return}
  if(this.on){this.on=false;grinderSet(false);if(this.g<15)say('كمّل الطحن، المطلوب ١٨ جرام.');else nextBtn('خلاص',()=>{O.dose=this.g;this.phase(clamp(1-Math.abs(this.g-18)/3,0,1),this.g.toFixed(1)+' جرام');this.ph='back';say('رجّع البورتافلتر لمكانه على الماتة.')});return}
  if(L.held){L.held=false;if(Math.hypot(L.x-pf.x,L.y-pf.y)<90){L.placed=true;L.anim={fx:L.x,fy:L.y,tx:pf.x,ty:pf.y,t:0,d:.12};tone(260,.12,.07,'triangle');tick(.04);say('لفّه: اضغط وحرّك حوالين البورتافلتر.')}else L.anim={fx:L.x,fy:L.y,tx:SP.lev.x,ty:SP.lev.y,t:0,d:.35}}
  if(L.rotating){L.rotating=false;scrapeSet(0)}
  if(T.held){T.held=false;const off=Math.hypot(T.x-pf.x,T.y-pf.y);if(off<140){T.placed=true;T.off=0;T.anim={fx:T.x,fy:T.y,tx:pf.x,ty:pf.y,t:0,d:.09};tick(.06);tone(220,.08,.05,'triangle');say('اضغط وثبّت عشان تكبس، وفكّ في المنطقة الخضرا.')}else T.anim={fx:T.x,fy:T.y,tx:SP.tmp.x,ty:SP.tmp.y,t:0,d:.35}}
  if(this.pressing){this.pressing=false;this.releaseTamp()}},
 lprog(){return clamp(this.L.rot/(Math.PI*2*1.15),0,1)},
 liftLev(){const L=this.L;if(L.anim||!L.placed)return;$('next').hidden=true;scrapeSet(0);this.ev=evenness();L.placed=false;L.rotating=false;L.anim={fx:L.x,fy:L.y,tx:SP.lev.x,ty:SP.lev.y,t:0,d:.85,done:'lev'};tone(660,.12,.04);
  say(this.lprog()>.95?'شوف كيف صار مستوي!':'رفعته بدري، فيه أماكن مو مستوية.')},
 releaseTamp(){const p=this.p,inZ=p>=55&&p<=75,pq=inZ?1:clamp(1-Math.min(Math.abs(p-55),Math.abs(p-75))/30,0,1),lv=clamp(1-this.T.off/50,0,1);this.q=pq*.7+lv*.3;
  this.txt=inZ?(lv>.6?'مضبوط ومستوي':'القوة صح بس مايل'):p<55?'خفيف':'قوي زيادة';tone(110,.3,.14,'triangle');this.tt=0;this.shake=1;
  const pf=this.pf;for(let k=0;k<40;k++){const a=rnd(0,Math.PI*2);this.puffs.push({x:pf.x+Math.cos(a)*(BR+4),y:pf.y+Math.sin(a)*(BR+4),vx:Math.cos(a)*rnd(40,120),vy:Math.sin(a)*rnd(40,120),a:0})}
  say(inZ?'كبسة حلوة!':p<55?'الكبسة خفيفة.':'كبست زيادة.');setTimeout(()=>tone(180,.4,.03),350)},
 update(dt){this.t+=dt;const pf=this.pf,L=this.L,T=this.T;
  for(const o of[pf,L,T]){if(o.anim){o.anim.t+=dt;const a=animPos(o.anim);o.x=a.x;o.y=a.y;o.lift=a.lift;if(o.anim.t>=o.anim.d){const dn=o.anim.done;o.anim=null;o.lift=0;
    if(dn==='lev'){this.phase(clamp((this.ev-.55)/.4,0,1),'مستوي '+Math.round(this.ev*100)+'٪');this.ph='tamp';say('اسحب الكبّاس من الماتة وحطه على البورتافلتر.');note('الكبس')}
    if(dn==='tmp'){this.phase(this.q,this.txt);O.tamp=this.q;go(SC.shot)}}}}
  if(this.on){const rate=this.g<15?4.2:2.2;this.g+=rate*dt;fillEven(rate*dt);for(let k=0;k<8;k++)this.parts.push({x:SP.scale.x+rnd(-9,9),y:96,v:rnd(450,750),s:rnd(3,5),tx:rnd(-.5,.5)});grinderSet(true);if(this.g>=18){tone(880,.1,.04);say('١٨ جرام ✓ تمام. اضغط خلاص.');this.up()}}
  this.parts=this.parts.filter(p=>{p.y+=p.v*dt;p.x+=p.tx*p.v*dt*.18;return p.y<SP.scale.y+rnd(-50,40)});
  if(this.pressing){this.p=Math.min(100,this.p+dt*(32+this.p*.9));if(this.p>=100){this.pressing=false;this.releaseTamp()}}
  if(this.tt>=0){this.tt+=dt;if(this.tt>.55&&!T.anim&&T.placed){T.placed=false;T.anim={fx:T.x,fy:T.y,tx:SP.tmp.x,ty:SP.tmp.y,t:0,d:.9,done:'tmp'}}}
  this.shake=Math.max(0,this.shake-dt*5);for(const p of this.puffs){p.a+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.92;p.vy*=.92}this.puffs=this.puffs.filter(p=>p.a<.9)},
 draw(){const pf=this.pf,L=this.L,T=this.T,sk=this.shake;MAING.save();if(sk>0)MAING.translate(rnd(-6,6)*sk,rnd(-6,6)*sk);
  lowres(()=>{bg();drawMat();const sb=drawGrindScale(this.pfOnScale()||true?this.reading():0,this.tared,this.pw,SCO);this.tb=sb.tb;this.pb=sb.pb;
   const onTop=o=>o.held||o.anim||o.placed;
   if(!onTop(L))drawLevelerAt(L.x,L.y,L.ang,0);if(!onTop(T))drawTamperAt(T.x,T.y,0,0);
   g.save();const pl=pf.held?.12:(pf.lift||0);g.translate(pf.x-BCX,pf.y-BCY);if(pl){g.translate(BCX,BCY);g.scale(1+pl*.06,1+pl*.06);g.translate(-BCX,-BCY)}
   drawBasket({levelP:this.ph==='level'||this.ph==='tamp'?this.lprog():0,ang:L.ang,tamped:this.q!==null,tt:this.tt});g.restore();
   for(const p of this.parts){g.fillStyle=p.s>4?'#4a2c18':'#2e1a0e';g.fillRect(p.x,p.y,p.s,p.s*1.8)}
   for(const p of this.puffs){g.fillStyle=`rgba(110,70,40,${.6*(1-p.a/.9)})`;g.fillRect(p.x,p.y,6,6)}
   if(onTop(L))drawLevelerAt(L.x,L.y,L.ang,L.held?.12:(L.lift||0));if(onTop(T))drawTamperAt(T.x,T.y,this.q!==null?1:this.p/100,T.held?.12:(T.lift||0));
   drawGrinder(this.on)},1/3);
  MAING.restore();
  if(this.ph==='grind'&&this.tared&&this.reading()>18.6)label('زيادة!',SP.scale.x,SP.scale.y-140,26,'#ff8a6a');
  if(this.ph==='tamp'&&T.placed&&this.q===null)meter(1225,180,360,this.p/100,[.55,.75],'القوة')}};
SC.grind=SC.station;
// ================= SHOT =================
const CUP={x:640,y:380};
function drawCupTop(x,y,r,kind){shadow(x,y,r+24,.45);if(kind!=='demi'&&kind!=='bowl'){g.fillStyle='rgba(0,0,0,.3)';rr(x+r+14,y-20,80,48,24);g.fill();g.fillStyle='#f2ede4';rr(x+r+4,y-26,80,48,24);g.fill();g.fillStyle='#d6cdbf';rr(x+r+28,y-10,44,16,8);g.fill()}
 circ(x,y,r+24,radial(x-40,y-50,10,r+24,[[0,'#ffffff'],[1,'#ded6c9']]));circ(x,y,r+3,'#cfc6b8')}
// ---- shared pixel café pieces ----
const BGC=document.createElement('canvas');BGC.width=72;BGC.height=37;let bgReady=false;
function cafeWall(){if(!bgReady&&BAR.complete&&BAR.naturalWidth){BGC.getContext('2d').drawImage(BAR,180,0,820,420,0,0,72,37);bgReady=true}
 if(bgReady){g.save();g.imageSmoothingEnabled=true;g.drawImage(BGC,0,0,W,660);g.restore()}else{g.fillStyle='#2b1e16';g.fillRect(0,0,W,H)}
 g.fillStyle='rgba(16,9,5,.6)';g.fillRect(0,0,W,H);circ(640,-60,620,radial(640,-60,10,620,[[0,'rgba(255,186,110,.16)'],[1,'rgba(255,186,110,0)']]));
 const ct=g.createLinearGradient(0,656,0,720);ct.addColorStop(0,'#8a5630');ct.addColorStop(1,'#5a341b');g.fillStyle=ct;g.fillRect(0,656,W,64);g.fillStyle='#b4763f';g.fillRect(0,656,W,7);g.fillStyle='rgba(0,0,0,.28)';g.fillRect(0,663,W,5)}
function chromeH(x0,x1){const gr=g.createLinearGradient(x0,0,x1,0);gr.addColorStop(0,'#555b64');gr.addColorStop(.38,'#f3f5f8');gr.addColorStop(.62,'#bfc5cd');gr.addColorStop(1,'#474c54');return gr}
function machineBody(x0,x1,y1){const mb=g.createLinearGradient(0,0,0,y1);mb.addColorStop(0,'#3c3f48');mb.addColorStop(.75,'#2a2c34');mb.addColorStop(1,'#1c1e23');g.fillStyle=mb;rr(x0,-40,x1-x0,y1+40,30);g.fill();
 const ch=g.createLinearGradient(0,y1-50,0,y1-26);ch.addColorStop(0,'#f2f4f7');ch.addColorStop(.5,'#8f97a1');ch.addColorStop(1,'#dfe3e8');g.fillStyle=ch;g.fillRect(x0+12,y1-50,x1-x0-24,22);
 g.fillStyle='#b8773a';g.fillRect(x0+12,y1-58,x1-x0-24,5);g.fillStyle='rgba(255,255,255,.07)';g.fillRect(x0+24,12,x1-x0-48,10)}
function gauge(x,y,r,v,max,zone,txt){circ(x+6,y+8,r+10,'rgba(0,0,0,.35)');circ(x,y,r+10,radial(x-r*.4,y-r*.4,2,r+10,[[0,'#f6f7f9'],[1,'#6f7680']]));circ(x,y,r,'#efe5cf');
 const a0=Math.PI*.75,sp=Math.PI*1.5;g.strokeStyle='#c0392b';g.lineWidth=r*.15;g.beginPath();g.arc(x,y,r*.72,a0+sp*zone[0]/max,a0+sp*zone[1]/max);g.stroke();
 g.strokeStyle='#4a382c';g.lineWidth=3;for(let k=0;k<=max;k+=max/6){const q=a0+sp*k/max;g.beginPath();g.moveTo(x+Math.cos(q)*r*.84,y+Math.sin(q)*r*.84);g.lineTo(x+Math.cos(q)*r*.96,y+Math.sin(q)*r*.96);g.stroke()}
 const na=a0+sp*clamp(v/max,0,1);g.strokeStyle='#18181c';g.lineWidth=5;g.lineCap='round';g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(na)*r*.78,y+Math.sin(na)*r*.78);g.stroke();circ(x,y,r*.14,'#18181c');
 g.fillStyle='rgba(255,255,255,.28)';g.beginPath();g.ellipse(x-r*.28,y-r*.42,r*.5,r*.2,-.5,0,7);g.fill()}
const LCDC=document.createElement('canvas');LCDC.width=80;LCDC.height=16;const lcdX=LCDC.getContext('2d');
function lcd(x,y,w,h,txt,col){g.fillStyle='#0a0c0a';rr(x,y,w,h,6);g.fill();g.fillStyle='#0e1810';rr(x+4,y+4,w-8,h-8,4);g.fill();lcdX.clearRect(0,0,80,16);pxText(lcdX,txt,40,8,col,9);g.save();g.imageSmoothingEnabled=false;g.drawImage(LCDC,x+w/2-120,y+h/2-24,240,48);g.restore()}
const GL={top:420,bot:566,wt:190,wb:156};const glL=y=>640-lerp(GL.wb,GL.wt,(GL.bot-y)/(GL.bot-GL.top))/2,glR=y=>640+lerp(GL.wb,GL.wt,(GL.bot-y)/(GL.bot-GL.top))/2;
SC.shot={enter(){this.y=0;this.t=0;this.on=false;this.st=[];const q=((clamp(1-Math.abs(O.dose-18)/4,0,1))+(O.tamp??.5))/2;this.flow=lerp(2.6,1.55,q)+(O.dose<17?.4:0);this.press=0;this.beads=[];this.drops=[];this.wisp=0;
  say('اضغط وثبّت عشان تشغّل المكينة. وقّف عند ٣٦ جرام، والأفضل الوقت يكون بين ٢٥ و٣٠ ثانية.');note('الاستخلاص')},
 down(){this.on=true;if(this.t===0)tone(140,.3,.06,'square');tick(.05)},up(){if(!this.on)return;this.on=false;pumpSet(false,0);tick(.04);if(this.y<28)say('كمّل الاستخلاص، المطلوب ٣٦ جرام.');else nextBtn('خلاص',()=>{const ys=clamp(1-Math.abs(this.y-36)/8,0,1),ts=clamp(1-Math.max(0,Math.abs(this.sec()-27.5)-2.5)/8,0,1);O.yield=this.y;O.shotQ=(ys+ts)/2;done(O.shotQ,this.y.toFixed(0)+' جرام / '+this.sec().toFixed(0)+' ثانية')})},
 sec(){return this.t*4},
 surf(){if(D.id==='espresso'&&!D.iced)return GL.bot-6-16-104+lerp(40,10,clamp(this.y/40,0,1));const lh=(GL.bot-GL.top-16)*clamp(this.y/48,0,1);return GL.bot-8-lh},
 update(dt){this.press=lerp(this.press,this.on?9:0,dt*4);const sec=this.sec();
  if(this.on){this.t+=dt;const pre=sec<6?.12:1;this.y+=this.flow*pre*dt*4.2;pumpSet(true,pre);if(this.y>=36){tone(880,.1,.04);say('٣٦ جرام ✓ تم الاستخلاص. اضغط خلاص.');this.up();return}
   if(sec>2&&this.beads.length<22&&Math.random()<dt*14)this.beads.push({x:rnd(-70,70),r:0});
   if(sec>3&&sec<7&&this.beads.length&&Math.random()<dt*7){const b=this.beads[Math.random()*this.beads.length|0];this.drops.push({x:b.x,y:400,v:0})}}
  for(const b of this.beads){b.r=Math.min(6,b.r+dt*5);if(sec>5.5)b.x*=1-dt*(this.on?2.2:.4)}this.beads=this.beads.filter(b=>Math.abs(b.x)>6||sec<5.5);
  if(!this.on&&this.t>0&&Math.random()<dt*1.5)this.drops.push({x:rnd(-6,6),y:400,v:0});
  const sy=this.surf();for(const p of this.drops){p.v+=dt*1600;p.y+=p.v*dt}this.drops=this.drops.filter(p=>p.y<sy);this.wisp+=dt},
 draw(){const cx=640,sec=this.sec(),T=performance.now()/1000,sy=this.surf(),fill=clamp(this.y/48,0,1);
  lowres(()=>{cafeWall();machineBody(150,1130,300);gauge(310,140,60,this.press,12,[8,10]);
   // brew button + lamp
   circ(972,140,44,'#121318');circ(972,140,34,this.on?radial(972,140,2,34,[[0,'#ffe0a0'],[1,'#c4661c']]):radial(962,130,2,34,[[0,'#70757e'],[1,'#2a2d33']]));if(this.on)circ(972,140,78,'rgba(255,170,80,.14)');
   circ(860,140,9,this.on?'#ff9a3c':'#4a3020');
   // group head
   g.fillStyle=chromeH(cx-122,cx+122);rr(cx-122,296,244,42,8);g.fill();g.fillStyle='#141418';g.fillRect(cx-114,336,228,6);
   // portafilter (bottomless, side)
   g.fillStyle=chromeH(cx+90,cx+200);g.beginPath();g.moveTo(cx+94,346);g.lineTo(cx+196,354);g.lineTo(cx+196,372);g.lineTo(cx+90,376);g.fill();
   g.fillStyle='#131317';g.beginPath();g.moveTo(cx+190,350);g.lineTo(cx+430,362);g.quadraticCurveTo(cx+452,369,cx+430,378);g.lineTo(cx+190,376);g.fill();g.fillStyle='rgba(255,255,255,.13)';g.fillRect(cx+200,354,214,4);
   g.fillStyle=chromeH(cx-110,cx+110);g.beginPath();g.moveTo(cx-108,342);g.lineTo(cx+108,342);g.lineTo(cx+92,396);g.lineTo(cx-92,396);g.fill();g.fillRect(cx-132,348,26,12);
   g.fillStyle='#2b221c';g.fillRect(cx-80,394,160,6);
   // beads under the basket
   for(const b of this.beads)circ(cx+b.x,400+b.r*.6,b.r,sec<9?'#3a1a0a':'#7a3c16');
   // stream
   const ph=clamp((sec-6)/24,0,1);if(sec>5.5&&(this.on||ph<0)){const w=lerp(11,6,ph);
    g.fillStyle=ph<.35?'#3a1a0a':'#8a4a1e';g.beginPath();g.moveTo(cx-34,400);g.lineTo(cx+34,400);g.lineTo(cx+w/2,436);g.lineTo(cx-w/2,436);g.fill();
    for(let yy=400;yy<sy;yy+=6){const band=((yy-T*380)/18|0)&1;g.fillStyle=ph<.3?(band?'#2e1408':'#4a220c'):ph<.78?(band?'#7a3c16':'#c98a4a'):(band?'#c99a62':'#e0bb85');const ww=yy<436?lerp(68,w,(yy-400)/36):w+Math.sin(yy*.15+T*20)*1;g.fillRect(cx-ww/2,yy,ww,6)}
    circ(cx,sy,w*1.4,'rgba(230,180,120,.5)')}
   g.fillStyle='#3a1a0a';for(const p of this.drops)g.fillRect(cx+p.x-2,p.y,5,8);
   // drip tray + scale
   g.fillStyle='#1a1b20';rr(380,626,520,34,8);g.fill();g.fillStyle=chromeH(390,890);g.fillRect(392,628,496,10);g.fillStyle='#1a1b20';for(let x=404;x<880;x+=20)g.fillRect(x,629,9,8);
   g.fillStyle='#202127';rr(500,566,280,62,10);g.fill();g.fillStyle='#34363e';g.fillRect(506,566,268,8);
   lcd(516,578,170,44,this.y.toFixed(1)+' g',[140,230,150]);lcd(694,578,74,44,sec.toFixed(0)+'s',[255,205,130]);
   const demi=D.id==='espresso'&&!D.iced;if(demi){demitasse(cx,GL.bot-6,{fill:clamp(this.y/36,0,1.1),crema:this.flow<2.2?'#b06a30':'#c99a5e'})}else{
   g.fillStyle='rgba(200,225,240,.06)';g.beginPath();g.moveTo(glL(GL.top),GL.top);g.lineTo(glR(GL.top),GL.top);g.lineTo(glR(GL.bot),GL.bot);g.lineTo(glL(GL.bot),GL.bot);g.fill();
   if(fill>0){const crema=clamp((GL.bot-8-sy)*.2,0,26)*(this.flow<2.2?1:.55);g.save();g.beginPath();g.moveTo(glL(sy),sy);g.lineTo(glR(sy),sy);g.lineTo(glR(GL.bot-8),GL.bot-8);g.lineTo(glL(GL.bot-8),GL.bot-8);g.closePath();g.clip();
    const lg=g.createLinearGradient(0,sy,0,GL.bot);lg.addColorStop(0,'#3a1c0c');lg.addColorStop(1,'#160904');g.fillStyle=lg;g.fillRect(cx-100,sy,200,GL.bot-sy);
    const cc=this.flow<1.9?'#c88a4a':this.flow<2.3?'#d6a46a':'#e2c08e';const cg=g.createLinearGradient(0,sy,0,sy+crema);cg.addColorStop(0,cc);cg.addColorStop(1,'rgba(110,55,22,.85)');g.fillStyle=cg;g.fillRect(cx-100,sy,200,crema);
    for(let i=0;i<26;i++){g.fillStyle=i%3?'rgba(70,30,10,.5)':'rgba(255,225,180,.35)';g.fillRect(glL(sy)+((i*37)%130)+8,sy+3+((i*13)%Math.max(4,crema)),3,3)}g.restore();
    g.fillStyle=cc;g.beginPath();g.ellipse(cx,sy,(glR(sy)-glL(sy))/2-2,5,0,0,7);g.fill()}
   g.strokeStyle='rgba(235,245,255,.6)';g.lineWidth=4;g.beginPath();g.moveTo(glL(GL.top),GL.top);g.lineTo(glL(GL.bot),GL.bot);g.lineTo(glR(GL.bot),GL.bot);g.lineTo(glR(GL.top),GL.top);g.stroke();
   g.beginPath();g.ellipse(cx,GL.top,GL.wt/2,7,0,0,7);g.stroke();g.fillStyle='rgba(235,245,255,.35)';g.fillRect(glL(GL.bot)+4,GL.bot-10,GL.wb-8,8);
   g.fillStyle='rgba(255,255,255,.22)';g.beginPath();g.moveTo(glL(GL.top)+14,GL.top+16);g.lineTo(glL(GL.top)+26,GL.top+16);g.lineTo(glL(GL.bot)+24,GL.bot-20);g.lineTo(glL(GL.bot)+14,GL.bot-20);g.fill();
   }
   // target tick
   if(!demi){   const ty=GL.bot-8-(GL.bot-GL.top-16)*(36/48);g.fillStyle='rgba(159,211,107,.85)';for(let x=glR(ty)+6;x<glR(ty)+60;x+=12)g.fillRect(x,ty-2,7,4);}
   // steam wisps
   if(this.y>8)for(let k=0;k<3;k++){const ph2=(this.wisp*.5+k/3)%1;g.fillStyle=`rgba(255,255,255,${.12*(1-ph2)})`;for(let j=0;j<6;j++)g.fillRect(cx-30+k*30+Math.sin(ph2*6+j)*8,sy-20-ph2*90-j*6,6,6)}
  },1/3);
  const ty=GL.bot-8-(GL.bot-GL.top-16)*(36/48);label('٣٦ جرام',glR(ty)+110,ty,17,'#b7e08a')}};
// ================= WATER (americano) =================
SC.water={enter(){this.w=0;this.t=0;this.k={x:880,y:250,held:false};this.press=false;this.pt=0;this.fin=false;this.on=false;this.bub=[];say('اضغط على الغلاية عشان تشيلها، وبعدين اضغط وثبّت فوق الكوب عشان تصب. المطلوب '+D.water+' جرام.');note('الماي الحار')},
 down(){const k=this.k;if(!k.held){if(Math.abs(P.x-(k.x+190))<230&&Math.abs(P.y-(k.y+180))<180){k.held=true;tone(260,.06,.03,'triangle');say('الحين اضغط وثبّت فوق الكوب عشان تصب.')}else say('اضغط على الغلاية أول عشان تشيلها.');return}this.press=true;this.pt=0},
 up(){this.press=false;setG(noiseG,0);if(!this.fin&&this.w>3)say('كمّل الصب، باقي '+Math.round(D.water-this.w)+' جرام.')},
 update(dt){this.t+=dt;if(this.press)this.pt+=dt;const inn=Math.abs(P.x-600)<120&&P.y<380;const on=this.on=this.k.held&&this.press&&this.pt>.15&&inn&&!this.fin;
  if(on){this.w+=60*dt;setG(noiseG,.016,650);if(Math.random()<dt*20)this.bub.push({x:P.x-600+rnd(-20,20),t:0,m:rnd(3,7)});if(this.w>=D.water){this.fin=true;this.press=false;setG(noiseG,0);tone(880,.1,.04);say('تم ✓ الكمية مضبوطة.');setTimeout(()=>done(1,this.w.toFixed(0)+' جرام'),900)}}else setG(noiseG,0);
  for(const b of this.bub)b.t+=dt;this.bub=this.bub.filter(b=>b.t<1);const h=this.k.held,tx=h?P.x:880,ty=h?Math.min(P.y,250)-70:250;this.k.x=lerp(this.k.x,tx,Math.min(1,dt*12));this.k.y=lerp(this.k.y,ty,Math.min(1,dt*12))},
 draw(){const f=clamp(this.w/200,0,1),T=this.t;lowres(()=>{cafeWall();g.fillStyle='#202127';rr(410,600,380,42,10);g.fill();g.fillStyle='#34363e';g.fillRect(416,600,368,6);lcd(520,604,160,34,((O.yield||36)+this.w).toFixed(0)+' g',[140,230,150]);
  const col=`rgb(${lerp(150,58,f)|0},${lerp(88,32,f)|0},${lerp(42,16,f)|0})`;paperCup(600,600,330,262,190,{k:.3,surf:col,drop:lerp(60,8,f)});
  const ty=600-330+lerp(60,8,f);for(const b of this.bub){g.strokeStyle=`rgba(230,190,140,${1-b.t})`;g.lineWidth=2;g.beginPath();g.arc(600+b.x,ty+Math.sin(b.x)*8,b.m*(.5+b.t),0,7);g.stroke()}
  for(let i=0;i<12;i++){g.fillStyle=`rgba(200,140,80,${.5*(1-f)})`;g.fillRect(600-90+(i*37)%180,ty-6+(i*13)%12,8,4)}
  if(this.on){g.strokeStyle='rgba(235,240,245,.85)';g.lineWidth=4;g.beginPath();g.moveTo(this.k.x,this.k.y);g.lineTo(P.x,ty);g.stroke()}
  for(let k=0;k<3;k++){const q=(T*.4+k/3)%1;g.fillStyle=`rgba(255,255,255,${.12*(1-q)})`;for(let j=0;j<5;j++)g.fillRect(560+k*40+Math.sin(q*6+j)*10,ty-30-q*120-j*7,7,7)}
  drawKettle(this.k.x,this.k.y,this.on?.35:0,!this.k.held)},1/3);label(this.w.toFixed(0)+' / '+D.water+' جرام ماي',600,680,22,'#b7e08a')}};
// ================= STEAM (side view, move the pitcher like a real barista) =================
const WT={x:650,y:400},PIT={hw:104,hb:124,h:270};
function drawWand(open){g.lineCap='round';g.strokeStyle='#4a4f57';g.lineWidth=22;g.beginPath();g.moveTo(548,226);g.lineTo(WT.x,WT.y);g.stroke();g.strokeStyle='#c9ced5';g.lineWidth=14;g.stroke();g.strokeStyle='rgba(255,255,255,.7)';g.lineWidth=4;g.beginPath();g.moveTo(552,222);g.lineTo(WT.x-4,WT.y-6);g.stroke();
 circ(548,226,22,radial(540,218,2,22,[[0,'#f5f7fa'],[1,'#5f656e']]));circ(WT.x,WT.y,10,'#2a2d33');if(open)circ(WT.x,WT.y,5,'#ffd7a0')}
SC.steam={enter(){this.temp=5;this.foam=0;this.big=0;this.on=false;this.vort=0;this.vsum=0;this.vn=0;this.ang=0;this.bub=[];this.spr=[];this.px=WT.x+50;this.py=470;this.tx=this.px;this.ty=this.py;this.drag=false;this.state='off';this.fin=false;this.told=0;this.splash=0;this.st=0;
  say('اسحب البيتشر لفوق لين رأس البخار يغطس شوي تحت الحليب، وبعدين افتح البخار من المقبض.');note('تبخير الحليب')},
 lvl(){return .42*(1+this.foam*.6)},surf(){return this.py+PIT.h-PIT.h*this.lvl()},hwAt(y){return lerp(PIT.hw,PIT.hb,clamp((y-this.py)/PIT.h,0,1))},
 knobHit(){return Math.hypot(P.x-400,P.y-150)<70},
 toggle(){this.on=!this.on;tone(this.on?520:300,.08,.05,'square');tick(.06);if(this.on){$('next').hidden=true}else{setG(hissG,0);if(this.temp<50)say('الحليب لسا بارد، كمّل التبخير.');else nextBtn('خلاص',()=>this.stop())}},
 down(){if(this.knobHit()){this.toggle();return}if(Math.abs(P.x-this.px)<170&&P.y>this.py-60&&P.y<this.py+PIT.h+30){this.drag=true;this.dx=this.px-P.x;this.dy=this.py-P.y}},
 move(){if(!this.drag)return;this.tx=clamp(P.x+this.dx,WT.x-PIT.hw*.8,WT.x+PIT.hw*.8);this.ty=clamp(P.y+this.dy,WT.y-PIT.h+30,560)},up(){this.drag=false},
 key(e){if(e.code==='Space'){e.preventDefault();this.toggle()}},
 stop(){if(this.fin)return;this.fin=true;quiet();$('next').hidden=true;const z=D.foam,fz=this.foam>=z[0]&&this.foam<=z[1]?1:clamp(1-Math.min(Math.abs(this.foam-z[0]),Math.abs(this.foam-z[1]))/.25,0,1),tz=this.temp>=58&&this.temp<=66?1:clamp(1-Math.min(Math.abs(this.temp-58),Math.abs(this.temp-66))/12,0,1),vz=this.vn?clamp(this.vsum/this.vn*1.3,0,1):0,tex=clamp(1-this.big,0,1)*.5+vz*.5;
  O.foam=this.foam;O.milkQ=(fz+tz+tex)/3*(this.splash>1?.8:1);done(O.milkQ,Math.round(this.temp)+'° · رغوة '+Math.round(this.foam*100)+'٪'+(this.big>.4?' · فقاعات كبيرة':''))},
 update(dt){this.px=lerp(this.px,this.tx,Math.min(1,dt*14));this.py=lerp(this.py,this.ty,Math.min(1,dt*14));const sy=this.surf(),d=WT.y-sy,inside=WT.y>this.py+4,off=(WT.x-this.px)/PIT.hw;this.st+=dt;
  let st='off';if(this.on){this.temp+=dt*6.8;if(this.temp>=60&&!this.told){this.told=1;tone(880,.1,.04);say('وصل ٦٠° ✓ سكّر البخار الحين.')}
   if(!inside){st='air';if(Math.random()<dt*30)this.spr.push({x:WT.x,y:WT.y,vx:rnd(-60,60),vy:rnd(40,140),a:0,w:1})}
   else if(d<-4){st='spray';this.big=Math.min(1.5,this.big+dt*.5);this.foam=Math.min(1,this.foam+dt*.04);this.splash+=dt;for(let k=0;k<3;k++)if(Math.random()<dt*40)this.spr.push({x:WT.x+rnd(-20,20),y:sy,vx:rnd(-220,220),vy:rnd(-420,-160),a:0,w:0})}
   else if(d<=12){st='stretch';this.foam=Math.min(1,this.foam+dt*(this.temp<40?.12:.04));this.big=Math.max(0,this.big-dt*.05)}
   else{st='roll';const v=(Math.abs(off)>.22&&Math.abs(off)<.65?1:Math.abs(off)>.1?.45:.15)*(d<80?1:.35);this.vort=lerp(this.vort,v,dt*3);this.vsum+=this.vort;this.vn++;this.big=Math.max(0,this.big-dt*this.vort*.45)}
   if(st!=='roll')this.vort=lerp(this.vort,0,dt*2);
   if(inside&&d>-4&&Math.random()<dt*(st==='stretch'?40:18))this.bub.push({x:WT.x+rnd(-6,6),y:WT.y,v:rnd(60,160),s:st==='stretch'?rnd(2,4):rnd(1,3)});
   const ch=Math.sin(this.st*32)>.1;setG(hissG,st==='air'?.08:st==='spray'?.11:st==='stretch'?(ch?.1:.03):.04,st==='air'?6500:st==='spray'?7200:st==='stretch'?4800:1100+this.vort*500);
   if(this.temp>=78){this.temp=78;this.on=false;say('الحليب احترق! انتبه للحرارة.');this.stop()}}else{this.vort=lerp(this.vort,0,dt*2)}
  this.state=st;this.ang+=dt*(.3+this.vort*6);
  for(const b of this.bub){b.y-=b.v*dt;b.x+=Math.sin(b.y*.1)*off*2}this.bub=this.bub.filter(b=>b.y>sy);
  for(const p of this.spr){p.a+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(!p.w)p.vy+=900*dt}this.spr=this.spr.filter(p=>p.a<(p.w?1:.7))},
 drawPitcher(){const x=this.px,y=this.py,h=PIT.h,by=y+h,sy=this.surf(),L=yy=>x-this.hwAt(yy),R=yy=>x+this.hwAt(yy);
  g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(x+10,by+10,PIT.hb+10,14,0,0,7);g.fill();
  g.fillStyle='rgba(205,225,240,.08)';g.beginPath();g.moveTo(L(y)-30,y-12);g.lineTo(R(y),y);g.lineTo(R(by),by);g.lineTo(L(by),by);g.lineTo(L(y),y+10);g.fill();
  // milk
  g.save();g.beginPath();g.moveTo(L(y)+4,y);g.lineTo(R(y)-4,y);g.lineTo(R(by)-4,by-6);g.lineTo(L(by)+4,by-6);g.closePath();g.clip();
  const temp=clamp((this.temp-5)/70,0,1),mg=g.createLinearGradient(0,sy,0,by);mg.addColorStop(0,'#fbf6ec');mg.addColorStop(1,`rgb(${lerp(226,236,temp)|0},${lerp(222,220,temp)|0},${lerp(214,200,temp)|0})`);g.fillStyle=mg;g.fillRect(x-150,sy,300,by-sy);
  const fth=PIT.h*.42*this.foam*.6+4;g.fillStyle='#fffdf7';g.fillRect(x-150,sy,300,fth);g.fillStyle='rgba(210,200,185,.5)';g.fillRect(x-150,sy+fth,300,3);
  for(let k=0;k<5;k++){const yy=sy+fth+12+k*((by-sy-fth-24)/5);g.fillStyle=`rgba(200,188,170,${.35*this.vort})`;for(let j=0;j<4;j++){const xx=x+Math.sin(this.ang*1.4+k*1.3+j*1.57)*this.hwAt(yy)*.82;g.fillRect(xx-14,yy,28,3)}}
  for(const b of this.bub){g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=1.5;g.beginPath();g.arc(b.x,b.y,b.s,0,7);g.stroke()}
  const nb=Math.round(this.big*12);for(let k=0;k<nb;k++){const xx=x+((k*53)%180)-90,s=4+(k*7)%6;g.strokeStyle='rgba(190,180,165,.9)';g.lineWidth=2;g.beginPath();g.arc(xx,sy+2,s,Math.PI,0);g.stroke()}
  g.restore();
  g.fillStyle='#f3efe6';g.beginPath();g.ellipse(x,sy,this.hwAt(sy)-5,6,0,0,7);g.fill();
  // glass + steel
  g.strokeStyle='rgba(230,242,252,.65)';g.lineWidth=4;g.beginPath();g.moveTo(L(y)-32,y-12);g.lineTo(L(y),y+12);g.lineTo(L(by),by);g.lineTo(R(by),by);g.lineTo(R(y),y);g.stroke();
  g.fillStyle=chromeH(L(y)-34,R(y));g.beginPath();g.moveTo(L(y)-34,y-14);g.lineTo(R(y)+2,y-4);g.lineTo(R(y)+2,y+6);g.lineTo(L(y)-26,y-4);g.fill();
  g.fillStyle=chromeH(L(by),R(by));g.fillRect(L(by)-2,by-10,PIT.hb*2+4,12);
  g.strokeStyle='#5d636c';g.lineWidth=16;g.lineCap='round';g.beginPath();g.moveTo(R(y+30),y+30);g.quadraticCurveTo(R(y)+80,y+60,R(y+170)+8,y+170);g.stroke();g.strokeStyle='#d4d9df';g.lineWidth=7;g.stroke();
  g.fillStyle='rgba(255,255,255,.2)';g.beginPath();g.moveTo(L(y)+18,y+26);g.lineTo(L(y)+30,y+26);g.lineTo(L(by)+30,by-24);g.lineTo(L(by)+18,by-24);g.fill()},
 drawInset(){const x=1062,y=176,r=88;circ(x+6,y+8,r+12,'rgba(0,0,0,.35)');circ(x,y,r+12,radial(x-30,y-30,4,r+12,[[0,'#eef1f4'],[1,'#6b717a']]));circ(x,y,r,'#f6f0e4');
  g.save();g.beginPath();g.arc(x,y,r,0,7);g.clip();g.fillStyle=`rgba(255,253,246,${this.foam})`;g.fillRect(x-r,y-r,r*2,r*2);
  for(let k=0;k<3;k++){g.strokeStyle=`rgba(190,176,156,${.25+this.vort*.5})`;g.lineWidth=5;g.beginPath();for(let a=0;a<4.2;a+=.15){const rd=10+a*16,an=a+this.ang+k*2.09;g.lineTo(x+Math.cos(an)*rd,y+Math.sin(an)*rd)}g.stroke()}
  const nb=Math.round(this.big*16);for(let k=0;k<nb;k++){const an=k*2.4+this.ang,rd=20+(k*29)%60;g.strokeStyle='rgba(170,160,145,.9)';g.lineWidth=2;g.beginPath();g.arc(x+Math.cos(an)*rd,y+Math.sin(an)*rd,3+(k%3)*2,0,7);g.stroke()}
  const off=(WT.x-this.px)/PIT.hw;circ(x+off*r*.9,y-6,9,'#4a4f57');circ(x+off*r*.9,y-6,5,this.on?'#ffd7a0':'#8a9099');g.restore()},
 draw(){const T=performance.now()/1000;
  lowres(()=>{cafeWall();machineBody(-60,540,300);gauge(250,180,44,1.2+(this.on?Math.sin(T*9)*.08:0),2,[1,1.5]);
   circ(400,150,58,'#121318');g.save();g.translate(400,150);g.rotate(this.on?1.6:0);g.fillStyle=chromeH(-46,46);rr(-46,-16,92,32,14);g.fill();circ(0,0,24,radial(-6,-6,2,24,[[0,'#f5f7fa'],[1,'#7a818b']]));g.restore();circ(470,92,8,this.on?'#ff9a3c':'#4a3020');
   const sy=this.surf();
   this.drawPitcher();drawWand(this.on);
   for(const p of this.spr){if(p.w){g.fillStyle=`rgba(255,255,255,${.35*(1-p.a)})`;g.fillRect(p.x-6-p.a*20,p.y,12+p.a*40,10+p.a*20)}else{g.fillStyle='#fbf6ec';g.fillRect(p.x,p.y,6,6)}}
   if(this.temp>40)for(let k=0;k<3;k++){const q=(T*.4+k/3)%1;g.fillStyle=`rgba(255,255,255,${.1*(1-q)*clamp((this.temp-40)/20,0,1)})`;for(let j=0;j<5;j++)g.fillRect(this.px-50+k*50+Math.sin(q*6+j)*10,this.py-30-q*110-j*7,7,7)}
   this.drawInset()},1/3);
  const msg={off:this.temp<10?'':'',air:'البخار طالع برا',spray:'يرش! غطّس شوي',stretch:'تسسس… الرغوة تكبر',roll:this.vort>.6?'يدور حلو 👌':'حرّك البيتشر شوي عشان يدور'}[this.state];
  label('من فوق',1062,290,17,'#d8c9b4');if(msg)label(msg,1062,322,20,this.state==='spray'||this.state==='air'?'#ff9a7a':'#f6ecdf');if(!this.on&&this.temp<10)label('المقبض',400,236,18,'#ffcf8a');
  meter(1150,380,250,clamp((this.temp-5)/75,0,1),[(58-5)/75,(66-5)/75],Math.round(this.temp)+'°','#ff8a5a');meter(1220,380,250,this.foam,D.foam,'رغوة','#f4efe6')}};
// ================= POUR (foam push physics) =================
const FG=180,FR=90,FN=FG*FG;let FD=new Float32Array(FN),FD2=new Float32Array(FN),FC=new Float32Array(FN),FC2=new Float32Array(FN);const FM=new Uint8Array(FN);for(let j=0;j<FG;j++)for(let i=0;i<FG;i++)FM[j*FG+i]=Math.hypot(i-FR+.5,j-FR+.5)<FR?1:0;
function fbil(F,x,y){x=clamp(x,0,FG-1.001);y=clamp(y,0,FG-1.001);const i=x|0,j=y|0,fx=x-i,fy=y-j,k=j*FG+i;return(F[k]*(1-fx)+F[k+1]*fx)*(1-fy)+(F[k+FG]*(1-fx)+F[k+FG+1]*fx)*fy}
const artC=document.createElement('canvas');artC.width=artC.height=300;const artX=artC.getContext('2d');
function renderArt(size,base,mix){const img=artX.createImageData(size,size),d=img.data,R=size/2,gs=FG/size;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const dx=x-R+.5,dy=y-R+.5,r=Math.hypot(dx,dy)/R;const k=(y*size+x)*4;if(r>=1){d[k+3]=0;continue}
  const v=fbil(FD,x*gs,y*gs),ct=fbil(FC,x*gs,y*gs),edge=sst(.84,1,r),cen=1-r*r*.22;
  let Rr=(base[0]+mix*30)*cen*(1-edge*.35)+ct*14,G=(base[1]+mix*28)*cen*(1-edge*.35)+ct*9,B=(base[2]+mix*22)*cen*(1-edge*.3)+ct*4;
  const halo=sst(.16,.42,v)*.3;Rr+=(210-Rr)*halo;G+=(168-G)*halo;B+=(118-B)*halo;const f=sst(.42,.56,v),sh=1-.07*(1-sst(.56,.9,v));Rr+=(248*sh-Rr)*f;G+=(243*sh-G)*f;B+=(234*sh-B)*f;
  d[k]=Rr;d[k+1]=G;d[k+2]=B;d[k+3]=255*(1-sst(.985,1,r))}
 artX.clearRect(0,0,300,300);artX.putImageData(img,0,0)}
const CT={sauc:'#2b1d15',sauc2:'#3a281d',sauc3:'#4e3828',rimO:'#d4cec3',rim:'#f6f3ed',rimL:'#ffffff',rimI:'#dcd5c9',wall1:'#cfc8bc',wall2:'#f4f1ea',wall3:'#e4dfd5',inW1:'#e2dcd1',inW2:'#f1ede5',crema:'#2a170c',hand:'#e2d3b3'};
function speckRing(cx,cy,r,w,k,n=110){g.save();g.translate(cx,cy);g.scale(1,k);g.strokeStyle=CT.crema;g.lineWidth=w;g.beginPath();g.arc(0,0,r-w/2,0,7);g.stroke();
 for(let i=0;i<n;i++){const a=i/n*Math.PI*2+hash(i,3)*.05,rr2=r-w*(.25+hash(i,7)*.6);g.fillStyle=hash(i,9)>.5?'#120904':'#5a3a22';g.beginPath();g.arc(Math.cos(a)*rr2,Math.sin(a)*rr2,1.6+hash(i,11)*1.6,0,7);g.fill()}g.restore()}
function drawCupPersp(cx,cy,R,k){const RW=R+18,RB=RW*.76,HB=430;
 g.save();g.beginPath();g.moveTo(cx-RW,cy);g.lineTo(cx-RB,cy+HB);g.lineTo(cx+RB,cy+HB);g.lineTo(cx+RW,cy);g.ellipse(cx,cy,RW,RW*k,0,0,Math.PI,false);g.closePath();g.fillStyle=kraftG(cx-RW,cx+RW);g.fill();g.clip();
 g.fillStyle='rgba(90,64,44,.35)';g.fillRect(cx+RW*.6,cy,3,HB);drawLogo(cx,cy+RW*k+150,1,.97);g.restore();
 g.save();g.translate(cx,cy);g.scale(1,k);circ(0,0,RW+7,'#a9876a');circ(0,0,RW+3,'#e9cfae');g.strokeStyle='#f6e2c6';g.lineWidth=5;g.beginPath();g.arc(0,0,RW,Math.PI*1.08,Math.PI*1.6);g.stroke();
 circ(0,0,R+6,'#8a6a50');const iw=g.createLinearGradient(0,-R,0,R);iw.addColorStop(0,'#6e5240');iw.addColorStop(.5,'#8d6d54');iw.addColorStop(1,'#b08a6a');circ(0,0,R+3,iw);g.restore()}
function drawMilkPitcher(x,y,t,fl){g.save();g.translate(x,y);g.rotate(-(.95+t*.85));
 g.fillStyle='rgba(0,0,0,.18)';g.beginPath();g.ellipse(120,250,120,26,0,0,7);g.fill();
 const pg=g.createLinearGradient(20,0,230,0);pg.addColorStop(0,'#59606a');pg.addColorStop(.18,'#dfe3e8');pg.addColorStop(.32,'#9aa1aa');pg.addColorStop(.5,'#fbfcfd');pg.addColorStop(.7,'#b3bac2');pg.addColorStop(.88,'#e6e9ec');pg.addColorStop(1,'#666d76');
 g.fillStyle=pg;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(14,-10,36,-12);g.lineTo(206,-18);g.lineTo(230,210);g.quadraticCurveTo(232,232,210,234);g.lineTo(40,234);g.quadraticCurveTo(18,232,20,210);g.lineTo(26,22);g.quadraticCurveTo(12,12,0,0);g.fill();
 g.strokeStyle='rgba(50,55,62,.55)';g.lineWidth=3;g.stroke();
 g.fillStyle='#c9ced5';g.beginPath();g.ellipse(120,-15,90,14,-.03,0,7);g.fill();g.fillStyle='#fbf8f2';g.beginPath();g.ellipse(120,-12,80,9,-.03,0,7);g.fill();
 g.fillStyle='rgba(255,255,255,.5)';g.fillRect(70,4,14,212);g.fillStyle='rgba(255,255,255,.25)';g.fillRect(92,8,6,200);
 g.strokeStyle='#8d939c';g.lineWidth=16;g.lineCap='round';g.beginPath();g.moveTo(222,40);g.bezierCurveTo(300,40,304,170,226,184);g.stroke();g.strokeStyle='#e6e9ec';g.lineWidth=6;g.stroke();
 g.fillStyle='#e4e7eb';g.beginPath();g.moveTo(0,0);g.lineTo(-6,-4);g.lineTo(18,-14);g.lineTo(26,-6);g.fill();g.restore()}
function drawLiquidPersp(cx,sy,rl,k,fillEmpty){g.save();g.translate(cx,sy);g.scale(1,k);g.beginPath();g.arc(0,0,rl,0,7);g.clip();if(fillEmpty)circ(0,0,rl,O.green?'#3e5a22':'#3c2414');else g.drawImage(artC,-rl,-rl,rl*2,rl*2);g.restore();
 speckRing(cx,sy,rl+1,Math.max(6,rl*.07),k);g.save();g.translate(cx,sy);g.scale(1,k);g.fillStyle='rgba(255,240,215,.10)';g.beginPath();g.ellipse(-rl*.35,-rl*.5,rl*.32,rl*.1,-.3,0,7);g.fill();g.restore()}
function drawCupTopCT(cx,cy,R){circ(cx+16,cy+22,R+40,'rgba(0,0,0,.42)');
 g.save();g.beginPath();g.arc(cx,cy+18,R+26,0,Math.PI);g.fillStyle='#3a2417';g.fill();g.restore();
 circ(cx,cy,R+30,CT.rimO);circ(cx,cy,R+26,CT.rim);g.strokeStyle=CT.rimL;g.lineWidth=7;g.beginPath();g.arc(cx,cy,R+21,Math.PI*1.1,Math.PI*1.65);g.stroke();
 g.strokeStyle='#e4ded3';g.lineWidth=3;g.beginPath();g.arc(cx,cy,R+16,Math.PI*.1,Math.PI*.9);g.stroke();
 circ(cx,cy,R+12,CT.rimI);circ(cx,cy,R+9,CT.inW2);g.strokeStyle=CT.inW1;g.lineWidth=6;g.beginPath();g.arc(cx,cy,R+6,Math.PI*.15,Math.PI*.85);g.stroke()}
SC.pour={enter(){FD.fill(0);FC.fill(0);for(let n=0;n<260;n++){const x=rnd(0,FG),y=rnd(0,FG),r=rnd(1.5,6),v=rnd(.3,1);for(let j=Math.max(0,y-r|0);j<Math.min(FG,y+r+1);j++)for(let i=Math.max(0,x-r|0);i<Math.min(FG,x+r+1);i++){const d=Math.hypot(i-x,j-y);if(d<r)FC[j*FG+i]=Math.max(FC[j*FG+i],v*(1-d/r))}}
  this.fin=false;this.fill=0;this.flow=0;this.lever=0;this.levId=null;this.mix=0;this.gap=0;this.lsg=0;this.lflip=0;this.t=0;this.wig=false;this.reveal=-1;this.px=640;this.py=430;this.lx=640;this.ly=430;this.base=O.green?[118,150,62]:[176,104,48];this.R=D.cup==='flat'?180:200;this.hh=1;$('hwrap').hidden=false;this.setH(1);
  say('ارفع الرافعة على اليسار عشان تصب (أو اضغط وثبّت على الكوب). عجلة الماوس (أو الشريط تحت) ترفع وتنزل الإبريق: عالي يخلط، وواطي يرسم. هز يمين ويسار للطبقات.');note('الرسمة');
  altBtn('هز: طافي',()=>{this.wig=!this.wig;$('alt').textContent='هز: '+(this.wig?'شغّال':'طافي')})},
 lev:{x:46,y:150,w:76,h:420},
 wheel(dy){this.setH(clamp(this.hh-dy*.0011,0,1))},setH(v){this.hh=v;$('hgt').value=Math.round(v*100);$('hlbl').textContent=v>.6?'عالي':v>.3?'نص':'واطي'},
 onLever(p){const l=this.lev;return p.x>l.x-20&&p.x<l.x+l.w+20&&p.y>l.y-30&&p.y<l.y+l.h+30},
 setLever(p){const l=this.lev;this.lever=clamp(1-(p.y-l.y)/l.h,0,1)},
 pdown(id,p){if(this.reveal>=0)return true;if(this.onLever(p)){this.levId=id;this.setLever(p);return true}return false},
 pmove(id,p){if(id===this.levId){this.setLever(p);return true}return false},
 pup(id){if(id===this.levId){this.levId=null;return true}return false},
 key(e){if(e.key==='ArrowUp'||e.key==='w'){this.lever=clamp(this.lever+.2,0,1);e.preventDefault()}if(e.key==='ArrowDown'||e.key==='s'){this.lever=clamp(this.lever-.2,0,1);e.preventDefault()}if(e.key===' '){this.lever=this.lever>0?0:1;e.preventDefault()}},
 geo(){const fill=this.fill,R=this.R,k=.5,cx=640,cy=300,rl=R-18-(1-fill)*26,sy=cy+(1-fill)*34;return{cx,cy,R,k,rl,sy}},
 update(dt){this.t+=dt;if(this.reveal>=0){this.reveal+=dt;if(this.reveal>1.1&&!this.fin){this.fin=true;const s=this.judge();renderArt(300,this.base,this.mix);O.artImg=artC;setTimeout(()=>done(s.score,s.name),900)}return}
  if(P.x>0){this.px=P.x;this.py=P.y}
  const target=this.fill<1?Math.max(this.lever,P.down?.75:0):0;this.flow=lerp(this.flow,target,dt*6);if(this.flow<.02)this.flow=0;setG(noiseG,this.flow*.07,520);
  this.fill=Math.min(1,this.fill+this.flow*.1*dt);if(this.fill>.8&&$('next').hidden)nextBtn('خلاص',()=>this.end());if(this.fill>=1&&this.flow===0)this.end();
  const G=this.geo(),wx=this.wig?Math.sin(this.t*Math.PI*2*4.2)*G.rl*.07:0,ex=this.px+wx,ey=this.py;const u=(ex-G.cx)/G.rl,v=(ey-G.sy)/(G.rl*G.k);const onCup=u*u+v*v<.92;
  const gs=FG/2,gx=(u+1)*gs,gy=(v+1)*gs;const vx=(ex-this.lx)/Math.max(dt,.001),vy=(ey-this.ly)/Math.max(dt,.001)/G.k;this.lx=ex;this.ly=ey;
  this.h=lerp(.12,1,this.hh);const surf=clamp((this.fill-.25)/.2,0,1),low=clamp((.62-this.h)/.45,0,1)*surf;
  if(this.flow>0&&onCup)this.mix=Math.min(1,this.mix+dt*this.flow*(1-low)*.22);
  this.gap=Math.max(0,this.gap-dt);if(Math.abs(vx)>60){const sg=Math.sign(vx);if(this.lsg&&sg!==this.lsg){if(low>.4&&this.flow>.3)this.gap=clamp(.28*(this.t-this.lflip),.03,.08);this.lflip=this.t}this.lsg=sg}
  if(this.flow>.05&&onCup){const cs=FG/(2*G.rl),fm=1+(O.foam-.3)*.8,Q=this.flow*(.3+low*.7)*2400*fm,a=Q*dt/Math.PI,wk=low>.25?1.5*low:0,wxx=clamp(vx,-500,500)*cs*dt*wk,wyy=clamp(vy,-500,500)*cs*dt*wk;
   for(let j=0;j<FG;j++)for(let i=0;i<FG;i++){const k=j*FG+i;if(!FM[k]){FD2[k]=0;FC2[k]=0;continue}let dx=i-gx,dy=j-gy;const w=Math.exp(-(dx*dx+dy*dy)/40);let x=i-wxx*w,y=j-wyy*w;dx=x-gx;dy=y-gy;const r2=dx*dx+dy*dy;
    if(r2<=a){FD2[k]=this.gap>0?0:low;FC2[k]=0;continue}const s=Math.sqrt((r2-a)/r2);FD2[k]=fbil(FD,gx+dx*s,gy+dy*s);FC2[k]=fbil(FC,gx+dx*s,gy+dy*s)}
   let t=FD;FD=FD2;FD2=t;t=FC;FC=FC2;FC2=t}
  this.ex=ex;this.ey=ey;this.onCup=onCup},
 end(){if(this.reveal>=0)return;$('next').hidden=true;$('alt').hidden=true;this.lever=0;this.flow=0;setG(noiseG,0);this.reveal=0;tone(880,.2,.03)},
 judge(){let n=0,w=0,sym=0,sn=0,cx=0,cy=0;for(let j=0;j<FG;j+=2)for(let i=0;i<FG;i+=2){if(!FM[j*FG+i])continue;n++;const v=FD[j*FG+i]>.5;if(v){w++;cx+=i;cy+=j}if(i<FR){const m=FD[j*FG+(FG-1-i)]>.5;if(v||m){sn++;if(v===m)sym++}}}
  const ratio=w/n,s=sn?sym/sn:0;cx=w?cx/w-FR:0;cy=w?cy/w-FR:0;const cen=clamp(1-Math.hypot(cx,cy)/(FR*.4),0,1);
  if(ratio<.05)return{name:'ما بانت',score:.15};if(ratio>.82)return{name:'بيضا كلها',score:.35};const sc=clamp(s*.55+cen*.3+(ratio>.15&&ratio<.65?.15:0),0,1);return{name:sc>.8?'رسمة مرتبة':sc>.6?'حلوة':'فن حر',score:sc}},
 draw(){bg();renderArt(300,this.base,this.mix);

  const G=this.geo(),{cx,cy,R,k,rl,sy}=G;
  lowres(()=>{drawCupPersp(cx,cy,R,k);drawLiquidPersp(cx,sy,rl,k,this.fill<.02)});
  // pitcher
  const ex=this.ex??cx,ey=this.ey??sy,h=this.h??1,lift=50+h*150,tilt=.25+this.flow*.75,spx=ex-8,spy=ey-lift;
  if(this.flow>.05){g.strokeStyle='rgba(250,246,238,.97)';g.lineWidth=3+this.flow*6-h*2;g.lineCap='round';g.beginPath();g.moveTo(spx,spy);g.quadraticCurveTo(ex-4,ey-lift*.35,ex,ey);g.stroke();if(this.onCup)circ(ex,ey,4+this.flow*5,'rgba(250,246,238,.9)')}
  lowres(()=>drawMilkPitcher(spx,spy,tilt,1-this.fill*.8),1/3);
  // lever
  const l=this.lev;g.save();rr(l.x,l.y,l.w,l.h,38);g.fillStyle='rgba(20,12,8,.7)';g.fill();g.strokeStyle='#6b4426';g.lineWidth=2;g.stroke();
  const fh=(l.h-16)*this.lever;rr(l.x+8,l.y+l.h-8-fh,l.w-16,fh,30);g.fillStyle='rgba(250,246,238,.85)';g.fill();
  const hy=l.y+l.h-8-fh;circ(l.x+l.w/2,clamp(hy,l.y+30,l.y+l.h-30),30,'#2c4aa0');g.strokeStyle='#fff';g.lineWidth=3;g.beginPath();g.arc(l.x+l.w/2,clamp(hy,l.y+30,l.y+l.h-30),12,Math.PI,0);g.stroke();g.restore();
  label('صب',l.x+l.w/2,l.y-20,18,'#e8d9c2');label('وقّف',l.x+l.w/2,l.y+l.h+22,16,'#b9a48d');
  meter(1150,170,360,this.fill,[.92,1],this.fill<.3?'يخلط':'امتلاء');meter(1210,170,360,this.hh,[0,.3],'الارتفاع','#9fc6ff');if(this.reveal>.2)label(this.judge().name,640,60,36,'#ffd08a')}};
// ================= v8 SHARED: logo, cups (side view) =================
const LOGO=new Image();LOGO.src='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAA2CAYAAACm9ZtyAAACZUlEQVR4Xu2YPUjDUBDH0yIODiLi1MFVBGe72M1JiqBrxbGT6CLSSdGpiIvFqaPYwaVKcVNcdKmDkyCuDp2kOHVwsHLBV5PLu/fuXpIK4g9Km5B397+P3GuSebyseUkxm5/vP7cfMhJ7WcnFJlycA84CwGES4p0E4Ghdo3fKwEyn0f+82PKdwm98LM1KhtuE4Agbz64ceyBGETx+yZVYzThiU6xzzEGtswkx9oDJuSn6ICYbgLYEUzcnoXSvtrqcoCM0lydD594WNyJlsZYAnOfGR50EwFosItJH+ASOHji/booF6NbobIcyoLtA4SICUOVTmQAfwVKEBOhq5LUOxPd2kLv2lVfIF/W2Pe9HwHv9SOxov7Tm+9prnFlLhO1PlLf9hrSO4sO5MT8CDDh/7fb8jxISBNbAWhuDEihFWjajZYCobRkAm4V80c8sZX8wB+6rVWMJTjsffj05QPTrOfOtu1Cp8EqQNn4GdNFLIrZBZQSykLldmiZTv/PUs9lmYWpG9nacFpG9wDQNkwAPu4gA7TRMEesgSpt/AWQGyt/jV31L4a7/9dvw13uA/E8YTH29tmv8j6+7FpeOsqEVAIuDC4LH2JnpWmXD1EdOJbBlRALZhFQJTNGYoESL7gKcbgUllgNbAOU8LmwBaeHUhEkyNAHUaB6aAIq/IcB1NgCJZCDOZIwlAEfukgmWABfDXEK7oXTaQeptW7GtPJHtmBMtdY06j7dyUzbEo1jnBCPZnIzbMU4fx7kUsgmp2lHnXRGXIGlYt2GaxBYQ92ma/aISA0/Ryrl6+SgRo57CY/cAfvMp5QufplqoHmf3JgAAAABJRU5ErkJggg==';
function phaseDone(score,txt){O.res.push({step:D.steps[stepI],score:clamp(score,0,1),txt});stepI++;setSteps();if(stepI>=D.steps.length){O.ready=true;go(SC.present);return true}return false}
function kraftG(x0,x1){const gr=g.createLinearGradient(x0,0,x1,0);gr.addColorStop(0,'#8a6a4f');gr.addColorStop(.18,'#b99271');gr.addColorStop(.38,'#dcb995');gr.addColorStop(.55,'#cfa985');gr.addColorStop(.85,'#a58063');gr.addColorStop(1,'#7c5e45');return gr}
function drawLogo(cx,cy,m=1,a=1){if(!LOGO.complete)return;g.save();g.imageSmoothingEnabled=false;g.globalAlpha=a;const w=96*m,h=162*m;g.drawImage(LOGO,cx-w/2,cy-h/2,w,h);g.restore()}
// surface fill of a top ellipse: col = 'rgb' string | {art:canvas} | {green}
function fillTop(cx,ty,rx,k,surf){g.save();g.translate(cx,ty);g.scale(1,k);g.beginPath();g.arc(0,0,rx,0,7);g.clip();
 if(surf&&surf.art){g.fillStyle='#6a3a1c';g.fillRect(-rx,-rx,rx*2,rx*2);g.drawImage(surf.art,-rx,-rx,rx*2,rx*2)}else{g.fillStyle=surf||'#3a2012';g.fillRect(-rx,-rx,rx*2,rx*2);g.fillStyle='rgba(255,255,255,.08)';g.beginPath();g.ellipse(-rx*.3,-rx*.35,rx*.4,rx*.18,-.3,0,7);g.fill()}
 g.restore()}
function paperCup(cx,by,h,wt,wb,o={}){const k=o.k??.22,top=by-h,rt=wt/2,rb=wb/2;
 g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(cx+12,by+4,rb+26,(rb+26)*k*.7,0,0,7);g.fill();
 g.save();g.beginPath();g.moveTo(cx-rt,top);g.lineTo(cx-rb,by);g.ellipse(cx,by,rb,rb*k,0,Math.PI,0,true);g.lineTo(cx+rt,top);g.closePath();g.fillStyle=kraftG(cx-rt,cx+rt);g.fill();g.clip();
 g.fillStyle='rgba(60,40,25,.25)';g.fillRect(cx-rt,by-14,wt,30);g.fillStyle='rgba(90,64,44,.35)';g.fillRect(cx+rt*.55,top,3,h);
 if(o.logo!==false)drawLogo(cx,top+h*(o.ly??.5),o.m||1,.95);g.restore();
 // rim
 g.save();g.translate(cx,top);g.scale(1,k);circ(0,0,rt+6,'#a9876a');circ(0,0,rt+3,'#e9cfae');g.strokeStyle='#f6e2c6';g.lineWidth=4;g.beginPath();g.arc(0,0,rt+2,Math.PI*1.08,Math.PI*1.6);g.stroke();circ(0,0,rt-3,'#7a5a42');g.restore();
 if(o.surf!==undefined)fillTop(cx,top+(o.drop??6),rt-7,k,o.surf)}
function clearCup(cx,by,h,wt,wb,o={}){const k=o.k??.22,top=by-h,rt=wt/2,rb=wb/2,T=performance.now()/1000;const xl=y=>cx-lerp(rb,rt,(by-y)/h),xr=y=>cx+lerp(rb,rt,(by-y)/h);
 g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(cx+12,by+4,rb+24,(rb+24)*k*.7,0,0,7);g.fill();
 // back wall + back rim
 g.fillStyle='rgba(205,228,242,.13)';g.beginPath();g.moveTo(xl(top),top);g.lineTo(xl(by),by);g.lineTo(xr(by),by);g.lineTo(xr(top),top);g.fill();
 g.save();g.translate(cx,top);g.scale(1,k);g.strokeStyle='rgba(235,245,255,.45)';g.lineWidth=4;g.beginPath();g.arc(0,0,rt,Math.PI,0);g.stroke();g.restore();
 // liquid
 const lv=o.level||0,sy=by-10-(h-22)*lv;if(lv>0){g.save();g.beginPath();g.moveTo(xl(sy)+4,sy);g.lineTo(xr(sy)-4,sy);g.lineTo(xr(by-10)-4,by-10);g.ellipse(cx,by-10,lerp(rb,rt,10/h)-4,(rb-4)*k,0,0,Math.PI);g.lineTo(xl(sy)+4,sy);g.closePath();g.clip();
  if(o.grad)g.fillStyle=o.grad(sy,by-10);else g.fillStyle=o.col||'rgba(60,30,15,.9)';g.fillRect(cx-rt-10,sy-4,wt+20,by-sy+20);
  if(o.plume)o.plume(sy);g.restore();
  fillTop(cx,sy,(xr(sy)-xl(sy))/2-4,k,o.topCol||o.col)}
 // ice
 if(o.cubes)for(const c of o.cubes)iceCube(c.x,c.y,c.s,c.r,c.y>sy&&lv>0);
 if(o.after)o.after(sy);
 // front wall details
 g.strokeStyle='rgba(215,232,245,.85)';g.lineWidth=4;g.beginPath();g.moveTo(xl(top),top);g.lineTo(xl(by),by);g.moveTo(xr(top),top);g.lineTo(xr(by),by);g.stroke();
 g.fillStyle='rgba(255,255,255,.42)';g.beginPath();g.moveTo(xl(top)+16,top+24);g.lineTo(xl(top)+30,top+24);g.lineTo(xl(by)+30,by-30);g.lineTo(xl(by)+18,by-30);g.fill();
 g.fillStyle='rgba(255,255,255,.18)';g.beginPath();g.moveTo(xr(top)-30,top+30);g.lineTo(xr(top)-24,top+30);g.lineTo(xr(by)-22,by-40);g.lineTo(xr(by)-28,by-40);g.fill();
 for(let q=1;q<=3;q++){const y=top+q*12;g.strokeStyle='rgba(235,245,255,.28)';g.lineWidth=2;g.save();g.translate(cx,y);g.scale(1,k);g.beginPath();g.arc(0,0,(xr(y)-xl(y))/2,0,Math.PI);g.stroke();g.restore()}
 g.save();g.translate(cx,by-6);g.scale(1,k);g.fillStyle='rgba(225,240,250,.3)';g.beginPath();g.arc(0,0,rb,0,Math.PI);g.fill();g.restore();
 g.save();g.translate(cx,top);g.scale(1,k);g.strokeStyle='rgba(245,250,255,.95)';g.lineWidth=6;g.beginPath();g.arc(0,0,rt,0,Math.PI);g.stroke();g.strokeStyle='rgba(180,200,215,.6)';g.lineWidth=2;g.beginPath();g.arc(0,0,rt+4,0,Math.PI);g.stroke();g.restore();
 if(o.logo!==false)drawLogo(cx,top+h*.5,o.m||1,.55);
 if(o.drops){for(let i=0;i<46;i++){const yy=top+30+((i*53)%(h-60)),fx=((i*37)%100)/100,x=lerp(xl(yy)+10,xr(yy)-10,fx);const dr=(i%7===0)?((T*14+i*9)%(by-yy)):0;g.fillStyle='rgba(255,255,255,.5)';g.fillRect(x,yy+dr,4,5);g.fillStyle='rgba(120,150,170,.35)';g.fillRect(x,yy+dr+5,4,2)}}}
function iceCube(x,y,s,r,inLiq){g.save();g.translate(x,y);g.rotate(r);g.fillStyle=inLiq?'rgba(255,255,255,.28)':'rgba(232,244,252,.62)';rr(-s/2,-s/2,s,s,s*.18);g.fill();g.strokeStyle=inLiq?'rgba(255,255,255,.55)':'rgba(255,255,255,.95)';g.lineWidth=3;g.stroke();
 g.fillStyle='rgba(255,255,255,.75)';g.fillRect(-s/2+6,-s/2+6,s*.36,6);g.fillRect(-s/2+6,-s/2+6,6,s*.28);g.fillStyle='rgba(150,180,200,.35)';g.fillRect(s/2-12,-s/2+10,5,s-20);g.restore()}
function demitasse(cx,by,o={}){const k=.24;
 // saucer
 g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(cx+12,by+8,150,150*k*.8,0,0,7);g.fill();
 g.save();g.translate(cx,by);g.scale(1,k);circ(0,0,140,'#cfc9be');circ(0,-8,136,'#f4f1ea');circ(0,-6,70,'#e2ddd3');g.strokeStyle='#ffffff';g.lineWidth=6;g.beginPath();g.arc(0,-8,128,Math.PI*1.1,Math.PI*1.7);g.stroke();g.restore();
 // spoon
 g.save();g.translate(cx+96,by+6);g.rotate(-.35);g.fillStyle='#9aa1aa';rr(-4,-4,92,8,4);g.fill();g.fillStyle='#d9dde2';rr(-2,-3,88,3,2);g.fill();g.fillStyle='#b5bbc3';g.beginPath();g.ellipse(-14,0,18,10,0,0,7);g.fill();g.fillStyle='#eef1f4';g.beginPath();g.ellipse(-16,-2,10,5,0,0,7);g.fill();g.restore();
 // cup
 const h=104,rt=72,rb=46,top=by-16-h;g.fillStyle='#e7e2d8';g.beginPath();g.moveTo(cx-rt,top);g.bezierCurveTo(cx-rt,top+h*.75,cx-rb-14,top+h,cx-rb,top+h);g.lineTo(cx+rb,top+h);g.bezierCurveTo(cx+rb+14,top+h,cx+rt,top+h*.75,cx+rt,top);g.closePath();
 const cg=g.createLinearGradient(cx-rt,0,cx+rt,0);cg.addColorStop(0,'#bdb6aa');cg.addColorStop(.35,'#fbfaf6');cg.addColorStop(.7,'#ece8e0');cg.addColorStop(1,'#b3ac9f');g.fillStyle=cg;g.fill();
 g.strokeStyle='#ece8e0';g.lineWidth=14;g.beginPath();g.moveTo(cx+rt-6,top+24);g.bezierCurveTo(cx+rt+46,top+14,cx+rt+46,top+78,cx+rt-14,top+76);g.stroke();g.strokeStyle='#c9c2b5';g.lineWidth=4;g.stroke();
 g.fillStyle='#3a2417';g.fillRect(cx-30,top+h*.45,60,4);
 g.save();g.translate(cx,top);g.scale(1,k);circ(0,0,rt+3,'#d9d3c7');circ(0,0,rt,'#fbfaf6');circ(0,0,rt-6,'#d8d1c3');g.restore();
 if(o.fill>0)fillTop(cx,top+lerp(40,8,clamp(o.fill,0,1)),rt-10,k,o.crema||'#9a5a28')}
// ---------- presentation (side view on the counter) ----------
function presentBG(T){cafeWall();
 // lamp
 g.fillStyle='#2a2522';g.fillRect(842,0,6,90);g.fillStyle='#3a332e';g.beginPath();g.moveTo(800,90);g.lineTo(890,90);g.lineTo(870,60);g.lineTo(820,60);g.fill();circ(845,96,10,'#ffe2a8');
 circ(760,300,560,radial(760,240,10,560,[[0,'rgba(255,190,110,.22)'],[1,'rgba(255,190,110,0)']]));
 // counter
 const ct=g.createLinearGradient(0,520,0,620);ct.addColorStop(0,'#6a4529');ct.addColorStop(1,'#8a5c37');g.fillStyle=ct;g.fillRect(0,520,W,100);
 g.fillStyle='rgba(40,24,12,.35)';for(let i=0;i<9;i++)g.fillRect(0,532+i*10+(i%2)*3,W,2);
 g.fillStyle='#4a2e19';g.fillRect(0,620,W,100);g.fillStyle='#a8743f';g.fillRect(0,614,W,8);g.fillStyle='rgba(0,0,0,.3)';g.fillRect(0,622,W,8)}
SC.present={enter(){this.t=0;this.bub=[];this.pops=[];this.served=false;this.z=0;quiet();
  say('تم تحضير '+D.name+' ✓ قدّمه للزبون.');note('التقديم');nextBtn('قدّمه للزبون',()=>this.serve())},
 serve(){if(this.served)return;this.served=true;O.served=true;tone(880,.15,.05);setTimeout(()=>tone(1175,.2,.04),120);const avg=O.res.reduce((a,r)=>a+r.score,0)/O.res.length;O.avg=avg;
  O.line=avg>.82?'(يبتسم) يا سلام... من زمان ما شربت شي بهالطعم.':avg>.6?'حلو، تسلم يدك.':avg>.4?'مممم... مشكور.':'(يحط الكوب على جنب) ...';say('');note('');setSteps();setTimeout(finish,900)},
 kind(){if(D.id==='espresso'&&!D.iced)return'demi';if(D.iced)return D.cup==='paper'?'paperIce':'clear';return'paper'},
 surf(){if(O.artImg&&(D.steps.includes('pour')))return{art:O.artImg};if(D.id==='matcha')return'#7ea83e';if(D.id==='americano')return'#3a1d0e';if(D.id==='v60')return'#5a2c12';return'#7a4422'},
 update(dt){this.t+=dt;this.z=Math.min(1,this.z+dt*.9);const k=this.kind(),rate=k==='demi'?3:k==='paper'?(this.surf().art?1.2:3):k==='clear'?(D.id==='karkade'||D.id==='americano'?7:3):6;
  if(Math.random()<dt*rate)this.bub.push({a:rnd(0,7),r:rnd(.1,.85),s:0,m:rnd(3,8),t:0});
  for(const b of this.bub){b.t+=dt;b.s=Math.min(b.m,b.s+dt*6)}const pop=this.bub.filter(b=>b.t>rnd(1.2,3.5));for(const b of pop){for(let q=0;q<6;q++)this.pops.push({a:b.a,r:b.r,q:q*1.05,t:0,m:b.m});if(Math.random()<.5)tick(.008)}
  this.bub=this.bub.filter(b=>!pop.includes(b));for(const p of this.pops)p.t+=dt;this.pops=this.pops.filter(p=>p.t<.35)},
 bubbles(cx,ty,rx,k,col){if(!(this.kind()==='paper'&&this.surf().art)){for(let i=0;i<90;i++){const a=i*2.399+Math.sin(this.t*.4+i)*.04,r=(i%4===0?.35+((i*13)%40)/100:.74+((i*37)%24)/100)*rx,sz=2+(i%3);g.fillStyle=col;g.globalAlpha=.55;g.fillRect(cx+Math.cos(a)*r,ty+Math.sin(a)*r*k,sz+2,sz);g.globalAlpha=1}for(const b of this.bub)for(let q=0;q<7;q++){g.fillStyle=col;g.fillRect(cx+Math.cos(b.a)*b.r*rx+Math.cos(q*.9)*(b.s+3),ty+Math.sin(b.a)*b.r*rx*k+Math.sin(q*.9)*(b.s+3)*k*2,3,2)}}for(const b of this.bub){const x=cx+Math.cos(b.a)*b.r*rx,y=ty+Math.sin(b.a)*b.r*rx*k;g.strokeStyle=col;g.lineWidth=2;g.beginPath();g.arc(x,y,b.s,0,7);g.stroke();g.fillStyle='rgba(255,255,255,.6)';g.fillRect(x-b.s*.5,y-b.s*.6,2,2)}
  for(const p of this.pops){const x=cx+Math.cos(p.a)*p.r*rx+Math.cos(p.q)*p.m*(1+p.t*8),y=ty+Math.sin(p.a)*p.r*rx*k+Math.sin(p.q)*p.m*k*(1+p.t*8);g.fillStyle=`rgba(255,240,220,${1-p.t/.35})`;g.fillRect(x,y,2,2)}},
 steam(cx,ty){const T=this.t;for(let k=0;k<4;k++){const q=(T*.35+k/4)%1;g.fillStyle=`rgba(255,255,255,${.14*(1-q)*Math.min(1,q*4)})`;for(let j=0;j<7;j++)g.fillRect(cx-60+k*40+Math.sin(q*5+j*.7+k)*14,ty-20-q*170-j*8,8,8)}},
 draw(){const T=this.t,e=1-Math.pow(1-this.z,3),s=lerp(1.12,1,e);MAING.save();MAING.translate(640,560);MAING.scale(s,s);MAING.translate(-640,-560);
  lowres(()=>{presentBG(T);const k=this.kind(),cx=640,by=590;
   if(k==='demi'){demitasse(cx,by,{fill:1,crema:'#a7652e'});const top=by-16-104;this.bubbles(cx,top+8,62,.24,'rgba(235,190,140,.8)');this.steam(cx,top)}
   else if(k==='paper'){const h=300,wt=236,sf=this.surf(),kk=sf.art?.38:.24;paperCup(cx,by,h,wt,170,{surf:sf,m:1,k:kk});const ty=by-h+6;this.bubbles(cx,ty,wt/2-10,kk,'rgba(255,245,230,.75)');this.steam(cx,by-h)}
   else if(k==='paperIce'){const h=300,wt=236;paperCup(cx,by,h,wt,170,{surf:'#3a1a0b',m:1});const ty=by-h+6;g.save();g.translate(cx,ty);g.scale(1,.22);g.beginPath();g.arc(0,0,wt/2-10,0,7);g.clip();g.restore();
    for(let i=0;i<5;i++){iceCube(cx-70+i*36,ty-4+Math.sin(T*1.5+i)*2+(i%2)*6,38,i*.6+.2,false)}this.bubbles(cx,ty,wt/2-12,.22,'rgba(230,190,150,.8)')}
   else{const L=O.glass.layers,col=glassMix(),h=330,wt=250;const cubes=[];const n=D.ice||7;for(let i=0;i<n;i++){cubes.push({x:cx-60+(i%3)*60+((i/3|0)%2)*14,y:by-50-(i/3|0)*54+Math.sin(T*1.2+i)*1.5,s:56,r:i*.7})}
    clearCup(cx,by,h,wt,180,{level:.82,cubes,drops:true,col:`rgba(${col.join(',')},.9)`,topCol:D.id==='karkade'?'#e88aa0':`rgb(${col.map(v=>Math.min(255,v+25)).join(',')})`,
     grad:(sy,bt)=>{if(L.length<2)return`rgba(${col.join(',')},.9)`;const gr=g.createLinearGradient(0,bt,0,sy);let acc=0,tot=L.reduce((a,l)=>a+l.amt,0);L.forEach((l,i)=>{const f0=acc/tot,f1=(acc+l.amt)/tot,sp=i?Math.max(.22,(f1-f0)*1.4):0;gr.addColorStop(clamp(f0-sp*.6,0,1),`rgba(${l.col.join(',')},.92)`.replace(/^/,''));gr.addColorStop(clamp(f1,0,1),`rgba(${l.col.join(',')},.92)`);acc+=l.amt});return gr}});
    const sy=by-10-(h-22)*.82;this.bubbles(cx,sy,(wt/2)*.9,.22,D.id==='karkade'?'rgba(255,200,215,.85)':'rgba(255,240,225,.7)');
    const la=clamp((T-.6)/.5,0,1),ly=by-h-(1-la)*(1-la)*240;if(la>0){g.save();g.globalAlpha=la;g.fillStyle='rgba(232,244,252,.55)';g.fillRect(cx-wt/2-8,ly-2,wt+16,12);g.translate(cx,ly);g.scale(1,.22);g.fillStyle='rgba(225,240,250,.4)';g.beginPath();g.arc(0,0,wt/2+8,0,7);g.fill();g.strokeStyle='rgba(250,253,255,.95)';g.lineWidth=7;g.stroke();g.strokeStyle='rgba(200,220,235,.75)';g.lineWidth=3;g.beginPath();g.arc(0,-8,wt/2-22,0,7);g.stroke();g.restore()}
    const sa=clamp((T-1.2)/.5,0,1);if(sa>0){const off=-(1-sa)*(1-sa)*260,x0=cx+26,y0=by-50+off,x1=cx+84,y1=by-h-170+off,tl=clamp((y0-ly)/(y0-y1),0,1),px=t=>lerp(x0,x1,t),py=t=>lerp(y0,y1,t);g.lineCap='butt';
     g.strokeStyle='rgba(20,20,24,.4)';g.lineWidth=14;g.beginPath();g.moveTo(px(0),py(0));g.lineTo(px(tl),py(tl));g.stroke();
     g.strokeStyle='#1c1c20';g.beginPath();g.moveTo(px(tl),py(tl));g.lineTo(px(1),py(1));g.stroke();g.strokeStyle='rgba(255,255,255,.25)';g.lineWidth=3;g.beginPath();g.moveTo(px(tl)-4,py(tl));g.lineTo(px(1)-4,py(1));g.stroke();
     const w0=lerp(tl,1,.45);g.strokeStyle='#f4f1ea';g.lineWidth=20;g.beginPath();g.moveTo(px(w0),py(w0));g.lineTo(px(1.07),py(1.07));g.stroke();g.strokeStyle='#d9d3c6';g.lineWidth=2;for(let q=0;q<5;q++){const t=lerp(w0,1.05,q/5+.08);g.beginPath();g.moveTo(px(t)-9,py(t)-2);g.lineTo(px(t)+9,py(t)+3);g.stroke()}g.fillStyle='#e6e0d3';g.fillRect(px(w0)-11,py(w0)-3,22,6)}}
  },1/3);MAING.restore();
  if(this.served){g.save();const x=890,y=100,w=360,h=96+O.res.length*38;g.fillStyle='rgba(20,12,8,.86)';rr(x,y,w,h,16);g.fill();g.strokeStyle='#7a4a2a';g.lineWidth=2;g.stroke();
   label(D.name+'  '+'★'.repeat(Math.round(O.avg*5))+'☆'.repeat(5-Math.round(O.avg*5)),x+w/2,y+40,24,'#ffb35c');
   O.res.forEach((r,i)=>{const yy=y+84+i*38;label(STEPN[r.step],x+w-20,yy,17,'#e8d9c2','right');label(r.txt,x+w/2-10,yy,14,'#b9a48d');label('★'.repeat(Math.round(r.score*3))+'☆'.repeat(3-Math.round(r.score*3)),x+44,yy,16,'#ffb35c')});g.restore()}}};

// ================= v8 COLD: ice scoop physics, real jug pouring, karkade shaker =================
const LIQ={milk:[244,240,231],water:[205,226,236],shot:[58,28,13],matcha:[104,146,52],hib:[160,18,48]};
function glassMix(){const L=O.glass.layers;let t=0,c=[0,0,0];for(const l of L){t+=l.amt;for(let k=0;k<3;k++)c[k]+=l.col[k]*l.amt}return t?c.map(v=>v/t|0):[200,225,235]}
function liqTotal(L=O.glass.layers){return L.reduce((a,l)=>a+l.amt,0)}
function addLiq(L,kind,col,amt){const top=L[L.length-1];if(top&&top.kind===kind){top.amt+=amt;top.t=performance.now()/1000}else L.push({kind,col,amt,t:performance.now()/1000,t0:performance.now()/1000})}
const CTN={cup:{cx:560,by:640,h:320,wt:250,wb:182,cap:430},shaker:{cx:560,by:640,h:350,wt:206,wb:156,cap:520}};
const ctX=(c,y,s)=>c.cx+s*lerp(c.wb/2,c.wt/2,(c.by-y)/c.h);
function layersGrad(L,sy,bt,al=.93){const tot=liqTotal(L);if(!L.length)return'rgba(0,0,0,0)';if(L.length<2)return`rgba(${L[0].col.join(',')},${L[0].kind==='water'?.5:al})`;const tN=performance.now()/1000,gr=g.createLinearGradient(0,bt,0,sy);let acc=0;
 L.forEach((l,i)=>{const f0=acc/tot,f1=(acc+l.amt)/tot,sp=Math.min(.2,.03+(tN-l.t0)*.012),c=`rgba(${l.col.join(',')},${l.kind==='water'?.5:al})`;gr.addColorStop(clamp(f0+(i?sp:0),0,1),c);gr.addColorStop(clamp(f1-(i<L.length-1?sp*.3:0),0,1),c);acc+=l.amt});return gr}
function plumeFn(L,c){return sy=>{const top=L[L.length-1],tN=performance.now()/1000;if(!top||L.length<2||top.kind==='water'||top.kind==='milk')return;const age=tN-top.t0;for(let k=0;k<8;k++){const x0=c.cx-100+k*28,len=Math.min(c.h-30,(age*70+((k*37)%50)))*clamp(1-age/16,.12,1);g.fillStyle=`rgba(${top.col.join(',')},.55)`;for(let yy=0;yy<len;yy+=6){const w=12-yy/len*8;g.fillRect(x0+Math.sin(yy*.05+tN*1.4+k)*16-w/2,sy+yy,w,6)}}}}
// ---- ice physics
function iceStep(cubes,c,dt){const fl=c.by-14;for(let it=0;it<3;it++){const h=dt/3;
  for(const q of cubes){q.vy+=1900*h;q.x+=q.vx*h;q.y+=q.vy*h;q.r+=q.va*h;q.va*=.9;if(Math.abs(q.va)<.5)q.va=0;const rad=q.s*.47;
   if(q.out)continue;const lx=ctX(c,q.y,-1)+rad+4,rx=ctX(c,q.y,1)-rad-4;if(q.x<lx){q.x=lx;q.vx=Math.abs(q.vx)*.3}if(q.x>rx){q.x=rx;q.vx=-Math.abs(q.vx)*.3}
   if(q.y>fl-rad){q.y=fl-rad;if(q.vy>320){tone(1300+rnd(-300,300),.04,.035,'triangle');tick(.03)}q.vy=Math.abs(q.vy)<90?0:-q.vy*.22;q.vx*=.8;q.va*=.5}}
  for(let i=0;i<cubes.length;i++)for(let j=i+1;j<cubes.length;j++){const a=cubes[i],b=cubes[j];if(a.out||b.out)continue;const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,m=(a.s+b.s)*.44;if(d<m){const nx=dx/d,ny=dy/d,p=(m-d)/2;a.x-=nx*p;a.y-=ny*p;b.x+=nx*p;b.y+=ny*p;const rv=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;if(rv<0){const im=-rv*.6;a.vx-=nx*im;a.vy-=ny*im;b.vx+=nx*im;b.vy+=ny*im;if(-rv>350)tone(1700+rnd(-400,400),.03,.025,'triangle')}}}}
 for(const q of cubes)if(q.out&&q.y>700)q.gone=true}
// ---- glass jug drawn with spout at (0,0); body to the right; liquid stays level
const VES={milk:{w:220,h:290,col:LIQ.milk,cap:900,name:'جق الحليب'},water:{w:210,h:280,col:LIQ.water,cap:900,name:'جق الماي'},shot:{w:84,h:104,col:LIQ.shot,cap:60,name:'الشوت'},matcha:{w:120,h:150,col:LIQ.matcha,cap:160,name:'الماتشا'},hib:{w:250,h:320,col:LIQ.hib,cap:1200,name:'جق الكركديه'},shaker:{w:200,h:300,col:LIQ.hib,cap:520,name:'الشيكر'}};
function vesThr(v,t,fill){const n=[-Math.sin(t),Math.cos(t)],pts=[];for(let i=0;i<14;i++)for(let j=0;j<14;j++){const x=14+(i+.5)/14*v.w,y=(j+.5)/14*v.h;pts.push(x*n[0]+y*n[1])}pts.sort((a,b)=>b-a);const idx=clamp(Math.floor(fill*pts.length),1,pts.length);return pts[idx-1]}
function drawVes(kind,x,y,t,fill,o={}){const v=VES[kind],n=[-Math.sin(t),Math.cos(t)],thr=vesThr(v,t,fill);g.save();g.translate(x,y);g.rotate(-t);
 const body=()=>{g.beginPath();g.moveTo(0,0);g.lineTo(14,-6);g.lineTo(v.w+14,-6);g.lineTo(v.w+14,v.h-14);g.quadraticCurveTo(v.w+14,v.h,v.w,v.h);g.lineTo(28,v.h);g.quadraticCurveTo(14,v.h,14,v.h-14);g.lineTo(14,18);g.closePath()};
 g.fillStyle='rgba(205,228,242,.16)';body();g.fill();
 if(fill>0){g.save();body();g.clip();const c=[n[0]*thr,n[1]*thr],u=[Math.cos(t),Math.sin(t)],L=900;g.beginPath();g.moveTo(c[0]+u[0]*L,c[1]+u[1]*L);g.lineTo(c[0]-u[0]*L,c[1]-u[1]*L);g.lineTo(c[0]-u[0]*L+n[0]*L,c[1]-u[1]*L+n[1]*L);g.lineTo(c[0]+u[0]*L+n[0]*L,c[1]+u[1]*L+n[1]*L);g.closePath();
  g.fillStyle=`rgba(${(o.col||v.col).join(',')},${kind==='water'?.55:.95})`;g.fill();g.strokeStyle='rgba(255,255,255,.45)';g.lineWidth=4;g.beginPath();g.moveTo(c[0]+u[0]*L,c[1]+u[1]*L);g.lineTo(c[0]-u[0]*L,c[1]-u[1]*L);g.stroke();
  if(o.cubes)for(let i=0;i<o.cubes;i++)iceCube(40+(i%3)*44,v.h-34-(i/3|0)*40,36,i*.7,true);g.restore()}
 body();g.strokeStyle='rgba(225,240,250,.92)';g.lineWidth=5;g.stroke();g.fillStyle='rgba(255,255,255,.4)';g.fillRect(26,16,12,v.h-44);g.fillStyle='rgba(255,255,255,.18)';g.fillRect(v.w-6,24,6,v.h-60);
 if(kind!=='shot'){g.strokeStyle='rgba(225,240,250,.9)';g.lineWidth=14;g.beginPath();g.moveTo(v.w+14,30);g.bezierCurveTo(v.w+90,30,v.w+90,v.h*.7,v.w+14,v.h*.72);g.stroke();g.strokeStyle='rgba(160,185,200,.5)';g.lineWidth=4;g.stroke()}
 if(kind==='hib'){g.fillStyle='#f3e6cf';rr(40,v.h*.38,v.w-50,54,6);g.fill();g.fillStyle='#7a0f22';g.fillRect(48,v.h*.38+8,v.w-66,6);}
 g.restore();return thr}
SC.cold={enter(){const k=this.k=D.steps[stepI];this.vk=null;this.goal=0;this.drop=0;this.endT=undefined;this.t=0;this.fin=false;this.spill=0;this.add=0;this.parts=[];this.splash=[];this.grab=false;this.tilt=0;this.flowAvg=0;this.fn=0;this.scoop=null;this.shk=0;this.lastDir=0;this.sy=0;
  this.box=(k==='kice'||k==='kpour')?CTN.shaker:CTN.cup;if(k==='kice'||k==='kpour'){O.shk=O.shk||{L:[],cubes:[]}}
  this.L=(k==='kice'||k==='kpour')?O.shk.L:O.glass.layers;this.cubes=(k==='kice'||k==='kpour')?O.shk.cubes:O.glass.cubes;
  if(k==='ice'||k==='kice'){say(`اضغط على سطل الثلج عشان تغرف، واسحب الغرّافة فوق ${k==='kice'?'الشيكر':'الكوب'} وفكّها. عبّه لين خط الثلج.`);note(STEPN[k]);return}
  if(k==='kshake'){this.shy=330;this.frost=0;say('سكّر الشيكر ورجّه: اضغط وحرّك لفوق وتحت بسرعة. ١٢ إلى ٢٠ رجّة.');note('الرج');return}
  const map={cmilk:['milk',D.cm],cwater:['water',D.cw],addshot:['shot',0],addmatcha:['matcha',0],kpour:['hib',200],kserve:['shaker',0]};const [vk,goal]=map[k];this.vk=vk;this.goal=goal;
  this.amt=vk==='shot'?(O.yield||36):vk==='matcha'?((O.mw||60)+2):vk==='shaker'?liqTotal(O.shk?O.shk.L:[])||200:VES[vk].cap*.8;this.left=this.amt;this.rx=this.box.cx+this.box.wt/2+170;this.ry=this.box.by-VES[vk].h;this.vx=this.rx;this.vy=this.ry;this.iceN=vk==='shaker'?((O.shk&&O.shk.cubes.length)||7):0;this.iceOut=0;this.stop=false;
  say(`اضغط على ${VES[vk].name} واسحب لتحت عشان تميّله، وكل ما سحبت أكثر يصب أسرع. حرّكه يمين ويسار عشان توجّه الصب.`+(goal?` المطلوب ${goal} جرام.`:''));note(STEPN[k])},
 down(){const k=this.k;if(k==='ice'||k==='kice'){if(P.x<330&&P.y>430){const n=4+(Math.random()<.5?1:0);this.scoop={n};scrapeSet(.08);setTimeout(()=>scrapeSet(0),180);tone(700,.05,.03,'triangle')}return}
  if(k==='kshake'){this.grab=true;return}const v=VES[this.vk];if(P.x<this.vx-30||P.x>this.vx+v.w+110||P.y<this.vy-40||P.y>this.vy+v.h+30){say('اضغط على '+v.name+' نفسه عشان تشيله.');return}this.grab=true;this.gy=P.y;this.gx=P.x-(this.box.cx+this.box.wt/2-44);tone(260,.06,.03,'triangle')},
 move(){},
 up(){const k=this.k;if(this.scoop){const c=this.box,inn=Math.abs(P.x-c.cx)<c.wt/2-10&&P.y<c.by-c.h+60;for(let i=0;i<this.scoop.n;i++)this.cubes.push({x:P.x-40+i*16+rnd(-6,6),y:P.y-20-i*6,vx:rnd(-60,60)+(inn?0:0),vy:rnd(-80,20),r:rnd(0,1),va:rnd(-3,3),s:rnd(50,58),out:!inn});tone(500,.06,.04,'triangle');this.scoop=null;
   if(this.cubes.filter(q=>!q.out).length>=2&&$('next').hidden)nextBtn('خلاص',()=>this.finish());return}
  if(k==='kshake'){this.grab=false;if(this.shk>=6&&$('next').hidden)nextBtn('خلاص',()=>this.finish());return}
  this.grab=false;if(this.goal&&!this.stop&&this.add>3)say('كمّل الصب، باقي '+Math.round(this.goal-this.add)+' جرام.')},
 finish(){if(this.fin)return;this.fin=true;quiet();$('next').hidden=true;const k=this.k;
  if(k==='ice'||k==='kice'){const n=this.cubes.filter(q=>!q.out).length,tg=k==='kice'?7:D.ice;phaseNext(clamp(1-Math.abs(n-tg)/4,0,1),n+' مكعبات'+(this.cubes.some(q=>q.out)?' · طاح ثلج':''));return}
  if(k==='kshake'){phaseNext(clamp(this.shk>=12&&this.shk<=20?1:1-Math.min(Math.abs(this.shk-12),Math.abs(this.shk-20))/10,0,1),this.shk+' رجّة');return}
  const sp=this.spill>4?.7:1;if(this.goal){phaseNext(clamp(1-Math.abs(this.add-this.goal)/30,0,1)*sp,this.add.toFixed(0)+' جرام'+(this.spill>4?' · انكب':''));return}
  const fa=this.fn?this.flowAvg/this.fn:1;phaseNext(clamp(1.2-fa*.5,0,1)*sp,(fa<1?'صب هادي':'صب سريع')+(this.spill>4?' · انكب':''))},
 update(dt){this.t+=dt;const k=this.k,c=this.box;iceStep(this.cubes,c,dt);for(let i=this.cubes.length-1;i>=0;i--)if(this.cubes[i].gone)this.cubes.splice(i,1);
  if(k==='ice'||k==='kice'||this.fin&&k!=='kserve')return;
  if(k==='kshake'){const ty=this.grab?clamp(P.y,330,500):410,py=this.shy;this.shy=lerp(this.shy,ty,Math.min(1,dt*18));const v=(this.shy-py)/dt,dir=Math.sign(v);if(Math.abs(v)>500&&dir!==this.lastDir&&this.lastDir!==0){this.shk++;this.frost=Math.min(1,this.frost+.07);setG(noiseG,.12,2600);setTimeout(()=>setG(noiseG,0),60);tone(1500+rnd(-500,500),.03,.04,'triangle');tone(900+rnd(-200,200),.03,.03,'triangle')}if(Math.abs(v)>500)this.lastDir=dir;return}
  // jug pour
  {const g2=this.grab&&!this.stop,tx=g2?clamp(P.x-this.gx,c.cx-10,c.cx+c.wt/2-34):this.rx,ty=g2?c.by-c.h-74:(this.tilt>.2?this.vy:this.ry);this.vx=lerp(this.vx,tx,Math.min(1,dt*9));this.vy=lerp(this.vy,ty,Math.min(1,dt*9))}
  const tt=this.grab&&!this.stop&&Math.abs(this.vy-(c.by-c.h-74))<30?clamp((P.y-this.gy)/170,0,1)*1.9:0;this.tilt=lerp(this.tilt,tt,Math.min(1,dt*7));
  const v=VES[this.vk],fill=this.left/v.cap,thr=vesThr(v,this.tilt,clamp(fill,0,1));const flow=this.left>0.05?Math.max(clamp(-thr/26,0,1.6),(!this.goal&&this.tilt>1.4&&this.left<this.amt*.15)?.6:0):0;
  if(flow>0){const r=Math.min(this.left,flow*(this.vk==='shot'?22:this.vk==='matcha'?30:62)*dt);this.left-=r;this.flowAvg+=flow;this.fn++;const dir=[-Math.cos(this.tilt),Math.sin(this.tilt)],sp=50+flow*150;
   if(this.vk==='shaker'){const pr=1-this.left/this.amt;while(this.iceOut<this.iceN&&pr>=(this.iceOut+1)/(this.iceN+1)){this.iceOut++;const inn=Math.abs(this.vx-50-c.cx)<c.wt/2-30;this.cubes.push({x:this.vx-24,y:this.vy+6,vx:dir[0]*sp,vy:Math.max(60,dir[1]*sp),r:rnd(0,3),va:rnd(-3,3),s:rnd(48,56),out:!inn});tone(1400+rnd(-200,200),.03,.03,'triangle')}}
   const nP=Math.max(1,Math.round(r/1.2));for(let i=0;i<nP;i++)this.parts.push({x:this.vx+rnd(-2,2),y:this.vy+rnd(-2,2),vx:dir[0]*sp+rnd(-10,10),vy:dir[1]*sp,g:r/nP,a:0,w:4+flow*6});setG(noiseG,.008+flow*.012,this.vk==='shot'?600:800)}else setG(noiseG,0);
  const lev=clamp((liqTotal(this.L)+this.cubes.filter(q=>!q.out).length*18)/c.cap,0,1),sy=c.by-10-(c.h-22)*lev;this.sy=sy;
  for(const p of this.parts){p.vy+=1700*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.a+=dt;const inn=p.x>ctX(c,p.y,-1)+6&&p.x<ctX(c,p.y,1)-6;
   if(inn&&p.y>=sy){p.dead=1;const col=this.vk==='shaker'?(O.hibC||LIQ.hib):v.col;addLiq(this.L,this.vk==='shaker'?'hib':this.vk,col,p.g);this.add+=p.g;if(Math.random()<.3)this.splash.push({x:p.x,y:sy,vx:rnd(-90,90),vy:rnd(-260,-80),a:0,c:col})}
   else if(p.y>604&&!inn){p.dead=1;this.spill+=p.g}}
  this.parts=this.parts.filter(p=>!p.dead);for(const s of this.splash){s.a+=dt;s.vy+=1200*dt;s.x+=s.vx*dt;s.y+=s.vy*dt}this.splash=this.splash.filter(s=>s.a<.4);
  if(this.goal&&this.add>=this.goal-3&&!this.stop){this.stop=true;tone(880,.1,.04);say('تم ✓ الكمية مضبوطة.')}
  if(this.stop&&!this.parts.length&&this.tilt<.15&&!this.fin){this.endT=this.endT??this.t;if(this.t-this.endT>.6)this.finish()}
  if(!this.goal&&this.left<=.3&&!this.parts.length&&!this.fin){this.endT=this.endT??this.t;if(this.endT===this.t){tone(880,.1,.04);say('تم ✓')}if(this.t-this.endT>1)this.finish()}},
 drawBox(){const c=this.box,k=this.k,shaker=c===CTN.shaker;const L=this.L,lev=clamp((liqTotal(L)+this.cubes.filter(q=>!q.out).length*18)/c.cap,0,1);
  g.fillStyle='#202127';rr(c.cx-190,c.by,380,42,10);g.fill();g.fillStyle='#34363e';g.fillRect(c.cx-184,c.by,368,6);lcd(c.cx-80,c.by+4,160,34,(this.k==='ice'||this.k==='kice'?this.cubes.filter(q=>!q.out).length+' ice':liqTotal(L).toFixed(0)+' g'),[140,230,150]);
  clearCup(c.cx,c.by,c.h,c.wt,c.wb,{k:.2,level:liqTotal(L)>0?lev:0,cubes:this.cubes.filter(q=>!q.out),logo:!shaker,grad:(sy,bt)=>layersGrad(L,sy,bt),plume:plumeFn(L,c),topCol:L.length?`rgb(${L[L.length-1].col.map(v=>Math.min(255,v+20)).join(',')})`:null,drops:!shaker&&L.length>0});
  if(k==='ice'||k==='kice'){const tl=c.by-c.h*.78;g.fillStyle='rgba(159,211,107,.8)';for(let x=ctX(c,tl,-1)-30;x<ctX(c,tl,1)+30;x+=16)g.fillRect(x,tl,9,3)}},
 draw(){const k=this.k,c=this.box,T=this.t;
  lowres(()=>{cafeWall();
   if(k==='kshake'){const x=c.cx,y=this.shy,a=Math.sin(T*30)*(this.grab?.06:0);g.save();g.translate(x,y);g.rotate(a);g.scale(.85,.85);g.fillStyle='rgba(0,0,0,.3)';g.beginPath();g.ellipse(14,300-(y-330),130,20,0,0,7);g.fill();
    const sg=g.createLinearGradient(-110,0,110,0);sg.addColorStop(0,'#6f7680');sg.addColorStop(.35,'#f2f4f7');sg.addColorStop(.6,'#b9c0c8');sg.addColorStop(1,'#5a6068');g.fillStyle=sg;g.beginPath();g.moveTo(-96,-200);g.lineTo(96,-200);g.lineTo(80,200);g.lineTo(-80,200);g.closePath();g.fill();
    g.fillStyle=sg;rr(-70,-250,140,56,14);g.fill();rr(-34,-290,68,44,12);g.fill();g.fillStyle='rgba(255,255,255,.08)';g.fillRect(-96,-30,192,10);
    for(let i=0;i<Math.round(this.frost*120);i++){g.fillStyle='rgba(255,255,255,.55)';g.fillRect(-90+((i*37)%180),-190+((i*53)%380),4,4)}
    g.restore();if(this.grab)for(let i=0;i<6;i++){g.fillStyle='rgba(255,255,255,.25)';g.fillRect(x-130+rnd(0,260),y-220+rnd(0,440),3,10)}}
   else this.drawBox();
   if(k==='ice'||k==='kice'){const bx=180,by=600;g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(bx+12,by+6,150,22,0,0,7);g.fill();g.fillStyle=chromeH(bx-150,bx+150);g.beginPath();g.moveTo(bx-150,by-150);g.lineTo(bx+150,by-150);g.lineTo(bx+136,by);g.lineTo(bx-136,by);g.fill();
    for(let i=0;i<14;i++)iceCube(bx-120+(i%6)*48,by-160+((i/6|0))*-18+(i%2)*6,44,i*.9,false);g.fillStyle='#8d949d';g.fillRect(bx-156,by-156,312,12);
    if(this.scoop){const x=P.x,y=P.y;g.save();g.translate(x,y);g.fillStyle=chromeH(-70,70);g.beginPath();g.moveTo(-70,-30);g.lineTo(60,-40);g.quadraticCurveTo(80,10,50,30);g.lineTo(-70,24);g.closePath();g.fill();g.fillStyle='#5d636c';rr(54,-12,90,22,10);g.fill();for(let i=0;i<this.scoop.n;i++)iceCube(-44+i*22,-44+(i%2)*10,40,i,false);g.restore()}
    else if(P.x>0&&P.x<330&&P.y>430){g.save();g.translate(P.x,P.y);g.fillStyle=chromeH(-70,70);g.beginPath();g.moveTo(-70,-30);g.lineTo(60,-40);g.quadraticCurveTo(80,10,50,30);g.lineTo(-70,24);g.closePath();g.fill();g.fillStyle='#5d636c';rr(54,-12,90,22,10);g.fill();g.restore()}}
   if(this.vk){const v=VES[this.vk],fill=clamp(this.left/v.cap,0,1);
    g.lineCap='round';for(let i=1;i<this.parts.length;i++){const a=this.parts[i-1],b=this.parts[i];if(Math.abs(a.a-b.a)>.05||Math.hypot(a.x-b.x,a.y-b.y)>40)continue;const col=this.vk==='shaker'?(O.hibC||LIQ.hib):v.col;g.strokeStyle=`rgba(${col.join(',')},${this.vk==='water'?.6:.97})`;g.lineWidth=a.w;g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke()}
    for(const s of this.splash){g.fillStyle=`rgba(${s.c.join(',')},.9)`;g.fillRect(s.x,s.y,6,6)}
    drawVes(this.vk,this.vx,this.vy,this.tilt,fill,{col:this.vk==='shaker'?(O.hibC||LIQ.hib):null,cubes:this.vk==='shaker'?this.iceN-this.iceOut:0})}
  },1/3);
  if(this.goal)label(this.add.toFixed(0)+' / '+this.goal+' جرام',c.cx-c.wt/2-140,c.by-60,26,'#b7e08a');
  if(k==='ice'||k==='kice'){label('سطل الثلج',180,640,20,'#d8e8f0');label('خط الثلج',ctX(c,c.by-c.h*.78,1)+90,c.by-c.h*.78,17,'#b7e08a')}
  if(k==='kshake'){meter(1150,170,360,clamp(this.shk/20,0,1),[.6,1],this.shk+' رجّة','#ffb35c')}
  if(this.vk&&!this.grab&&this.t<4)label('اضغط عليه واسحب لتحت ⬇',this.vx+110,this.vy-40,20,'#ffd08a')}};
function phaseNext(score,txt){O.res.push({step:D.steps[stepI],score:clamp(score,0,1),txt});stepI++;if(stepI>=D.steps.length){O.ready=true;go(SC.present);return}const st=STATION[D.steps[stepI]];if(st!==STATION[D.steps[stepI-1]])go(SC.bar);else{fadeTo=null;go(SC[D.steps[stepI]])}}
for(const k of['cmilk','cwater','addshot','addmatcha','kpour','kshake','kserve'])SC[k]=SC.cold;
// ================= inside the ice cooler =================
CTN.server={cx:560,by:604,h:300,wt:190,wb:290,cap:600};
function drawScoop(x,y,n,j){g.save();g.translate(x+(j?rnd(-3,3):0),y+(j?rnd(-3,3):0));g.rotate(-.25);for(let i=0;i<n;i++)iceCube(-84+i*24,-30+(i%2)*14,40,i,false);
 g.fillStyle=chromeH(-120,40);g.beginPath();g.moveTo(-120,-8);g.lineTo(30,-34);g.quadraticCurveTo(58,8,30,46);g.lineTo(-120,32);g.closePath();g.fill();g.fillStyle='rgba(255,255,255,.4)';g.fillRect(-108,0,124,6);g.fillStyle='#34373e';rr(34,-8,130,26,12);g.fill();g.fillStyle='#4c5059';g.fillRect(44,-4,104,5);g.restore()}
SC.icebin={enter(){const k=this.k=D.steps[stepI];this.t=0;this.fin=false;this.spill=0;this.tb=k==='ice'?CTN.cup:k==='kice'?CTN.shaker:CTN.server;this.box=Object.assign({},this.tb,{cx:640,by:706});
  if(k==='kice')O.shk={L:[],cubes:[]};if(k==='vice')O.srv={cubes:[]};this.cubes=k==='ice'?O.glass.cubes:k==='kice'?O.shk.cubes:O.srv.cubes;this.cubes.length=0;
  this.goal=k==='ice'?D.ice:k==='kice'?7:8;this.sc={x:930,y:200,up:false,n:0};this.press=false;this.dt2=0;this.heap=Array.from({length:84},(_,i)=>({x:180+((i*137)%920),y:40+((i*89)%240),s:46+(i*7)%18,r:i*1.3}));
  say('أنت داخل الكولر. اضغط على الغرّافة عشان تشيلها، واضغط وثبّت داخل الثلج عشان تغرف. بعدها انزل فوق '+(k==='ice'?'الكوب':k==='kice'?'الشيكر':'السيرفر')+' واضغط وثبّت عشان تفرّغ.');note(STEPN[k])},
 inCnt(){return this.cubes.filter(q=>!q.out).length},
 down(){const s=this.sc;if(!s.up){if(Math.hypot(P.x-s.x,P.y-s.y)<140){s.up=true;tone(600,.05,.03,'triangle');say('الحين اضغط وثبّت داخل الثلج عشان تغرف.')}else say('اضغط على الغرّافة أول عشان تشيلها.');return}this.press=true},
 up(){this.press=false;scrapeSet(0)},
 finish(){const c=this.box,dx=this.tb.cx-c.cx,dy=this.tb.by-c.by;for(let i=this.cubes.length-1;i>=0;i--){const q=this.cubes[i];if(q.out)this.cubes.splice(i,1);else{q.x+=dx;q.y+=dy;q.vx=q.vy=q.va=0}}
  phaseNext(this.spill?clamp(1-this.spill*.12,.4,1):1,this.k==='vice'?'١٥٠ جرام ثلج':this.goal+' مكعبات'+(this.spill?' · طاح ثلج':''))},
 update(dt){this.t+=dt;const s=this.sc,c=this.box;iceStep(this.cubes,c,dt);for(let i=this.cubes.length-1;i>=0;i--)if(this.cubes[i].gone)this.cubes.splice(i,1);
  if(s.up&&P.x>0){s.x=lerp(s.x,P.x+40,Math.min(1,dt*14));s.y=lerp(s.y,P.y,Math.min(1,dt*14))}
  if(this.press&&s.up&&!this.fin){if(s.y<300){if(s.n<5){const b=s.n|0;s.n=Math.min(5,s.n+dt*6);scrapeSet(.09);if((s.n|0)>b){tone(1500+rnd(-300,300),.03,.03,'triangle');tick(.04)}}else scrapeSet(0)}
   else{scrapeSet(0);this.dt2-=dt;if(s.n>=1&&this.dt2<=0){this.dt2=.14;s.n=Math.floor(s.n)-1;const mx=s.x-110,inn=Math.abs(mx-c.cx)<c.wt/2-26&&s.y<c.by-c.h+40;if(!inn)this.spill++;this.cubes.push({x:mx,y:s.y+24,vx:rnd(-30,10),vy:120,r:rnd(0,3),va:rnd(-3,3),s:rnd(48,56),out:!inn})}}}
  if(!this.fin&&this.inCnt()>=this.goal){this.fin=true;this.press=false;scrapeSet(0);tone(880,.12,.04);say('تمام، الثلج كفاية ✓');setTimeout(()=>this.finish(),1200)}},
 draw(){const s=this.sc,c=this.box,T=this.t;lowres(()=>{cafeWall();
   g.fillStyle=chromeH(110,1170);rr(110,-30,1060,372,26);g.fill();g.fillStyle='#0d1820';rr(146,-30,988,334,14);g.fill();circ(640,120,520,radial(640,120,10,520,[[0,'rgba(150,200,240,.25)'],[1,'rgba(150,200,240,0)']]));
   g.save();g.beginPath();g.rect(146,0,988,304);g.clip();for(const h of this.heap)iceCube(h.x,h.y,h.s,h.r,false);for(let i=0;i<8;i++){const q=(T*.12+i/8)%1;g.fillStyle=`rgba(220,240,255,${.1*(1-q)})`;g.fillRect(160+((i*127)%940),290-q*200,90,12)}g.restore();
   g.fillStyle=chromeH(110,1170);g.fillRect(110,304,1060,30);g.fillStyle='rgba(255,255,255,.3)';g.fillRect(110,306,1060,4);
   clearCup(c.cx,c.by,c.h,c.wt,c.wb,{k:.2,cubes:this.cubes.filter(q=>!q.out),logo:this.k==='ice'});for(const q of this.cubes)if(q.out)iceCube(q.x,q.y,q.s,q.r,false);
   drawScoop(s.x,s.y,Math.floor(s.n),this.press&&s.y<300&&s.n<5)},1/3);
  const n=this.inCnt();label(this.k==='vice'?Math.min(150,Math.round(n*18.75))+' / ١٥٠ جرام':n+' / '+this.goal+' مكعبات',c.cx+c.wt/2+170,560,24,'#d8e8f0');if(!s.up)label('الغرّافة ⬅',s.x+10,s.y-70,20,'#ffd08a')}};
for(const k of['ice','kice','vice'])SC[k]=SC.icebin;

// ================= v8 V60 station: filter → grind → grounds → bloom → pulse pours =================
const DC={x:600,y:345},PR=180,BRD=124,WG=32;const BEDC=document.createElement('canvas');BEDC.width=BEDC.height=64;const bedX=BEDC.getContext('2d');const BEDN=new Float32Array(64*64).map(()=>Math.random());
function drawKettle(x,y,tilt,rest){g.save();g.translate(x,y);g.rotate(-tilt);
 g.lineCap='round';g.strokeStyle='#141416';g.lineWidth=18;g.beginPath();g.moveTo(110,196);g.bezierCurveTo(30,214,-6,70,0,0);g.stroke();g.strokeStyle='#3a3b40';g.lineWidth=5;g.beginPath();g.moveTo(104,190);g.bezierCurveTo(32,204,2,74,-2,8);g.stroke();
 g.fillStyle='#1a1a1d';g.beginPath();g.moveTo(96,110);g.lineTo(296,110);g.quadraticCurveTo(318,250,286,276);g.lineTo(108,276);g.quadraticCurveTo(76,250,96,110);g.fill();
 const kg=g.createLinearGradient(96,0,300,0);kg.addColorStop(0,'rgba(255,255,255,0)');kg.addColorStop(.25,'rgba(255,255,255,.12)');kg.addColorStop(.35,'rgba(255,255,255,0)');g.fillStyle=kg;g.fillRect(96,110,210,166);
 g.fillStyle='#242428';rr(104,92,184,24,10);g.fill();g.fillStyle='#2c2c31';rr(168,70,56,26,10);g.fill();circ(196,64,12,'#3a2a1c');
 g.strokeStyle='#1a1a1d';g.lineWidth=18;g.beginPath();g.moveTo(296,132);g.bezierCurveTo(376,120,380,250,300,250);g.stroke();g.strokeStyle='#8a5a32';g.lineWidth=10;g.beginPath();g.moveTo(330,150);g.bezierCurveTo(362,170,362,220,330,236);g.stroke();
 if(rest){g.fillStyle='#2a2b30';rr(80,276,240,22,8);g.fill();lcd(150,282,100,30,'93°C',[255,170,110])}
 g.restore()}
function drawGrinderV(x,on,g8){g.fillStyle='rgba(0,0,0,.35)';rr(x-84,150,190,470,20);g.fill();
 // clear hopper with beans
 g.fillStyle='rgba(215,232,244,.3)';g.beginPath();g.moveTo(x-78,24);g.quadraticCurveTo(x,-6,x+78,24);g.lineTo(x+70,120);g.quadraticCurveTo(x+60,150,x+40,152);g.lineTo(x-40,152);g.quadraticCurveTo(x-60,150,x-70,120);g.closePath();g.fill();g.strokeStyle='rgba(245,250,255,.85)';g.lineWidth=4;g.stroke();
 g.save();g.clip();g.fillStyle='#3a2010';g.fillRect(x-80,70,160,90);for(let i=0;i<46;i++){g.fillStyle=i%3?'#6a3c1e':'#2a150a';g.beginPath();g.ellipse(x-66+(i*29)%132,76+(i*17)%70,7,5,i,0,7);g.fill()}g.restore();g.fillStyle='rgba(255,255,255,.4)';g.fillRect(x-58,34,10,80);g.fillStyle='#cfcabd';rr(x-52,150,104,14,5);g.fill();
 // cream body
 const bd=g.createLinearGradient(x-86,0,x+86,0);bd.addColorStop(0,'#b9b3a4');bd.addColorStop(.25,'#f1ede2');bd.addColorStop(.7,'#e2ddd0');bd.addColorStop(1,'#a8a294');g.fillStyle=bd;g.beginPath();g.moveTo(x-70,162);g.lineTo(x+70,162);g.quadraticCurveTo(x+86,170,x+86,200);g.lineTo(x+86,580);g.lineTo(x-86,580);g.lineTo(x-86,200);g.quadraticCurveTo(x-86,170,x-70,162);g.fill();
 g.fillStyle='#2b2d33';rr(x-62,178,124,176,12);g.fill();g.fillStyle='#3d4048';rr(x-56,184,112,164,9);g.fill();lcd(x-50,192,100,40,g8.toFixed(1)+'g',[160,225,235]);
 circ(x,300,32,'#17181c');circ(x,300,25,on?radial(x,300,2,25,[[0,'#ffe0a0'],[1,'#c4661c']]):radial(x-6,294,2,25,[[0,'#9aa0a8'],[1,'#3a3d44']]));if(on)circ(x,300,58,'rgba(255,170,80,.16)');
 g.fillStyle='#8f897b';g.fillRect(x-80,250,10,70);g.fillStyle='#d8d3c6';g.fillRect(x-82,280,14,14);
 g.fillStyle='#15161a';rr(x-70,372,140,200,10);g.fill();g.fillStyle='#3a3c42';rr(x-92,580,184,40,8);g.fill();g.fillStyle='#222327';rr(x-40,590,80,18,6);g.fill()}
function drawBin(x,y,fill,tilt=0){g.save();g.translate(x,y);g.rotate(-tilt);
 if(fill>0){const fh=Math.min(150,fill*120);g.fillStyle='#5a3418';g.fillRect(-58,-fh,116,fh);g.fillStyle='#7a4a24';g.beginPath();g.ellipse(0,-fh,56,10,0,Math.PI,0);g.fill();for(let i=0;i<26*fill;i++){g.fillStyle=i%2?'#8a5a30':'#3a1f0c';g.fillRect(-52+(i*23)%104,-fh+4+(i*11)%Math.max(8,fh-8),4,4)}}
 g.fillStyle='rgba(50,54,62,.62)';rr(-64,-170,128,170,12);g.fill();g.strokeStyle='rgba(170,178,190,.8)';g.lineWidth=3;g.stroke();g.fillStyle='rgba(255,255,255,.16)';g.fillRect(-52,-158,10,140);g.fillStyle='rgba(120,126,136,.9)';rr(-20,-164,60,14,6);g.fill();g.restore()}
function drawFilterCone(x,y,s=1){g.save();g.translate(x,y);g.scale(s,s);g.fillStyle='#f4f0e8';g.beginPath();g.moveTo(-70,-40);g.lineTo(70,-40);g.lineTo(8,50);g.lineTo(-8,50);g.closePath();g.fill();g.strokeStyle='#d8d1c4';g.lineWidth=2;for(let i=-3;i<=3;i++){g.beginPath();g.moveTo(i*18,-40);g.lineTo(i*2,48);g.stroke()}g.fillStyle='#e6dfd2';g.fillRect(-70,-42,140,6);g.restore()}
SC.v60={enter(){this.ph=D.steps[stepI];this.t=0;this.ice=this.ph==='vice'?0:(this.ice||0);
  if(this.ph==='vfilter'){this.reset()}this.say()},
 reset(){this.iceW=0;this.iceC=[];this.drip=1;this.block=0;this.ended=0;this.press=false;this.pt=0;this.pouring=false;this.filt=0;this.fdrag=null;this.fileft=6;this.gw=0;this.gon=false;this.bin={x:150,y:568,held:false,tilt:0,pour:-1};this.bed=0;this.water=0;this.L=0;this.wet=new Float32Array(WG*WG);this.bub=[];this.pops=[];this.vap=[];
  this.k={x:890,y:300,held:false};this.wait=-1;this.ccw=0;this.cw=0;this.paper=0;this.lastA=null;this.pulses=[];this.cont=0;this.overflow=0;this.poolR=0;this.bloomCov=0;this.scoop=null;this.drd=0;this.bloomDone=0;this.binEmpty=0;this.pwet=0;this.fmiss=0;this.dripA=undefined},
 say(){const p=this.ph;if(p==='vice'){say('اضغط على سطل الثلج واسحب الغرفة للسيرفر. المطلوب ١٥٠ جرام ثلج.');note('ثلج السيرفر')}
  if(p==='vfilter'){say('اسحب ورقة فلتر من الرصّة اللي يمين وحطها في الـV60.');note('الفلتر')}
  if(p==='vgrind'){say('اضغط وثبّت زر الطاحونة لين ١٥ جرام، وبعدين اسحب علبة البن وفرّغها في الفلتر.');note('الطحن')}
  if(p==='bloom'){say('اضغط على الغلاية عشان تشيلها، وبعدين اضغط وثبّت عشان تصب. دواير عكس عقارب الساعة، وبلّل البن كله حتى الأطراف. يوقف لحاله لما يتبلل كله.');note('التزهير')}
  if(p==='vpour'){const tg=D.vw||250;say(`كمّل الصب على دفعات: صب لين الخط، استنى الماي ينزل، وبعدين كمّل. عكس عقارب الساعة ولا تخلي الأطراف ناشفة. المجموع ${tg} جرام.`);note('الصب على دفعات')}},
 marks(){const tg=D.vw||250;return D.iced?[tg*.65|0,tg]:[150,tg]},
 next(score,txt){const last=phaseDone(score,txt);if(!last){this.ph=D.steps[stepI];this.say()}},
 down(){const p=this.ph;
  if(p==='vice'){if(Math.hypot(P.x-1080,P.y-540)<130){this.scoop={w:rnd(32,46)};tone(700,.05,.03,'triangle')}return}
  if(p==='vfilter'){if(!this.filt&&P.x>1000&&P.y<300){this.fdrag={x:P.x,y:P.y}}return}
  if(p==='vgrind'){if(Math.hypot(P.x-150,P.y-300)<50&&!this.bed){this.gon=true;return}if(!this.bed&&Math.abs(P.x-this.bin.x)<80&&Math.abs(P.y-(this.bin.y-85))<100){if(this.gw<13)say('كمّل الطحن أول، المطلوب ١٥ جرام.');else this.bin.held=true}return}
  if(p==='bloom'||p==='vpour'){if(this.wait>=0&&p==='bloom'){say('استنى التزهير يخلص...');return}const k=this.k;if(!k.held){if(Math.abs(P.x-(k.x+190))<230&&Math.abs(P.y-(k.y+180))<180){k.held=true;tone(260,.06,.03,'triangle');say('شلت الغلاية. الحين اضغط وثبّت فوق البن عشان تصب، دواير عكس عقارب الساعة.')}else say('اضغط على الغلاية أول عشان تشيلها.');return}if(this.block){say('استنى الماي ينزل أول.');return}this.press=true;this.pt=0}},
 move(){},
 up(){const p=this.ph;
  if(p==='vice'&&this.scoop){if(Math.hypot(P.x-DC.x,P.y-DC.y)<160){const n=3;for(let i=0;i<n;i++)this.iceC.push({x:P.x-DC.x+rnd(-40,40),y:P.y-DC.y+rnd(-40,40),r:rnd(0,3),s:1.6});this.iceW+=this.scoop.w;tone(1400,.04,.04,'triangle');tick(.04);if(this.iceW>=60&&$('next').hidden)nextBtn('خلاص',()=>{$('next').hidden=true;this.dripA=0;tone(200,.15,.08,'triangle');this.next(clamp(1-Math.abs(this.iceW-150)/40,0,1),this.iceW.toFixed(0)+' جرام ثلج')})}this.scoop=null;return}
  if(p==='vfilter'&&this.fdrag){if(Math.hypot(P.x-DC.x,P.y-DC.y)<170){this.filt=0.01;this.fileft--;setG(noiseG,.08,3200);setTimeout(()=>setG(noiseG,0),180);tone(500,.06,.03);setTimeout(()=>this.next(this.fmiss?.8:1,'حطيت الفلتر'),700)}else{this.fmiss=1;tone(200,.08,.03)}this.fdrag=null;return}
  if(p==='vgrind'){if(this.gon){this.gon=false;grinderSet(false);say(this.gw<13?'كمّل الطحن، المطلوب ١٥ جرام.':'الحين اسحب علبة البن وفرّغها في الفلتر.')}if(this.bin.held){this.bin.held=false;if(Math.hypot(P.x-DC.x,P.y-DC.y)<200){this.bin.pour=0;this.bin.px=P.x;this.bin.py=P.y;setG(noiseG,.07,900)}}return}
  if(p==='bloom'||p==='vpour'){this.press=false;setG(noiseG,0)}},
 cov(edge){let n=0,w=0;for(let j=0;j<WG;j++)for(let i=0;i<WG;i++){const u=(i+.5)/WG*2-1,v=(j+.5)/WG*2-1,r=Math.hypot(u,v);if(r>1||edge&&r<.72)continue;n++;if(this.wet[j*WG+i]>.55)w++}return n?w/n:0},
 endPour(){$('next').hidden=true;quiet();const tg=D.vw||250,wq=clamp(1-Math.abs(this.water-tg)/30,0,1),cc=this.ccw+this.cw>0?this.ccw/(this.ccw+this.cw):0,ed=this.cov(true),pz=clamp(this.pulses.length/1.5,0,1),pp=clamp(1-this.paper/3,0,1),of=this.overflow>0.5?.8:1;
  const sc=(wq*.3+cc*.2+ed*.2+pz*.15+pp*.15)*of;const bits=[this.water.toFixed(0)+'g',cc>.7?'عكس الساعة ✓':'اتجاه مخربط',ed>.75?'الأطراف مبللة':'أطراف ناشفة'];this.next(sc,bits.join(' · '))},
 update(dt){this.t+=dt;const p=this.ph;if(this.dripA!==undefined&&this.dripA<1){this.dripA=Math.min(1,this.dripA+dt*1.6);this.drip=this.dripA}
  if(this.filt>0&&this.filt<1)this.filt=Math.min(1,this.filt+dt*2.2);
  if(this.gon){this.gw+=(this.gw<12?3.4:1.8)*dt;grinderSet(true);if(this.gw>=15){this.gw=15;this.gon=false;grinderSet(false);tone(880,.1,.04);say('١٥ جرام ✓ الحين اسحب علبة البن وفرّغها في الفلتر.')}}
  if(this.bin.held){this.bin.x=P.x;this.bin.y=P.y+85}
  if(this.bin.pour>=0){this.bin.pour+=dt;this.bin.tilt=Math.min(1.9,this.bin.pour*4);this.bed=clamp((this.bin.pour-.3)/.8,0,1);if(this.bin.pour>1.3){setG(noiseG,0);O.vdose=this.gw;this.bin.pour=-1;this.bin.x=150;this.bin.y=568;this.bin.tilt=0;this.binEmpty=1;this.next(clamp(1-Math.abs(this.gw-15)/3,0,1),this.gw.toFixed(1)+' جرام')}}
  // pouring
  if(this.press)this.pt+=dt;const pouring=this.k.held&&this.press&&this.pt>.15&&!this.block&&(p==='bloom'&&this.wait<0||p==='vpour');this.pouring=pouring;let pr=0;
  if(pouring){pr=(p==='bloom'?9:15)*dt;this.water+=pr;this.L+=pr;setG(noiseG,.016,650+Math.min(this.L,60)*4);const u=(P.x-DC.x)/BRD,v=(P.y-DC.y)/BRD,r=Math.hypot(u,v);
   if(r>1.08)this.paper+=dt;const ci=(u*.5+.5)*WG,cj=(v*.5+.5)*WG,rad=WG*.22;for(let j=Math.max(0,cj-rad|0);j<Math.min(WG,cj+rad+1);j++)for(let i=Math.max(0,ci-rad|0);i<Math.min(WG,ci+rad+1);i++){const d=Math.hypot(i+.5-ci,j+.5-cj);if(d<rad)this.wet[j*WG+i]=Math.min(1,this.wet[j*WG+i]+dt*5*(1-d/rad))}
   if(r>.1){const a=Math.atan2(P.y-DC.y,P.x-DC.x);if(this.lastA!==null){let d=a-this.lastA;if(d>Math.PI)d-=7;if(d<-Math.PI)d+=7;if(d<0)this.ccw+=-d;else this.cw+=d}this.lastA=a}else this.lastA=null;
   if(Math.random()<dt*30&&r<1)this.bub.push({x:P.x-DC.x+rnd(-14,14),y:P.y-DC.y+rnd(-14,14),r:0,m:rnd(2,5),t:0,life:rnd(.4,1.2)});
   if(p==='vpour'){const mk=this.marks();const prev=this.water-pr;for(const m of mk)if(prev<m&&this.water>=m){this.block=m===mk[mk.length-1]?2:1;this.press=false;setG(noiseG,0);tone(880,.1,.04);say(this.block===2?'وصلت الكمية ✓ استنى الماي ينزل.':'وصلت للخط ✓ استنى الماي ينزل، وبعدين كمّل.')}}
   if(p==='bloom'&&(this.water>=45||this.water>=34&&this.cov()>=.92)){this.wait=0;this.press=false;this.bloomCov=this.cov();setG(noiseG,0);tone(880,.1,.04);say('تمام ✓ استنى... البن ينتفخ ويطلع غازاته.')}}
  else{this.lastA=null}
  if(this.block===1&&this.L<12){this.block=0;say('كمّل الصب لين الخط الثاني.')}if(this.block===2&&this.L<8&&!this.ended){this.ended=1;this.endPour()}
  // drawdown
  const dd=(this.bed?(3+this.L*.2):this.L*2)*dt;const was=this.L;this.L=Math.max(0,this.L-dd);this.drd+=Math.min(dd,was);
  if(p==='vpour'){if(this.L<12&&!pouring&&this.water>(this.pulses.at(-1)??0)+20){this.pulses.push(this.water)}}
  if(this.L>95){this.overflow+=dt;if(Math.random()<dt*2)say('الماي بيفيض! وقّف شوي.')}
  if(this.L>8)for(let i=0;i<this.wet.length;i++)this.wet[i]=Math.min(1,this.wet[i]+dt*.015);
  if(this.L>3&&this.bed){const w=this.wet,n=new Float32Array(w);for(let j=1;j<WG-1;j++)for(let i=1;i<WG-1;i++){const k=j*WG+i,m=Math.max(w[k-1],w[k+1],w[k-WG],w[k+WG]);if(m>w[k]+.1)n[k]=Math.min(1,w[k]+dt*1.1*(m-w[k]))}this.wet=n}
  this.poolR=lerp(this.poolR,this.L>1?BRD*(1+Math.min(this.L,100)/100*.36):0,Math.min(1,dt*4));
  // bloom
  if(this.wait>=0){this.wait+=dt;const wetN=this.cov();if(Math.random()<dt*26*wetN){const a=rnd(0,7),r=Math.sqrt(Math.random())*BRD*.9;const ci=((Math.cos(a)*r/BRD)*.5+.5)*WG|0,cj=((Math.sin(a)*r/BRD)*.5+.5)*WG|0;if(this.wet[clamp(cj,0,WG-1)*WG+clamp(ci,0,WG-1)]>.5)this.bub.push({x:Math.cos(a)*r,y:Math.sin(a)*r,r:0,m:rnd(4,13),t:0,life:rnd(1,2.6)})}
   if(this.wait>4.6&&$('next').hidden&&!this.bloomDone){this.bloomDone=1;(()=>{const bq=clamp(1-Math.max(0,Math.abs(this.water-37)-8)/15,0,1),cq=this.bloomCov;this.wait=-1;this.next(bq*.5+cq*.5,this.water.toFixed(0)+'g · مبلل '+Math.round(cq*100)+'٪')})()}}
  for(const b of this.bub){b.t+=dt;b.r=Math.min(b.m,b.r+dt*14)}const pop=this.bub.filter(b=>b.t>b.life);for(const b of pop){for(let q=0;q<8;q++)this.pops.push({x:b.x,y:b.y,q:q*.785,m:b.m,t:0});this.vap.push({x:b.x,y:b.y,t:0});if(b.m>6&&Math.random()<.4)tick(.01)}this.bub=this.bub.filter(b=>b.t<=b.life);
  for(const q of this.pops)q.t+=dt;this.pops=this.pops.filter(q=>q.t<.3);for(const v of this.vap){v.t+=dt}this.vap=this.vap.filter(v=>v.t<1.2);
  // kettle follow
  const tx=this.k.held?P.x+8:890,ty=this.k.held?P.y-46:300;this.k.x=lerp(this.k.x,tx,Math.min(1,dt*12));this.k.y=lerp(this.k.y,ty,Math.min(1,dt*12))},
 renderBed(){const d=bedX.createImageData(64,64),blo=this.wait>=0?clamp(this.wait/1.2,0,1)*(1-clamp((this.wait-4)/2,0,.5)):0;for(let j=0;j<64;j++)for(let i=0;i<64;i++){const u=(i+.5)/32-1,v=(j+.5)/32-1,r=Math.hypot(u,v),k=(j*64+i)*4;if(r>1){d.data[k+3]=0;continue}
  const w=this.wet[(j>>1)*WG+(i>>1)],n=BEDN[j*64+i];let c0=[168,118,70],c1=[58,32,16];if(blo>0){c1=[lerp(58,120,blo*.6),lerp(32,78,blo*.6),lerp(16,40,blo*.6)]}let c=c0.map((x,q)=>lerp(x,c1[q],w));const gr=n<.18?-34:n>.86?26:0;
  d.data[k]=clamp(c[0]+gr,0,255);d.data[k+1]=clamp(c[1]+gr*.8,0,255);d.data[k+2]=clamp(c[2]+gr*.6,0,255);d.data[k+3]=255}bedX.putImageData(d,0,0)},
 drawDripper(){const x=DC.x,y=DC.y,T=this.t;g.fillStyle='rgba(0,0,0,.4)';circ(x+14,y+20,226,'rgba(0,0,0,.4)');
  g.fillStyle='#1d1e22';rr(x-250,y-250,500,500,30);g.fill();g.fillStyle='#2a2b31';rr(x-244,y-244,488,488,26);g.fill();
  if(this.drip<1||D.iced&&this.drip<1){circ(x,y,170,'rgba(205,228,242,.25)');g.strokeStyle='rgba(235,245,255,.7)';g.lineWidth=6;g.beginPath();g.arc(x,y,170,0,7);g.stroke();for(const c of this.iceC){g.save();g.translate(x+c.x,y+c.y);g.rotate(c.r);g.fillStyle='rgba(235,246,255,.75)';rr(-26,-26,52,52,10);g.fill();g.strokeStyle='#fff';g.lineWidth=3;g.stroke();g.restore()}}
  if(this.drip<=0)return;const dy=(1-this.drip)*-500;g.save();g.translate(0,dy);
  g.fillStyle='rgba(215,235,248,.5)';rr(x+204,y-30,78,60,24);g.fill();g.strokeStyle='rgba(250,253,255,.9)';g.lineWidth=4;g.stroke();
  circ(x,y,214,'rgba(205,228,242,.35)');circ(x,y,204,radial(x,y,20,204,[[0,'rgba(30,22,18,.92)'],[.35,'rgba(70,74,82,.75)'],[.8,'rgba(150,175,195,.5)'],[1,'rgba(225,240,250,.55)']]));
  g.strokeStyle='rgba(240,248,255,.5)';g.lineWidth=5;for(let k=0;k<12;k++){g.beginPath();for(let r=34;r<198;r+=8){const a=k*Math.PI/6+r*.006;g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}g.stroke()}
  g.strokeStyle='rgba(255,255,255,.95)';g.lineWidth=8;g.beginPath();g.arc(x,y,208,Math.PI*1.08,Math.PI*1.5);g.stroke();g.lineWidth=5;g.beginPath();g.arc(x,y,208,Math.PI*.15,Math.PI*.4);g.stroke();g.strokeStyle='rgba(190,215,232,.8)';g.lineWidth=3;g.beginPath();g.arc(x,y,213,0,7);g.stroke();
  g.fillStyle='rgba(255,255,255,.3)';g.beginPath();g.ellipse(x-90,y-110,70,22,-.7,0,7);g.fill();circ(x,y,26,'#120b07');
  if(!this.filt)for(let i=0;i<5;i++){const a=i*1.9+1,r=150+(i%2)*40,tw=.5+.5*Math.sin(T*3+i*2);g.fillStyle=`rgba(255,255,255,${tw})`;const sx=x+Math.cos(a)*r,sy2=y+Math.sin(a)*r;g.fillRect(sx-9,sy2-1.5,18,3);g.fillRect(sx-1.5,sy2-9,3,18)}
  if(this.filt>0){const s=this.filt;g.save();g.translate(x,y);g.scale(s,s);circ(0,0,PR+6,'#e7e1d4');circ(0,0,PR,'#f6f2ea');g.strokeStyle='#ddd5c6';g.lineWidth=3;for(let k=0;k<28;k++){const a=k*Math.PI/14;g.beginPath();g.moveTo(Math.cos(a)*30,Math.sin(a)*30);g.lineTo(Math.cos(a)*PR,Math.sin(a)*PR);g.stroke()}
   if(this.pwet){g.strokeStyle='rgba(176,120,70,.55)';g.lineWidth=this.pwet;g.beginPath();g.arc(0,0,BRD+this.pwet/2,0,7);g.stroke()}g.restore()}
  if(this.bed>0){const br=BRD*(.6+.4*this.bed)*(1+(this.wait>=0?Math.min(this.wait,1)*.06:0));this.renderBed();g.save();g.imageSmoothingEnabled=false;g.drawImage(BEDC,x-br,y-br,br*2,br*2);g.restore();
   if(this.poolR>2){this.pwet=Math.max(this.pwet||0,Math.min(50,this.poolR-BRD+6));g.save();g.beginPath();g.arc(x,y,Math.min(this.poolR,PR-6),0,7);g.clip();g.fillStyle=`rgba(120,64,26,${clamp(.25+this.L/120,0,.78)})`;g.fillRect(x-PR,y-PR,PR*2,PR*2);
    g.strokeStyle='rgba(255,220,170,.18)';g.lineWidth=4;for(let k=0;k<3;k++){g.beginPath();g.arc(x,y,this.poolR*(.4+k*.2),T*1.5+k,T*1.5+k+1.8);g.stroke()}g.fillStyle='rgba(255,240,220,.12)';g.beginPath();g.ellipse(x-50,y-60,70,18,-.5,0,7);g.fill();g.restore()}
   for(const b of this.bub){const bx=x+b.x,by=y+b.y;g.fillStyle='rgba(60,30,12,.5)';g.beginPath();g.arc(bx,by,b.r,0,7);g.fill();g.strokeStyle='rgba(225,180,130,.9)';g.lineWidth=2;g.stroke();g.fillStyle='rgba(255,255,255,.85)';g.fillRect(bx-b.r*.45,by-b.r*.55,Math.max(2,b.r*.35),Math.max(2,b.r*.25))}
   for(const q of this.pops){g.fillStyle=`rgba(240,210,170,${1-q.t/.3})`;g.fillRect(x+q.x+Math.cos(q.q)*q.m*(1+q.t*6),y+q.y+Math.sin(q.q)*q.m*(1+q.t*6),3,3)}
   for(const v of this.vap){g.fillStyle=`rgba(255,255,255,${.25*(1-v.t/1.2)})`;g.fillRect(x+v.x+Math.sin(v.t*6)*6,y+v.y-v.t*60,6,6)}
   if(this.ph==='bloom'||this.ph==='vpour'){g.save();g.setLineDash([10,12]);g.lineDashOffset=T*40;g.strokeStyle='rgba(159,211,107,.55)';g.lineWidth=3;g.beginPath();for(let a=0;a<Math.PI*5;a+=.08){const r=BRD*.95*a/(Math.PI*5);g.lineTo(x+Math.cos(-a)*r,y+Math.sin(-a)*r)}g.stroke();g.restore();
    const aa=-(T*1.6)%(Math.PI*2),ar=BRD*.9;g.save();g.translate(x+Math.cos(aa)*ar,y+Math.sin(aa)*ar);g.rotate(aa-Math.PI/2);g.fillStyle='rgba(159,211,107,.85)';g.beginPath();g.moveTo(0,-12);g.lineTo(10,8);g.lineTo(-10,8);g.fill();g.restore()}}
  g.restore()},
 draw(){const p=this.ph,T=this.t;
  lowres(()=>{cafeWall();this.drawDripper();
   // scale readout
   const sw=p==='vice'?this.iceW:(this.bed?this.water:0);lcd(DC.x-150,DC.y+262,170,40,sw.toFixed(0)+' g',[140,230,150]);lcd(DC.x+30,DC.y+262,110,40,(this.wait>=0?Math.round(this.wait*6.5):0)+'s',[255,205,130]);
   drawGrinderV(150,this.gon,this.gw);drawBin(this.bin.x,this.bin.y,this.binEmpty?0:clamp(this.gw/15,0,1.1),this.bin.tilt);
   if(this.bin.pour>=0){for(let i=0;i<10;i++){g.fillStyle=i%2?'#7a4a24':'#3a1f0c';g.fillRect(this.bin.x-110+rnd(-20,20),this.bin.y-150+rnd(0,150),5,5)}}
   if(this.gon)for(let i=0;i<6;i++){g.fillStyle='#7a4a24';g.fillRect(150+rnd(-8,8),410+rnd(0,130),4,5)}
   // filter stack
   for(let i=0;i<this.fileft-(this.fdrag?1:0);i++)drawFilterCone(1110,240-i*10,1);
   if(this.fdrag){if(Math.hypot(P.x-DC.x,P.y-DC.y)<170){g.globalAlpha=.7;circ(P.x,P.y,PR*.9,'#f6f2ea');g.globalAlpha=1}else drawFilterCone(P.x,P.y,1.1)}
   // ice bucket for iced
   if(p==='vice'){const bx=1080,by=600;g.fillStyle=chromeH(bx-130,bx+130);g.beginPath();g.moveTo(bx-130,by-130);g.lineTo(bx+130,by-130);g.lineTo(bx+116,by);g.lineTo(bx-116,by);g.fill();for(let i=0;i<10;i++)iceCube(bx-100+(i%5)*50,by-140-(i/5|0)*16,44,i,false);
    if(this.scoop){for(let i=0;i<3;i++)iceCube(P.x-30+i*28,P.y-10,40,i,false);g.fillStyle=chromeH(P.x-60,P.x+60);g.fillRect(P.x-60,P.y+8,120,16)}}
   // kettle
   if(p==='bloom'||p==='vpour'||p==='vgrind'||p==='vfilter'){const held=this.k.held,pour=this.pouring;
    if(pour&&(p==='bloom'||p==='vpour')){g.strokeStyle='rgba(235,240,245,.85)';g.lineWidth=4;g.beginPath();g.moveTo(this.k.x,this.k.y);for(let s=0;s<=1;s+=.1)g.lineTo(lerp(this.k.x,P.x,s)+Math.sin(T*30+s*8)*1.2,lerp(this.k.y,P.y,s));g.stroke();circ(P.x,P.y,8,'rgba(240,220,190,.6)')}
    this.kt=lerp(this.kt||0,held?(pour?1.05:.9):0,.2);drawKettle(this.k.x,this.k.y,this.kt,!held)}
  },1/3);
  if(p==='vpour'){const mk=this.marks(),tg=mk[mk.length-1],x=1070,y=150,h=380;g.save();rr(x+120,y,34,h,17);g.fillStyle='rgba(10,6,4,.75)';g.fill();const f=clamp(this.water/tg,0,1);rr(x+124,y+h-4-(h-8)*f,26,(h-8)*f,13);g.fillStyle='#c98a4a';g.fill();
   for(const m of mk){const yy=y+h-(h)*m/tg;g.fillStyle='#9fd36b';g.fillRect(x+112,yy-2,50,4);label(m+'g',x+80,yy,15,'#b7e08a')}g.restore();label(this.block?'استنى ينزل…':'صب ✓',x+137,y+h+26,17,this.block?'#ffb35c':'#b7e08a')}
  if((p==='bloom'&&this.wait<0||p==='vpour')&&this.bed>=1){const cv=Math.round(this.cov()*100),ed=Math.round(this.cov(true)*100),ok=cv>=90;label('البن المبلل '+cv.toLocaleString('ar-EG')+'٪',DC.x+330,DC.y+270,20,ok?'#b7e08a':'#ffb35c');label(ed>=75?'الأطراف ✓':'بلّل الأطراف',DC.x+330,DC.y+300,16,ed>=75?'#b7e08a':'#e8d9c2')}
  if(this.L>60)label('قرّب يفيض!',DC.x,60,26,'#ff8a6a')}};
for(const k of['vfilter','vgrind','bloom','vpour'])SC[k]=SC.v60;

// ================= v8 MATCHA: chawan, chashaku, furui sifter, chasen =================
const BW={x:600,y:385,R:196};
function bambooMat(){g.fillStyle='#b8965c';rr(BW.x-300,BW.y-270,600,560,16);g.fill();for(let x=BW.x-296;x<BW.x+300;x+=14){g.fillStyle=(x/14|0)%2?'#c9a86a':'#a8864e';g.fillRect(x,BW.y-266,10,552)}g.fillStyle='rgba(60,40,20,.35)';for(let y=BW.y-230;y<BW.y+280;y+=90)g.fillRect(BW.x-300,y,600,4)}
function chawan(fill,col,foam,T,o={}){const{x,y,R}=BW;circ(x+14,y+22,R+30,'rgba(0,0,0,.45)');
 circ(x,y,R+28,'#26221f');for(let i=0;i<60;i++){const a=i*.37,r=R+10+((i*7)%16);g.fillStyle=i%3?'rgba(140,124,100,.5)':'rgba(70,90,80,.5)';g.fillRect(x+Math.cos(a)*r,y+Math.sin(a)*r,5,5)}
 circ(x,y,R+12,'#3b352f');g.strokeStyle='#8f8270';g.lineWidth=6;g.beginPath();g.arc(x,y,R+18,Math.PI*1.05,Math.PI*1.7);g.stroke();
 circ(x,y,R+2,radial(x-30,y-40,10,R+2,[[0,'#d8cdb9'],[.75,'#a89a84'],[1,'#6e6354']]));
 for(let i=0;i<5;i++){g.fillStyle='rgba(90,110,95,.35)';g.beginPath();g.ellipse(x+Math.cos(i*1.3)*R*.9,y+Math.sin(i*1.3)*R*.9,14,40,i*1.3,0,7);g.fill()}
 circ(x,y,R*.36,'rgba(110,98,82,.35)');
 if(o.powder>0){const pr=R*.12+R*.22*Math.min(1,o.powder/2);for(let i=0;i<400*Math.min(1,o.powder/2);i++){const a=i*2.39996,r=pr*Math.sqrt((i*.618034)%1);g.fillStyle=i%5?'#7fae3c':'#5e8c2a';g.fillRect(x+Math.cos(a)*r,y+Math.sin(a)*r,4,4)}}
 if(fill>0){const lr=R*(.42+.55*clamp(fill,0,1)),c=col||[70,110,34];circ(x,y,lr,`rgb(${c.join(',')})`);
  if(o.clumps)for(const c2 of o.clumps){g.fillStyle='rgba(60,100,30,.9)';g.fillRect(x+c2.x,y+c2.y,c2.s,c2.s);g.fillStyle='rgba(150,200,90,.7)';g.fillRect(x+c2.x,y+c2.y,c2.s*.5,2)}
  if(foam>0){for(let i=0;i<600*foam;i++){const a=i*2.39996+T*.05,r=lr*Math.sqrt((i*.618034)%1);g.fillStyle=`rgba(${190+(i%3)*15},${225},${150},${.35+foam*.4})`;g.fillRect(x+Math.cos(a)*r,y+Math.sin(a)*r,3,3)}}
  g.fillStyle='rgba(255,255,255,.12)';g.beginPath();g.ellipse(x-lr*.35,y-lr*.45,lr*.35,lr*.12,-.4,0,7);g.fill()}}
function natsume(x,y){circ(x+10,y+14,78,'rgba(0,0,0,.4)');circ(x,y,76,'#1f3b22');circ(x,y,70,radial(x-20,y-24,4,70,[[0,'#3f6a3a'],[1,'#173018']]));g.strokeStyle='#c9a04a';g.lineWidth=6;g.beginPath();g.arc(x,y,72,0,7);g.stroke();circ(x,y,52,'#88b546');for(let i=0;i<90;i++){const a=i*2.4,r=48*Math.sqrt((i*.618)%1);g.fillStyle=i%4?'#9cc458':'#6f9a34';g.fillRect(x+Math.cos(a)*r,y+Math.sin(a)*r,4,4)}
 circ(x+110,y-40,58,'#1f3b22');circ(x+110,y-40,52,radial(x+96,y-56,4,52,[[0,'#3f6a3a'],[1,'#173018']]));g.strokeStyle='#c9a04a';g.lineWidth=5;g.beginPath();g.arc(x+110,y-40,54,0,7);g.stroke()}
function chashaku(x,y,a,heap){g.save();g.translate(x,y);g.rotate(a);g.fillStyle='#c79f5e';rr(0,-8,210,16,8);g.fill();g.fillStyle='#e2c28a';g.fillRect(6,-6,196,4);g.fillStyle='#8a6532';g.fillRect(120,-8,6,16);g.fillStyle='#b38a4a';g.beginPath();g.ellipse(-6,0,22,14,0,0,7);g.fill();if(heap){g.fillStyle='#88b546';g.beginPath();g.ellipse(-6,-2,18*heap+4,10*heap+3,0,0,7);g.fill()}g.restore()}
function furui(x,y,powder){circ(x+8,y+12,136,'rgba(0,0,0,.25)');g.strokeStyle='#b9bec6';g.lineWidth=12;g.beginPath();g.arc(x,y,130,0,7);g.stroke();g.save();g.beginPath();g.arc(x,y,124,0,7);g.clip();g.fillStyle='rgba(200,205,210,.14)';g.fillRect(x-124,y-124,248,248);g.fillStyle='rgba(230,235,240,.3)';for(let k=-124;k<124;k+=8){g.fillRect(x+k,y-124,2,248);g.fillRect(x-124,y+k,248,2)}
 if(powder>0){for(let i=0;i<160*Math.min(1,powder/2);i++){const a=i*2.39996,r=(40+30*Math.min(1,powder/2))*Math.sqrt((i*.618)%1);g.fillStyle=i%4?'#88b546':'#6f9a34';g.fillRect(x+Math.cos(a)*r,y+Math.sin(a)*r,4,4)}}g.restore();g.fillStyle='#8d939c';rr(x+124,y-10,120,20,8);g.fill()}
function chasen(x,y,T,whisking){g.save();circ(x+12,y+16,64,'rgba(0,0,0,.28)');for(let k=0;k<64;k++){const a=k*Math.PI/32,r1=18,r2=58+Math.sin(k*1.7+T*(whisking?40:0))*2;g.strokeStyle=k%2?'#e8cf98':'#c9a86a';g.lineWidth=3;g.beginPath();g.moveTo(x+Math.cos(a)*r1,y+Math.sin(a)*r1);g.lineTo(x+Math.cos(a)*r2,y+Math.sin(a)*r2);g.stroke()}
 circ(x,y,30,'#b38a4a');circ(x,y,22,'#d9b878');g.strokeStyle='#5a3a1a';g.lineWidth=3;g.beginPath();g.arc(x,y,26,0,7);g.stroke();g.fillStyle='rgba(255,255,255,.3)';g.fillRect(x-12,y-14,8,8);g.restore()}
SC.sift={enter(){this.fin=0;this.t=0;this.inS=0;this.bowl=0;this.heap=0;this.parts=[];this.la=null;O.mclumps=null;say('اضغط على علبة الماتشا عشان تغرف بالملعقة، وحطها في المنخل. غرفتين (٢ جرام). بعدها اضغط وحرّك دواير داخل المنخل عشان ينزل.');note('نخل الماتشا')},
 down(){if(Math.hypot(P.x-1010,P.y-230)<90&&this.inS+this.bowl+this.heap<1.5&&!this.heap){this.heap=1;tone(520,.06,.03,'triangle');return}this.rub=Math.hypot(P.x-BW.x,P.y-BW.y)<130},
 move(){},up(){if(this.heap&&Math.hypot(P.x-BW.x,P.y-BW.y)<140){this.inS+=1;this.heap=0;tone(380,.06,.03,'triangle');say(this.inS+this.bowl<2?'غرفة كمان.':'الحين اضغط وحرّك دواير داخل المنخل.')}else if(this.heap&&!P.down){}this.rub=false;this.la=null;scrapeSet(0)},
 update(dt){this.t+=dt;if(this.rub&&P.down&&this.inS>0){const a=Math.atan2(P.y-BW.y,P.x-BW.x);if(this.la!==null){let d=a-this.la;if(d>Math.PI)d-=7;if(d<-Math.PI)d+=7;const amt=Math.min(this.inS,Math.abs(d)*.12);this.inS-=amt;this.bowl+=amt;scrapeSet(Math.min(.1,Math.abs(d)*2));for(let k=0;k<Math.min(10,Math.abs(d)*60);k++)this.parts.push({x:BW.x+rnd(-100,100),y:BW.y+rnd(-100,100),t:0})}this.la=a}
  for(const p of this.parts){p.t+=dt;p.y+=dt*20}this.parts=this.parts.filter(p=>p.t<.4);
  if(this.bowl>1.9&&this.inS<.05&&!this.fin){this.fin=1;scrapeSet(0);tone(880,.1,.04);say('تم ✓ ٢ جرام منخولة.');setTimeout(()=>{O.mg=this.bowl;done(1,this.bowl.toFixed(1)+' جرام · منخول ناعم')},900)}},
 draw(){const T=this.t;lowres(()=>{cafeWall();bambooMat();chawan(0,null,0,T,{powder:this.bowl});furui(BW.x,BW.y,this.inS);for(const p of this.parts){g.fillStyle=`rgba(140,190,80,${1-p.t/.4})`;g.fillRect(p.x,p.y,3,3)}
  natsume(1010,230);const hx=this.heap?P.x:1000,hy=this.heap?P.y:420;chashaku(hx+8,hy,this.heap?-.4:.2,this.heap);
  if(this.rub&&P.down&&this.inS>0)chashaku(P.x+6,P.y,T*3%6.28,0)},1/3);label('ماتشا',1010,330,18,'#d8e8c0');label((this.bowl).toFixed(1)+' / ٢ جرام',BW.x,670,22,'#b7e08a')}};
SC.mwater={enter(){this.w=0;this.t=0;this.k={x:900,y:260,held:false};this.on=false;this.press=false;this.pt=0;this.fin=false;this.cl=Array.from({length:26},()=>({x:rnd(-90,90),y:rnd(-90,90),s:rnd(6,14)}));say(`اضغط على الغلاية عشان تشيلها، وبعدين اضغط وثبّت فوق الطاسة. شوية ماي ٨٠° بس للخفق: ${D.mw} جرام.`);note('الماي')},
 down(){const k=this.k;if(!k.held){if(Math.abs(P.x-(k.x+190))<230&&Math.abs(P.y-(k.y+180))<180){k.held=true;tone(260,.06,.03,'triangle');say('الحين اضغط وثبّت فوق الطاسة عشان تصب.')}else say('اضغط على الغلاية أول عشان تشيلها.');return}this.press=true;this.pt=0},
 up(){this.press=false;setG(noiseG,0);if(!this.fin&&this.w>2)say('كمّل الصب، باقي '+Math.round(D.mw-this.w)+' جرام.')},
 update(dt){this.t+=dt;if(this.press)this.pt+=dt;const inn=Math.hypot(P.x-BW.x,P.y-BW.y)<BW.R;const on=this.on=this.k.held&&this.press&&this.pt>.15&&inn&&!this.fin;
  if(on){this.w+=22*dt;setG(noiseG,.016,650);if(this.w>=D.mw){this.fin=true;this.press=false;setG(noiseG,0);tone(880,.1,.04);say('تم ✓ الكمية مضبوطة.');O.mw=this.w;O.mclumps=this.cl.length;setTimeout(()=>done(1,this.w.toFixed(0)+' جرام'),900)}}else setG(noiseG,0);
  for(const c of this.cl){c.x+=Math.sin(this.t+c.s)*dt*8;c.y+=Math.cos(this.t*.8+c.s)*dt*8}const h=this.k.held,tx=h?P.x:900,ty=h?P.y-70:260;this.k.x=lerp(this.k.x,tx,Math.min(1,dt*12));this.k.y=lerp(this.k.y,ty,Math.min(1,dt*12))},
 draw(){const T=this.t,f=clamp(this.w/90,0,1);lowres(()=>{cafeWall();bambooMat();chawan(this.w>3?f:0,[lerp(90,62,f)|0,lerp(130,104,f)|0,40],0,T,{powder:this.w<6?2:0,clumps:this.w>3?this.cl.slice(0,Math.max(0,26-(this.w/1.5|0))):null});
  if(this.on){g.strokeStyle='rgba(235,240,245,.85)';g.lineWidth=4;g.beginPath();g.moveTo(this.k.x,this.k.y);g.lineTo(P.x,P.y);g.stroke();for(let i=0;i<4;i++){g.fillStyle='rgba(255,255,255,.2)';g.fillRect(P.x+rnd(-30,30),P.y-rnd(0,60),6,6)}}
  g.globalAlpha=this.k.held?.55:1;drawKettle(this.k.x,this.k.y,this.on?.35:0,!this.k.held);g.globalAlpha=1},1/3);label(this.w.toFixed(0)+' / '+D.mw+' جرام · ٨٠°',BW.x,680,22,'#b7e08a')}};
SC.whisk={enter(){this.f=0;this.t=0;this.lsg=0;this.flips=[];this.big=[];this.lx=P.x;this.fine=0;this.fin=0;
  say('اضغط وثبّت، وحرّك المخفقة بسرعة يمين ويسار على شكل M أو W. الدوران ما يطلّع رغوة. كمّل لين الرغوة تصير ناعمة.');note('الخفق')},
 down(){},up(){if(this.fin)return;if(this.f>.05&&this.f<=.6)say('كمّل الخفق، الرغوة لسا قليلة.');if(this.f>.6&&$('next').hidden)nextBtn('خلاص',()=>{O.whisk=this.f;const big=this.big.length;done(clamp(this.f/.9,0,1)*(big>8?.8:1),'رغوة '+Math.round(this.f*100)+'٪'+(big>8?' · فقاعات كبيرة':' · ناعمة'))})},
 update(dt){this.t+=dt;const vx=(P.x-this.lx)/Math.max(dt,.001);this.lx=P.x;const inB=Math.hypot(P.x-BW.x,P.y-BW.y)<BW.R*.85;
  if(P.down&&inB){const sg=Math.sign(vx);if(Math.abs(vx)>250&&sg!==this.lsg){this.flips.push(this.t);this.lsg=sg;tone(2400+rnd(-300,300),.025,.012,'triangle')}this.flips=this.flips.filter(t=>this.t-t<.8);const rate=this.flips.length/.8;
   this.f=Math.min(1,this.f+dt*clamp((rate-2)/10,0,1)*.2);setG(noiseG,clamp(rate/40,0,.08),2800);if(Math.random()<dt*10*(1-this.f))this.big.push({x:rnd(-140,140),y:rnd(-140,140),r:rnd(6,14),t:0,life:rnd(.6,1.6)});if(rate>6)for(const b of this.big)b.life-=dt*1.5}
  else{setG(noiseG,0);this.f=Math.max(0,this.f-dt*.008)}
  for(const b of this.big)b.t+=dt;this.big=this.big.filter(b=>b.t<b.life);if(this.f>=.93&&!this.fin){this.fin=1;$('next').hidden=true;setG(noiseG,0);tone(880,.1,.04);say('تم ✓ الرغوة ناعمة.');O.whisk=this.f;setTimeout(()=>done(1,'رغوة ناعمة'),900)}},
 draw(){const T=this.t,f=this.f;lowres(()=>{cafeWall();bambooMat();const fl=clamp((O.mw||60)/90,0,1);chawan(fl,[lerp(62,150,f)|0,lerp(104,186,f)|0,lerp(40,92,f)|0],f,T);
  for(const b of this.big){const x=BW.x+b.x,y=BW.y+b.y;g.strokeStyle=`rgba(225,240,200,${.8*(1-b.t/b.life)})`;g.lineWidth=2;g.beginPath();g.arc(x,y,b.r,0,7);g.stroke();g.fillStyle='rgba(255,255,255,.6)';g.fillRect(x-b.r*.4,y-b.r*.5,3,3)}
  if(P.x>0)chasen(P.x,P.y,T,P.down);else chasen(1040,420,T,false)},1/3);meter(1150,170,360,f,[.85,1],'الرغوة','#b7d98a')}};

// ================= loop =================
let last=performance.now();
function loop(t){if(!ACT)return;const dt=Math.min(.05,(t-last)/1000);last=t;
 try{
 if(fadeTo){snapX.clearRect(0,0,W,H);snapX.drawImage(C,0,0);const s=fadeTo;fadeTo=null;enter(s);xf=1}
 if(cur){cur.update&&cur.update(dt);cur.draw();if(xf>0){g.save();g.globalAlpha=xf*xf;const z=1+(1-xf)*.06;g.translate(W/2,H/2);g.scale(z,z);g.drawImage(SNAP,-W/2,-H/2);g.restore();xf=Math.max(0,xf-dt*2.6)}drawTicket()}
 }catch(err){console.error(err);g=MAING;g.setTransform(1,0,0,1,0,0)}
 requestAnimationFrame(loop)}
$('hgt').addEventListener('input',e=>{cur&&cur.setH&&cur.setH(e.target.value/100)});
// ================= link to the story =================
const ALIAS={flatwhite:'flat',flat:'flat',latte:'latte',cappuccino:'cappuccino',americano:'americano',espresso:'espresso',v60:'v60',matcha:'mlatte',mlatte:'mlatte'};
function finish(){const n=Math.max(1,O.res.length),avg=O.res.reduce((a,r)=>a+r.score,0)/n;
 const reaction=avg>.82?'delighted':avg>.6?'satisfied':avg>.4?'neutral':'disappointed';
 const r={made:O.id,madeName:D.name,orderMatch:true,mismatches:[],score:Math.round(avg*100),reaction,drink:null,bar2:true,
  steps:O.res.map(x=>({step:STEPN[x.step],score:+x.score.toFixed(2),txt:x.txt}))};
 close();const f=RES;RES=null;if(f)f(r)}
function close(){ACT=false;fadeTo=null;quiet();ROOT.hidden=true;document.documentElement.style.overflow=''}
function pick(order){const want=(order.accept||[order.recipe]).map(k=>ALIAS[k]).filter(Boolean);let ids=[...new Set(want)];
 const sug=ALIAS[order.suggest];if(sug&&ids.includes(sug))ids=[sug,...ids.filter(k=>k!==sug)];
 if(!ids.length)ids=['americano'];if(ids.length===1)return Promise.resolve(ids[0]);
 return new Promise(res=>{$('frame').hidden=true;$('steps').innerHTML='';say(`${order.customer||'الزبون'}: ${order.note||''}`);note('وش تسوي؟');
  const box=$('pick');box.hidden=false;box.innerHTML=ids.map(k=>`<button data-id="${k}">${DRINKS[k].name}</button>`).join('');
  box.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>{ac();tone(330,.12,.04,'triangle');box.hidden=true;box.innerHTML='';$('frame').hidden=false;res(b.dataset.id)}));
  box.querySelector('button').focus()})}
async function start(order={}){if(ACT)return null;ACT=true;ROOT.hidden=false;ROOT.scrollTop=0;document.documentElement.style.overflow='hidden';
 cur=null;D=null;fadeTo=null;xf=0;$('next').hidden=true;$('alt').hidden=true;$('hwrap').hidden=true;
 await new Promise(r=>{if(BAR.complete&&BAR.naturalWidth)r();else BAR.addEventListener('load',r,{once:true})});
 const id=await pick(order);WANT='hot';
 newOrder(id,{cust:order.customer,line:order.note});last=performance.now();requestAnimationFrame(loop);
 return new Promise(r=>{RES=r})}
window.Bar2={start,active:()=>ACT};
window.__B2={SC,go,newOrder,finish,get cur(){return cur},get O(){return O},get D(){return D},get stepI(){return stepI},jump(st){stepI=D.steps.indexOf(st);fadeTo=null;go(SC[st]);setSteps()}};
})();
