/* cafe00.js — Chapter 00 only: the café seen from behind the counter (the view where customers sit and talk).
   A small neighbourhood coffee shop in Al Khobar at night, drawn in code as pixel art on the game's 344×192 grid
   (each grid pixel shows as a 4×4 square on the 1376×768 canvas, like every other picture in the game).
   Used only while Chapter 00 is on screen (body.c00). Every other night, the practice bar, the drink-preparation
   view (bar2.js / barista.js) and the memories keep their own pictures and are not touched by this file.

   Layers, back to front (index.html draw() calls these):
     drawBack  : the street outside (static picture + passing cars + pedestrians + drizzle), the glass tint,
                 then the room on top of it with the window and door glass cut out, so anything outside can only
                 ever be seen through the glass.
     (index.html draws the customers here)
     drawFront : the counter top and the side coffee station (espresso machine, grinder, the V60 on its scale,
                 the «قهوة المغرب» paper cups). Drawn over the customers, like the old counter strip.
     drawGlow  : lamp light, added on top in flat bands (no soft gradients).
   The counter line stays at COUNTER=596 (grid row 149), so the customers' positions, sizes and the cup/badge spots
   on the counter are exactly as before. The space in front of both seats is kept empty for cups and the badge.

   Pedestrians: PED_TYPES below (hijab, abaya with hair showing, thobe + shemagh, thobe + taqiyah, casual, worker).
   They walk in from beyond one edge of the glass and out past the other, never turn or vanish inside it.
   No dialogue, no collisions, no interaction. Test hooks: Cafe00.spawn('abaya'), Cafe00.peds, Cafe00.debug(). */
(()=>{'use strict';
const FW=344,FH=192,CG=149; // CG = the counter line on the grid (index.html COUNTER = 596 = 149×4)
const isOn=()=>document.body.classList.contains('c00');
const mk=()=>{const c=document.createElement('canvas');c.width=FW;c.height=FH;const g=c.getContext('2d');g.imageSmoothingEnabled=false;return{c,g}};
const STREET=mk(),BACK=mk(),FRONT=mk(),LIVE=mk(),GLOW=mk();
function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const R=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
function disc(g,cx,cy,rx,ry,c){g.fillStyle=c;for(let dy=-ry;dy<=ry;dy++){const w=Math.floor(rx*Math.sqrt(Math.max(0,1-(dy*dy)/(ry*ry||1))));g.fillRect(cx-w,cy+dy,2*w+1,1)}}
// banded light: a few flat rings stacked, so light stays in clean pixel steps
function pool(g,cx,cy,rx,ry,rgb,a,steps=3){for(let i=0;i<steps;i++){const k=1-i/steps;disc(g,cx,cy,Math.max(1,Math.round(rx*k)),Math.max(1,Math.round(ry*k)),`rgba(${rgb},${a})`)}}
const BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(v=>v/16);
const bay=(x,y)=>BAYER[(y&3)*4+(x&3)];

// Arabic text as hard pixels: drawn small, then every pixel is either fully on or off (no blur)
const FONT="Tajawal,'Segoe UI',Tahoma,sans-serif";
const TMP=document.createElement('canvas');TMP.width=240;TMP.height=40;const TG=TMP.getContext('2d',{willReadFrequently:true});
function ptext(g,str,x,y,size,col,o={}){const w=o.w||700,thr=o.thr??.45,align=o.align||'center';
 TG.clearRect(0,0,240,40);TG.font=`${w} ${size}px ${FONT}`;TG.direction='rtl';TG.textAlign='center';TG.textBaseline='middle';TG.fillStyle='#000';TG.fillText(str,120,20);
 const d=TG.getImageData(0,0,240,40).data,px=[];let x0=240,x1=0;
 for(let j=0;j<40;j++)for(let i=0;i<240;i++)if(d[(j*240+i)*4+3]>thr*255){px.push(i,j);if(i<x0)x0=i;if(i>x1)x1=i}
 const wd=x1-x0+1,ox=align==='center'?x-(wd>>1):align==='right'?x-wd+1:x;
 g.fillStyle=col;for(let k=0;k<px.length;k+=2)g.fillRect(ox+px[k]-x0,y+px[k+1]-20,1,1);return wd}

// ── where things are (grid) ──
const WIN={x:148,y:20,w:154,h:105};         // window glass (inside the frame)
const DOOR={x:319,y:27,w:25,h:CG-27};        // glass door on the right (customers come in here)
const MULL=[190,262];                        // window mullions, kept clear of both customers' faces
const LAMPS=[{x:36,y:90},{x:142,y:21},{x:226,y:15}]; // pendant bulbs (the first hangs low over the station)
const STEAM={x:21*4,y:133*4};                // steam from the espresso machine's group head (canvas px, for index.html)
const LANES={far:119,near:124};              // pedestrians' feet rows on the near pavement

// ── the street outside (static part) ──
function car(g,x,base,L,dir,body,lit){const H=Math.round(L*.36),cab=Math.round(H*.48),f=dir>0;
 const P=(lx,y,w,h,c)=>R(g,f?x+lx:x+L-lx-w,y,w,h,c);
 P(1,base-H+cab,L-2,H-cab-2,body.m);P(0,base-H+cab+1,L,H-cab-3,body.m);      // lower body
 P(Math.round(L*.18),base-H,Math.round(L*.6),cab,body.m);                      // cabin
 P(Math.round(L*.22),base-H+1,Math.round(L*.24),cab-1,'#10151f');P(Math.round(L*.5),base-H+1,Math.round(L*.24),cab-1,'#121823'); // windows
 P(0,base-4,L,1,body.d);P(1,base-H+cab,L-2,1,body.l);                          // shade + roof line light
 for(const k of[.2,.78]){R(g,(f?x+L*k:x+L-L*k)-2,base-3,4,3,'#0b0b0d');R(g,(f?x+L*k:x+L-L*k)-1,base-2,2,1,'#3a3a40')}
 P(L-1,base-H+cab+1,1,2,lit?'#fff1c8':'#8a8a80');P(0,base-H+cab+1,1,2,lit?'#d23a34':'#5a2422')}
function bakeStreet(){const g=STREET.g,r=rng(21);g.clearRect(0,0,FW,FH);
 [[0,'#0a0f1c'],[12,'#0c1324'],[20,'#10182b'],[27,'#151d32'],[33,'#1d1d2e'],[38,'#241f2b']].forEach(([y,c],i,a)=>R(g,0,y,FW,(a[i+1]?a[i+1][0]:44)-y,c));
 for(let i=0;i<5;i++)R(g,150+r()*190,2+r()*14,1,1,'#3a4058');
 // far minaret, faint, beyond the rooftops
 R(g,214,14,3,30,'#181d2c');R(g,212,22,7,2,'#1c2233');R(g,213,11,5,3,'#181d2c');R(g,215,8,1,3,'#181d2c');R(g,215,7,1,1,'#3e8a62');
 const bldg=(x0,x1,top,c,cd,par)=>{R(g,x0,top,x1-x0,86-top,c);R(g,x0,top,1,86-top,cd);R(g,x0,top-1,x1-x0,1,cd);
  if(par)for(let x=x0+1;x<x1-1;x+=4){R(g,x,top-3,2,1,cd);R(g,x-1+1,top-2,3,1,cd)}};
 const win=(x,y,w,h,s)=>{R(g,x-1,y-1,w+2,h+2,'#24252b');R(g,x,y,w,h,s==='warm'?'#9c7a4c':s==='tv'?'#4d6584':'#171b24');
  if(s==='warm'){R(g,x,y,w,1,'#b8935c');R(g,x+1,y+h-2,w-2,1,'#7a5c36')}if(s==='tv')R(g,x+1,y+1,w-2,1,'#6a84a6');R(g,x,y+(h>>1),w,1,'#24252b')};
 const ac=(x,y)=>{R(g,x,y,5,3,'#6e6c68');R(g,x,y+1,5,1,'#55534f');R(g,x+5,y+1,1,3,'#3a3936')};
 // B1: three floors, left edge (Gulf-style stepped parapet)
 bldg(132,188,28,'#393940','#2a2a31',1);
 [[146,34,'dark'],[160,34,'warm'],[174,34,'dark'],[146,48,'tv'],[160,48,'dark'],[174,48,'dark'],[146,62,'dark'],[174,62,'warm']].forEach(([x,y,s])=>win(x,y,6,8,s));
 ac(160,44);ac(146,58);ac(174,72);
 // B2: two floors with shops on the ground floor
 bldg(188,252,42,'#3e3c42','#2c2b31',1);
 [[196,47],[212,47],[228,47],[242,47]].forEach(([x,y],i)=>{win(x,y,7,7,i===2?'warm':'dark');if(i!==2)ac(x+1,y+9)});
 // shop 1: grocery, lit, with its sign
 R(g,190,55,30,10,'#1c1c20');R(g,191,56,28,8,'#bfb795');ptext(g,'تموينات',205,60,8,'#6e1f1f',{thr:.42});
 R(g,191,66,28,20,'#a99a72');R(g,191,66,28,1,'#c9b98c');for(let y=69;y<85;y+=4)R(g,192,y,26,1,'#7d7052');
 for(let x=193;x<217;x+=3)R(g,x,70+((x*7)%3),2,2,['#8a4a3a','#4a6a5a','#b89a5a'][x%3]);R(g,205,66,1,20,'#6e6248');
 // shop 2: tailor, closed shutter, unlit sign
 R(g,222,55,28,10,'#1c1c20');R(g,223,56,26,8,'#2c2d33');ptext(g,'خياط',236,60,8,'#6f6f66',{thr:.42});
 R(g,223,66,26,20,'#414247');for(let y=67;y<86;y+=2)R(g,223,y,26,1,'#36373b');R(g,223,85,26,1,'#2a2a2e');
 // B3: a villa behind its boundary wall
 R(g,258,44,40,24,'#47423c');R(g,258,43,40,1,'#35312c');for(let x=259;x<297;x+=4)R(g,x,41,2,2,'#35312c');
 win(266,50,6,7,'warm');win(284,50,6,7,'dark');ac(284,59);
 R(g,252,66,54,20,'#4a443b');R(g,252,65,54,2,'#575046');R(g,272,70,11,16,'#2a2622');R(g,277,70,1,16,'#1e1b18');
 // B4: three floors, right edge (seen through the door)
 bldg(306,360,30,'#37363d','#28282e',1);
 [[312,36,'dark'],[326,36,'dark'],[312,50,'warm'],[326,50,'tv'],[312,64,'dark'],[326,64,'dark']].forEach(([x,y,s])=>win(x,y,6,8,s));ac(326,46);
 R(g,306,74,54,12,'#2f2f34');for(let y=75;y<86;y+=2)R(g,306,y,54,1,'#29292e');
 // far pavement + painted kerb, the road, near kerb
 R(g,0,84,FW,3,'#323137');for(let x=0;x<FW;x+=8){R(g,x,87,4,1,'#7c7c76');R(g,x+4,87,4,1,'#1d1d21')}
 R(g,0,88,FW,19,'#15171c');for(let x=0;x<FW;x+=12)R(g,x+((x/12)&1),97,6,1,'#46463e');
 for(let y=89;y<107;y+=2){R(g,193,y,24,1,'#2a2620');if(y%4===1){R(g,182,y,5,1,'#3a3122');R(g,286,y,5,1,'#3a3122')}}
 for(let x=0;x<FW;x+=12){R(g,x,107,6,1,'#8e8e86');R(g,x+6,107,6,1,'#25252a');R(g,x,108,6,2,'#5c5c56');R(g,x+6,108,6,2,'#17171a')}
 // near pavement: interlocking pavers, rows growing as they come closer
 R(g,0,110,FW,FH-110,'#46433e');
 let y=110,h=2,row=0;while(y<FH){const bw=h*3+2;R(g,0,y+h-1,FW,1,'#38352f');for(let x=(row&1)*(bw>>1);x<FW;x+=bw)R(g,x,y,1,h,'#38352f');y+=h;row++;if(row%2===0)h++}
 // the café's own light on the pavement right outside (flat bands)
 pool(g,226,124,96,9,'255,196,130',.045,3);pool(g,330,126,24,8,'255,196,130',.05,2);
 // palm at the left edge, on the far pavement
 R(g,159,40,3,46,'#33291f');for(let yy=42;yy<86;yy+=3){R(g,159,yy,3,1,'#271f17');R(g,160,yy+1,1,1,'#40342a')}
 const fr=[[-2.9,1],[-2.5,1],[-2.0,.9],[-1.3,.9],[-.9,1],[-.4,1],[-3.4,.7],[.2,.7]];
 for(const[a,k]of fr){const L=16*k;for(let t=2;t<L;t++){const fx=160+Math.cos(a)*t,fy=39+Math.sin(a)*t+(t*t)/(L*2.2);R(g,fx,fy,1,1,t%3?'#22392b':'#2d4a36');if(t%2===0)R(g,fx,fy+1,1,1,'#1a2d22')}}
 R(g,158,37,5,3,'#2d4a36');
 // street lights (warm sodium), their glow on the walls and on the wet road
 const lamp=(px,ax,top)=>{R(g,px,top,2,86-top,'#26282d');R(g,Math.min(px,ax),top,Math.abs(ax-px)+2,1,'#26282d');R(g,ax-2,top+1,5,1,'#30323a');R(g,ax-1,top+2,3,1,'#ffe2a6');
  pool(g,ax,top+4,12,10,'255,206,140',.05,3);pool(g,ax,97,18,5,'255,196,120',.06,3)};
 lamp(176,184,34);lamp(296,288,32);
 // a parked white SUV on the far side
 car(g,254,92,38,-1,{m:'#9ea2a6',d:'#6c7074',l:'#c2c6ca'},false);
}

// ── the room (window and door glass left empty) ──
function bakeBack(){const g=BACK.g,r=rng(7);g.clearRect(0,0,FW,FH);
 const img=g.createImageData(FW,FH),d=img.data;
 for(let y=0;y<FH;y++)for(let x=0;x<FW;x++){let c;
  if(y<10)c=[30,21,15];
  else if(y>=131)c=(x%12===0)?[44,30,20]:[62,43,28];                 // wood wainscot under the window
  else if(x<58)c=(x%4===3)?[38,25,16]:((x>>2)%2?[86,56,33]:[78,50,29]); // slatted wood wall behind the station
  else c=[80,63,49];                                                  // plaster
  let L=0;for(const l of LAMPS){const dx=x-l.x,dy=(y-l.y)*1.3;L+=Math.max(0,1-Math.sqrt(dx*dx+dy*dy)/72)}
  const lv=Math.floor(Math.min(1,L)*3+bay(x,y)),k=1+lv*.12,n=(x>=58&&y>=10&&y<131&&r()<.05)?(r()<.5?-5:4):0;
  const i=(y*FW+x)*4;d[i]=Math.min(255,c[0]*k+n+lv*3);d[i+1]=Math.min(255,c[1]*k+n);d[i+2]=Math.min(255,c[2]*k+n-lv*2);d[i+3]=255}
 g.putImageData(img,0,0);
 R(g,0,9,FW,1,'#120c08');R(g,0,10,FW,1,'#3a281b');
 // shelves on the slat wall: a few bags of beans, a jar, cups, a pothos
 const shelf=y=>{R(g,1,y,56,2,'#7a5030');R(g,1,y,56,1,'#946238');R(g,1,y+2,56,1,'#2c1c10')};
 shelf(24);shelf(46);
 for(let i=0;i<3;i++){R(g,6,21-i*2,9,2,'#ddd5c8');R(g,6,22-i*2,9,1,'#b3aa9c')}R(g,17,18,4,6,'#5a3020');R(g,18,16,2,2,'#2a1a12');R(g,17,19,4,1,'#c99b5a');
 R(g,27,19,7,5,'#d9d1c4');R(g,27,19,7,1,'#efe9de');R(g,34,20,2,2,'#d9d1c4');
 R(g,5,34,8,12,'#9a7046');R(g,5,34,8,2,'#7a5432');R(g,7,38,4,4,'#e8dcc0');R(g,8,39,2,1,'#7a5432');
 R(g,15,36,7,10,'#2a2522');R(g,15,36,7,1,'#3a3430');R(g,16,39,5,3,'#c9a46a');
 R(g,25,37,7,9,'#7f939c');R(g,26,39,5,6,'#4a2c18');R(g,26,39,5,1,'#5e3a22');R(g,25,36,7,1,'#7a5030');
 R(g,41,41,8,5,'#cfc4b0');R(g,41,41,8,1,'#e2d9c8');
 [[40,37],[43,35],[46,36],[48,38],[42,39],[45,38],[50,46],[51,49],[50,52],[52,55],[51,58],[49,48],[53,51]].forEach(([x,y],i)=>R(g,x,y,2,2,i%2?'#3f6136':'#56803f'));
 // handwritten note taped to the slats (blue pen)
 R(g,7,59,25,16,'#2a1a10');R(g,6,58,25,16,'#e9e1c9');R(g,6,58,25,1,'#f3ecd8');R(g,7,57,4,2,'#cbc3ad');R(g,26,57,4,2,'#cbc3ad');
 ptext(g,'الكرك',18,62,9,'#2f4566',{w:500,thr:.38});ptext(g,'خلص..',19,70,9,'#2f4566',{w:500,thr:.38});
 // the menu board (chalk)
 R(g,66,14,68,58,'#4a2e1a');R(g,66,14,68,1,'#6e4a2c');R(g,68,16,64,54,'#1c2220');
 for(let i=0;i<18;i++)R(g,69+r()*62,17+r()*52,2,1,'#232a27');
 ptext(g,'قهوة المغرب',100,21,9,'#f0c26a');for(let x=74;x<127;x+=3)R(g,x,27,2,1,'#6d6a5c');
 [['اسبريسو','٩'],['لاتيه','١٥'],['فلات وايت','١٦'],['أمريكانو','١٣'],['V60','١٨']].forEach(([n,p],i)=>{const yy=34+i*8;
  ptext(g,n,128,yy,9,'#e6e0cf',{thr:.4,align:'right'});ptext(g,p,72,yy,9,'#e8c37a',{thr:.4,align:'left'});for(let x=92;x<104;x+=3)R(g,x,yy+2,1,1,'#4c4f48')});
 // window: cut the glass out, then frame, mullions, transom, ledge
 R(g,146,18,158,109,'#26262b');g.clearRect(WIN.x,WIN.y,WIN.w,WIN.h);
 for(const m of MULL){R(g,m,WIN.y,2,WIN.h,'#2a2a2f');R(g,m+1,WIN.y,1,WIN.h,'#3c3c43')}
 R(g,WIN.x,33,WIN.w,2,'#2a2a2f');R(g,WIN.x,34,WIN.w,1,'#3c3c43');
 R(g,146,18,158,1,'#3c3c43');R(g,146,125,158,2,'#1e1e22');
 R(g,143,127,164,4,'#6b4428');R(g,143,127,164,1,'#9a6a40');R(g,143,131,164,1,'#2a1a10');
 // the door (glass) and the split AC unit above it
 R(g,315,24,29,CG-24,'#27272c');g.clearRect(DOOR.x,DOOR.y,DOOR.w,DOOR.h);R(g,315,24,1,CG-24,'#3c3c43');
 R(g,323,82,2,28,'#9fa3a8');R(g,323,82,1,28,'#c6cace');R(g,321,84,2,1,'#6e7276');R(g,321,107,2,1,'#6e7276');
 R(g,329,52,11,13,'#ddd6c2');R(g,329,52,11,1,'#f0ead8');for(let yy=55;yy<63;yy+=2)R(g,331,yy,7-(yy%4),1,'#7a7468');
 R(g,312,11,34,10,'#d4d1ca');R(g,312,19,34,2,'#a7a399');R(g,314,17,30,1,'#6a6862');R(g,316,13,1,1,'#6fdc8c');R(g,312,11,34,1,'#e6e3dc');
 // pendant lamps
 for(const l of LAMPS){R(g,l.x,10,1,l.y-14,'#110d0b');
  R(g,l.x-2,l.y-5,5,1,'#2b2520');R(g,l.x-3,l.y-4,7,1,'#2b2520');R(g,l.x-4,l.y-3,9,1,'#332b24');R(g,l.x-5,l.y-2,11,1,'#9a7440');R(g,l.x-1,l.y-1,3,2,'#ffe6a8');R(g,l.x,l.y-1,1,1,'#fff6dc')}
}

// ── counter top + side coffee station (over the customers) ──
function cup(g,cx,top,h,tw,bw,o={}){for(let i=0;i<h;i++){const w=Math.round(tw-(tw-bw)*i/h),x=cx-(w>>1);
  const band=o.band&&i>=o.band[0]&&i<o.band[1];R(g,x,top+i,w,1,band?'#6b3c1e':'#e7dfd0');R(g,x+w-2,top+i,2,1,band?'#552e16':'#bfb6a4')}
 R(g,cx-(tw>>1),top,tw,1,'#f7f2e8')}
function bakeFront(){const g=FRONT.g,r=rng(3);g.clearRect(0,0,FW,FH);
 const img=g.createImageData(FW,FH),d=img.data;
 const pal=[[70,40,23],[88,52,29],[106,64,36],[124,77,44],[142,91,52],[160,106,62]];
 const ph=[],ph2=[];for(let y=0;y<FH;y++){ph.push(r()*7);ph2.push(r()*7)}
 const pools=[{x:118,y:160,rx:78,ry:16},{x:234,y:160,rx:78,ry:16},{x:30,y:156,rx:52,ry:14}];
 for(let y=CG;y<FH;y++)for(let x=0;x<FW;x++){
  const v=.5+.3*Math.sin(x*.031+ph[y])+.2*Math.sin(x*.093+ph2[y]);
  let L=0;for(const p of pools){const dx=(x-p.x)/p.rx,dy=(y-p.y)/p.ry;L+=Math.max(0,1-Math.sqrt(dx*dx+dy*dy))}
  let k=Math.floor(v*1.5+Math.min(1,L)*2.2+bay(x,y)+.6-(y-CG)*.012);k=Math.max(0,Math.min(5,k));
  let c=pal[k];if(y===CG)c=[156,102,58];else if(y===CG+1)c=[66,38,21];else if(y===FH-4)c=[150,98,56];else if(y>FH-4)c=[56,31,17];
  const i=(y*FW+x)*4;d[i]=c[0];d[i+1]=c[1];d[i+2]=c[2];d[i+3]=255}
 g.putImageData(img,0,0);
 // espresso machine (runs off the left edge of the picture)
 R(g,0,117,40,35,'#878d93');R(g,0,117,40,1,'#b7bcc1');R(g,0,118,40,2,'#a2a8ad');R(g,2,121,34,12,'#5b6066');R(g,2,121,34,1,'#6e7379');
 R(g,33,124,2,2,'#ffb35c');R(g,5,124,6,1,'#7f858b');R(g,5,126,4,1,'#7f858b');
 for(let i=0;i<3;i++){R(g,5+i*9,113,7,4,'#e6dfd2');R(g,5+i*9,113,7,1,'#f4efe6');R(g,10+i*9,113,2,4,'#bdb5a8')}R(g,0,116,40,1,'#c6cbd0');
 for(const gx of[8,24]){R(g,gx,133,8,3,'#b9bec3');R(g,gx+1,136,6,2,'#2a2624');R(g,gx+7,136,7,2,'#1c1816');R(g,gx+2,138,4,1,'#3a3430')}
 R(g,37,127,1,16,'#c6cbd0');R(g,36,142,2,2,'#9aa0a6');
 R(g,2,146,34,4,'#43474b');for(let x=3;x<35;x+=2)R(g,x,147,1,2,'#2d3034');R(g,0,150,40,3,'#5d6268');R(g,2,153,4,1,'#1c1c1e');R(g,32,153,4,1,'#1c1c1e');
 // grinder
 R(g,43,97,10,1,'#8a9298');for(let i=0;i<12;i++){const w=10-Math.floor(i/3);R(g,48-(w>>1),98+i,w,1,i<4?'#59626a':'#4a2c18')}R(g,45,98,1,5,'#7b858d');
 R(g,43,110,10,42,'#2e2b2a');R(g,43,110,10,1,'#4a4644');R(g,52,110,1,42,'#1c1a19');R(g,45,118,6,3,'#4a4644');R(g,46,119,1,1,'#ffb35c');
 R(g,46,132,4,2,'#8a9298');R(g,45,140,6,6,'#9aa0a6');R(g,45,140,6,1,'#c6cbd0');R(g,42,152,12,2,'#1c1a19');
 // V60 on its scale, over a glass server (moved here from the middle of the counter)
 R(g,55,151,21,3,'#1d1d20');R(g,55,151,21,1,'#3a3a3f');R(g,57,152,5,1,'#5fa585');
 R(g,59,141,12,10,'#b8c6cf');R(g,60,142,10,8,'#22303a');R(g,60,146,10,4,'#3a2214');R(g,60,146,10,1,'#5a3620');R(g,70,143,2,5,'#b8c6cf');
 for(let i=0;i<9;i++){const w=14-i;R(g,65-(w>>1),132+i,w,1,i%3===2?'#cfc8bc':'#ece6da')}R(g,57,131,15,1,'#f8f4ea');R(g,59,141,13,1,'#ece6da');
 // «قهوة المغرب» paper cups, stacked, and a tissue box (close to us, bottom left)
 // nested cups: the rims of the upper ones stick out above the bottom cup, each a little wider
 for(let i=3;i>=1;i--){const w=32+i,y=158-i*3;R(g,18-(w>>1),y,w,1,'#f7f2e8');R(g,18-(w>>1),y+1,w,2,'#e7dfd0');R(g,18+(w>>1)-2,y+1,2,2,'#bfb6a4')}
 cup(g,18,158,31,32,24,{band:[7,25]});
 R(g,15,166,7,1,'#f0b552');R(g,16,165,5,1,'#f0b552');R(g,17,164,3,1,'#f0b552'); // the logo: a setting sun
 ptext(g,'قهوة',17,172,9,'#f3e6cf',{thr:.4});ptext(g,'المغرب',17,179,9,'#f3e6cf',{thr:.4});
 R(g,38,175,24,14,'#dcd9d1');R(g,38,173,24,2,'#efede7');R(g,59,175,3,14,'#b9b6ad');R(g,38,181,21,2,'#5d7a8a');R(g,38,184,21,1,'#5d7a8a');
 R(g,45,168,9,6,'#fbfbf8');R(g,44,170,2,3,'#fbfbf8');R(g,53,169,2,4,'#e2e2dc');R(g,46,172,8,1,'#d6d6d0');
}

// ── lamp light (flat bands, added on top) ──
function bakeGlow(){const g=GLOW.g;g.clearRect(0,0,FW,FH);
 for(const l of LAMPS){pool(g,l.x,l.y+16,26,19,'255,176,96',.05,3);pool(g,l.x,l.y+1,5,2,'255,214,150',.12,2)}
 pool(g,34,125,4,3,'255,170,80',.12,2);pool(g,46,119,3,2,'255,170,80',.08,1);
 pool(g,118,156,60,10,'255,180,110',.035,3);pool(g,234,156,60,10,'255,180,110',.035,3)}

// ── pedestrians ──
// Side view, ~38–41 grid pixels tall, facing the way they walk. Local coords: x forward, y up from the feet (negative).
const pick=(a,r=Math.random)=>a[Math.floor(r()*a.length)];
const SKIN=['#a8744e','#8a5a3a','#bd8a62','#6c472e','#9c6a46'],HAIR=['#1b1410','#2a1c14','#141212','#3a2618'];
const PED_TYPES={
 hijab:{h:38,speed:[16,21],stride:4,pal:()=>({skin:pick(SKIN),scarf:pick(['#6e5357','#4f5d6e','#7d6a50','#5c4a5e']),coat:pick(['#3a4556','#54453b','#2f3a33']),legs:'#202128',shoe:'#b9b4aa',carry:'bag'})},
 abaya:{h:39,speed:[17,22],stride:4,pal:()=>({skin:pick(SKIN),hair:pick(HAIR),robe:'#15151a',robeS:'#0c0c10',edge:'#2b2b36',shoe:'#0c0c0e',carry:'phone'})},
 shemagh:{h:41,speed:[17,22],stride:4,pal:()=>({skin:pick(SKIN),robe:'#c9c6be',robeS:'#a29e95',beard:'#1a130f',shoe:'#3a2a20'})},
 thobe:{h:40,speed:[14,19],stride:4,pal:()=>({skin:pick(SKIN),robe:pick(['#c4c1b9','#9b978e','#8a8270']),robeS:'#77736b',hair:pick(['#1b1410','#6a6660']),beard:pick(['#1a130f','#5e5a54']),shoe:'#2a2018'})},
 casual:{h:40,speed:[19,25],stride:5,pal:()=>({skin:pick(SKIN),top:pick(['#4a5640','#3b3f4a','#5a3c3c']),legs:'#28344c',shoe:'#c9c9c4',carry:'pocket'})},
 worker:{h:40,speed:[18,23],stride:5,pal:()=>({skin:pick(SKIN),hair:'#1b1410',top:'#34496a',legs:'#2e4160',stripe:'#b9c0a2',shoe:'#1e1a16',cap:'#2b3c58'})}};
function person(g,p){const T=PED_TYPES[p.type],c=p.pal,d=p.dir,ox=Math.round(p.x),oy=Math.round(p.y);
 const P=(x,y,w,h,col)=>{if(!col)return;g.fillStyle=col;g.fillRect(d>0?ox+x:ox-x-w+1,oy+y,w,h)};
 const line=(x0,y0,x1,y1,col,w=2)=>{const n=Math.max(1,Math.ceil(Math.max(Math.abs(x1-x0),Math.abs(y1-y0))));for(let i=0;i<=n;i++){const k=i/n;P(Math.round(x0+(x1-x0)*k),Math.round(y0+(y1-y0)*k),w,1,col)}};
 const s=Math.sin(p.ph),st=T.stride,robe=p.type==='abaya'||p.type==='shemagh'||p.type==='thobe';
 const bob=Math.abs(s)>.7?1:0,L=p.h-20,hip=-L+bob,sh=hip-12,top=sh-8;
 const foot=ph=>{const sv=Math.sin(ph),cv=Math.cos(ph);return{x:Math.round(sv*st),lift:cv>0?Math.round(cv*(robe?1:2)):0}};
 const fN=foot(p.ph),fF=foot(p.ph+Math.PI);
 g.fillStyle='rgba(0,0,0,.32)';g.fillRect(ox-4,oy,9,1);
 const leg=(f,col)=>{const kx=Math.round(f.x*.5+(f.lift?1:0)),ky=Math.round((hip-f.lift)/2);line(-1,hip,kx-1,ky,col);line(kx-1,ky,f.x-1,-2-f.lift,col);P(f.x-1,-1-f.lift,3,1,c.shoe)};
 const legCol=c.legs||c.robeS||'#222',legColS=c.legs?shade(c.legs):'#1a1a1a';
 leg(fF,legColS);leg(fN,legCol);
 // far arm (behind the body)
 const armTop=sh+2,swing=c.carry==='pocket'?0:(c.carry==='bag'?1.5:3);
 const sleeve=c.robe||c.top||c.coat,sleeveS=c.robeS||shade(sleeve);
 line(0,armTop,Math.round(s*swing),sh+11,sleeveS);
 // robe / coat
 if(robe||p.type==='hijab'){const hem=p.type==='abaya'?-1:p.type==='hijab'?-Math.round(L*.42):-2,trail=p.type==='abaya'?2:1;
  const col=c.robe||c.coat,colS=c.robeS||shade(c.coat),lo=Math.min(fN.x,fF.x),hi=Math.max(fN.x,fF.x);
  for(let y=hip;y<=hem;y++){const k=(y-hip)/Math.max(1,hem-hip),fr=Math.round(3+(Math.max(hi+1,3)-3)*k),bk=Math.round(-3+(Math.min(lo-2,-3)+3)*k-trail*k*k);
   P(bk,y,fr-bk+1,1,col);P(bk,y,2,1,colS);if(c.edge&&y%3===0)P(fr,y,1,1,c.edge)}}
 // torso
 const topCol=c.robe||c.top||c.coat;P(-3,sh,7,hip-sh+1,topCol);P(-3,sh,2,hip-sh+1,c.robeS||shade(topCol));
 if(c.stripe){P(-3,sh+5,7,1,c.stripe);P(-3,hip-1,7,1,c.stripe)}
 if(p.type==='casual')P(-4,sh-1,3,3,c.top); // hood bunched at the back of the neck
 // head
 P(-1,top+7,3,1,c.skin);P(-2,top,6,7,c.skin);P(4,top+3,1,1,c.skin);P(2,top+2,1,1,'#120d0b');
 if(p.type==='shemagh'){const chk=(x0,y0,w,h)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++)P(x0+i,y0+j,1,1,((x0+i+y0+j)&1)&&((x0+i)%3)?'#d9d4ca':'#a8323a')};
  chk(-3,top-1,6,3);chk(-4,top+1,3,sh+9-top);chk(2,sh,2,6);P(-3,top,6,1,'#121212');P(-4,top+1,2,1,'#121212');P(1,top+5,3,2,c.beard)}
 else if(p.type==='thobe'){P(-2,top-1,6,2,'#e4e1da');P(-2,top+1,1,3,c.hair);P(1,top+5,3,2,c.beard)}
 else if(p.type==='hijab'){P(-3,top-1,7,9,c.scarf);P(1,top+1,3,5,c.skin);P(4,top+3,1,1,c.skin);P(2,top+2,1,1,'#120d0b');P(-3,sh,7,5,c.scarf);P(-3,sh,2,5,shade(c.scarf))}
 else if(p.type==='abaya'){P(-3,top-1,6,2,c.hair);P(-3,top,2,7,c.hair);P(-3,top+7,2,8,c.hair);P(2,top,2,1,c.hair)}
 else if(p.type==='casual'){P(-2,top-1,6,2,'#1b1410');P(-3,top,1,4,'#1b1410');P(-2,top+1,1,2,'#1b1410')}
 else if(p.type==='worker'){P(-2,top-1,6,2,c.cap);P(4,top+1,2,1,c.cap);P(-2,top+1,1,2,c.hair)}
 // near arm (in front)
 if(c.carry==='phone'){line(0,armTop,1,sh+8,sleeve);line(1,sh+8,3,sh+5,sleeve);P(3,sh+3,1,3,'#8fb4e0');P(3,sh+6,1,1,c.skin)}
 else{const hx=Math.round(-s*swing);line(0,armTop,hx,sh+11,sleeve);P(hx,sh+12,2,1,c.skin);
  if(c.carry==='bag'){P(hx-1,sh+13,4,5,'#cfccc2');P(hx-1,sh+13,4,1,'#e6e3da');P(hx+2,sh+14,1,4,'#a9a69c')}}}
function shade(hex){if(!hex)return hex;const n=parseInt(hex.slice(1),16),f=v=>Math.max(0,Math.round(v*.72));return'#'+[f(n>>16),f(n>>8&255),f(n&255)].map(v=>v.toString(16).padStart(2,'0')).join('')}

// who walks by: a shuffled round of every type, so the street never repeats the same person twice in a row
let peds=[],bag=[],nextPed=1.4,cars=[],nextCar=5,drops=[],baked=false,clock=0;
const EDGE_L=WIN.x-14,EDGE_R=FW+14; // spawn/leave points: hidden behind the wall on the left, past the picture edge on the right
function nextType(){if(!bag.length)bag=Object.keys(PED_TYPES).sort(()=>Math.random()-.5);return bag.pop()}
function spawn(type,o={}){type=type||nextType();const T=PED_TYPES[type];const dir=o.dir||(Math.random()<.5?1:-1),lane=dir>0?'far':'near';
 const x=o.x??(dir>0?EDGE_L:EDGE_R);
 if(!o.force&&peds.some(q=>q.lane===lane&&Math.abs(q.x-x)<22))return null;
 const p={type,dir,lane,x,y:LANES[lane],h:T.h+(Math.random()<.5?0:-1),sp:o.sp||T.speed[0]+Math.random()*(T.speed[1]-T.speed[0]),ph:Math.random()*6.28,pal:T.pal()};
 peds.push(p);return p}
function step(sec){if(!isOn())return;clock+=sec;
 if((nextPed-=sec)<=0){const p=spawn();
  if(p&&Math.random()<.22){const mate=p.type==='shemagh'?'abaya':p.type==='abaya'?'shemagh':p.type==='casual'?'casual':null;
   if(mate)spawn(mate,{dir:p.dir,x:p.x-p.dir*11,sp:p.sp,force:1})}
  nextPed=p?4+Math.random()*9:1}
 for(const p of peds){let sp=p.sp;
  for(const q of peds)if(q!==p&&q.lane===p.lane&&(q.x-p.x)*p.dir>0&&Math.abs(q.x-p.x)<13)sp=Math.min(sp,q.sp); // never walk through the one ahead
  const dx=sp*sec;p.x+=dx*p.dir;p.ph+=dx*Math.PI/(2*PED_TYPES[p.type].stride)}
 peds=peds.filter(p=>p.dir>0?p.x<EDGE_R+6:p.x>EDGE_L-6);
 if((nextCar-=sec)<=0){const dir=Math.random()<.5?1:-1,L=dir>0?40:34;
  cars.push({dir,L,x:dir>0?WIN.x-L-20:FW+20,base:dir>0?106:98,sp:55+Math.random()*25,body:pick([{m:'#a9adb1',d:'#73777b',l:'#cfd3d7'},{m:'#2c2f36',d:'#1d1f24',l:'#454952'},{m:'#6d6458',d:'#4b443b',l:'#8c8274'}])});nextCar=14+Math.random()*20}
 for(const k of cars)k.x+=k.sp*sec*k.dir;cars=cars.filter(k=>k.dir>0?k.x<FW+20:k.x>WIN.x-k.L-30);
 if(!drops.length)for(let i=0;i<46;i++)drops.push({x:WIN.x+Math.random()*(FW-WIN.x),y:WIN.y+Math.random()*(CG-WIN.y),v:90+Math.random()*50});
 for(const r of drops){r.y+=r.v*sec;r.x+=r.v*sec*.12;if(r.y>CG){r.y=WIN.y-Math.random()*10;r.x=WIN.x+Math.random()*(FW-WIN.x)}}}

function bake(){bakeStreet();bakeBack();bakeFront();bakeGlow();baked=true}
if(document.fonts&&document.fonts.load)Promise.all(['700 9px Tajawal','500 8px Tajawal'].map(f=>document.fonts.load(f))).then(()=>{baked=false}).catch(()=>{});

function drawBack(X,W,H){if(!baked)bake();const g=LIVE.g;g.clearRect(0,0,FW,FH);g.drawImage(STREET.c,0,0);
 for(const k of cars){car(g,k.x,k.base,k.L,k.dir,k.body,true);const fx=k.dir>0?Math.round(k.x+k.L):Math.round(k.x)-1;
  pool(g,fx+k.dir*10,k.base-3,10,2,'255,236,190',.05,2);pool(g,fx,k.base-5,2,1,'255,240,200',.25,1)}
 g.fillStyle='rgba(150,165,200,.16)';for(const r of drops)g.fillRect(Math.round(r.x),Math.round(r.y),1,3);
 for(const p of peds.filter(p=>p.lane==='far'))person(g,p);
 for(const p of peds.filter(p=>p.lane==='near'))person(g,p);
 // the glass: a cool tint so the outside stays quieter than the room, and the room's warm light on its lower half
 for(const r of[WIN,DOOR]){R(g,r.x,r.y,r.w,r.h,'rgba(10,14,28,.30)');R(g,r.x,r.y+r.h-14,r.w,14,'rgba(255,186,120,.035)');R(g,r.x,r.y+r.h-7,r.w,7,'rgba(255,186,120,.03)')}
 g.drawImage(BACK.c,0,0);
 X.drawImage(LIVE.c,0,0,W,H)}
function drawFront(X,W,H){if(!baked)bake();X.drawImage(FRONT.c,0,0,W,H)}
function drawGlow(X,W,H,t){if(!baked)bake();X.save();X.globalCompositeOperation='lighter';X.globalAlpha=.92+.08*Math.sin(t*.02);X.drawImage(GLOW.c,0,0,W,H);X.restore()}

window.Cafe00={on:isOn,step,drawBack,drawFront,drawGlow,STEAM,spawn,PED_TYPES,
 get peds(){return peds},rebake(){baked=false},
 debug:()=>[`cafe00: pedestrians ${peds.map(p=>p.type+'@'+Math.round(p.x)+(p.dir>0?'→':'←')).join(' ')||'—'}  cars ${cars.length}`]};
})();
