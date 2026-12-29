/* ==== НОВЫЙ ВИД «ПЛАКАТ» ====
   Правило: цветной блок — то, что делать сейчас; остальное — на плитках.
   Включён по умолчанию, у каждого профиля свой переключатель («Профиль» → «Новый вид»). */
function lookNew(){try{return !ME||localStorage.getItem('ironlog_look_'+ME.id)!=='old';}catch(e){return true;}}
function applyLook(){
 document.body.dataset.look=lookNew()?'new':'old';
 if(typeof dockTabs==='function')dockTabs();
}
function toggleLook(){
 try{localStorage.setItem('ironlog_look_'+ME.id,lookNew()?'old':'new');}catch(e){}
 applyLook();renderProfile();renderHome();
}

/* «B · ТЯГИ + ЗАДНЯЯ» → буква и название; заглавные буквы делает CSS */
function dayParts(t){
 const s=dayLabel(t), m=s.match(/^([A-ZА-ЯЁ])\s*·\s*(.+)$/);
 const nm=(m?m[2]:s).replace(/\s*\+\s*/g,' и ');
 return {l:m?m[1]:'', n:nm.charAt(0)+nm.slice(1).toLowerCase()};
}
/* крупный текст: уменьшаем кегль, пока самое длинное слово не войдёт в ширину и строк не больше max */
function fitText(el,from,to,max){
 if(!el)return;
 let f=from;el.style.fontSize=f+'px';
 const over=()=>el.scrollWidth>el.clientWidth+1||el.getBoundingClientRect().height>f*.88*max+4;
 while(f>to&&over()){f-=2;el.style.fontSize=f+'px';}
}
function fitAll(){
 fitText(document.getElementById('ph-title'),98,44,3);
 fitText(document.getElementById('sum-big'),150,56,1);
}
addEventListener('resize',fitAll);
/* шрифт приходит после первой отрисовки: подгоняем размер ещё раз */
if(document.fonts&&document.fonts.load)Promise.all([document.fonts.load("900 40px 'Sofia XC'",'Тяги'),document.fonts.load("900 40px 'Sofia XC'",'34')]).then(fitAll,()=>{});

/* тренировки той же программы и того же дня, по порядку */
function sameDay(packId,dayId){
 return S.sessions.filter(s=>(s.packId||'default')===packId&&s.dayId===dayId).sort((a,b)=>a.ts-b.ts);
}
function kg(n){return Math.round(n).toLocaleString('ru-RU');}
function dKg(d){return (d>0?'+':d<0?'−':'')+kg(Math.abs(d))+' кг';}

/* ==== ГЛАВНАЯ ==== */
function renderPoster(){
 const next=nextDayId(), d=DAYS.find(x=>x.id===next)||DAYS[0], p=dayParts(d.t);
 const st=streakStats(), bwm=measuredBW(), pack=curPack();
 const wkDone=S.sessions.filter(s=>inPack(s)&&s.ts>=weekStartOf(Date.now())).length;
 const goal=(PACKS[pack]&&PACKS[pack].PER_WEEK)||DAYS.length||3;
 const dur=(d.sub||'').split(' · ').find(x=>/\d.*мин/.test(x));
 const sub=(p.l?'Тренировка '+p.l+(dur?', ':''):'')+(dur||(p.l?'':(d.sub||'').split(' · объём')[0]));
 const alt=DAYS.filter(x=>x.id!==next).map(x=>{const q=dayParts(x.t);return '<button type="button" onclick="startDay('+x.id+')">'+esc((q.l?q.l+' · ':'')+q.n)+'</button>';}).join('');
 /* график: следующий день, если есть что сравнивать; иначе день последней тренировки */
 let show=d, list=sameDay(pack,d.id);
 if(list.length<2){
  const last=S.sessions.filter(inPack).sort((a,b)=>b.ts-a.ts)[0], ld=last&&DAYS.find(x=>x.id===last.dayId);
  if(ld){show=ld;list=sameDay(pack,ld.id);}
 }
 let ton='<div class="p-t"><b class="p-l">Тоннаж</b><p class="p-m">Сохрани первую тренировку, и здесь появится график</p></div>';
 if(list.length){
  const a=list.slice(-8), v=a.map(vol), mx=Math.max(...v,1), n=v.length, q=dayParts(show.t), dl=n>1?v[n-1]-v[n-2]:null;
  ton='<div class="p-t"><div class="p-f"><div><div class="p-m">Тоннаж, '+esc(q.l?'тренировка '+q.l:q.n.toLowerCase())+'</div><div class="p-h p-n">'+kg(v[n-1])+' <small>кг</small></div></div>'
   +(dl===null?'':'<b class="p-d'+(dl<0?' dn':'')+'">'+(dl?dKg(dl):'столько же')+'</b>')+'</div>'
   +'<div class="p-bars" style="--n:'+Math.max(n,3)+'">'+a.map((s,i)=>'<button type="button" onclick="openSum('+s.ts+')" aria-label="итог '+shortDate(new Date(s.ts))+': '+kg(v[i])+' кг"><i class="'+(i===n-1?'on':'')+'" style="height:'+Math.max(4,Math.round(v[i]/mx*88))+'px"></i><span>'+(n<=5||i===0||i===n-1?shortDate(new Date(s.ts)):'')+'</span></button>').join('')+'</div></div>';
 }
 const dots=Array.from({length:goal},(_,i)=>'<i class="'+(i<wkDone?'on':'')+'"></i>').join('');
 const cloudWarn=(GH.token&&localStorage.getItem(PKEYC))?'<div class="hs-warn">облако: есть несинхронизированные данные</div>':'';
 document.getElementById('hstatus').innerHTML=
  '<div class="p-x"><div class="p-f p-top"><b>Iron World</b><b>'+(st.weeks?st.weeks+' '+plural(st.weeks,'неделя','недели','недель')+' подряд':'')+'</b></div>'
  +'<h2 class="p-h" id="ph-title">'+esc(p.n)+'</h2>'+(sub?'<p class="p-s">'+esc(sub).replace(/\d+–\d+ мин/g,'<span class="nw">$&</span>')+'</p>':'')
  +'<button type="button" class="p-go" onclick="startDay('+next+')"><span>Начать</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></div>'
  +'<div class="p-b">'+cloudNewHtml()+ton
  +'<div class="p-2"><button type="button" class="p-t" id="qw-open" aria-expanded="false" aria-controls="qw" onclick="toggleQW()"><b class="p-h p-n">'+(bwm?fmtNum(+bwm.v.w):'—')+'</b><span class="p-m">вес'+(bwm?' '+shortDate(bwm.date):'')+', <u>записать</u></span></button>'
  +'<div class="p-t"><b class="p-h p-n">'+wkDone+' из '+goal+'</b><span class="p-dots" aria-hidden="true">'+dots+'</span><span class="p-m">На этой неделе</span></div></div>'
  +'<form class="qw p-t" id="qw" novalidate hidden onsubmit="return saveQW()"><label for="qw-in">Вес сегодня, кг</label><div><input type="number" id="qw-in" inputmode="decimal" step="0.1" min="30" max="300" placeholder="'+(bwm?fmtNum(+bwm.v.w):'кг')+'" enterkeyhint="done"><button type="submit">Сохранить</button></div></form>'
  +(alt?'<div class="p-t p-alt"><span class="p-m">Другая тренировка</span><div>'+alt+'</div></div>':'')+cloudWarn+'</div>';
 fitText(document.getElementById('ph-title'),98,44,3);
}

/* ==== ИТОГ ТРЕНИРОВКИ ==== */
let sumTs=0, sumTrap=null, sumSkip=false, sumFrom=null;
/* подход крупно: гравитрон — помощь, свой вес — добавленный груз или только повторы */
function setBig(x,st){
 const m=recMode(x), w=+st[0]||0, r=st[1]===''?'–':st[1];
 if(m==='bw'&&!w)return {b:String(r),u:'повторов со своим весом',s:'свой вес × '+r};
 return {b:(m==='bw'?'+':'')+fmtKg(w)+'×'+r,u:m==='assist'?'помощь, кг × повторы':(m==='db2'?'вес одной гантели × повторы':''),s:(m==='assist'?'помощь ':(m==='bw'?'+':''))+fmtKg(w)+' × '+r};
}
/* рекорды тренировки: лучше всего, что было ДО неё; сначала прирост веса, потом повторов */
function recordsOf(s){
 const out=[];
 (s.ex||[]).forEach(x=>{
  const now=topSet(x);if(!now)return;
  const old=exStats(x.key,x.mode||null,s.ts).best;
  if(old&&beats(now.score,now.set[1],old)&&(x.mode||now.score>0))out.push({x,now,old,w:now.score>old.score});
 });
 return out.sort((a,b)=>(b.w?1:0)-(a.w?1:0));
}
function exTotals(x){let r=0,v=0;(x.sets||[]).forEach(q=>{if(setCounts(x,q)){r+=+q[1]||0;v+=(effLoad(x,q)||0)*(+q[1]||0);}});return {r,v};}
function sumDiff(s,prev,skip){
 const up=[],dn=[];let same=0,fresh=0;
 (s.ex||[]).forEach(x=>{
  if(skip.has(x.key)||!topSet(x))return;
  const y=prev&&(prev.ex||[]).find(z=>z.key===x.key&&recMode(z)===recMode(x)&&topSet(z));
  if(!y){fresh++;return;}
  const a=topSet(x),b=topSet(y),ra=+a.set[1]||0,rb=+b.set[1]||0;
  let c=a.score-b.score||ra-rb;
  if(c){(c>0?up:dn).push([x.name,setBig(y,b.set).s.replace(/ × /g,'×')+' → '+setBig(x,a.set).s.replace(/ × /g,'×')]);return;}
  const p=exTotals(x),q=exTotals(y);c=p.r-q.r;
  if(c)(c>0?up:dn).push([x.name,(c>0?'+':'−')+Math.abs(c)+' '+plural(Math.abs(c),'повтор','повтора','повторов')]);
  else if(Math.round(p.v-q.v))(p.v>q.v?up:dn).push([x.name,dKg(p.v-q.v)]);
  else same++;
 });
 return {up,dn,same,fresh};
}
function sumHtml(s,fresh){
 const v=vol(s), rec=recordsOf(s), pack=s.packId||'default', list=sameDay(pack,s.dayId).filter(x=>x.ts<s.ts), prev=list[list.length-1]||null;
 const p=dayParts(s.dayTitle||''), sets=(s.ex||[]).reduce((n,x)=>n+(x.sets||[]).filter(q=>setCounts(x,q)).length,0);
 const day=new Date(s.ts).toLocaleDateString('ru-RU',{day:'numeric',month:'long'});
 let h='<div class="p-x"><div class="p-f p-top"><b>'+(fresh?'Записано':'Итог')+', '+esc(p.l||p.n)+'</b><b>'+day+'</b></div>';
 if(rec.length){
  const r=rec[0], g=setBig(r.x,r.now.set), o=setBig(r.x,[r.old.w,r.old.r]);
  h+='<p class="s-k">Новый рекорд</p><h2 class="p-h" id="sum-big">'+esc(g.b)+'</h2>'+(g.u?'<p class="s-u">'+g.u+'</p>':'')
   +'<p class="s-n">'+esc(r.x.name)+'</p><p>Прошлый '+esc(o.s)+', '+shortDate(new Date(r.old.ts))+'</p>';
  if(rec.length>1)h+='<ul class="s-more">'+rec.slice(1).map(q=>'<li><span>'+esc(q.x.name)+'</span><b>'+esc(setBig(q.x,q.now.set).s)+'</b></li>').join('')+'</ul>';
 }else if(v>0){
  h+='<p class="s-k">Поднято за тренировку</p><h2 class="p-h" id="sum-big">'+kg(v)+'</h2><p class="s-u">килограммов</p>';
 }else h+='<p class="s-k">Тренировка</p><h2 class="p-h" id="sum-big">Сделана</h2>';
 h+='</div><div class="p-b">';
 if(v>0){
  const pv=prev?vol(prev):0, mx=Math.max(v,pv,1), dl=v-pv;
  const row=(q,n,on)=>'<div class="s-r"><div class="p-f"><span>'+shortDate(new Date(q.ts))+'</span><b>'+kg(n)+' кг</b></div><i class="'+(on?'on':'')+'" style="width:'+Math.max(3,n/mx*100)+'%"></i></div>';
  h+='<div class="p-t"><div class="p-f"><span class="p-m">Тоннаж'+(prev?' против прошлой такой же':'')+'</span>'+(prev?'<b class="p-d'+(dl<0?' dn':'')+'">'+(dl?dKg(dl):'столько же')+'</b>':'')+'</div>'+row(s,v,true)+(prev?row(prev,pv,false):'<p class="p-m">Первая такая тренировка: сравнение появится в следующий раз</p>')+'</div>';
 }
 if(prev){
  const df=sumDiff(s,prev,new Set(rec.map(q=>q.x.key)));
  const li=(q,c)=>'<li><span>'+esc(q[0])+'</span><b class="'+c+'">'+esc(q[1])+'</b></li>';
  const rest=[df.same?'Без изменений: '+df.same:'',df.fresh?'Не с чем сравнить: '+df.fresh:''].filter(Boolean).join(' · ');
  if(df.up.length||df.dn.length||rest)h+='<div class="p-t"><span class="p-m">К прошлому разу, '+shortDate(new Date(prev.ts))+'</span><ul class="s-l">'+df.up.map(q=>li(q,'')).join('')+df.dn.map(q=>li(q,'dn')).join('')+(rest?'<li class="p-m">'+rest+'</li>':'')+'</ul></div>';
 }
 const wk=S.sessions.filter(x=>(x.packId||'default')===pack&&x.ts>=weekStartOf(s.ts)&&x.ts<=s.ts).length, goal=(PACKS[pack]&&PACKS[pack].PER_WEEK)||(PACKS[pack]?PACKS[pack].DAYS.length:3);
 h+='<div class="p-2"><div class="p-t"><b class="p-h p-n">'+sets+'</b><span class="p-m">'+plural(sets,'подход','подхода','подходов')+'</span></div><div class="p-t"><b class="p-h p-n">'+wk+' из '+goal+'</b><span class="p-m">за неделю</span></div></div>';
 if(s.cardio&&s.cardio.done)h+='<div class="p-t p-f"><span>Кардио</span><b>'+(s.cardio.min?esc(s.cardio.min)+' мин':'сделано')+'</b></div>';
 return h+'</div>';
}
function openSum(ts,fresh){
 const s=S.sessions.find(x=>x.ts===ts);if(!s)return;
 const box=document.getElementById('sum'), was=box.classList.contains('on');
 document.getElementById('sum-body').innerHTML=sumHtml(s,!!fresh);
 sumTs=ts;box.setAttribute('aria-label','Итог тренировки '+shortDate(new Date(ts)));
 if(!was){
  sumFrom=document.activeElement;box.classList.add('on');document.body.classList.add('sum-on');
  sumTrap=trapFocus(box,closeSum);
  try{history.pushState({v:document.body.dataset.view,sum:1},'',location.hash||'#home');}catch(e){}
 }
 document.getElementById('sum-scroll').scrollTop=0;fitText(document.getElementById('sum-big'),150,56,1);
}
function sumHide(){
 document.getElementById('sum').classList.remove('on');document.body.classList.remove('sum-on');
 if(sumTrap){sumTrap();sumTrap=null;}
 if(sumFrom&&sumFrom.isConnected&&sumFrom.focus)sumFrom.focus({preventScroll:true});
 sumTs=0;
}
/* «Готово»: после записи — на главную, иначе туда, откуда открыли */
function closeSum(){
 if(!sumTs)return;
 const home=document.body.dataset.view!=='home';sumHide();
 if(home){try{history.replaceState({v:'home'},'','#home');}catch(e){}showView('home',null,{nofx:true,nohistory:true});}
 else if(history.state&&history.state.sum){sumSkip=true;history.back();}
}
/* системная кнопка «назад»: true — закрыли итог, экран под ним остаётся */
function sumOnPop(){
 if(sumSkip){sumSkip=false;return true;}
 if(!sumTs)return false;
 sumHide();return true;
}
