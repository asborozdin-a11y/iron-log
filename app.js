/* IRON WORLD · ЯДРО v62: Exo 2 + плитка «Сегодня» + навигация с подписями + контраст */

const P_LIST='ironlog_personas', P_CUR='ironlog_persona', LEGACY='ironlog_v1', LEGACY_FLAG='ironlog_legacy_migrated';
const OLD_REPO='iron-log';
let PERSONAS=loadPersonas(), ME=null;
let KEYC=LEGACY, GHKC='ironlog_gh', VKEYC='ironlog_view', PKEYC='ironlog_pending';
let S={sessions:[],measures:[],reminder:null}, cur=1, GH={};

function loadPersonas(){try{return JSON.parse(localStorage.getItem(P_LIST))||[]}catch(e){return[]}}
function savePersonas(){try{localStorage.setItem(P_LIST,JSON.stringify(PERSONAS));return true}catch(e){return false}}
function personaById(id){return PERSONAS.find(p=>p.id===id)}
/* нужна на главной, которая рисуется при старте, до загрузки train.js */
function dayLabel(t){return String(t||'').replace(/^(ПН|ВТ|СР|ЧТ|ПТ|СБ|ВС)\s*·\s*/,'');}
function esc(s){return String(s===undefined||s===null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
function slugName(s){
 const map={'а':'a','б':'b','в':'v','г':'g','д':'d','е':'e','ё':'e','ж':'zh','и':'i','й':'y','к':'k','л':'l','м':'m','н':'n','о':'o','п':'p','р':'r','с':'s','т':'t','у':'u','ф':'f','х':'h','ц':'c','ч':'ch','ш':'sh','щ':'sch','ъ':'','ы':'y','ь':'','э':'e','ю':'yu','я':'ya'};
 return String(s||'').toLowerCase().split('').map(ch=>map[ch]!==undefined?map[ch]:ch).join('').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')||'persona';
}
function exKey(n){return String(n||'').toLowerCase().replace(/[^a-zа-яё0-9]+/g,'-').replace(/^-+|-+$/g,'')||'ex'}

const PRESETS=[
 {key:'alex',name:'ALEX',desc:'мужской пакет · terminator',pack:'default',theme:'terminator',stats:'MALE · 186 CM · 40 Y'},
 {key:'ksy', name:'KSY', desc:'женский пакет · tiffany noir',pack:'oksana',theme:'tiffany-noir',stats:'FEMALE · 153 CM · 50 Y'}
];

const THEMES={
 'terminator':{fx:{ember:[255,120,60],bolt:[185,220,255],boltGlow:'rgba(80,150,255,.95)',flash:[110,165,255],dist:[255,90,40]}},
 'tiffany-noir':{fx:{ember:[110,220,210],bolt:[200,255,250],boltGlow:'rgba(20,184,166,.95)',flash:[120,220,210],dist:[20,184,166]}},
 'tiffany-audrey':{fx:{ember:[20,150,140],bolt:[10,120,115],boltGlow:'rgba(10,150,140,.8)',flash:[140,220,215],dist:[20,150,140]}},
 'rose-champagne':{fx:{ember:[255,150,170],bolt:[255,225,235],boltGlow:'rgba(255,122,156,.9)',flash:[255,170,190],dist:[255,122,156]}}
};
const TH_LIST=['terminator','tiffany-noir','tiffany-audrey','rose-champagne'];
const TH_SW={
 'terminator':'linear-gradient(135deg,#ff2d43 50%,#0a0d10 50%)',
 'tiffany-noir':'linear-gradient(135deg,#17c3bc 50%,#081114 50%)',
 'tiffany-audrey':'linear-gradient(135deg,#0abab5 50%,#f2f6f5 50%)',
 'rose-champagne':'linear-gradient(135deg,#ff7a9c 50%,#120d14 50%)'};

var METRICS_UNIFIED=[
 {k:'w',l:'Вес',u:'кг',rule:'dn'},
 {k:'neck',l:'Шея',u:'см',rule:'up'},
 {k:'chest',l:'Грудь',u:'см',rule:'up'},
 {k:'biceps',l:'Бицепс',u:'см',rule:'up'},
 {k:'fore',l:'Предплечье',u:'см',rule:'up'},
 {k:'waist',l:'Талия',u:'см',rule:'dn'},
 {k:'thigh',l:'Бедро',u:'см',rule:'up'},
 {k:'calf',l:'Голень',u:'см',rule:'up'},
 {k:'glute',l:'Ягодицы',u:'см',rule:'up'}
];
if(typeof window.applyPack!=='function'){window.applyPack=function(){};}
let FXC=THEMES.terminator.fx;
function applyPack(pk){
 if(!pk)return;
 DAYS=pk.DAYS;
 METRICS=METRICS_UNIFIED;
 MACROS=pk.MACROS;
 FOOD=pk.FOOD;
}
function applyTheme(t){document.body.dataset.theme=t;if(typeof applyLook==='function')applyLook();FXC=(THEMES[t]||THEMES.terminator).fx;}
function setTheme(t){
 if(!ME)return; ME.theme=t;
 const p=personaById(ME.id); if(p){p.theme=t;savePersonas();}
 applyTheme(t);renderProfile();
}

/* ==== PIN ==== */
function randSalt(){const a=new Uint8Array(8);crypto.getRandomValues(a);return [...a].map(x=>x.toString(16).padStart(2,'0')).join('')}
async function pinHashFn(pin,salt){
 try{const d=new TextEncoder().encode(salt+':'+pin);const h=await crypto.subtle.digest('SHA-256',d);return [...new Uint8Array(h)].map(x=>x.toString(16).padStart(2,'0')).join('')}
 catch(e){let h=5381;const s=salt+':'+pin;for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return 'fb'+(h>>>0).toString(16)}
}
async function pinVerify(pin,p){return !!(p&&p.pinHash)&&(await pinHashFn(pin,p.pinSalt||''))===p.pinHash}

/* ==== ПРИНУДИТЕЛЬНОЕ ОБНОВЛЕНИЕ ==== */
async function forceUpdate(){
 toast('Загружаю свежую версию…','net');
 try{
  const regs=await navigator.serviceWorker.getRegistrations();
  await Promise.all(regs.map(r=>r.unregister()));
 }catch(e){}
 try{
  const keys=await caches.keys();
  await Promise.all(keys.map(k=>caches.delete(k)));
 }catch(e){}
 try{
  const files=['style.css','app.js','train.js','measure.js','food.js','data.js','manifest.webmanifest','sw.js'];
  await Promise.all(files.map(f=>fetch(f+'?r='+Date.now(),{cache:'reload'}).catch(()=>{})));
 }catch(e){}
 setTimeout(function(){location.reload();},300);
}

/* ==== ФОКУС-ТРАП ==== */
function trapFocus(box, onEscape){
 if(!box) return function(){};
 const sel='button,[href],input,select,textarea,[tabindex]:not([tabindex="-1"])';
 const nodes=function(){return [...box.querySelectorAll(sel)].filter(n=>!n.disabled&&n.offsetParent!==null);};
 setTimeout(function(){try{const f=nodes();f[0]&&f[0].focus({preventScroll:true});}catch(e){}},50);
 const onKey=function(e){
  if(e.key==='Escape'&&onEscape){e.preventDefault();onEscape();return;}
  if(e.key!=='Tab')return;
  const f=nodes();if(!f.length)return;
  const first=f[0],last=f[f.length-1];
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
 };
 box.addEventListener('keydown',onKey);
 return function(){ box.removeEventListener('keydown',onKey); };
}

/* ==== ОНБОРДИНГ-ОБОЛОЧКА ==== */
let onboardTrapCleanup = null;
let onboardKbCleanup = null;
function bindKeyboardFit(box){
 if(!window.visualViewport)return function(){};
 const vv=window.visualViewport;
 const onCh=function(){
  setTimeout(function(){
   const el=box.contains(document.activeElement)?document.activeElement:box.querySelector('input');
   if(el&&el.scrollIntoView)el.scrollIntoView({block:'center',behavior:'smooth'});
  },120);
 };
 vv.addEventListener('resize',onCh);
 vv.addEventListener('scroll',onCh);
 return function(){vv.removeEventListener('resize',onCh);vv.removeEventListener('scroll',onCh);};
}
function onboardShell(html){
 const old=document.getElementById('onboard'); if(old)old.remove();
 if(onboardTrapCleanup){try{onboardTrapCleanup();}catch(e){} onboardTrapCleanup=null;}
 if(onboardKbCleanup){try{onboardKbCleanup();}catch(e){} onboardKbCleanup=null;}
 const b=document.createElement('div');b.id='onboard';
 b.setAttribute('role','dialog');b.setAttribute('aria-modal','true');b.setAttribute('aria-label','Настройка профиля');
 b.innerHTML=`<div class="ob-box">${html}</div>`;
 document.body.appendChild(b);
 onboardTrapCleanup = trapFocus(b, null);
 onboardKbCleanup = bindKeyboardFit(b);
 const origRemove = b.remove.bind(b);
 b.remove = function(){
  if(onboardTrapCleanup){try{onboardTrapCleanup();}catch(e){} onboardTrapCleanup=null;}
  if(onboardKbCleanup){try{onboardKbCleanup();}catch(e){} onboardKbCleanup=null;}
  return origRemove();
 };
 return b;
}

function pinGate(p,done){
 const b=onboardShell(`<div class="ob-title">IRON <span>WORLD</span></div>
  <div class="ob-sub"><span class="ob-lock">[PIN]</span> профиль ${esc(p.name)} защищён</div>
  <label class="ob-lab">Введите PIN-код</label>
  <div class="pin-row"><input id="gate-pin" class="pin-in" type="password" inputmode="numeric" maxlength="4" placeholder="••••" autocomplete="off"></div>
  <div class="mact" style="justify-content:center;margin-top:16px"><button class="ghost" id="gate-upd">Обновить</button><button id="gate-go">Войти</button></div>`);
 /* после 5 неверных попыток — пауза, растущая с каждой ошибкой (хранится в localStorage) */
 const FK='ironlog_pinfail_'+p.id;
 const getFail=()=>{try{return JSON.parse(localStorage.getItem(FK))||{n:0,until:0}}catch(e){return{n:0,until:0}}};
 const go=async()=>{
  const f=getFail(), wait=f.until-Date.now();
  if(wait>0){toast('Слишком много попыток','err',{sub:'Подожди '+Math.ceil(wait/1000)+' сек'});b.querySelector('#gate-pin').value='';return;}
  const ok=await pinVerify(b.querySelector('#gate-pin').value.trim(),p);
  if(ok){try{localStorage.removeItem(FK);}catch(e){} sessionStorage.setItem('ironlog_unlocked_'+p.id,'1');b.remove();done();}
  else{
   const n=f.n+1, until=n>=5?Date.now()+Math.min(30*(n-4),600)*1000:0;
   try{localStorage.setItem(FK,JSON.stringify({n:n,until:until}));}catch(e){}
   toast('Неверный PIN','err');const el=b.querySelector('#gate-pin');el.value='';el.classList.add('shake');setTimeout(()=>el.classList.remove('shake'),350);
  }
 };
 b.querySelector('#gate-go').onclick=go;
 b.querySelector('#gate-upd').onclick=forceUpdate;
 const gin=b.querySelector('#gate-pin');
 let gateBusy=false;
 gin.addEventListener('keydown',e=>{if(e.key==='Enter')go();});
 gin.addEventListener('input',()=>{
  if(gateBusy)return;
  if(gin.value.trim().length===4){
   gateBusy=true;
   go().finally(()=>{gateBusy=false;});
  }
 });
}
function pinSetup(){
 const b=onboardShell(`<div class="ob-title">IRON <span>WORLD</span></div>
  <div class="ob-sub">PIN профиля ${esc(ME.name)}</div>
  ${ME.pinHash?`<label class="ob-lab">Текущий PIN</label><div class="pin-row"><input id="ps-cur" class="pin-in" type="password" inputmode="numeric" maxlength="4" placeholder="••••" autocomplete="off"></div>`:''}
  <label class="ob-lab">Новый PIN (4 цифры)</label><div class="pin-row"><input id="ps-new" class="pin-in" type="password" inputmode="numeric" maxlength="4" placeholder="••••" autocomplete="off"></div>
  <label class="ob-lab">Повторите</label><div class="pin-row"><input id="ps-new2" class="pin-in" type="password" inputmode="numeric" maxlength="4" placeholder="••••" autocomplete="off"></div>
  <div class="mact" style="justify-content:center;margin-top:16px"><button class="ghost" id="ps-cancel">Отмена</button><button id="ps-go">Сохранить</button></div>`);
 b.querySelector('#ps-cancel').onclick=()=>b.remove();
 b.querySelector('#ps-go').onclick=async()=>{
  if(ME.pinHash){const ok=await pinVerify(b.querySelector('#ps-cur').value.trim(),ME);if(!ok){toast('Текущий PIN неверный','err');return;}}
  const n1=b.querySelector('#ps-new').value.trim(),n2=b.querySelector('#ps-new2').value.trim();
  if(!/^\d{4}$/.test(n1)){toast('PIN — ровно 4 цифры','err');return;}
  if(n1!==n2){toast('PIN не совпадает','err');return;}
  const p=personaById(ME.id);
  ME.pinSalt=randSalt();ME.pinHash=await pinHashFn(n1,ME.pinSalt);
  if(p){p.pinHash=ME.pinHash;p.pinSalt=ME.pinSalt;savePersonas();}
  sessionStorage.setItem('ironlog_unlocked_'+ME.id,'1');
  b.remove();renderProfile();toast('PIN установлен','ok');
 };
}
function pinRemove(){
 const b=onboardShell(`<div class="ob-title">IRON <span>WORLD</span></div>
  <div class="ob-sub">снятие PIN профиля ${esc(ME.name)}</div>
  <label class="ob-lab">Текущий PIN</label><div class="pin-row"><input id="pr-cur" class="pin-in" type="password" inputmode="numeric" maxlength="4" placeholder="••••" autocomplete="off"></div>
  <div class="mact" style="justify-content:center;margin-top:16px"><button class="ghost" id="pr-cancel">Отмена</button><button id="pr-go">Снять PIN</button></div>`);
 b.querySelector('#pr-cancel').onclick=()=>b.remove();
 b.querySelector('#pr-go').onclick=async()=>{
  const ok=await pinVerify(b.querySelector('#pr-cur').value.trim(),ME);
  if(!ok){toast('Неверный PIN','err');return;}
  const p=personaById(ME.id);ME.pinHash=null;ME.pinSalt=null;
  if(p){p.pinHash=null;p.pinSalt=null;savePersonas();}
  b.remove();renderProfile();toast('PIN снят','ok');
 };
}

/* ==== ХРАНИЛИЩЕ ==== */
function migrate(S){
 let changed=false;
 if(Array.isArray(S.sessions) && S.sessions.length){
  const defPack = (typeof PACKS!=='undefined' && PACKS.default) ? PACKS.default : null;
  S.sessions = S.sessions.map(s=>{
   if(s && typeof s === 'object' && s.v>=2) return s;
   changed=true;
   const dayId = (s && (s.dayId!==undefined?s.dayId:s.day)) || 1;
   const d = defPack && defPack.DAYS ? defPack.DAYS.find(x=>x.id===dayId) : null;
   const ex = (s && Array.isArray(s.ex)) ? s.ex.map((sets,i)=>{
    const exDef = d && d.ex && d.ex[i] ? d.ex[i] : null;
    return {
     key: exKey(exDef?exDef.n:'ex-'+i), name: exDef?exDef.n:'Упражнение '+(i+1),
     note: exDef?(exDef.note||''):'', sets: Array.isArray(sets)?sets:[]
    };
   }) : [];
   return {
    ts:(s&&s.ts)||Date.now(), v:2, packId:'default', dayId,
    dayTitle: d?d.t:'День '+dayId, ex, cardio:(s&&s.cardio)||null
   };
  });
 }
 return {changed, data:S};
}
function migrateMeasures(D){
 var changed=false;
 (D.measures||[]).forEach(function(m){
  if(!m||!m.v)return;
  if(m.v.bicep!==undefined&&m.v.biceps===undefined){m.v.biceps=m.v.bicep;delete m.v.bicep;changed=true;}
 });
 return changed;
}
function load(){
 const raw = localStorage.getItem(KEYC);
 try{
  const o = JSON.parse(raw);
  if(o){
   if(!Array.isArray(o.sessions))o.sessions=[];
   if(!Array.isArray(o.measures))o.measures=[];
   if(!('reminder' in o))o.reminder=null;
   const m = migrate(o);
   const mm = migrateMeasures(m.data);
   if(m.changed||mm){ try{localStorage.setItem(KEYC,JSON.stringify(m.data));}catch(e){} }
   return m.data;
  }
 }catch(e){
  /* журнал не читается: сохраняем сырую копию, чтобы следующая запись её не затёрла */
  try{localStorage.setItem(KEYC+'_corrupt_'+Date.now(),raw);}catch(e2){}
  setTimeout(function(){toast('Журнал был повреждён','err',{sub:'Копия сохранена, начат новый журнал'});},500);
 }
 return {sessions:[],measures:[],reminder:null};
}
function saveS(){
 try{ fixData(); localStorage.setItem(KEYC, JSON.stringify(S)); return true; }
 catch(e){ toast('Не хватает места на телефоне','err',{sub:'Сделай «Экспорт JSON» и удали старые записи'}); return false; }
}
function loadGH(){try{return JSON.parse(localStorage.getItem(GHKC))||{}}catch(e){return{}}}
/* вибрация: импульсы короче ~20 мс на многих Android не ощущаются, поэтому минимум 20 мс; отключается в профиле */
function hapticOn(){try{return localStorage.getItem('ironlog_haptic')!=='0'}catch(e){return true}}
/* сила вибрации: у разных телефонов моторчики разные, поэтому есть три уровня (множитель длительности) */
const HAPTIC_LV=[{n:'слабая',k:1},{n:'средняя',k:1.6},{n:'сильная',k:2.4}];
function hapticLevel(){try{const v=localStorage.getItem('ironlog_haptic_lvl');if(v!==null&&+v>=0&&+v<HAPTIC_LV.length)return +v;}catch(e){}return 1;}
function haptic(p){
 if(!hapticOn()||!navigator.vibrate)return false;
 try{return navigator.vibrate(Array.isArray(p)?p:Math.max(20,Math.round((p||20)*HAPTIC_LV[hapticLevel()].k)));}catch(e){return false;}
}
function cycleHapticLevel(){
 try{localStorage.setItem('ironlog_haptic_lvl',String((hapticLevel()+1)%HAPTIC_LV.length));}catch(e){}
 renderProfile();
 haptic(40); /* сразу чувствуется новая сила */
}
/* звук таймера отдыха (сигнал в конце паузы): можно выключить */
function soundOn(){try{return localStorage.getItem('ironlog_restsound')!=='0'}catch(e){return true}}
function toggleSound(){
 const on=soundOn();
 try{localStorage.setItem('ironlog_restsound',on?'0':'1');}catch(e){}
 renderProfile();
 if(on&&typeof restHush==='function')restHush();
 if(!on&&typeof restBeep==='function')restBeep(true); /* при включении - сразу слышно, как звучит */
}
/* лёгкий отклик при переключении вкладок, дней и кнопках главной (повторное нажатие на уже активную - без отклика) */
document.addEventListener('click',function(e){
 const b=e.target&&e.target.closest?e.target.closest('#nav button,#tabs button,.day-alt button,.hist-i,.today-btn'):null;
 if(!b||b.classList.contains('on'))return;
 haptic(b.classList.contains('today-btn')?35:25);
});
function toggleHaptic(){
 const on=hapticOn();
 try{localStorage.setItem('ironlog_haptic',on?'0':'1');}catch(e){}
 renderProfile();
 if(!on)haptic(40);
}
/* проверка вибрации с понятным объяснением, если не сработало */
function hapticTest(){
 if(!navigator.vibrate){toast('Браузер не умеет вибрировать','err',{sub:'На iPhone вибрации в браузере нет'});return;}
 if(!hapticOn()){toast('Вибрация выключена','err',{sub:'Включи её строкой выше'});return;}
 let ok=false;
 try{ok=navigator.vibrate([80,60,80]);}catch(e){}
 ok?toast('Телефон должен завибрировать','info',{sub:'Если нет, проверь вибрацию и «Не беспокоить» в настройках телефона'}):toast('Браузер отклонил вибрацию','err');
}
/* версия берётся из кеша service worker (ironlog-vNN), поэтому всегда показывает реально активную */
function showVersion(){
 const el=document.getElementById('appver'); if(!el)return;
 if(!window.caches){el.textContent='версия: —';return;}
 caches.keys().then(function(ks){
  const v=ks.filter(function(k){return /^ironlog-v\d+$/.test(k);}).map(function(k){return +k.slice(9);}).sort(function(x,y){return y-x;})[0];
  el.textContent='версия: '+(v?'v'+v:'—');
 }).catch(function(){});
}
/* ==== СООБЩЕНИЯ ====
   toast(текст, вид, {sub, undo}): ok — готово, pr — рекорд, err — ошибка, undo — удаление с «Вернуть», net — сеть и облако, info — остальное.
   Ошибку и «Вернуть» фоновые сообщения не вытесняют: ждут очереди. */
const T_ICO={
 ok:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
 pr:'<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 5H4.5v1.5A3.5 3.5 0 0 0 8 10M16 5h3.500v1.5A3.5 3.5 0 0 1 16 10M12 13v4M8.500 20h7M12 17v3"/>',
 err:'<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500v5.500M12 16.200v.1"/>',
 undo:'<path d="M5 7h14M10 7V4.500h4V7M7 7l1 12.500h8L17 7"/>',
 net:'<path d="M7 18.500a4.200 4.200 0 0 1-.4-8.400A5.500 5.500 0 0 1 17 9.500a4.500 4.500 0 0 1 .3 9z"/>',
 info:'<circle cx="12" cy="12" r="8.500"/><path d="M12 11v5.500M12 7.700v.1"/>'};
let tNow=null, tT=0, tQ=[];
function toastMs(m,k,o){
 if(k==='err')return 8000;
 if(k==='undo')return 6000;
 return Math.max(k==='pr'?5000:3000,Math.min(6000,1500+(m+(o.sub||'')).length*55));
}
function toast(m,k,o){
 k=k||'info';o=o||{};
 /* «Вернуть» уступает только ошибке и новому удалению; ошибка — ещё и удачному действию (её исправили) */
 const wait=tNow&&((tNow.k==='undo'&&k!=='err'&&k!=='undo')||(tNow.k==='err'&&(k==='info'||k==='net')));
 if(wait){tQ=tQ.filter(x=>x[0]!==m).slice(-2);tQ.push([m,k,o]);return;}
 toastShow(m,k,o);
}
function toastShow(m,k,o){
 clearTimeout(tT);
 const t=document.getElementById('toast');
 t.className='t-'+k;t.setAttribute('role',k==='err'?'alert':'status');t.setAttribute('aria-live',k==='err'?'assertive':'polite');
 t.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+T_ICO[k]+'</svg><div class="t-x"><span></span></div>';
 const x=t.querySelector('.t-x');x.firstChild.textContent=m;
 if(o.sub){const s=document.createElement('small');s.textContent=o.sub;x.appendChild(s);}
 if(o.undo||k==='err'){
  const b=document.createElement('button');b.type='button';
  if(o.undo){b.className='t-act';b.textContent='Вернуть';b.onclick=()=>{toastHide();o.undo();};}
  else{b.className='t-close';b.textContent='✕';b.setAttribute('aria-label','закрыть сообщение');b.onclick=toastHide;}
  t.appendChild(b);
 }
 const me=tNow={k,ms:toastMs(m,k,o)};
 /* пока на кнопке фокус с клавиатуры, сообщение не исчезает */
 const arm=()=>{clearTimeout(tT);tT=setTimeout(()=>{if(tNow!==me)return;if(t.contains(document.activeElement)&&t.querySelector(':focus-visible'))arm();else toastHide();},me.ms);};
 void t.offsetWidth;t.classList.add('show');arm();
}
function toastHide(){
 clearTimeout(tT);tNow=null;document.getElementById('toast').classList.remove('show');
 if(tQ.length)tT=setTimeout(()=>{const n=tQ.shift();if(n&&!tNow)toastShow(n[0],n[1],n[2]);},250);
}
function toastReset(){tQ=[];toastHide();}

/* ==== ВОПРОС В ОКНЕ ПРИЛОЖЕНИЯ ==== ask({t,m,ok,no,danger}).then(да/нет) */
let askNow=null;
function ask(o){
 if(askNow)askDone(false);
 return new Promise(done=>{
  const b=document.getElementById('ask');
  document.getElementById('ask-t').textContent=o.t;document.getElementById('ask-m').textContent=o.m||'';
  const y=document.getElementById('ask-ok');y.textContent=o.ok||'Да';y.classList.toggle('danger',!!o.danger);
  document.getElementById('ask-no').textContent=o.no||'Отмена';
  askNow={done,from:document.activeElement,st:history.state,url:location.href};
  b.classList.add('on');askNow.trap=trapFocus(b,()=>askDone(false));
 });
}
function askDone(v){
 const a=askNow;if(!a)return;askNow=null;
 document.getElementById('ask').classList.remove('on');a.trap();
 if(a.from&&a.from.isConnected&&a.from.focus)a.from.focus({preventScroll:true});
 a.done(v);
}
function curPack(){return (ME&&ME.pack)||'default'}
function inPack(s){return (s.packId||'default')===curPack()}
function lastOf(day){return [...S.sessions].reverse().find(s=>s.dayId===day&&inPack(s))}
/* порядок замеров — по дате замера, а не по моменту ввода (замер задним числом) */
function measKey(m){const t=new Date(m.date+'T08:00').getTime();return isNaN(t)?m.ts:t}
function byMeas(a,b){return measKey(a)-measKey(b)||a.ts-b.ts}
function startDay(id){cur=id;if(lookNew()&&typeof pxStart==='function')pxStart();showView('train');}
function nextDayId(){
 if(typeof DAYS==='undefined'||!DAYS||!DAYS.length)return 1;
 var ps=S.sessions.filter(inPack);
 if(!ps.length)return DAYS[0].id;
 var last=ps.reduce(function(a,b){return b.ts>a.ts?b:a;});
 for(var i=0;i<DAYS.length;i++){if(DAYS[i].id===last.dayId)return DAYS[(i+1)%DAYS.length].id;}
 return DAYS[0].id;
}
/* ==== РЕЖИМЫ НАГРУЗКИ (подтягивания, брусья) ====
   В подходе хранится то, что ввели: [число, повторы]. Смысл числа задаёт ex.mode, ex.bw — вес тела в тот день:
     bw     — свой вес + отягощение: нагрузка = вес тела + число (пусто = без отягощения)
     assist — гравитрон: нагрузка = вес тела − помощь (меньше помощи = прогресс)
     stack  — блок/тренажёр: нагрузка = вес на стеке
     db2    — две гантели: в поле вес ОДНОЙ гантели, нагрузка = ×2 (жим, махи, выпады с гантелями)
   Запись без mode — как раньше: число = вес снаряда; у упражнений «с гантелями» старые записи читаются как db2. */
const LOAD_MODES={
 bw:    {label:'Свой вес +', short:'свой вес', ph:'+кг',    step:2.5, hint:'в поле — дополнительный груз; пусто = без отягощения'},
 assist:{label:'Гравитрон',  short:'гравитрон',ph:'помощь', step:5,   hint:'в поле — вес помощи на стеке; меньше помощи = прогресс'},
 stack: {label:'Блок',       short:'блок',     ph:'кг',     step:5,   hint:'в поле — вес на стеке тренажёра'},
 db2:   {label:'Гантели',    short:'гантели',  ph:'1 шт',   step:2,   hint:'в поле — вес одной гантели; в тоннаж идёт ×2'}
};
function isLoadMode(m){return m==='bw'||m==='assist'||m==='stack'||m==='db2'}
/* упражнение с двумя гантелями — по названию; «одной рукой» и «одной гантелью» — нет */
function isPairDb(name){var t=String(name||'');return /гантел/i.test(t)&&!/одн(ой|у) рук|одн(ой|у) гантел|гантели одной/i.test(t)}
/* режимы упражнения: явно из data.js (modes) или по названию */
function exModes(e){
 if(e&&Array.isArray(e.modes)){const m=e.modes.filter(isLoadMode);if(m.length)return m;}
 if(e&&e.kind!=='time'&&/подтяг|брус/i.test(e.n||''))return ['bw','assist','stack'];
 if(e&&e.kind!=='time'&&isPairDb(e.n))return /блок/i.test(e.n)?['db2','stack']:['db2'];
 return null;
}
function needsBW(m){return m==='bw'||m==='assist'}
/* вес задаётся в карточке (свой вес / гравитрон), а не в форме «доп.» */
function weightInCard(modes){return !!modes&&modes.some(needsBW)}
/* подход засчитан: в «свой вес» хватает повторов; на гравитроне и блоке нужно число; без режима — как раньше */
function setCounts(ex,set){
 if(!Array.isArray(set))return false;
 const m=ex&&ex.mode;
 if(m==='assist'||m==='stack')return set[0]!=='';
 return set[0]!==''||set[1]!=='';
}
/* фактическая нагрузка подхода в кг; null — посчитать нельзя (нет веса тела) */
function effLoad(ex,set){
 const w=(set&&set[0]!=='')?(+set[0]||0):0;
 const m=ex&&(ex.mode||(isPairDb(ex.name||ex.n)?'db2':null));
 if(m==='db2')return Math.round(w*2*10)/10;
 if(m==='bw'){const b=+ex.bw;return b>0?Math.round((b+w)*10)/10:null;}
 if(m==='assist'){const b=+ex.bw;return b>0?Math.max(0,Math.round((b-w)*10)/10):null;}
 return w;
}
/* ПРАВИЛО (все программы и профили): вес тела = последний замер с весом на дату тренировки (день замера включительно),
   введённый вручную — только если такого замера нет. ts не задан — на сегодня */
function dayISO(ts){const d=new Date(ts);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function measuredBW(ts){
 const day=dayISO(ts===undefined?Date.now():ts);let best=null;
 (S.measures||[]).forEach(m=>{const v=m&&m.v?+m.v.w:0;if(v>0&&String(m.date||'')<=day&&(!best||byMeas(m,best)>0))best=m;});
 return best;
}
/* записи журнала приводим к тому же правилу: замер задним числом, правка замера, импорт.
   Замера на ту дату нет — вес в записи не трогаем. Возвращает true, если что-то изменилось */
function fixBW(){
 let ch=false;
 (S.sessions||[]).forEach(s=>{
  let m;
  (s.ex||[]).forEach(x=>{
   if(!needsBW(x.mode))return;
   if(m===undefined)m=measuredBW(s.ts);
   if(m&&+x.bw!==+m.v.w){x.bw=+m.v.w;ch=true;}
  });
 });
 return ch;
}
/* Старые записи профиля ALEX: до v90 (21.12.2026) вес двух гантелей писали одним числом — делим на 2.
   Массонабор — все упражнения с парой гантелей; мост 17.12 — жим сидя, сгибания, молотки.
   Остальное (15.12, болгарские выпады) уже записано за одну. Любая разобранная запись получает mode:'db2',
   поэтому второй раз не делится; старая таблица из облака пересчитается при восстановлении так же. */
const PAIR_SPLIT={who:'alex',before:'2026-12-21',day:'2026-12-17',names:/жим гантелей сидя|сгибания гантелей|молотк/i};
function fixPairDb(){
 if(!ME||slugName(ME.name)!==PAIR_SPLIT.who)return false;
 const todo=[];
 (S.sessions||[]).forEach(s=>{
  const d=dayISO(s.ts);if(d>=PAIR_SPLIT.before)return;
  (s.ex||[]).forEach(x=>{if(!x.mode&&isPairDb(x.name))todo.push([x,s.packId==='default'||(d===PAIR_SPLIT.day&&PAIR_SPLIT.names.test(x.name))]);});
 });
 if(!todo.length)return false;
 /* копия журнала до первого пересчёта */
 const bk='ironlog_bk_pair_'+ME.id;
 try{if(!localStorage.getItem(bk))localStorage.setItem(bk,JSON.stringify(S.sessions));}catch(e){}
 todo.forEach(([x,half])=>{
  if(half)x.sets=x.sets.map(p=>[+p[0]>0?+p[0]/2:p[0],p[1]]);
  x.mode='db2';
 });
 return true;
}
/* приведение журнала к правилам: вес тела по замерам, вес одной гантели */
function fixData(){const a=fixBW(),b=fixPairDb();return a||b;}
function bodyWeight(ts){
 const best=measuredBW(ts);
 if(best)return {v:+best.v.w,src:'замер '+fmtDate(best.date)};
 if(S.bodyweight&&+S.bodyweight.v>0)return {v:+S.bodyweight.v,src:'введён вручную'};
 return null;
}
function vol(s){
 let v=0;
 (s.ex||[]).forEach(e=>{(e.sets||[]).forEach(set=>{
  if(!setCounts(e,set))return;
  v+=(effLoad(e,set)||0)*(+set[1]||0);
 });});
 return Math.round(v);
}
function fmtDate(iso){if(!iso)return'';const[p]=iso.split('T');const a=p.split('-');return a.length===3?`${a[2]}.${a[1]}.${a[0].slice(2)}`:iso}
function fmtDateFull(iso){if(!iso)return'';const[p]=iso.split('T');const a=p.split('-');return a.length===3?`${a[2]}.${a[1]}.${a[0]}`:iso}
/* единый формат: числа с запятой, даты дд.мм (с годом, если не текущий), тоннаж от 1000 кг - в тоннах */
function fmtNum(n){return (+n).toLocaleString('ru-RU',{maximumFractionDigits:1})}
function fmtTon(kg){return kg>=1000?fmtNum(Math.round(kg/100)/10)+' т':fmtNum(kg)+' кг'}
function shortDate(d){
 const x=(d instanceof Date)?d:new Date(String(d).slice(0,10)+'T12:00');
 if(isNaN(x))return '';
 const dd=String(x.getDate()).padStart(2,'0'),mm=String(x.getMonth()+1).padStart(2,'0');
 return x.getFullYear()===new Date().getFullYear()?dd+'.'+mm:dd+'.'+mm+'.'+String(x.getFullYear()).slice(2);
}
function todayISO(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function fxOK(){return !matchMedia('(prefers-reduced-motion: reduce)').matches && localStorage.getItem('ironlog_fxoff')!=='1'}
function toggleFx(){
 var wasOff=localStorage.getItem('ironlog_fxoff')==='1';
 if(wasOff){try{localStorage.removeItem('ironlog_fxoff');}catch(e){}}
 else{
  try{localStorage.setItem('ironlog_fxoff','1');}catch(e){}
  fxStop();
  if(fxCv&&fxCtx)fxCtx.clearRect(0,0,innerWidth,innerHeight);
 }
 if(wasOff)kick();
 renderProfile();
}

/* ==== СЕРИЯ (streak) ==== */
function weekStartOf(t){var d=new Date(t);var day=(d.getDay()+6)%7;return new Date(d.getFullYear(),d.getMonth(),d.getDate()-day).getTime();}
function streakStats(){
 var set={};
 S.sessions.forEach(function(s){
  var d=new Date(s.ts);
  set[new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime()]=1;
 });
 var list=Object.keys(set).map(Number).sort(function(a,b){return b-a;});
 var now=Date.now();
 var week=0;
 list.forEach(function(t){if(now-t<=7*86400000)week++;});
 /* неделя засчитана, если в ней была хотя бы одна тренировка */
 var wset={};
 list.forEach(function(t){wset[weekStartOf(t)]=1;});
 var curW=weekStartOf(now);
 if(!wset[curW])curW=weekStartOf(curW-86400000);
 var weeks=0;
 while(wset[curW]){weeks++;curW=weekStartOf(curW-86400000);}
 return {week:week,weeks:weeks};
}

/* ==== ВАЛИДАЦИЯ ==== */
const num = v => (v === '' || v === null || v === undefined) ? '' : (Number.isFinite(+v) ? +v : '');
function validPackIds(){return (typeof PACKS!=='undefined')?Object.keys(PACKS):['default']}
function validDayIds(){
 const pks = (typeof PACKS!=='undefined')?PACKS:null;
 const ids=new Set();
 if(pks) Object.values(pks).forEach(p=>(p.DAYS||[]).forEach(d=>ids.add(d.id)));
 if(!ids.size){[1,2,3].forEach(i=>ids.add(i));}
 return ids;
}
function sanitizeSession(s){
 if(!s || typeof s !== 'object' || typeof s.ts !== 'number') return null;
 const dayId = +((s.dayId!==undefined?s.dayId:s.day)||1);
 if(!validDayIds().has(dayId)) return null;
 const packId = s.packId && validPackIds().includes(s.packId) ? s.packId : 'default';
 let ex=[];
 if(s.v>=2 && Array.isArray(s.ex)){
  ex = s.ex.slice(0,40).map(e=>{
   if(!e || typeof e!=='object') return null;
   const rec = {
    key: String(e.key||'').slice(0,80),
    name: String(e.name||'Упражнение').slice(0,120),
    note: String(e.note||'').slice(0,200),
    sets: Array.isArray(e.sets)?e.sets.slice(0,12).map(p=>[num(p&&p[0]),num(p&&p[1])]):[]
   };
   /* режим нагрузки и вес тела — только допустимые значения */
   if(isLoadMode(e.mode)){
    rec.mode=e.mode;
    const b=num(e.bw);
    if(b!==''&&b>0&&b<400)rec.bw=b;
   }
   /* дополнительное упражнение или замена */
   if(e.origin==='extra')rec.origin='extra';
   /* своя заметка и число подходов по плану (остальные — добавленные) */
   if(typeof e.cmt==='string'&&e.cmt.trim())rec.cmt=e.cmt.trim().slice(0,200);
   const xs=parseInt(e.xs,10);if(xs>0&&xs<rec.sets.length)rec.xs=xs;
   if(e.origin==='swap'&&e.swapOf&&typeof e.swapOf==='object'&&e.swapOf.name){
    rec.origin='swap';
    rec.swapOf={key:String(e.swapOf.key||exKey(e.swapOf.name)).slice(0,80),name:String(e.swapOf.name).slice(0,120)};
   }
   return rec;
  }).filter(Boolean);
 } else if(Array.isArray(s.ex)){
  const defPack = (typeof PACKS!=='undefined' && PACKS.default)?PACKS.default:null;
  const d = defPack && defPack.DAYS ? defPack.DAYS.find(x=>x.id===dayId) : null;
  ex = s.ex.slice(0,40).map((sets,i)=>{
   const exDef = d && d.ex && d.ex[i] ? d.ex[i] : null;
   return {
    key: exKey(exDef?exDef.n:'ex-'+i),
    name: String(exDef?exDef.n:'Упражнение '+(i+1)).slice(0,120),
    note: String(exDef?(exDef.note||''):'').slice(0,200),
    sets: Array.isArray(sets)?sets.slice(0,12).map(p=>[num(p&&p[0]),num(p&&p[1])]):[]
   };
  });
 }
 const cardio = s.cardio && typeof s.cardio==='object' ? {done:!!s.cardio.done, min:num(s.cardio.min)} : null;
 return {
  ts:s.ts, v:2, packId, dayId,
  dayTitle: String(s.dayTitle||'День '+dayId).slice(0,60),
  ex, cardio
 };
}
function sanitizeMeasure(m){
 if(!m || typeof m!=='object' || typeof m.ts!=='number') return null;
 if(typeof m.date!=='string' || !/^\d{4}-\d{2}-\d{2}/.test(m.date)) return null;
 if(!m.v || typeof m.v!=='object') return null;
 const v={}; Object.keys(m.v).forEach(k=>{v[k]=num(m.v[k]);});
 return {ts:m.ts, date:m.date, v};
}

/* ==== ОНБОРДИНГ ==== */
function onboardCreate(adopt){
 const PK=(typeof PACKS!=='undefined')?PACKS:{default:{label:'базовый'}};
 let params=null;
 const b=onboardShell('');
 function stage1(){
  b.innerHTML=`<div class="ob-box">
   <div class="ob-title">IRON <span>WORLD</span></div>
   <div class="ob-sub">persona setup · выбор оператора</div>
   ${adopt&&localStorage.getItem(LEGACY)&&!localStorage.getItem(LEGACY_FLAG)?`<div class="ob-note">Найден существующий журнал — он привяжется к создаваемому профилю.</div>`:''}
   <div class="ob-presets">${PRESETS.map(pr=>`<button class="ob-preset ${pr.key}" data-k="${pr.key}"><b>${pr.name}</b><small>${pr.desc}</small></button>`).join('')}</div>
   <div class="ob-div">— или —</div>
   <div id="ob-manual" style="display:none;margin-top:12px">
    <label class="ob-lab">Имя оператора</label><input id="ob-name" class="ob-in" maxlength="18" placeholder="ИМЯ">
    <label class="ob-lab">Пакет программ</label>
    <div class="ob-packs">${Object.keys(PK).map(k=>`<button class="ob-pk ${k==='default'?'on':''}" data-p="${k}">${esc(PK[k].label||k)}</button>`).join('')}</div>
    <label class="ob-lab">Тема оформления</label>
    <div class="ob-themes">${TH_LIST.map(t=>`<button class="ob-th ${t==='terminator'?'on':''}" data-t="${t}" style="background:${TH_SW[t]}" title="${t}"></button>`).join('')}</div>
    <div class="mact" style="justify-content:center;margin-top:14px"><button id="ob-manual-go">Далее: PIN</button></div>
   </div>
   <div class="mact" style="justify-content:center;margin-top:12px"><button class="ghost" id="ob-toggle">+ Новый профиль</button></div>
  </div>`;
  let mPack='default', mTheme='terminator';
  b.querySelectorAll('.ob-preset').forEach(btn=>btn.onclick=()=>{
   const pr=PRESETS.find(x=>x.key===btn.dataset.k);
   params={name:pr.name,pack:pr.pack,theme:pr.theme,stats:pr.stats}; stage2();
  });
  b.querySelector('#ob-toggle').onclick=()=>{const m=b.querySelector('#ob-manual');m.style.display=(m.style.display==='none'?'block':'none');};
  b.querySelectorAll('#ob-manual .ob-pk').forEach(pk=>pk.onclick=()=>{
   mPack=pk.dataset.p;
   b.querySelectorAll('#ob-manual .ob-pk').forEach(x=>x.classList.toggle('on',x===pk));
   const dt=(PK[mPack]&&PK[mPack].theme)||'terminator';mTheme=dt;
   b.querySelectorAll('#ob-manual .ob-th').forEach(x=>x.classList.toggle('on',x.dataset.t===dt));
  });
  b.querySelectorAll('#ob-manual .ob-th').forEach(th=>th.onclick=()=>{
   mTheme=th.dataset.t;
   b.querySelectorAll('#ob-manual .ob-th').forEach(x=>x.classList.toggle('on',x===th));
  });
  b.querySelector('#ob-manual-go').onclick=()=>{
   const nm=(b.querySelector('#ob-name').value||'').trim().toUpperCase();
   if(!nm){toast('Введи имя','err');return;}
   params={name:nm,pack:mPack,theme:mTheme,stats:''}; stage2();
  };
  if(onboardTrapCleanup){try{onboardTrapCleanup();}catch(e){}}
  onboardTrapCleanup = trapFocus(b, null);
 }
 function stage2(){
  b.innerHTML=`<div class="ob-box">
   <div class="ob-title">IRON <span>WORLD</span></div>
   <div class="ob-sub">профиль ${esc(params.name)} · защита</div>
   <label class="ob-lab">PIN-код (4 цифры)</label>
   <div class="pin-row"><input id="pin1" class="pin-in" type="password" inputmode="numeric" maxlength="4" placeholder="••••" autocomplete="off"></div>
   <label class="ob-lab">Повторите PIN</label>
   <div class="pin-row"><input id="pin2" class="pin-in" type="password" inputmode="numeric" maxlength="4" placeholder="••••" autocomplete="off"></div>
   <div class="mact" style="justify-content:center;margin-top:16px">
    <button class="ghost" id="pin-back">Назад</button>
    <button class="ghost" id="pin-skip">Пропустить</button>
    <button id="pin-go">Создать профиль</button>
   </div></div>`;
  b.querySelector('#pin-back').onclick=()=>stage1();
  b.querySelector('#pin-skip').onclick=()=>finishCreate('');
  b.querySelector('#pin-go').onclick=()=>finishCreate(b.querySelector('#pin1').value.trim(),b.querySelector('#pin2').value.trim());
  if(onboardTrapCleanup){try{onboardTrapCleanup();}catch(e){}}
  onboardTrapCleanup = trapFocus(b, null);
 }
 async function finishCreate(pin,pin2){
  if(pin===undefined)pin='';
  if(pin!==''){
   if(!/^\d{4}$/.test(pin)){toast('PIN — ровно 4 цифры','err');return;}
   if(pin!==(pin2||'')){toast('PIN не совпадает','err');const el=b.querySelector('#pin2');if(el){el.classList.add('shake');setTimeout(()=>el.classList.remove('shake'),350);}return;}
  }
  let pinHash=null,pinSalt=null;
  if(pin){pinSalt=randSalt();pinHash=await pinHashFn(pin,pinSalt);}
  const p={id:'p'+Date.now(),name:params.name,pack:params.pack,theme:params.theme,stats:params.stats||'',pinHash,pinSalt,created:Date.now()};
  if(adopt&&localStorage.getItem(LEGACY)&&!localStorage.getItem(LEGACY_FLAG)){
   localStorage.setItem('ironlog_d_'+p.id,localStorage.getItem(LEGACY));
   localStorage.setItem(LEGACY_FLAG,p.id);
   if(!p.stats)p.stats='MALE · 186 CM · 40 Y';
  }
  PERSONAS.push(p);savePersonas();b.remove();
  if(pinHash)sessionStorage.setItem('ironlog_unlocked_'+p.id,'1');
  startApp(p.id);
 }
 stage1();
 return b;
}
function onboardSelect(){
 const b=onboardShell(`<div class="ob-title">IRON <span>WORLD</span></div>
  <div class="ob-sub">persona setup · выбор профиля</div>
  <div class="ob-list">${PERSONAS.map(p=>`<button class="ob-p" data-id="${p.id}"><b>${esc(p.name)}</b><small>${p.pinHash?'<span class="ob-lock">[PIN]</span> ':''}${esc(p.stats||'')}</small></button>`).join('')}</div>
  <div class="mact" style="justify-content:center;margin-top:16px"><button class="ghost" id="ob-add">+ Новый профиль</button></div>`);
 b.querySelectorAll('.ob-p').forEach(btn=>btn.onclick=()=>{
  const p=personaById(btn.dataset.id); b.remove();
  if(p.pinHash&&sessionStorage.getItem('ironlog_unlocked_'+p.id)!=='1'){pinGate(p,()=>startApp(p.id));}
  else{startApp(p.id);}
 });
 b.querySelector('#ob-add').onclick=()=>{b.remove();onboardCreate(false);};
}

/* ==== СТАРТ ==== */
/* какой день открыть: с незаконченным черновиком, иначе следующий по очереди */
function pickDay(){
 cur=nextDayId();
 try{const di=draftInfo();if(di&&di.day&&DAYS.some(d=>d.id===+di.day))cur=+di.day;}catch(e){}
}
function startApp(pid){
 toastReset();
 ME=personaById(pid);
 localStorage.setItem(P_CUR,pid);
 KEYC='ironlog_d_'+pid; GHKC='ironlog_gh_'+pid; VKEYC='ironlog_v_'+pid; PKEYC='ironlog_p_'+pid;
 S=load(); GH=loadGH();
 /* сначала программа, потом день: nextDayId считает по DAYS этой программы */
 try{
  const PK=(typeof PACKS!=='undefined')?PACKS:null;
  if(PK&&typeof applyPack==='function')applyPack(PK[ME.pack]||PK.default);
 }catch(e){}
 pickDay();
 /* saveS сам приводит вес тела в записях к замерам; изменилось — обновить и облачную таблицу */
 if(fixData()&&saveS()){try{localStorage.setItem(PKEYC,'1');}catch(e){}}
 applyTheme(ME.theme||'terminator');
 /* навигация с подписями */
 const navBtns=document.querySelectorAll('#nav button[data-v]');
 const labels={'home':'Главная','train':'Тренировки','measure':'Замеры','food':'Питание','profile':'Профиль'};
 navBtns.forEach(b=>{const v=b.dataset.v;b.innerHTML=b.innerHTML+'<span>'+labels[v]+'</span>';});
 const t=document.getElementById('gh-token'); if(t)t.value=GH.token||'';
 const o=document.getElementById('gh-owner'); if(o)o.value=GH.owner||'asborozdin-a11y';
 const r=document.getElementById('gh-repo'); if(r)r.value=GH.repo||'iron-data';
 ghStatus();
 if(GH.token&&localStorage.getItem(PKEYC))setTimeout(function(){if(GH.token&&localStorage.getItem(PKEYC))doSync(false);},0);
 setTimeout(checkCloud,2500);
 checkReminder();armReminderTimer();remStatus();armSaveNag();
 if(fxOK()){ensureCanvas();initParts();nextDist=performance.now()+6000;kick();}
 const hashView=(location.hash||'').replace('#','');
 runBoot(function(){
  /* система выгрузила приложение в фоне и открыла заново без #экрана — возвращаем туда, где был (до 3 часов) */
  let target=(hashView&&VALID_VIEWS.indexOf(hashView)>=0)?hashView:'';
  if(!target){try{const rs=JSON.parse(localStorage.getItem('ironlog_resume_'+ME.id)||'null');if(rs&&VALID_VIEWS.indexOf(rs.v)>=0&&Date.now()-rs.ts<3*3600e3)target=rs.v;}catch(e){}}
  if(!target)target='home';
  showView(target,null,{nofx:true,nohistory:true});
  try{history.replaceState({v:target},'','#'+target);}catch(e){}
 });
}

/* ==== ПРОФИЛИ ==== */
function countFor(p){try{const o=JSON.parse(localStorage.getItem('ironlog_d_'+p.id));return o?((o.sessions||[]).length+(o.measures||[]).length):0}catch(e){return 0}}
function switchPersona(id){localStorage.setItem(P_CUR,id);location.reload();}
/* строки настроек: подпись слева, переключатель или действие справа; нажимается вся строка */
function setSw(k,t,on,fn){return '<button type="button" class="setrow" role="switch" aria-checked="'+on+'" data-k="'+k+'" onclick="'+fn+'"><span>'+t+'</span><i class="sw" aria-hidden="true"></i></button>';}
function setBt(k,t,v,fn){return '<button type="button" class="setrow" data-k="'+k+'" onclick="'+fn+'"><span>'+t+'</span><b>'+esc(v)+'</b></button>';}
function renderProfile(){
 const el=document.getElementById('profileBody'); if(!el)return;
 const fk=document.activeElement&&el.contains(document.activeElement)?document.activeElement.dataset.k:'';
 if(lookNew()&&typeof posterProfileHTML==='function')el.innerHTML=posterProfileHTML();
 else el.innerHTML=PERSONAS.map(p=>`
  <div class="ses">
   <div class="sh"><span class="d">${esc(p.name)}</span>${p.id===ME.id?'<span class="dl up">АКТИВНЫЙ</span>':'<span class="dl eq">НЕАКТИВНЫЙ</span>'}</div>
   <ul><li><span class="n">Записей в журнале</span><span class="w">${countFor(p)}</span></li></ul>
   ${p.id===ME.id?`
    <div class="setl">
     <label class="setf" for="pf-pack">Программа</label>
     <select id="pf-pack" data-k="pack" onchange="setPack(this.value)">${Object.keys(PACKS).map(k=>`<option value="${k}"${ME.pack===k?' selected':''}>${esc(PACKS[k].label||k)}</option>`).join('')}</select>
     <span class="setf">Тема</span>
     <div class="setth">${TH_LIST.map(t=>`<button class="ob-th ${ME.theme===t?'on':''}" style="background:${TH_SW[t]}" title="${t}" aria-label="тема ${t}" aria-pressed="${ME.theme===t}" onclick="setTheme('${t}')"></button>`).join('')}</div>
     ${setSw('look','Новый вид',lookNew(),'toggleLook()')}
     ${setSw('fx','Эффекты',localStorage.getItem('ironlog_fxoff')!=='1','toggleFx()')}
     ${setSw('hap','Вибрация',hapticOn(),'toggleHaptic()')}
     ${hapticOn()?setBt('hapl','Сила вибрации',HAPTIC_LV[hapticLevel()].n,'cycleHapticLevel()')+setBt('hapt','Проверить вибрацию','▸','hapticTest()'):''}
     ${setSw('snd','Звук отдыха',soundOn(),'toggleSound()')}
     ${setSw('nag','Напомнить сохранить тренировку',nagOn(),'toggleNag()')}
     ${setBt('pin','PIN-код',ME.pinHash?'сменить':'установить','pinSetup()')}
     ${ME.pinHash?setBt('pinx','Убрать PIN-код','снять','pinRemove()'):''}
    </div>`
   :`<div class="mact" style="justify-content:flex-start;margin-top:10px"><button class="ghost" onclick="switchPersona('${p.id}')">Открыть профиль</button></div>`}
  </div>`).join('')+
  `<div class="actions"><button class="ghost" onclick="onboardCreate(false)">+ Добавить профиль</button></div>
   <div class="ver"><span id="appver">версия: …</span><button class="ob-pk" onclick="forceUpdate()">обновить приложение</button></div>`;
 showVersion();if(typeof fitMore==='function')fitMore();
 if(fk){const f=el.querySelector('[data-k="'+fk+'"]');if(f)f.focus({preventScroll:true});}
}
function setPack(k){
 if(!ME||typeof PACKS==='undefined'||!PACKS[k])return;
 if(typeof saveDraftDebounced!=='undefined'&&saveDraftDebounced.flush)saveDraftDebounced.flush();
 ME.pack=k;
 const p=personaById(ME.id);
 if(p){ p.pack=k; if(k==='oksana'&&!p.stats)p.stats='FEMALE · 153 CM · 50 Y'; savePersonas(); }
 applyPack(PACKS[k]);
 pickDay();
 renderProfile();
 toast('Программа изменена','ok',{sub:PACKS[k].label||k});
}

/* ==== FX ==== */
let fxCv=null,fxCtx=null,parts=[],bolts=[],flash=0,distFlash=0,loopOn=false,nextDist=0,fxRaf=0;
function fxStop(){if(fxRaf){cancelAnimationFrame(fxRaf);fxRaf=0;}loopOn=false;}
function ensureCanvas(){
 if(fxCv)return;
 fxCv=document.createElement('canvas');fxCv.id='fxcanvas';
 fxCv.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:115;mix-blend-mode:screen';
 document.body.appendChild(fxCv);fxCtx=fxCv.getContext('2d');fxSize();
 addEventListener('resize',fxSize);
}
function fxSize(){const dpr=Math.min(devicePixelRatio||1,2);fxCv.width=innerWidth*dpr;fxCv.height=innerHeight*dpr;fxCtx.setTransform(dpr,0,0,dpr,0,0);}
function newPart(top){return{x:Math.random()*innerWidth,y:top?Math.random()*innerHeight:innerHeight+8,v:.12+Math.random()*.3,s:1+Math.random()*1.6,a:.18+Math.random()*.35,f:Math.random()*6.28}}
function initParts(){parts=Array.from({length:24},()=>newPart(true));}
function bolt(x,y,angle,len,width,depth){
 const pts=[[x,y]];let cx=x,cy=y,a=angle;const steps=(8+Math.random()*10)|0;
 for(let i=0;i<steps;i++){
  a+=(Math.random()-.5)*1.15;const s=len/steps;cx+=Math.cos(a)*s;cy+=Math.sin(a)*s;pts.push([cx,cy]);
  if(depth>0&&Math.random()<.16)bolt(cx,cy,a+(Math.random()<.5?-1:1)*(.6+Math.random()*.8),len*.35,width*.5,depth-1);
 }
 bolts.push({pts,w:width,life:1});
}
function eyeFlare(){const w=document.querySelector('.eye-wrap');if(w){w.classList.add('flare');setTimeout(()=>w.classList.remove('flare'),450);}}
function fireReward(x,y,pr){
 if(!fxOK())return; ensureCanvas();
 const n=pr?3:1;
 for(let i=0;i<n;i++)bolt(x,y,-Math.PI/2+(Math.random()-.5)*1.7,Math.max(innerWidth,innerHeight)*(.3+Math.random()*.35),2.4,2);
 flash=Math.max(flash,pr?1.5:0.9); eyeFlare();kick();
}
function fxLoop(t){
 fxRaf=0;
 if(document.hidden){loopOn=false;return;}
 fxCtx.clearRect(0,0,innerWidth,innerHeight);
 for(const p of parts){
  p.y-=p.v;p.f+=.05;const tw=p.a*(.6+.4*Math.sin(p.f));
  const g=FXC.ember[1]+(((p.f*37)|0)%70);
  fxCtx.fillStyle=`rgba(${FXC.ember[0]},${g},${FXC.ember[2]},${tw.toFixed(3)})`;
  fxCtx.fillRect(p.x,p.y,p.s,p.s);
  if(p.y<-8)Object.assign(p,newPart(false));
 }
 if(t>=nextDist){nextDist=t+18000+Math.random()*22000;distFlash=1;}
 if(distFlash>0){
  const g=fxCtx.createRadialGradient(innerWidth/2,innerHeight+60,10,innerWidth/2,innerHeight+60,innerHeight*.7);
  g.addColorStop(0,`rgba(${FXC.dist[0]},${FXC.dist[1]},${FXC.dist[2]},${(distFlash*.10).toFixed(3)})`);
  g.addColorStop(1,`rgba(${FXC.dist[0]},${FXC.dist[1]},${FXC.dist[2]},0)`);
  fxCtx.fillStyle=g;fxCtx.fillRect(0,0,innerWidth,innerHeight);distFlash-=.02;
 }
 if(flash>0){
  fxCtx.fillStyle=`rgba(${FXC.flash[0]},${FXC.flash[1]},${FXC.flash[2]},${(Math.min(flash,1.6)*0.11).toFixed(3)})`;
  fxCtx.fillRect(0,0,innerWidth,innerHeight);flash-=.07;
 }
 bolts=bolts.filter(b=>b.life>0);
 for(const b of bolts){
  fxCtx.shadowColor=FXC.boltGlow;fxCtx.shadowBlur=16*b.life;
  fxCtx.strokeStyle=`rgba(${FXC.bolt[0]},${FXC.bolt[1]},${FXC.bolt[2]},${b.life.toFixed(3)})`;
  fxCtx.lineWidth=b.w;fxCtx.beginPath();
  b.pts.forEach((p,i)=>i?fxCtx.lineTo(p[0],p[1]):fxCtx.moveTo(p[0],p[1]));
  fxCtx.stroke();
  fxCtx.strokeStyle=`rgba(255,255,255,${(b.life*.9).toFixed(3)})`;
  fxCtx.lineWidth=b.w*.4;fxCtx.stroke();
  b.life-=.085;
 }
 fxCtx.shadowBlur=0; fxRaf=requestAnimationFrame(fxLoop);
}
function kick(){if(!fxRaf&&fxCtx&&fxOK()){loopOn=true;fxRaf=requestAnimationFrame(fxLoop);}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)fxStop();else kick();});

/* ==== BOOT ==== */
function runBoot(done){
 const bkey='ironlog_boot_'+(ME?ME.id:'x');
 const today=todayISO();
 let lastB='';try{lastB=localStorage.getItem(bkey)||'';}catch(e){}
 if(lastB===today||!fxOK()){document.body.classList.add('booted');done&&done();return;}
 try{localStorage.setItem(bkey,today);}catch(e){}
 const b=document.createElement('div');b.id='boot';
 const lines=['> CYBERDYNE TACTICAL CORE · ONLINE',
  `> PERSONA: ${ME?esc(ME.name):'—'}`,
  `> THEME: ${(ME&&ME.theme||'terminator').toUpperCase()}`,
  `> SECURITY: ${ME&&ME.pinHash?'PIN LOCK ON':'OPEN'}`,
  `> SCHEMA: v2 · METRICS: 9`,
  `> MUSCLE DB: ${S.sessions.length} SESSIONS LOADED`,
  `> CLOUD LINK: ${GH.token?'SYNC ON':'SYNC OFF'}`];
 b.innerHTML=`<div class="b-lines">${lines.map((l,i)=>`<div style="animation-delay:${i*100}ms">${l}</div>`).join('')}</div>
  <div class="b-bar"><i></i></div><div class="b-skip">тап — пропуск</div>`;
 document.body.appendChild(b);
 let fin=false;
 const finish=()=>{if(fin)return;fin=true;b.classList.add('off');setTimeout(()=>b.remove(),320);document.body.classList.add('booted');done&&done();};
 b.addEventListener('pointerdown',finish);
 setTimeout(finish,1100);
}
function fxTarget(x,y,done){
 const r=document.createElement('div');r.className='reticle';
 r.style.left=x+'px';r.style.top=y+'px';
 r.innerHTML='<i></i><i></i><i></i><i></i><b></b>';
 document.body.appendChild(r);
 const sc=document.createElement('div');sc.className='scanline';document.body.appendChild(sc);
 requestAnimationFrame(()=>{r.classList.add('go');sc.classList.add('go');});
 setTimeout(done,130);
 setTimeout(()=>{r.remove();sc.remove();},650);
}

/* ==== НАВИГАЦИЯ ==== */
const VALID_VIEWS = ['home','train','measure','food','profile'];
function showView(v, ev, opts){
 opts = opts || {};
 if(VALID_VIEWS.indexOf(v)<0) v = 'home';
 const apply = () => {
  document.body.dataset.view = v;
  try{if(ME)localStorage.setItem('ironlog_resume_'+ME.id,JSON.stringify({v:v,ts:Date.now()}));}catch(e){}
  document.querySelectorAll('.view').forEach(x=>x.classList.remove('on','reveal'));
  const view = document.getElementById('view-'+v);
  view.classList.add('on'); void view.offsetWidth; view.classList.add('reveal');
  setTimeout(()=>view.classList.remove('reveal'),600);
  document.querySelectorAll('#nav button[data-v]').forEach(b=>b.classList.toggle('on',b.dataset.v===v));
  if(v==='train')renderTrain();
  if(v==='measure')renderMeasure();
  if(v==='home')renderHome();
  if(v==='profile')renderProfile();
  if(v==='food')renderFood();
  scrollTo({top:0}); checkReminder();
  if(!opts.fromPop && !opts.nohistory){
   try{ history.pushState({v}, '', '#'+v); }catch(e){}
  }
 };
 if(opts.nofx || !fxOK()){ apply(); return; }
 let x=innerWidth/2, y=innerHeight/2;
 if(ev && ev.currentTarget){const r=ev.currentTarget.getBoundingClientRect();x=r.left+r.width/2;y=r.top+r.height/2;}
 fxTarget(x,y, apply);
}
addEventListener('popstate', e=>{
 /* «назад» при открытом итоге закрывает только его */
 if(!askNow&&typeof sumOnPop==='function'&&sumOnPop())return;
 /* «назад» при открытом вопросе — ответ «нет», экран остаётся */
 if(askNow){const a=askNow;try{history.pushState(a.st,'',a.url);}catch(x){}askDone(false);return;}
 if(typeof edOnPop==='function'&&edOnPop())return;
 /* нет состояния (переход по #ссылке, например из уведомления) - берём экран из адреса */
 const hv = (location.hash||'').replace('#','');
 const v = (e.state && e.state.v && VALID_VIEWS.indexOf(e.state.v)>=0) ? e.state.v : (VALID_VIEWS.indexOf(hv)>=0 ? hv : 'home');
 showView(v, null, {fromPop:true, nofx:true, nohistory:true});
});

function renderHome(){
 if(lookNew()){renderPoster();return;}
 const mine=S.sessions.filter(inPack);
 const last=mine.length?[...mine].sort((a,b)=>b.ts-a.ts)[0]:null;
 const lm=S.measures.length?[...S.measures].sort((a,b)=>byMeas(b,a))[0]:null;
 const bwm=measuredBW();
 const st=streakStats();
 const nextDay=nextDayId();
 const nextDayObj=(typeof DAYS!=='undefined')?DAYS.find(d=>d.id===nextDay):null;
 const nextLabel=nextDayObj?(nextDayObj.t.replace(/^(ПН|ВТ|СР|ЧТ|ПТ|СБ|ВС)\s*·\s*/,'')):'';
 const nextSub=nextDayObj?nextDayObj.sub:'';
 
 const days=(typeof DAYS!=='undefined'?DAYS:[]);
 const altDays=days.filter(function(d){return d.id!==nextDay;}).map(function(d){return '<button onclick="startDay('+d.id+')">'+esc(dayLabel(d.t))+'</button>';}).join('');
 const shortSub=nextSub.split(' · объём')[0];
 /* цель недели = PER_WEEK программы, иначе число её дней; точки заполняются тренировками текущей недели */
 const wkStart=weekStartOf(Date.now());
 const wkDone=mine.filter(function(s){return s.ts>=wkStart;}).length;
 const wkGoal=(PACKS[curPack()]&&PACKS[curPack()].PER_WEEK)||days.length||3, wkShown=Math.min(wkDone,wkGoal);
 let wkDots='';for(let i=0;i<wkGoal;i++)wkDots+='<i class="wk-d'+(i<wkDone?' on':'')+'"></i>';
 const wkText=wkDone>=wkGoal?'цель выполнена':(wkDone?'ещё '+(wkGoal-wkDone):'начни с сегодняшней');
 const weekHtml='<div class="wk" role="img" aria-label="Эта неделя: '+wkShown+' из '+wkGoal+' тренировок"><span class="wk-dots">'+wkDots+'</span><span class="wk-t">На этой неделе '+wkShown+' из '+wkGoal+' · '+wkText+'</span></div>';
 const streakChip=st.weeks?'<div class="streak-chip" title="недель подряд с тренировками"><b>'+st.weeks+'</b> нед подряд</div>':'';
 const todayHtml=`<div class="today-card">
  <div class="tc-head"><h2>Сегодня: ${esc(nextLabel)}</h2>${streakChip}</div>
  <div class="today-sub">${esc(shortSub)}</div>
  ${weekHtml}
  <button class="today-btn" onclick="startDay(${nextDay})">Начать: ${esc(nextLabel)} ▸</button>
  <div class="day-alt"><span>Другой день</span>${altDays}</div>
  <div class="today-stats">
   <div class="stat"><b>${st.week}</b><span>тренировок за 7 дней</span></div>
   <button type="button" class="stat stat-w" id="qw-open" aria-expanded="false" aria-controls="qw" onclick="toggleQW()"><b>${bwm?fmtNum(+bwm.v.w)+' кг':'—'}</b><span>вес ${bwm?'· '+shortDate(bwm.date):'тела'}</span><em>записать</em></button>
   <div class="stat"><b>${last?fmtTon(vol(last)):'—'}</b><span>тоннаж, последняя</span></div>
  </div>
  <form class="qw" id="qw" novalidate hidden onsubmit="return saveQW()">
   <label for="qw-in">Вес сегодня, кг</label>
   <div><input type="number" id="qw-in" inputmode="decimal" step="0.1" min="30" max="300" placeholder="${bwm?fmtNum(+bwm.v.w):'кг'}" enterkeyhint="done"><button type="submit">Сохранить</button></div>
  </form></div>`;

 /* облако видно на главной только когда есть что сообщить */
 const cloudWarn=(GH.token&&localStorage.getItem(PKEYC))?'<div class="hs-warn">облако: есть несинхронизированные данные</div>':'';
 document.getElementById('hstatus').innerHTML=cloudNewHtml()+todayHtml+cloudWarn;
 /* история - подписи под иконками: дата и значение последней записи */
 document.getElementById('ms-train').innerHTML=last?shortDate(new Date(last.ts))+'<br>'+fmtTon(vol(last)):'нет записей';
 document.getElementById('ms-meas').innerHTML=lm?shortDate(lm.date)+'<br>'+(lm.v.w?fmtNum(lm.v.w)+' кг':'замер'):'нет записей';
}

/* быстрый ввод веса тела: пишет в замер на сегодня (есть — обновляет вес, нет — создаёт) */
function toggleQW(){
 const f=document.getElementById('qw'),b=document.getElementById('qw-open');if(!f)return;
 f.hidden=!f.hidden;b.setAttribute('aria-expanded',f.hidden?'false':'true');
 if(!f.hidden)document.getElementById('qw-in').focus();
}
function saveQW(){
 const el=document.getElementById('qw-in'),v=Math.round(parseFloat(String(el.value).replace(',','.'))*10)/10;
 if(!(v>=30&&v<=300)){toast('Вес тела — от 30 до 300 кг','err');el.focus();return false;}
 const day=todayISO(),was=JSON.stringify(S.measures);
 const m=S.measures.filter(x=>x.date===day).sort((a,b)=>b.ts-a.ts)[0];
 /* вес — во все записи этого дня не дублируем: он один, в последней */
 S.measures.forEach(x=>{if(x.date===day&&x!==m&&x.v)delete x.v.w;});
 if(m)m.v.w=v;else S.measures.push({ts:Date.now(),date:day,v:{w:v}});
 S.measures.sort(byMeas);
 if(!saveS()){S.measures=JSON.parse(was);return false;}
 renderHome();haptic(25);toast('Вес сохранён: '+fmtNum(v)+' кг','ok');scheduleSync();
 return false;
}

/* ==== ПЛАШКА «В ОБЛАКЕ НОВЫЕ ЗАПИСИ» ==== */
let cloudNew=null, cloudAt=0, cloudHide='';
function plural(n,a,b,c){const x=n%100,y=n%10;return (x>10&&x<20)?c:(y===1?a:(y>1&&y<5?b:c));}
function cloudNewHtml(){
 if(!cloudNew||cloudNew.sig===cloudHide)return '';
 const p=[];
 if(cloudNew.s)p.push(cloudNew.s+' '+plural(cloudNew.s,'тренировка','тренировки','тренировок'));
 if(cloudNew.m)p.push(cloudNew.m+' '+plural(cloudNew.m,'замер','замера','замеров'));
 return '<div class="cloudnew" role="status"><span>В облаке есть новое: <b>'+p.join(', ')+'</b></span><div><button type="button" onclick="cloudLoad()">Загрузить</button><button type="button" class="cn-x" onclick="cloudSkip()" aria-label="скрыть">✕</button></div></div>';
}
function cloudSkip(){cloudHide=cloudNew?cloudNew.sig:'';renderHome();}
function cloudLoad(){ghRestore(true);}
/* сверяем облако с телефоном: при запуске, при появлении сети и при возврате (не чаще раза в 30 минут).
   Пропускаем, если записи только что удалены на телефоне и облако ещё не обновлено */
async function checkCloud(){
 if(!GH.token||!navigator.onLine||Date.now()-cloudAt<18e5)return;
 if(localStorage.getItem(forceKey())==='1')return;
 cloudAt=Date.now();
 const id=ME.id;
 try{
  const n=cloudDiff(await cloudFetch());
  if(!ME||ME.id!==id)return;
  cloudNew=(n.ses.length||n.mes.length)?{s:n.ses.length,m:n.mes.length,sig:n.ses.map(x=>x.ts).concat(n.mes.map(x=>x.date)).join()}:null;
  if(document.body.dataset.view==='home'&&(!document.getElementById('qw')||document.getElementById('qw').hidden))renderHome();
 }catch(e){cloudAt=0;}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&ME)checkCloud();});

/* ==== GitHub sync ==== */
function b64utf8(s){const b=new TextEncoder().encode(s);let bin='';for(let i=0;i<b.length;i++)bin+=String.fromCharCode(b[i]);return btoa(bin)}
async function ghSha(path){
 const r=await fetch('https://api.github.com/repos/'+GH.owner+'/'+GH.repo+'/git/trees/HEAD?recursive=1',{
  headers:{'Authorization':'Bearer '+GH.token,'Accept':'application/vnd.github+json'}
 });
 if(!r.ok)throw r.status;
 const j=await r.json();
 const f=(j.tree||[]).find(function(x){return x.path===path;});
 return f?f.sha:null;
}
async function ghPut(path,content){
 const base='https://api.github.com/repos/'+GH.owner+'/'+GH.repo+'/contents/'+path;
 const h={'Authorization':'Bearer '+GH.token,'Accept':'application/vnd.github+json'};
 let sha=null;
 const g=await fetch(base,{headers:h});
 if(g.ok){
  const gt=await g.text();
  try{
   const gj=JSON.parse(gt);sha=gj.sha||null;
   /* содержимое не изменилось — не плодим пустые коммиты */
   if(gj.content&&gj.content.replace(/\s/g,'')===b64utf8(content))return;
  }catch(e){sha=null;}
  if(!sha){try{sha=await ghSha(path);}catch(e){}}
 } else if(g.status!==404)throw g.status;
 const body={message:'sync: auto-update '+path,content:b64utf8(content)};
 if(sha)body.sha=sha;
 const r=await fetch(base,{method:'PUT',headers:{...h,'Content-Type':'application/json'},body:JSON.stringify(body)});
 if(r.status===409){
  sha=null;
  try{sha=await ghSha(path);}catch(e){}
  if(!sha)throw 409;
  const body2={message:'sync: auto-update '+path,content:b64utf8(content),sha:sha};
  const r2=await fetch(base,{method:'PUT',headers:{...h,'Content-Type':'application/json'},body:JSON.stringify(body2)});
  if(!r2.ok)throw r2.status;
 } else if(!r.ok)throw r.status;
}
async function ghDelete(owner,repo,path){
 const h={'Authorization':'Bearer '+GH.token,'Accept':'application/vnd.github+json'};
 const g=await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/${path}`,{headers:h});
 if(g.status===404)return true; if(!g.ok)return false;
 const j=await g.json();
 const d=await fetch(`https://api.github.com/repos/${owner}/${repo}/contents/${path}`,{method:'DELETE',headers:{...h,'Content-Type':'application/json'},body:JSON.stringify({message:'purge',sha:j.sha})});
 return d.ok;
}
function csvEsc(v){v=(v===undefined||v===null)?'':String(v);return /[",;\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}
function buildTrainCSV(){
 /* новые колонки — в конце: старые CSV читаются как раньше */
 const rows=[['Дата','Время','День','Упражнение','Подход','Вес_кг','Повторы','Примечание','Режим','Вес_тела_кг','Нагрузка_кг','Тип','Вместо','Комментарий','Доп_подход']];
 [...S.sessions].sort((a,b)=>a.ts-b.ts).forEach(s=>{
  const dt=new Date(s.ts);
  const ds=dt.toLocaleDateString('ru-RU'), tm=dt.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});
  (s.ex||[]).forEach(ex=>{
   (ex.sets||[]).forEach((set,k)=>{
    if(set[0]===''&&set[1]==='')return;
    const m=isLoadMode(ex.mode)?ex.mode:'';
    const L=m?effLoad(ex,set):'';
    const org=ex.origin==='extra'?'доп.':ex.origin==='swap'?'замена':'';
    rows.push([ds,tm,s.dayTitle,ex.name,k+1,set[0],set[1],ex.note||'',m,m&&ex.bw?ex.bw:'',L===null?'':L,org,ex.origin==='swap'&&ex.swapOf?ex.swapOf.name:'',ex.cmt||'',ex.xs&&k>=ex.xs?'да':'']);
   });
  });
  if(s.cardio)rows.push([ds,tm,s.dayTitle,'Кардио (заминка)','','','',s.cardio.done?(s.cardio.min!==''?s.cardio.min+' мин':'выполнено'):'пропущено']);
 });
 return rows.map(r=>r.map(csvEsc).join(',')).join('\r\n');
}
function allMetricDefs(){
 var seen={},seenLabel={},order=[];
 METRICS.forEach(function(mt){if(!seen[mt.k]&&!seenLabel[mt.l+'_'+mt.u]){seen[mt.k]=mt;seenLabel[mt.l+'_'+mt.u]=1;order.push(mt.k);}});
 S.measures.forEach(function(m){
  Object.keys(m.v||{}).forEach(function(k){
   if(seen[k])return;
   var def=null;
   if(typeof PACKS!=='undefined'){
    Object.keys(PACKS).forEach(function(pk){
     (PACKS[pk].METRICS||[]).forEach(function(mt){if(mt.k===k&&!def)def=mt;});
    });
   }
   def=def||{k:k,l:k,u:''};
   var lab=def.l+'_'+def.u;
   if(seenLabel[lab])return;
   seen[k]=def;seenLabel[lab]=1;
   order.push(k);
  });
 });
 return order.map(function(k){return seen[k];});
}
function METRICS_HEADER(){return ['Дата'].concat(allMetricDefs().map(function(mt){return mt.l+'_'+mt.u;}))}
function buildMeasCSV(){
 var defs=allMetricDefs();
 var rows=[METRICS_HEADER()];
 [...S.measures].sort((a,b)=>a.ts-b.ts).forEach(function(m){
  rows.push([fmtDateFull(m.date)].concat(defs.map(function(mt){return m.v[mt.k];})));
 });
 return rows.map(function(r){return r.map(csvEsc).join(',');}).join('\r\n');
}
let syncT=null;
function forceKey(){return 'ironlog_f_'+(ME?ME.id:'x')}
/* для «Вернуть»: тот же профиль и прежняя защита облака от уменьшения */
function undoFlag(){
 const id=ME.id;let was=null;try{was=localStorage.getItem(forceKey());}catch(e){}
 return {ok:()=>!!ME&&ME.id===id,restore:()=>{if(was!=='1')try{localStorage.removeItem(forceKey());}catch(e){}}};
}
/* осознанное удаление данных: следующая синхронизация вправе уменьшить облако */
function allowOverwrite(){try{localStorage.setItem(forceKey(),'1');}catch(e){}}
function csvRows(t){return t?Math.max(0,String(t).split(/\r?\n/).filter(function(l){return l.trim()!=='';}).length-1):0}
function scheduleSync(){
 if(!GH.token)return;
 try{localStorage.setItem(PKEYC,'1');}catch(e){}
 clearTimeout(syncT); syncT=setTimeout(()=>doSync(false),1500); ghStatus();
}
async function doSync(manual){
 if(!GH.token){if(manual)toast('Сначала подключи токен GitHub','err');return;}
 if(!navigator.onLine){if(manual)toast('Нет сети','net',{sub:'Облако обновится позже'});return;}
 const sl=slugName(ME?ME.name:'persona');
 if(!S.sessions.length&&!S.measures.length){
  let cloudHas=false;
  try{
   const t=await ghGet('trainings-'+sl+'.csv');
   if(t&&t.split(/\r?\n/).filter(function(l){return l.trim()!=='';}).length>1)cloudHas=true;
  }catch(e){}
  if(cloudHas){
   if(manual)toast('На телефоне нет записей','err',{sub:'Нажми «Восстановить из облака»'});
   return;
  }
 }
 try{
  const tCSV=buildTrainCSV(), mCSV=buildMeasCSV();
  /* защита: не затираем облако, если там записей больше, чем локально (новое устройство, частичные данные) */
  if(localStorage.getItem(forceKey())!=='1'){
   const lt=csvRows(tCSV), lm=csvRows(mCSV);
   const nt=csvRows(await ghGet('trainings-'+sl+'.csv')), nm=csvRows(await ghGet('measures-'+sl+'.csv'));
   if(nt>lt||nm>lm){
    const msg='В облаке больше записей (трен. '+nt+', зам. '+nm+'), чем локально ('+lt+' / '+lm+').';
    if(!manual){
     try{localStorage.removeItem(PKEYC);}catch(e){}
     toast('Облако не обновлено: там больше записей','err',{sub:'«Профиль» → «Восстановить из облака»'});
     ghStatus();return;
    }
    if(!await ask({t:'Перезаписать облако?',m:msg+' Прежняя версия останется в истории GitHub.',ok:'Перезаписать',danger:true}))return;
   }
  }
  await ghPut('trainings-'+sl+'.csv',tCSV);
  await ghPut('measures-'+sl+'.csv',mCSV);
  try{localStorage.removeItem(forceKey());localStorage.removeItem(PKEYC);}catch(e){}
  if(manual)toast('Облако обновлено','ok');
 }catch(e){
  try{localStorage.setItem(PKEYC,'1');}catch(e){}
  manual?toast('Облако не обновилось','err',{sub:cloudErr(e)}):toast('Облако пока не обновилось','net',{sub:'Повторю позже'});
 }
 ghStatus();
}
function cloudErr(e){
 const s=String((e&&e.message)||e);
 if(/401/.test(s))return 'Токен GitHub не подошёл или истёк';
 if(/403|404/.test(s))return 'У токена нет доступа к хранилищу';
 if(/fetch|network|load failed/i.test(s))return 'Нет связи с GitHub, попробуй позже';
 return s.slice(0,120);
}
async function purgePublic(){
 if(!GH.token){toast('Сначала подключи токен GitHub','err');return;}
 if(!await ask({t:'Удалить старые файлы?',m:'Дубликаты без приставки из '+GH.repo+' и публичные CSV из '+OLD_REPO+'.',ok:'Удалить',danger:true}))return;
 const o=GH.owner||'asborozdin-a11y';
 const targets=[[o,GH.repo||'iron-data','trainings.csv'],[o,GH.repo||'iron-data','measures.csv'],[o,OLD_REPO,'trainings.csv'],[o,OLD_REPO,'measures.csv']];
 let ok=0,fail=0;
 for(const [ow,rp,p] of targets){try{if(await ghDelete(ow,rp,p))ok++;else fail++;}catch(e){fail++;}}
 fail?toast('Удалено не всё','err',{sub:`Файлов удалено: ${ok}, с ошибкой: ${fail}`}):toast('Старые файлы удалены','ok',{sub:'Файлов: '+ok});
}
function ghSave(){
 GH={token:document.getElementById('gh-token').value.trim(),
     owner:document.getElementById('gh-owner').value.trim()||'asborozdin-a11y',
     repo:document.getElementById('gh-repo').value.trim()||'iron-data'};
 try{localStorage.setItem(GHKC,JSON.stringify(GH));}catch(e){toast('Не удалось сохранить','err');return;}
 toast('Настройки сохранены','ok'); ghStatus();
 if(GH.token)doSync(true);
}
function ghStatus(){
 const el=document.getElementById('gh-status'); if(!el)return;
 const sl=slugName(ME?ME.name:'persona');
 el.innerHTML=!GH.token?'статус: <b>не подключено</b> — вставь токен один раз':
  `статус: <b>подключено</b> · ${esc(GH.owner)}/${esc(GH.repo)}<br>файлы: trainings-${esc(sl)}.csv · measures-${esc(sl)}.csv<br>${localStorage.getItem(PKEYC)?'есть несинхронизированные данные — жду сеть':'всё синхронизировано'}`;
}

/* ==== НАПОМИНАНИЯ ==== */
const REPN={none:'разово',daily:'ежедневно',every2:'через день',weekly:'еженедельно',monthly:'ежемесячно'};
/* n-е наступление напоминания от базовой даты b; null - если повтор неизвестен */
function remOccur(b,n,repeat){
 const d=new Date(b);
 if(repeat==='daily')d.setDate(b.getDate()+n);
 else if(repeat==='every2')d.setDate(b.getDate()+2*n);
 else if(repeat==='weekly')d.setDate(b.getDate()+7*n);
 else if(repeat==='monthly')d.setMonth(b.getMonth()+n);
 else return null;
 return d;
}
function remBase(){if(!S.reminder)return null;const[d]=(S.reminder.date||'').split('T');const t=S.reminder.time||'08:00';const dt=new Date(d+'T'+t);return isNaN(dt)?null:dt}
function nextReminder(){
 const r=S.reminder; if(!r||!r.enabled)return null;
 let d=remBase(); if(!d)return null;
 const now=new Date();
 if(r.repeat==='none')return d;
 const b=new Date(d);
 for(let n=1;d<now&&n<20000;n++){
  const c=remOccur(b,n,r.repeat); if(!c)break;
  d=c;
 }
 return d;
}
/* последнее наступившее (<= сейчас) время напоминания; null, если ещё не наступало */
function dueReminder(){
 const r=S.reminder; if(!r||!r.enabled)return null;
 const b=remBase(); if(!b)return null;
 const now=new Date(); if(b>now)return null;
 if(r.repeat==='none')return b;
 let last=b;
 for(let n=1;n<20000;n++){
  const c=remOccur(b,n,r.repeat); if(!c||c>now)break;
  last=c;
 }
 return last;
}

/* ---- уведомления: поддержка, разрешение, звук ---- */
function notifState(){return ('Notification' in window)?Notification.permission:'unsupported'}
function notifText(){
 const s=notifState();
 if(s==='unsupported')return 'уведомления недоступны в этом браузере. На iPhone: «Поделиться» → «На экран Домой» и открой приложение оттуда';
 if(s==='granted')return 'уведомления разрешены';
 if(s==='denied')return 'уведомления запрещены: разреши их в настройках сайта или приложения';
 return 'уведомления ещё не разрешены — нажми «Проверить уведомление»';
}
/* запрос разрешения - только из нажатия пользователя */
function askNotif(){
 if(notifState()!=='default')return Promise.resolve(notifState());
 try{return Promise.resolve(Notification.requestPermission(function(){})).then(function(){return notifState();});}
 catch(e){return Promise.resolve(notifState());}
}
let chimeAC=null;
function unlockAudio(){
 try{
  if(!chimeAC)chimeAC=new (window.AudioContext||window.webkitAudioContext)();
  if(chimeAC.state==='suspended')chimeAC.resume();
 }catch(e){}
}
/* звук разрешается браузером только после касания: «разблокируем» его при любом нажатии в приложении */
['pointerdown','keydown','touchstart'].forEach(function(ev){document.addEventListener(ev,unlockAudio,{passive:true});});
/* два мягких тона; true - если звук реально запущен */
function playChime(){
 try{
  unlockAudio();
  if(!chimeAC||chimeAC.state!=='running')return false;
  const t=chimeAC.currentTime;
  [[880,0],[1175,.22]].forEach(function(n){
   const o=chimeAC.createOscillator(),g=chimeAC.createGain();
   o.type='sine';o.frequency.value=n[0];o.connect(g);g.connect(chimeAC.destination);
   g.gain.setValueAtTime(0.0001,t+n[1]);
   g.gain.exponentialRampToValueAtTime(0.25,t+n[1]+.02);
   g.gain.exponentialRampToValueAtTime(0.0001,t+n[1]+.6);
   o.start(t+n[1]);o.stop(t+n[1]+.65);
  });
  return true;
 }catch(e){return false;}
}
/* показ системного уведомления: через service worker (так требует Android), запасной путь - new Notification */
function pushNotify(opts){
 return new Promise(function(resolve){
  if(notifState()!=='granted'){resolve(false);return;}
  const fallback=function(){try{new Notification('IRON WORLD',opts);resolve(true);}catch(e){resolve(false);}};
  if(navigator.serviceWorker&&navigator.serviceWorker.ready){
   navigator.serviceWorker.ready.then(function(reg){return reg.showNotification('IRON WORLD',opts);}).then(function(){resolve(true);}).catch(fallback);
  }else fallback();
 });
}
/* уведомление о замере; silent=true, когда сигнал уже подали сами (приложение на экране) */
function showMeasureNotification(isTest,silent){
 return pushNotify({
  body:isTest?'Проверка: так выглядит напоминание о замере':'Пора сделать замер тела. Лучше утром, натощак',
  icon:'icon-192.png',badge:'icon-192.png',tag:'ironlog-measure',renotify:true,
  vibrate:[200,100,200],silent:!!silent,data:{url:'./#measure'}
 });
}
function remTest(){
 unlockAudio();
 askNotif().then(function(st){
  const chimed=playChime();
  showMeasureNotification(true,chimed).then(function(shown){
   remStatus();
   const why=st==='denied'?'Уведомления запрещены в настройках телефона или браузера.':st==='unsupported'?'Этот браузер не поддерживает уведомления.':'Нет разрешения на уведомления.';
   shown?toast('Уведомление отправлено','ok',{sub:chimed?'Звук сыграл':''}):toast('Уведомление не показано','err',{sub:why+(chimed?' Звук сыграл.':'')});
  });
 });
}

/* ---- точный таймер: срабатывает ровно в назначенное время, пока приложение живо ---- */
let remTimer=null;
function armReminderTimer(){
 clearTimeout(remTimer);remTimer=null;
 const r=S.reminder; if(!r||!r.enabled)return;
 const n=nextReminder(); if(!n)return;
 const delay=n.getTime()-Date.now();
 if(delay>0&&delay<2147000000)remTimer=setTimeout(function(){checkReminder();armReminderTimer();},delay+300);
}
document.addEventListener('visibilitychange',function(){if(!document.hidden)checkReminder();});

/* файл календаря: система сама напомнит со стандартным звуком, даже если приложение закрыто */
function icsFold(line){
 const enc=new TextEncoder();let out='',bytes=0;
 for(const ch of line){
  const b=enc.encode(ch).length;
  if(bytes+b>72){out+='\r\n ';bytes=1;}
  out+=ch;bytes+=b;
 }
 return out;
}
function icsEsc(s){return String(s).replace(/\\/g,'\\\\').replace(/;/g,'\\;').replace(/,/g,'\\,').replace(/\n/g,'\\n');}
function buildICS(){
 const r=S.reminder; let start=null,rep='none';
 if(r&&r.enabled){start=(r.repeat==='none')?remBase():nextReminder();rep=r.repeat;}
 if(!start||start<new Date()){ /* напоминания нет или оно в прошлом - предлагаем еженедельное с завтрашнего утра */
  start=new Date();start.setDate(start.getDate()+1);start.setHours(8,0,0,0);
  rep=(r&&r.enabled&&r.repeat!=='none')?r.repeat:'weekly';
 }
 const z=function(n){return String(n).padStart(2,'0');};
 const loc=function(d){return d.getFullYear()+z(d.getMonth()+1)+z(d.getDate())+'T'+z(d.getHours())+z(d.getMinutes())+'00';};
 const u=new Date();
 const stamp=u.getUTCFullYear()+z(u.getUTCMonth()+1)+z(u.getUTCDate())+'T'+z(u.getUTCHours())+z(u.getUTCMinutes())+z(u.getUTCSeconds())+'Z';
 const rule={daily:'FREQ=DAILY',every2:'FREQ=DAILY;INTERVAL=2',weekly:'FREQ=WEEKLY',monthly:'FREQ=MONTHLY'}[rep];
 const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//IRON LOG//RU','CALSCALE:GREGORIAN','BEGIN:VEVENT',
  'UID:ironlog-measure-'+(ME?ME.id:'x')+'@iron-log','DTSTAMP:'+stamp,'DTSTART:'+loc(start),'DURATION:PT15M'];
 if(rule)L.push('RRULE:'+rule);
 L.push('SUMMARY:'+icsEsc('Замер тела · IRON LOG'),
  'DESCRIPTION:'+icsEsc('Утром, натощак. Приложение: '+location.origin+location.pathname),
  'BEGIN:VALARM','TRIGGER:PT0M','ACTION:DISPLAY','DESCRIPTION:'+icsEsc('Пора сделать замер тела'),'END:VALARM',
  'END:VEVENT','END:VCALENDAR');
 return L.map(icsFold).join('\r\n')+'\r\n';
}
function remICS(){
 const blob=new Blob([buildICS()],{type:'text/calendar;charset=utf-8'});
 const a=document.createElement('a');
 a.href=URL.createObjectURL(blob);a.download='iron-log-zamer.ics';
 document.body.appendChild(a);a.click();a.remove();
 setTimeout(function(){URL.revokeObjectURL(a.href);},4000);
 toast('Файл календаря готов','ok',{sub:'Открой его, чтобы добавить событие'});
}

function remStatus(){
 const r=S.reminder, on=!!(r&&r.enabled), n=on?nextReminder():null;
 let when='выключено';
 if(on&&n){
  if(r.repeat==='none'&&n<new Date())when='сработало '+shortDate(n);
  else when=n.toLocaleDateString('ru-RU',{weekday:'short',day:'2-digit',month:'2-digit'})+' в '+(r.time||'08:00')+' · '+(REPN[r.repeat]||'разово');
 }
 const perm=notifText();
 const note='Уведомление приходит, пока приложение открыто или свёрнуто. Чтобы напомнило и при закрытом, добавь событие в календарь.';
 const el=document.getElementById('rem-status');
 if(el)el.innerHTML='следующее: <b>'+esc(when)+'</b><br>'+esc(perm)+'<br>'+esc(note);
 const rc=document.getElementById('rc-status');
 if(rc)rc.innerHTML=on?'Следующее: <b>'+esc(when)+'</b>':'<b>Выключено</b>';
 const rn=document.getElementById('rc-note');
 if(rn)rn.textContent=perm+'.';
 const off=document.getElementById('rc-off');
 if(off)off.hidden=!on;
}
let remModalTrap=null;
function openRem(){
 const r=S.reminder||{};
 /* действующее напоминание показываем как есть; выключенное или уже прошедшее разовое - предлагаем завтра */
 const t0=new Date();t0.setDate(t0.getDate()+1);
 const tomorrow=t0.getFullYear()+'-'+String(t0.getMonth()+1).padStart(2,'0')+'-'+String(t0.getDate()).padStart(2,'0');
 const keep=r.enabled&&r.date&&(r.repeat!=='none'||r.date>=todayISO());
 document.getElementById('rem-date').value=keep?r.date:tomorrow;
 document.getElementById('rem-time').value=r.time||'08:00';
 document.getElementById('rem-repeat').value=r.repeat||'weekly';
 document.getElementById('remModal').classList.add('on');
 if(remModalTrap){try{remModalTrap();}catch(e){}}
 remModalTrap = trapFocus(document.getElementById('remModal'), closeRem);
}
function closeRem(){
 document.getElementById('remModal').classList.remove('on');
 if(remModalTrap){try{remModalTrap();}catch(e){} remModalTrap=null;}
}
function saveRem(){
 S.reminder={enabled:true,
  date:document.getElementById('rem-date').value||todayISO(),
  time:document.getElementById('rem-time').value||'08:00',
  repeat:document.getElementById('rem-repeat').value,
  lastFire:0,snooze:0};
 saveS();closeRem();remStatus();
 unlockAudio();askNotif().then(function(){remStatus();});
 toast('Напоминание включено','ok');
 checkReminder();armReminderTimer();
}
function remOff(){if(S.reminder){S.reminder.enabled=false;saveS();remStatus();armReminderTimer();toast('Напоминание выключено','ok')}}
let remAlertTrap=null;
function checkReminder(){
 const r=S.reminder; if(!r||!r.enabled)return;
 const n=dueReminder(); if(!n)return;
 const now=Date.now();
 if(now>=(r.snooze||0)&&(r.lastFire||0)<n.getTime()){
   r.lastFire=n.getTime(); saveS();
   document.getElementById('remAlert').classList.add('on');
   if(remAlertTrap){try{remAlertTrap();}catch(e){}}
   remAlertTrap = trapFocus(document.getElementById('remAlert'), snoozeRem);
   /* приложение на экране: свой сигнал и вибрация; иначе системное уведомление со стандартным звуком */
   const chimed=!document.hidden&&playChime();
   if(!document.hidden)haptic([200,100,200]);
   showMeasureNotification(false,chimed);
   remStatus();
 }
}
function snoozeRem(){
 document.getElementById('remAlert').classList.remove('on');
 if(remAlertTrap){try{remAlertTrap();}catch(e){} remAlertTrap=null;}
 if(S.reminder){S.reminder.snooze=Date.now()+3600*1000;S.reminder.lastFire=0;saveS()}
 toast('Напомню через час','ok');
}
function goMeasure(){if(typeof pmWant!=='undefined')pmWant=true;
 document.getElementById('remAlert').classList.remove('on');
 if(remAlertTrap){try{remAlertTrap();}catch(e){} remAlertTrap=null;}
 if(S.reminder&&S.reminder.repeat==='none'){S.reminder.enabled=false;saveS();remStatus()}
 showView('measure');
}
setInterval(checkReminder,30000);

/* ==== «Не забыли сохранить тренировку?» ====
   Пока в черновике есть введённые руками значения и тренировка не сохранена, через 20 минут после последней правки
   приходит напоминание (до 3 раз). Приложение на экране - окно с кнопкой «Сохранить»; свёрнуто - системное уведомление,
   а окно покажется, как только вы вернётесь в приложение. */
const NAG_MS=20*60*1000, NAG_MAX=3, NAG_STALE=36*3600*1000;
function nagOn(){try{return localStorage.getItem('ironlog_savenag')!=='0'}catch(e){return true}}
function toggleNag(){
 const on=nagOn();
 try{localStorage.setItem('ironlog_savenag',on?'0':'1');}catch(e){}
 armSaveNag();renderProfile();
}
/* самый свежий несохранённый черновик текущего профиля со сводкой того, что в нём заполнено */
function draftInfo(){
 if(!ME)return null;
 const pre='ironlog_draft_'+ME.id+'_'; let best=null;
 try{
  for(let i=0;i<localStorage.length;i++){
   const k=localStorage.key(i); if(!k||k.indexOf(pre)!==0)continue;
   let d; try{d=JSON.parse(localStorage.getItem(k));}catch(e){continue;}
   if(!d||!Array.isArray(d.ex))continue;
   if(!d.ts){d.ts=Date.now();try{localStorage.setItem(k,JSON.stringify(d));}catch(e){}} /* старый черновик без метки времени */
   /* считаем, что реально введено; черновик только с заменой упражнения или без данных напоминания не заслуживает */
   let ex=0,sets=0;
   d.ex.forEach(function(e){
    let n=0;
    ((e&&e.sets)||[]).forEach(function(p){if((p[0]!==''&&p[2]!==1)||(p[1]!==''&&p[3]!==1)||p[4]===1)n++;});
    if(n){ex++;sets+=n;}
   });
   const cd=d.cardio; /* кардио считаем введённым, если галочку изменили относительно значения по умолчанию или указали минуты */
   const cardio=!!(cd&&((cd.def!==undefined&&cd.done!==cd.def)||(cd.min!==''&&cd.min!==undefined)));
   if(!ex&&!cardio)continue;
   if(!best||d.ts>best.ts)best={key:k,day:+k.slice(pre.length),ts:d.ts,nagN:d.nagN||0,nagAt:d.nagAt||0,pending:!!d.nagPending,d:d,exCount:ex,setCount:sets,cardio:cardio};
  }
 }catch(e){return null;}
 if(!best)return null;
 best.last=Math.max(best.ts,best.nagAt||0);
 return best;
}
function markNag(info,patch){
 try{const d=JSON.parse(localStorage.getItem(info.key));Object.assign(d,patch);localStorage.setItem(info.key,JSON.stringify(d));}catch(e){}
}
let nagTimer=null, nagInfo=null, nagTrap=null;
/* ставит (или снимает) таймер на ближайшее напоминание; вызывается при каждой правке черновика, старте и сохранении */
function armSaveNag(){
 clearTimeout(nagTimer); nagTimer=null;
 if(!nagOn())return;
 const info=draftInfo(); if(!info)return;
 if(info.nagN>=NAG_MAX&&!info.pending)return;
 if(Date.now()-info.ts>NAG_STALE&&!info.pending)return;
 const delay=Math.max(1500,info.last+NAG_MS-Date.now());
 nagTimer=setTimeout(checkSaveNag,Math.min(delay,2147000000));
}
function checkSaveNag(){
 if(!nagOn())return;
 const info=draftInfo(); if(!info)return;
 if(info.pending&&!document.hidden){showSaveNag(info);return;} /* напоминание пришло, пока приложение было свёрнуто */
 const now=Date.now();
 if(info.nagN>=NAG_MAX||now-info.ts>NAG_STALE)return;
 if(now<info.last+NAG_MS){armSaveNag();return;}
 markNag(info,{nagN:info.nagN+1,nagAt:now,nagPending:!!document.hidden});
 if(document.hidden)showSaveNotification(info,false); else showSaveNag(info);
 armSaveNag();
}
function saveNagSummary(info){
 const dd=(typeof DAYS!=='undefined')?DAYS.find(function(x){return x.id===info.day;}):null;
 const parts=[];
 if(info.exCount)parts.push('упражнений: '+info.exCount+', подходов: '+info.setCount);
 if(info.cardio)parts.push('кардио');
 return (dd?dayLabel(dd.t):'день '+info.day)+' · '+(parts.join(' + ')||'есть введённые данные');
}
function showSaveNotification(info,silent){
 return pushNotify({
  body:'Не забыли сохранить тренировку? '+saveNagSummary(info)+'. Откройте приложение и нажмите «Сохранить».',
  icon:'icon-192.png',badge:'icon-192.png',tag:'ironlog-save',renotify:true,
  vibrate:[200,100,200],silent:!!silent,data:{url:'./#train'}
 });
}
function showSaveNag(info){
 nagInfo=info;
 const t=document.getElementById('sn-text'); if(t)t.textContent=saveNagSummary(info);
 markNag(info,{nagPending:false});
 const m=document.getElementById('saveNag'); if(!m)return;
 m.classList.add('on');
 if(nagTrap){try{nagTrap();}catch(e){}}
 nagTrap=trapFocus(m,saveNagLater);
 haptic([60,40,60]);
}
function closeNag(){
 const m=document.getElementById('saveNag'); if(m)m.classList.remove('on');
 if(nagTrap){try{nagTrap();}catch(e){} nagTrap=null;}
}
function saveNagLater(){
 const info=nagInfo||draftInfo();
 closeNag();
 if(info)markNag(info,{nagAt:Date.now(),nagPending:false});
 toast('Напомню через 20 минут','ok');
 armSaveNag();
}
/* «Сохранить»: открываем тот день, где лежит черновик, и записываем тренировку тем же кодом, что и кнопка внизу экрана */
function saveNagGo(){
 const info=nagInfo||draftInfo();
 closeNag();
 if(!info)return;
 cur=info.day;
 showView('train',null,{nofx:true});
 setTimeout(function(){save();},120);
}
document.addEventListener('visibilitychange',function(){if(!document.hidden)checkSaveNag();});
/* ==== конец: напоминание о несохранённой тренировке ==== */

/* ==== SW + баннер ==== */
let userAskedUpdate=false;
function registerSW(){
 if(!('serviceWorker' in navigator)) return;
 navigator.serviceWorker.register('sw.js').then(reg=>{
  const showBanner = () => {
   if(document.getElementById('update-banner')) return;
   const b = document.createElement('div');
   b.id = 'update-banner';
   b.setAttribute('role','alert');
   b.innerHTML = '<span>Доступно обновление</span><button id="update-apply">Обновить</button>';
   document.body.appendChild(b);
   /* новая версия уже скачана и лежит в кеше с самым большим номером ironlog-vNN */
   if(window.caches)caches.keys().then(function(ks){
    const v=ks.filter(function(k){return /^ironlog-v\d+$/.test(k);}).map(function(k){return +k.slice(9);}).sort(function(x,y){return y-x;})[0];
    const sp=b.querySelector('span'); if(v&&sp)sp.textContent='Доступно обновление v'+v;
   }).catch(function(){});
   document.getElementById('update-apply').onclick = () => {
    userAskedUpdate=true;
    if(window.saveDraftDebounced&&saveDraftDebounced.flush)saveDraftDebounced.flush();
    if(reg.waiting) reg.waiting.postMessage({type:'SKIP_WAITING'}); else location.reload();
   };
  };
  if(reg.waiting) showBanner();
  reg.addEventListener('updatefound', ()=>{
   const nw = reg.installing;
   if(!nw) return;
   nw.addEventListener('statechange', ()=>{
    if(nw.state === 'installed' && navigator.serviceWorker.controller) showBanner();
   });
  });
  /* перезагрузка — только по кнопке «Обновить»: смена воркера сама по себе (первая установка, обновление в фоне) страницу не трогает */
  navigator.serviceWorker.addEventListener('controllerchange', ()=>{ if(userAskedUpdate) location.reload(); });
 }).catch(()=>{});
}

/* ==== СТАРТ ==== */
registerSW();
window.addEventListener('online',()=>{checkCloud();if(GH.token&&localStorage.getItem(PKEYC))doSync(false)});
document.addEventListener('input', e=>{
 if(typeof saveDraftDebounced==='function' && e.target && e.target.closest && e.target.closest('#workout')){
  if(e.target.dataset) e.target.dataset.inherited='false';
  /* строка подхода («60 кг × 8») обновляется сразу при вводе с клавиатуры, а не только по кнопкам +/- */
  var ds=e.target.dataset;
  if(ds&&ds.e!==undefined&&ds.s!==undefined&&typeof refreshCompactRow==='function')refreshCompactRow(+ds.e,+ds.s);
  saveDraftDebounced();
 }
});
document.addEventListener('change', e=>{
 if(typeof saveDraftDebounced==='function' && e.target && e.target.closest && e.target.closest('#workout')){
  var ds=e.target.dataset;
  if(ds&&ds.e!==undefined&&ds.s!==undefined&&typeof refreshCompactRow==='function')refreshCompactRow(+ds.e,+ds.s);
  saveDraftDebounced();
 }
});
addEventListener('pagehide', ()=>{ if(typeof saveDraftDebounced==='function' && saveDraftDebounced.flush) saveDraftDebounced.flush(); });
document.addEventListener('visibilitychange', ()=>{ if(document.hidden && typeof saveDraftDebounced==='function' && saveDraftDebounced.flush) saveDraftDebounced.flush(); });
/* старт - после загрузки ВСЕХ скриптов: render* живут в train.js, measure.js, food.js, а они подключены после app.js */
function init(){
 const pid=localStorage.getItem(P_CUR);
 if(!PERSONAS.length){onboardCreate(!!localStorage.getItem(LEGACY));return;}
 if(!pid||!personaById(pid)){onboardSelect();return;}
 const p=personaById(pid);
 if(p.pinHash&&sessionStorage.getItem('ironlog_unlocked_'+pid)!=='1'){pinGate(p,()=>startApp(pid));return;}
 startApp(pid);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
