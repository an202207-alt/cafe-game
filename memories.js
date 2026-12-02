/* memories.js — محتوى الذكريات اللي تنلعب
   MEMORIES.abd  : ذكرى عبدالله — the office at night. Same events and lines as his original memory: finish the
                   report, print it, the scream, switch off the screen and hide behind the desk, the manager walks out
                   (blood on his thobe, the knife in his hand, he looks around, comes toward the desk, goes back),
                   the manager's call. Missing the hiding doesn't change history: the memory pulls you back.
   MEMORIES.girl : ذكرى الزبونة (Chapter 00 only, experimental) — her room, the old chat on her phone.
   Room art is drawn in code at 344×192 (each unit = 4 screen pixels); characters come from msprites.js. */
(()=>{'use strict';
const R=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
const A='عبدالله',N='الزبونة';
function glow(g,x,y,r,col,a){if(a<=0)return;const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,`rgba(${col},${a})`);gr.addColorStop(1,`rgba(${col},0)`);g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)}
// banded vertical gradient (pixel-art style: a few flat steps, no smooth blur)
function bands(g,x,y,w,h,cols){const n=cols.length;for(let i=0;i<n;i++){const y0=y+Math.floor(h*i/n),y1=y+Math.floor(h*(i+1)/n);R(g,x,y0,w,y1-y0,cols[i])}}
function poly(g,pts,c){g.fillStyle=c;g.beginPath();g.moveTo(pts[0][0],pts[0][1]);for(const p of pts.slice(1))g.lineTo(p[0],p[1]);g.closePath();g.fill()}
// a 3/4-view desk: top surface (seen from slightly above), front panel, legs. returns nothing
function desk(g,x,w,top,front,c){poly(g,[[x+3,top-5],[x+w-1,top-5],[x+w,top],[x,top]],c.top);R(g,x,top,w,1,c.edge);R(g,x,top+1,w,front-top-1,c.side);
 R(g,x+1,top+2,w-2,1,c.hi);R(g,x+2,front-2,3,2,c.leg);R(g,x+w-5,front-2,3,2,c.leg);R(g,x+w/2-6|0,top+6,12,1,c.hi)}
function chair(g,x,y,c,face=1){R(g,x-5,y-22,10,12,c);R(g,x-4,y-21,8,10,'#2c3446');R(g,x-6,y-10,12,3,c);R(g,x-1,y-7,2,5,'#1a1f2b');R(g,x-6,y-2,12,1,'#1a1f2b');R(g,x-6,y-1,2,1,'#0c0f16');R(g,x+4,y-1,2,1,'#0c0f16');R(g,x,y-1,1,1,'#0c0f16')}
function plant(g,x,y,s=1){R(g,x-4,y-9,8,9,'#4a3528');R(g,x-5,y-10,10,2,'#5c4332');R(g,x-3,y-8,6,1,'#3a291f');
 const L=[[-1,-12,-6,-22],[0,-12,1,-26],[1,-12,6,-21],[0,-12,-4,-17],[0,-12,5,-15],[-1,-12,-8,-15]];for(const[a,b,c,d]of L){for(let i=0;i<=10;i++){const px=Math.round(x+a+(c-a)*i/10),py=Math.round(y+b+(d-b)*i/10*s);R(g,px,py,2,1,i%3?'#2f5a3a':'#3f7448')}}}

// ═════════════════════════ ذكرى عبدالله: المكتب ═════════════════════════
const DESK={top:'#3c4458',edge:'#566078',side:'#2a3040',hi:'#47506a',leg:'#161a24'};
const FLOOR=176,HIDEY=162;
function officeBG(g,S){
 // ceiling with a panel grid and the strip lights (only the one over his desk is on)
 bands(g,0,0,344,16,['#0b0e18','#0e1220','#111628']);for(let x=0;x<344;x+=28)R(g,x,0,1,16,'#151b2c');R(g,0,15,344,1,'#191f31');
 for(const lx of[40,120,200,280]){const on=lx===200&&S.officeLight!=='dead'&&!(S.flick&&S.t%9<3);R(g,lx,6,36,4,'#1c2232');R(g,lx+2,7,32,2,on?'#e4ecff':'#2a3245');if(on)glow(g,lx+18,14,70,'190,210,255',.12)}
 // back wall: dark blue plaster, a chair rail, wainscot, baseboard
 bands(g,0,16,344,96,['#1a2131','#1c2335','#1e2538','#1f273b']);R(g,0,112,344,2,'#2b344a');bands(g,0,114,344,22,['#182032','#161d2e']);
 for(let x=6;x<344;x+=20)R(g,x,116,1,18,'#1b2335');R(g,0,136,344,3,'#10141e');
 // the window: blinds half down, the city at night, a road far away
 R(g,110,22,196,78,'#2a3346');bands(g,113,25,190,72,['#070a14','#0a0e1c','#0e1426','#131b31','#18213b']);
 glow(g,280,38,26,'200,210,240',.12);R(g,279,36,3,3,'#d8dcef');
 const B=[[113,16,40],[129,10,56],[139,20,34],[159,12,64],[171,24,30],[195,14,44],[209,8,38],[217,22,28],[239,16,52],[255,20,34],[275,12,46],[287,16,30]];
 for(const[bx,bw,bh]of B){R(g,bx,97-bh,bw,bh,'#0b1020');R(g,bx,97-bh,bw,1,'#141a2c');for(let wy=97-bh+3;wy<92;wy+=4)for(let wx=bx+2;wx<bx+bw-2;wx+=3)if(((wx*7+wy*13+bx)%13)<2)R(g,wx,wy,1,2,(wx+wy)%5?'#e7c46e':'#cfd8ff')}
 R(g,163,97-64-6,4,6,'#0b1020');R(g,164,97-64-10,2,4,'#0b1020');R(g,164,97-64-11,1,1,'#ff5a4a');
 R(g,113,91,190,6,'#0d1222');for(let i=0;i<9;i++){const cx=(S.t*.5+i*53)%230+100;if(cx>113&&cx<301)R(g,Math.round(cx),93,2,1,i%3?'#ff9a3c':'#fff2d0')}
 for(let y=25;y<44;y+=2)R(g,113,y,190,1,y%4?'#3a4560':'#4b5878');R(g,113,44,190,2,'#56638a');R(g,206,44,1,14,'#56638a');R(g,205,58,3,2,'#6a789e');
 for(const mx of[175,239])R(g,mx,22,3,78,'#2a3346');R(g,108,99,200,3,'#323c54');R(g,108,102,200,1,'#1a2030');
 // moonlight through the window onto the floor
 g.fillStyle='rgba(120,150,220,.05)';g.beginPath();g.moveTo(113,100);g.lineTo(303,100);g.lineTo(330,192);g.lineTo(140,192);g.fill();
 // floor: carpet tiles in perspective
 bands(g,0,139,344,53,['#1c2130','#1f2434','#222838','#252b3c','#282f41']);
 for(const y of[145,153,163,176,191])R(g,0,y,344,1,'rgba(10,12,20,.45)');
 for(let i=-8;i<=16;i++){const x0=172+i*22,x1=172+i*48;g.strokeStyle='rgba(10,12,20,.35)';g.beginPath();g.moveTo(x0+.5,139);g.lineTo(x1+.5,192);g.stroke()}
 // manager's office: glass wall + blinds, a warm lamp inside, the door with a nameplate
 const lit=S.officeLight===true;R(g,0,18,82,121,'#2c3242');
 R(g,2,20,78,117,lit?'#6b5030':'#1b1f29');if(lit){bands(g,2,20,78,117,['#5e4429','#6b5030','#76593a','#6b5030']);R(g,8,70,26,30,'#4a3420');R(g,8,70,26,2,'#5e4429');R(g,26,58,3,12,'#2a1d12');R(g,22,54,11,5,'#f0c27a');glow(g,27,60,34,'255,200,120',.25);
  for(let y=24;y<64;y+=3)R(g,2,y,40,1,'rgba(40,26,14,.5)');}
 if(S.shadows&&lit){const w=Math.sin(S.t*.09)*3;const sx=[14+w,32-w*1.4];sx.slice(0,S.shadows).forEach((x,i)=>{R(g,x-3,74,7,44,'rgba(30,18,8,.75)');R(g,x-2,66,5,8,'rgba(30,18,8,.75)')})}
 R(g,0,18,82,2,'#3a4252');R(g,40,18,2,121,'#3a4252');R(g,80,18,2,121,'#3a4252');
 // door
 R(g,46,48,30,91,'#232835');const op=S.mgrDoor||0;
 if(op<1){const dw=Math.round(26*(1-op));R(g,48,50,dw,89,'#3a4152');R(g,49,51,Math.max(0,dw-2),36,lit?'#8a6a40':'#20242e');if(lit)for(let y=53;y<86;y+=3)R(g,49,y,Math.max(0,dw-2),1,'#6b4e2c');if(dw>6){R(g,48+dw-5,96,3,2,'#c9c2b0');R(g,48+dw/2-5|0,90,10,3,'#b8964a')}}
 if(op>0){const ow=Math.round(26*op);R(g,48+26-ow,50,ow,89,lit?'#f2c886':'#2a2a32');if(lit){g.fillStyle=`rgba(242,190,110,${.22*op})`;g.beginPath();g.moveTo(48+26-ow,139);g.lineTo(74,139);g.lineTo(74+140*op,192);g.lineTo(30,192);g.fill()}}
 if(lit)glow(g,40,100,70,'240,180,100',.1);
 // clock and notice board
 R(g,88,30,14,14,'#2f3a50');R(g,89,31,12,12,'#d9dde6');R(g,95,32,1,5,'#222');R(g,95,37,4,1,'#222');R(g,94,36,3,3,'#222');
 R(g,86,56,20,24,'#5a4630');R(g,87,57,18,22,'#7a5f40');R(g,89,59,6,7,'#e9e4d6');R(g,96,60,7,5,'#f4e08a');R(g,90,68,8,6,'#cfe0f0');R(g,99,67,5,8,'#e9e4d6');R(g,91,59,1,1,'#c33');R(g,98,60,1,1,'#33c');
 // Faisal's desk: dark screen, a photo frame, his bag on the chair, his jacket over its back
 desk(g,116,54,132,158,DESK);for(const y of[137,145,151]){R(g,150,y,17,6,'#303748');R(g,150,y,17,1,'#3c4458');R(g,156,y+3,4,1,'#7a8298')}R(g,130,108,24,19,'#11151f');R(g,131,109,22,16,'#0a0d14');R(g,132,110,5,1,'#1c2333');R(g,140,127,4,4,'#20263a');R(g,135,130,14,2,'#20263a');
 R(g,120,121,7,8,'#8a6a46');R(g,121,122,5,6,'#5a7aa0');R(g,156,124,8,3,'#cfd3dc');R(g,157,123,6,1,'#e6e9ef');
 chair(g,178,158,'#262d3d');R(g,173,134,10,13,'#2e3a2a');R(g,172,134,12,2,'#3e4c38');R(g,174,140,8,8,'#3b2e24');R(g,175,139,6,2,'#4a3a2c');
 plant(g,106,158,1);
 // Abdullah's desk top + monitor (its front panel is drawn later so he can hide behind it)
 poly(g,[[211,127],[269,127],[270,132],[210,132]],DESK.top);R(g,210,132,60,1,DESK.edge);R(g,211,129,58,1,DESK.hi);
 R(g,229,104,26,21,'#141924');if(!S.screenOff){R(g,231,106,22,16,'#2f5f9e');R(g,231,106,22,2,'#4a7cc0');for(let i=0;i<Math.min(S.typed,7);i++)R(g,233,109+i*2,5+((i*7)%11),1,'#d7e6ff');if(S.typedDone)R(g,233,123-2,10,1,'#9fe0a0');}
 else{R(g,231,106,22,16,'#080b12');R(g,232,107,4,1,'#1a2131')}
 R(g,240,125,4,3,'#20263a');R(g,235,127,14,1,'#20263a');R(g,233,129,16,2,'#2a3142');R(g,234,129,14,1,'#3a4256');
 R(g,214,124,12,6,'#d6d9e0');R(g,215,123,10,1,'#eef0f4');R(g,216,122,8,1,'#c9cdd6');R(g,258,124,5,6,'#d9d2c4');R(g,263,125,2,3,'#d9d2c4');R(g,259,124,3,1,'#3a2414');
 chair(g,208,160,'#2a3142');
 // printer on its cabinet, water cooler, extinguisher, exit sign
 R(g,280,128,30,32,'#252b39');R(g,281,129,28,30,'#2e3546');R(g,283,138,24,1,'#1c212d');R(g,293,146,4,2,'#454e64');
 R(g,282,114,26,14,'#c8ccd4');R(g,282,114,26,2,'#e1e4ea');R(g,284,111,22,3,'#a9aeb8');R(g,285,122,20,2,'#3a3f4c');R(g,304,117,2,1,S.printing?'#ffd060':'#4cd06a');
 if(S.printing)R(g,286,120+Math.min(4,(S.t%40)/10)|0,18,3,'#f4f4f0');if(S.printed&&!S.paperTaken)R(g,286,121,18,3,'#f4f4f0');
 R(g,316,124,14,36,'#cfd4dd');R(g,317,125,12,34,'#e2e6ee');R(g,318,104,10,20,'#6aa4d0');R(g,319,106,3,16,'#a9d3ef');R(g,318,134,4,2,'#d03a3a');R(g,324,134,4,2,'#3a6fd0');R(g,316,158,14,2,'#9aa0aa');
 R(g,336,108,5,13,'#b02a2a');R(g,337,106,3,2,'#222');R(g,335,110,1,6,'#222');
 R(g,312,26,16,7,'#0f2a18');R(g,313,27,14,5,S.t%120<118?'#2fd36a':'#1a8040');glow(g,320,30,16,'60,220,120',.15);
 plant(g,302,176,1.1);
 // blood the manager leaves on the carpet
 if(S.trail)for(const p of S.trail){R(g,p[0],p[1],p[2]||1,1,p[3]||'#5a0c10')}
}
function abdDeskFront(g,S,alpha){g.globalAlpha=alpha;R(g,210,133,60,27,DESK.side);R(g,211,135,58,1,DESK.hi);R(g,212,158,4,2,DESK.leg);R(g,264,158,4,2,DESK.leg);
 for(const y of[137,145,153]){R(g,248,y,18,7,'#303748');R(g,248,y,18,1,'#3c4458');R(g,255,y+3,4,1,'#7a8298')}R(g,246,136,1,22,'#1e2330');R(g,214,137,30,1,'#252b39');g.globalAlpha=1}
// the manager: a real person, never seen clearly before; blood drips from the knife as he moves
function drawMgr(g,S){const m=S.mgr;if(!m)return;const f=m.moving?'walk'+LOCO.frame(m,LOCO.mem.mgr):'idle'+(Math.floor(S.time/1.1)%2);
 SPR.draw(g,'mgr',f,Math.round(m.x),Math.round(m.y),m.dir,{dy:m.breath?Math.round(Math.sin(S.time*13)):0});
 if(S.drops)for(const d of S.drops)R(g,Math.round(d.x),Math.round(d.y),1,d.l||2,'#8a1014')}
const OFFICE={
 id:'abd',loco:'abd',floor:FLOOR,minX:90,maxX:328,spawn:240,spawnDir:-1,music:'mem_office',returnCue:'abd_after',rain:.025,
 state:{phase:'intro',typed:0,typedDone:false,printed:false,printing:false,screenOff:false,shadows:0,mgrDoor:0,officeLight:true,mgr:null,drops:[],trail:[],ringing:false,seen:{},rewinds:0,xray:0,shake:0},
 player(g,x,y,dir,f,pose,S){const sh=S.shake?Math.round((Math.random()-.5)*S.shake):0;SPR.draw(g,'abd',f,x,y,dir,{dx:sh});if(S.ringing&&S.t%24<14){glow(g,x+4,y-10,10,'150,200,255',.6);R(g,x+3,y-12,2,1,'#bfe6ff')}},
 ambience(M){M.amb.hum(58,.012);M.amb.noise('ac',260,.015);M.amb.every('clock',1000,()=>M.sfx.tick())},
 step(M){M.sfx.step(.035)},
 onDown(M){const S=M.S;if(S.phase==='hide'&&S.x>206&&S.x<266&&S.pose!=='crouch')hide(M)},
 draw(g,S){officeBG(g,S);if(S.y>=FLOOR-2)abdDeskFront(g,S,1)},
 drawFront(g,S){if(S.y<FLOOR-2){S.playerFront=false;abdDeskFront(g,S,1-S.xray*.7)}drawMgr(g,S)},
 post(g,S){g.fillStyle='rgba(8,14,34,.22)';g.fillRect(0,0,344,192);const v=g.createRadialGradient(172,100,70,172,100,230);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,`rgba(0,0,0,${S.phase==='hide'?.68:.5})`);g.fillStyle=v;g.fillRect(0,0,344,192)},
 update(S,M,dt){const m=S.mgr;
  if(m&&m.to!=null){const base=LOCO.mem.mgr,c=Object.assign({},base,{speed:base.speed*(m.sp||1)});
   if(m.sx==null){m.sx=m.x;m.sy=m.y}
   const f0=LOCO.frame(m,c),arrived=LOCO.move(Object.assign(m,{target:m.to}),dt,c);
   // going in or out of the doorway: his depth follows how far along he is
   if(m.toY!=null){const k=m.to===m.sx?1:Math.max(0,Math.min(1,(m.x-m.sx)/(m.to-m.sx)));m.y=m.sy+(m.toY-m.sy)*k}
   m.moving=Math.abs(m.v)>c.speed*.08;if(Math.abs(m.v)>c.speed*.15)m.dir=Math.sign(m.v);
   if(m.moving&&LOCO.stepNow(f0,LOCO.frame(m,c),c))M.sfx.hardStep(.04+.08*(1-Math.min(1,Math.abs(m.x-238)/190)));
   if(arrived){m.to=null;m.toY=null;m.sx=m.sy=null;m.moving=false;m.v=0}}
  // blood falls from the knife tip and stays on the carpet
  if(m){m.dripT=(m.dripT||0)+dt;if(m.dripT>(m.moving?.15:.37)){m.dripT=0;S.drops.push({x:m.x+m.dir*3,y:m.y-31,vy:24,fy:m.y-1+Math.round(Math.random()*2)})}}
  for(const d of S.drops){d.vy+=650*dt;d.y+=d.vy*dt;if(d.y>=d.fy){S.trail.push([Math.round(d.x)-(Math.random()<.4?1:0),d.fy,Math.random()<.3?2:1]);d.dead=1;if(Math.abs(d.x-S.x)<80)M.sfx.drip(.012)}}
  S.drops=S.drops.filter(d=>!d.dead);if(S.trail.length>220)S.trail.splice(0,S.trail.length-220)},
 objects:[
  {id:'pc',x:228,y:102,w:28,h:30,reach:20,label:'كمبيوترك',when:S=>S.phase==='work'&&!S.typedDone,async use(M){const S=M.S;S.dir=1;M.goal('اكتب التقرير: اضغط أي زر أو المس الشاشة');
    await new Promise(res=>{const hit=e=>{if(e.type==='keydown'&&(e.repeat||/^F\d/.test(e.key)))return;if(e.type==='keydown')e.preventDefault();S.typed++;M.sfx.key();if(S.typed>=10){removeEventListener('keydown',hit,true);M.dom.removeEventListener('pointerdown',hit,true);setTimeout(res,350)}};addEventListener('keydown',hit,true);M.dom.addEventListener('pointerdown',hit,true)});
    S.typedDone=true;M.sfx.click();S.shadows=1;M.sfx.murmur(.02)}},
  {id:'printer',x:280,y:110,w:30,h:20,label:'الطابعة',when:S=>S.phase==='work'&&S.typedDone,async use(M){const S=M.S;S.printing=true;M.sfx.print();await M.wait(1400);S.printing=false;S.printed=true;M.sfx.paper();await M.wait(400);S.paperTaken=true}},
  {id:'faisal',x:116,y:104,w:56,h:30,reach:22,label:'مكتب فيصل',when:S=>S.phase==='work',async use(M){M.S.seen.faisal=1;await M.say('','مكتب فيصل. شنطته للحين على الكرسي.','nar');M.hide()}},
  {id:'window',x:178,y:48,w:60,h:46,reach:24,label:'الشباك',when:S=>S.phase==='work',async use(M){M.S.seen.window=1;await M.say('','الشارع فاضي. بس أنوار سيارات بعيدة تمر... وتختفي.','nar');M.hide()}},
  {id:'mug',x:256,y:120,w:10,h:10,reach:14,label:'كوب القهوة',when:S=>S.phase==='work',async use(M){M.S.seen.mug=1;await M.say('','قهوة من العصر. بردت من زمان.','nar');M.hide()}},
  {id:'door',x:44,y:48,w:34,h:92,reach:40,label:'مكتب المدير',when:S=>S.phase==='work',async use(M){M.S.seen.door=1;M.sfx.murmur(.03);await M.say('','باب المدير مسكّر، ونوره شغّال. أصوات واطية من جوّا.','nar');M.hide()}},
  {id:'cooler',x:314,y:102,w:18,h:58,label:'برّادة الموية',when:S=>S.phase==='work',async use(M){M.S.seen.cooler=1;M.sfx.glass();await M.say('','يصب موية. صوت البرّادة عالي في المكتب الفاضي.','nar');M.hide()}},
  {id:'screen',x:228,y:102,w:28,h:30,reach:26,fromCrouch:true,label:'طفّ الشاشة',when:S=>S.phase==='hide'&&!S.screenOff,async use(M){M.S.screenOff=true;M.sfx.click()}},
  {id:'hide',x:210,y:128,w:60,h:32,reach:30,label:'اختبي ورا المكتب',when:S=>S.phase==='hide'&&S.pose!=='crouch',async use(M){await hide(M)}},
  {id:'phone',x:214,y:126,w:44,h:34,reach:60,fromCrouch:true,reachPose:false,label:'رد على الجوال',when:S=>S.ringing,async use(M){M.S.ringing=false;M.unloop('buzz');M.S.pose='phone';M.sfx.click()}}],
 async script(M){const S=M.S;
  await M.card('ذكرى عبدالله','قبل ٨ سنين. الشركة فاضية، والساعة ١١ بالليل.');
  M.hint('تمشي بالأسهم أو بلمس الأرض. تستخدم الأشياء بزر E أو بلمسها.');
  S.phase='work';M.goal('خلّص التقرير على كمبيوترك');M.unlock();
  await M.used('pc');M.goal('اطبع التقرير');
  M.music('mem_tension',{fade:8});   // something is off in the manager's office: two shadows behind the blinds
  M.amb.every('voices',3800,()=>{if(S.phase==='work')M.sfx.murmur(.022)});
  await M.used('printer');M.goal('');M.lock();M.unloop('voices');S.shadows=2;await M.wait(1400);
  // the scream: the music cuts out, one dull sound, then his original lines
  M.music(null,{fade:.15});await M.wait(250);M.sfx.thud();M.flash(.15);S.shake=0;
  await M.say('','عبدالله متأخر يخلّص تقرير... وفجأة صراخ من مكتب المدير.','nar');
  await M.say('صوت','يا فيصل لا تسويها!','');
  M.hide();S.phase='hide';S.shadows=0;M.music('mem_danger',{fade:2});
  M.amb.every('heart',820,()=>M.sfx.heart(.1));
  // switch off the screen and hide. If the steps come first, the memory pulls him back: it didn't happen that way.
  for(;;){S.screenOff=false;S.pose='stand';S.y=FLOOR;M.reset('screen');M.reset('hide');M.goal('طفّ الشاشة واختبي ورا مكتبك');M.unlock();
   const t0=performance.now(),limit=S.rewinds?16000:12000;
   // the goal follows what's left to do
   M.amb.every('goal',250,()=>{if(S.phase!=='hide'||S.locked)return;M.goal(S.pose==='crouch'&&!S.screenOff?'الشاشة للحين شغّالة! طفّها':S.screenOff&&S.pose!=='crouch'?'اختبي ورا مكتبك':!S.screenOff?'طفّ الشاشة واختبي ورا مكتبك':'')});
   await M.until(()=>(S.screenOff&&S.pose==='crouch')||(performance.now()-t0>limit&&!window.CAFE.busy));M.unloop('goal');
   if(S.screenOff&&S.pose==='crouch')break;
   M.lock();M.goal('');M.sfx.handle();M.sfx.door();S.mgrDoor=.3;M.flash(.75);await M.wait(500);
   await M.say('','...لا. ما صار كذا.','nar');M.hide();S.mgrDoor=0;S.rewinds++;S.x=196;S.dir=1;await M.wait(400)}
  M.lock();M.goal('');
  await M.say('','يطفي شاشته ويختبي ورا المكتب. خطوات تقرب... وتبعد.','nar');M.hide();
  await manager(M);
  // the call, in near silence
  M.music(null,{fade:4});M.unloop('heart2');M.amb.every('heart',1100,()=>M.sfx.heart(.07));await M.wait(1800);
  S.ringing=true;M.amb.every('buzz',900,()=>M.sfx.buzz());
  await M.say('','جواله يرن. المتصل: المدير.','nar');M.hide();
  M.goal('رد على الجوال');M.unlock();
  await M.used('phone');M.lock();M.goal('');S.xray=1;M.cam(240,146,2.2,.04);M.bars(true);
  await M.say('المدير','وينك؟','');
  await M.say(A,'(يهمس) ...في البيت.','');
  M.hide();M.unloop('heart');M.music('mem_after',{fade:3});S.pose='crouch';await M.wait(1200);S.pose='fear';S.shake=0;await M.wait(4200);M.cam();M.bars(false);S.xray=0;await M.wait(800)}};
async function hide(M){const S=M.S;S.dir=1;await M.walkTo(Math.max(222,Math.min(258,S.x)));M.sfx.swish();S.pose='crouch';S.y=HIDEY}
// The manager comes out. Staging: door handle, light through the door, he steps out and checks the room,
// close on him (blood, the knife), he walks to the desk, close on Abdullah (hand over his mouth), he goes back.
async function manager(M){const S=M.S;
 M.music(null,{fade:1.5});M.unloop('heart');await M.wait(1600);
 M.sfx.handle();await M.wait(700);M.bars(true);M.cam(70,110,1.5,.035);
 M.sfx.door();for(let i=0;i<=20;i++){S.mgrDoor=i/20*.85;await M.wait(45)}
 M.music('mem_manager',{fade:1.2});M.amb.every('heart2',640,()=>M.sfx.heart(.13));
 S.mgr={x:62,y:142,dir:1,v:0,dist:0,to:null,moving:false,breath:true};await M.wait(900);
 // steps out into the room and stops
 S.mgr.to=84;S.mgr.toY=FLOOR;S.mgr.sp=.75;await M.until(()=>S.mgr.to==null);M.sfx.breath(.03);
 M.cam(92,140,2.3,.03);await M.wait(1500);
 // looks one way, then the other
 S.mgr.dir=-1;await M.wait(1300);S.mgr.dir=1;await M.wait(1100);S.mgr.dir=-1;await M.wait(600);S.mgr.dir=1;M.sfx.breath(.035);await M.wait(1200);
 // walks toward the desks, slowly; the camera stays with him
 M.cam(150,140,1.6,.02);S.mgr.to=196;S.mgr.sp=1;
 await M.until(()=>S.mgr.x>150);M.cam(200,140,1.7,.02);await M.until(()=>S.mgr.to==null);await M.wait(900);
 // close on Abdullah behind the desk
 S.xray=1;S.pose='fear';S.shake=1.2;M.cut(240,140,2.6);await M.wait(2600);
 // back to the manager: he looks at the dark screen, then around once more
 S.xray=0;S.shake=.6;M.cut(206,138,2.2);S.mgr.dir=1;await M.wait(1500);S.mgr.dir=-1;await M.wait(1100);S.mgr.dir=1;await M.wait(800);
 // and goes back
 M.cam(150,130,1.3,.02);S.mgr.to=84;S.mgr.sp=1.15;await M.until(()=>S.mgr.to==null);S.mgr.to=62;S.mgr.toY=142;await M.until(()=>S.mgr.to==null);S.mgr=null;
 M.sfx.door();for(let i=17;i>=0;i--){S.mgrDoor=i/20;await M.wait(40)}M.sfx.latch();await M.wait(400);S.officeLight=false;M.sfx.click();
 M.cam();M.bars(false);S.shake=.4;S.pose='crouch';await M.wait(900)}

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

const RFLOOR=176;
function roomBG(g,S){
 // walls: dusty plum with a faint stripe, a picture rail, warm dark wood floor
 bands(g,0,0,344,138,['#241b2b','#271d2f','#2a2033','#2c2236','#2a2034']);for(let x=8;x<344;x+=14)R(g,x,0,1,134,'rgba(255,255,255,.025)');R(g,0,26,344,1,'#3a2c42');
 R(g,0,134,344,4,'#1a1420');
 bands(g,0,138,344,54,['#2e221d','#33261f','#382a22','#3d2e25','#423127']);for(const y of[144,152,162,175,190])R(g,0,y,344,1,'rgba(15,8,6,.45)');
 for(let i=-6;i<=14;i++){const x0=172+i*26,x1=172+i*52;g.strokeStyle='rgba(15,8,6,.25)';g.beginPath();g.moveTo(x0+.5,138);g.lineTo(x1+.5,192);g.stroke()}
 // fairy lights along the picture rail
 for(let i=0;i<26;i++){const x=8+i*13,y=20+Math.round(Math.sin(i/25*Math.PI)*7);R(g,x,y,1,1,'#3a2e30');const a=.5+.4*Math.sin(S.t*.03+i*1.7);glow(g,x,y+2,5,'255,190,120',a*.35);R(g,x,y+1,1,2,`rgba(255,210,150,${a})`)}
 // window: frame, rain, the city lights blurred behind the glass, curtains
 R(g,222,30,82,78,'#4a3c4e');bands(g,225,33,76,72,['#0e1326','#111830','#141c36','#182040']);
 for(let i=0;i<18;i++){const bx=226+(i*29)%74,by=64+(i*17)%38;glow(g,bx,by,3,i%3?'255,170,90':'240,240,255',.5)}
 for(let i=0;i<26;i++){const rx=225+(i*37)%76,ry=33+((S.t*1.4+i*53)%72);R(g,rx,Math.round(ry),1,3,'rgba(180,200,240,.35)')}
 R(g,262,33,2,72,'#4a3c4e');R(g,225,68,76,2,'#4a3c4e');R(g,218,106,90,4,'#5a4a5e');R(g,218,110,90,1,'#2a2030');
 for(const cx of[210,302]){bands(g,cx,24,16,92,['#6b3a52','#5e3248','#6b3a52']);for(let y=26;y<116;y+=5)R(g,cx+3+(y%10?0:1),y,1,4,'#4e2a3e');R(g,cx,24,16,2,'#7a4660')}
 R(g,206,22,116,2,'#8a7a6a');
 // posters
 R(g,64,40,32,40,'#3d3050');R(g,66,42,28,36,'#2a2238');R(g,70,46,20,18,'#7a4a6a');R(g,74,50,12,10,'#c98aa6');R(g,70,68,20,1,'#bfa8c8');R(g,70,71,14,1,'#bfa8c8');
 R(g,104,48,18,24,'#d8d0c0');R(g,106,50,14,14,'#5a6a8a');R(g,110,56,6,6,'#e2b45a');
 // bed against the wall: headboard, mattress, a heavy blanket, two pillows
 R(g,22,96,8,64,'#3a2a30');R(g,22,96,8,2,'#4a3840');
 poly(g,[[30,124],[150,124],[156,134],[24,134]],'#d8c4cc');R(g,24,134,132,26,'#3a2830');R(g,24,134,132,2,'#4a3640');
 poly(g,[[56,120],[150,121],[156,132],[60,134]],'#8e5a6e');R(g,60,126,90,1,'#a06a80');R(g,80,129,60,1,'#7a4a5e');R(g,150,132,6,22,'#7a4a5e');R(g,152,132,4,24,'#8e5a6e');
 R(g,32,116,22,9,'#eae2e8');R(g,33,117,20,2,'#f6f0f4');R(g,40,118,18,8,'#d9cfd6');
 R(g,150,158,6,2,'#24181e');R(g,26,158,6,2,'#24181e');
 if(S.phoneOn&&S.pose!=='sitphone'){R(g,112,122,9,3,'#20202a');R(g,113,122,7,2,'#6a9fdc');glow(g,116,122,14,'150,200,255',.35+.1*Math.sin(S.t*.08))}
 // nightstand with a small lamp
 R(g,160,132,22,28,'#4a3430');R(g,161,133,20,1,'#5c443e');R(g,162,140,18,1,'#3a2826');R(g,169,144,4,2,'#8a7050');R(g,166,118,10,8,'#d8a85a');R(g,170,126,2,6,'#2a2228');glow(g,171,124,34,'255,190,110',.3);
 // desk under the window: books, the gift box, a mug of pens
 poly(g,[[230,128],[294,128],[296,133],[228,133]],'#5a4038');R(g,228,133,68,2,'#6c4e44');R(g,229,135,66,8,'#4a3430');R(g,231,143,3,17,'#3a2826');R(g,290,143,3,17,'#3a2826');
 R(g,234,118,12,10,'#7a2234');R(g,239,118,2,10,'#d8b25a');R(g,234,122,12,2,'#d8b25a');R(g,237,116,6,2,'#d8b25a');
 R(g,252,122,14,3,'#3d5a6a');R(g,253,119,12,3,'#6a3a3a');R(g,254,117,10,2,'#c9b08a');R(g,276,120,6,8,'#8a6a8a');R(g,277,116,1,4,'#e6d06a');R(g,279,117,1,3,'#6ad0e6');
 // shelf above the nightstand with the photo
 R(g,150,84,50,3,'#4a3430');R(g,151,87,2,4,'#3a2826');R(g,196,87,2,4,'#3a2826');
 if(S.photoUp){R(g,164,64,18,20,'#c9b08a');R(g,166,66,14,15,'#4a6a90');R(g,166,76,14,5,'#d6c08e');R(g,170,69,3,7,'#1e1418');R(g,175,70,3,6,'#2a2320');R(g,170,68,3,2,'#c08262');R(g,175,69,3,2,'#b07a58')}
 else{R(g,162,80,22,4,'#8a6a4a');R(g,163,80,20,1,'#a08060')}
 plant(g,190,84,.6);R(g,154,76,5,8,'#d8d0c0');R(g,156,74,1,2,'#e6c060');
 // chair with a hoodie thrown over it
 R(g,300,140,4,20,'#3a2826');R(g,318,140,4,20,'#3a2826');R(g,298,136,26,5,'#4a3430');R(g,318,108,5,30,'#4a3430');R(g,312,110,10,20,'#5a5f72');R(g,310,128,8,10,'#4c5064');
 // rug
 poly(g,[[90,164],[250,164],[262,180],[78,180]],'#5a3346');poly(g,[[94,166],[246,166],[256,178],[84,178]],'#6e4058');R(g,100,171,140,1,'#7e4e68')}
function mirror(g,S){R(g,326,58,16,104,'#5a4632');R(g,328,60,12,98,'#3b4560');const mg=g.createLinearGradient(328,0,340,0);mg.addColorStop(0,'rgba(255,255,255,.14)');mg.addColorStop(.5,'rgba(255,255,255,0)');g.fillStyle=mg;g.fillRect(328,60,12,98);
 R(g,325,160,18,3,'#3a2826');
 if(S.x>284){const rx=Math.round(334+(334-S.x)*.25);g.save();g.beginPath();g.rect(328,60,12,98);g.clip();g.globalAlpha=.5;SPR.draw(g,'girl',S.pose==='mirror'?'mirror':'idle0',rx,150,-S.dir);g.restore();g.globalAlpha=1}}
const ROOM={
 id:'girl',loco:'girl',floor:RFLOOR,minX:40,maxX:318,spawn:200,spawnDir:-1,music:'g2_mem',returnCue:'g2_after',rain:.22,
 state:{phase:'room',seen:{},photoUp:false,phoneOn:true,triedDelete:false},
 // sitting = on the edge of the bed, legs hanging over its side
 player(g,x,y,dir,f,pose,S){const sitting=pose==='sit'||pose==='sitphone',yy=sitting?143:y;SPR.draw(g,'girl',f,x,yy,dir);if(pose==='sitphone')glow(g,x+dir*5,yy-24,12,'150,200,255',.35)},
 ambience(M){M.amb.noise('rainwin',1100,.035,'bandpass');M.amb.every('drip',2600,()=>{if(Math.random()<.6)M.sfx.glass()})},
 step(M){M.sfx.woodStep(.03)},
 draw(g,S){roomBG(g,S);mirror(g,S)},
 post(g,S){g.fillStyle='rgba(40,18,48,.16)';g.fillRect(0,0,344,192);const v=g.createRadialGradient(172,110,70,172,110,240);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.52)');g.fillStyle=v;g.fillRect(0,0,344,192)},
 objects:[
  {id:'photo',x:158,y:60,w:30,h:28,reach:20,label:'الصورة المقلوبة',async use(M){const S=M.S;S.seen.photo=1;
    await M.say('','صورة على الرف، مقلوبة على وجهها.','nar');
    const c=await M.choose('',[{t:'تقلبها.'},{t:'تخليها مثل ما هي.'}]);
    if(c===0){S.photoUp=true;M.sfx.paper();M.cam(173,90,2,.05);await M.say('','هي وهو على البحر. هو يضحك على شي قالته، وهي تطالعه هو، مو الكاميرا.','nar');await M.say(N,'(تهمس) ...كنت أطالعك أكثر من البحر.','');S.photoUp=false;M.sfx.paper();M.cam();await M.say('','ترجّعها مثل ما كانت.','nar')}
    else await M.say('','تمرر إصبعها على الإطار... وتتركها.','nar');M.hide()}},
  {id:'gift',x:232,y:112,w:16,h:18,reach:16,label:'العلبة',async use(M){M.S.seen.gift=1;await M.say('','علبة صغيرة. جواها سوار فضة، أول هدية منه.','nar');await M.say(N,'(تهمس) ما لبسته من سنة... وما قدرت أرميه.','');M.hide()}},
  {id:'mirror',x:324,y:58,w:20,h:104,reach:24,label:'المرايا',async use(M){const S=M.S;S.seen.mirror=1;S.dir=1;S.pose='mirror';M.cam(318,128,1.5,.05);await M.say('','تطالع نفسها. ترتّب شعرها... وتوقف.','nar');await M.say(N,'(تهمس) أرتّبه لمين؟','');S.pose='stand';M.cam();M.hide()}},
  {id:'window',x:222,y:30,w:82,h:78,reach:28,label:'الشباك',async use(M){M.S.seen.window=1;await M.say('','المطر يدق على الشباك.','nar');await M.say(N,'(تهمس) كنا نسهر على صوته... كل واحد في بيته، والجوال بينا.','');M.hide()}},
  {id:'phone',x:106,y:116,w:22,h:12,reach:22,reachPose:false,label:'جوالها',async use(M){const S=M.S;await M.walkTo(126);S.dir=-1;S.pose='sitphone';S.x=126;S.phoneOn=false;M.goal('');
    M.cam(126,140,1.6,.04);M.music('g2_chat',{fade:4});
    await M.say('','تفتح المحادثة نفسها. للمرة اللي ما تعرف كمها.','nar');M.hide();
    S.chat=await chatUI(M);
    if(S.chat==='locked'){await M.say('','تقفل الشاشة. الغرفة تظلم أكثر.','nar');M.hide()}}}],
 async script(M){const S=M.S;
  await M.card('ذكرى الزبونة','أمس. غرفتها، الساعة ٢ بالليل.');
  M.hint('تمشي بالأسهم أو بلمس الأرض. تستخدم الأشياء بزر E أو بلمسها. مو لازم تشوف كل شي.');
  M.unlock();
  const nudge=setTimeout(()=>{if(!M.obj('phone').done)M.goal('جوالها على السرير')},22000);
  await M.used('phone');clearTimeout(nudge);M.lock();
  S.pose='sit';M.music(null,{fade:5});M.bars(true);await M.wait(700);
  await M.say('','تحط الجوال على صدرها... وتطالع السقف لين يطلع الصبح.','nar');
  M.hide();await M.wait(1600);M.bars(false)}};

window.MEMORIES={abd:OFFICE,girl:ROOM};
})();
