// screens.js — Chapter 00 only. While Chapter 00 is on screen (its menu, the night, its cards):
//  - the café fills the screen (full screen starts on the first click; if the player turns it off, that is saved),
//  - ESC or the controller's Start opens a pause menu: continue / settings / exit to the chapter menu (asks first);
//    the game hears no keys while it is open,
//  - settings hold the three volume bars (voice, music, effects incl. rain), right = louder, starting at 50,
//  - buttons and text are bigger, with a clear selection ring; arrows or a controller move between buttons
//    (A continues and picks, B goes back, in memories the stick walks and A uses).
// Every other night, the practice bar and the main menu stay exactly as before. The bar itself is still mouse only.
(function(){
const $=id=>document.getElementById(id);
if(!$('frame')||!document.querySelector('.tools'))return;
let ON=false,via='mouse';
const inC00=()=>!!(window.Chapter00&&Chapter00.running)||!!document.querySelector('#card:not([hidden]) [id^="c0"]');
const memRunning=()=>!!(window.Memory&&window.Memory.running);
const shown=el=>{if(!el||el.disabled||el.closest('[hidden]'))return false;const r=el.getBoundingClientRect();return r.width>1&&r.height>1&&getComputedStyle(el).visibility!=='hidden'};

// ---------- moving between buttons ----------
function layer(){for(const s of['#pz:not([hidden])','#b2:not([hidden])','.pmod:not([hidden])','#card:not([hidden])']){const e=document.querySelector(s);if(e&&shown(e))return e}
 const ui=$('ui');if(ui&&[...ui.querySelectorAll('button')].some(shown))return ui;return document}
const items=sc=>[...sc.querySelectorAll('button,input[type=range],select')].filter(shown);
const best=list=>list.find(b=>b.matches('.go'))||list[0];
function mark(){document.querySelectorAll('.padsel').forEach(e=>e.classList.remove('padsel'));const a=document.activeElement;if(ON&&via!=='mouse'&&a&&a!==document.body)a.classList.add('padsel')}
function put(el){if(!el)return;el.focus();mark()}
function move(dir){const sc=layer(),list=items(sc);if(!list.length)return false;const a=document.activeElement;
 if(!list.includes(a)){if(sc===document&&!(a&&a.tagName==='BUTTON'))return false;put(best(list));return true}
 const r=a.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let pick=null,score=1e9;
 for(const b of list){if(b===a)continue;const q=b.getBoundingClientRect(),dx=q.left+q.width/2-cx,dy=q.top+q.height/2-cy;
  const main=dir==='up'?-dy:dir==='down'?dy:dir==='left'?-dx:dx,side=dir==='up'||dir==='down'?Math.abs(dx):Math.abs(dy);
  if(main<4)continue;const s=main+side*2;if(s<score){score=s;pick=b}}
 if(pick)put(pick);return true}
const KDIR={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'};
addEventListener('keydown',e=>{via='key';if(!ON||e.defaultPrevented||memRunning()&&!paused())return;const d=KDIR[e.code];if(!d)return;
 const a=document.activeElement;if(a&&a.tagName==='SELECT')return;if(a&&a.type==='range'&&(d==='left'||d==='right'))return;
 if(move(d))e.preventDefault()});
addEventListener('pointerdown',()=>{via='mouse';mark()},true);
addEventListener('focusin',mark);
// a new card, popup or set of choices: select its main button so keys and the controller work right away
let tm=0;new MutationObserver(()=>{if(!ON)return;clearTimeout(tm);tm=setTimeout(()=>{const sc=layer();if(sc===document)return;const a=document.activeElement;if(a&&sc.contains(a)&&a!==sc)return;const list=items(sc);if(list.length)put(best(list))},60)}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden']});

// ---------- the pause menu ----------
const pz=document.createElement('div');pz.className='pz';pz.id='pz';pz.hidden=true;pz.setAttribute('role','dialog');pz.setAttribute('aria-label','القائمة');
pz.innerHTML=`<div class="pzcard">
 <section data-p="main"><h2>متوقف</h2><div class="pzlist"><button class="go" data-a="resume">كمّل</button><button data-a="settings">الإعدادات</button><button data-a="exit">الخروج لقائمة الفصل</button></div>
  <p class="keys">ESC أو Start في يد التحكم يفتح ويسكّر هالقائمة</p></section>
 <section data-p="settings" hidden><h2>الإعدادات</h2><div id="pzrows"></div>
  <details><summary>متقدم: أصوات الشخصيات</summary></details>
  <div class="pzfoot"><button class="go" data-a="back">رجوع</button></div></section>
 <section data-p="exit" hidden><h2>ترجع لقائمة الفصل؟</h2><p>تقدر تكمل من آخر حفظ. اللي بعده بيروح.</p>
  <div class="pzfoot"><button class="go" data-a="back">لا، رجوع</button><button data-a="quit">إيه، اطلع</button></div></section></div>`;
document.body.appendChild(pz);
const rows=pz.querySelector('#pzrows'),det=pz.querySelector('details');
const num=['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'],ar=n=>String(n).replace(/\d/g,d=>num[d]);
// the same volume bars the game already has; they move into the menu while in Chapter 00 and back after
const BARS=[['vvol','صوت الكلام'],['mvol','الموسيقى'],['fxvol','المؤثرات']].map(([id,name])=>{const r=$(id);if(!r)return null;
 const row=document.createElement('div');row.className='pzrow';const s=document.createElement('span');s.textContent=name;const b=document.createElement('b');b.className='vnum';
 row.append(s,b);rows.append(row);const show=()=>{b.textContent=ar(r.value)};r.addEventListener('input',show);return{r,row,b,show,home:r.parentNode,next:r.nextSibling}}).filter(Boolean);
const fs=document.createElement('button');{const row=document.createElement('div');row.className='pzrow tg';const s=document.createElement('span');s.textContent='شاشة كاملة';row.append(s,fs);rows.append(row)}
const fsPaint=()=>{const on=!!document.fullscreenElement;fs.setAttribute('aria-pressed',on);fs.textContent=on?'شغّالة':'طافية'};fsPaint();
const MOVE=[['vset'],['vpanel']].map(([id])=>{const e=$(id);return e?{e,home:e.parentNode,next:e.nextSibling}:null}).filter(Boolean);

let returnTo=null;
const paused=()=>!pz.hidden;
const show=p=>{pz.querySelectorAll('section').forEach(s=>s.hidden=s.dataset.p!==p);const b=pz.querySelector(`section[data-p="${p}"] :is(input,button)`);if(b)b.focus()};
const open=()=>{if(!ON||paused())return;returnTo=document.activeElement;pz.hidden=false;fsPaint();BARS.forEach(x=>x.show());show('main')};
const close=()=>{pz.hidden=true;if(returnTo&&returnTo.isConnected&&returnTo!==document.body&&shown(returnTo))try{returnTo.focus()}catch(e){}else if(pz.contains(document.activeElement))document.activeElement.blur()};
const back=()=>{const cur=[...pz.querySelectorAll('section')].find(s=>!s.hidden);if(!cur||cur.dataset.p==='main')close();else show('main')};
const quit=()=>{close();if(window.Chapter00)Chapter00.menu()};
pz.addEventListener('click',e=>{const a=e.target.closest('button[data-a]');if(!a){if(e.target===pz)close();return}e.stopPropagation();
 ({resume:close,settings:()=>show('settings'),exit:()=>show('exit'),back,quit})[a.dataset.a]()});
window.CafePause={open,close,get on(){return paused()}};
// while the menu is open the game underneath hears nothing
addEventListener('keydown',e=>{if(!paused())return;e.stopImmediatePropagation();
 if(e.key==='Escape'){e.preventDefault();back();return}
 const d=KDIR[e.code];if(!d)return; // Space / Enter still press the selected button
 const a=document.activeElement;if(a&&a.type==='range'&&(d==='left'||d==='right'))return;
 e.preventDefault();move(d)},true);
// opening: after the game had its turn with ESC
addEventListener('keydown',e=>{if(ON&&!paused()&&e.key==='Escape'&&!e.defaultPrevented&&!e.padB){e.preventDefault();open()}});

// ---------- full screen ----------
const fsWant=()=>{try{return localStorage.getItem('cafe.fullscreen')!=='0'}catch(e){return true}};
let fsAsked=false;
const fsOn=async()=>{fsAsked=true;try{await document.documentElement.requestFullscreen();if(navigator.keyboard&&navigator.keyboard.lock)navigator.keyboard.lock(['Escape']).catch(()=>{})}catch(e){}fsPaint()};
fs.addEventListener('click',async()=>{const on=!document.fullscreenElement;try{localStorage.setItem('cafe.fullscreen',on?'1':'0')}catch(e){}if(on)await fsOn();else{try{await document.exitFullscreen()}catch(e){}fsPaint()}});
// the browser only allows full screen right after a click or key: the "Chapter 00" button, or the first one inside it
const tryFs=e=>{if(!e.isTrusted||fsAsked||e.key==='Escape'||document.fullscreenElement||!fsWant())return;if(ON||e.target.closest&&e.target.closest('#start4,#m4'))fsOn()};
addEventListener('pointerdown',tryFs,true);addEventListener('keydown',tryFs,true);
document.addEventListener('fullscreenchange',()=>{fsPaint();if(ON&&!document.fullscreenElement&&!paused())open()});

// ---------- entering and leaving Chapter 00 ----------
function enter(){ON=true;document.body.classList.add('c00');
 for(const x of BARS){x.row.insertBefore(x.r,x.b);x.show()}
 for(const x of MOVE)det.append(x.e);
 // the bars start from the middle (50) the first time
 try{if(!localStorage.getItem('cafe.vol50')){localStorage.setItem('cafe.vol50','1');for(const x of BARS){x.r.value=50;x.r.dispatchEvent(new Event('input',{bubbles:true}))}}}catch(e){}
 const h=document.createElement('div');h.className='padhint';h.innerHTML='<b>ESC</b> للقائمة والإعدادات';document.body.appendChild(h);setTimeout(()=>{h.style.opacity=0;setTimeout(()=>h.remove(),500)},6000)}
function leave(){ON=false;close();document.body.classList.remove('c00');mark();
 for(const x of BARS)x.home.insertBefore(x.r,x.next&&x.next.parentNode===x.home?x.next:null);
 for(const x of MOVE)x.home.insertBefore(x.e,x.next&&x.next.parentNode===x.home?x.next:null);
 fsAsked=false;if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}
setInterval(()=>{const v=inC00();if(v!==ON)(v?enter:leave)()},250);

// ---------- game controller ----------
const key=(type,code,k,extra)=>{const ev=new KeyboardEvent(type,{code,key:k||code,bubbles:true,cancelable:true});if(extra)Object.assign(ev,extra);(document.activeElement||document.body).dispatchEvent(ev)};
const ARROW={up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight'};
let was={},rep={},hinted=false;
function hint(){if(hinted)return;hinted=true;const h=document.createElement('div');h.className='padhint';
 h.innerHTML='يد التحكم شغّالة: <b>A</b> تكمل وتختار · <b>الأسهم</b> تتنقل · <b>B</b> رجوع · <b>Start</b> القائمة';
 document.body.appendChild(h);setTimeout(()=>{h.style.opacity=0;setTimeout(()=>h.remove(),500)},7000)}
const stepBar=d=>{const a=document.activeElement;if(!a||a.type!=='range'||(d!=='left'&&d!=='right'))return false;
 a.value=Math.max(0,Math.min(100,+a.value+(d==='right'?5:-5)));a.dispatchEvent(new Event('input',{bubbles:true}));return true};
function poll(t){requestAnimationFrame(poll);const p=ON&&navigator.getGamepads?[...navigator.getGamepads()].find(Boolean):null;if(!p){was={};return}
 const B=i=>!!(p.buttons[i]&&p.buttons[i].pressed),ax=i=>p.axes[i]||0;
 const now={up:B(12)||ax(1)<-.55,down:B(13)||ax(1)>.55,left:B(14)||ax(0)<-.55,right:B(15)||ax(0)>.55,a:B(0),b:B(1),start:B(9)};
 const press=k=>now[k]&&!was[k],walk=memRunning()&&!paused();
 if(Object.values(now).some(Boolean)){via='pad';hint()}
 for(const d of['up','down','left','right']){
  if(walk){if(press(d))key('keydown',ARROW[d]);else if(!now[d]&&was[d])key('keyup',ARROW[d]);continue} // in a memory the stick walks
  const go=()=>{if(!stepBar(d))move(d)};
  if(press(d)){rep[d]=t+380;go()}else if(now[d]&&t>rep[d]){rep[d]=t+(document.activeElement&&document.activeElement.type==='range'?90:150);go()}}
 if(press('a')){const a=document.activeElement;
  if(walk){key('keydown','KeyE','e');key('keyup','KeyE','e')}
  else if(a&&a!==document.body&&a.tagName==='BUTTON'&&shown(a))a.click();
  else{key('keydown','Space',' ');key('keyup','Space',' ')}}
 if(press('b')){if(paused())back();else key('keydown','Escape','Escape',{padB:true})}
 if(press('start'))paused()?close():open();
 was=now}
requestAnimationFrame(poll);
})();
