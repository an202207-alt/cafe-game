/* memories.js — محتوى الذكريات اللي تنلعب
   MEMORIES.abd  : ذكرى عبدالله — the office at night. Same events and lines as his original text memory,
                   now played: finish the report, print it, the scream, switch off the screen and hide, the steps,
                   the manager's call. Missing the hiding doesn't change history: the memory pulls you back.
   MEMORIES.girl : ذكرى الزبونة (Chapter 00 only, experimental) — her room, the old chat on her phone.
   All art is drawn in code at 344×192 (each unit = 4 screen pixels), temporary until final pixel art. */
(()=>{'use strict';
const R=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
const A='عبدالله',N='الزبونة';
// mirror-aware pixel painter for characters: dx is measured from the character's centre, facing right
function painter(g,x,y,dir){return(dx,dy,w,h,c)=>{const X=dir>0?x+dx:x-dx-w;if(typeof c==='function'){for(let j=0;j<h;j++)for(let i=0;i<w;i++){g.fillStyle=c(X+i,y+dy+j);g.fillRect(X+i,y+dy+j,1,1)}}else{g.fillStyle=c;g.fillRect(X,y+dy,w,h)}}}
const shemagh=(px,py)=>((px+py)&1)?'#b5433a':((px>>1)+(py>>1))&1?'#efe2d4':'#d8c3b4';
function glow(g,x,y,r,col,a){const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,`rgba(${col},${a})`);gr.addColorStop(1,`rgba(${col},0)`);g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)}

// ───────────── Abdullah (small full-body sprite for the memory) ─────────────
function drawAbd(g,x,y,dir,f,pose,S){const p=painter(g,x,y,dir);const skin='#c68a5c',thobe='#e6dfcf',sh='#cbc2ad';
 if(pose==='crouch'||pose==='phone'){
  p(-6,-2,13,2,'#2a2320');                         // feet
  p(-6,-17,12,15,thobe);p(3,-17,3,15,sh);         // thobe folded, knees
  p(-7,-20,4,10,shemagh);p(-5,-20,11,2,shemagh);
  p(1,-12,4,5,'#dcd4c2');p(4,-8,2,2,skin);         // arm round the knees
  p(-2,-26,5,6,skin);p(-2,-21,5,1,'#4a3020');p(2,-24,1,1,'#2a1a12');
  p(-4,-28,7,3,shemagh);p(-4,-26,2,7,shemagh);p(-4,-28,7,1,'#121212');
  if(pose==='phone'){p(2,-24,2,7,'#dcd4c2');p(3,-27,2,4,'#203048');p(3,-26,1,2,'#9fd0ff')}
  return}
 const st=[[-4,1],[-5,3],[-4,1],[-1,-5]][f]||[-4,1];
 p(st[0],-2,3,2,'#2a2320');p(st[1],-2,3,2,'#2a2320');
 const sw=f%2?1:0;
 p(-5,-30,11,28,thobe);p(3,-30,3,28,sh);p(-5-sw,-4,12+sw,2,thobe);p(0,-29,1,8,'#d4ccb8');
 const arm=[0,1,0,-1][f]||0;p(1+arm,-29,3,13,'#dcd4c2');p(1+arm,-16,3,2,skin);
 p(-6,-33,4,12,shemagh);p(-5,-31,11,2,shemagh);
 p(-2,-37,5,6,skin);p(-2,-32,5,1,'#4a3020');p(2,-35,1,1,'#2a1a12');p(3,-34,1,1,'#a86a42');
 p(-4,-39,7,3,shemagh);p(-4,-37,2,7,shemagh);p(-4,-39,7,1,'#121212');p(-4,-37,1,1,'#121212')}

// ───────────── The Girl (small full-body sprite) ─────────────
function drawGirl(g,x,y,dir,f,pose,S){const p=painter(g,x,y,dir);const skin='#c08262',hair='#1e1418',pink='#a8345e',coat='#17141b',top='#25202a';
 if(pose==='sit'||pose==='sitphone'){          // sitting on the bed edge
  const by=y-24;const q=painter(g,x,by,dir);
  q(-3,0,10,4,coat);q(5,0,3,22,coat);q(6,20,3,2,'#2a2320');          // thighs on the bed, lower legs down
  q(-5,-16,9,17,coat);q(-2,-15,4,12,top);
  q(-5,-25,9,13,hair);q(-4,-21,1,7,pink);q(0,-23,4,6,skin);q(3,-21,1,1,'#2a1a12');q(2,-18,2,1,'#8a3d3d');q(-1,-19,1,1,'#d9d0c0');
  if(pose==='sitphone'){q(2,-12,4,3,'#2a2430');q(4,-14,2,4,'#0c1428');q(4,-13,1,2,'#9fd0ff');glow(g,dir>0?x+5:x-5,by-13,10,'150,200,255',.25)}
  else q(2,-8,3,2,skin);
  return}
 const st=[[-3,1],[-4,3],[-3,1],[-1,-4]][f]||[-3,1];
 p(st[0],-2,3,2,'#2a2320');p(st[1],-2,3,2,'#2a2320');
 const sw=f%2?1:0;
 p(-5,-28,10,26,coat);p(-2,-27,4,14,top);p(-5-sw,-4,11+sw,2,coat);p(-4,-14,1,6,'#4a2e3a');p(3,-14,1,6,'#4a2e3a');
 const arm=[0,1,0,-1][f]||0;
 if(pose==='mirror'){p(2,-30,3,8,coat);p(3,-34,2,3,skin)}else{p(2+arm,-27,3,13,coat);p(2+arm,-15,3,2,skin)}
 p(-5,-38,9,15,hair);p(-4,-34,1,8,pink);p(0,-36,4,6,skin);p(3,-34,1,1,'#2a1a12');p(2,-31,2,1,'#8a3d3d');p(-1,-32,1,2,'#d9d0c0');p(-5,-39,8,2,hair)}

// ═════════════════════════ ذكرى عبدالله: المكتب ═════════════════════════
const OFFICE={
 id:'abd',floor:160,minX:76,maxX:336,spawn:236,spawnDir:-1,speed:.95,music:[0,600],rain:.025,
 state:{phase:'intro',typed:0,typedDone:false,printed:false,printing:false,screenOff:false,shadows:0,mgrDoor:0,officeLight:true,figure:null,ringing:false,seen:{},rewinds:0},
 player:drawAbd,
 ambience(M){M.amb.hum(58,.012);M.amb.noise('ac',260,.015);M.amb.every('clock',1000,()=>M.sfx.tick())},
 step(M){M.sfx.step(.03)},
 onDown(M){const S=M.S;if(S.phase==='hide'&&S.x>204&&S.x<262&&S.pose!=='crouch'){S.pose='crouch';M.sfx.swish()}},
 draw(g,S){
  // walls, ceiling, floor
  R(g,0,0,344,192,'#1b2230');R(g,0,0,344,12,'#11151f');for(const lx of[96,176,236,300])R(g,lx,10,24,2,lx===236?'#c9d6f0':'#1e2533');
  R(g,0,146,344,14,'#151a26');R(g,0,160,344,32,'#222733');for(let i=0;i<344;i+=22)R(g,i,160,1,32,'#1d212c');R(g,0,160,344,1,'#2b3242');
  // the night window
  R(g,98,20,204,74,'#2b3446');const sky=g.createLinearGradient(0,22,0,90);sky.addColorStop(0,'#090d1a');sky.addColorStop(1,'#16203a');g.fillStyle=sky;g.fillRect(100,22,200,70);
  for(const[bx,bw,bh]of[[100,18,30],[118,12,44],[132,22,26],[156,16,52],[174,26,34],[202,14,40],[218,24,22],[244,18,48],[264,20,30],[286,14,38]]){R(g,bx,92-bh,bw,bh,'#0c1222');for(let wy=92-bh+3;wy<88;wy+=5)for(let wx=bx+2;wx<bx+bw-2;wx+=4)if(((wx*7+wy*13)%11)<2)R(g,wx,wy,1,2,'#e8c46a')}
  R(g,100,86,200,6,'#0f1526');for(let i=0;i<8;i++){const cx=(S.t*.6+i*61)%240+80;if(cx>100&&cx<298)R(g,cx,88,2,1,i%3?'#ff9a3c':'#fff2d0')}
  for(const mx of[166,234])R(g,mx,20,3,74,'#2b3446');
  R(g,96,94,208,3,'#2f3a50');
  // wall clock
  R(g,80,34,12,12,'#2f3a50');R(g,81,35,10,10,'#d9dde6');R(g,86,36,1,4,'#222');R(g,86,40,3,1,'#222');
  // manager's office (glass wall with blinds, warm light)
  const lit=S.officeLight;R(g,0,18,74,128,'#2a2f3c');R(g,2,20,70,126,lit?'#7a5c34':'#20242e');
  if(lit)for(let by=22;by<146;by+=4)R(g,2,by,70,1,'#5a4224');
  if(S.shadows&&lit){const w=Math.sin(S.t*.09)*3;R(g,14+w,70,8,60,'#3a2a18');R(g,16+w,62,5,8,'#3a2a18');if(S.shadows>1){R(g,30-w*1.6,74,9,58,'#2e2214');R(g,32-w*1.6,66,5,8,'#2e2214')}}
  R(g,42,60,26,100,'#232833');R(g,44,62,22,96,lit?'#8a6a3e':'#1c2029');if(lit)for(let by=64;by<156;by+=4)R(g,44,by,22,1,'#6a4e2c');R(g,62,108,2,6,'#c9c2b0');
  if(S.mgrDoor>0){const o=S.mgrDoor;R(g,44,62,22*o,96,'#f0c27a');g.fillStyle=`rgba(240,190,110,${.28*o})`;g.beginPath();g.moveTo(66,160);g.lineTo(44,160);g.lineTo(44+150*o,192);g.lineTo(66+190*o,192);g.fill()}
  if(lit)glow(g,40,100,60,'240,180,100',.12);
  // Faisal's desk + chair with his bag
  R(g,98,134,52,4,'#3a3f4c');R(g,100,138,2,22,'#2a2e38');R(g,146,138,2,22,'#2a2e38');R(g,114,116,20,16,'#0e121b');R(g,122,132,4,2,'#2a2e38');R(g,104,128,8,6,'#cfd3dc');
  R(g,152,124,10,4,'#252a36');R(g,160,108,3,20,'#252a36');R(g,156,140,2,20,'#20242e');R(g,151,126,9,9,'#3d4a35');
  // Abdullah's desk (top + monitor; the front panel is drawn in front of him)
  R(g,204,134,56,4,'#3a3f4c');R(g,222,112,22,20,'#151a26');
  if(!S.screenOff){R(g,224,114,18,15,'#3d6fb3');for(let i=0;i<Math.min(S.typed,7);i++)R(g,226,116+i*2,4+((i*5)%9),1,'#d7e6ff');if(S.typedDone)R(g,226,128,9,1,'#9fe0a0');glow(g,233,122,34,'110,160,255',.22)}
  else{R(g,224,114,18,15,'#0b0e16');R(g,226,115,3,1,'#1c2333')}
  R(g,231,132,4,2,'#2a2e38');R(g,208,128,10,6,'#d6d9e0');R(g,209,126,8,2,'#bfc4ce');R(g,248,128,5,6,'#d9d2c4');R(g,253,129,1,3,'#d9d2c4');
  // printer + water cooler + plant
  R(g,276,134,28,26,'#2a2f3c');R(g,278,120,24,14,'#c8ccd4');R(g,280,118,20,3,'#a9aeb8');R(g,281,127,18,2,'#3a3f4c');
  if(S.printing)R(g,282,124+Math.min(4,(S.t%40)/10),16,3,'#f4f4f0');if(S.printed&&!S.paperTaken)R(g,282,125,16,3,'#f4f4f0');
  R(g,312,124,14,36,'#cfd4dd');R(g,314,104,10,20,'#7fb3d9');R(g,316,106,3,16,'#a9d3ef');R(g,316,134,4,2,'#3a6fd0');
  R(g,332,138,9,22,'#3a2a22');R(g,330,124,4,14,'#2f5a3a');R(g,336,120,4,18,'#3c6e46');R(g,333,116,3,10,'#2f5a3a');
  // the light above his desk, the only one on
  if(!S.screenOff||S.phase!=='hide')glow(g,246,40,90,'200,215,255',.09);
  // the manager walking out (a shape against the light, never seen clearly)
  if(S.figure){const fx=Math.round(S.figure.x),b=Math.abs(Math.sin(S.figure.w))*1;R(g,fx-5,160-42+b,10,40,'#06080d');R(g,fx-3,160-49+b,7,7,'#06080d');R(g,fx-6,160-40+b,1,26,'#4a3824');R(g,fx-4,160-48+b,1,5,'#4a3824');g.fillStyle='rgba(0,0,0,.35)';g.fillRect(fx-8,159,16,2)}
 },
 drawFront(g,S){
  R(g,98,138,52,3,'#2e333f');
  R(g,204,138,56,22,'#2e333f');R(g,206,140,52,1,'#3a404e');R(g,228,146,12,1,'#4a5162');
  if(S.ringing&&S.t%20<12)glow(g,S.x+3,146,12,'150,200,255',.5);
  // dark blue night grade + vignette so it doesn't feel like the café
  g.fillStyle='rgba(10,18,40,.28)';g.fillRect(0,0,344,192);const v=g.createRadialGradient(200,100,60,200,100,240);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.55)');g.fillStyle=v;g.fillRect(0,0,344,192)},
 update(S,M){if(S.figure){const F=S.figure;if(F.to!=null){const d=F.to-F.x;if(Math.abs(d)<.6){F.x=F.to;F.to=null}else{F.x+=Math.sign(d)*.55;F.w+=.12;if(Math.floor(F.w/Math.PI)!==F.ls){F.ls=Math.floor(F.w/Math.PI);M.sfx.hardStep(.04+.08*(1-Math.abs(F.x-232)/180))}}}}},
 objects:[
  {id:'pc',x:216,y:108,w:32,h:28,reach:20,label:'كمبيوترك',when:S=>S.phase==='work'&&!S.typedDone,async use(M){const S=M.S;M.goal('اكتب التقرير: اضغط أي زر أو المس الشاشة');
    await new Promise(res=>{const hit=e=>{if(e.type==='keydown'&&(e.repeat||/^F\d/.test(e.key)))return;if(e.type==='keydown')e.preventDefault();S.typed++;M.sfx.key();if(S.typed>=10){removeEventListener('keydown',hit,true);M.dom.removeEventListener('pointerdown',hit,true);setTimeout(res,350)}};addEventListener('keydown',hit,true);M.dom.addEventListener('pointerdown',hit,true)});
    S.typedDone=true;M.sfx.click()}},
  {id:'printer',x:276,y:116,w:28,h:20,label:'الطابعة',when:S=>S.phase==='work'&&S.typedDone,async use(M){const S=M.S;S.printing=true;M.sfx.print();await M.wait(1300);S.printing=false;S.printed=true;M.sfx.paper();await M.wait(400);S.paperTaken=true}},
  {id:'faisal',x:100,y:110,w:62,h:28,label:'مكتب فيصل',when:S=>S.phase==='work',async use(M){M.S.seen.faisal=1;await M.say('','مكتب فيصل. شنطته للحين على الكرسي.','nar');M.hide()}},
  {id:'window',x:150,y:30,w:60,h:50,label:'الشباك',when:S=>S.phase==='work',async use(M){M.S.seen.window=1;await M.say('','الشارع فاضي. بس أنوار سيارات بعيدة تمر... وتختفي.','nar');M.hide()}},
  {id:'mug',x:246,y:124,w:10,h:10,reach:14,label:'كوب القهوة',when:S=>S.phase==='work',async use(M){M.S.seen.mug=1;await M.say('','قهوة من العصر. بردت من زمان.','nar');M.hide()}},
  {id:'door',x:40,y:60,w:30,h:100,reach:40,label:'مكتب المدير',when:S=>S.phase==='work',async use(M){M.S.seen.door=1;await M.say('','باب المدير مسكّر، ونوره شغّال. أصوات واطية من جوّا.','nar');M.hide()}},
  {id:'cooler',x:310,y:102,w:18,h:58,label:'برّادة الموية',when:S=>S.phase==='work',async use(M){M.S.seen.cooler=1;M.sfx.glass();await M.say('','يصب موية. صوت البرّادة عالي في المكتب الفاضي.','nar');M.hide()}},
  {id:'screen',x:216,y:108,w:32,h:28,reach:26,fromCrouch:true,label:'طفّ الشاشة',when:S=>S.phase==='hide'&&!S.screenOff,async use(M){M.S.screenOff=true;M.sfx.click()}},
  {id:'hide',x:204,y:136,w:56,h:24,reach:28,label:'اختبي ورا المكتب',when:S=>S.phase==='hide'&&S.pose!=='crouch',async use(M){await M.walkTo(Math.max(214,Math.min(250,M.S.x)));M.S.pose='crouch';M.sfx.swish()}},
  {id:'phone',x:210,y:132,w:40,h:28,reach:60,fromCrouch:true,label:'رد على الجوال',when:S=>S.ringing,async use(M){M.S.ringing=false;M.unloop('buzz');M.S.pose='phone';M.sfx.click()}}],
 async script(M){const S=M.S;
  await M.card('ذكرى عبدالله','قبل ٨ سنين. الشركة فاضية، والساعة ١١ بالليل.');
  M.hint('تمشي بالأسهم أو بلمس الأرض. تستخدم الأشياء بزر E أو بلمسها.');
  S.phase='work';M.goal('خلّص التقرير على كمبيوترك');M.unlock();
  await M.used('pc');M.goal('اطبع التقرير');
  await M.used('printer');M.goal('');M.lock();await M.wait(900);
  // the scream (his original lines)
  S.shadows=2;M.sfx.thud();M.flash(.18);
  await M.say('','عبدالله متأخر يخلّص تقرير... وفجأة صراخ من مكتب المدير.','nar');
  await M.say('صوت','يا فيصل لا تسويها!','');
  M.hide();S.phase='hide';
  let beat=900;M.amb.every('heart',beat,()=>M.sfx.heart(.1));
  // switch off the screen and hide. If the steps come first, the memory pulls him back: it didn't happen that way.
  for(;;){S.screenOff=false;S.pose='stand';M.reset('screen');M.reset('hide');M.goal('طفّ الشاشة واختبي ورا مكتبك');M.unlock();
   const t0=performance.now(),limit=S.rewinds?16000:12000;
   await M.until(()=>(S.screenOff&&S.pose==='crouch')||(performance.now()-t0>limit&&!window.CAFE.busy));
   if(S.screenOff&&S.pose==='crouch')break;
   M.lock();M.goal('');M.sfx.door();S.mgrDoor=.35;M.flash(.75);await M.wait(500);
   await M.say('','...لا. ما صار كذا.','nar');M.hide();S.mgrDoor=0;S.rewinds++;S.x=200;S.dir=1;await M.wait(400)}
  M.lock();M.goal('');
  await M.say('','يطفي شاشته ويختبي ورا المكتب. خطوات تقرب... وتبعد.','nar');M.hide();
  // the steps: the door opens, someone walks toward his desk, stops, and walks back
  M.unloop('heart');M.amb.every('heart2',620,()=>M.sfx.heart(.14));
  M.sfx.door();for(let i=0;i<=10;i++){S.mgrDoor=i/10;await M.wait(40)}S.shadows=0;
  S.figure={x:58,w:0,to:194};await M.until(()=>S.figure.to==null);
  await M.wait(2400);
  S.figure.to=56;await M.until(()=>S.figure.to==null);S.figure=null;
  M.sfx.door();for(let i=10;i>=0;i--){S.mgrDoor=i/10;await M.wait(40)}S.officeLight=false;M.sfx.click();
  M.unloop('heart2');M.amb.every('heart',1000,()=>M.sfx.heart(.08));await M.wait(1600);
  // the call
  S.ringing=true;M.amb.every('buzz',900,()=>M.sfx.buzz());
  await M.say('','جواله يرن. المتصل: المدير.','nar');M.hide();
  M.goal('رد على الجوال');M.unlock();
  await M.used('phone');M.lock();M.goal('');
  await M.say('المدير','وينك؟','');
  await M.say(A,'(يهمس) ...في البيت.','');
  M.hide();M.unloop('heart');await M.wait(1800)}};

// ═════════════════════════ ذكرى الزبونة: غرفتها (Chapter 00 only) ═════════════════════════
const CHAT=[{d:'٣ مارس'},{h:1,t:'وصلتي البيت؟'},{t:'إي توني. شكراً على اليوم'},{h:1,t:'أنا اللي أشكرك.'},{t:'تصبح على خير'},{h:1,t:'وأنتِ من أهله. ولا تسهرين على الجوال'},
 {d:'١٨ أكتوبر'},{t:'ليه ما ترد؟'},{t:'طيب على الأقل قول إنك بخير'},{h:1,t:'أنا بخير.'},{h:1,t:'بس خلينا نوقف هنا.'},{t:'...'},{d:'آخر ظهور: قبل سنة'}];
function chatUI(M){return new Promise(done=>{
 const css=document.getElementById('chatcss')||Object.assign(document.createElement('style'),{id:'chatcss',textContent:`
.mchat{position:absolute;z-index:4;left:4%;top:5%;width:min(30%,300px);height:88%;background:#0b0e17;border:3px solid #2c2f3c;border-radius:18px;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 60px #000c;font-family:Tajawal,sans-serif;direction:rtl;animation:mup .5s}
@keyframes mup{from{transform:translateY(8%);opacity:0}}
.mchat header{background:#151a26;color:#e8eefc;padding:8px 12px;font-weight:800;font-size:clamp(13px,1.6cqi,17px);display:flex;align-items:center;gap:8px}
.mchat header i{display:inline-grid;place-items:center;width:1.8em;height:1.8em;border-radius:50%;background:#3b4560;font-style:normal}
.mchat .ms{flex:1;overflow-y:auto;padding:8px;display:flex;flex-direction:column;gap:6px}
.mchat .b{max-width:82%;padding:4px 10px;border-radius:12px;font-size:clamp(12px,1.5cqi,16px);line-height:1.45;animation:mup .3s}
.mchat .b.me{align-self:flex-start;background:#4a2e44;color:#fbe9f2}.mchat .b.him{align-self:flex-end;background:#232a3a;color:#dde5f6}
.mchat .d{align-self:center;color:#7d88a6;font-size:clamp(11px,1.3cqi,14px)}
.mchat footer{display:grid;gap:6px;padding:8px}.mchat footer button{font:700 clamp(13px,1.6cqi,16px) Tajawal,sans-serif;min-height:40px;border-radius:10px;border:1px solid #3b4560;background:#151a26;color:#e8eefc;cursor:pointer}
.mchat footer button.del{color:#ff9a9a;border-color:#6a2c2c}.mchat .tap{color:#7d88a6;text-align:center;font-size:clamp(11px,1.3cqi,14px);padding:6px}
.mchat .sheet{position:absolute;inset:auto 0 0 0;background:#151a26;border-top:1px solid #3b4560;padding:12px;display:grid;gap:8px;color:#e8eefc;font-size:clamp(13px,1.5cqi,16px);animation:mup .3s}
.mchat .shake{animation:sh .12s 6}@keyframes sh{50%{transform:translateX(3px)}}`});document.head.appendChild(css);
 const el=document.createElement('div');el.className='mchat';el.innerHTML='<header><i>م</i>م</header><div class="ms"></div><div class="tap">المس الشاشة عشان تكمل القراءة</div><footer hidden></footer>';M.dom.appendChild(el);
 const ms=el.querySelector('.ms'),ft=el.querySelector('footer'),tap=el.querySelector('.tap');let i=0,busy=false;
 const thoughts={5:['','كان يقولها كل ليلة... وهي كل ليلة تسهر.'],11:['','آخر رسالة منها: ثلاث نقاط. ما عرفت تكتب غيرها.']};
 async function next(){if(busy||i>=CHAT.length)return;const m=CHAT[i];const b=document.createElement('div');b.className=m.d?'d':'b '+(m.h?'him':'me');b.textContent=m.d||m.t;ms.appendChild(b);ms.scrollTop=ms.scrollHeight;M.sfx.tick();
  const th=thoughts[i];i++;if(th){busy=true;await M.say(th[0],th[1],'nar');M.hide();busy=false}
  if(i>=CHAT.length){tap.hidden=true;ft.hidden=false;ft.innerHTML='<button class="del">حذف المحادثة</button><button class="lock">قفّل الجوال</button>'}}
 el.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;e.stopPropagation();next()});
 const key=e=>{if((e.code==='Space'||e.code==='Enter'||e.code==='KeyE')&&!busy&&!window.CAFE.busy&&i<CHAT.length){e.preventDefault();e.stopImmediatePropagation();next()}};addEventListener('keydown',key,true);
 const close=async(how)=>{removeEventListener('keydown',key,true);el.style.transition='opacity .6s';el.style.opacity=0;await M.wait(600);el.remove();done(how)};
 ft.addEventListener('click',async e=>{const b=e.target.closest('button');if(!b)return;
  if(b.classList.contains('lock')){close('locked');return}
  if(b.classList.contains('del')){ft.hidden=true;const sh=document.createElement('div');sh.className='sheet';sh.innerHTML='<div>حذف المحادثة مع «م»؟ ما تقدرين ترجعينها.</div><button class="del">حذف</button><button>إلغاء</button>';el.appendChild(sh);
   sh.addEventListener('click',async ev=>{const x=ev.target.closest('button');if(!x)return;
    if(x.classList.contains('del')){sh.querySelectorAll('button').forEach(z=>z.disabled=true);x.classList.add('shake');M.S.triedDelete=true;await M.say('','إصبعها يوقف فوق الزر...','nar');M.hide();await M.wait(300);await M.say('','وتضغط «إلغاء».','nar');M.hide();close('cancel')}
    else close('cancel')})}});
 el.focus()})}

const ROOM={
 id:'girl',floor:158,minX:34,maxX:318,spawn:180,spawnDir:-1,speed:.8,music:[.32,650],rain:.22,
 state:{phase:'room',seen:{},photoUp:false,phoneOn:true,triedDelete:false},
 player:drawGirl,
 ambience(M){M.amb.noise('rainwin',1100,.035,'bandpass');M.amb.every('drip',2600,()=>{if(Math.random()<.6)M.sfx.glass()})},
 step(M){M.sfx.step(.022)},
 draw(g,S){
  R(g,0,0,344,192,'#2b2233');for(let x=6;x<344;x+=12)R(g,x,0,1,150,'#30263a');R(g,0,150,344,8,'#1d1722');R(g,0,158,344,34,'#3b2b24');for(let y=164;y<192;y+=6)R(g,0,y,344,1,'#33251f');
  R(g,118,157,124,5,'#5a3346');R(g,120,158,120,3,'#6e4058');
  // fairy lights
  for(let i=0;i<24;i++){const x=10+i*14,y=14+Math.sin(i/23*Math.PI)*10;R(g,x,y,1,1,'#3a2e30');const a=.5+.4*Math.sin(S.t*.03+i*1.7);glow(g,x,y+2,5,'255,190,120',a*.35);R(g,x,y+1,1,2,`rgba(255,210,150,${a})`)}
  // window, rain and the city outside
  R(g,228,28,74,74,'#4a3c4e');R(g,231,31,68,68,'#121830');for(let i=0;i<16;i++){const bx=232+(i*29)%66,by=60+(i*17)%34;glow(g,bx,by,3,i%3?'255,170,90':'240,240,255',.5)}
  for(let i=0;i<22;i++){const rx=231+(i*37)%68,ry=31+((S.t*1.6+i*53)%68);R(g,rx,ry,1,3,'rgba(180,200,240,.35)')}
  R(g,264,31,2,68,'#4a3c4e');R(g,231,64,68,2,'#4a3c4e');R(g,224,100,82,4,'#4a3c4e');
  R(g,218,24,12,80,'#6b3a52');R(g,300,24,12,80,'#6b3a52');for(let y=26;y<104;y+=6){R(g,220,y,1,4,'#5a2f44');R(g,304,y,1,4,'#5a2f44')}
  // poster
  R(g,60,40,30,38,'#3d3050');R(g,64,46,22,18,'#7a4a6a');R(g,70,52,10,8,'#c98aa6');R(g,64,68,22,1,'#bfa8c8');R(g,64,71,14,1,'#bfa8c8');
  // bed
  R(g,26,104,6,54,'#3a2a30');R(g,30,128,104,8,'#c9a7b2');R(g,30,136,104,22,'#2e2028');R(g,32,124,20,7,'#e8dfe6');R(g,56,124,78,10,'#8e5a6e');R(g,60,123,30,2,'#a06a80');R(g,96,126,30,1,'#7a4a5e');R(g,128,130,6,28,'#3a2a30');
  if(S.phoneOn&&S.pose!=='sitphone'){R(g,100,122,8,3,'#20202a');R(g,101,122,6,2,'#6a9fdc');glow(g,104,122,12,'150,200,255',.35+.1*Math.sin(S.t*.08))}
  // desk, lamp, the gift box, books
  R(g,158,128,58,4,'#4a3430');R(g,160,132,3,26,'#3a2826');R(g,210,132,3,26,'#3a2826');
  R(g,164,118,12,10,'#7a2234');R(g,169,118,2,10,'#d8b25a');R(g,164,122,12,2,'#d8b25a');
  R(g,182,120,14,3,'#3d5a6a');R(g,183,117,12,3,'#6a3a3a');R(g,184,115,10,2,'#c9b08a');
  R(g,204,112,2,16,'#2a2228');R(g,198,108,12,5,'#d8a85a');glow(g,204,122,34,'255,190,110',.28);
  // shelf and the photo
  R(g,156,86,62,3,'#4a3430');
  if(S.photoUp){R(g,176,68,16,18,'#c9b08a');R(g,178,70,12,13,'#5a7aa0');R(g,178,79,12,4,'#c9b48a');R(g,181,73,3,6,'#1e1418');R(g,186,74,3,5,'#2a2320')}else R(g,174,83,20,3,'#8a6a4a');
  R(g,200,74,6,12,'#3d6a50');R(g,198,70,10,5,'#4a8060');
  // standing mirror (shows her when she's close)
  R(g,310,64,24,94,'#5a4632');R(g,313,67,18,88,'#3b4560');const mg=g.createLinearGradient(313,0,331,0);mg.addColorStop(0,'rgba(255,255,255,.12)');mg.addColorStop(.5,'rgba(255,255,255,0)');g.fillStyle=mg;g.fillRect(313,67,18,88);
  if(S.x>270){g.save();g.beginPath();g.rect(313,67,18,88);g.clip();g.globalAlpha=.55;drawGirl(g,Math.round(644-S.x-0),150,-S.dir,0,S.pose==='mirror'?'mirror':'stand',S);g.restore();g.globalAlpha=1}
  glow(g,104,100,90,'130,90,140',.08)},
 drawFront(g,S){g.fillStyle='rgba(40,20,50,.18)';g.fillRect(0,0,344,192);const v=g.createRadialGradient(172,110,70,172,110,240);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.5)');g.fillStyle=v;g.fillRect(0,0,344,192)},
 objects:[
  {id:'photo',x:170,y:66,w:28,h:22,reach:18,label:'الصورة المقلوبة',async use(M){const S=M.S;S.seen.photo=1;
    await M.say('','صورة على الرف، مقلوبة على وجهها.','nar');
    const c=await M.choose('',[{t:'تقلبها.'},{t:'تخليها مثل ما هي.'}]);
    if(c===0){S.photoUp=true;M.sfx.paper();await M.say('','هي وهو على البحر. هو يضحك على شي قالته، وهي تطالعه هو، مو الكاميرا.','nar');await M.say(N,'(تهمس) ...كنت أطالعك أكثر من البحر.','');S.photoUp=false;M.sfx.paper();await M.say('','ترجّعها مثل ما كانت.','nar')}
    else await M.say('','تمرر إصبعها على الإطار... وتتركها.','nar');M.hide()}},
  {id:'gift',x:160,y:112,w:20,h:18,reach:16,label:'العلبة',async use(M){M.S.seen.gift=1;await M.say('','علبة صغيرة. جواها سوار فضة، أول هدية منه.','nar');await M.say(N,'(تهمس) ما لبسته من سنة... وما قدرت أرميه.','');M.hide()}},
  {id:'mirror',x:308,y:64,w:28,h:94,reach:22,label:'المرايا',async use(M){const S=M.S;S.seen.mirror=1;S.dir=1;S.pose='mirror';await M.say('','تطالع نفسها. ترتّب شعرها... وتوقف.','nar');await M.say(N,'(تهمس) أرتّبه لمين؟','');S.pose='stand';M.hide()}},
  {id:'window',x:226,y:28,w:80,h:76,reach:24,label:'الشباك',async use(M){M.S.seen.window=1;await M.say('','المطر يدق على الشباك.','nar');await M.say(N,'(تهمس) كنا نسهر على صوته... كل واحد في بيته، والجوال بينا.','');M.hide()}},
  {id:'phone',x:94,y:116,w:20,h:12,reach:20,label:'جوالها',async use(M){const S=M.S;await M.walkTo(112);S.dir=-1;S.pose='sitphone';S.x=112;S.phoneOn=false;M.goal('');
    await M.say('','تفتح المحادثة نفسها. للمرة اللي ما تعرف كمها.','nar');M.hide();
    S.chat=await chatUI(M);
    if(S.chat==='locked'){await M.say('','تقفل الشاشة. الغرفة تظلم أكثر.','nar');M.hide()}}}],
 async script(M){const S=M.S;
  await M.card('ذكرى الزبونة','أمس. غرفتها، الساعة ٢ بالليل.');
  M.hint('تمشي بالأسهم أو بلمس الأرض. تستخدم الأشياء بزر E أو بلمسها. مو لازم تشوف كل شي.');
  M.unlock();
  const nudge=setTimeout(()=>{if(!M.obj('phone').done)M.goal('جوالها على السرير')},22000);
  await M.used('phone');clearTimeout(nudge);M.lock();
  S.pose='sit';await M.wait(500);
  await M.say('','تحط الجوال على صدرها... وتطالع السقف لين يطلع الصبح.','nar');
  M.hide();await M.wait(1400)}};

window.MEMORIES={abd:OFFICE,girl:ROOM};
})();
