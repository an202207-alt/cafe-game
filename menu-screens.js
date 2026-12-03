// menu-screens.js — main menu (menu.html): arrows and a game controller move between buttons with a clear
// selection ring (A picks, B goes back), closing a panel gives the selection back to the button that opened it,
// and Settings holds the three volume bars (voice, music, effects incl. rain), right = louder, starting at 50.
// They save under the same names the café reads (cafe.voiceVol, cafe.musicVol, cafe.fxVol).
(function(){
let via='mouse',back=null;
const shown=el=>{if(!el||el.disabled||el.closest('[hidden]'))return false;const r=el.getBoundingClientRect();return r.width>1&&r.height>1&&getComputedStyle(el).visibility!=='hidden'};
const layer=()=>[...document.querySelectorAll('.panel')].find(p=>!p.hidden)||document;
const items=sc=>[...sc.querySelectorAll('button,input[type=range]')].filter(shown);
function mark(){document.querySelectorAll('.padsel').forEach(e=>e.classList.remove('padsel'));const a=document.activeElement;if(via!=='mouse'&&a&&a!==document.body)a.classList.add('padsel')}
function put(el){if(!el)return;if(el.closest('nav.menu'))back=el;el.focus();mark()}
function move(dir){const sc=layer(),list=items(sc);if(!list.length)return false;const a=document.activeElement;
 if(!list.includes(a)){put(list[0]);return true}
 const r=a.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let pick=null,score=1e9;
 for(const b of list){if(b===a)continue;const q=b.getBoundingClientRect(),dx=q.left+q.width/2-cx,dy=q.top+q.height/2-cy;
  const main=dir==='up'?-dy:dir==='down'?dy:dir==='left'?-dx:dx,side=dir==='up'||dir==='down'?Math.abs(dx):Math.abs(dy);
  if(main<4)continue;const s=main+side*2;if(s<score){score=s;pick=b}}
 if(pick)put(pick);return true}
const KDIR={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'};
addEventListener('keydown',e=>{via='key';const d=KDIR[e.code];if(!d||e.defaultPrevented)return;
 const a=document.activeElement;if(a&&a.type==='range'&&(d==='left'||d==='right'))return;if(move(d))e.preventDefault()});
addEventListener('pointerdown',()=>{via='mouse';mark()},true);
addEventListener('focusin',mark);
for(const t of['focusin','click'])addEventListener(t,ev=>{if(ev.target.closest&&ev.target.closest('nav.menu'))back=ev.target.closest('button')||back},true);
// closing a panel: the selection goes back to the menu button that opened it
let tm=0;new MutationObserver(()=>{clearTimeout(tm);tm=setTimeout(()=>{if(layer()!==document)return;const a=document.activeElement;if(back&&(!a||a===document.body||!shown(a)))put(back)},60)}).observe(document.body,{subtree:true,attributes:true,attributeFilter:['hidden']});
addEventListener('load',()=>put(document.getElementById('open')));

// ---- volume bars in Settings ----
const set=document.getElementById('pSet');
if(set){const num=['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'],ar=n=>String(n).replace(/\d/g,d=>num[d]);
 try{if(!localStorage.getItem('cafe.vol50')){localStorage.setItem('cafe.vol50','1');['cafe.voiceVol','cafe.musicVol','cafe.fxVol'].forEach(k=>localStorage.setItem(k,'0.5'))}}catch(e){}
 const read=k=>{try{const v=localStorage.getItem(k);return v==null?.5:+v}catch(e){return .5}};
 const close=set.querySelector('[data-close]');
 for(const [k,name] of [['cafe.voiceVol','صوت الكلام'],['cafe.musicVol','الموسيقى'],['cafe.fxVol','المؤثرات']]){
  const row=document.createElement('div');row.className='row vrow2';
  row.innerHTML=`<span>${name}</span><span class="vbar"><input type="range" min="0" max="100" aria-label="${name}"><b class="vnum"></b></span>`;
  const r=row.querySelector('input'),b=row.querySelector('b');r.value=Math.round(read(k)*100);b.textContent=ar(r.value);
  r.addEventListener('input',()=>{b.textContent=ar(r.value);try{localStorage.setItem(k,r.value/100)}catch(e){}if(k==='cafe.fxVol'&&window.__menuFx)window.__menuFx(r.value/100)});
  set.querySelector('.card').insertBefore(row,close)}
 if(window.__menuFx)window.__menuFx(read('cafe.fxVol'))}

// ---- game controller ----
const key=(type,code)=>(document.activeElement||document.body).dispatchEvent(new KeyboardEvent(type,{code,key:code,bubbles:true,cancelable:true}));
let was={},rep={},hinted=false;
function hint(){if(hinted)return;hinted=true;const h=document.createElement('div');h.className='padhint';
 h.innerHTML='يد التحكم شغّالة: <b>الأسهم</b> تتنقل · <b>A</b> تختار · <b>B</b> رجوع';
 document.body.appendChild(h);setTimeout(()=>{h.style.opacity=0;setTimeout(()=>h.remove(),500)},7000)}
const stepBar=d=>{const a=document.activeElement;if(!a||a.type!=='range'||(d!=='left'&&d!=='right'))return false;
 a.value=Math.max(0,Math.min(100,+a.value+(d==='right'?5:-5)));a.dispatchEvent(new Event('input',{bubbles:true}));return true};
function poll(t){requestAnimationFrame(poll);const p=navigator.getGamepads?[...navigator.getGamepads()].find(Boolean):null;if(!p)return;
 const B=i=>!!(p.buttons[i]&&p.buttons[i].pressed),ax=i=>p.axes[i]||0;
 const now={up:B(12)||ax(1)<-.55,down:B(13)||ax(1)>.55,left:B(14)||ax(0)<-.55,right:B(15)||ax(0)>.55,a:B(0),b:B(1)};
 const press=k=>now[k]&&!was[k];
 if(Object.values(now).some(Boolean)){via='pad';hint()}
 for(const d of['up','down','left','right']){const go=()=>{if(!stepBar(d))move(d)};
  if(press(d)){rep[d]=t+380;go()}else if(now[d]&&t>rep[d]){rep[d]=t+(document.activeElement&&document.activeElement.type==='range'?90:150);go()}}
 if(press('a')){const a=document.activeElement;if(a&&a.tagName==='BUTTON'&&shown(a))a.click()}
 if(press('b'))key('keydown','Escape');
 was=now}
requestAnimationFrame(poll);
})();
