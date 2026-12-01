/* barista.js — نظام تحضير المشروبات التفاعلي (المقهى)
   --------------------------------------------------------------------------
   Barista.init({frame, getAC, sfxOn, say}) once, then:
     const result = await Barista.start(order)
   opens the bar, the player prepares the drink with their own hands, and the promise
   resolves with the evaluated drink when they serve it.
   All art and sound here is drawn / synthesised in code (temporary until final assets).
   Layout: data (ingredients, cups, recipes) → world model → simulation → input → drawing → UI → API. */
(()=>{'use strict';
const GW=344,GH=192,PX=4,TIPY=104;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,rnd=(a,b)=>a+Math.random()*(b-a);
const AR=n=>String(n).replace(/[0-9]/g,d=>'٠١٢٣٤٥٦٧٨٩'[d]).replace(/\./g,'٫');
const fmt=(v,d=0)=>AR((+v).toFixed(d));
const store={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const RM=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
// player settings (saved in this browser)
const cfg=Object.assign({guide:'guided',simple:false,motion:!RM,slow:false,numbers:true,detail:false,sfx:.8},store.get('cafe.prep',{}));
const saveCfg=()=>store.set('cafe.prep',cfg);
const tolK=()=>({guided:1.4,standard:1,advanced:.8})[cfg.guide]||1;
// acceptable-range score: 1 inside [lo,hi], fading to 0 `soft` outside. Guided mode widens the range.
function bell(v,lo,hi,soft){const k=tolK(),sp=(hi-lo)*(k-1)/2;lo-=sp;hi+=sp;soft*=k;if(v>=lo&&v<=hi)return 1;return Math.max(0,1-(v<lo?lo-v:v-hi)/soft)}
const simK=()=>cfg.slow?.6:1;
// time compression per process: simulated seconds per real second (displays always show simulated time)
const TF={esp:2.4,steam:2,v60:3.5,stove:4,kettle:6};

// ───────────────────────── data: ingredients, cups, equipment ─────────────────────────
const ING={
 beans_dark:{n:'بن «الليل» (تحميص غامق)',s:'بن غامق',solid:1,col:'#3b2213',ideal:9},
 beans_light:{n:'بن إثيوبي (تحميص فاتح)',s:'بن فاتح',solid:1,col:'#7a4a26',ideal:7},
 grounds:{n:'بن مطحون',s:'بن مطحون',solid:1,col:'#4a2b17'},
 water:{n:'ماء',s:'ماء',col:'#a9cfe0'},
 espresso:{n:'إسبريسو',s:'إسبريسو',col:'#3a1c0b'},
 brew:{n:'قهوة مقطرة',s:'قهوة مقطرة',col:'#4f2a12'},
 milk_whole:{n:'حليب كامل الدسم',s:'حليب كامل',col:'#f6f1e6',milk:1,foam:1,tag:'#3d6fb6'},
 milk_low:{n:'حليب قليل الدسم',s:'حليب قليل الدسم',col:'#f2f2ec',milk:1,foam:1.15,tag:'#3f9a62'},
 milk_oat:{n:'حليب الشوفان',s:'حليب شوفان',col:'#efe2c9',milk:1,foam:.95,tag:'#c99a3e'},
 milk_almond:{n:'حليب اللوز',s:'حليب لوز',col:'#f1e5d2',milk:1,foam:.7,tag:'#a8664a'},
 milk_evap:{n:'حليب مبخّر',s:'حليب مبخّر',col:'#f0dfbd',milk:1,foam:.35,tag:'#c0392b'},
 tea_leaf:{n:'شاي أسود',s:'ورق شاي',solid:1,col:'#2a180c'},
 cardamom:{n:'هيل مطحون',s:'هيل',solid:1,col:'#7d9150'},
 saffron:{n:'زعفران',s:'زعفران',solid:1,col:'#c2381a'},
 sugar:{n:'سكر',s:'سكر',solid:1,dis:1,col:'#f4f0e6'},
 chai:{n:'شاي',s:'شاي',col:'#7a4a22'}};
const isMilk=k=>!!(ING[k]&&ING[k].milk);
const CUPS={
 esp:{n:'فنجان إسبريسو',cap:90,w:9,h:7,tare:150},
 small:{n:'كوب صغير',cap:180,w:12,h:9,tare:230},
 latte:{n:'كوب لاتيه',cap:330,w:16,h:11,tare:300},
 mug:{n:'مج',cap:300,w:12,h:13,tare:320},
 karak:{n:'كوب كرك',cap:200,w:10,h:12,tare:20},
 glass:{n:'كاسة شاي',cap:160,w:8,h:11,tare:90}};
// equipment kinds. pour = grams per second at full tilt. spout/hand = offsets from the base-centre anchor.
const K={
 jar:{n:'علبة بن',w:12,h:20,tare:320,pour:9,cap:500,spout:[-6,-20],hand:[6,-12]},
 doser:{n:'كاسة الوزن',w:8,h:7,tare:48,pour:24,cap:60,recv:1,spout:[-4,-7],hand:[5,-5]},
 pf:{n:'البورتافلتر (يد المكينة)',w:12,h:5,tare:480,cap:22,recv:1,spout:[-6,-4],hand:[13,-2]},
 tamper:{n:'المكبس',w:8,h:10,tool:1,hand:[0,-9]},
 wdt:{n:'أداة توزيع البن',w:4,h:11,tool:1,hand:[0,-9]},
 towel:{n:'فوطة التنظيف',w:12,h:4,tool:1,hand:[0,-3]},
 cup:{n:'كوب',recv:1,pour:30,hand:[0,-4]},
 pitcher:{n:'إبريق الحليب',w:12,h:17,tare:280,pour:18,recv:1,spout:[-8,-17],hand:[8,-10]},
 carton:{n:'كرتون حليب',w:10,h:22,tare:30,pour:30,cap:1000,spout:[-5,-22],hand:[0,-12]},
 kettle:{n:'غلاية التقطير',w:18,h:14,tare:600,pour:15,cap:900,recv:1,spout:[-17,-13],hand:[10,-8]},
 server:{n:'السيرفر (إبريق القهوة)',w:14,h:15,tare:180,pour:30,cap:600,recv:1,spout:[-7,-15],hand:[9,-9]},
 dripper:{n:'قمع V60',w:16,h:10,tare:120,cap:340,recv:1,spout:[-8,-10],hand:[9,-7]},
 jug:{n:'إبريق ماء',w:13,h:20,tare:400,pour:32,cap:1000,spout:[-7,-20],hand:[8,-12]},
 can:{n:'علبة حليب مبخّر',w:9,h:12,tare:60,pour:20,cap:410,spout:[-4,-12],hand:[0,-6]},
 pan:{n:'القدر',w:22,h:11,tare:500,pour:24,cap:600,recv:1,spout:[-12,-10],hand:[19,-7]},
 stir:{n:'ملعقة التحريك',w:4,h:16,tool:1,hand:[0,-14]},
 strainer:{n:'المصفاة',w:12,h:4,tare:40,cap:80,hand:[-10,-2]},
 spoon:{n:'ملعقة',w:8,h:3,tool:1,hand:[3,-1]},
 paper:{n:'ورقة فلتر',w:10,h:8,tool:1,hand:[0,-4]}};
const SPOON={tea_leaf:{g:2,n:'ملعقة شاي'},cardamom:{g:.5,n:'ملعقة هيل صغيرة'},saffron:{g:.05,n:'شعيرات زعفران'},sugar:{g:5,n:'ملعقة سكر'}};
const SUG={none:'بدون سكر',less:'سكر خفيف',regular:'سكر عادي',extra:'سكر زيادة'};
const SUGSP={none:0,less:1,regular:3,extra:5};

// ───────────────────────── recipes (data-driven) ─────────────────────────
// w = evaluation weights, t = targets, book = recipe-notebook page. Steps for guidance are built further down.
const RECIPES={
 espresso:{n:'إسبريسو',en:'Espresso',cups:['esp'],shots:2,w:{esp:.8,temp:.1,pres:.1},
  book:{d:'شوت قهوة مركّز، وهو أساس أغلب مشروبات القهوة. إتقانه أول خطوة.',
   eq:['المطحنة','الميزان وكاسة الوزن','البورتافلتر','أداة التوزيع والمكبس','مكينة الإسبريسو','فنجان إسبريسو'],
   ing:['بن: «الليل» الغامق أو الإثيوبي الفاتح'],
   qty:['دبل: ١٨ غ بن ← حوالي ٣٦ غ إسبريسو','سنقل: ١٠ غ بن ← حوالي ٢٠ غ إسبريسو'],
   seq:['حط كاسة الوزن على الميزان واضغط «صفر».','صب البن في الكاسة لين يقرأ الميزان ١٨ غ.','اضبط المطحنة على ناعم: ٨–١٠ للغامق، ٦–٨ للفاتح.','صب البن في قمع المطحنة، حط البورتافلتر تحت المطحنة، واضغط زر الطحن.','حط البورتافلتر على قاعدة الكبس، وزّع البن، واكبسه وهو مستوي.','ركّبه تحت رأس المكينة واضغط عليه عشان يلف ويقفل.','حط الفنجان على الصينية اللي تحت، وشغّل الاستخلاص.','وقّف لما يوصل الميزان ٣٦ غ تقريباً.'],
   temp:'المكينة تضبط حرارة الماء لحالها (٩٢–٩٤°).',
   tgt:'الاستخلاص من ٢٥ إلى ٣٥ ثانية، والناتج ضعف وزن البن تقريباً.',
   err:['يخلص قبل ٢٠ ثانية ← حامض وخفيف: نعّم الطحن (رقم أصغر).','ياخذ أكثر من ٣٨ ثانية ← مر: خشّن الطحن (رقم أكبر).','الكبس المايل أو البن غير الموزّع يخلي الماي يشق طريق، والطعم يصير غير متوازن.','البورتافلتر لازم ينظّف من القرص القديم قبل الشوت الجاي (في صندوق الطرق).'],
   cus:['سنقل أو دبل','نوع البن']}},
 latte:{n:'لاتيه',en:'Latte',cups:['latte','mug'],shots:2,milk:1,t:{milk:[170,240],foam:[.1,.3]},w:{esp:.35,milk:.35,ratio:.15,temp:.05,pres:.1},
  book:{d:'إسبريسو مع حليب مبخّر كثير ورغوة خفيفة (حوالي سانتي).',
   eq:['كل أدوات الإسبريسو','إبريق الحليب','ذراع البخار','كوب لاتيه'],
   ing:['إسبريسو دبل','حليب (حسب طلب الزبون)'],
   qty:['إسبريسو: ٣٦ غ','حليب: ١٨٠–٢٢٠ مل في الإبريق'],
   seq:['سوّ شوت إسبريسو في كوب اللاتيه.','صب الحليب في الإبريق (لين تحت بداية الفم).','علّق الإبريق تحت ذراع البخار وافتح البخار.','أول ثلاث ثواني تقريباً: خلّ رأس البخار عند السطح (صوت «تسس») عشان تدخل هوا.','بعدها ارفع الإبريق شوي، وخلّ الذراع على جنب عشان الحليب يلف.','سكّر البخار لما توصل ٥٥–٦٥°.','لف الإبريق شوي بالهوا، وبعدين صب على الإسبريسو.','آخر الصب نزّل الإبريق قريب من الكوب لو تبي رسمة.'],
   temp:'الحليب ٥٥–٦٥°. فوق ٧٠° يحترق ويروح حلاه.',
   tgt:'رغوة رقيقة ولامعة، مو فقاعات كبيرة.',
   err:['رأس البخار فوق السطح ← صوت صفير ورغوة خشنة.','تدخيل هوا كثير ← يصير كابتشينو.','نسيان الرغوة ← حليب مسطّح.'],
   cus:['نوع الحليب','سنقل أو دبل','سكر']}},
 flatwhite:{n:'فلات وايت',en:'Flat White',cups:['small'],shots:2,milk:1,t:{milk:[90,145],foam:[.03,.16]},w:{esp:.35,milk:.35,ratio:.15,temp:.05,pres:.1},
  book:{d:'إسبريسو دبل مع حليب قليل ورغوة رقيقة جداً. طعم القهوة فيه واضح.',
   eq:['كل أدوات الإسبريسو','إبريق الحليب الصغير','ذراع البخار','كوب صغير'],
   ing:['إسبريسو دبل','حليب'],
   qty:['إسبريسو: ٣٦ غ','حليب: ١٢٠–١٥٠ مل في الإبريق، ويدخل الكوب حوالي ١١٠–١٣٠'],
   seq:['سوّ شوت دبل في الكوب الصغير.','صب حليب قليل في الإبريق الصغير.','دخّل هوا ثانية أو ثانيتين بس.','خلّ الحليب يلف لين ٥٥–٦٥°.','صب قريب من الكوب عشان تبقى الرغوة رقيقة.'],
   temp:'٥٥–٦٥°.',tgt:'رغوة رقيقة جداً، وطبقة القهوة واضحة.',
   err:['رغوة كثيرة ← يصير كابتشينو صغير.','حليب كثير ← يصير لاتيه.'],
   cus:['نوع الحليب']}},
 cappuccino:{n:'كابتشينو',en:'Cappuccino',cups:['small','latte'],shots:2,milk:1,t:{milk:[100,165],foam:[.3,.6]},w:{esp:.35,milk:.35,ratio:.15,temp:.05,pres:.1},
  book:{d:'إسبريسو مع حليب ورغوة كثيفة.',eq:['أدوات الإسبريسو','إبريق الحليب','كوب صغير'],ing:['إسبريسو دبل','حليب'],
   qty:['إسبريسو: ٣٦ غ','حليب: ١٣٠–١٦٠ مل'],seq:['سوّ شوت دبل.','دخّل هوا أطول (٥–٦ ثواني) لين يكبر الحليب.','خلّه يلف لين ٦٠°.','صب، والرغوة تطلع فوق.'],
   temp:'٥٥–٦٥°.',tgt:'ثلث الكوب رغوة تقريباً.',err:['هوا قليل ← لاتيه.'],cus:['نوع الحليب']}},
 americano:{n:'أمريكانو',en:'Americano',cups:['mug','latte'],shots:2,t:{water:[110,200]},w:{esp:.6,ratio:.25,temp:.1,pres:.05},
  book:{d:'إسبريسو مع ماي حار. أخف من الإسبريسو، وأقوى من القهوة المقطرة.',eq:['أدوات الإسبريسو','صنبور الماي الحار في المكينة','مج'],
   ing:['إسبريسو دبل','ماء حار'],qty:['ماء: ١٢٠–١٨٠ مل','إسبريسو: ٣٦ غ'],
   seq:['حط المج تحت صنبور الماي الحار واضغط «ماء» (١٢٠–١٨٠ مل).','وبعدين حطه تحت المكينة وسوّ الشوت فوق الماي (عشان تبقى الكريما).'],
   temp:'الماي من المكينة حوالي ٩٠°.',tgt:'لون غامق وفوقه شوية كريما.',err:['ماي كثير ← مويّة.','شوت ضعيف ← أمريكانو بلا طعم.'],cus:['كمية الماء']}},
 karak:{n:'كرك',en:'Karak',cups:['karak','glass','mug'],sugar:'regular',kind:'chai',t:{conc:[2.2,4.3],milkR:[.27,.52],card:[.35,2.3],dev:[12,100]},w:{chai:.8,temp:.1,pres:.1},
  book:{d:'شاي أسود مغلي مع هيل وحليب مبخّر، ويفوّر على نار هادية لين يصير لونه برتقالي غامق.',
   eq:['القدر','الموقد','المصفاة','ملعقة تحريك','كوب كرك'],
   ing:['ماء','شاي أسود','هيل','سكر (حسب الطلب)','حليب مبخّر','زعفران (اختياري)'],
   qty:['ماء: ١٥٠ مل','شاي: ٣ ملاعق (٦ غ)','هيل: ملعقتين صغار (١ غ)','سكر عادي: ٣ ملاعق','حليب مبخّر: ٨٠–١٠٠ مل'],
   seq:['حط القدر على الموقد وصب الماي.','شغّل النار (٦–٨).','حط الشاي والهيل، والسكر حسب الطلب.','خلّه يغلي لين يغمق لونه (حوالي ٣٠ ثانية من الغليان).','صب الحليب المبخّر.','نزّل النار شوي، وخلّه يفوّر وحرّك. لا تخليه يطلع من القدر!','حط المصفاة على الكوب وصب الكرك.'],
   temp:'يغلي، ويتقدم حار (فوق ٦٥°).',tgt:'لون برتقالي غامق، وطعم شاي واضح مو مر.',
   err:['ما يغلي كفاية ← خفيف ولونه فاتح.','نار قوية بعد الحليب ← يفور ويطلع.','نسيان المصفاة ← ورق الشاي في الكوب.','حليب كثير ← باهت.'],
   cus:['السكر: بدون، خفيف، عادي، زيادة','زعفران']}},
 tea:{n:'شاي',en:'Black tea',cups:['glass','mug'],sugar:'regular',kind:'chai',t:{conc:[1.1,2.7],milkR:[0,.06]},w:{chai:.8,temp:.1,pres:.1},
  book:{d:'شاي أسود مغلي ومصفّى، يتقدم في كاسة.',eq:['القدر','الموقد','المصفاة','كاسة شاي'],ing:['ماء','شاي أسود','سكر (حسب الطلب)'],
   qty:['ماء: ١٨٠ مل','شاي: ملعقة ونص (٣ غ)','سكر عادي: ٢–٣ ملاعق'],
   seq:['صب الماي في القدر وشغّل النار.','حط الشاي (والسكر لو مطلوب).','خلّه يغلي شوي لين يصير لونه أحمر غامق.','صفّيه في الكاسة.'],
   temp:'حار، فوق ٦٥°.',tgt:'لون أحمر غامق شفاف.',err:['يغلي وقت طويل ← مر.','بدون مصفاة ← ورق في الكاسة.'],cus:['السكر']}},
 v60:{n:'V60',en:'Pour-over V60',cups:['mug','small','latte'],kind:'v60',t:{ey:[18,22],tds:[1.15,1.45],time:[140,215],temp:[89,97]},w:{v60:.85,temp:.1,pres:.05},
  book:{d:'قهوة مقطرة بالصب اليدوي. هادية ودقيقة، وتطلع نكهة البن بوضوح.',
   eq:['المطحنة','كاسة الوزن','قمع V60 وورق فلتر','السيرفر','الميزان','غلاية التقطير'],
   ing:['بن','ماء حار'],
   qty:['بن: ١٥ غ','ماء: ٢٥٠ غ','النسبة ١:١٦ تقريباً'],
   seq:['زن ١٥ غ بن في كاسة الوزن، واطحنه وسط (١٦–١٩) في الكاسة نفسها.','حط السيرفر على ميزان التقطير، والقمع فوقه، وحط ورقة فلتر.','اغسل الورقة بشوية ماي حار، وكب الماي من السيرفر في المغسلة.','حط البن في الورقة وصفّر الميزان.','التحميص (البلوم): صب ٣٠–٤٠ غ ماي، وانتظر ٣٠ ثانية.','كمّل الصب بهدوء في النص (مو على الورق) لين ٢٥٠ غ.','انتظر لين ينزل الماي كله، وبعدين صب القهوة في الكوب.'],
   temp:'الماي ٩٠–٩٦°.',tgt:'التقطير كله من دقيقتين ونص إلى ثلاث ونص.',
   err:['طحن ناعم ← يطوّل ويصير مر.','طحن خشن ← ينزل بسرعة ويصير خفيف وحامض.','الصب على الورق ← الماي ما يمر بالبن.','نسيان غسل الورقة ← طعم ورق.'],
   cus:['نوع البن']}}};

// ───────────────────────── container contents ─────────────────────────
class Box{
 constructor(cap,T=24){this.m={};this.cap=cap;this.T=T;this.d={};this.foam=0}
 amt(k){return this.m[k]||0}
 get liq(){let s=0;for(const k in this.m)if(!ING[k].solid)s+=this.m[k];return s}
 get sol(){let s=0;for(const k in this.m)if(ING[k].solid&&!ING[k].dis)s+=this.m[k];return s}
 get mass(){let s=0;for(const k in this.m)s+=this.m[k];return s}
 milk(){let s=0;for(const k in this.m)if(ING[k].milk)s+=this.m[k];return s}
 add(k,g,T){if(!(g>0))return;if(!ING[k].solid&&T!=null){const L=this.liq;this.T=L+g>0?(this.T*L+T*g)/(L+g):T}this.m[k]=(this.m[k]||0)+g}
 take(k,g){const v=Math.min(g,this.m[k]||0);if(!v)return 0;this.m[k]-=v;if(this.m[k]<1e-5)delete this.m[k];return v}
 clear(){this.m={};this.d={};this.foam=0}
 get empty(){return this.mass<.05&&this.foam<.5}}
// merge data records weighted by mass (g)
function mergeD(box,key,src,g){if(!src||!(g>0))return;const a=box.d[key];if(!a||!(a.g>0)){box.d[key]=Object.assign({},src,{g});return}
 const tot=a.g+g;for(const f in src){if(f==='g')continue;const v=src[f];if(typeof v==='number'&&typeof a[f]==='number')a[f]=(a[f]*a.g+v*g)/tot;else if(typeof v==='boolean')a[f]=a[f]||v;else if(a[f]==null)a[f]=v}a.g=tot}
// move g grams from one box to another keeping composition. strain: a box that catches solids.
function moveMix(src,dst,g,strain){const tot=src.mass;if(!(tot>0)||!(g>0))return 0;g=Math.min(g,tot);const f=g/tot,T=src.T;let moved=0;
 for(const k of Object.keys(src.m)){const ing=ING[k];const a=src.take(k,src.m[k]*f);if(ing.solid&&!ing.dis&&strain){strain.add(k,a);continue}dst.add(k,a,T);if(!ing.solid)moved+=a}
 for(const key of Object.keys(src.d)){const s=src.d[key];if(!s||!(s.g>0))continue;const share=s.g*f;mergeD(dst,key,s,share);s.g-=share;if(s.g<=1e-6)delete src.d[key]}
 return moved}
const volOf=o=>{const b=o.box;if(!b)return 0;if(o.kind==='pf'||o.kind==='doser'||o.kind==='jar')return b.mass;return b.liq+b.sol*1.3+b.foam};

// ───────────────────────── world ─────────────────────────
let W=null,ORDER=null,cur='esp',OID=0;
const STATIONS=[{id:'esp',n:'الإسبريسو',s:'إسبريسو'},{id:'milk',n:'الحليب',s:'حليب'},{id:'v60',n:'التقطير',s:'تقطير'},{id:'stove',n:'الكرك والشاي',s:'كرك'}];
const ANY=()=>true,NOTOOL=o=>!K[o.kind].tool,KI=(...k)=>o=>k.includes(o.kind);
function mk(kind,id,slot,o={}){const k=K[kind];const ob=Object.assign({id:id||kind+(++OID),kind,n:k.n,w:k.w,h:k.h,tare:k.tare||0,slot:null},o);
 if(k.cap||o.cap)ob.box=new Box(o.cap||k.cap);W.objs.push(ob);if(slot)put(ob,slot);return ob}
function addTop(o,acc){const s={id:o.id+'.top',par:o,dx:0,w:o.w,acc:acc||KI('strainer','dripper'),occ:null};W.slots[s.id]=s;o.top=s.id}
function mkCup(t,slot){const c=CUPS[t];const o=mk('cup','cup'+(++OID),null,{cupT:t,n:c.n,w:c.w,h:c.h,tare:c.tare,cap:c.cap});o.art=[];o.cuts=[];addTop(o);if(slot)put(o,slot);return o}
function put(o,sid){if(o.slot&&W.slots[o.slot]&&W.slots[o.slot].occ===o)W.slots[o.slot].occ=null;o.slot=sid;if(sid)W.slots[sid].occ=o}
function removeObj(o){put(o,null);const i=W.objs.indexOf(o);if(i>=0)W.objs.splice(i,1);if(o.top){const c=W.slots[o.top].occ;if(c){const sp=freeSpot(c,stOf(o));if(sp)put(c,sp);else removeObj(c)}delete W.slots[o.top]}}
function newWorld(){
 W={objs:[],slots:{},fx:{},spills:[],flags:{},parts:[],vt:0,t:0,toasted:{}};OID=0;
 const S=(id,st,x,y,w,acc,o)=>{W.slots[id]=Object.assign({id,st,x,y,w,acc:acc||ANY,occ:null},o||{})};
 const spots=(st,list)=>list.forEach(([x,y],i)=>S(`sp_${st}_${i}`,st,x,y,16,NOTOOL,{spot:1}));
 S('pass','*',28,184,34,KI('cup'),{pass:1});
 // espresso station
 S('jd','esp',18,132,12,KI('jar'));S('jl','esp',35,132,12,KI('jar'));
 S('scale1','esp',70,140,22,NOTOOL,{scale:1});
 S('grindOut','esp',141,130,14,KI('pf','doser','cup'));
 S('mat','esp',182,150,16,KI('pf'));
 S('group','esp',262,74,14,KI('pf'),{group:1});
 S('cupEsp','esp',262,122,18,KI('cup'),{scale:1});
 S('hw','esp',321,122,14,KI('cup','pitcher','pan','server'));
 S('h_tamper','esp',204,150,8,KI('tamper'));S('h_wdt','esp',217,150,6,KI('wdt'));S('h_towel1','esp',326,187,14,KI('towel'));
 spots('esp',[[70,186],[100,186],[130,186],[226,186],[258,186],[292,186],[100,150]]);
 // milk station
 ['milk_whole','milk_low','milk_oat','milk_almond'].forEach((m,i)=>S('cs_'+m,'milk',20+i*16,134,12,KI('carton')));
 S('wand','milk',250,0,14,KI('pitcher'),{wand:1});
 S('h_towel2','milk',326,187,14,KI('towel'));
 spots('milk',[[104,150],[126,150],[188,150],[70,186],[100,186],[134,186],[170,186],[206,186],[242,186],[278,186]]);
 // V60 station
 S('kbase','v60',34,140,18,KI('kettle'));
 S('sink','v60',94,139,22,o=>!!o.box&&!['pf','dripper','doser','jar'].includes(o.kind));
 S('scale3','v60',160,146,22,NOTOOL,{scale:1});
 spots('v60',[[198,150],[234,150],[262,150],[70,186],[100,186],[134,186],[170,186],[206,186],[242,186],[276,186]]);
 // karak / tea station
 S('jugS','stove',22,140,14,KI('jug'));S('canS','stove',42,138,10,KI('can'));S('milkS','stove',60,140,12,KI('carton'));
 S('burner','stove',150,138,24,KI('pan','kettle'));
 S('h_stir','stove',300,150,6,KI('stir'));S('h_strain','stove',318,150,14,KI('strainer'));
 spots('stove',[[96,150],[204,150],[236,150],[70,186],[100,186],[200,186],[236,186],[272,186],[306,186]]);
 W.fx={gr:{set:16,run:false,box:new Box(300),stopT:0},
  m:{on:false,t:0,shot:null,dirty:0,hw:false,last:null,spurt:0},
  st:{on:false,dirty:0,up:6,ox:0},
  sc:{scale1:0,cupEsp:0,scale3:0},tm3:{t:0,run:false},
  k:{power:true,set:93},sink:{on:false},stove:{lvl:0,mess:0}};
 // objects
 mk('jar','jar_dark','jd',{bean:'beans_dark',n:'علبة بن «الليل» (غامق)'}).box.add('beans_dark',380);
 mk('jar','jar_light','jl',{bean:'beans_light',n:'علبة بن إثيوبي (فاتح)'}).box.add('beans_light',380);
 mk('doser','doser','scale1');
 Object.assign(mk('pf','pf','mat'),{tampC:0,level:1,tamped:false,used:false,lock:0,lockDir:0,gd:null});
 mk('tamper','tamper','h_tamper');mk('wdt','wdt','h_wdt');mk('towel','towel1','h_towel1');
 ['milk_whole','milk_low','milk_oat','milk_almond'].forEach(m=>mk('carton','carton_'+m,'cs_'+m,{milk:m,n:'كرتون '+ING[m].n}).box.add(m,950,5));
 const ps=mk('pitcher','pitcherS','sp_milk_0',{cap:350,n:'إبريق حليب صغير',h:15});const pl=mk('pitcher','pitcherL','sp_milk_1',{cap:600,n:'إبريق حليب كبير'});
 [ps,pl].forEach(p=>Object.assign(p,{silk:0,coarse:0,maxT:0,scorch:false}));
 mk('towel','towel2','h_towel2');
 const k=mk('kettle','kettle','kbase');k.box.add('water',700,93);
 const sv=mk('server','server','sp_v60_0');addTop(sv,KI('dripper'));
 Object.assign(mk('dripper','dripper','sp_v60_1'),{paper:false,rinsed:false,br:null,gd:null});
 mk('jug','jug','jugS').box.add('water',900,22);
 mk('can','can','canS').box.add('milk_evap',400,22);
 mk('carton','carton2','milkS',{milk:'milk_whole',n:'كرتون حليب كامل الدسم'}).box.add('milk_whole',950,5);
 Object.assign(mk('pan','pan','sp_stove_1'),{tx:{E:0,dev:0,rise:0,maxT:0}});
 mk('stir','stir','h_stir');mk('strainer','strainer','h_strain');
 W.ctrls=CTRLS;}
// slot / object geometry
function slotPos(s){if(s.par){const p=pos(s.par);return{x:p.x+(s.dx||0),y:p.y-s.par.h}}if(s.wand)return{x:s.x,y:TIPY+(W.slots.wand.occ?W.slots.wand.occ.h:15)-2-W.fx.st.up};return{x:s.x,y:s.y}}
function pos(o){if(o===hand.o)return hand.p;const s=W.slots[o.slot];if(!s)return{x:-99,y:-99};let p=slotPos(s);if(s.wand)p={x:p.x+W.fx.st.ox,y:p.y};
 if(o.tw&&o.tw.t<1){const e=1-Math.pow(1-o.tw.t,3);p={x:lerp(o.tw.x,p.x,e),y:lerp(o.tw.y,p.y,e)}}return p}
function stOf(o){if(o===hand.o)return cur;const s=W.slots[o.slot];if(!s)return null;return s.par?stOf(s.par):s.st}
const visible=o=>{const s=stOf(o);return s===cur||s==='*'};
function kids(o){const out=[];let c=o.top&&W.slots[o.top]&&W.slots[o.top].occ;while(c){out.push(c);c=c.top&&W.slots[c.top]&&W.slots[c.top].occ}return out}
const isDesc=(a,b)=>kids(b).includes(a);
function parentOf(o){const s=W.slots[o.slot];return s&&s.par||null}
function freeSpot(o,st,near){let best=null,bd=1e9;for(const id in W.slots){const s=W.slots[id];if(s.st!==st||s.occ||s.par||!s.acc(o))continue;if(!s.spot&&!(K[o.kind].tool&&id.startsWith('h_')))continue;const d=near?Math.hypot(s.x-near.x,s.y-near.y):0;if(d<bd){bd=d;best=id}}return best}
const objById=id=>W.objs.find(o=>o.id===id);
function massOn(sid){const o=W.slots[sid].occ;if(!o)return 0;let m=o.tare+(o.box?o.box.mass:0);for(const c of kids(o))m+=c.tare+(c.box?c.box.mass:0);return m}
function spill(st,x,y,col,g,kind){if(g<.3)return;const s=W.spills.find(p=>p.st===st&&Math.abs(p.x-x)<6&&Math.abs(p.y-y)<4&&p.col===col);if(s)s.g+=g;else{W.spills.push({st,x,y,col,g,kind});if(W.spills.length>40)W.spills.shift()}}

// ───────────────────────── audio (procedural placeholders) ─────────────────────────
let AC=null,BUS=null,NB=null,host={};const LOOPS={};let shotsN=0;
function au(){if(!AC){AC=host.getAC?host.getAC():null;if(!AC)return null}
 if(!BUS){BUS=AC.createGain();BUS.gain.value=cfg.sfx*.9;const comp=AC.createDynamicsCompressor();comp.threshold.value=-20;comp.ratio.value=4;BUS.connect(comp).connect(AC.destination);
  const len=AC.sampleRate*2;NB=AC.createBuffer(1,len,AC.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<len;i++)d[i]=Math.random()*2-1}return AC}
const sndOK=()=>!!au()&&(!host.sfxOn||host.sfxOn());
const bq=(t,f,q)=>{const b=AC.createBiquadFilter();b.type=t;b.frequency.value=f;b.Q.value=q;return b};
const nsrc=()=>{const s=AC.createBufferSource();s.buffer=NB;s.loop=true;s.start(0,Math.random()*1.5);return s};
const LOOPDEF={
 grind:g=>{const bp=bq('bandpass',2200,.8);nsrc().connect(bp).connect(g);const o=AC.createOscillator();o.type='sawtooth';o.frequency.value=118;const lp=bq('lowpass',500,1),og=AC.createGain();og.gain.value=.3;o.connect(lp).connect(og).connect(g);o.start();
  return{p:v=>{o.frequency.setTargetAtTime(100+v*30,AC.currentTime,.05);bp.frequency.setTargetAtTime(1500+v*1500,AC.currentTime,.05)}}},
 pump:g=>{const o=AC.createOscillator();o.type='sawtooth';o.frequency.value=50;const lp=bq('lowpass',240,2);o.connect(lp).connect(g);o.start();const nl=bq('lowpass',420,1),ng=AC.createGain();ng.gain.value=.5;nsrc().connect(nl).connect(ng).connect(g);return{}},
 flow:g=>{const bp=bq('bandpass',900,1.4),tr=AC.createGain();tr.gain.value=.7;const lfo=AC.createOscillator(),lg=AC.createGain();lfo.frequency.value=6.5;lg.gain.value=.3;lfo.connect(lg).connect(tr.gain);lfo.start();nsrc().connect(bp).connect(tr).connect(g);return{p:v=>bp.frequency.setTargetAtTime(v,AC.currentTime,.05)}},
 steam:g=>{const hp=bq('highpass',2600,.7);nsrc().connect(hp).connect(g);const o=AC.createOscillator();o.frequency.value=1900;const og=AC.createGain();og.gain.value=0;o.connect(og).connect(g);o.start();
  const bp=bq('bandpass',360,1.1),g2=AC.createGain();g2.gain.value=0;nsrc().connect(bp).connect(g2).connect(g);
  const am=AC.createGain();am.gain.value=0;const n3=bq('bandpass',3600,2);nsrc().connect(n3).connect(am).connect(g);
  return{p:v=>{const t=AC.currentTime;og.gain.setTargetAtTime(v.sq*.22,t,.05);o.frequency.setTargetAtTime(1700+v.sq*600,t,.1);g2.gain.setTargetAtTime(v.roll*.9,t,.08);am.gain.setTargetAtTime(v.aer*(.5+.5*Math.sin(t*38)),t,.01);hp.frequency.setTargetAtTime(v.hiss||2600,t,.06)}}},
 pour:g=>{const bp=bq('bandpass',700,3);nsrc().connect(bp).connect(g);return{p:v=>bp.frequency.setTargetAtTime(v,AC.currentTime,.04)}},
 drip:g=>{const bp=bq('bandpass',1100,2.5);nsrc().connect(bp).connect(g);return{p:v=>bp.frequency.setTargetAtTime(v,AC.currentTime,.1)}},
 gas:g=>{const lp=bq('lowpass',520,.7);nsrc().connect(lp).connect(g);return{}},
 boil:g=>{const bp=bq('bandpass',260,.9);nsrc().connect(bp).connect(g);return{p:v=>bp.frequency.setTargetAtTime(220+v*200,AC.currentTime,.2)}},
 kettle:g=>{const lp=bq('lowpass',260,1.5);nsrc().connect(lp).connect(g);return{}}};
function lset(name,lvl,p){if(!au())return;let L=LOOPS[name];if(!L){if(lvl<=0)return;const g=AC.createGain();g.gain.value=0;g.connect(BUS);L=LOOPS[name]=Object.assign({g,lvl:0},LOOPDEF[name](g))}
 const v=sndOK()&&!paused()?lvl:0;if(Math.abs(v-L.lvl)>.002){L.g.gain.setTargetAtTime(v,AC.currentTime,v>L.lvl?.025:.07);L.lvl=v}if(L.p&&p!=null)L.p(p)}
function silenceAll(){for(const k in LOOPS)lset(k,0)}
function osc(f,d,v,type='sine',f2,delay=0){if(!sndOK()||shotsN>26)return;shotsN++;const t=AC.currentTime+delay,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(BUS);o.start(t);o.stop(t+d+.02);o.onended=()=>shotsN--}
function nz(d,f,q,v,type='bandpass',delay=0){if(!sndOK()||shotsN>26)return;shotsN++;const t=AC.currentTime+delay,s=AC.createBufferSource();s.buffer=NB;const b=bq(type,f,q),g=AC.createGain();
 g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(b).connect(g).connect(BUS);s.start(t,Math.random()*1.5,d+.02);s.onended=()=>shotsN--}
const SFX={
 clink:(p=1)=>{osc(2400*p*rnd(.97,1.03),.18,.05);osc(3550*p,.12,.025);nz(.02,5000,1,.04)},
 cup:()=>{osc(1150*rnd(.94,1.06),.12,.05,'triangle');osc(2300*rnd(.97,1.03),.08,.02);nz(.03,700,1,.12,'lowpass')},
 glass:()=>{osc(2900*rnd(.95,1.05),.25,.035);osc(4400,.15,.015);nz(.02,600,1,.08,'lowpass')},
 thud:(v=.2)=>{osc(140,.12,v,'sine',70);nz(.04,400,1,v*.6,'lowpass')},
 click:()=>{nz(.012,3000,2,.16);osc(1800,.02,.025,'square')},
 beep:()=>osc(2093,.07,.03,'square'),
 lock:()=>{nz(.05,900,2,.22);osc(220,.1,.14,'triangle',140);osc(1500,.05,.025,'square',null,.06)},
 tamp:()=>{osc(95,.15,.22,'sine',50);nz(.06,300,1,.22,'lowpass')},
 bean:(v=1)=>nz(.012,rnd(3500,6500),3,.045*v),
 grain:(v=1)=>nz(.02,rnd(1500,2600),1.4,.03*v),
 pop:(v=1)=>osc(rnd(300,700),.04,.025*v,'sine',rnd(150,250)),
 wipe:()=>nz(.28,1800,.6,.07),
 knock:()=>{osc(110,.15,.28,'sine',60);nz(.08,500,1,.28,'lowpass')},
 sizzle:()=>nz(1.2,3500,.5,.1,'highpass'),
 ign:()=>{nz(.02,4000,2,.14);nz(.3,800,.7,.05,'lowpass',.02)},
 paper:()=>nz(.15,2500,.5,.05),
 tick:()=>osc(3000,.015,.018,'square'),
 swish:()=>nz(.12,900,.8,.04),
 ding:()=>{osc(1568,.45,.018);osc(2093,.35,.012,'sine',null,.09)}};
// liquid pour pitch rises as the receiving container fills (the classic "filling" sound)
const pourPitch=(fill)=>380+fill*900;

// ───────────────────────── input state ─────────────────────────
const hand={o:null,from:null,p:{x:0,y:0},pour:null,tool:null,a:0};
const ptr={x:GW/2,y:GH/2,down:false,sx:0,sy:0,t0:0,moved:0,on:null,drag:false,dwell:0,lx:0,ly:0,pv:null,in:false};
let anim=null,holdN=0,modal=null,active=false,peeking=false,done=null,practice=false,camUntil=0;
const camMoving=()=>performance.now()<camUntil;
function camMove(){const ms=cfg.motion?680:260;camUntil=performance.now()+ms;host.frame.classList.add('cam-moving');clearTimeout(camMove.t);camMove.t=setTimeout(()=>host.frame.classList.remove('cam-moving'),ms)}
const paused=()=>!active||holdN>0||!!modal||peeking&&false;

// ───────────────────────── controls (fixed equipment parts) ─────────────────────────
// rect: x,y,w,h (top-left, grid units). recv = pour receiver test.
const CTRLS=[
 ...[['esp',[['esp',40],['small',58],['latte',78],['mug',100]]],['v60',[['mug',290],['small',310],['latte',330]]],['stove',[['karak',290],['glass',308],['mug',326]]],['milk',[['latte',150],['small',172]]]]
   .flatMap(([st,list])=>list.map(([t,x])=>({id:`stk_${st}_${t}`,st,x:x-7,y:12,w:14,h:20,n:'رف '+CUPS[t].n,cupStack:t,tip:'اضغط عشان تاخذ كوب'}))),
 {id:'tare1',st:'esp',x:74,y:142,w:8,h:5,n:'زر التصفير (الميزان)',tip:'اضغط عشان تصفّر الميزان',click:()=>tare('scale1')},
 {id:'hopper',st:'esp',x:128,y:26,w:26,h:26,n:'قمع المطحنة',recv:H=>H.box&&Object.keys(H.box.m).some(k=>k.startsWith('beans'))&&H.box.liq<.05,surf:44},
 {id:'dial',st:'esp',x:132,y:74,w:18,h:14,n:'عيار الطحن',tip:'اضغط يمين للخشن ويسار للناعم، أو اسحب',click:()=>{const d=ptr.x<141?-1:1;setGrind(W.fx.gr.set+d)},drag:dx=>setGrind(W.fx.gr.set+dx/3),wheel:d=>setGrind(W.fx.gr.set+d)},
 {id:'grindBtn',st:'esp',x:145,y:90,w:9,h:7,n:'زر الطحن',tip:'اضغط عشان تشغّل أو توقف الطحن',click:()=>toggleGrind()},
 {id:'knock',st:'esp',x:170,y:170,w:28,h:18,n:'صندوق الطرق',recv:H=>H.kind==='pf'&&!H.box.empty,surf:176},
 {id:'brewBtn',st:'esp',x:282,y:36,w:12,h:12,n:'زر الاستخلاص',tip:'اضغط عشان تبدأ أو توقف',click:()=>toggleShot()},
 {id:'hwBtn',st:'esp',x:310,y:36,w:12,h:12,n:'زر الماي الحار',tip:'اضغط عشان ينزل ماي حار من الصنبور اليمين',click:()=>toggleHW()},
 {id:'groupHead',st:'esp',x:252,y:52,w:20,h:14,n:'رأس المكينة',towel:()=>{W.fx.m.dirty=0;SFX.wipe();toast('نظّفت رأس المكينة.')}},
 {id:'steamKnob',st:'milk',x:294,y:38,w:14,h:14,n:'مفتاح البخار',tip:'اضغط عشان تفتح أو تسكّر البخار',click:()=>toggleSteam()},
 {id:'wandArm',st:'milk',x:244,y:58,w:22,h:44,n:'ذراع البخار',towel:()=>{W.fx.st.dirty=0;SFX.wipe();toast('مسحت ذراع البخار.')}},
 {id:'jar_sugar2',st:'milk',x:154,y:118,w:14,h:16,n:'سكر',spoon:'sugar',tip:'اضغط عشان تاخذ ملعقة سكر'},
 ...[['esp',198,118],['milk',178,118],['stove',80,118]].map(([st,x,y])=>({id:'drain_'+st,st,x,y,w:16,h:9,n:'حوض صغير',tip:'تقدر تكب فيه أي سائل',recv:H=>H.box&&H.box.liq>0&&!['dripper','pf','jar','carton','can','jug','kettle'].includes(H.kind),surf:y+3,drain:1})),
 {id:'kettlePow',st:'v60',x:22,y:141,w:8,h:5,n:'تشغيل الغلاية',tip:'تشغيل / إطفاء',click:()=>{W.fx.k.power=!W.fx.k.power;SFX.click()}},
 {id:'kDn',st:'v60',x:31,y:141,w:6,h:5,n:'حرارة أقل',click:()=>{W.fx.k.set=clamp(W.fx.k.set-1,80,100);SFX.beep()}},
 {id:'kUp',st:'v60',x:38,y:141,w:6,h:5,n:'حرارة أعلى',click:()=>{W.fx.k.set=clamp(W.fx.k.set+1,80,100);SFX.beep()}},
 {id:'faucet',st:'v60',x:84,y:94,w:20,h:14,n:'حنفية الماي',tip:'اضغط عشان تفتح أو تسكّر',click:()=>{W.fx.sink.on=!W.fx.sink.on;SFX.click()}},
 {id:'sinkR',st:'v60',x:80,y:126,w:28,h:14,n:'المغسلة',recv:H=>H.box&&H.box.liq>0&&H.kind!=='dripper',surf:134},
 {id:'tare3',st:'v60',x:171,y:148,w:7,h:6,n:'زر التصفير',click:()=>tare('scale3')},
 {id:'timer3',st:'v60',x:142,y:148,w:7,h:6,n:'زر المؤقّت',tip:'اضغط تشغيل / إيقاف، ومرتين تصفير',click:()=>{const t=W.fx.tm3;if(t.run)t.run=false;else if(t.t>0&&!t.run&&performance.now()-(t.lastClick||0)<500)t.t=0;else t.run=true;t.lastClick=performance.now();SFX.beep()}},
 {id:'filters',st:'v60',x:198,y:118,w:16,h:16,n:'ورق الفلتر',tip:'اضغط عشان تاخذ ورقة'},
 {id:'bin',st:'v60',x:300,y:166,w:30,h:22,n:'سلة البن المستعمل',recv:H=>['dripper','doser','cup','server','pitcher','strainer','pan'].includes(H.kind)&&(!H.box.empty||H.kind==='dripper'&&H.paper),surf:170},
 {id:'stoveKnob',st:'stove',x:142,y:158,w:16,h:14,n:'مفتاح النار',tip:'اضغط عشان ترفع النار، أو اسحب',click:()=>{const s=W.fx.stove;const L=[0,2,4,6,8,10];const i=L.findIndex(v=>v>s.lvl);setStove(ptr.x<150?Math.max(0,s.lvl-2):i<0?0:L[i])},drag:dx=>setStove(W.fx.stove.lvl+dx/4),wheel:d=>setStove(W.fx.stove.lvl+d)},
 {id:'stoveTop',st:'stove',x:118,y:126,w:64,h:18,n:'الموقد',towel:()=>{W.fx.stove.mess=0;SFX.wipe()}},
 {id:'jar_tea',st:'stove',x:214,y:116,w:14,h:16,n:'شاي أسود',spoon:'tea_leaf',tip:'اضغط عشان تاخذ ملعقة شاي (٢ غ)'},
 {id:'jar_card',st:'stove',x:231,y:118,w:12,h:14,n:'هيل مطحون',spoon:'cardamom',tip:'اضغط عشان تاخذ ملعقة هيل صغيرة'},
 {id:'jar_saff',st:'stove',x:246,y:120,w:10,h:12,n:'زعفران',spoon:'saffron',tip:'اضغط عشان تاخذ شعيرات زعفران'},
 {id:'jar_sugar',st:'stove',x:259,y:116,w:14,h:16,n:'سكر',spoon:'sugar',tip:'اضغط عشان تاخذ ملعقة سكر (٥ غ)'}];
const ctrl=id=>CTRLS.find(c=>c.id===id);

// ───────────────────────── equipment actions ─────────────────────────
function tare(sid){W.fx.sc[sid]=massOn(sid);SFX.beep();emit('equipment',{id:sid,act:'tare'})}
const scaleRead=sid=>massOn(sid)-W.fx.sc[sid];
function setGrind(v){const g=W.fx.gr,n=clamp(Math.round(v*2)/2,1,30);if(n!==g.set){g.set=n;SFX.tick()}}
function toggleGrind(){const g=W.fx.gr;g.run=!g.run;g.stopT=0;SFX.click();emit('equipment',{id:'grinder',on:g.run});if(g.run&&g.box.mass<.1)toast('القمع فاضي. صب فيه البن أول.')}
const pfIn=()=>{const p=W.slots.group.occ;return p&&p.lock>=1?p:null};
function chanOf(pf){const ev=pf.gd?pf.gd.even:.5;return clamp((1-ev)*.55+(1-pf.level)*.9+(pf.tampC<.5?.35:0),0,1)}
function toggleShot(){const m=W.fx.m;SFX.click();
 if(m.on){stopShot();return}
 const p=W.slots.group.occ;
 if(p&&p.lock<1){toast('البورتافلتر مو مقفول. اضغط عليه عشان يلف ويقفل.');emit('mistake',{id:'pf_unlocked'});return}
 m.on=true;m.t=0;const pf=pfIn();
 m.shot=pf?{y:0,cups:{},dose:pf.box.amt('grounds'),used:pf.used}:null;
 emit('equipment',{id:'machine',on:true,flush:!pf})}
function stopShot(){const m=W.fx.m;if(!m.on)return;m.on=false;const pf=pfIn();m.last={t:m.t,y:m.shot?m.shot.y:0};
 if(pf&&m.shot&&m.shot.dose>=.5){
  const gd=pf.gd||{grind:16,bean:'beans_dark',even:.5};
  const rec={dose:m.shot.dose,yield:m.shot.y,time:m.t,grind:gd.grind,ideal:ING[gd.bean].ideal,bean:gd.bean,even:gd.even,level:pf.level,tampC:pf.tampC,chan:chanOf(pf),used:!!m.shot.used,dirty:m.dirty>1.5};
  for(const id in m.shot.cups){const c=objById(id);if(c&&c.box)mergeD(c.box,'esp',rec,m.shot.cups[id])}
  if(!m.shot.used&&m.shot.y>3){W.flags.shot=true;emit('step',{id:'espresso',rec})}
  pf.used=true;m.dirty+=1}
 m.shot=null;SFX.click();emit('equipment',{id:'machine',on:false})}
function toggleHW(){const m=W.fx.m;m.hw=!m.hw;SFX.click()}
function toggleSteam(){const s=W.fx.st;s.on=!s.on;SFX.click();if(s.on)SFX.swish();const p=W.slots.wand.occ;
 if(!s.on&&p&&p.box.milk()>0&&p.box.T>40){W.flags.steamed=true;emit('step',{id:'milk',T:p.box.T,foam:p.box.foam})}
 emit('equipment',{id:'steam',on:s.on})}
function setStove(v){const s=W.fx.stove,n=clamp(Math.round(v),0,10);if(n!==s.lvl){if(s.lvl===0&&n>0)SFX.ign();else SFX.tick();s.lvl=n}}
function addGrounds(o,g,gd){const b=o.box,room=Math.max(0,b.cap-b.mass);const a=Math.min(g,room);if(g-a>.01){spill(stOf(o)||cur,pos(o).x,pos(o).y+2,'#4a2b17',g-a,'grounds');warn('overflowPF','البن فاض من الكاسة. خفّف شوي.')}
 if(!(a>0))return;b.add('grounds',a);const d=o.gd;if(!d||!(d.g>0))o.gd={g:a,grind:gd.grind,bean:gd.bean,even:gd.even};else{const t=d.g+a;d.grind=(d.grind*d.g+gd.grind*a)/t;d.even=(d.even*d.g+gd.even*a)/t;if(a>d.g)d.bean=gd.bean;d.g=t}
 if(o.kind==='pf'){o.tamped=false;o.tampC=Math.min(o.tampC,.2);o.used=false}}
function resetObj(o){if(o.kind==='pf'){Object.assign(o,{tampC:0,level:1,tamped:false,used:false,gd:null})}if(o.kind==='dripper'){Object.assign(o,{paper:false,rinsed:false,br:null,gd:null})}
 if(o.kind==='pitcher')Object.assign(o,{silk:0,coarse:0,maxT:0,scorch:false});if(o.kind==='pan')o.tx={E:0,dev:0,rise:0,maxT:0};if(o.kind==='cup'){o.art=[];o.cuts=[];o.over=false}if(o.kind==='doser')o.gd=null}

// ───────────────────────── simulation ─────────────────────────
function update(dt){
 const k=simK(),sd=x=>dt*TF[x]*k;W.t+=dt;W.vt+=sd('v60');
 if(hand.pour)pourStep(dt);
 if(hand.tool&&hand.tool.t==='tamp'){const pf=hand.tool.pf;pf.tampC=Math.min(1,pf.tampC+dt*1.8)}
 grinderStep(dt);machineStep(sd('esp'),dt);steamStep(sd('steam'),dt);kettleStep(sd('kettle'));faucetStep(dt);
 for(const o of W.objs){if(o.kind==='dripper')dripStep(o,sd('v60'));if(o.kind==='pan')panStep(o,sd('stove'),dt);if(o.kind==='pf'&&o.lockDir){o.lock=clamp(o.lock+o.lockDir*dt/.3,0,1);if(o.lock===1||o.lock===0){if(o.lock===1)SFX.lock();o.lockDir=0}}}
 const tm=W.fx.tm3;if(tm.run)tm.t+=sd('v60');
 coolAll(dt);partStep(dt);
 for(const o of W.objs)if(o.tw&&o.tw.t<1)o.tw.t=Math.min(1,o.tw.t+dt/o.tw.d);if(hand.o)hand.lift=Math.min(1,(hand.lift||0)+dt/.09);
 if(W.fx.gr.run||hand.pour||W.fx.m.on)W.flags.touched=true}
function grinderStep(dt){const g=W.fx.gr;if(!g.run){lset('grind',0);return}
 const types=Object.keys(g.box.m).filter(k=>k.startsWith('beans'));let tot=0;types.forEach(k=>tot+=g.box.m[k]);
 if(tot<=.01){g.stopT+=dt;lset('grind',.16,0);if(g.stopT>.4){g.run=false;SFX.click()}return}
 g.stopT=0;const take=Math.min(3.4*dt,tot);let dom=types[0],dm=0;types.forEach(k=>{if(g.box.m[k]>dm){dm=g.box.m[k];dom=k}g.box.take(k,take*g.box.m[k]/tot)});
 const out=W.slots.grindOut.occ;const gd={grind:g.set,bean:dom,even:clamp(.48+(g.set-6)*.018,.48,.85)};
 if(out&&out.box)addGrounds(out,take,gd);else spill('esp',141,130,'#4a2b17',take,'grounds');
 if(out&&out.kind==='pf')W.flags.ground=true;
 if(cur==='esp'&&Math.random()<.8)W.parts.push({st:'esp',x:141+rnd(-1.5,1.5),y:108,vx:0,vy:rnd(30,50),age:0,life:.5,col:'#5a3520',s:1,kind:'fall',stop:out?pos(out).y-out.h:128});
 lset('grind',.2,clamp(tot/20,0,1))}
function machineStep(sdt,dt){const m=W.fx.m;
 if(m.hw){const t=W.slots.hw.occ,g=6.5*dt;if(t&&t.box){t.box.add('water',g,90);overflow(t)}lset('drip',.05,1400);W.flags.touched=true;if(cur==='esp'&&Math.random()<.5)W.parts.push({st:'esp',x:321+rnd(-2,2),y:104,vx:rnd(-3,3),vy:-rnd(6,12),age:0,life:1.5,col:'steam',s:rnd(1,2),kind:'steam'})}
 if(!m.on){lset('pump',0);lset('flow',m.hw?.05:0,1400);if(!m.hw)lset('drip',0);m.spurt=0;return}
 m.t+=sdt;lset('pump',.11);const cup=W.slots.cupEsp.occ,pf=pfIn();let fw=0,fe=0;
 if(!pf){fw=4.5*sdt;if(!W.slots.group.occ)m.dirty=Math.max(0,m.dirty-sdt*.12)}
 else{const g=pf.box.amt('grounds');
  if(g<.5)fw=4.5*sdt;
  else if(m.shot&&m.shot.used){fw=3.2*sdt;fe=.9*sdt}
  else{const gd=pf.gd||{grind:16,bean:'beans_dark',even:.5},pre=clamp((m.t-1)/5,0,1),chan=chanOf(pf);
   const k=1.55*Math.exp((gd.grind-ING[gd.bean].ideal)*.17)*Math.pow(18/Math.max(g,4),1.6)*(pf.tampC<.5?1.45:1)*(1+chan*.45);
   if(chan>.3&&Math.random()<chan*.06)m.spurt=.3;fe=k*pre*sdt}}
 m.spurt=Math.max(0,m.spurt-dt);
 if(m.shot){m.shot.y+=fe;if(cup)m.shot.cups[cup.id]=(m.shot.cups[cup.id]||0)+fe}
 if(cup){cup.box.add('espresso',fe,92);cup.box.add('water',fw,90);overflow(cup)}
 const fill=cup?volOf(cup)/cup.box.cap:0;lset('flow',(fe+fw)>0?.08:0,pourPitch(fill)*.9);
 if(m.t>90)stopShot()}
function wandDepth(p){const b=p.box,ih=p.h-2,fill=clamp((b.liq+b.foam)/b.cap,0,1.2);const base=pos(p).y;return TIPY-(base-1-fill*ih)}
function steamStep(sdt,dt){const s=W.fx.st,p=W.slots.wand.occ;
 if(!s.on){lset('steam',0);return}
 W.flags.touched=true;
 if(cur==='milk'&&Math.random()<.6)W.parts.push({st:'milk',x:250+rnd(-1,1),y:TIPY,vx:rnd(-6,6),vy:-rnd(10,20),age:0,life:1.4,col:'steam',s:rnd(1.5,3),kind:'steam'});
 if(!p||p.box.milk()<5){s.dirty=Math.max(0,s.dirty-sdt*.4);lset('steam',.12,{sq:p?.25:0,roll:0,aer:0,hiss:3200});s.z=null;return}
 const b=p.box,L=b.milk(),z=wandDepth(p),T=b.T;s.z=z;let type='milk_whole',tm=0;for(const k in b.m)if(isMilk(k)&&b.m[k]>tm){tm=b.m[k];type=k}
 const fz=ING[type].foam;let aer=0,roll=0,sq=0,hiss=2600,aerS=0;
 if(z<-.6){sq=.55;hiss=2000;const loss=Math.min(L,3*sdt);moveMix(b,new Box(1e4),loss);p.coarse+=.15*sdt;if(cur==='milk')for(let i=0;i<2;i++)W.parts.push({st:'milk',x:pos(p).x+rnd(-6,6),y:pos(p).y-p.h,vx:rnd(-30,30),vy:-rnd(20,50),g:120,age:0,life:.6,col:ING[type].col,s:1,kind:'drop'});warn('spray','الذراع طالع من الحليب! نزّل الإبريق شوي (اسحبه لتحت أو استخدم الأسهم).')}
 else if(z<1.3){aer=10*fz*(T<38?1:T<48?.35:.06)*sdt*(z<0?1.3:1);if(z<0)p.coarse+=.12*sdt;hiss=z<0?3600:3000;aerS=z<0?.5:.35}
 else if(z<5.5){const v=Math.abs(s.ox)>=1.5&&Math.abs(s.ox)<=4.5?1:.35;roll=v;p.silk=Math.min(1,p.silk+.12*v*sdt);p.coarse=Math.max(0,p.coarse-.18*v*sdt);hiss=1700}
 else{p.silk=Math.min(1,p.silk+.02*sdt);hiss=1200;roll=.25}
 b.foam+=aer;b.T+=1.9*(300/(L+100))*sdt;if(b.T>70&&!p.scorch){p.scorch=true;warn('scorch','الحليب صار حار مرّة! سكّر البخار.')}
 if(b.T>76)sq=Math.max(sq,.3);p.maxT=Math.max(p.maxT,b.T);p.coarse=clamp(p.coarse,0,1);
 overflow(p);lset('steam',.13,{sq,roll,aer:aerS,hiss})}
function kettleStep(sdt){const k=objById('kettle'),f=W.fx.k;if(!k)return;const on=k.slot==='kbase'&&f.power&&k.box.liq>20;
 if(on&&k.box.T<f.set-.2){k.box.T=Math.min(f.set,k.box.T+1.3*sdt);lset('kettle',.05);if(cur==='v60'&&Math.random()<.1)W.parts.push({st:'v60',x:pos(k).x-15,y:pos(k).y-14,vx:rnd(-2,2),vy:-rnd(6,10),age:0,life:1.5,col:'steam',s:1.5,kind:'steam'})}else lset('kettle',0);k.heating=on}
function faucetStep(dt){const f=W.fx.sink;if(!f.on){lset('drip',W.fx.m.hw?.05:0);return}const t=W.slots.sink.occ;if(t&&t.box){t.box.add('water',30*dt,22);overflow(t,true)}lset('drip',.07,t?pourPitch(volOf(t)/t.box.cap):900)}
// V60: water drains through the coffee bed; extraction yield is estimated from grind, temperature, contact time, bloom and bypass
function dripStep(d,sdt){const b=d.box,w=b.amt('water'),g=b.amt('grounds');if(d===hand.o)return;
 const br=d.br;if(br){br.ret=Math.min(2*br.dose,br.ret)}
 const free=Math.max(0,w-(br?br.ret:0));
 if(free<=.02){if(br&&br.wet&&!br.done&&W.vt-br.last>3){br.done=true;br.tEnd=W.vt;emit('step',{id:'v60',sum:v60Sum(d)})}return}
 const perm=br?Math.exp((br.grind-br.ideal)*.085)*(d.paper?1:1.8):1;
 const rate=g>0?Math.min(free,.42*Math.sqrt(free)*perm*sdt):Math.min(free,16*sdt);
 b.take('water',rate);const below=parentOf(d);const T=Math.max(24,(br?br.temp():b.T)-10);
 if(below&&below.box){if(g>0&&br){below.box.add('brew',rate,T);br.out+=rate;br.rec.add(below.id);const bd=below.box.d.brew||(below.box.d.brew={g:0});bd.g+=rate}else{below.box.add('water',rate,b.T);if(d.paper&&g<=0)d.rinsed=true}overflow(below)}
 else spill(stOf(d)||cur,pos(d).x,pos(d).y+1,g>0?'#4f2a12':'#a9cfe0',rate,'liquid');
 if(br){const s=v60Sum(d);for(const id of br.rec){const o=objById(id);if(o&&o.box.d.brew){const keep=o.box.d.brew.g;Object.assign(o.box.d.brew,s,{g:keep})}}}
 if(Math.random()<.3)W.parts.push({st:stOf(d),x:pos(d).x+rnd(-.5,.5),y:pos(d).y,vx:0,vy:30,age:0,life:.3,col:g>0?'#5a2f14':'#a9cfe0',s:1,kind:'fall',stop:below?pos(below).y-below.h*.4:pos(d).y+6})}
function v60Sum(d){const br=d.br;const contact=(br.done?br.tEnd:W.vt)-br.t0;const temp=br.temp(),byF=br.pourG?br.bypass/br.pourG:0;
 let ey=17.4+(br.ideal-br.grind)*.45+(temp-93)*.22+clamp((contact-170)/60,-1.6,1.3)*1.3+(br.bloomed?.6:-.7)-byF*5-(d.paper?0:1.5);
 ey=clamp(ey,10,27);return{dose:br.dose,ey,time:contact,temp,bloomed:!!br.bloomed,bypass:byF,rinsed:!!d.rinsed,paper:!!d.paper,grind:br.grind,bean:br.bean,out:br.out,done:!!br.done}}
function chaiSnap(p){const b=p.box,M=Math.max(1,b.liq),tx=p.tx;return{conc:tx.E/M*600,milkR:b.milk()/M,sugarPct:b.amt('sugar')/M*100,card:b.amt('cardamom')/M*250,saffron:b.amt('saffron')>.01,dev:tx.dev,maxT:tx.maxT}}
function panStep(p,sdt,dt){const b=p.box,tx=p.tx,M=b.liq,on=p.slot==='burner',lvl=on?W.fx.stove.lvl:0;
 if(on){lset('gas',lvl?.02+lvl*.005:0)}
 if(M<1){if(on&&lvl>0){b.T+=lvl*.8*sdt;if(Math.random()<.02)SFX.sizzle()}if(on)lset('boil',0);return}
 if(on)b.T+=lvl/(M/100+.5)*sdt;b.T=Math.min(100,b.T);tx.maxT=Math.max(tx.maxT,b.T);
 const boil=b.T>=99.5&&lvl>0;if(boil)b.take('water',lvl*.03*sdt);
 const lv=b.amt('tea_leaf');if(lv>0){const kT=b.T<50?.0005:b.T<80?.004:b.T<95?.012:.02;tx.E+=lv*kT*sdt*Math.max(0,1-tx.E/(lv*.3))}
 const mk=b.milk();if(mk>3&&b.T>92)tx.dev+=sdt;
 if(mk>5&&b.T>=99&&lvl>0){tx.rise+=Math.max(0,lvl-4)*.015*sdt;if(tx.rise>.45)warn('rise','الكرك قاعد يفوّر! نزّل النار أو حرّك.')}else tx.rise=Math.max(0,tx.rise-.12*sdt);
 if(tx.rise>=1)boilOver(p);
 if(on){const st=b.T<70?0:b.T<88?.3:b.T<96?.55:boil?(lvl>6?1:.8):.65;lset('boil',st*.09,st);
  if(cur==='stove'&&st>0&&Math.random()<st*.5*dt*20)SFX.pop(st);
  if(cur==='stove'&&b.T>60&&Math.random()<b.T/100*.5)W.parts.push({st:'stove',x:pos(p).x+rnd(-8,8),y:pos(p).y-p.h,vx:rnd(-3,3),vy:-rnd(8,14),age:0,life:1.6,col:'steam',s:rnd(1.5,3),kind:'steam'})}}
function boilOver(p){const b=p.box,lost=b.liq*.12,f=b.mass>0?lost/b.mass:0;moveMix(b,new Box(1e4),lost);p.tx.E*=1-f;p.tx.rise=.3;W.fx.stove.mess++;spill('stove',pos(p).x+rnd(-8,8),142,'#d9b98a',lost,'liquid');SFX.sizzle();toast('الكرك فار وطلع من القدر! نزّل النار.');emit('mistake',{id:'boilover'})}
function coolAll(dt){for(const o of W.objs){const b=o.box;if(!b||b.liq<1)continue;if(o.kind==='kettle'&&o.heating)continue;if(o.kind==='pan'&&o.slot==='burner'&&W.fx.stove.lvl>0)continue;if(o.slot==='wand'&&W.fx.st.on)continue;
  const amb=o.kind==='carton'||o.kind==='can'?b.T:24;b.T+=(amb-b.T)*.006*(100/(b.liq+50))*dt;
  if(o.kind==='pitcher'&&b.foam>0&&!(o.slot==='wand'&&W.fx.st.on)){o.silk=Math.max(0,o.silk-.006*dt);o.coarse=Math.min(1,o.coarse+.002*dt)}
  if(o.kind==='pitcher'&&b.milk()<.5){b.foam=0;o.silk=0;o.coarse=0;o.maxT=0;o.scorch=false}}}
function overflow(o,quiet){const over=volOf(o)-o.box.cap;if(over>.5){const b=o.box;if(b.foam>0){const f=Math.min(b.foam,over);b.foam-=f}const rest=volOf(o)-o.box.cap;if(rest>.3)moveMix(b,new Box(1e4),rest);
  if(o.kind==='cup')o.over=true;spill(stOf(o)||cur,pos(o).x+rnd(-3,3),pos(o).y+1,mixCol(b)||'#a9cfe0',over,'liquid');if(!quiet)warn('over'+o.id,`${o.n} فاض!`,true);emit('mistake',{id:'overflow',obj:o.id})}}
function partStep(dt){const P=W.parts;for(const p of P){p.age+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.g)p.vy+=p.g*dt;if(p.kind==='steam'){p.vx+=Math.sin(p.age*3+p.x)*.5;p.s+=dt*.8}if(p.stop!=null&&p.y>=p.stop)p.age=p.life}
 W.parts=P.filter(p=>p.age<p.life);if(W.parts.length>320)W.parts.splice(0,W.parts.length-320)}

// ───────────────────────── pouring ─────────────────────────
function canPour(H,T){const b=H.box;if(!b||b.mass<.05&&b.foam<.5)return false;
 if(T.c)return!!(T.c.recv&&T.c.recv(H));
 const D=T.o;if(D===H||!D.box||isDesc(D,H)||isDesc(H,D))return false;
 const hasBeans=Object.keys(b.m).some(k=>k.startsWith('beans')),hasGr=b.amt('grounds')>.05,dk=D.kind;
 if(H.kind==='pf'||H.kind==='dripper'||H.kind==='strainer')return false;
 if(H.kind==='jar')return dk==='doser';
 if(H.kind==='doser'){if(hasGr)return dk==='pf'||dk==='dripper';if(hasBeans)return dk==='jar'&&Object.keys(b.m).every(k=>k===D.bean);return false}
 if(b.liq<.05&&b.foam<.5)return false;
 if(dk==='jar'||dk==='doser'||dk==='pf'||dk==='carton'||dk==='can'||dk==='jug'||dk==='strainer')return false;
 if(dk==='kettle')return H.kind==='jug';
 return true}
function startPour(tg){hand.pour={tg,tilt:0,h:10,col:null,g:0,L0:hand.o.box.milk()};ptr.dwell=0;emit('equipment',{id:hand.o.id,act:'pour'})}
function stopPour(){if(!hand.pour)return;const p=hand.pour;hand.pour=null;lset('pour',0);if(p.g>1)emit('ingredient',{from:hand.o.id,to:p.tg.o?p.tg.o.id:p.tg.c.id,g:p.g})}
function pourStep(dt){const p=hand.pour,H=hand.o,b=H.box;
 if(!canPour(H,p.tg)){stopPour();return}
 p.tilt=Math.min(1,p.tilt+dt/.6);const sp=(hand.speed||1);let g=(K[H.kind].pour||20)*Math.pow(p.tilt,1.5)*sp*dt;
 if(H.kind==='doser'||H.kind==='jar')g=Math.min(g,b.mass);
 const D=p.tg.o,C=p.tg.c;p.col=H.kind==='jar'||H.kind==='doser'&&!b.liq?'beans':mixCol(b)||'#ffffff';
 const solid=b.liq<.05;
 if(C){if(C.id==='knock'){b.clear();resetObj(H);SFX.knock();stopPour();emit('step',{id:'knock'});return}
  if(C.id==='bin'&&['dripper','doser','strainer','pan','cup'].includes(H.kind)&&(H.kind!=='cup'&&H.kind!=='pan'||b.liq<1)){b.clear();resetObj(H);SFX.thud(.15);stopPour();return}
  const dest=C.id==='hopper'?W.fx.gr.box:new Box(1e5);if(C.drain&&H.kind==='cup'&&b.liq<=g)H.art=[],H.cuts=[];moved(H,dest,g);
  if(C.id==='hopper'&&W.fx.gr.box.mass>300){toast('القمع امتلى.');stopPour()}
  if(b.empty&&H.kind!=='jar'){resetObj(H)}
 }else if(H.kind==='doser'&&D.kind==='pf'){const a=b.take('grounds',g);addGrounds(D,a,H.gd||{grind:16,bean:'beans_dark',even:.5});if(H.gd){H.gd.g-=a;if(H.gd.g<=0)H.gd=null}}
 else if(H.kind==='doser'&&D.kind==='dripper'){const a=b.take('grounds',g);D.box.add('grounds',a);const gd=H.gd||{grind:16,bean:'beans_dark'};D.gd=D.gd||{grind:gd.grind,bean:gd.bean};if(H.gd){H.gd.g-=a;if(H.gd.g<=0)H.gd=null}}
 else if(D.kind==='dripper')intoDripper(H,D,g);
 else if(H.kind==='pan')panPour(H,D,g);
 else if(H.kind==='pitcher')milkPour(H,D,g);
 else{moved(H,D.box,g);if(H.kind==='doser'&&b.empty)H.gd=null}
 if(D)overflow(D);p.g+=g;
 // sound: beans tick, liquids hiss with rising pitch
 if(solid){if(Math.random()<g*3)SFX.bean(Math.min(1,g*4));lset('pour',0)}
 else{const fill=D?clamp(volOf(D)/D.box.cap,0,1):.2;lset('pour',g>0?clamp(.05+g*.01,.05,.13):0,pourPitch(fill))}}
function moved(H,dst,g){return moveMix(H.box,dst,g)}
function intoDripper(H,D,g){const b=H.box,T=b.T;const w=Math.min(g,b.liq);if(!(w>0))return;
 const had=D.box.amt('grounds')>.5;moveMix(b,D.box,w);
 if(had){if(!D.br){const gd=D.gd||{grind:16,bean:'beans_dark'};D.br={dose:D.box.amt('grounds'),grind:gd.grind,bean:gd.bean,ideal:ING[gd.bean].ideal+10,t0:W.vt,ret:0,wet:true,bloomG:0,bloomed:false,checked:false,wsum:0,tw:0,bypass:0,pourG:0,out:0,last:W.vt,rec:new Set(),done:false,temp(){return this.wsum?this.tw/this.wsum:90}}}
  const br=D.br;br.done=false;if(!br.checked&&W.vt-br.last>=20){br.checked=true;br.bloomed=br.wsum>=1.4*br.dose&&br.wsum<=3.8*br.dose}
  if(W.vt-br.t0<10&&!br.checked)br.bloomG+=w;br.wsum+=w;br.tw+=w*T;br.pourG+=w;br.ret=Math.min(2*br.dose,br.ret+w);
  const off=Math.abs(hand.pour.sx-pos(D).x)/(D.w/2);if(off>.78)br.bypass+=w;br.last=W.vt}}
function panPour(H,D,g){const b=H.box,tx=H.tx,strain=D.top&&W.slots[D.top].occ&&W.slots[D.top].occ.kind==='strainer'?W.slots[D.top].occ.box:null;
 if(tx.E<.02){moveMix(b,D.box,g,strain);return}
 const tot=b.mass;if(!(tot>0))return;const f=Math.min(1,g/tot),snap=chaiSnap(H),T=b.T;let liq=0;
 for(const k of Object.keys(b.m)){const ing=ING[k],a=b.take(k,b.m[k]*f);if(ing.solid&&!ing.dis){(strain||D.box).add(k,a);continue}liq+=a}
 tx.E-=tx.E*f;D.box.add('chai',liq,T);mergeD(D.box,'chai',snap,liq)}
function milkPour(H,D,g){const b=H.box,L=b.milk(),p=hand.pour;if(L<.05){moveMix(b,D.box,g);return}
 const Ff=b.foam/(L+b.foam),share=clamp(Ff*(.35+1.3*(1-L/(p.L0||L)))+(p.tilt>.95?.04:0),0,.92);
 const liq=Math.min(L,g),fo=Math.min(b.foam,g*share*1.6);b.foam-=fo;
 const low=p.h<10,hasEsp=D.box.amt('espresso')>0;
 moveMix(b,D.box,liq);mergeD(D.box,'milk',{silk:H.silk,coarse:H.coarse,maxT:Math.max(H.maxT,b.T),scorch:!!H.scorch},liq);
 D.box.foam+=fo*(low?1:.4);
 if(D.kind==='cup'&&hasEsp)artStep(D,p,fo,liq,low)}
// latte art: foam lands where the spout is (lateral position), new foam pushes earlier foam forward → hearts / tulips;
// side-to-side wiggles leave a row of small blobs (rosetta); a high thin stream across the top cuts through (the heart's point)
function artStep(D,p,fo,liq,low){const ax=clamp((p.sx-pos(D).x)/(D.w/2),-1,1)*.85;const A=D.art;
 if(low&&fo>.02){const y0=-.15;let b=A.length?A[A.length-1]:null;if(!b||Math.abs(b.x-ax)>.12||b.r>.5){b={x:ax,y:y0,r:.04};A.push(b);if(A.length>70)A.shift()}
  const gr=fo*.012;b.r=Math.min(.55,b.r+gr);for(const o of A)if(o!==b&&o.y>=y0-.08)o.y=Math.min(.85,o.y+gr*.7)}
 else if(!low&&A.length&&p.tilt<.6&&liq>0){D.cuts.push({x:ax,y:-.5});D.cuts.push({x:ax,y:.6});if(D.cuts.length>8)D.cuts.splice(0,2)}}

// ───────────────────────── colours ─────────────────────────
const hexA=c=>{const n=parseInt(c.slice(1),16);return[n>>16&255,n>>8&255,n&255]};
const mixRGB=(a,b,t)=>{const A=hexA(a),B=hexA(b);return'#'+A.map((v,i)=>Math.round(lerp(v,B[i],clamp(t,0,1))).toString(16).padStart(2,'0')).join('')};
function chaiCol(c){let col=mixRGB('#b9d3e0','#7a2a0c',clamp(c.conc/3.5,0,1));col=mixRGB(col,'#efdcbc',clamp(c.milkR*1.35,0,.8));if(c.milkR>.1)col=mixRGB(col,'#b9783e',clamp(c.dev/90,0,.45));if(c.saffron)col=mixRGB(col,'#d0782a',.18);return col}
function colOf(k,b){if(k==='espresso'){const e=b.d.esp;if(e){if(e.time<21||e.yield/e.dose>2.8)return'#7a4a22';if(e.time>37)return'#22100a'}return'#3a1c0b'}
 if(k==='brew'){const r=b.d.brew;if(r&&r.out){const tds=r.dose*r.ey/r.out;return mixRGB('#9a5a2a','#2e1508',clamp((tds-.9)/.8,0,1))}return'#4f2a12'}
 if(k==='chai')return b.d.chai?chaiCol(b.d.chai):'#7a4a22';return ING[k].col}
function mixCol(b){let r=0,g=0,bl=0,t=0;for(const k in b.m){const ing=ING[k];if(ing.solid)continue;const c=hexA(colOf(k,b));let w=b.m[k];if(k==='water')w*=.12;if(k==='espresso'||k==='brew')w*=1.6;r+=c[0]*w;g+=c[1]*w;bl+=c[2]*w;t+=w}
 if(!t)return null;return`rgb(${r/t|0},${g/t|0},${bl/t|0})`}
function panCol(p){const b=p.box;if(b.liq<1)return null;if(p.tx.E<.02)return mixCol(b);return chaiCol(chaiSnap(p))}

// ───────────────────────── evaluation ─────────────────────────
function domMilk(b){let best=null,bm=0;for(const k in b.m)if(isMilk(k)&&b.m[k]>bm){bm=b.m[k];best=k}return best}
const shotsOf=b=>{const e=b.amt('espresso');return e<27?1:e<56?2:3};
function sugarLevel(b){const tot=Math.max(1,b.liq);let s=b.amt('sugar');if(b.d.chai)s+=b.d.chai.sugarPct*b.amt('chai')/100;const p=s/tot*100;return p<.4?'none':p<4?'less':p<7.5?'regular':'extra'}
function classify(cup){const b=cup.box,esp=b.amt('espresso'),milk=b.milk(),water=b.amt('water'),brew=b.amt('brew'),chai=b.amt('chai'),tot=esp+milk+water+brew+chai;
 if(tot<5)return'empty';
 if(chai>tot*.5)return b.d.chai&&b.d.chai.milkR>.15?'karak':'tea';
 if(brew>tot*.5)return'v60';
 if(esp>3){if(milk>esp*.8){const ff=b.foam/milk;if(ff>=.3&&milk<=190)return'cappuccino';if(milk<=150&&ff<.3)return'flatwhite';return'latte'}if(water>esp*1.5)return'americano';return'espresso'}
 if(milk>tot*.6)return'milk';if(water>tot*.6)return'water';return'other'}
const MADE={empty:'كوب فاضي',milk:'حليب بس',water:'ماي',other:'خلطة غريبة'};
const madeName=id=>RECIPES[id]?RECIPES[id].n:MADE[id]||id;
function espScore(e,order,notes){if(!e)return 0;if(e.used){notes.push('الشوت من قرص بن مستعمل، طلع مويّ.');return .05}
 const dbl=(order.shots||2)>1,td=dbl?18:10,ratio=e.yield/Math.max(1,e.dose);
 const sR=bell(ratio,1.7,2.5,.8),sT=bell(e.time,23,35,10),sD=bell(e.dose,td-1.5,td+1.5,3),ch=1-e.chan;
 if(e.time<21||ratio>2.8)notes.push('الإسبريسو حامض وخفيف (الاستخلاص ناقص). نعّم الطحن.');else if(e.time>37)notes.push('الإسبريسو مر (الاستخلاص زايد). خشّن الطحن.');
 if(ratio<1.45)notes.push('الشوت ثقيل ومركّز مرّة.');if(e.chan>.45)notes.push('الماي شق طريق في البن: وزّع واكبس مستوي.');if(e.dirty)notes.push('رأس المكينة كان يبي تنظيف.');
 return clamp((.45*sT+.3*sR+.1*sD+.15*ch)*(.5+.5*sT)-(e.dirty?.04:0),0,1)}
function milkScore(cup,r,notes){const b=cup.box,m=b.d.milk,mg=b.milk();if(mg<1)return 0;const ff=b.foam/mg,[lo,hi]=r.t.foam;
 const sF=bell(ff,lo,hi,.12),sX=clamp(.45+.55*(m?m.silk:0)-.5*(m?m.coarse:0),0,1),T=m?m.maxT:b.T,sT=bell(T,54,66,10)*(m&&m.scorch?.55:1);
 if(ff>hi+.06)notes.push('الرغوة كثيرة.');else if(ff<lo-.04)notes.push('الرغوة قليلة.');if(T<48)notes.push('الحليب ما انسخن كفاية.');if(m&&m.scorch)notes.push('الحليب انحرق (فوق ٧٠°).');if(m&&m.coarse>.4)notes.push('في الرغوة فقاعات كبيرة.');
 return(.4*sF+.3*sX+.3*sT)*(m&&m.scorch?.7:1)}
function v60Score(br,b,notes){if(!br||!br.out)return 0;let tds=br.dose*br.ey/br.out;const w=b.amt('water'),bw=b.amt('brew');if(w>bw*.05)tds*=bw/(bw+w);
 const sE=bell(br.ey,18,22,3),sD=bell(tds,1.15,1.45,.3),sT=bell(br.time,140,215,60),sW=bell(br.temp,89,97,6);
 if(br.ey<17.5)notes.push('القهوة حامضة وناقصة.');else if(br.ey>23)notes.push('القهوة مرّة.');if(tds<1.1)notes.push('القهوة خفيفة.');else if(tds>1.55)notes.push('القهوة ثقيلة.');
 if(!br.rinsed)notes.push('فيها طعم ورق (ما انغسل الفلتر).');if(!br.paper)notes.push('بدون ورقة فلتر، البن نزل في القهوة!');if(!br.bloomed)notes.push('ما انتظرت التحميص (البلوم).');if(br.bypass>.25)notes.push('الماي انصب على الورق كثير.');
 if(w>bw*.1)notes.push('فيها ماي زايد (ماي الغسيل؟).');
 return clamp(.3*sE+.35*sD+.2*sT+.15*sW-(br.rinsed?0:.06)-(br.paper?0:.4),0,1)}
function chaiScore(c,r,cup,notes){if(!c)return 0;const t=r.t;const sS=bell(c.conc,t.conc[0],t.conc[1],1.4),sM=bell(c.milkR,t.milkR[0],t.milkR[1],.15);
 let s;if(r===RECIPES.karak){const sC=bell(c.card,t.card[0],t.card[1],1),sV=bell(c.dev,t.dev[0],t.dev[1],50);s=.4*sS+.25*sM+.15*sC+.2*sV;if(c.dev<8)notes.push('الكرك ما فوّر مع الحليب كفاية.');if(c.card<.2)notes.push('ما فيه هيل.');else if(c.card>3)notes.push('الهيل قوي مرّة.')}
 else s=.75*sS+.25*sM;
 if(c.conc<t.conc[0]-.3)notes.push('الشاي خفيف.');else if(c.conc>t.conc[1]+.6)notes.push('الشاي ثقيل ومر.');if(c.milkR>t.milkR[1]+.1)notes.push('الحليب كثير.');else if(r===RECIPES.karak&&c.milkR<t.milkR[0]-.08)notes.push('الحليب قليل.');
 return clamp(s,0,1)}
function evaluate(cup,order){const b=cup.box,made=classify(cup),r=RECIPES[made],notes=[],mis=[];
 const match=order.accept.includes(made);
 if(r&&match){
  if(order.milk&&b.milk()>0){const mt=domMilk(b);if(mt!==order.milk)mis.push({major:true,t:`استخدمت ${ING[mt].n} بدال ${ING[order.milk].n}.`})}
  if(order.shots&&b.amt('espresso')>3){const s=shotsOf(b);if(s!==order.shots)mis.push({major:false,t:s>order.shots?'الإسبريسو أكثر من المطلوب.':'الإسبريسو أقل من المطلوب.'})}
  if(!r.cups.includes(cup.cupT))mis.push({major:false,t:`${CUPS[cup.cupT].n} مو الكوب المناسب لـ${r.n}.`})}
 const want=order.sugar||(r&&r.sugar)||null;
 if(want&&made!=='empty'){const sl=sugarLevel(b),o=['none','less','regular','extra'],d=Math.abs(o.indexOf(sl)-o.indexOf(want));if(d)mis.push({major:want==='none'&&d>=2||d>=2,t:`طلب ${SUG[want]}، والمشروب ${SUG[sl]}.`})}
 if(order.temp==='hot'&&b.T<45&&made!=='empty')mis.push({major:false,t:'المشروب صار بارد.'});
 const parts={};let tech=0;
 if(r){const w=r.w;if(w.esp)parts.esp=espScore(b.d.esp,order,notes);if(w.milk)parts.milk=milkScore(cup,r,notes);
  if(w.ratio)parts.ratio=r.t&&r.t.milk?bell(b.milk(),r.t.milk[0],r.t.milk[1],45):bell(b.amt('water'),r.t.water[0],r.t.water[1],60);
  if(w.v60)parts.v60=v60Score(b.d.brew,b,notes);if(w.chai)parts.chai=chaiScore(b.d.chai,r,cup,notes);
  parts.temp=bell(b.T,56,r.kind==='chai'?99:90,18);if(b.T<50)notes.push('المشروب صار فاتر.');
  let pres=1;if(b.amt('tea_leaf')>.2||b.amt('cardamom')>.3){pres-=.5;notes.push('فيه ورق شاي أو بهارات في الكوب (نسيت المصفاة؟).')}if(b.amt('grounds')>.2){pres-=.5}if(cup.over)pres-=.3;
  if(r.milk){const a=artScore(cup);pres=Math.max(0,pres-.4+.4*a);parts.art=a}parts.pres=clamp(pres,0,1);
  for(const k in w)tech+=w[k]*(parts[k]||0);tech*=100}
 else tech=made==='empty'?0:10;
 const majors=mis.filter(m=>m.major).length,minors=mis.length-majors;
 const L=['unacceptable','disappointed','neutral','satisfied','delighted'];let lv=tech>=85?4:tech>=68?3:tech>=50?2:tech>=30?1:0;
 lv=clamp(lv-majors*2-minors+(order.tolerance||0),0,4);let reaction=match?L[lv]:'wrong';if(made==='empty')reaction='unacceptable';
 const accuracy=match?clamp(100-majors*35-minors*12,0,100):0;
 const cats=[{k:'order',n:'مطابقة الطلب',v:accuracy}];
 if(parts.esp!=null)cats.push({k:'extraction',n:'استخلاص الإسبريسو',v:parts.esp*100});
 if(parts.milk!=null)cats.push({k:'milk',n:'قوام الحليب وحرارته',v:parts.milk*100});
 if(parts.ratio!=null)cats.push({k:'ratio',n:'الكميات',v:parts.ratio*100});
 if(parts.v60!=null)cats.push({k:'brew',n:'التقطير',v:parts.v60*100});
 if(parts.chai!=null)cats.push({k:'flavor',n:'توازن النكهة',v:parts.chai*100});
 if(parts.temp!=null)cats.push({k:'temp',n:'حرارة التقديم',v:parts.temp*100});
 if(parts.pres!=null)cats.push({k:'pres',n:'الشكل والتقديم',v:parts.pres*100});
 const score=Math.round(match?tech*.75+accuracy*.25:tech*.25);
 return{made,madeName:madeName(made),orderMatch:match,mismatches:mis.map(m=>m.t),tech:Math.round(tech),score,reaction,categories:cats.map(c=>({...c,v:Math.round(c.v)})),notes,temp:Math.round(b.T),drink:snapshot(cup),order}}
function artScore(cup){const A=cup.art;if(!A||!A.length)return 0;let area=0,mx=0;for(const a of A){area+=a.r*a.r;mx+=a.x*a.r*a.r}mx/=area||1;return clamp(bell(area,.05,.4,.25)*.6+(1-Math.min(1,Math.abs(mx)*2.5))*.4,0,1)}
function snapshot(cup){const b=new Box(cup.box.cap);b.m=Object.assign({},cup.box.m);b.T=cup.box.T;b.foam=cup.box.foam;b.d=JSON.parse(JSON.stringify(cup.box.d));return{kind:'cup',cupT:cup.cupT,w:cup.w,h:cup.h,box:b,art:cup.art.map(a=>({...a})),cuts:cup.cuts.slice(),n:cup.n}}

// ───────────────────────── events & reusable hooks ─────────────────────────
const LS={};
function emit(e,d){(LS[e]||[]).forEach(f=>{try{f(d,ORDER)}catch(x){console.error(x)}});if(ORDER&&ORDER.chatter)for(const c of ORDER.chatter){if(c.on===e&&!c.done&&(!c.when||c.when(d))){c.done=true;if(host.say)host.say(c.who||ORDER.customer,c.text,'',c.face)}}}
const once={};function warn(k,msg,quietSound){if(W.toasted[k])return;W.toasted[k]=1;toast(msg);emit('mistake',{id:k})}

// ───────────────────────── input ─────────────────────────
let cv,X,root,ui={};
// game area inside the canvas element (accounts for any CSS letterboxing), in CSS pixels
function viewRect(){const r=cv.getBoundingClientRect(),k=Math.min(r.width/GW,r.height/GH),w=GW*k,h=GH*k;return{left:r.left+(r.width-w)/2,top:r.top+(r.height-h)/2,width:w,height:h,k}}
function toGrid(e){const v=viewRect();return{x:(e.clientX-v.left)/v.width*GW,y:(e.clientY-v.top)/v.height*GH}}
function fitCanvas(){const st=cv.parentElement;if(!st)return;const W_=st.clientWidth,H_=st.clientHeight;if(!W_||!H_)return;const k=Math.min(W_/GW,H_/GH);cv.style.width=Math.floor(GW*k)+'px';cv.style.height=Math.floor(GH*k)+'px'}
// visual bounds of each object relative to its anchor (bottom-centre): [left, right, top, bottom]
function bounds(o){const w=o.w/2,h=o.h;switch(o.kind){
 case'cup':{const sauc=o.cupT==='esp'||o.cupT==='small'||o.cupT==='latte';return[-w-(sauc?2:0),w+(o.cupT==='karak'||o.cupT==='glass'?(sauc?2:0):2.5),-h-.5,sauc?1.5:0]}
 case'jar':return[-6.5,6.5,-22.5,0];case'doser':return[-4,6,-7-Math.min(4,o.box.mass/18*2),0];
 case'pf':{const g=o.box.amt('grounds');const hx=o.slot==='group'?lerp(-4,6,o.lock)+9:15;return[-6,hx,-4-(g>.1?4.5:0),1.5]}
 case'tamper':return[-4,4,-11,0];case'wdt':return[-1.5,1.5,-11,0];case'towel':return[-6,6,-3,0];
 case'pitcher':return[-9,9,-h-1.5,0];case'carton':return[-5,5,-23,0];case'kettle':return[-18,11,-15.5,0];
 case'server':return[-8,9,-15,0];case'dripper':return[-8,10,-12,0];case'jug':return[-8,8.5,-19,0];case'can':return[-4.5,4.5,-12.5,0];
 case'pan':return[-12.5,22,-10.5-(o.tx&&o.tx.rise>.05?o.tx.rise*6:0),0];case'stir':return[-1.6,1.6,-16,0];case'strainer':return[-12,6,-2.5,.5];
 default:return[-w,w,-h,0]}}
// hit area = drawn bounds, made at least 5 units across so thin tools are still easy to grab
function objRect(o){const p=pos(o),[l,r,t,b]=bounds(o);let x=p.x+l,y=p.y+t,w=r-l,h=b-t;if(w<5){x-=(5-w)/2;w=5}if(h<5){y-=(5-h)/2;h=5}return{x,y,w,h}}
const inR=(x,y,r)=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h;
function drawOrder(){const vis=W.objs.filter(o=>o!==hand.o&&visible(o)&&!parentOf(o)).sort((a,b)=>pos(a).y-pos(b).y);const out=[];for(const o of vis){out.push(o);for(const c of kids(o))if(c!==hand.o)out.push(c)}return out}
function hit(x,y){const L=drawOrder();for(let i=L.length-1;i>=0;i--){const o=L[i];if(inR(x,y,objRect(o)))return{type:'obj',o}}
 for(const c of CTRLS)if(c.st===cur&&inR(x,y,c))return{type:'ctrl',c};return null}
// where a held container can pour into o: the column right above its opening (plus the object itself)
function pourRect(o){const p=pos(o),[l,r]=bounds(o),w=Math.max(o.w,8);return{x:p.x-w/2-1.5,y:p.y-o.h-30,w:w+3,h:o.h+30}}
function slotRect(s){const p=slotPos(s);return{x:p.x-s.w/2-1.5,y:p.y-20,w:s.w+3,h:23}}
// what the held object would do at the pointer: place in a slot, pour into something, or use a tool
function aim(){const H=hand.o;return{x:ptr.x+(hand.off?hand.off.x:0),y:ptr.y+(hand.off?hand.off.y:0)-(H?H.h/2:0)}}
function target(){const H=hand.o;if(!H)return null;const a=aim(),x=a.x,y=a.y,k=K[H.kind];
 if(k.tool)return toolTarget(H,x,y);
 const vis=W.objs.filter(o=>o!==H&&visible(o)&&!isDesc(o,H));
 // object-owned slots first (dripper onto server, strainer onto cup)
 for(const o of vis)if(o.top){const s=W.slots[o.top];if(!s.occ&&s.acc(H)&&inR(x,y,slotRect(s)))return{type:'slot',s}}
 // pour targets
 const pr=[];for(const o of vis)if(o.box&&!(o.top&&W.slots[o.top].occ&&W.slots[o.top].occ.kind==='dripper')&&inR(x,y,pourRect(o))&&canPour(H,{o}))pr.push(o);
 if(pr.length){pr.sort((a,b)=>Math.abs(pos(a).x-x)-Math.abs(pos(b).x-x));return{type:'pour',o:pr[0]}}
 for(const c of CTRLS)if(c.st===cur&&c.recv&&inR(x,y,{x:c.x-2,y:c.y-24,w:c.w+4,h:c.h+24})&&canPour(H,{c}))return{type:'pour',c};
 for(const id in W.slots){const s=W.slots[id];if(s.par||s.occ||!(s.st===cur||s.st==='*')||!s.acc(H))continue;if(inR(x,y,slotRect(s)))return{type:'slot',s}}
 if(y>112){const sp=freeSpot(H,cur,{x,y:Math.max(y,140)});if(sp)return{type:'slot',s:W.slots[sp],loose:true}}
 return null}
function toolTarget(H,x0,y0){const kind=H.kind,x=ptr.x,y=ptr.y;
 if(kind==='tamper'||kind==='wdt'){const pf=W.slots.mat.occ;if(pf&&cur==='esp'&&inR(x,y,{x:170,y:118,w:24,h:36})){if(pf.box.amt('grounds')<1)return{type:'bad',msg:'البورتافلتر فاضي.'};return{type:'tool',act:kind,pf}}}
 if(kind==='towel'){for(const c of CTRLS)if(c.st===cur&&c.towel&&inR(x,y,c))return{type:'tool',act:'towel',c};const sp=W.spills.find(s=>s.st===cur&&Math.abs(s.x-x)<10&&Math.abs(s.y-y)<6);if(sp)return{type:'tool',act:'wipe',sp}}
 if(kind==='stir'){for(const o of W.objs)if(visible(o)&&(o.kind==='pan'||o.kind==='cup'||o.kind==='pitcher')&&o.box.liq>1&&inR(x,y,pourRect(o)))return{type:'tool',act:'stir',o}}
 if(kind==='spoon'){for(const o of W.objs)if(visible(o)&&['pan','cup','pitcher','server'].includes(o.kind)&&inR(x,y,pourRect(o)))return{type:'tool',act:'spoon',o};const c=CTRLS.find(c=>c.st===cur&&c.spoon===H.ing&&inR(x,y,c));if(c)return{type:'tool',act:'back',c}}
 if(kind==='paper'){const d=W.objs.find(o=>o.kind==='dripper'&&visible(o)&&inR(x,y,objRect(o)));if(d)return d.paper?{type:'bad',msg:'فيه ورقة أصلاً.'}:{type:'tool',act:'paper',d};const c=ctrl('filters');if(cur==='v60'&&inR(x,y,c))return{type:'tool',act:'back',c}}
 const home=homeSlot(H);if(home&&!home.occ&&(home.st===cur)&&inR(x,y,slotRect(home)))return{type:'slot',s:home};
 return null}
const homeSlot=H=>({tamper:'h_tamper',wdt:'h_wdt',stir:'h_stir'})[H.kind]?W.slots[({tamper:'h_tamper',wdt:'h_wdt',stir:'h_stir'})[H.kind]]:H.kind==='towel'?W.slots[H.id==='towel1'?'h_towel1':'h_towel2']:null;
function pickUp(o){if(o.slot==='group'&&o.lock>0){if(W.fx.m.on){toast('وقّف الاستخلاص أول.');return}o.lockDir=-1;SFX.click();return}
 if(o.slot==='pass'&&false)return;const p0=pos(o);hand.o=o;hand.from=o.slot;hand.off=K[o.kind].tool?{x:0,y:o.h/2}:{x:clamp(p0.x-ptr.x,-o.w,o.w),y:clamp(p0.y-ptr.y,0,o.h+4)};hand.p={x:p0.x,y:p0.y};hand.lift=0;put(o,null);hand.a=0;
 if(o.kind==='cup'||o.kind==='pitcher'||o.kind==='pan')SFX.thud(.05);emit('equipment',{id:o.id,act:'pick'});ptr.pv=null}
function placeHeld(s,slow){const H=hand.o;if(!H)return;stopPour();const from={x:hand.p.x,y:hand.p.y};put(H,s.id);H.tw={x:from.x,y:from.y,t:0,d:slow?.2:.11};hand.o=null;hand.tool=null;hand.off=null;
 if(H.kind==='cup')SFX[H.cupT==='glass'?'glass':'cup']();else if(H.kind==='pf'&&s.id==='group'){H.lock=0;H.lockDir=0;SFX.clink(.6);toast('اضغط على البورتافلتر عشان يلف ويقفل.',true)}else if(['pitcher','pan','kettle','server','doser'].includes(H.kind))SFX.clink(H.kind==='pan'?.5:.8);else SFX.thud(.08);
 if(H.kind==='pitcher'&&s.id!=='wand'&&H.box.foam>0){H.coarse*=.55;SFX.thud(.12)}
 if(s.id==='wand'){W.fx.st.up=4;W.fx.st.ox=0}
 if(s.id==='cupEsp')W.fx.sc.cupEsp=massOn('cupEsp');
 if(H.kind==='dripper'&&!H.paper)toast('القمع ما فيه ورقة فلتر.',true);
 emit('equipment',{id:H.id,act:'place',slot:s.id})}
function returnHeld(){const H=hand.o;if(!H)return;stopPour();if(['spoon','paper'].includes(H.kind)){hand.o=null;return}
 let s=hand.from&&W.slots[hand.from]&&!W.slots[hand.from].occ?W.slots[hand.from]:null;if(!s){const h=homeSlot(H);if(h&&!h.occ)s=h}
 if(!s){const sp=freeSpot(H,cur,ptr)||STATIONS.map(t=>freeSpot(H,t.id)).find(Boolean);s=sp?W.slots[sp]:null}if(s)placeHeld(s,true)}
function useTool(tg){const H=hand.o;
 if(tg.act==='towel'){tg.c.towel();emit('equipment',{id:tg.c.id,act:'clean'})}
 else if(tg.act==='wipe'){W.spills.splice(W.spills.indexOf(tg.sp),1);SFX.wipe()}
 else if(tg.act==='spoon'){const amt=SPOON[H.ing].g;const o=tg.o;if(o.kind==='pan'||o.kind==='cup'||o.kind==='pitcher'||o.kind==='server'){o.box.add(H.ing,amt);SFX.grain(1);if(H.ing==='sugar')SFX.clink(1.2)}hand.o=null;emit('ingredient',{ing:H.ing,g:amt,to:o.id});W.flags['add_'+H.ing]=(W.flags['add_'+H.ing]||0)+amt}
 else if(tg.act==='back'){hand.o=null;SFX.tick()}
 else if(tg.act==='paper'){tg.d.paper=true;tg.d.rinsed=false;hand.o=null;SFX.paper()}
 else if(tg.act==='wdt'&&cfg.simple){const pf=tg.pf;pf.gd&&(pf.gd.even=Math.min(1,pf.gd.even+.3));if(pf.tamped){pf.tamped=false;pf.tampC=0}SFX.grain(1)}}
function toolDown(tg){const H=hand.o;
 if(tg.act==='tamp'||tg.act==='tamper'){const pf=tg.pf;const off=Math.abs(ptr.x-pos(pf).x);hand.tool={t:'tamp',pf,lv:cfg.simple?1:clamp(1-Math.pow(off/7,1.3),0,1)};if(pf.tampC>.3)pf.level=Math.min(pf.level,hand.tool.lv);else pf.level=hand.tool.lv;SFX.tamp();return true}
 if(tg.act==='wdt'&&!cfg.simple){hand.tool={t:'wdt',pf:tg.pf};return true}
 if(tg.act==='stir'){hand.tool={t:'stir',o:tg.o,dist:0};return true}
 return false}
function toolMove(dx,dy){const t=hand.tool;if(!t)return;const d=Math.hypot(dx,dy);
 if(t.t==='wdt'){const pf=t.pf;if(pf.gd){pf.gd.even=Math.min(1,pf.gd.even+d*.012)}if(pf.tamped||pf.tampC>.2){pf.tamped=false;pf.tampC=0;toast('خرّبت الكبس، اكبسه من جديد.',true)}if(Math.random()<d*.2)SFX.grain(.7)}
 if(t.t==='stir'){t.dist+=d;const o=t.o;if(o.kind==='pan')o.tx.rise=Math.max(0,o.tx.rise-d*.012);if(t.dist>12){t.dist=0;SFX.clink(1.3);W.flags.stirred=true}}}
function toolUp(){const t=hand.tool;if(!t)return;if(t.t==='tamp'){const pf=t.pf;pf.tamped=pf.tampC>=.45;if(pf.tamped){emit('step',{id:'tamp',level:pf.level,c:pf.tampC});if(pf.level<.7)toast('الكبس طلع مايل شوي. خلّ المكبس بالنص.',true)}}hand.tool=null}
function onDown(e){if(!active)return;e.preventDefault();if(camMoving()||anim)return;try{cv.setPointerCapture(e.pointerId)}catch(_){}
 const g=toGrid(e);ptr.x=g.x;ptr.y=g.y;ptr.down=true;ptr.sx=g.x;ptr.sy=g.y;ptr.t0=performance.now();ptr.moved=0;ptr.drag=false;ptr.dwell=0;ptr.lx=g.x;ptr.ly=g.y;
 if(paused())return;
 if(e.button===2){returnHeld();ptr.down=false;return}
 if(hand.pour&&cfg.simple){stopPour();ptr.on={consumed:1};return}
 if(hand.o){const tg=target();ptr.on={held:1,tg};if(tg&&tg.type==='pour'){startPour(tg);ptr.on.poured=1}else if(tg&&tg.type==='tool'&&toolDown(tg))ptr.on.toolActive=1;return}
 const h=hit(g.x,g.y);ptr.on=h||{none:1};
 if(h&&h.type==='obj'&&h.o.slot==='wand')ptr.on.wand={up:W.fx.st.up,ox:W.fx.st.ox};
 if(h&&h.type==='ctrl'&&h.c.drag)ptr.on.cdrag=0}
function onMove(e){if(!active)return;const g=toGrid(e),dx=g.x-ptr.x,dy=g.y-ptr.y;ptr.x=g.x;ptr.y=g.y;ptr.in=true;ptr.moved+=Math.hypot(dx,dy);
 if(hand.o&&!hand.pour&&hand.o.kind==='pitcher'&&hand.o.box.foam>0&&Math.hypot(dx,dy)>.4){const v={x:dx,y:dy};if(ptr.pv){const cr=(ptr.pv.x*v.y-ptr.pv.y*v.x)/(Math.hypot(ptr.pv.x,ptr.pv.y)*Math.hypot(v.x,v.y)+1e-6);if(Math.abs(cr)>.25){const H=hand.o;H.silk=Math.min(1,H.silk+.006);H.coarse*=.997;if(Math.random()<.04)SFX.swish()}}ptr.pv=v}
 if(!ptr.down||paused())return;
 const on=ptr.on||{};
 if(hand.tool){toolMove(dx,dy);return}
 if(on.wand&&W.slots.wand.occ){const s=W.fx.st;s.up=clamp(on.wand.up-(g.y-ptr.sy),0,16);s.ox=clamp(on.wand.ox+(g.x-ptr.sx)*.5,-5,5);if(ptr.moved>2)ptr.drag=true;return}
 if(on.type==='ctrl'&&on.c.drag){on.cdrag+=dx;if(Math.abs(on.cdrag)>=1){on.c.drag(on.cdrag);on.cdrag=0;ptr.drag=true}return}
 if(on.type==='obj'&&!hand.o&&ptr.moved>1.8){pickUp(on.o);if(hand.o){ptr.drag=true;ptr.on={held:1,dragged:1}}}}
function onUp(e){if(!active)return;const quick=ptr.moved<2&&performance.now()-ptr.t0<600;ptr.down=false;const on=ptr.on||{};ptr.on=null;if(paused())return;
 if(on.consumed)return;
 if(hand.tool){toolUp();return}
 if(hand.pour){if(!cfg.simple)stopPour();return}
 if(on.poured)return;
 if(on.type==='ctrl'){if(quick)clickCtrl(on.c);return}
 if(on.type==='obj'){if(on.wand&&ptr.drag)return;if(quick)clickObj(on.o);return}
 if(on.held&&hand.o){const tg=target();
  if(tg&&tg.type==='slot'){placeHeld(tg.s);return}
  if(tg&&tg.type==='tool'){useTool(tg);return}
  if(tg&&tg.type==='bad'){toast(tg.msg,true);return}
  if(quick&&hand.o.kind==='cup'){const c=hit(ptr.x,ptr.y);if(c&&c.type==='ctrl'&&c.c.cupStack===hand.o.cupT&&hand.o.box.empty){removeObj(hand.o);hand.o=null;SFX.cup();return}}
  if(on.dragged&&(!tg||tg.type!=='pour'))returnHeld()}}
function clickObj(o){if(o.slot==='group'&&o.lock<1&&o.lockDir!==-1&&o.lock===0&&!o.justLocked){o.lockDir=1;SFX.click();return}pickUp(o)}
function clickCtrl(c){if(c.cupStack){const n=W.objs.filter(o=>o.kind==='cup').length;if(n>=7){toast('فيه أكواب كثير. رجّع كوب فاضي للرف أو كبّه في المغسلة.');return}const cup=mkCup(c.cupStack,null);hand.o=cup;hand.from=null;hand.off={x:0,y:cup.h/2};hand.p={x:ptr.x,y:ptr.y};hand.lift=0;SFX.cup();return}
 if(c.spoon){hand.o={id:'spoon',kind:'spoon',n:SPOON[c.spoon].n,w:8,h:3,ing:c.spoon,tare:0};hand.from=null;hand.off=null;hand.p={x:ptr.x,y:ptr.y};SFX.tick();return}
 if(c.id==='filters'){hand.o={id:'paper',kind:'paper',n:'ورقة فلتر',w:10,h:8,tare:0};hand.p={x:ptr.x,y:ptr.y};SFX.paper();return}
 if(c.click)c.click()}
function endPress(){if(hand.pour)stopPour();if(hand.tool)toolUp();if(ptr.down&&ptr.on&&ptr.on.dragged&&hand.o)returnHeld();ptr.down=false;ptr.on=null}
function onWheel(e){if(!active||paused())return;const g=toGrid(e);const d=e.deltaY>0?-1:1;
 if(W.slots.wand.occ&&cur==='milk'&&inR(g.x,g.y,objRect(W.slots.wand.occ))){e.preventDefault();W.fx.st.up=clamp(W.fx.st.up+d*.5,0,16);return}
 const h=hit(g.x,g.y);if(h&&h.type==='ctrl'&&h.c.wheel){e.preventDefault();h.c.wheel(d);return}
 if(hand.o&&K[hand.o.kind].pour){e.preventDefault();hand.speed=clamp((hand.speed||1)+d*.25,.25,1.75);toast('سرعة الصب: '+fmt(hand.speed*100)+'٪',true)}}
function onKey(e){if(!active||modal||e.target&&/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
 if(e.key==='Escape'){if(hand.o){returnHeld();e.preventDefault()}return}
 const n=+e.key;if(n>=1&&n<=4&&!holdN){go(STATIONS[n-1].id);return}
 if(cur==='milk'&&W.slots.wand.occ&&/^Arrow/.test(e.key)){const s=W.fx.st;if(e.key==='ArrowUp')s.up=clamp(s.up+.5,0,16);if(e.key==='ArrowDown')s.up=clamp(s.up-.5,0,16);if(e.key==='ArrowLeft')s.ox=clamp(s.ox-.5,-5,5);if(e.key==='ArrowRight')s.ox=clamp(s.ox+.5,-5,5);e.preventDefault()}}

// ───────────────────────── drawing ─────────────────────────
let cx=null;
const R=(x,y,w,h,c)=>{cx.fillStyle=c;cx.fillRect(Math.round(x*2)/2,Math.round(y*2)/2,Math.round(w*2)/2,Math.round(h*2)/2)};
const C={wall:'#1f140d',panel:'#2a1a10',panelL:'#33211a',tile:'#2e2019',tileL:'#3a2a20',shelf:'#6a4126',shelfD:'#3e2414',wood:'#6b4128',woodL:'#80502f',woodD:'#55331f',edge:'#33200f',
 steel:'#a9b1b8',steelL:'#dde3e8',steelD:'#6c757d',steelK:'#3f454c',dark:'#26292e',darkL:'#3a3f46',copper:'#bd7a3e',copperL:'#e2a066',cer:'#efe8dc',cerD:'#c9bfae',skin:'#c68b5e',skinD:'#9c6842',sleeve:'#2b2c36',sleeveL:'#3c3e4b',lcdBg:'#13211a',lcd:'#a6f08f',amber:'#ffb35c'};
const FONT={'0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001111001111','4':'101101111001001','5':'111100111001111','6':'111100111101111','7':'111001001001001','8':'111101111101111','9':'111101111001111','.':'000000000000010','-':'000000111000000',':':'000010000010000',' ':'000000000000000','°':'010101010000000','g':'000011101011110','s':'000011110001110','c':'000011100100011'};
function digits(str,x,y,col,s=.5){str=String(str);let i=0;for(const ch of str){const f=FONT[ch]||FONT[' '];for(let j=0;j<15;j++)if(f[j]==='1')R(x+(i*4+j%3)*s,y+(j/3|0)*s,s,s,col);i++}}
const dW=(str,s=.5)=>String(str).length*4*s;
function txt(str,x,y,size,col,align='center',bold){cx.save();cx.font=`${bold?700:500} ${size}px Tajawal, sans-serif`;cx.fillStyle=col;cx.textAlign=align;cx.textBaseline='middle';cx.direction='rtl';cx.fillText(str,x,y);cx.restore()}
function ell(x,y,rx,ry,col){cx.fillStyle=col;cx.beginPath();cx.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,7);cx.fill()}
function glow(x,y,r,col,a){const g=cx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,`rgba(${col},${a})`);g.addColorStop(1,`rgba(${col},0)`);cx.fillStyle=g;cx.fillRect(x-r,y-r,r*2,r*2)}
// static backgrounds are cached per station
const BGC={};
function bgCanvas(st){if(BGC[st])return BGC[st];const c=document.createElement('canvas');c.width=GW*PX;c.height=GH*PX;const k=c.getContext('2d');k.imageSmoothingEnabled=false;k.setTransform(PX,0,0,PX,0,0);const save=cx;cx=k;drawBG(st);cx=save;BGC[st]=c;return c}
function seeded(n){let a=n*9301+49297;return()=>{a=(a*9301+49297)%233280;return a/233280}}
function drawBG(st){const rr=seeded(st.length*31+st.charCodeAt(0));
 R(0,0,GW,112,C.wall);
 for(let x=0;x<GW;x+=22){R(x,0,21,60,C.panel);R(x,0,1,60,C.panelL)}
 for(let y=62;y<112;y+=6){const off=(y/6|0)%2?6:0;for(let x=-off;x<GW;x+=12){R(x+.5,y+.5,11,5,C.tile);R(x+.5,y+.5,11,.5,C.tileL)}}
 R(0,60,GW,2,C.shelfD);
 R(0,32,GW,3,C.shelf);R(0,35,GW,1,C.shelfD);for(let x=10;x<GW;x+=60){R(x,35,2,5,C.shelfD)}
 // shelf décor (jars, plants, books) per station
 const dec={esp:[[176,'jar'],[196,'book'],[214,'plant']],milk:[[110,'book'],[140,'jar'],[180,'plant'],[230,'jar']],v60:[[60,'plant'],[130,'jar'],[160,'jar'],[200,'book'],[240,'plant']],stove:[[40,'book'],[80,'plant'],[130,'jar'],[180,'jar'],[230,'book']]}[st]||[];
 for(const [x,t] of dec){if(t==='jar'){R(x,22,8,10,'rgba(200,220,230,.18)');R(x+1,26,6,6,'#5a3a22');R(x,21,8,2,C.woodD)}if(t==='book'){['#6b2f2a','#2f4a5e','#7a6a3a','#3e5a3a'].forEach((c,i)=>R(x+i*3,18+i%2*2,3,14-i%2*2,c))}if(t==='plant'){R(x+1,26,8,6,'#8a4a2a');R(x+2,20,2,6,'#4f7a3a');R(x+5,17,2,9,'#5f8a44');R(x+7,21,2,5,'#4f7a3a')}}
 // hanging tools
 if(st==='stove'||st==='milk'){R(0,44,GW,1,'#555');for(let x=200;x<240;x+=12){R(x+2,44,1,4,'#777');R(x,48,5,8,C.steelD)}}
 // counter
 R(0,112,GW,80,C.wood);R(0,112,GW,2,C.woodL);for(const y of [124,140,158,176])R(0,y,GW,.5,C.woodD);
 for(let i=0;i<40;i++){const x=rr()*GW,y=116+rr()*70;R(x,y,rr()*14+4,.5,'rgba(60,30,15,.35)')}
 for(let i=0;i<4;i++){cx.globalAlpha=.18;ell(20+rr()*300,130+rr()*50,3+rr()*3,1+rr(),'#2a140a');cx.globalAlpha=1}
 R(0,189,GW,3,C.edge);R(0,189,GW,.5,'#4b2c18');
 // pass tray (serving spot), same on every station
 R(9,184,38,3,'#8a5530');R(9,184,38,.6,'#b47a48');R(8,183,1.5,4.5,'#5a3520');R(46.5,183,1.5,4.5,'#5a3520');R(9,187,38,.6,'#3a2010');
 txt('صينية التقديم',28,189.6,3.2,'#ffd9a8','center',true)}
// warm light & vignette overlay
let OVL=null;function overlay(){if(OVL)return OVL;const c=document.createElement('canvas');c.width=GW;c.height=GH;const k=c.getContext('2d');let g=k.createRadialGradient(GW*.55,-20,10,GW*.55,-20,240);g.addColorStop(0,'rgba(255,180,100,.18)');g.addColorStop(1,'rgba(255,180,100,0)');k.fillStyle=g;k.fillRect(0,0,GW,GH);
 g=k.createRadialGradient(GW/2,GH/2,GH*.45,GW/2,GH/2,GW*.75);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,.45)');k.fillStyle=g;k.fillRect(0,0,GW,GH);return OVL=c}

// ---------- fixtures ----------
function drawScale(x,y,sid){R(x-12,y,24,1.5,C.steelL);R(x-12,y+1.5,24,.5,C.steelD);R(x-13,y+2,26,5,C.dark);R(x-13,y+2,26,.5,C.darkL);R(x-9,y+3,11,3,C.lcdBg);
 const v=scaleRead(sid);digits((Math.abs(v)<.05?0:v).toFixed(1),x-8.5,y+3.4,C.lcd,.5);R(x+4,y+3.5,4,2,'#5a5f66');txt('صفر',x+6,y+4.6,1.8,'#e8e8e8')}
function drawGrinder(){const g=W.fx.gr,x=141;
 const fillB=clamp(g.box.mass/300,0,1),bh=fillB*20;
 for(let i=0;i<20;i++){const w=lerp(22,10,i/20);R(x-w/2,30+i,w,1,'rgba(200,225,240,.16)')}
 for(let i=0;i<Math.ceil(bh);i++){const yy=50-i-1,w=lerp(10,22,i/20);for(let j=0;j<w;j+=2)R(x-w/2+j+(i%2),yy,1.5,1,(i+j)%3?'#3b2213':'#5a3520')}
 R(x-11,30,1,20,'rgba(230,245,255,.25)');R(x-12,28,24,2,C.dark);
 R(x-4,50,8,4,C.steelD);R(x-13,54,26,52,C.dark);R(x-13,54,1.5,52,C.darkL);R(x+11.5,54,1.5,52,'#1b1d21');R(x-13,60,26,1.5,C.copper);
 R(x-8,64,16,7,C.lcdBg);digits(g.set.toFixed(g.set%1?1:0),x-7,65.5,C.lcd,.5);txt(g.set<=10?'ناعم':g.set<=15?'ناعم-وسط':g.set<=21?'وسط':'خشن',x+3.5,67.6,2.2,'#d8f5cc');
 cx.fillStyle='#16181b';cx.beginPath();cx.arc(x,81,6,0,7);cx.fill();cx.fillStyle=C.steel;cx.beginPath();cx.arc(x,81,4.6,0,7);cx.fill();
 const a=-2.4+g.set/30*4.8;R(x+Math.sin(a)*3.4-.5,81-Math.cos(a)*3.4-.5,1.2,1.2,'#c0392b');txt('ناعم',x-9,81,2,'#c9b8a0');txt('خشن',x+9,81,2,'#c9b8a0');
 R(x+4,91,8,5,g.run?'#e06a3a':'#7a2f22');R(x+4,91,8,.5,g.run?'#ffb08a':'#a04a3a');txt('طحن',x+8,98.6,2,'#c9b8a0');
 R(x-3,104,6,4,C.steelD);R(x-8,110,16,1.5,C.steelK);R(x-15,128,30,3,C.darkL);R(x-15,131,30,.5,'#111')}
function drawMachine(){const m=W.fx.m;
 R(236,18,100,4,C.steelD);R(236,18,100,1,C.steelL);for(const cx_ of [250,270,320])R(cx_,13,7,5,C.cer);
 R(236,22,100,90,C.steel);R(236,22,2,90,C.steelL);R(333,22,3,90,C.steelD);R(244,30,84,22,'#2f3338');R(244,30,84,.5,'#454b52');
 txt('المقهى',300,57.5,3.2,C.copperL,'center',true);
 cx.fillStyle='#f3efe6';cx.beginPath();cx.arc(262,40,6,0,7);cx.fill();cx.strokeStyle='#888';cx.lineWidth=.5;cx.stroke();const pa=m.on&&pfIn()?-2.2+Math.min(1,m.t/4)*3.2:-2.2;cx.strokeStyle='#c0392b';cx.lineWidth=.6;cx.beginPath();cx.moveTo(262,40);cx.lineTo(262+Math.sin(pa)*4.5,40-Math.cos(pa)*4.5);cx.stroke();txt('ضغط',262,48.5,1.8,'#bbb');
 R(282,36,12,10,m.on?C.amber:'#8a7458');R(282,36,12,1,m.on?'#ffe0b0':'#a89070');txt('قهوة',288,49,2.2,'#e8dccb');
 R(310,36,12,10,m.hw?C.amber:'#8a7458');R(310,36,12,1,m.hw?'#ffe0b0':'#a89070');txt('ماء',316,49,2.2,'#e8dccb');
 R(296,62,24,9,C.lcdBg);const tt=m.on?m.t:m.last?m.last.t:0;digits(tt.toFixed(0).padStart(2,'0')+'s',298,63.5,C.lcd,.6);
 R(254,52,16,4,C.steelL);R(256,56,12,10,C.steelD);R(256,56,1,10,C.steel);R(255,65,14,1,C.steelK);
 if(m.dirty>1)for(let i=0;i<3;i++)R(258+i*3,64,1.5,1,'#3b2414');
 R(318,60,3,6,C.steelD);R(319,66,2,38,C.steelD);R(318,103,4,2,C.steelK);
 R(244,112,36,1,'#1a1a1a');R(240,111,44,2,C.steelK);
 R(250,124,24,6,C.lcdBg);digits(scaleRead('cupEsp').toFixed(1),251,125.3,C.lcd,.5);R(268,125,5,3,'#5a5f66');txt('صفر',270.5,126.6,1.6,'#eee');
 R(244,120,36,3,C.steelK);for(let i=0;i<9;i++)R(245+i*4,120.5,2,.6,'#5c636b');
 R(240,110,6,2,'#111');R(326,110,6,2,'#111')}
function drawSteamSide(){const s=W.fx.st;R(214,18,122,4,C.steelD);R(214,22,122,90,C.steel);R(214,22,2,90,C.steelL);R(333,22,3,90,C.steelD);R(224,30,100,16,'#2f3338');
 cx.fillStyle='#2a2a2a';cx.beginPath();cx.arc(301,45,6,0,7);cx.fill();cx.fillStyle=s.on?C.amber:C.steel;cx.beginPath();cx.arc(301,45,4.5,0,7);cx.fill();R(300,40.5+(s.on?1:0),2,4,'#333');txt(s.on?'بخار: شغّال':'بخار',301,54.5,2.2,'#e8dccb');
 txt('ذراع البخار',250,51,2.2,'#c9b8a0');
 for(let i=0;i<=46;i++){const x=lerp(262,250,i/46),y=lerp(58,TIPY,i/46);R(x,y,2,1,i%9?C.steelL:C.steel)}R(261,55,4,4,C.steelD);R(249,TIPY-1,3,2,C.steelK);
 if(s.dirty>.5){R(250,96,2,1,'#f3efe6');R(251,99,1.5,1,'#f3efe6')}
 R(220,110,110,3,C.steelK)}
function drawStove(){const s=W.fx.stove;R(118,140,64,26,C.dark);R(118,140,64,.8,C.darkL);R(128,136,44,3,'#1a1a1a');for(let i=0;i<5;i++)R(130+i*9,134,1,4,'#2a2a2a');
 if(s.lvl>0){const n=2+s.lvl;for(let i=0;i<n;i++){const fx=136+i*(28/n)+Math.sin(W.t*20+i)*.4,h=1+s.lvl*.22+Math.random()*.8;R(fx,138-h,1.2,h,i%2?'#5aa0ff':'#ffb35c')}}
 if(s.mess){cx.globalAlpha=.5;ell(140,139,8,1.2,'#a07040');ell(158,140,5,1,'#a07040');cx.globalAlpha=1}
 cx.fillStyle='#111';cx.beginPath();cx.arc(150,165,6,0,7);cx.fill();cx.fillStyle='#8a8f96';cx.beginPath();cx.arc(150,165,4.5,0,7);cx.fill();const a=-2.3+s.lvl/10*4.6;R(150+Math.sin(a)*3.2-.6,165-Math.cos(a)*3.2-.6,1.4,1.4,s.lvl?'#ff6a2a':'#333');
 R(144,152,12,5,C.lcdBg);digits(String(s.lvl),148.5,153,s.lvl?'#ffb35c':'#556',.6);txt('النار',162,165,2.2,'#c9b8a0')}
function drawV60Fix(){const k=W.fx.k,ke=objById('kettle');R(23,140,22,6,C.dark);R(23,140,22,.5,C.darkL);R(23,141,6,4,k.power?'#3a7a3a':'#444');txt('⏻',26,143.4,2.4,'#ddd');R(31,141,6,4,'#555');txt('−',34,143.2,3,'#eee');R(38,141,6,4,'#555');txt('+',41,143.2,3,'#eee');
 R(18,147,30,5,C.lcdBg);const tnow=ke&&ke.slot==='kbase'?ke.box.T:0;digits(`${tnow.toFixed(0)}°`,19.5,148.3,ke&&ke.heating?'#ffb35c':C.lcd,.5);digits(`${k.set}°`,35,148.3,'#88c0ff',.5);
 // sink & faucet
 R(80,128,28,10,C.steelD);R(82,128,24,1,C.steelL);R(83,129,22,7,C.steelK);R(98,96,3,32,C.steel);R(88,94,13,3,C.steel);R(87,96,3,5,C.steelD);R(101,100,4,2,W.fx.sink.on?'#4a8ad0':'#8a8f96');
 if(W.fx.sink.on){const t=W.slots.sink.occ,stop=t?pos(t).y-t.h+(1-clamp(volOf(t)/t.box.cap,0,1))*t.h*.8:134;R(87.5,101,2,stop-101,'rgba(170,210,240,.75)')}
 // scale 3 with timer
 {const x=160,y=146,tm=W.fx.tm3;R(x-13,y,26,1.5,C.steelL);R(x-13,y+1.5,26,.5,C.steelD);R(x-18,y+2,36,7,C.dark);R(x-18,y+2,36,.5,C.darkL);
  R(x-17,y+3,5,4,tm.run?'#7a5a2a':'#555');txt('⏱',x-14.5,y+5.2,2.6,'#eee');R(x-11,y+3,11,4,C.lcdBg);const mm=Math.floor(tm.t/60),ss=Math.floor(tm.t%60);digits(`${mm}:${String(ss).padStart(2,'0')}`,x-10.5,y+3.8,tm.run?'#ffb35c':C.lcd,.5);
  R(x+1,y+3,10,4,C.lcdBg);digits(scaleRead('scale3').toFixed(0),x+1.5,y+3.8,C.lcd,.5);R(x+12,y+3,5,4,'#5a5f66');txt('صفر',x+14.5,y+5.2,1.8,'#eee')}
 // filter stack
 for(let i=0;i<4;i++){const y=132-i*1.2;for(let j=0;j<7;j++){const w=lerp(6,14,j/7);R(206-w/2,y-7+j,w,1,i===3?'#f6f2ea':'#e4ddd0')}}
 txt('ورق فلتر',206,136,2,'#c9b8a0');
 // bin
 R(302,168,26,20,'#3b3f44');R(300,166,30,3,'#4b5056');R(302,168,1.5,20,'#50565c');txt('سلة البن',315,180,2.4,'#c9c9c9')}
function drawKnock(){R(170,172,28,16,'#2b2b2b');R(170,172,28,1,'#444');R(170,175,28,1.5,'#7a7a7a');R(172,177,24,10,'#1a1a1a');txt('صندوق الطرق',184,182,2.2,'#bdbdbd')}
function drawJarFix(c,label,col,lid){R(c.x+1,c.y+2,c.w-2,c.h-2,col);R(c.x+1,c.y+2,1,c.h-2,'rgba(255,255,255,.18)');R(c.x,c.y,c.w,2.5,lid);R(c.x+2,c.y+6,c.w-4,5,'#efe6d2');txt(label,c.x+c.w/2,c.y+8.7,2.1,'#3a2a1c','center',true)}
function drawStacks(st){for(const c of CTRLS)if(c.st===st&&c.cupStack){const t=CUPS[c.cupStack],x=c.x+7;for(let i=0;i<3;i++)cupShape(c.cupStack,x,31-i*(t.h*.55),null,true);}}
function drawCtrlsDeco(st){
 if(st==='esp'){drawJarFix({x:-30,y:0,w:0,h:0},'','#000','#000')}
 if(st==='milk'){const c=ctrl('jar_sugar2');drawJarFix(c,'سكر','#f4f0e6','#9aa')}
 if(st==='stove'){drawJarFix(ctrl('jar_tea'),'شاي','#2a1a10','#b08a3a');drawJarFix(ctrl('jar_card'),'هيل','#6d8250','#3a4a2a');drawJarFix(ctrl('jar_saff'),'زعفران','#c0391b','#b08a3a');drawJarFix(ctrl('jar_sugar'),'سكر','#f4f0e6','#9aa')}}

// ---------- objects ----------
function cupShape(t,x,y,o,ghost){const sh={esp:[9,7],small:[12,9],latte:[16,11],mug:[12,13],karak:[10,12],glass:[8,11]}[t];const[w,h]=sh;const L=x-w/2,T=y-h;
 const body=t==='karak'?'#efe3cf':C.cer,shade=t==='karak'?'#cdb89a':C.cerD;
 if(t==='glass'){for(let i=0;i<h;i++){const ww=i<h*.4?lerp(w,w-2,i/(h*.4)):lerp(w-2,w,(i-h*.4)/(h*.6));R(x-ww/2,T+i,ww,1,'rgba(210,230,240,.22)')}R(x-w/2,T,.6,h,'rgba(255,255,255,.4)');R(x-w/2-1,y-.5,w+2,.8,'#c9a24a')}
 else if(t==='karak'){for(let i=0;i<h;i++){const ww=lerp(w,w-2,i/h);R(x-ww/2,T+i,ww,1,body)}R(x-w/2+.5,T+3,w-1,4,'#8a5a32');txt('كرك',x,T+5.1,2,'#f3e3c8');R(x-w/2,T,w,.6,'#fff')}
 else{R(L,T,w,h,body);R(L,T,1,h,'#fffaf0');R(L+w-1,T,1,h,shade);R(L+1,y-1,w-2,1,shade);if(t!=='mug'){R(x-w/2-2,y,w+4,1,C.cer);R(x-w/2-2,y+1,w+4,.5,shade)}
  const hy=T+2,hh=Math.max(3,h*.45);R(L+w,hy,1.5,1,body);R(L+w+1.5,hy,1,hh,body);R(L+w,hy+hh-1,1.5,1,body);if(t==='latte'||t==='mug')R(L+w,T+h*.25,.5,h*.5,shade)}
 if(ghost)return;
 // contents: opening (we look slightly down into the cup)
 const b=o.box,v=volOf(o),fill=clamp(v/b.cap,0,1),col=mixCol(b);
 if(t==='glass'){if(col&&fill>0){const lh=fill*(h-1);for(let i=0;i<lh;i++){const yy=y-1-i,rel=(yy-T)/h,ww=(rel<.4?lerp(w,w-2,rel/.4):lerp(w-2,w,(rel-.4)/.6))-1;R(x-ww/2,yy,ww,1,col)}cx.globalAlpha=.25;R(x-w/2+1,y-1-lh,1,lh,'#fff');cx.globalAlpha=1}
  leavesInCup(o,x,y-2);return}
 ell(x,T+.5,w/2-.6,1.1,'#2a1d14');
 if(col&&fill>.02){const dip=(1-fill)*1.6;ell(x,T+.9+dip*.3,(w/2-1)*(0.55+0.45*fill),.8,col);if(b.foam>2){const fr=clamp(b.foam/Math.max(20,b.milk()||40),0,1);cx.globalAlpha=.4+fr*.6;ell(x,T+.9+dip*.3,(w/2-1.2)*(0.55+0.45*fill),.6,'#f4ece0');cx.globalAlpha=1}
  if(fill>.97)R(x-w/2+1,T,w-2,.6,col)}
 if(o.over){cx.globalAlpha=.6;R(L+1,T+1,1,3,col||'#888');cx.globalAlpha=1}
 leavesInCup(o,x,T+1)}
function leavesInCup(o,x,y){const lv=o.box.amt('tea_leaf')+o.box.amt('cardamom');if(lv>.2)for(let i=0;i<Math.min(6,lv*2);i++)R(x-3+i,y+(i%2)*.5,.8,.6,'#2a180c')}
function drawObj(o,p){const x=p.x,y=p.y,b=o.box;
 switch(o.kind){
 case'cup':cupShape(o.cupT,x,y,o);break;
 case'jar':{const fill=clamp(b.mass/b.cap,0,1);R(x-6,y-20,12,20,'rgba(200,225,240,.18)');const bh=fill*17;for(let i=0;i<bh;i++)for(let j=0;j<10;j+=2)R(x-5+j+(i%2),y-1-i,1.5,1,(i+j)%3?ING[o.bean].col:'#2a170c');R(x-6,y-20,1,20,'rgba(255,255,255,.3)');R(x-6.5,y-22,13,2.5,C.woodD);R(x-6.5,y-22,13,.5,C.woodL);R(x-5,y-13,10,5,'#efe6d2');R(x-5,y-13,10,1,o.bean==='beans_dark'?'#7a2a2a':'#2a6a6a');txt(o.bean==='beans_dark'?'غامق':'فاتح',x,y-10,2.4,'#3a2a1c','center',true);break}
 case'doser':{R(x-4,y-7,8,7,C.steel);R(x-4,y-7,1,7,C.steelL);R(x+3,y-7,1,7,C.steelD);R(x+4,y-6,2,1,C.steel);R(x+5,y-6,1,4,C.steel);const m=b.mass;if(m>.2){const c=b.amt('grounds')>b.mass/2?'#4a2b17':'#3b2213',hgt=clamp(m/18*3,.5,4);ell(x,y-7,3.6,Math.min(1.4,hgt*.4),c);if(hgt>1.5)ell(x,y-7-hgt*.4,2.4,hgt*.5,c)}break}
 case'pf':{const lockA=o.slot==='group'?o.lock:1;R(x-6,y-4,12,4,C.steel);R(x-6,y-4,12,.6,C.steelL);R(x-6,y-1,12,1,C.steelD);R(x-2,y,1,1.5,C.steelD);R(x+1,y,1,1.5,C.steelD);
  const hx=o.slot==='group'?lerp(-4,6,lockA):6;R(x+hx,y-3,9,2,'#1e1e1e');R(x+hx,y-3,9,.5,'#444');
  const g=b.amt('grounds');if(g>.1){const hh=clamp(g/18*3.5,.4,5)*(1-.38*o.tampC),even=o.gd?o.gd.even:.5,tilt=(1-o.level)*2.2;
   for(let i=-5;i<5;i++){let hcol=hh;if(!o.tamped)hcol=hh*(1+(even<.8?(Math.sin(i*1.7)*(1-even)*.7):0))*(1.15-Math.abs(i)/10);hcol+=tilt*(i/5);R(x+i,y-4-hcol,1,hcol,o.used?'#2e1a0e':o.tamped?'#3e2413':'#4a2b17')}
   if(!o.tamped&&even<.75){R(x-3,y-4-hh-1,1,1,'#3a2010');R(x+2,y-4-hh-.5,1,1,'#3a2010')}}
  break}
 case'tamper':R(x-4,y-3,8,3,C.steelL);R(x-4,y-1,8,1,C.steelD);R(x-1.5,y-9,3,6,'#6b3f22');ell(x,y-9.5,2.4,1.6,'#7d4a28');break;
 case'wdt':R(x-1,y-11,2,7,'#222');R(x-1.5,y-4,3,.6,'#555');for(let i=0;i<3;i++)R(x-1+i,y-3.5,.4,3.5,'#bbb');break;
 case'towel':R(x-6,y-3,12,3,'#d5dccf');for(let i=0;i<12;i+=3)R(x-6+i,y-3,1,3,'#8aa38a');R(x-6,y-3,12,.5,'#eef2ea');break;
 case'pitcher':{R(x-6,y-o.h+1,12,o.h-1,C.steel);R(x-6,y-o.h+1,1.5,o.h-1,C.steelL);R(x+4.5,y-o.h+1,1.5,o.h-1,C.steelD);R(x-7,y-o.h,14,1,C.steelL);R(x-9,y-o.h-1,3,2,C.steel);R(x+6,y-o.h+3,1,1,C.steel);R(x+7,y-o.h+3,1.5,o.h-7,'#2a2a2a');R(x+6,y-5,1.5,1,C.steel);
  const L=b.liq,v=volOf(o),fill=clamp(v/b.cap,0,1.1);if(L>1){const col=mixCol(b)||'#fff';ell(x,y-o.h+.7,5.4,1,fill>.85?col:'#1d1a18');if(fill>.85&&b.foam>2){cx.globalAlpha=.85;ell(x,y-o.h+.6,5.2,.8,'#fbf6ee');cx.globalAlpha=1}}
  if(fill>1.0){ell(x,y-o.h-.6,6,1.4,'#fbf6ee')}
  const lines=[.25,.5,.75];for(const l of lines)R(x-5.5,y-1-(o.h-2)*l,1.5,.4,'#7c858d');break}
 case'carton':{const c=ING[o.milk].tag;R(x-5,y-19,10,19,'#f4efe6');R(x-5,y-19,1,19,'#fff');R(x+4,y-19,1,19,'#d8d2c6');R(x-5,y-13,10,6,c);txt(ING[o.milk].s.replace('حليب ',''),x,y-10,2.3,'#fff','center',true);R(x-4,y-22,8,3,'#ebe5d9');R(x-1,y-23,2,1,'#ccc');const f=clamp(b.mass/950,0,1);R(x+3.5,y-1-17*f,1,17*f,'rgba(0,0,0,.08)');break}
 case'kettle':{R(x-8,y-12,16,12,'#2a2d31');R(x-8,y-12,1.5,12,'#43474d');R(x-7,y-13,14,1,'#3a3e44');R(x-1,y-15,2,2,'#8a8f96');R(x+8,y-11,1.5,1,'#2a2d31');R(x+9.5,y-11,1.5,8,'#1e2023');R(x+8,y-4,1.5,1,'#2a2d31');
  const sp=[[-8,-4],[-10,-5],[-11,-6],[-12,-8],[-13,-10],[-14,-11.5],[-15,-12.5],[-16,-13]];for(const [dx,dy] of sp)R(x+dx,y+dy,1.5,1.5,'#33373c');R(x-17.5,y-13,2,1,'#33373c');
  if(o.heating){R(x+5,y-3,1.5,1,'#ff9a3a')}break}
 case'server':{R(x-7,y-12,14,12,'rgba(210,230,240,.22)');R(x-7,y-12,1,12,'rgba(255,255,255,.35)');R(x-5,y-15,10,3,'rgba(210,230,240,.22)');R(x-8,y-15,2,1,'rgba(220,235,245,.4)');R(x+7,y-11,2,8,'#3a2a20');
  const col=mixCol(b),f=clamp(volOf(o)/b.cap,0,1);if(col&&f>0){const lh=f*11;R(x-6.5,y-.5-lh,13,lh,col)}R(x-7,y-.5,14,.5,'rgba(255,255,255,.3)');break}
 case'dripper':{for(let i=0;i<9;i++){const w=lerp(16,7,i/9);R(x-w/2,y-10+i,w,1,i===0?'#fff':C.cer)}R(x-8,y-10,1,9,'#fffaf2');R(x+7,y-8,2.5,1,C.cer);R(x+9,y-8,1,4,C.cer);R(x-5,y-1,10,1,C.cerD);
  if(o.paper){for(let i=0;i<16;i++)R(x-8+i,y-11.5+(i%2)*.4,1,1.2,'#f7f3ea')}
  const g=b.amt('grounds'),w=b.amt('water');if(g>.3){ell(x,y-9.6,6.4,1,o.br?'#2e1a0e':'#4a2b17')}if(w>2){const lvl=clamp(w/220,0,1);ell(x,y-9.8-lvl*.6,6.6,1.1,g>.3?'rgba(90,50,20,.85)':'rgba(170,210,235,.7)')}
  if(o.br&&!o.br.checked&&W.vt-o.br.t0<40)for(let i=0;i<3;i++)R(x-3+i*2.5+Math.sin(W.t*3+i),y-10.6,1,1,'#7a4a2a');break}
 case'jug':{R(x-6,y-18,12,18,'rgba(210,230,240,.2)');R(x-6,y-18,1,18,'rgba(255,255,255,.35)');R(x-8,y-19,3,1.5,'rgba(220,235,245,.4)');R(x+6,y-16,1.5,1,'#ccd');R(x+7.5,y-16,1,11,'#bcc4cc');
  const f=clamp(b.liq/b.cap,0,1);if(f>0)R(x-5.5,y-.5-17*f,11,17*f,'rgba(160,205,230,.45)');break}
 case'can':{R(x-4.5,y-12,9,12,'#c8ccd0');R(x-4.5,y-12,9,1,'#e8ecf0');R(x-4.5,y-9,9,6,'#c0392b');txt('مبخّر',x,y-6,2.1,'#fff','center',true);R(x-1,y-12.5,2,.6,'#666');break}
 case'pan':{R(x-11,y-9,22,9,C.steel);R(x-11,y-9,1.5,9,C.steelL);R(x+9.5,y-9,1.5,9,C.steelD);R(x-12,y-10,24,1.2,C.steelL);R(x+12,y-8,10,2,'#2a2a2a');R(x-12.5,y-9.5,1.5,1,C.steelL);R(x-11,y-1,22,1,C.steelK);
  const col=panCol(o);if(col){const T=b.T;ell(x,y-9.4,10,1.3,col);if(T>70){const n=T<88?2:T<96?5:9;for(let i=0;i<n;i++){const bx=x-8+((i*37+Math.floor(W.t*(T>96?12:5)))%16);R(bx,y-10.2,T>96?1.2:.8,.8,'rgba(255,255,255,.45)')}}
   const r=o.tx.rise;if(r>.05){const h=r*6;cx.globalAlpha=.92;ell(x,y-10-h*.4,10.5,1+h*.6,mixRGB(col.startsWith('#')?col:'#d9b98a','#f6ead6',.5));cx.globalAlpha=1;if(r>.75){R(x-11,y-10,1,2+r*2,col)}}
   if(b.amt('tea_leaf')>.1)for(let i=0;i<Math.min(8,b.amt('tea_leaf'));i++)R(x-7+i*2,y-9.8+(i%2)*.5,.8,.5,'#20120a')}
  break}
 case'stir':R(x-.5,y-16,1,13,C.steelL);ell(x,y-2,1.6,2,C.steel);break;
 case'strainer':{R(x-6,y-2,12,2,C.steel);R(x-5,y-1,10,1.5,'#6f757c');for(let i=0;i<10;i+=2)R(x-5+i,y-1,1,1.5,'#8f969d');R(x-12,y-2,6,1,'#2a2a2a');const lv=b.mass;if(lv>.1)ell(x,y-2,Math.min(5,1+lv),.8,'#2a180c');break}
 case'spoon':{R(x-1,y-1,8,1,C.steelL);ell(x-2,y-.5,2.4,1.3,C.steel);ell(x-2,y-1.2,1.8,.8,ING[o.ing].col);break}
 case'paper':{for(let i=0;i<8;i++){const w=lerp(10,4,i/8);R(x-w/2,y-8+i,w,1,'#f6f2ea')}break}}}
function readouts(o,p){const b=o.box;if(!b)return;
 if(o.kind==='pitcher'&&b.liq>5&&(o.slot==='wand'||cfg.numbers)){const x=p.x+2,y=p.y-o.h;R(x,y-6,.6,7,'#ccc');cx.fillStyle='#f3efe6';cx.beginPath();cx.arc(x+.3,y-7.5,2.6,0,7);cx.fill();R(x+3,y-9,13,4,'rgba(10,18,14,.85)');digits(b.T.toFixed(0)+'°',x+3.5,y-8.4,b.T>70?'#ff7a5a':b.T>=55?C.lcd:'#88c0ff',.6)}
 if(o.kind==='pan'&&b.liq>2&&cfg.numbers){R(p.x-6,p.y+1,12,4,'rgba(10,18,14,.85)');digits(b.T.toFixed(0)+'°',p.x-5,p.y+1.6,b.T>=99?'#ffb35c':C.lcd,.6)}}
function drawHand(hx,hy){for(let i=0;i<10;i++){const t=i/9,x=lerp(hx+2,hx+28,t*t),y=lerp(hy+2,GH+6,t);R(x-3.5,y-2,7,6,i<2?C.sleeveL:C.sleeve)}R(hx-3,hy-2,6,5,C.skin);R(hx-3,hy+2,6,1,C.skinD);R(hx-3.5,hy-1,1,3,C.skin);R(hx-1,hy-2,.5,4,C.skinD);R(hx+1,hy-2,.5,4,C.skinD)}
function drawHeld(){const H=hand.o;if(!H)return;const k=K[H.kind],pr=hand.pour;const off=hand.off||{x:0,y:H.h/2};let p={x:Math.round((ptr.x+off.x)*2)/2,y:Math.round((ptr.y+off.y-(hand.lift||0))*2)/2},ang=0;
 if(hand.tool&&hand.tool.t==='tamp'){const pf=hand.tool.pf,pp=pos(pf);p={x:ptr.x,y:pp.y-4-clamp(pf.box.amt('grounds')/18*3.5,0,5)*(1-.38*pf.tampC)+.5}}
 else if(pr){const tp=pr.tg.o?pos(pr.tg.o):{x:pr.tg.c.x+pr.tg.c.w/2,y:pr.tg.c.y};const tgW=pr.tg.o?pr.tg.o.w:pr.tg.c.w,top=pr.tg.o?tp.y-pr.tg.o.h:pr.tg.c.y;
  const sx=clamp(ptr.x,tp.x-tgW/2+1,tp.x+tgW/2-1),sy=clamp(ptr.y,top-30,top-2);pr.sx=sx;pr.h=top-sy;
  ang=-(.35+pr.tilt*.75);if(H.kind==='pan')ang*=.8;const sp=k.spout||[0,-H.h];const ca=Math.cos(ang),sa=Math.sin(ang);p={x:sx-(sp[0]*ca-sp[1]*sa),y:sy-(sp[0]*sa+sp[1]*ca)};
  pr.from={x:sx,y:sy};pr.to=pourSurface(pr.tg,sx)}
 hand.p=p;cx.save();cx.translate(p.x,p.y);cx.rotate(ang);drawObj(H,{x:0,y:0});for(const c of kids(H)){cx.save();cx.translate(0,-H.h);drawObj(c,{x:0,y:0});cx.restore()}
 const hd=k.hand||[0,-H.h/2];cx.restore();const ca=Math.cos(ang),sa=Math.sin(ang);drawHand(p.x+hd[0]*ca-hd[1]*sa,p.y+hd[0]*sa+hd[1]*ca)}
function pourSurface(tg,sx){if(tg.c)return{x:sx,y:tg.c.surf||tg.c.y+4};const o=tg.o,p=pos(o),f=clamp(volOf(o)/o.box.cap,0,1);if(o.kind==='dripper')return{x:sx,y:p.y-9};return{x:sx,y:p.y-o.h+(1-f)*o.h*.8}}
function drawStreams(){const pr=hand.pour;if(pr&&pr.from&&pr.to&&pr.tilt>.12){const H=hand.o,solid=H.box.liq<.05;const w=clamp(pr.tilt*(K[H.kind].pour||20)/14,.5,2.2)*(hand.speed||1);
  if(solid){for(let i=0;i<6;i++){const t=(i/6+W.t*3)%1;R(pr.from.x+rnd(-1,1)*t,lerp(pr.from.y,pr.to.y,t),1,1,H.kind==='doser'&&H.box.amt('grounds')>0?'#4a2b17':'#3b2213')}}
  else{cx.globalAlpha=.9;R(pr.from.x-w/2,pr.from.y,w,pr.to.y-pr.from.y,pr.col||'#fff');cx.globalAlpha=.35;R(pr.from.x-w/2,pr.from.y,.5,pr.to.y-pr.from.y,'#fff');cx.globalAlpha=1;if(Math.random()<.5)W.parts.push({st:cur,x:pr.to.x+rnd(-2,2),y:pr.to.y,vx:rnd(-8,8),vy:-rnd(4,12),g:80,age:0,life:.25,col:pr.col,s:.8,kind:'drop'})}}
 // espresso streams
 const m=W.fx.m;if(cur==='esp'&&m.on){const pf=W.slots.group.occ,cup=W.slots.cupEsp.occ;const bot=cup?pos(cup).y-cup.h+(1-clamp(volOf(cup)/cup.box.cap,0,1))*cup.h*.8:121;
  if(pf&&pf.lock>=1&&m.t>(pf.box.amt('grounds')>.5?2.5:0)){const g=pf.box.amt('grounds');const col=g<.5?'rgba(170,210,240,.8)':m.t>30?'#a8703a':m.t>18?'#6a3a18':'#4a2410';const wv=m.spurt>0?rnd(-1.5,1.5):0;R(260.5+wv,77,1,bot-77,col);R(263.5,77,1,bot-77,col)}
  else{R(259,66,6,bot-66,'rgba(170,210,240,.6)')}}
 if(cur==='esp'&&m.hw){const t=W.slots.hw.occ,bot=t?pos(t).y-t.h+(1-clamp(volOf(t)/t.box.cap,0,1))*t.h*.8:121;R(319.5,105,1.5,bot-105,'rgba(170,210,240,.8)')}}
function drawParts(){for(const p of W.parts){if(p.st!==cur&&p.st!=='*')continue;const a=1-p.age/p.life;if(p.kind==='steam'){cx.globalAlpha=a*.22;ell(p.x,p.y,p.s,p.s,'#f1ebe2');cx.globalAlpha=1}else{cx.globalAlpha=a;R(p.x,p.y,p.s,p.s,p.col==='steam'?'#fff':p.col);cx.globalAlpha=1}}}
function drawSpills(st){for(const s of W.spills){if(s.st!==st)continue;const r=clamp(Math.sqrt(s.g)*1.6,1.5,10);cx.globalAlpha=s.kind==='grounds'?.9:.55;if(s.kind==='grounds'){for(let i=0;i<r*2;i++)R(s.x-r/2+((i*7)%r),s.y-.5+(i%3)*.5,1,.6,'#4a2b17')}else ell(s.x,s.y,r,r*.25,s.col);cx.globalAlpha=1}}
// inset top views: latte surface while pouring, milk vortex while steaming, coffee bed while brewing
function inset(x,y,r,fn,label){cx.save();cx.fillStyle='rgba(15,10,6,.85)';cx.beginPath();cx.arc(x,y,r+2,0,7);cx.fill();cx.strokeStyle='#a07a52';cx.lineWidth=.6;cx.stroke();cx.beginPath();cx.arc(x,y,r,0,7);cx.clip();fn();cx.restore();if(label){cx.fillStyle='rgba(15,10,6,.8)';const w=label.length*1.55+4;cx.fillRect(x-w/2,y+r+2.2,w,5);txt(label,x,y+r+4.8,3.2,'#ffe2bd','center',true)}}
function drawCupTop(o,x,y,r){const b=o.box,col=mixCol(b)||'#2a1d14';cx.fillStyle=C.cer;cx.fillRect(x-r,y-r,r*2,r*2);ell(x,y,r*.86,r*.86,col);
 if(b.amt('espresso')>0&&b.milk()<b.amt('espresso')*.6){for(let i=0;i<14;i++){const a=i*2.4,d=(i%5)/5*r*.7;R(x+Math.cos(a)*d,y+Math.sin(a)*d,1,1,'rgba(200,140,80,.5)')}}
 if(b.foam>2&&!o.art.length){const fr=clamp(b.foam/Math.max(30,b.milk()),0,1);cx.globalAlpha=.3+fr*.7;ell(x,y,r*.85*Math.sqrt(fr),r*.85*Math.sqrt(fr),'#f4ece0');cx.globalAlpha=1}
 for(const a of o.art){ell(x+a.x*r*.86,y-a.y*r*.86,a.r*r*.86+.5,a.r*r*.86+.5,'#d9c4a6');ell(x+a.x*r*.86,y-a.y*r*.86,a.r*r*.86,a.r*r*.86,'#fbf6ec')}
 for(let i=0;i+1<o.cuts.length;i+=2){const a=o.cuts[i],c=o.cuts[i+1];cx.strokeStyle=col;cx.lineWidth=.8;cx.beginPath();cx.moveTo(x+a.x*r*.86,y-a.y*r*.86);cx.lineTo(x+c.x*r*.86,y-c.y*r*.86);cx.stroke()}
 leavesTop(o,x,y,r)}
function leavesTop(o,x,y,r){const lv=o.box.amt('tea_leaf');for(let i=0;i<Math.min(20,lv*4);i++)R(x+Math.cos(i*2.1)*r*.6*((i%4)/4),y+Math.sin(i*2.1)*r*.6*((i%4)/4),1,.7,'#2a180c')}
function drawInsets(){const pr=hand.pour;
 if(pr&&pr.tg.o&&pr.tg.o.kind==='cup'&&(pr.tg.o.box.amt('espresso')>0||hand.o.kind==='pitcher')){const o=pr.tg.o,p=pos(o);const ix=clamp(p.x+34,24,GW-24),iy=clamp(p.y-58,26,GH-30);inset(ix,iy,20,()=>{drawCupTop(o,ix,iy,20);const ax=clamp((pr.sx-p.x)/(o.w/2),-1,1)*.85;ell(ix+ax*17,iy+2.6,1.4,1.4,pr.h<10?'rgba(255,255,255,.9)':'rgba(255,255,255,.35)')},pr.h<10?'قريب: رغوة فوق (رسمة)':'عالي: الحليب يغوص')}
 if(pr&&pr.tg.o&&pr.tg.o.kind==='dripper'){const o=pr.tg.o,p=pos(o),ix=clamp(p.x-36,24,GW-24),iy=clamp(p.y-56,26,GH-30);inset(ix,iy,18,()=>{cx.fillStyle='#f6f2ea';cx.fillRect(ix-18,iy-18,36,36);ell(ix,iy,13,13,o.box.amt('grounds')>.3?'#4a2b17':'#ddd');const w=o.box.amt('water');if(w>1)ell(ix,iy,13*clamp(w/120,.3,1),13*clamp(w/120,.3,1),o.box.amt('grounds')>.3?'rgba(110,60,25,.8)':'rgba(170,210,235,.6)');if(o.br&&W.vt-o.br.t0<40&&!o.br.checked)for(let i=0;i<10;i++)ell(ix+Math.cos(i*2.4)*i*.9,iy+Math.sin(i*2.4)*i*.9,.8,.8,'#7a4a2a');const off=(pr.sx-p.x)/(o.w/2);cx.strokeStyle=Math.abs(off)>.78?'#ff6a5a':'#fff';cx.lineWidth=.8;cx.beginPath();cx.arc(ix+off*15,iy,2,0,7);cx.stroke()},Math.abs((pr.sx-p.x)/(o.w/2))>.78?'انتبه: تصب على الورق':'مكان الصب')}
 const pw=W.slots.wand.occ;if(cur==='milk'&&pw&&W.fx.st.on&&pw.box.milk()>5){const p=pos(pw),ix=clamp(p.x-40,24,GW-24),iy=clamp(p.y-60,26,GH-30),z=W.fx.st.z;
  const state=z==null?'':z<-.6?'الذراع برّا الحليب!':z<0?'عند السطح: فقاعات كبيرة':z<1.3?'«تسس» تدخيل هوا':z<5.5?'الحليب يلف':'عميق: تسخين بس';
  inset(ix,iy,18,()=>{const b=pw.box;cx.fillStyle=C.steelD;cx.fillRect(ix-18,iy-18,36,36);ell(ix,iy,15,15,'#f6f1e6');const roll=z!=null&&z>=1.3&&z<5.5&&Math.abs(W.fx.st.ox)>=1.5;
   cx.strokeStyle='rgba(200,190,170,.7)';cx.lineWidth=.6;for(let i=0;i<4;i++){const a=W.t*(roll?7:1.5)+i*1.57;cx.beginPath();cx.arc(ix,iy,4+i*2.6,a,a+(roll?2.2:.6));cx.stroke()}
   const nb=Math.min(30,b.foam/2);for(let i=0;i<nb;i++){const a=i*2.3+W.t*(roll?4:.6),d=(i%7)/7*13;const s=pw.coarse>.3&&i%3===0?1.6:.6;ell(ix+Math.cos(a)*d,iy+Math.sin(a)*d,s,s,'rgba(255,255,255,.95)')}
   ell(ix+W.fx.st.ox*2.4,iy,1.4,1.4,'#555')},state)}}
// pixel-style corner brackets (subtle, no glow): hover = cream, valid target = amber, compatible spots = faint, invalid = red
function corners(r,col,len=2.5,t=.5){const x=Math.round(r.x*2)/2-.5,y=Math.round(r.y*2)/2-.5,w=Math.round(r.w*2)/2+1,h=Math.round(r.h*2)/2+1,L=Math.min(len,w/2,h/2);
 R(x,y,L,t,col);R(x,y,t,L,col);R(x+w-L,y,L,t,col);R(x+w-t,y,t,L,col);R(x,y+h-t,L,t,col);R(x,y+h-L,t,L,col);R(x+w-L,y+h-t,L,t,col);R(x+w-t,y+h-L,t,L,col)}
const busy=o=>o.kind==='pf'&&o.slot==='group'&&W.fx.m.on;
function drawHighlights(){const H=hand.o,tg=H?target():null;
 if(H&&!hand.pour&&!hand.tool){// where the held thing can go
  const vis=W.objs.filter(o=>o!==H&&visible(o)&&!isDesc(o,H));
  if(!K[H.kind].tool){for(const o of vis)if(o.box&&canPour(H,{o})&&!(o.top&&W.slots[o.top].occ&&W.slots[o.top].occ.kind==='dripper'))corners(objRect(o),'rgba(255,214,150,.28)',1.5);
   for(const c of CTRLS)if(c.st===cur&&c.recv&&canPour(H,{c}))corners(c,'rgba(255,214,150,.28)',1.5);
   for(const id in W.slots){const sl=W.slots[id];if(sl.occ||sl.spot||!(sl.st===cur||sl.st==='*'||sl.par&&visible(sl.par))||!sl.acc(H))continue;const r=slotRect(sl);corners({x:r.x,y:r.y+r.h-6,w:r.w,h:6},'rgba(255,214,150,.3)',1.5)}}}
 if(tg&&(tg.type==='slot'||tg.type==='pour'||tg.type==='tool')){let r;if(tg.type==='slot')r=slotRect(tg.s);else if(tg.type==='pour')r=tg.o?objRect(tg.o):tg.c;else r=tg.pf?objRect(tg.pf):tg.o?objRect(tg.o):tg.c?tg.c:tg.d?objRect(tg.d):tg.sp?{x:tg.sp.x-6,y:tg.sp.y-3,w:12,h:5}:null;
  if(r)corners(tg.type==='slot'&&!tg.loose?{x:r.x,y:r.y+r.h-8,w:r.w,h:8}:r,'rgba(255,190,100,.95)',2.5)}
 else if(tg&&tg.type==='bad'){const a=aim();corners({x:a.x-4,y:a.y-4,w:8,h:8},'rgba(255,110,90,.9)',2)}
 else if(!H&&ptr.in&&hoverOK()){const h=hit(ptr.x,ptr.y);if(h){const r=h.type==='obj'?objRect(h.o):h.c;corners(r,h.type==='obj'&&busy(h.o)?'rgba(255,120,100,.8)':'rgba(255,236,200,.75)',2)}}
 // guided focus: a soft pulsing bracket on the next thing to use
 if(cfg.guide==='guided'&&guideNow&&guideNow.st===cur&&!hand.pour){const a=.35+.25*Math.sin(W.t*4);for(const id of guideNow.f||[]){const r=focusRect(id);if(r)corners({x:r.x-1,y:r.y-1,w:r.w+2,h:r.h+2},`rgba(255,180,90,${a})`,3)}}}
let hoverKey=null,hoverT=0;const hoverOK=()=>true;
function focusRect(id){const o=objById(id);if(o&&visible(o)&&o!==hand.o)return objRect(o);const c=ctrl(id);if(c&&c.st===cur)return c;const s=W.slots[id];if(s&&(s.st===cur||s.st==='*'))return slotRect(s);if(id==='stack'){const k=CTRLS.find(c=>c.cupStack&&c.st===cur);return k?{x:k.x,y:k.y,w:60,h:k.h}:null}return null}
function glowRect(r,a){cx.save();cx.globalCompositeOperation='lighter';glow(r.x+r.w/2,r.y+r.h/2,Math.max(r.w,r.h)*.9,'255,180,90',a);cx.restore();cx.strokeStyle=`rgba(255,190,110,${.5+a})`;cx.setLineDash([2,1.5]);cx.lineDashOffset=-W.t*6;cx.strokeRect(r.x-1,r.y-1,r.w+2,r.h+2);cx.setLineDash([])}
function drawStation(st,ox){cx.save();cx.translate(ox,0);cx.drawImage(bgCanvas(st),0,0,GW,GH);
 drawSpills(st);
 if(st==='esp'){drawGrinder();drawMachine();drawKnock();drawScale(70,140,'scale1');R(173,150,18,2,'#1d1d1f');txt('قاعدة الكبس',182,155,2.1,'#c9b8a0')}
 if(st==='milk'){drawSteamSide();drawCtrlsDeco('milk')}
 if(st==='v60'){drawV60Fix()}
 if(st==='stove'){drawStove();drawCtrlsDeco('stove')}
 drawStacks(st);for(const c of CTRLS)if(c.st===st&&c.drain){R(c.x,c.y,c.w,c.h,C.steelD);R(c.x+1,c.y+1,c.w-2,c.h-3,C.steelK);for(let i=2;i<c.w-2;i+=2)R(c.x+i,c.y+2,.6,c.h-5,'#2a2e33');R(c.x,c.y,c.w,.5,C.steelL);txt('حوض',c.x+c.w/2,c.y+c.h+2.2,2.2,'#c9b8a0')}
 const save=cur;cur=st;const L=drawOrder();cur=save;
 for(const o of L){const p=pos(o);drawObj(o,p)}for(const o of L)readouts(o,pos(o));
 cx.restore()}
function render(){cx=X;cx.setTransform(PX,0,0,PX,0,0);cx.imageSmoothingEnabled=false;
 if(anim){const e=anim.t<.5?2*anim.t*anim.t:1-Math.pow(-2*anim.t+2,2)/2;drawStation(anim.from,-anim.dir*e*GW);drawStation(anim.to,anim.dir*(1-e)*GW)}else drawStation(cur,0);
 if(!anim){drawStreams();drawParts();drawHighlights()}
 drawHeld();if(!anim)drawInsets();
 cx.drawImage(overlay(),0,0,GW,GH);
 if(window.CAFE_DEBUG&&CAFE_DEBUG.on&&!anim)drawDebug()}
// F3 debug: hitboxes (cyan), controls (yellow), slots (green), anchors (magenta), pour zones while holding (orange)
function drawDebug(){cx.save();cx.lineWidth=.3;
 for(const o of drawOrder()){const r=objRect(o),p=pos(o);cx.strokeStyle='#0ff';cx.strokeRect(r.x,r.y,r.w,r.h);R(p.x-.5,p.y-.5,1,1,'#f0f')}
 for(const c of CTRLS)if(c.st===cur){cx.strokeStyle='#ff0';cx.strokeRect(c.x,c.y,c.w,c.h)}
 for(const id in W.slots){const s=W.slots[id];if(!(s.st===cur||s.st==='*'||s.par&&visible(s.par)))continue;const r=slotRect(s);cx.strokeStyle=s.occ?'rgba(0,255,0,.25)':'#0f0';cx.strokeRect(r.x,r.y,r.w,r.h)}
 if(hand.o){const a=aim();cx.strokeStyle='#fa0';for(const o of W.objs)if(o!==hand.o&&visible(o)&&o.box){const r=pourRect(o);cx.strokeRect(r.x,r.y,r.w,r.h)}R(a.x-.7,a.y-.7,1.4,1.4,'#f80')}
 R(ptr.x-3,ptr.y,6,.3,'#fff');R(ptr.x,ptr.y-3,.3,6,'#fff');cx.restore()}
function debugInfo(){if(!active||!W)return null;const v=viewRect(),h=hand.o?null:hit(ptr.x,ptr.y),m=W.fx.m,st=W.fx.st,cup=W.slots.pass.occ;
 return[`mouse game ${ptr.x.toFixed(1)},${ptr.y.toFixed(1)} (1 unit = ${v.k.toFixed(2)}px)  canvas ${Math.round(v.width)}x${Math.round(v.height)} @${Math.round(v.left)},${Math.round(v.top)}`,
  `camera: station=${cur}${anim?' sliding→'+anim.to:''}  view=${peeking?'peek (café)':'bar'}  moving=${camMoving()}  modal=${!!modal}  paused=${paused()}`,
  `hover: ${h?(h.type==='obj'?h.o.id:h.c.id):'—'}   held: ${hand.o?hand.o.id+(hand.pour?' (pouring)':'')+(hand.tool?' ('+hand.tool.t+')':''):'—'}`,
  `machine: ${m.on?'extracting '+m.t.toFixed(1)+'s':'idle'}  grinder=${W.fx.gr.set}${W.fx.gr.run?' running':''}  steam=${st.on?'on z='+(st.z==null?'-':st.z.toFixed(1)):'off'}  stove=${W.fx.stove.lvl}`,
  `serving tray: ${cup?cup.id+' '+classify(cup)+' '+cup.box.T.toFixed(0)+'°':'empty'}   guide: ${guideNow?guideNow.k:'—'}`]}

// ───────────────────────── guidance ─────────────────────────
let guideNow=null,guideAt=0;const guideDone={};
const anyCup=fn=>W.objs.some(o=>o.kind==='cup'&&fn(o));
const pfO=()=>objById('pf');
function espSteps(o,cups){const d=o.shots===1?10:18,y=o.shots===1?20:36,cn=CUPS[cups[0]].n;return[
 {k:'cup',t:`خذ ${cn} من الرف فوق`,st:'esp',f:['stack'],ok:()=>anyCup(c=>cups.includes(c.cupT))},
 {k:'tare',t:'حط كاسة الوزن على الميزان، واضغط «صفر»',st:'esp',f:['doser','tare1'],ok:()=>W.objs.find(x=>x.id==='doser').slot==='scale1'&&Math.abs(scaleRead('scale1'))<.6},
 {k:'dose',t:`صب البن في الكاسة لين يقرأ الميزان ${AR(d)} غ (شيل العلبة واضغط مطوّل فوق الكاسة)`,st:'esp',f:['jar_dark','jar_light','doser'],ok:()=>objById('doser').box.mass>=d*.92},
 {k:'grind',t:'اضبط المطحنة على ناعم: من ٧ إلى ١٠ (اضغط يسار العيار عشان تنعّم)',st:'esp',f:['dial'],ok:()=>W.fx.gr.set<=11},
 {k:'hopper',ms:1,t:'صب البن من الكاسة في قمع المطحنة',st:'esp',f:['doser','hopper'],ok:()=>W.fx.gr.box.mass>1},
 {k:'pfgrind',ms:1,t:'حط البورتافلتر تحت المطحنة، واضغط زر «طحن»',st:'esp',f:['pf','grindOut','grindBtn'],ok:()=>pfO().box.amt('grounds')>=d*.75&&!W.fx.gr.run},
 {k:'dist',t:'رجّع البورتافلتر لقاعدة الكبس، ووزّع البن بأداة التوزيع (اسحبها فوق البن) — اختياري',st:'esp',f:['mat','wdt'],ok:()=>pfO().gd&&pfO().gd.even>.85||pfO().tamped},
 {k:'tamp',ms:1,t:'خذ المكبس، وحطه فوق البن، واضغط مطوّل وخلّه بالنص عشان يكون مستوي',st:'esp',f:['tamper'],ok:()=>pfO().tamped},
 {k:'lock',ms:1,t:'ركّب البورتافلتر تحت رأس المكينة، واضغط عليه عشان يقفل',st:'esp',f:['pf','group'],ok:()=>!!pfIn()},
 {k:'cupin',t:'حط الكوب على الصينية اللي تحت المكينة',st:'esp',f:['cupEsp'],ok:()=>!!W.slots.cupEsp.occ},
 {k:'shot',ms:1,t:`اضغط «قهوة»، ووقّفه لما يقرأ الميزان ${AR(y)} غ (٢٥–٣٥ ثانية)`,st:'esp',f:['brewBtn'],ok:()=>W.flags.shot&&!W.fx.m.on}]}
function milkSteps(o,r){const ml=Math.round((r.t.milk[0]+r.t.milk[1])/2/10)*10+20,foamy=r.t.foam[0]>=.25,thin=r.t.foam[1]<.2;return[
 {k:'pour',ms:1,t:`صب ${ING[o.milk||'milk_whole'].n} في إبريق الحليب، حوالي ${AR(ml)} مل`,st:'milk',f:['carton_'+(o.milk||'milk_whole'),'pitcherS','pitcherL'],ok:()=>W.objs.some(p=>p.kind==='pitcher'&&p.box.milk()>=ml*.7)},
 {k:'hang',t:'علّق الإبريق تحت ذراع البخار، وافتح البخار',st:'milk',f:['wand','steamKnob'],ok:()=>W.slots.wand.occ&&W.fx.st.on},
 {k:'aer',t:foamy?'اسحب الإبريق لتحت شوي لين تسمع «تسس» وخلّه يكبر (رغوة كثيرة)':thin?'ثانية وحدة عند السطح («تسس») بس، رغوة رقيقة':'خلّ رأس البخار عند السطح لين تسمع «تسس» (٢–٣ ثواني)',st:'milk',f:['wand'],ok:()=>W.objs.some(p=>p.kind==='pitcher'&&p.box.milk()>20&&p.box.foam>=(r.t.foam[0]+.03)*p.box.milk())},
 {k:'roll',t:'ارفع الإبريق شوي عشان الذراع يغوص، وحطه على جنب عشان الحليب يلف',st:'milk',f:['wand'],ok:()=>W.objs.some(p=>p.kind==='pitcher'&&p.box.milk()>20&&p.box.T>=50)},
 {k:'off',ms:1,t:'سكّر البخار لما توصل الحرارة ٥٥–٦٥°',st:'milk',f:['steamKnob'],ok:()=>!W.fx.st.on&&W.objs.some(p=>p.kind==='pitcher'&&p.box.milk()>20&&p.box.T>=48)},
 {k:'pourM',ms:1,t:'شيل الإبريق، ولفّه شوي بالهوا، وصب على الإسبريسو. قرّبه من الكوب آخر شي لو تبي رسمة',st:'milk',f:['pitcherS','pitcherL'],ok:()=>anyCup(c=>c.box.amt('espresso')>0&&c.box.milk()>=r.t.milk[0]*.8)}]}
function stepsFor(o){const id=o.guideR,r=RECIPES[id];if(!r)return[];let s=[];
 if(id==='espresso')s=espSteps(o,r.cups);
 else if(r.milk)s=[...espSteps(o,r.cups),...milkSteps(o,r)];
 else if(id==='americano')s=[{k:'cup',t:'خذ مج من الرف فوق',st:'esp',f:['stack'],ok:()=>anyCup(c=>r.cups.includes(c.cupT))},{k:'water',ms:1,t:'حط المج تحت صنبور الماي (يمين المكينة)، واضغط «ماء» لين يصير ١٢٠–١٨٠ مل، وبعدين اضغطه مرة ثانية',st:'esp',f:['hw','hwBtn'],ok:()=>anyCup(c=>c.box.amt('water')>=100)&&!W.fx.m.hw},...espSteps(o,r.cups).slice(1)];
 else if(id==='karak'||id==='tea'){const kar=id==='karak',sug=o.sugar||r.sugar,sp=kar?SUGSP[sug]:({none:0,less:1,regular:2,extra:3})[sug];s=[
  {k:'pan',t:'حط القدر على الموقد',st:'stove',f:['pan','burner'],ok:()=>objById('pan').slot==='burner'},
  {k:'water',ms:1,t:kar?'صب ماي في القدر، حوالي ١٥٠ مل':'صب ماي في القدر، حوالي ١٨٠ مل',st:'stove',f:['jug'],ok:()=>objById('pan').box.amt('water')>=(kar?120:140)||objById('pan').tx.E>.1},
  {k:'fire',t:'شغّل النار على ٦–٨ (اضغط على المفتاح)',st:'stove',f:['stoveKnob'],ok:()=>W.fx.stove.lvl>=4||objById('pan').tx.E>.3},
  {k:'leaf',ms:1,t:kar?'حط ٣ ملاعق شاي (اضغط علبة الشاي وبعدين القدر)':'حط ملعقة أو ملعقتين شاي',st:'stove',f:['jar_tea'],ok:()=>(W.flags.add_tea_leaf||0)>=(kar?5.5:2)},
  ...(kar?[{k:'card',t:'وحط ملعقتين هيل صغار',st:'stove',f:['jar_card'],ok:()=>(W.flags.add_cardamom||0)>=.9}]:[]),
  {k:'sug',t:sp?`السكر: ${SUG[sug]} — حط ${AR(sp)} ${sp>2?'ملاعق':sp===2?'ملعقتين':'ملعقة'}`:'الزبون طالبه بدون سكر، لا تحط سكر',st:'stove',f:sp?['jar_sugar']:[],ok:()=>sp?(W.flags.add_sugar||0)>=sp*5*.9:objById('pan').tx.E>.6},
  {k:'boil',t:'خلّه يغلي لين يغمق لونه',st:'stove',f:['pan','stoveKnob'],ok:()=>chaiSnap(objById('pan')).conc>=(kar?3.6:1.4)||objById('pan').box.milk()>5},
  ...(kar?[{k:'milk',ms:1,t:'صب الحليب المبخّر، حوالي ٨٠–١٠٠ مل',st:'stove',f:['can'],ok:()=>objById('pan').box.milk()>=60},{k:'simmer',t:'نزّل النار لـ ٤–٥ وخلّه يفوّر وحرّك بالملعقة. انتبه لا يفور ويطلع',st:'stove',f:['stoveKnob','stir'],ok:()=>objById('pan').tx.dev>=20}]:[]),
  {k:'cup',t:`خذ ${CUPS[r.cups[0]].n} من الرف وحط عليه المصفاة`,st:'stove',f:['stack','strainer'],ok:()=>anyCup(c=>c.top&&W.slots[c.top].occ&&W.slots[c.top].occ.kind==='strainer')||anyCup(c=>c.box.amt('chai')>20)},
  {k:'strain',ms:1,t:'شيل القدر وصبه في الكوب من خلال المصفاة',st:'stove',f:['pan'],ok:()=>anyCup(c=>c.box.amt('chai')>=100)}]}
 else if(id==='v60')s=[
  {k:'tare',t:'محطة الإسبريسو: حط كاسة الوزن على الميزان واضغط «صفر»',st:'esp',f:['doser','tare1'],ok:()=>objById('doser').slot==='scale1'&&Math.abs(scaleRead('scale1'))<.6||objById('doser').box.mass>5},
  {k:'dose',t:'صب ١٥ غ بن في الكاسة',st:'esp',f:['jar_dark','jar_light'],ok:()=>objById('doser').box.mass>=13.5||objById('dripper').box.amt('grounds')>5},
  {k:'grind',t:'اضبط المطحنة على وسط: ١٦–١٩',st:'esp',f:['dial'],ok:()=>W.fx.gr.set>=15&&W.fx.gr.set<=20},
  {k:'hop',ms:1,t:'صب البن في القمع، وحط كاسة الوزن تحت المطحنة واطحن',st:'esp',f:['hopper','grindOut','grindBtn'],ok:()=>objById('doser').box.amt('grounds')>=12||objById('dripper').box.amt('grounds')>5},
  {k:'setup',ms:1,t:'محطة التقطير: حط السيرفر على الميزان، والقمع فوقه، وحط ورقة فلتر',st:'v60',f:['server','scale3','dripper','filters'],ok:()=>objById('server').slot==='scale3'&&objById('dripper').slot==='server.top'&&objById('dripper').paper},
  {k:'rinse',t:'اغسل الورقة: صب ماي حار من الغلاية في القمع الفاضي',st:'v60',f:['kettle'],ok:()=>objById('dripper').rinsed},
  {k:'dump',t:'شيل القمع على جنب، وكب ماي الغسيل من السيرفر في المغسلة',st:'v60',f:['server','sinkR'],ok:()=>objById('server').box.amt('water')<3&&objById('dripper').rinsed},
  {k:'grounds',ms:1,t:'رجّع السيرفر والقمع على الميزان، وصب البن المطحون في الورقة، واضغط «صفر» والمؤقت',st:'v60',f:['doser','tare3','timer3'],ok:()=>objById('dripper').box.amt('grounds')>=12},
  {k:'bloom',ms:1,t:'البلوم: صب ٣٠–٤٠ غ ماي بالنص، وانتظر ٣٠ ثانية',st:'v60',f:['kettle'],ok:()=>{const b=objById('dripper').br;return b&&b.checked}},
  {k:'main',ms:1,t:'كمّل الصب بهدوء بالنص (مو على الورق) لين يقرأ الميزان ٢٥٠ غ',st:'v60',f:['kettle'],ok:()=>{const b=objById('dripper').br;return b&&b.wsum>=225}},
  {k:'draw',ms:1,t:'انتظر لين ينزل الماي كله',st:'v60',f:['dripper'],ok:()=>{const b=objById('dripper').br;return b&&b.done}},
  {k:'serve',ms:1,t:'شيل القمع، وصب القهوة من السيرفر في المج',st:'v60',f:['server','stack'],ok:()=>anyCup(c=>c.box.amt('brew')>=120)}];
 s.push({k:'pass',t:'حط المشروب على «صينية التقديم» تحت يسار، واضغط «قدّم»',st:null,f:['pass'],ok:()=>false});return s}
let STEPS=[];
// steps complete in order; a later "milestone" step that's already done (e.g. the shot is pulled) completes everything before it
function guideUpdate(){if(!ORDER)return;let found=null;for(let i=STEPS.length-1;i>=0;i--){const s=STEPS[i];if(s.ms&&(guideDone[s.k]||s.ok())){for(let j=0;j<=i;j++)guideDone[STEPS[j].k]=true;break}}
 for(const s of STEPS){if(guideDone[s.k])continue;if(s.ok()){guideDone[s.k]=true;continue}found=s;break}
 if(guideNow&&found!==guideNow&&guideDone[guideNow.k]&&active){SFX.ding();ui.guide.classList.remove('ok');void ui.guide.offsetWidth;ui.guide.classList.add('ok')}guideNow=found;
 if(found&&found.k==='pass'&&W.slots.pass.occ&&!W.slots.pass.occ.box.empty)found.t='جاهز؟ اضغط «قدّم» تحت.';
 renderGuide()}

// ───────────────────────── UI (DOM) ─────────────────────────
const CSS=`
.frame #c{transition:transform .65s cubic-bezier(.62,.02,.28,1),filter .65s}
.frame.prepping #c{transform:translateY(-42%) scale(1.06);filter:brightness(.55)}
.prep{position:absolute;inset:0;z-index:3;display:grid;grid-template-rows:minmax(34px,8%) minmax(0,1fr) minmax(34px,8.5%);transform:translateY(101%);transition:transform .65s cubic-bezier(.62,.02,.28,1),visibility 0s .65s;visibility:hidden;background:#140d08;touch-action:none;container-type:inline-size;font-family:Tajawal,system-ui,sans-serif}
.frame.prepping .prep{transform:none;visibility:visible;transition:transform .65s cubic-bezier(.62,.02,.28,1),visibility 0s}
.frame.nomotion #c,.frame.nomotion .prep{transition:opacity .25s,visibility 0s}
.frame.nomotion .prep{transform:none;opacity:0}.frame.nomotion.prepping .prep{opacity:1}.frame.nomotion.prepping #c{transform:none}
.frame.peek .prep{transform:translateY(101%);visibility:hidden}.frame.peek #c{transform:none;filter:none}
.frame.prepping:not(.peek) .dlg{left:18%;right:18%;bottom:11%;min-height:0;z-index:6;background:#1a100af2}
.frame.prepping:not(.peek) .dlg .txt{font-size:clamp(13px,1.7cqi,19px)}
.frame .card{z-index:9}
.frame.cam-moving #c,.frame.cam-moving .prep,.frame.cam-moving .dlg{pointer-events:none}
.pstage{position:relative;min-height:0;display:flex;justify-content:center;align-items:center;background:#0d0805}
.prep #pc{width:auto;height:auto;aspect-ratio:auto;flex:none;display:block;image-rendering:pixelated;image-rendering:crisp-edges;cursor:default;touch-action:none;background:#1a120c}
.pbar{display:flex;justify-content:space-between;align-items:center;gap:1cqi;padding:0 1.2%;background:linear-gradient(#24160d,#1a100a);border-bottom:1px solid #4a2e1a;z-index:4;min-width:0}
.pbar>div{display:flex;gap:.5cqi;flex-wrap:nowrap;min-width:0}
.pb{font:700 clamp(10px,1.35cqi,16px) Tajawal,sans-serif;min-height:clamp(26px,3.3cqi,38px);padding:0 1cqi;border-radius:8px;border:1px solid #6b4426;background:#1f140cdd;color:#f6ecdf;cursor:pointer;white-space:nowrap}
.pb:hover,.pb:focus-visible{border-color:#ffb35c;outline:none}
.pb[aria-current=true]{background:#ffb35c;color:#2a1606;border-color:#ffb35c}
.pb.need{box-shadow:0 0 0 2px #ffb35c;animation:pneed 1.1s infinite}
@keyframes pneed{50%{box-shadow:0 0 0 4px #ffb35c55}}
.pb.go{background:#ffb35c;color:#2a1606;border-color:#ffb35c}.pb.go[disabled]{opacity:.45;cursor:not-allowed}
.pbot{display:flex;justify-content:space-between;align-items:center;gap:.8cqi;padding:0 1.2%;background:linear-gradient(#1a100a,#24160d);border-top:1px solid #4a2e1a;z-index:4;min-width:0}.pbot>div{display:flex;gap:.6cqi;flex:none}
.pguide{flex:1;min-width:0;color:#ffe2bd;font:600 clamp(11px,1.45cqi,17px)/1.35 Tajawal,sans-serif;text-align:center;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.pguide.ok{animation:gok .7s}@keyframes gok{0%{color:#c8f5b0}100%{color:#ffe2bd}}
.pb:active{transform:translateY(1px)}.pb{transition:background .12s,border-color .12s}
.pguide small{color:#c9a27a;font-weight:500;font-size:.85em;margin-inline-start:.5em}
.pguide[hidden]{visibility:hidden;display:block}
.ptip{position:absolute;z-index:5;pointer-events:none;background:#0d0805ee;border:1px solid #6b4426;border-radius:6px;color:#f6ecdf;font:600 clamp(11px,1.3cqi,15px)/1.4 Tajawal,sans-serif;padding:3px 8px;max-width:34%;transform:translate(-50%,-130%)}
.ptip small{display:block;color:#ffcf96;font-weight:500}.ptip[hidden]{display:none}
.ptoast{position:absolute;bottom:12%;left:50%;transform:translateX(-50%);z-index:5;display:grid;gap:4px;pointer-events:none;justify-items:center}
.ptoast div{background:#2a1608f0;border:1px solid #c07a3e;color:#ffe2bd;border-radius:8px;padding:4px 12px;font:600 clamp(12px,1.45cqi,17px) Tajawal,sans-serif;animation:pt 4s forwards}
.ptoast div.soft{border-color:#6b4426;color:#e8d6be}
@keyframes pt{0%{opacity:0;transform:translateY(6px)}8%{opacity:1;transform:none}85%{opacity:1}100%{opacity:0}}
.ppin{position:absolute;top:10%;left:.4%;z-index:4;width:7.2%;min-width:70px;cursor:pointer;opacity:.95}
.ppin[hidden]{display:none}
.pmod{position:absolute;inset:0;z-index:7;background:#0a0604b8;display:grid;place-items:center;padding:2cqi;grid-template-rows:minmax(0,1fr)}
.pmod[hidden]{display:none}
.ticket{background:#f5ecd9;color:#3a2a1c;width:min(100%,clamp(220px,34cqi,360px));padding:1.6cqi 2cqi 2.6cqi;font:500 clamp(13px,1.6cqi,18px)/1.55 Tajawal,sans-serif;box-shadow:0 12px 30px #000a;transform:rotate(-1.2deg);
 border-bottom:6px dotted #f5ecd9;background-clip:padding-box;max-height:100%;overflow:auto}
.ppin .ticket{transform:none;padding:5px 6px 8px;font-size:clamp(9px,.95cqi,12px);line-height:1.35;width:100%;box-shadow:0 6px 16px #0008}.ppin .ticket ul{padding-inline-start:.9em}
.ticket h4{margin:0;font-size:1.05em;text-align:center;letter-spacing:.5px}.ticket .no{text-align:center;color:#8a6a4a;font-size:.8em;border-bottom:1px dashed #b9a07e;padding-bottom:4px;margin-bottom:6px}
.ticket .dr{font-weight:800;font-size:1.25em}.ticket ul{margin:4px 0;padding-inline-start:1.1em}.ticket .nt{border-top:1px dashed #b9a07e;margin-top:6px;padding-top:4px;font-style:italic;color:#5a3f28}
.ticket .act{display:flex;gap:6px;justify-content:center;margin-top:8px}.ticket button{font:700 .85em Tajawal,sans-serif;border:1px solid #8a6a4a;background:#fff8ec;color:#3a2a1c;border-radius:6px;padding:4px 10px;cursor:pointer;min-height:32px}
.book{display:grid;grid-template-columns:minmax(90px,24%) 1fr;width:min(100%,900px);height:100%;max-height:560px;min-height:0;background:#5a3520;border-radius:10px;padding:8px;gap:6px;box-shadow:0 14px 40px #000c}
.book nav{display:grid;align-content:start;gap:4px;overflow:auto}.book nav button{font:700 clamp(12px,1.4cqi,16px) Tajawal,sans-serif;text-align:start;background:#e9dcc0;color:#3a2a1c;border:0;border-radius:6px;padding:6px 8px;cursor:pointer;min-height:34px}
.book nav button[aria-current=true]{background:#ffb35c}
.book nav .x{background:#2c1b10;color:#f6ecdf;margin-top:6px}
.page{background:repeating-linear-gradient(#f1e6cc 0 1.55em,#dccba6 1.55em calc(1.55em + 1px));border-radius:6px;padding:1.2cqi 2cqi;overflow:auto;color:#3a2a1c;font:500 clamp(12px,1.45cqi,16px)/1.55em Tajawal,sans-serif;border-inline-start:3px solid #c0705a}
.page h3{margin:0;font-size:1.6em;line-height:1.3}.page .en{color:#8a6a4a;font-size:.85em}.page h5{margin:.6em 0 0;font-size:1em;color:#7a3e20}.page ul,.page ol{margin:0;padding-inline-start:1.3em}.page canvas{float:inline-end;width:clamp(80px,12cqi,140px);image-rendering:pixelated;background:#e5d6b6;border-radius:6px;margin:0 0 6px 8px}
.pset,.pinsp,.pconf{background:#1f140c;border:1px solid #6b4426;border-radius:12px;color:#f6ecdf;padding:1.6cqi 2.2cqi;width:min(100%,560px);max-height:100%;overflow:auto;font:500 clamp(13px,1.5cqi,17px)/1.55 Tajawal,sans-serif}
.pset h3,.pinsp h3,.pconf h3{margin:0 0 6px}.pset fieldset{border:1px solid #4a3020;border-radius:8px;margin:0 0 8px;padding:6px 10px}.pset legend{color:#ffb35c;font-weight:700}
.pset label{display:flex;gap:8px;align-items:center;min-height:30px;cursor:pointer}.pset small{color:#b9a48d;display:block;margin-inline-start:26px;margin-top:-4px}
.prow{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;margin-top:10px}
.pinsp canvas{width:100%;max-width:340px;display:block;margin:0 auto 6px;image-rendering:pixelated;background:#2a1a10;border-radius:8px}
.pinsp ul{margin:4px 0;padding-inline-start:1.2em;color:#e2d2bd}
.fb{display:grid;gap:4px;margin:6px 0}.fb div{display:grid;grid-template-columns:9em 1fr 7em;gap:8px;align-items:center}.fb i{display:block;height:9px;border-radius:4px;background:#3a2618;overflow:hidden}.fb i b{display:block;height:100%;background:#ffb35c}
.pb .s{display:none}@container (max-width:640px){.pb .l{display:none}.pb .s{display:inline}.pguide{font-size:10px}.pb{padding:0 6px;font-size:11px}}
.pback{position:absolute;top:2%;inset-inline-end:2%;z-index:8}.pback[hidden]{display:none}
`;
function el(tag,attrs,html){const e=document.createElement(tag);if(attrs)for(const k in attrs)e.setAttribute(k,attrs[k]);if(html!=null)e.innerHTML=html;return e}
function buildUI(frame){const st=el('style');st.textContent=CSS;document.head.appendChild(st);
 root=el('div',{class:'prep','aria-hidden':'true'});cv=el('canvas',{id:'pc',width:GW*PX,height:GH*PX,'aria-label':'منطقة تحضير المشروب'});X=cv.getContext('2d');
 root.insertAdjacentHTML('beforeend',`<div class="pbar"><div class="ptabs" role="tablist">${STATIONS.map((s,i)=>`<button class="pb" data-st="${s.id}" title="${i+1}">${AR(i+1)} <span class="l">${s.n}</span><span class="s">${s.s}</span></button>`).join('')}</div><div><button class="pb" data-a="order">الطلب</button><button class="pb" data-a="book"><span class="l">دفتر الوصفات</span><span class="s">الدفتر</span></button><button class="pb" data-a="hint" hidden>تلميح</button><button class="pb" data-a="set" aria-label="الإعدادات">⚙<span class="l"> إعدادات</span></button></div></div>
 <div class="pstage"></div><div class="ptip" hidden></div><div class="ptoast"></div><div class="ppin" hidden></div>
 <div class="pbot"><div><button class="pb go" data-a="serve" disabled><span class="l">قدّم المشروب</span><span class="s">قدّم</span></button><button class="pb" data-a="peek"><span class="l">شوف الزبون</span><span class="s">الزبون</span></button></div><div class="pguide" hidden></div><div><button class="pb" data-a="drop" hidden><span class="l">رجّع اللي بيدك</span><span class="s">رجّعه</span></button><button class="pb" data-a="exit" hidden><span class="l">طلّعني من التدريب</span><span class="s">خروج</span></button><button class="pb" data-a="restart"><span class="l">ابدأ المشروب من جديد</span><span class="s">من جديد</span></button></div></div>
 <div class="pmod" hidden></div>`);
 root.querySelector('.pstage').appendChild(cv);frame.appendChild(root);
 if(typeof ResizeObserver==='function')new ResizeObserver(fitCanvas).observe(root.querySelector('.pstage'));addEventListener('resize',fitCanvas);const back=el('button',{class:'pb go pback',hidden:''},'ارجع للبار');back.addEventListener('click',()=>peek(false));frame.appendChild(back);ui.back=back;
 ui.guide=root.querySelector('.pguide');ui.tip=root.querySelector('.ptip');ui.toast=root.querySelector('.ptoast');ui.pin=root.querySelector('.ppin');ui.mod=root.querySelector('.pmod');ui.serve=root.querySelector('[data-a=serve]');ui.hint=root.querySelector('[data-a=hint]');ui.exit=root.querySelector('[data-a=exit]');
 root.querySelectorAll('[data-st]').forEach(b=>b.addEventListener('click',()=>go(b.dataset.st)));
 root.querySelector('[data-a=order]').addEventListener('click',()=>openTicket());
 root.querySelector('[data-a=book]').addEventListener('click',()=>openBook());
 root.querySelector('[data-a=set]').addEventListener('click',()=>openSettings());
 ui.hint.addEventListener('click',()=>{hintUntil=performance.now()+7000;renderGuide()});
 ui.serve.addEventListener('click',()=>inspect());
 root.querySelector('[data-a=peek]').addEventListener('click',()=>peek(true));
 root.querySelector('[data-a=restart]').addEventListener('click',()=>confirmBox('تبدأ المشروب من جديد؟','كل اللي سويته في هالمشروب ينكب، والأدوات ترجع مكانها. طلب الزبون يبقى.','إيه، من جديد',()=>{const keep=cur;newWorld();cur=keep;resetGuide();toast('بدأت من جديد.')}));
 root.querySelector('[data-a=drop]').addEventListener('click',()=>{returnHeld()});
 ui.exit.addEventListener('click',()=>confirmBox('تطلع من التدريب؟','','إيه',()=>finish(null)));
 ui.pin.addEventListener('click',()=>openTicket());
 cv.addEventListener('pointerdown',onDown);cv.addEventListener('pointermove',onMove);cv.addEventListener('pointerup',onUp);cv.addEventListener('pointercancel',endPress);cv.addEventListener('lostpointercapture',()=>{if(ptr.down)endPress()});
 addEventListener('blur',endPress);document.addEventListener('visibilitychange',()=>{if(document.hidden)endPress()});
 cv.addEventListener('pointerleave',()=>{ptr.in=false;ui.tip.hidden=true});cv.addEventListener('contextmenu',e=>{e.preventDefault()});cv.addEventListener('wheel',onWheel,{passive:false});
 addEventListener('keydown',onKey)}
let tipAt=0,hintUntil=0;
function updateTip(){if(!ptr.in||anim||modal||camMoving()){ui.tip.hidden=true;return}let n='',a='',key=null;
 if(hand.o){const tg=target(),H=hand.o;n=H.n+(H.box&&!H.box.empty?' — '+contents(H):'');
  if(!tg)a=H.kind==='spoon'||H.kind==='paper'?'اضغط على المكان اللي تبي تحطها فيه':'حطه على الطاولة أو في مكان، أو زر الفأرة اليمين يرجّعه';
  else if(tg.type==='pour')a=(cfg.simple?'اضغط مرة عشان تصب، ومرة ثانية عشان توقف':'اضغط مطوّل عشان تصب')+' في '+(tg.o?tg.o.n:tg.c.n);
  else if(tg.type==='slot')a='اضغط عشان تحطه'+(tg.s.wand?' تحت ذراع البخار':tg.s.id==='group'?' في المكينة':tg.s.pass?' على صينية التقديم':'');
  else if(tg.type==='tool')a={tamper:'اضغط مطوّل عشان تكبس (خلّه بالنص)',wdt:cfg.simple?'اضغط عشان توزّع':'اضغط واسحب فوق البن عشان توزّعه',towel:'اضغط عشان تنظّف',wipe:'اضغط عشان تمسح',stir:'اضغط واسحب بشكل دائري عشان تحرّك',spoon:'اضغط عشان تضيفها',back:'اضغط عشان ترجّعها',paper:'اضغط عشان تحط الورقة'}[tg.act]||'';
  else if(tg.type==='bad')a=tg.msg}
 else{const h=hit(ptr.x,ptr.y);if(!h){ui.tip.hidden=true;cv.style.cursor='default';hoverKey=null;return}key=h.type==='obj'?h.o.id:h.c.id;if(key!==hoverKey){hoverKey=key;hoverT=performance.now()+260}
  if(h.type==='obj'){const o=h.o;n=o.n+(o.box&&!o.box.empty?' — '+contents(o):o.box?' — فاضي':'');a=busy(o)?'مشغول: وقّف الاستخلاص أول':o.slot==='group'?(o.lock>=1?'اضغط عشان تفكّه':'اضغط عشان يلف ويقفل، أو اسحبه عشان تشيله'):o.slot==='wand'?'اسحبه لفوق وتحت عشان تتحكم بعمق الذراع، أو اضغط عشان تشيله':'اضغط أو اسحب عشان تشيله';cv.style.cursor=busy(o)?'not-allowed':'grab'}
  else{n=h.c.n;a=h.c.tip||'';cv.style.cursor='pointer'}}
 if(cfg.guide==='advanced')a='';
 if(hand.o){const tg=target();cv.style.cursor=tg&&tg.type==='bad'?'not-allowed':'grabbing'}
 if(!hand.o&&performance.now()<hoverT){ui.tip.hidden=true;return}
 const fr=root.getBoundingClientRect();ui.tip.innerHTML=`${esc(n)}${a?`<small>${esc(a)}</small>`:''}`;ui.tip.hidden=!n;
 const v=viewRect();ui.tip.style.left=(v.left-fr.left)+clamp((ptr.x/GW)*v.width,90,v.width-90)+'px';ui.tip.style.top=(v.top-fr.top)+Math.max(34,(ptr.y/GH)*v.height-14)+'px'}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
function contents(o){const b=o.box,parts=[];for(const k in b.m){const v=b.m[k];if(v<.05)continue;const ing=ING[k];parts.push(`${k==='chai'?(b.d.chai&&b.d.chai.milkR>.15?'كرك':'شاي'):ing.s} ${fmt(v,v<10?1:0)}${ing.solid?' غ':ing.milk||k==='water'?' مل':' غ'}`)}if(b.foam>2)parts.push('رغوة');if(b.liq>3)parts.push(fmt(b.T)+'°');return parts.join('، ')}
function toast(msg,soft){if(!ui.toast)return;const d=el('div',soft?{class:'soft'}:null,esc(msg));ui.toast.appendChild(d);setTimeout(()=>d.remove(),4000);while(ui.toast.children.length>3)ui.toast.firstChild.remove()}
function renderGuide(){if(!ui.guide)return;const show=guideNow&&(cfg.guide==='guided'||performance.now()<hintUntil);ui.hint.hidden=cfg.guide==='guided';
 if(show){const stn=guideNow.st&&guideNow.st!==cur?`<small>(في محطة ${STATIONS.find(s=>s.id===guideNow.st).n})</small>`:'';const html=esc(guideNow.t)+stn;if(ui.guide.innerHTML!==html)ui.guide.innerHTML=html;ui.guide.hidden=false}else ui.guide.hidden=true;
 root.querySelectorAll('[data-st]').forEach(b=>{b.setAttribute('aria-current',b.dataset.st===cur);b.classList.toggle('need',!!(show&&guideNow.st&&guideNow.st!==cur&&guideNow.st===b.dataset.st))});
 const ok=W&&W.slots.pass.occ&&!W.slots.pass.occ.box.empty;ui.serve.disabled=!ok;const db=root.querySelector('[data-a=drop]');db.hidden=!hand.o;ui.serve.classList.toggle('need',ok&&cfg.guide==='guided')}
function resetGuide(){for(const k in guideDone)delete guideDone[k];STEPS=stepsFor(ORDER);guideUpdate()}
function go(st){if(st===cur||anim)return;endPress();const i=STATIONS.findIndex(s=>s.id===cur),j=STATIONS.findIndex(s=>s.id===st);if(hand.pour)stopPour();if(hand.tool)toolUp();
 if(cfg.motion)anim={from:cur,to:st,dir:j>i?1:-1,t:0};cur=st;SFX.swish();renderGuide()}
// ---------- order ticket ----------
let ORDN=Number(store.get('cafe.ordn',0))||0;
function normOrder(o){o=Object.assign({temp:'hot',shots:null,milk:null,sugar:null,extras:[],note:'',customer:'',tolerance:0,chatter:[]},o);o.no=++ORDN;store.set('cafe.ordn',ORDN);
 const r=RECIPES[o.recipe];if(r){if(o.shots==null&&r.shots)o.shots=r.shots;if(o.milk==null&&r.milk)o.milk='milk_whole';if(o.sugar==null&&r.sugar)o.sugar=r.sugar}
 o.accept=o.accept||(o.recipe?[o.recipe]:Object.keys(RECIPES));o.guideR=o.recipe||o.suggest||o.accept[0];if(o.shots==null&&RECIPES[o.guideR]&&RECIPES[o.guideR].shots)o.shotsHint=RECIPES[o.guideR].shots;
 o.chatter=(o.chatter||[]).map(c=>({...c,done:false}));return o}
function ticketHTML(o,mini){const r=RECIPES[o.recipe],L=[];
 if(o.shots)L.push(o.shots===1?'سنقل شوت':o.shots===2?'دبل شوت':AR(o.shots)+' شوت');if(o.milk)L.push(ING[o.milk].n);if(o.sugar)L.push(SUG[o.sugar]);if(o.size)L.push('الحجم: '+o.size);for(const x of o.extras||[])L.push(x);
 const name=r?r.n:o.label||'أي مشروب';const temp=o.temp==='hot'?'حار':o.temp==='iced'?'بارد':'';
 return`<div class="ticket"><h4>المقهى</h4><div class="no">طلب رقم ${AR(String(o.no).padStart(3,'0'))}${o.customer?' · '+esc(o.customer):''}</div><div class="dr">${esc(name)}${temp?' · '+temp:''}</div>${L.length?`<ul>${L.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}${o.note?`<div class="nt">ملاحظة الزبون: ${esc(o.note)}</div>`:''}${mini?'':`<div class="act"><button data-t="pin">${pinned?'شيله من الزاوية':'ثبّته في الزاوية'}</button><button data-t="close">تمام</button></div>`}</div>`}
let pinned=false;
function openTicket(){openModal(ticketHTML(ORDER),m=>{m.querySelector('[data-t=pin]').addEventListener('click',()=>{pinned=!pinned;renderPin();closeModal()});m.querySelector('[data-t=close]').addEventListener('click',closeModal)})}
function renderPin(){ui.pin.hidden=!pinned;if(pinned)ui.pin.innerHTML=ticketHTML(ORDER,true)}
function openModal(html,bind){modal=true;if(hand.pour)stopPour();ui.mod.innerHTML=html;ui.mod.hidden=false;ui.mod.onclick=e=>{if(e.target===ui.mod)closeModal()};bind&&bind(ui.mod);const f=ui.mod.querySelector('button');f&&f.focus();silenceAll()}
function closeModal(){modal=null;ui.mod.hidden=true;ui.mod.innerHTML=''}
addEventListener('keydown',e=>{if(modal&&e.key==='Escape'){closeModal();e.stopPropagation()}},true);
// ---------- recipe notebook ----------
function openBook(id){id=id||(ORDER&&ORDER.guideR)||'espresso';const r=RECIPES[id],b=r.book;
 const L=a=>a.map(x=>`<li>${esc(x)}</li>`).join('');
 openModal(`<div class="book" role="dialog" aria-label="دفتر الوصفات"><nav>${Object.keys(RECIPES).map(k=>`<button data-r="${k}" aria-current="${k===id}">${RECIPES[k].n}</button>`).join('')}<button class="x" data-r="x">سكّر الدفتر</button></nav>
 <div class="page"><canvas width="120" height="90"></canvas><h3>${r.n}</h3><div class="en">${r.en}</div><p>${esc(b.d)}</p>
 <h5>الأدوات</h5><ul>${L(b.eq)}</ul><h5>المكونات</h5><ul>${L(b.ing)}</ul><h5>الكميات</h5><ul>${L(b.qty)}</ul><h5>الطريقة</h5><ol>${L(b.seq)}</ol>
 <h5>الحرارة</h5><p>${esc(b.temp)}</p><h5>الهدف</h5><p>${esc(b.tgt)}</p><h5>أخطاء شائعة</h5><ul>${L(b.err)}</ul><h5>تخصيصات</h5><ul>${L(b.cus)}</ul></div></div>`,m=>{
  m.querySelectorAll('[data-r]').forEach(x=>x.addEventListener('click',()=>{if(x.dataset.r==='x')closeModal();else openBook(x.dataset.r)}));
  const c=m.querySelector('canvas'),k=c.getContext('2d');k.imageSmoothingEnabled=false;k.setTransform(4,0,0,4,0,0);const save=cx;cx=k;drawIdeal(id,15,19);cx=save})}
function idealCup(id){const r=RECIPES[id],t=r.cups[0],c=CUPS[t];const o={kind:'cup',cupT:t,w:c.w,h:c.h,box:new Box(c.cap),art:[],cuts:[]};const b=o.box;
 if(id==='espresso'){b.add('espresso',36,70);b.d.esp={g:36,time:28,yield:36,dose:18}}
 else if(r.milk){b.add('espresso',36,70);b.d.esp={g:36,time:28,yield:36,dose:18};const m=(r.t.milk[0]+r.t.milk[1])/2;b.add('milk_whole',m,62);b.foam=m*(r.t.foam[0]+r.t.foam[1])/2;if(id==='latte')o.art=[{x:0,y:.35,r:.22},{x:0,y:.12,r:.3},{x:0,y:-.15,r:.34}],o.cuts=[{x:0,y:-.5},{x:0,y:.6}]}
 else if(id==='americano'){b.add('water',150,85);b.add('espresso',36,85)}
 else if(id==='v60'){b.add('brew',220,70);b.d.brew={g:220,dose:15,ey:20,out:220}}
 else{b.add('chai',150,80);b.d.chai={g:150,conc:id==='karak'?3.2:1.8,milkR:id==='karak'?.38:0,dev:40,saffron:false}}return o}
function drawIdeal(id,x,y){const o=idealCup(id);cx.save();cx.translate(x,y);cx.scale(1.6,1.6);cupShape(o.cupT,0,0,o);cx.restore()}
// ---------- settings ----------
function openSettings(){const r=(n,v,l,d)=>`<label><input type="radio" name="${n}" value="${v}" ${cfg[n]===v?'checked':''}> ${l}</label>${d?`<small>${d}</small>`:''}`,c=(n,l,d)=>`<label><input type="checkbox" name="${n}" ${cfg[n]?'checked':''}> ${l}</label>${d?`<small>${d}</small>`:''}`;
 openModal(`<form class="pset"><h3>إعدادات التحضير</h3><fieldset><legend>المساعدة</legend>${r('guide','guided','موجَّه','الخطوة الجاية مكتوبة فوق، والأدوات المطلوبة تلمع، وفيه سماحية أكثر.')}${r('guide','standard','عادي','الطلب والدفتر وزر «تلميح» بس.')}${r('guide','advanced','متقدم','بدون تعليمات، ودقة أعلى.')}</fieldset>
 <fieldset><legend>سهولة الاستخدام</legend>${c('simple','تحكم مبسّط','بدال الضغط المطوّل: ضغطة تبدأ الصب وضغطة توقفه، والكبس دايماً مستوي.')}${c('slow','وقت أهدى','العمليات (الاستخلاص والغليان والتقطير) تمشي أبطأ.')}${c('numbers','أرقام واضحة دايماً','الحرارة تبان فوق الإبريق والقدر.')}${c('motion','حركة الكاميرا','طفّها لو الحركة تزعجك.')}${c('detail','تقييم مفصّل بعد التقديم','يطلع لك وش كان زين ووش يبيله شغل.')}</fieldset>
 <fieldset><legend>الصوت</legend><label>أصوات التحضير <input type="range" name="sfx" min="0" max="1" step=".05" value="${cfg.sfx}"></label></fieldset><div class="prow"><button type="button" class="pb go" data-t="ok">تمام</button></div></form>`,m=>{
  m.querySelector('form').addEventListener('change',e=>{const t=e.target;if(t.type==='radio')cfg[t.name]=t.value;else if(t.type==='checkbox')cfg[t.name]=t.checked;else if(t.type==='range'){cfg.sfx=+t.value;if(BUS)BUS.gain.setTargetAtTime(cfg.sfx*.9,AC.currentTime,.05)}saveCfg();applyCfg()});
  m.querySelector('[data-t=ok]').addEventListener('click',closeModal)})}
function applyCfg(){host.frame&&host.frame.classList.toggle('nomotion',!cfg.motion);renderGuide()}
// ---------- confirm ----------
function confirmBox(title,body,yes,fn){openModal(`<div class="pconf"><h3>${esc(title)}</h3>${body?`<p>${esc(body)}</p>`:''}<div class="prow"><button class="pb" data-t="no">لا، رجّعني</button><button class="pb go" data-t="yes">${esc(yes)}</button></div></div>`,m=>{m.querySelector('[data-t=no]').addEventListener('click',closeModal);m.querySelector('[data-t=yes]').addEventListener('click',()=>{closeModal();fn()});m.querySelector('[data-t=no]').focus()})}
// ---------- inspect & serve ----------
function describe(cup){const b=cup.box,made=classify(cup),L=[];const name=madeName(made);
 const dm=domMilk(b);L.push(`${name}${dm&&made!=='milk'?' بـ'+ING[dm].n:''}، ${b.T>=60?'حار':b.T>=45?'دافي':'بارد'}.`);
 if(b.amt('espresso')>3)L.push(`فيه حوالي ${fmt(b.amt('espresso'))} غ إسبريسو.`);if(b.milk()>3)L.push(`وحليب حوالي ${fmt(b.milk())} مل${b.foam>3?(b.foam/b.milk()>.3?'، ورغوته كثيفة':b.foam/b.milk()<.1?'، ورغوته رقيقة':'، ورغوته متوسطة'):''}.`);
 const s=sugarLevel(b);if(s!=='none')L.push(SUG[s]+'.');if(b.amt('tea_leaf')>.2)L.push('فيه ورق شاي في الكوب!');if(cup.art&&cup.art.length)L.push('وفوقه رسمة.');return L}
function inspect(){const cup=W.slots.pass.occ;if(!cup||cup.box.empty)return;if(hand.o)returnHeld();
 openModal(`<div class="pinsp"><h3>شوف المشروب قبل تقدّمه</h3><canvas width="340" height="150"></canvas><ul>${describe(cup).map(x=>`<li>${esc(x)}</li>`).join('')}</ul><div class="prow"><button class="pb" data-t="dump">اكبّه وسوّ غيره</button><button class="pb" data-t="back">أعدّل عليه</button><button class="pb go" data-t="serve">قدّمه</button></div></div>`,m=>{
  const c=m.querySelector('canvas'),k=c.getContext('2d');k.imageSmoothingEnabled=false;k.setTransform(3,0,0,3,0,0);const save=cx;cx=k;R(0,0,114,50,'#2a1a10');R(0,38,114,12,C.wood);cx.save();cx.translate(30,44);cx.scale(2.2,2.2);cupShape(cup.cupT,0,0,cup);cx.restore();inset(80,24,20,()=>drawCupTop(cup,80,24,20));cx=save;
  m.querySelector('[data-t=back]').addEventListener('click',closeModal);
  m.querySelector('[data-t=dump]').addEventListener('click',()=>confirmBox('تكب المشروب؟','ينكب اللي في الكوب، والكوب يرجع فاضي.','إيه، اكبّه',()=>{cup.box.clear();resetObj(cup);emit('mistake',{id:'discard'})}));
  m.querySelector('[data-t=serve]').addEventListener('click',()=>{closeModal();serve(cup)})})}
let serving=false;
function serve(cup){if(serving)return;serving=true;const res=evaluate(cup,ORDER);emit('complete',res);SFX.cup();finish(res)}
function finish(res){silenceAll();endPress();if(hand.o)returnHeld();camMove();active=false;root.setAttribute('aria-hidden','true');host.frame.classList.remove('prepping','peek');ui.back.hidden=true;ui.tip.hidden=true;
 if(res){emit('served',res);emit('evaluated',res)}
 setTimeout(()=>{serving=false;const d=done;done=null;ORDER=null;d&&d(res)},cfg.motion?650:250)}
function peek(on){camMove();endPress();peeking=on;host.frame.classList.toggle('peek',on);ui.back.hidden=!on;if(on){if(hand.pour)stopPour();ui.tip.hidden=true}}
// feedback card (practice / detailed mode)
function feedbackHTML(res){if(!res)return'';const word=v=>v>=85?'ممتاز':v>=68?'زين':v>=50?'مقبول':'يبيله شغل';
 return`<div class="fb">${res.categories.map(c=>`<div><span>${esc(c.n)}</span><i><b style="width:${c.v}%"></b></i><span>${word(c.v)} (${AR(c.v)})</span></div>`).join('')}</div>${res.mismatches.length||res.notes.length?`<ul>${[...res.mismatches,...res.notes].map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:'<p>ما عندي ملاحظات. شغل باريستا.</p>'}`}

// ───────────────────────── main loop ─────────────────────────
let last=0,raf=0;
function frame(t){raf=requestAnimationFrame(frame);if(!active&&!anim)return;const dt=Math.min(.05,(t-(last||t))/1000);last=t;
 if(anim){anim.t+=dt/.32;if(anim.t>=1)anim=null}
 if(!paused())update(dt);else silenceAll();
 if(ptr.down&&hand.o&&ptr.on&&ptr.on.dragged&&!hand.pour&&!paused()){const tg=target();if(tg&&tg.type==='pour'){ptr.dwell+=dt;if(ptr.dwell>.45&&Math.hypot(ptr.x-ptr.lx,ptr.y-ptr.ly)<2.5){startPour(tg);ptr.on.poured=1}}else ptr.dwell=0;if(ptr.dwell===0){ptr.lx=ptr.x;ptr.ly=ptr.y}}
 render();if(performance.now()-guideAt>250){guideAt=performance.now();guideUpdate()}updateTip()}

// ───────────────────────── public API ─────────────────────────
function start(order,opt={}){if(active)return Promise.reject(new Error('prep already active'));
 ORDER=normOrder(order);practice=!!opt.practice;newWorld();
 const r=RECIPES[ORDER.guideR];cur=r&&(r.kind==='chai')?'stove':r&&r.kind==='v60'?'esp':'esp';
 hand.o=null;hand.pour=null;hand.tool=null;anim=null;holdN=0;modal=null;peeking=false;pinned=cfg.guide!=='advanced'&&!practice?false:false;
 au();if(BUS)BUS.gain.value=cfg.sfx*.9;
 ui.exit.hidden=!practice;applyCfg();resetGuide();renderPin();closeModal();
 active=true;camMove();root.setAttribute('aria-hidden','false');host.frame.classList.add('prepping');host.frame.classList.remove('peek');
 emit('order',ORDER);emit('start',ORDER);
 if(cfg.guide==='guided'&&!store.get('cafe.prep.seen',false)){store.set('cafe.prep.seen',true);setTimeout(()=>toast('تقدر تشوف طلب الزبون من زر «الطلب»، والطريقة من «دفتر الوصفات».',true),900)}
 return new Promise(res=>{done=res})}
const API={
 init(o){host=o||{};if(!root)buildUI(host.frame);if(!raf)raf=requestAnimationFrame(frame);applyCfg()},
 start,
 hold(on){holdN=Math.max(0,holdN+(on?1:-1));if(on&&hand.pour)stopPour()},
 on(e,f){(LS[e]=LS[e]||[]).push(f)},off(e,f){LS[e]=(LS[e]||[]).filter(x=>x!==f)},
 active:()=>active,peek,debugInfo,
 // draw a served drink (snapshot from a result) on another canvas; x,y = bottom-centre in that canvas's pixels, s = pixel size
 drawServed(ctx,drink,x,y,s=4){if(!drink)return;const save=cx;cx=ctx;ctx.save();ctx.translate(x,y);ctx.scale(s,s);ctx.imageSmoothingEnabled=false;cupShape(drink.cupT,0,0,drink);ctx.restore();cx=save},
 feedbackHTML,recipes:RECIPES,cfg,
 // for tests and future content
 _debug:{hit,objRect,drawOrder,CTRLS,viewRect,get W(){return W},get hand(){return hand},get cur(){return cur},set cur(v){cur=v},classify,evaluate,objById,put,target,ptr,update,stopShot,go,STEPS:()=>STEPS,guide:()=>guideNow}};
window.Barista=API;
})();
