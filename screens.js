// screens.js — keyboard arrows and a game controller move between buttons,
// with a clear selection ring; A / Space continues, B goes back, Start (or ESC) opens the pause menu in the café.
// It never changes the story or the game rules: it only presses the same buttons and keys the player already has.
(function(){
const MENU=!!document.querySelector('nav.menu');
let via='mouse',back=null;
const memRunning=()=>!!(window.Memory&&window.Memory.running);
const shown=el=>{if(!el||el.disabled||el.closest('[hidden]'))return false;const r=el.getBoundingClientRect();return r.width>1&&r.height>1&&getComputedStyle(el).visibility!=='hidden'};
// the top layer the player is looking at: the bar, a popup, a card, the dialogue choices, else the whole page
function layer(){for(const s of['#pz:not([hidden])','#b2:not([hidden])','.pmod:not([hidden])','.panel:not([hidden])','#card:not([hidden])']){const e=document.querySelector(s);if(e&&shown(e))return e}
 const ui=document.getElementById('ui');if(ui&&[...ui.querySelectorAll('button')].some(shown))return ui;return document}
const items=sc=>[...sc.querySelectorAll('button,input[type=range],select')].filter(shown);
const best=list=>list.find(b=>b.matches('.go,.main'))||list[0];
function put(el){if(!el)return;if(MENU&&el.closest('nav.menu'))back=el;el.focus({preventScroll:false});mark()}
function mark(){document.querySelectorAll('.padsel').forEach(e=>e.classList.remove('padsel'));const a=document.activeElement;if(via!=='mouse'&&a&&a!==document.body)a.classList.add('padsel')}
// move to the nearest button in a screen direction
function move(dir){const sc=layer(),list=items(sc);if(!list.length)return false;const a=document.activeElement;
 if(!list.includes(a)){if(sc===document&&!MENU&&!(a&&a.tagName==='BUTTON'))return false;put(best(list));return true}
 const r=a.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let pick=null,score=1e9;
 for(const b of list){if(b===a)continue;const q=b.getBoundingClientRect(),dx=q.left+q.width/2-cx,dy=q.top+q.height/2-cy;
  const main=dir==='up'?-dy:dir==='down'?dy:dir==='left'?-dx:dx,side=dir==='up'||dir==='down'?Math.abs(dx):Math.abs(dy);
  if(main<4)continue;const s=main+side*2;if(s<score){score=s;pick=b}}
 if(pick)put(pick);return true}
const KDIR={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'};
addEventListener('keydown',e=>{via='key';if(e.defaultPrevented||memRunning()&&!window.CAFE_PAUSED)return;const d=KDIR[e.code];if(!d)return;
 const a=document.activeElement;if(a&&a.tagName==='SELECT')return;if(a&&a.type==='range'&&(d==='left'||d==='right'))return;
 if(move(d))e.preventDefault()});
addEventListener('pointerdown',()=>{via='mouse';mark()},true);
addEventListener('focusin',mark);
// when a new card, popup or set of choices opens, select its main button so keys and the controller work right away
// on the main menu, closing a panel gives the selection back to the button that opened it
for(const t of['focusin','click'])addEventListener(t,ev=>{if(MENU&&ev.target.closest&&ev.target.closest('nav.menu'))back=ev.target.closest('button')||back},true);
let tm=0;new MutationObserver(()=>{clearTimeout(tm);tm=setTimeout(()=>{const sc=layer();if(sc===document){const a=document.activeElement;if(MENU&&back&&(!a||a===document.body||!shown(a)))put(back);return}const a=document.activeElement;if(a&&sc.contains(a)&&a!==sc)return;if(a&&a.closest&&a.closest(".tools,.vpanel"))return;const list=items(sc);if(list.length)put(best(list))},60)}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['hidden']});
if(MENU)addEventListener('load',()=>put(document.getElementById('open')));

// ---- game controller ----
const key=(type,code,k)=>(document.activeElement||document.body).dispatchEvent(new KeyboardEvent(type,{code,key:k||code,bubbles:true,cancelable:true}));
const ARROW={up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight'};
let was={},rep={},hinted=false;
function hint(){if(hinted)return;hinted=true;const h=document.createElement('div');h.className='padhint';
 h.innerHTML=MENU?'يد التحكم شغّالة: <b>الأسهم</b> تتنقل · <b>A</b> تختار · <b>B</b> رجوع':'يد التحكم شغّالة: <b>A</b> تكمل وتختار · <b>الأسهم</b> تتنقل · <b>B</b> رجوع · <b>Start</b> القائمة';
 document.body.appendChild(h);setTimeout(()=>{h.style.opacity=0;setTimeout(()=>h.remove(),500)},7000)}
addEventListener('gamepadconnected',hint);
function poll(t){requestAnimationFrame(poll);const p=navigator.getGamepads?[...navigator.getGamepads()].find(Boolean):null;if(!p)return;
 const B=i=>!!(p.buttons[i]&&p.buttons[i].pressed),ax=i=>p.axes[i]||0;
 const now={up:B(12)||ax(1)<-.55,down:B(13)||ax(1)>.55,left:B(14)||ax(0)<-.55,right:B(15)||ax(0)>.55,a:B(0),b:B(1),start:B(9)};
 const press=k=>now[k]&&!was[k];
 if(Object.values(now).some(Boolean)){via='pad';hint()}
 for(const d of['up','down','left','right']){
  if(memRunning()&&!window.CAFE_PAUSED){ // inside a memory the stick walks, like holding the arrow keys
   if(press(d))key('keydown',ARROW[d]);else if(!now[d]&&was[d])key('keyup',ARROW[d]);continue}
  const go=d=>{if(!(window.__padBar&&window.__padBar(d)))move(d)};
  if(press(d)){rep[d]=t+380;go(d)}else if(now[d]&&t>rep[d]){rep[d]=t+(window.__padBar&&document.activeElement.type==="range"?90:150);go(d)}}
 if(press('a')){const a=document.activeElement;
  if(memRunning()&&!window.CAFE_PAUSED){key('keydown','KeyE','e');key('keyup','KeyE','e')}
  else if(a&&a!==document.body&&a.tagName==='BUTTON'&&shown(a))a.click();
  else{key('keydown','Space',' ');key('keyup','Space',' ')}}
 if(press('b')){if(window.__pause&&window.__pause.on)window.__pause.back();else{const ev=new KeyboardEvent('keydown',{code:'Escape',key:'Escape',bubbles:true,cancelable:true});ev.padB=true;(document.activeElement||document.body).dispatchEvent(ev)}}
 if(press('start')&&!MENU){if(window.__pause)window.__pause.on?window.__pause.close():window.__pause.open();else key('keydown','F4')}
 was=now}
requestAnimationFrame(poll);window.__move=move;
})();
// volume bars: a number beside each one, and the controller's left/right moves the selected bar
(function(){const bars=[...document.querySelectorAll('.vol input[type=range]')];
 const num=['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'],ar=n=>String(n).replace(/\d/g,d=>num[d]);
 for(const r of bars){const b=document.createElement('b');b.className='vnum';r.after(b);const show=()=>{b.textContent=ar(r.value)};r.addEventListener('input',show);show()}
 window.__padBar=(dir)=>{const a=document.activeElement;if(!bars.includes(a)||(dir!=='left'&&dir!=='right'))return false;
  a.value=Math.max(0,Math.min(100,+a.value+(dir==='right'?5:-5)));a.dispatchEvent(new Event('input',{bubbles:true}));return true}})();
// ---- the café: full window + the ESC menu (continue / settings / exit), like other indie games ----
(function(){if(!document.getElementById('frame')||!document.querySelector('.tools'))return;
 document.body.classList.add('full');
 const pz=document.createElement('div');pz.className='pz';pz.id='pz';pz.hidden=true;pz.setAttribute('role','dialog');pz.setAttribute('aria-label','القائمة');
 pz.innerHTML=`<div class="pzcard">
  <section data-p="main"><h2>متوقف</h2><div class="pzlist"><button class="go" data-a="resume">كمّل</button><button data-a="settings">الإعدادات</button><button data-a="exit">الخروج للقائمة الرئيسية</button></div>
   <p class="keys">ESC أو Start في يد التحكم يفتح ويسكّر هالقائمة</p></section>
  <section data-p="settings" hidden><h2>الإعدادات</h2><div id="pzrows"></div>
   <details><summary>متقدم: أصوات الشخصيات</summary></details>
   <div class="pzfoot"><button class="go" data-a="back">رجوع</button></div></section>
  <section data-p="exit" hidden><h2>ترجع للقائمة الرئيسية؟</h2><p>اللي ما انحفظ من الليلة بيروح.</p>
   <div class="pzfoot"><button class="go" data-a="back">لا، رجوع</button><button data-a="quit">إيه، اطلع</button></div></section></div>`;
 document.body.appendChild(pz);
 const rows=pz.querySelector('#pzrows'),$=id=>document.getElementById(id);
 // the volume bars move here (same bars, so they keep working and saving)
 for(const [id,name] of [['vvol','صوت الكلام'],['mvol','الموسيقى'],['fxvol','المؤثرات']]){const r=$(id);if(!r)continue;const num=r.nextElementSibling;
  const row=document.createElement('div');row.className='pzrow';const s=document.createElement('span');s.textContent=name;row.append(s,r);if(num&&num.classList.contains('vnum'))row.append(num);rows.append(row)}
 // on/off switches
 const toggle=(btn,name,on,off)=>{if(!btn)return;const row=document.createElement('div');row.className='pzrow tg';const s=document.createElement('span');s.textContent=name;row.append(s,btn);rows.append(row);
  const paint=()=>{btn.textContent=btn.getAttribute('aria-pressed')==='true'?on:off};paint();new MutationObserver(paint).observe(btn,{attributes:true,attributeFilter:['aria-pressed']})};
 // (no on/off switches for music or rain: the bars above already go down to zero)
 const fs=document.createElement('button');fs.setAttribute('aria-pressed','false');toggle(fs,'شاشة كاملة','شغّالة','طافية');
 const fsPaint=()=>fs.setAttribute('aria-pressed',!!document.fullscreenElement);
 // full screen is on by default: the browser only allows it after a click or key, so it starts on the first one
 const fsWant=()=>{try{return localStorage.getItem('screens.fs')!=='0'}catch(e){return true}};
 const fsOn=async()=>{try{await document.documentElement.requestFullscreen();if(navigator.keyboard&&navigator.keyboard.lock)navigator.keyboard.lock(['Escape']).catch(()=>{})}catch(e){}fsPaint()};
 fs.addEventListener('click',async()=>{const on=!document.fullscreenElement;try{localStorage.setItem('screens.fs',on?'1':'0')}catch(e){}if(on)await fsOn();else{try{await document.exitFullscreen()}catch(e){}fsPaint()}});
 const first=e=>{if(!e.isTrusted)return;removeEventListener('pointerdown',first,true);removeEventListener('keydown',first,true);if(fsWant()&&!document.fullscreenElement&&!(e.key==='Escape'))fsOn()};
 addEventListener('pointerdown',first,true);addEventListener('keydown',first,true);
 // voice tuning stays, tucked under "advanced"
 const det=pz.querySelector('details');if($('vset'))det.append($('vset'));if($('vpanel'))det.append($('vpanel'));
 let returnTo=null;
 const show=p=>{pz.querySelectorAll('section').forEach(s=>s.hidden=s.dataset.p!==p);const b=pz.querySelector(`section[data-p="${p}"] :is(input,button)`);if(b)b.focus()};
 const open=()=>{if(!pz.hidden)return;returnTo=document.activeElement;pz.hidden=false;fsPaint();show('main');window.CAFE_PAUSED=true};
 const close=()=>{pz.hidden=true;window.CAFE_PAUSED=false;if(returnTo&&returnTo.isConnected&&returnTo!==document.body)try{returnTo.focus()}catch(e){}else if(document.activeElement&&pz.contains(document.activeElement))document.activeElement.blur()};
 const back=()=>{const cur=[...pz.querySelectorAll('section')].find(s=>!s.hidden);if(!cur||cur.dataset.p==='main')close();else show('main')};
 pz.addEventListener('click',e=>{const a=e.target.closest('button[data-a]');if(!a){if(e.target===pz)close();return}e.stopPropagation();
  ({resume:close,settings:()=>show('settings'),exit:()=>show('exit'),back,quit:()=>{location.href='menu.html'}})[a.dataset.a]()});
 window.__pause={open,close,back,get on(){return !pz.hidden}};
 // keys: while the menu is open the game underneath hears nothing
 const DIR={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'};
 addEventListener('keydown',e=>{if(pz.hidden)return;e.stopImmediatePropagation();
  if(e.key==='Escape'){e.preventDefault();back();return}
  const d=DIR[e.code];if(!d)return; // Space / Enter still press the selected button
  const a=document.activeElement;if(a&&a.type==='range'&&(d==='left'||d==='right'))return; // the bar moves by itself
  e.preventDefault();if(window.__move)window.__move(d)},true);
 // opening: after the game had its turn (the old bar uses ESC to put a tool back first)
 addEventListener('keydown',e=>{if(pz.hidden&&e.key==='Escape'&&!e.defaultPrevented&&!e.padB){e.preventDefault();open()}});
 // leaving full screen with ESC (the browser takes that key) opens the menu too
 document.addEventListener('fullscreenchange',()=>{fsPaint();if(!document.fullscreenElement&&pz.hidden)open()});
 // a short note at the start
 const h=document.createElement('div');h.className='padhint';h.innerHTML='<b>ESC</b> للقائمة والإعدادات';document.body.appendChild(h);setTimeout(()=>{h.style.opacity=0;setTimeout(()=>h.remove(),500)},6000);
})();
// ---- main menu: the same three volume bars inside its Settings (the café reads the same saved values) ----
(function(){const set=document.getElementById('pSet');if(!set)return;
 const num=['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'],ar=n=>String(n).replace(/\d/g,d=>num[d]);
 const read=k=>{try{const v=localStorage.getItem(k);return v==null?.5:+v}catch(e){return .5}};
 const close=set.querySelector('[data-close]');
 for(const [k,name] of [['cafe.voiceVol','صوت الكلام'],['cafe.musicVol','الموسيقى'],['cafe.fxVol','المؤثرات']]){
  const row=document.createElement('div');row.className='row vrow2';
  row.innerHTML=`<span>${name}</span><span class="vbar"><input type="range" min="0" max="100" aria-label="${name}"><b class="vnum"></b></span>`;
  const r=row.querySelector('input'),b=row.querySelector('b');r.value=Math.round(read(k)*100);b.textContent=ar(r.value);
  r.addEventListener('input',()=>{b.textContent=ar(r.value);try{localStorage.setItem(k,r.value/100)}catch(e){}if(k==='cafe.fxVol'&&window.__menuFx)window.__menuFx(r.value/100)});
  set.querySelector('.card').insertBefore(row,close)}
})();
