/* chapter00.js — الفصل ٠٠: تجربة متكاملة (تجريبي، مو من القصة الرسمية، وما ينزل في النسخة العامة)
   --------------------------------------------------------------------------
   One café shift that runs the real systems together: Abdullah's original night (same lines, same choices),
   his memory played instead of read, The Girl arriving while he's still there, the card staying on the counter
   or leaving with him, her drink, her (experimental) story and memory, the end of the shift, and a short
   second night that checks what was remembered.

   How a chapter is built (template for future chapters):
     SEGS = list of {id, t (title), scene(s) (puts the café in place when you load/jump here), run(s)}.
     Each segment start is a checkpoint (saved). `s` is the chapter's own state (decisions, drinks, card...).
     Saves live under their own key (KEY) so nothing touches the real story or the other test stages.
   Dev: the chapter menu has "jump to event" with toggles for the decisions, "reset", and F4 during play
   returns to that menu. F3 shows the chapter state and the memory state. */
(()=>{'use strict';
const KEY='cafe.ch00.save';
const N='الزبونة';
let C,s,girl,gen=0,running=false;
const card=()=>document.getElementById('card');
const store={get(){try{return JSON.parse(localStorage.getItem(KEY))}catch(e){return null}},set(v){try{localStorage.setItem(KEY,JSON.stringify(v))}catch(e){}},clear(){try{localStorage.removeItem(KEY)}catch(e){}}};
const fresh=()=>({day:1,abd:{trust:1,choice:null,badge:null,drink:null,snap:null,memory:null},girl:{greet:null,drink:null,match:null,asked:null,cardTalk:null,choice:null,memory:null,snap:null},card:'none',done:[]});
const snap=d=>{try{return JSON.parse(JSON.stringify(d))}catch(e){return null}};

// every await in this file goes through these: if the chapter was restarted or left, the old run stops here
const ABORT={};
function guard(my){if(my!==gen)throw ABORT}
let MY=0;
const say=async(...a)=>{guard(MY);const r=await C.say(...a);guard(MY);return r};
const choose=async(...a)=>{guard(MY);const r=await C.choose(...a);guard(MY);return r};
const wait=async ms=>{guard(MY);await C.wait(ms);guard(MY)};
const call=async p=>{guard(MY);const r=await p;guard(MY);return r};
const cue=(n,o)=>{if(window.Music)Music.cue(n,o)};

// ── café set-up when loading or jumping straight to a segment ──
function seatAbd(face='neutral',cup=true){C.custSeat(C.cust,face);if(cup){C.props.cup=true;C.props.cupX=C.SEATX+18;C.props.drink=s.abd.snap}}
function seatGirl(face='neutral',cup=false){C.custSeat(girl,face);C.setFocus(girl);if(cup){C.props.cup=true;C.props.cupX=C.SEAT2+18;C.props.drink=s.girl.snap}}
function setup(){C.resetCafe();C.cust.name=C.A;C.setWho(C.PEOPLE.abd);girl=C.addActor({who:C.PEOPLE.g2,name:N,seat:C.SEAT2})}

// ── the illustrated opening (illustrated.js plays it). عبدالرحمن talking to himself while closing up. ──
// Frames: opening00/. Frame 1 is the original and the lighting master; frames 2 and 3 are "_matched" copies that
// are pixel-identical to frame 1 outside عبدالرحمن (fixed room) and tone-matched to it inside (the originals are kept
// next to them, untouched). Lines are verbatim; sounds are cues, not speakers. The rain keeps the café's level throughout.
const OPENING={id:'ch00_opening',who:'عبدالرحمن',music:'closing',
 frames:{wipe:'opening00/frame1_wipe.png',pause:'opening00/frame2_pause_matched.png',stretch:'opening00/frame3_stretch_matched.png'},
 rain:[[15,110,235,625],[285,110,450,625]],
 beats:[
  {frame:'wipe',sfx:['wipe'],text:'ههههه وين كنت ووين صرت يادحوم ،'},
  {frame:'pause',stop:['wipe'],text:'....'},
  {text:'قبل فترة كنت اوقع عقود مشاريع كبيرة بشركتي والحين امسح طاولات'},
  {text:'كنت أقول: بس أخلّص هالمشروع وأرتاح.'},
  {text:'مدري ليه دايم أقول بس أخلّص هالشي.'},
  {frame:'stretch',onEnter:'sigh',text:'يلا عالاقل باقي شوي واقفل'},
  {text:'اقفل عشان انام واصحى واعيد نفس الموال طبعا'}],
 end:{title:'تشابتر ٠٠',hold:1800,door:true}};

const SEGS=[
 {id:'intro',mus:'closing',t:'الافتتاحية المرسومة (عبدالرحمن يسكّر)',scene(){},
  async run(){await call(Illustrated.play(OPENING))}},
 {id:'open',mus:'cafe',t:'المقهى يفتح (فاضي)',scene(){},
  async run(){cue('cafe',{fade:4});await wait(700);
   await say('','الساعة ١٢ ونص بالليل. المطر ما وقف، والمقهى فاضي.','nar');
   const c=await choose('',[{t:'تشغّل المكينة وتسخّنها.'},{t:'تطالع المطر شوي.'}]);
   if(c===0){C.props.brewing=true;C.tone(220,.4,.02,'triangle');await say('','المكينة تطقطق وهي تسخن. ريحة البن تعبّي المكان.','nar');C.props.brewing=false}
   else{C.rain(.18);await say('','المطر على الزجاج... وسيارة وحدة تعدّي بالشارع.','nar');C.rain(.1)}
   C.hideDialogue();await wait(600)}},
 {id:'abd1',mus:'cafe',t:'عبدالله يدخل ويطلب',scene(){},
  async run(){C.door();await wait(500);await call(C.custEnter());await wait(400);
   const r=await call(C.abdOpening(s.abd));s.abd.drink=r.reaction;s.abd.match=r.orderMatch;s.abd.snap=snap(r.drink)}},
 {id:'abdMem',mus:'abd_heavy',t:'ذكرى عبدالله (تنلعب)',scene(){seatAbd('sad')},
  async run(){const res=await call(Memory.run(MEMORIES.abd));if(res)s.abd.memory={seen:Object.keys(res.seen||{}),rewinds:res.rewinds}}},
 {id:'abd2',mus:'abd_after',t:'بعد الذكرى: المواساة',scene(){seatAbd('sad')},
  async run(){await call(C.abdConfession(s.abd))}},
 {id:'girlIn',mus:'abd_after',t:'الزبونة تدخل وعبدالله موجود + البطاقة',scene(){seatAbd(['crying','sad','bittersweet'][s.abd.choice??0]);C.props.badge=true},
  async run(){C.props.badge=true;
   C.door();await wait(400);await call(C.custEnter(girl));await wait(300);
   await say('','الباب ينفتح. بنت تدخل من المطر وتنفض شعرها، وتجلس على طرف البار.','nar');
   await say(N,'مساء الخير... للحين فاتحين؟','','neutral');
   const g=await choose('',[{t:'فاتحين. حياك الله.'},{t:'إي، تفضلي.'}]);s.girl.greet=g;
   await say(C.ME,['فاتحين. حياك الله.','إي، تفضلي.'][g],'me');
   await say(N,'(تطالع عبدالله، وتوطّي صوتها) ...جيت في وقت غلط؟','','embarrassed','soft');
   await say(C.A,'لا، تفضلي... أنا أصلاً ماشي.','','neutral');
   cue('cafe_soft',{fade:7});
   await say(N,'لا تقوم عشاني. المطر برا ما يرحم أحد.','','happy');
   await say(C.A,'(يبتسم نص ابتسامة) ...صادقة.','','bittersweet');
   cue('abd_heavy',{fade:5});
   await say('','يسكت شوي، ويطالع البطاقة اللي قدامه.','nar','sad');
   girl.face='neutral';
   const b=await call(C.abdLeave(s.abd,{keepLine:'تخليها مكانها على الكاونتر.'}));
   s.card=b===0?'counter':'taken';C.props.badge=b===0;
   if(b===1)await say('','ياخذها منك بيد ثقيلة... ويحطها في جيبه بدون ما يطالعها.','nar');
   C.hideDialogue();await call(C.custExit(C.cust));C.door();C.props.cup=false;C.props.drink=null;C.setFocus(girl);cue('g2_intimate',{fade:7});await wait(1000)}},
 {id:'girlReact',mus:'g2_intimate',t:'ردة فعل الزبونة على البطاقة + طلبها',scene(){seatGirl();C.props.badge=s.card==='counter'},
  async run(){
   if(s.card==='counter'){
    await say('','الباب يتسكّر وراه. هي تطالع الكاونتر.','nar');
    await say(N,'هذي بطاقته؟','','neutral');
    await say(C.ME,'إي.','me');
    await say(N,'نساها؟','','neutral');
    const c=await choose('',[{t:'ما أدري.'},{t:'(تسكت)'}]);s.girl.cardTalk=c;
    if(c===0)await say(C.ME,'ما أدري.','me');
    await say(N,'(تطالع الباب شوي) ...مو كل شي الواحد يخليه وراه، يكون ناسيه.','','vulnerable')}
   else{
    await say('','الباب يتسكّر وراه. هي للحين تطالع الباب.','nar');
    await say(N,'لما رجّعت له الشي اللي نساه... شفت وجهه؟','','sad');
    const c=await choose('',[{t:'شفته.'},{t:'(تسكت)'}]);s.girl.cardTalk=c;
    if(c===0)await say(C.ME,'شفته.','me');
    await say(N,'كأنه كان يبي ينساه.','','vulnerable');
    await say(N,'(تنتبه لنفسها وتضحك) آسفة... ما لي دخل.','','embarrassed')}
   cue('g2_warm',{fade:6});
   await say(C.ME,'وش أسوي لك؟','me');
   await say(N,'شي حار... ومو حلو. وبدون حليب.','','neutral');
   const r=await call(C.brew({customer:N,label:'شي حار، مو حلو، بدون حليب',accept:['americano','v60','espresso','tea'],suggest:'americano',sugar:'none',note:'«شي حار... ومو حلو. وبدون حليب.»',tolerance:1}));
   s.girl.drink=r.reaction;s.girl.match=r.orderMatch;s.girl.snap=snap(r.drink);
   if(!r.orderMatch||(r.mismatches&&r.mismatches.length&&r.reaction!=='satisfied'&&r.reaction!=='delighted'))await say(N,'(تشرب رشفة وتبتسم غصب) ...مو اللي قلته، بس مشكور.','','sarcastic');
   else if(r.reaction==='delighted'||r.reaction==='satisfied')await say(N,'(تشرب وتغمّض عيونها شوي) ...هذا اللي كنت محتاجته.','','happy');
   else await say(N,'(تشرب رشفة) ...حلو، مشكور.','',C.REACT_FACE[r.reaction])}},
 {id:'girlStory',mus:'g2_warm',t:'الزبونة تبدأ قصتها',scene(){seatGirl('neutral',true);C.props.badge=s.card==='counter'},
  async run(){
   cue('g2_flirt',{fade:4});
   await say(N,'تدري؟ أمر من قدام المقهى ذا كل يوم، أول مرة أدخله.','','flirty');
   await say('','تطالع جوالها شوي... وتقلبه على وجهه.','nar','neutral');
   cue('g2_intimate',{fade:5});
   await say(N,'فيه محادثة في جوالي... صار لي سنة أقول بمسحها.','','sad');
   const c=await choose('',[{t:'محادثة مع مين؟'},{t:'(تسكت وتخليها تكمل)'}]);s.girl.asked=c;
   if(c===0)await say(C.ME,'محادثة مع مين؟','me');
   await say(N,'مع واحد كان... كل شي تقريباً.','','vulnerable');
   await say(N,'خلصنا من زمان. والله خلصنا. بس كل ليلة أفتحها وأقرا نفس الرسايل.','','sad');
   await say(N,'(تضحك ضحكة صغيرة) كأني أبي أتأكد إنها صارت.','','sarcastic','soft');
   await say('','تمسك الجوال بيدينها... وتسرح.','nar','vulnerable')}},
 {id:'girlMem',mus:'g2_intimate',t:'ذكرى الزبونة (تنلعب)',scene(){seatGirl('sad',true);C.props.badge=s.card==='counter'},
  async run(){const res=await call(Memory.run(MEMORIES.girl));if(res)s.girl.memory={seen:Object.keys(res.seen||{}),triedDelete:!!res.triedDelete,chat:res.chat||null}}},
 {id:'girlChoice',mus:'g2_after',t:'مواساة الزبونة وطلعتها',scene(){seatGirl('sad',true);C.props.badge=s.card==='counter'},
  async run(){
   await say(N,'أمس كنت بمسحها. وصل إصبعي على الزر... وقفلت الجوال.','','sad');
   if(s.card==='counter')await say(N,'(تطالع البطاقة) هو خلّى بطاقته ومشى... وأنا ما قدرت أخلّي محادثة.','','vulnerable');
   else await say(N,'الرجال اللي كان هنا... أخذ شيه وكأنه شايل جبل. يمكن فيه أشياء نشيلها غصب عنا.','','vulnerable');
   const opts=['امسحيها. تستاهلين تبدين من جديد.','خليها. اللي صار صار، وما يمنعك تكملين.','القرار قرارك. أنتِ أدرى وش يريحك.'];
   const c=await choose('',opts.map(t=>({t})));s.girl.choice=c;
   await say(C.ME,opts[c],'me');
   if(c===0){await say(N,'(تطالع الجوال طويل) ...يمكن.','','vulnerable');await say(N,'يمكن أكون جاهزة. بس مو الليلة.','','neutral');await say(N,'(تبتسم) بس شكراً إنك قلتها بصوت عالي.','','happy')}
   else if(c===1){cue('g2_warm',{fade:6});await say(N,'(ترفع عيونها) ...أول مرة أحد يقول لي مو لازم أمسح شي عشان أكمل.','','vulnerable');await say(N,'(تسند خدها على يدها وتبتسم) يمكن كنت أحتاج أسمعها.','','flirty')}
   else{await say(N,'(تهز راسها) ...إي.','','neutral');await say(N,'بس تدري؟ كنت أبي أحد يقرر عني.','','sad');await say(N,'(تبتسم نص ابتسامة) وحلو إنك ما سويتها.','','happy')}
   await say(N,'تصبح على خير.','',c===1?'flirty':'neutral');
   C.hideDialogue();cue('night_end',{fade:8});await call(C.custExit(girl));C.door();C.props.cup=false;C.props.drink=null;
   await say('','تطلع للمطر، وتمشي بدون ما تفتح مظلتها.','nar')}},
 {id:'close',mus:'night_end',t:'آخر الليلة: المقهى يسكّر',scene(){C.props.badge=s.card==='counter'},
  async run(){
   await say('','المقهى فاضي. تطفي المكينة، وتمسح الكاونتر.','nar');
   await say('',s.card==='counter'?'البطاقة تبقى مكانها. ما تحركها.':'مكان البطاقة على الكاونتر فاضي.','nar');
   C.hideDialogue();
   await call(new Promise(res=>{const el=card();el.innerHTML='<div><h2>انتهت الليلة</h2><p>انحفظ كل شي. الليلة الجاية تشوف وش بقى في البال.</p><button class="go" id="c0next">الليلة اللي بعدها</button></div>';el.hidden=false;document.getElementById('c0next').addEventListener('click',()=>{el.hidden=true;res()});document.getElementById('c0next').focus()}))}},
 {id:'day2',mus:'cafe_soft',t:'الليلة الثانية (اختبار الذاكرة)',scene(){},
  async run(){s.day=2;C.resetCafe();C.cust.name=C.A;girl=C.addActor({who:C.PEOPLE.g2,name:N,seat:C.SEAT2});C.props.badge=s.card==='counter';
   cue(null,{fade:2});
   await call(new Promise(res=>{const el=card();el.innerHTML='<div><h2>بعد ٤ ليالي...</h2></div>';el.hidden=false;setTimeout(()=>{el.hidden=true;res()},2200)}));
   cue('cafe_soft',{fade:5});
   await say('','نفس الساعة. نفس المطر.','nar');
   if(s.card==='counter')await say('','والبطاقة للحين على الكاونتر.','nar');
   C.hideDialogue();await wait(500);C.door();await wait(400);cue('abd_story',{fade:8});await call(C.custEnter());await wait(300);
   await say('',C.ABD_ENDS[s.abd.choice??0],'nar');
   if(s.card==='counter'){
    await say('','يطالع البطاقة... وتطالعه.','nar','thinking');
    const c=await choose('',[{t:'تبيها؟'},{t:'(تخليها مكانها وتسكت)'}]);
    if(c===0){await say(C.ME,'تبيها؟','me');await say(C.A,'...خلها. مكانها هنا أحسن.','','bittersweet')}
    else await say(C.A,'(يمد يده لها... ويرجّعها) ...للحين هنا.','','regretful')}
   else{await say('','يحط يده على جيبه، كأنه يتأكد إنها للحين معه.','nar','neutral');await say(C.A,'ما طلّعتها من جيبي من ذيك الليلة.','','sad')}
   await say(C.A,'البنت اللي كانت هنا ذيك الليلة... رجعت؟','','thinking');
   const gc=s.girl.choice??2;
   await say(C.ME,['مرت أمس. قالت إنها للحين ما مسحت شي... بس قربت.','مرت. ما مسحت شي، بس شكلها أخف.','لا، ما رجعت للحين.'][gc],'me');
   await say(C.A,gc<2?'(يبتسم) زين.':'...يمكن ترجع.','',gc<2?'happy':'bittersweet');
   await say(C.A,'تصبح على خير.','','neutral');
   C.hideDialogue();cue('night_end',{fade:8});await call(C.custExit());C.door();await wait(900)}},
 {id:'end',mus:'night_end',t:'نهاية الفصل (ملخص)',scene(){},
  async run(){store.set({seg:'end',s});summary()}}];

const segIndex=id=>Math.max(0,SEGS.findIndex(g=>g.id===id));
function save(i){s.seg=SEGS[i].id;store.set({seg:SEGS[i].id,s})}

async function runFrom(i,jump){const my=++gen;MY=my;running=true;C.frame.scrollTop=0;C.frame.scrollLeft=0;
 if(jump){setup();SEGS[i].scene(s);cue(SEGS[i].mus,{fade:3})}
 try{for(;i<SEGS.length;i++){if(SEGS[i].id!=='end')save(i);await SEGS[i].run(s);guard(my);if(!s.done.includes(SEGS[i].id))s.done.push(SEGS[i].id)}}
 catch(e){if(e!==ABORT)throw e}
 finally{if(my===gen)running=false}}

function stop(){gen++;MY=gen;running=false;if(window.Illustrated)Illustrated.abort();if(window.Memory&&Memory.running)Memory.abort();C.hideDialogue();document.querySelectorAll('.mchat').forEach(e=>e.remove())}

// ── menus ──
function btn(id,t,small){return`<button class="go" id="${id}"${small?' style="font-size:14px;min-height:38px;padding:0 14px;background:#2c1b10;color:#f6ecdf;border:1px solid #6b4426"':''}>${t}</button>`}
function menu(){C=window.CAFE;if(window.Barista&&Barista.active()||window.Bar2&&Bar2.active())return;stop();C.resetCafe();
 const sv=store.get(),el=card(),row='display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:10px';
 const at=sv&&SEGS.find(g=>g.id===sv.seg);
 el.innerHTML=`<div><h2>الفصل ٠٠: تجربة متكاملة</h2><p>ليلة كاملة فيها كل شي مع بعض: عبدالله والزبونة، المشروبات، والذكريات اللي تنلعب. تجريبي، مو من القصة الرسمية.</p>
 <div style="${row}">${btn('c0new','ابدأ من جديد')}${at?btn('c0load','كمّل من: '+at.t):''}</div>
 <div style="${row}">${btn('c0jump','انتقل لحدث (للمطوّر)',1)}${btn('c0gal','معرض التعابير',1)}${btn('c0reset','امسح تقدّم الفصل',1)}${btn('c0back','رجوع للقائمة',1)}</div></div>`;el.hidden=false;
 const on=(id,f)=>{const b=document.getElementById(id);if(b)b.addEventListener('click',f)};
 on('c0new',()=>{el.hidden=true;s=fresh();setup();runFrom(0,false)});
 on('c0load',()=>{el.hidden=true;s=Object.assign(fresh(),sv.s);runFrom(segIndex(sv.seg),true)});
 on('c0jump',jumpMenu);on('c0gal',gallery);
 on('c0reset',()=>{store.clear();menu()});
 on('c0back',()=>{C.resetCafe();C.menuCard()});
 document.getElementById('c0new').focus()}
// entering Chapter 00 from the main menu: straight into the opening (no extra start screen).
// Only when there is unfinished progress further in does the chapter menu come first, so "continue" isn't lost.
function enter(){C=window.CAFE;const sv=store.get();
 if(sv&&sv.seg&&!['intro','open','end'].includes(sv.seg)){menu();return}
 stop();C.resetCafe();card().hidden=true;s=fresh();setup();runFrom(0,false)}
// expression gallery (dev): both at the bar, pick any expression; also walk her out and back in
const AR_FACE={neutral:'عادي',sad:'حزين',bittersweet:'ابتسامة حزينة',happy:'مبسوط',angry:'معصّب',shocked:'مصدوم',regretful:'نادم',thinking:'يفكر',crying:'يبكي',
 flirty:'تتغزّل (يدها على خدها)',laughing:'تضحك',annoyed:'متضايقة',embarrassed:'مستحية',sarcastic:'تتمسخر',vulnerable:'منكسرة'};
async function gallery(){cue('cafe',{fade:4});const my=++gen;MY=my;running=true;C.frame.scrollTop=0;card().hidden=true;setup();s=fresh();C.custSeat(C.cust);C.custSeat(girl);
 const A=['neutral','sad','bittersweet','happy','angry','shocked','regretful','thinking','crying'],G=['neutral','sad','flirty','happy','laughing','angry','annoyed','embarrassed','sarcastic','shocked','crying','vulnerable'];
 const ar=(f,fem)=>fem&&{sad:'حزينة',happy:'مبسوطة',angry:'معصّبة',shocked:'مصدومة',crying:'تبكي'}[f]||AR_FACE[f];
 try{for(;;){const opts=[...A.map(f=>({t:'عبدالله: '+ar(f)})),...G.map(f=>({t:'الزبونة: '+ar(f,1)})),{t:'الزبونة تطلع وترجع'},{t:'رجوع'}];
  const i=await choose('معرض التعابير',opts,true);
  if(i<A.length)C.cust.face=A[i];else if(i<A.length+G.length)girl.face=G[i-A.length];
  else if(i===A.length+G.length){C.hideDialogue();await call(C.custExit(girl));await wait(500);await call(C.custEnter(girl));girl.face='flirty'}
  else break}}catch(e){if(e!==ABORT)throw e}
 if(my===gen){running=false;menu()}}
// jump straight to any event, with the earlier decisions set by hand
function jumpMenu(){const el=card();const d=fresh();d.abd.choice=0;d.card='counter';d.girl.choice=0;
 const tg=(k,label,opts)=>`<label style="display:grid;gap:2px;font-size:14px;color:#b9a48d">${label}<select data-k="${k}" style="font:600 14px Tajawal,sans-serif;background:#2c1b10;color:#f6ecdf;border:1px solid #6b4426;border-radius:8px;min-height:36px">${opts.map((o,i)=>`<option value="${o[0]}">${o[1]}</option>`).join('')}</select></label>`;
 el.innerHTML=`<div style="max-width:760px;max-height:92%;overflow-y:auto;padding:4px"><h2>انتقل لحدث</h2>
 <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-bottom:10px">
 ${tg('abd','مواساة عبدالله',[[0,'ما عليك ذنب'],[1,'أهله يستاهلون يعرفون'],[2,'وش تبي تسوي الحين؟']])}
 ${tg('card','البطاقة',[['counter','تبقى على الكاونتر'],['taken','عبدالله أخذها']])}
 ${tg('girl','مواساة الزبونة',[[0,'امسحيها'],[1,'خليها'],[2,'القرار قرارك']])}</div>
 <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:6px">${SEGS.map((g,i)=>btn('j'+i,(i+1)+'. '+g.t,1)).join('')}</div>
 <div style="margin-top:10px">${btn('jback','رجوع',1)}</div></div>`;el.hidden=false;
 SEGS.forEach((g,i)=>document.getElementById('j'+i).addEventListener('click',()=>{
  const v=k=>el.querySelector(`[data-k="${k}"]`).value;
  s=fresh();s.abd.choice=+v('abd');s.abd.badge=v('card')==='counter'?0:1;s.card=i>=segIndex('girlReact')?v('card'):'none';s.girl.choice=+v('girl');
  el.hidden=true;runFrom(i,true)}));
 document.getElementById('jback').addEventListener('click',menu)}

function summary(){const el=card(),abdC=['ما عليك ذنب','أهله يستاهلون يعرفون','وش تبي تسوي الحين؟'],gC=['امسحيها','خليها','القرار قرارك'];
 const R={delighted:'ممتاز',satisfied:'زين',neutral:'عادي',disappointed:'مو زين',wrong:'غلط',unacceptable:'ما ينشرب'};
 const li=(k,v)=>`<li><b>${k}:</b> ${v??'—'}</li>`;
 el.innerHTML=`<div style="max-width:640px;text-align:start"><h2>انتهى الفصل ٠٠</h2><p>هذا اللي انحفظ من الليلة (للمطوّر بس):</p>
 <ul style="color:#e2d2bd;font-size:clamp(14px,1.9cqi,18px);line-height:1.8">
 ${li('مواساة عبدالله',abdC[s.abd.choice])}${li('البطاقة',s.card==='counter'?'بقت على الكاونتر':s.card==='taken'?'أخذها عبدالله':'—')}
 ${li('مشروب عبدالله',s.abd.drink?R[s.abd.drink]+(s.abd.match===false?' (مو اللي طلبه)':''):null)}${li('ذكرى عبدالله',s.abd.memory?`شاف ${s.abd.memory.seen.length} أشياء إضافية، ورجعته الذكرى ${s.abd.memory.rewinds} مرة`:null)}
 ${li('مشروب الزبونة',s.girl.drink?R[s.girl.drink]+(s.girl.match===false?' (مو اللي طلبته)':''):null)}${li('ذكرى الزبونة',s.girl.memory?`شافت ${s.girl.memory.seen.length} أشياء${s.girl.memory.triedDelete?'، وحاولت تمسح':''}`:null)}
 ${li('مواساة الزبونة',gC[s.girl.choice])}</ul>
 <div style="display:flex;gap:10px;flex-wrap:wrap">${btn('sAgain','قائمة الفصل')}${btn('sMenu','القائمة الرئيسية',1)}</div></div>`;el.hidden=false;
 document.getElementById('sAgain').addEventListener('click',menu);document.getElementById('sMenu').addEventListener('click',()=>{C.resetCafe();C.menuCard()})}

addEventListener('keydown',e=>{if(e.code==='F4'&&running){e.preventDefault();menu()}});
window.CAFE_EXTRA_DEBUG=()=>{const L=[];if(running&&s)L.push(`chapter00: segment=${s.seg} day=${s.day}  card=${s.card}  abd.choice=${s.abd.choice} girl.choice=${s.girl.choice}  (F4 = chapter menu)`);if(window.Memory)L.push(...Memory.debug());return L};
window.Chapter00={menu,enter,OPENING,get state(){return s},get running(){return running},SEGS,_run:runFrom,_fresh:fresh,KEY};
})();
