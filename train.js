/* IRON WORLD · ТРЕНИРОВКИ v66 (кнопки упражнения в одну строку): режимы нагрузки, замена упражнения, дополнительные упражнения */

function tabs(){
 var h='';
 for(var i=0;i<DAYS.length;i++){
  var d=DAYS[i];
  h+='<button class="'+(d.id===cur?'on':'')+'" onclick="setDay('+d.id+')">'+dayLabel(d.t)+'</button>';
 }
 document.getElementById('tabs').innerHTML=h;
}
/* сначала дописываем черновик текущего дня, иначе отложенная запись уйдёт в черновик нового */
function setDay(id){if(typeof saveDraftDebounced!=='undefined'&&saveDraftDebounced.flush)saveDraftDebounced.flush();cur=id;renderTrain()}
function curDayDef(){for(var q=0;q<DAYS.length;q++){if(DAYS[q].id===cur)return DAYS[q];}return null}
function fmtKg(v){return String(Math.round(v*10)/10).replace('.',',')}

/* ==== РЕЖИМ НАГРУЗКИ: выбор, история ==== */
var exModeSel={};                     /* выбор в текущем сеансе: ключ упражнения → режим */
/* старые записи без mode: упражнения с гантелями — «гантели» (вес одной), остальные — «блок» */
function recMode(rec){return isLoadMode(rec&&rec.mode)?rec.mode:(rec&&isPairDb(rec.name)?'db2':'stack')}
function draftModes(){
 var out={};
 var d=readDraft();
 if(d&&Array.isArray(d.ex))d.ex.forEach(function(x){if(x&&x.key&&isLoadMode(x.mode))out[x.key]=x.mode;});
 return out;
}
/* последняя запись упражнения (по ключу) в нужном режиме — из любого дня */
function lastRecFor(key,mode){
 var best=null,bestTs=-1;
 for(var n=0;n<S.sessions.length;n++){
  var s=S.sessions[n];if(!s||!s.ex||s.ts<=bestTs)continue;
  for(var i=0;i<s.ex.length;i++){
   var x=s.ex[i];
   if(x.key!==key)continue;
   if(mode&&recMode(x)!==mode)continue;
   if(!(x.sets||[]).some(function(st){return setCounts(x,st);}))continue;
   best=x;bestTs=s.ts;break;
  }
 }
 return best;
}
/* какой режим показать: выбранный сейчас → из черновика → последний использованный → первый */
function modeFor(e,dm){
 var modes=exModes(e);if(!modes)return null;
 var key=exKey(e.n);
 if(modes.indexOf(exModeSel[key])>=0)return exModeSel[key];
 if(dm&&modes.indexOf(dm[key])>=0)return dm[key];
 var last=lastRecFor(key,null);
 if(last&&isLoadMode(last.mode)&&modes.indexOf(last.mode)>=0)return last.mode;
 return modes[0];
}
function cardMode(i){var c=document.querySelector('#workout .ex[data-e="'+i+'"]');return c&&isLoadMode(c.dataset.mode)?c.dataset.mode:null}
function modeBox(i,e,m){
 var modes=exModes(e);if(!modes||!m)return '';
 /* один режим (гантели без выбора) — без переключателя, только подсказка */
 var seg=modes.length<2?'':'<div class="modeseg" role="radiogroup" aria-label="Режим нагрузки">';
 for(var j=0;j<modes.length;j++){
  var on=modes[j]===m;
  if(modes.length<2)break;
  seg+='<button type="button" role="radio" aria-checked="'+on+'" tabindex="'+(on?0:-1)+'" data-e="'+i+'" data-m="'+modes[j]+'">'+LOAD_MODES[modes[j]].label+'</button>';
 }
 if(modes.length>1)seg+='</div>';
 var hint='<div class="modehint">'+LOAD_MODES[m].hint+'</div>';
 var bwRow='';
 if(needsBW(m)){
  var bwv=bodyWeight();
  if(bwv&&bwv.src.indexOf('замер')===0){
   bwRow='<div class="bwrow">вес тела <b>'+fmtKg(bwv.v)+' кг</b> · '+esc(bwv.src)+'</div>';
  }else{
   /* замеров с весом нет: один раз спрашиваем вес тела, без него нагрузку не посчитать */
   bwRow='<label class="bwrow'+(bwv?'':' need')+'">вес тела, кг'
    +'<input type="number" class="bw-in" inputmode="decimal" min="30" max="300" step="0.1" value="'+(bwv?bwv.v:'')+'" aria-label="Вес тела, кг"></label>'
    +(bwv?'':'<div class="modehint warn">Без веса тела нагрузку не посчитать. Или сделай замер с весом — он подставится сам.</div>');
  }
 }
 return '<div class="modebox">'+seg+hint+bwRow+'</div>';
}
function setExMode(i,m){
 var e=WL[i]&&WL[i].def;if(!e)return;
 var modes=exModes(e);if(!modes||modes.indexOf(m)<0)return;
 if(cardMode(i)===m)return;
 var key=WL[i].key;
 saveDraft();
 /* числа этого упражнения в другом режиме значат другое — сбрасываем вес, повторы оставляем */
 var raw=readDraft();
 if(raw&&Array.isArray(raw.ex)){
  raw.ex.forEach(function(x){if(x&&x.key===key){x.mode=m;(x.sets||[]).forEach(function(p){if(Array.isArray(p)){p[0]='';p[2]=0;}});}});
  writeDraft(raw);
 }
 exModeSel[key]=m;
 var y=scrollY;renderTrain({quiet:true});scrollTo(0,y);
 var btn=document.querySelector('.modeseg button[data-e="'+i+'"][data-m="'+m+'"]');
 if(btn)btn.focus({preventScroll:true});
}
document.addEventListener('click',function(e){
 var b=e.target&&e.target.closest?e.target.closest('.modeseg button'):null;
 if(!b)return;
 setExMode(+b.dataset.e,b.dataset.m);haptic(25);
});
/* ←/→ внутри переключателя, как у нативной radiogroup */
document.addEventListener('keydown',function(e){
 var b=e.target&&e.target.closest?e.target.closest('.modeseg button'):null;
 if(!b||(e.key!=='ArrowLeft'&&e.key!=='ArrowRight'))return;
 var all=[].slice.call(b.parentNode.querySelectorAll('button'));
 var n=all.indexOf(b)+(e.key==='ArrowRight'?1:-1);
 if(n<0||n>=all.length)return;
 e.preventDefault();setExMode(+all[n].dataset.e,all[n].dataset.m);
});
document.addEventListener('change',function(e){
 var t=e.target;
 if(!t||!t.classList||!t.classList.contains('bw-in'))return;
 var v=parseFloat(String(t.value).replace(',','.'));
 if(!(v>=30&&v<=300)){toast('Вес тела — от 30 до 300 кг','err');t.focus();return;}
 S.bodyweight={v:Math.round(v*10)/10,ts:Date.now()};
 if(!saveS())return;
 saveDraft();
 var y=scrollY;renderTrain({quiet:true});scrollTo(0,y);
 toast('Вес тела сохранён','ok');
});

/* ==== СОСТАВ ТРЕНИРОВКИ: план + замены + дополнительные ====
   WL — то, что сейчас на экране; индекс карточки (data-e) = индекс в WL.
   Замены и дополнительные живут в черновике, пока тренировка не сохранена. */
var WL=[];
var EXTRA_REST='90 сек', EXTRA_MAX=10;
function cleanName(s){return String(s||'').replace(/\s+/g,' ').trim().slice(0,60)}
function normName(s){return String(s||'').toLowerCase().replace(/ё/g,'е').replace(/\s+/g,' ').trim()}
function readDraft(){try{var d=JSON.parse(localStorage.getItem(DRAFT_KEY())||'null');return d&&typeof d==='object'?d:null;}catch(e){return null}}
function writeDraft(d){try{localStorage.setItem(DRAFT_KEY(),JSON.stringify(d));return true;}catch(e){toast('Не хватает места на телефоне','err',{sub:'Введённые подходы не сохранятся в черновик'});return false;}}
function buildWL(d,draft){
 var swaps=(draft&&draft.swaps&&typeof draft.swaps==='object')?draft.swaps:{};
 var extras=(draft&&Array.isArray(draft.extras))?draft.extras:[];
 var out=[], used={};
 d.ex.forEach(function(e){
  var pk=exKey(e.n);
  var sw=typeof swaps[pk]==='string'?cleanName(swaps[pk]):'';
  if(sw&&exKey(sw)!==pk){
   /* схема подходов, отдых и суперсет — из плана: заменили снаряд, а не тренировку */
   var kind=weightInCard(exModes({n:sw}))?'bodyweight':(e.kind||'weight');
   out.push({origin:'swap',def:{n:sw,s:e.s,r:e.r,rest:e.rest,note:'',sup:e.sup,kind:kind},plan:e,planKey:pk,key:exKey(sw)});
   used[exKey(sw)]=1;
  }else{out.push({origin:'plan',def:e,planKey:pk,key:pk});used[pk]=1;}
 });
 extras.forEach(function(x){
  if(out.length-d.ex.length>=EXTRA_MAX)return;
  var nm=cleanName(x&&x.name);if(nm.length<2)return;
  var k=exKey(nm);if(used[k])return;used[k]=1;
  var s=Math.min(10,Math.max(1,parseInt(x.s,10)||3));
  var r=Math.min(100,Math.max(1,parseInt(x.r,10)||10));
  out.push({origin:'extra',def:{n:nm,s:s,r:String(r),rest:EXTRA_REST,note:'',kind:weightInCard(exModes({n:nm}))?'bodyweight':'weight'},key:k});
 });
 /* ПРАВИЛО (все программы): подходы сверх плана и своя заметка к упражнению живут в черновике до сохранения */
 var adds=(draft&&draft.addSets&&typeof draft.addSets==='object')?draft.addSets:{};
 var cmts=(draft&&draft.cmts&&typeof draft.cmts==='object')?draft.cmts:{};
 out.forEach(function(it){
  it.addN=Math.max(0,Math.min(SET_MAX-it.def.s,parseInt(adds[it.key],10)||0));
  it.cmt=typeof cmts[it.key]==='string'?cmts[it.key].slice(0,CMT_MAX):'';
 });
 return out;
}
var SET_MAX=10, CMT_MAX=200;
/* подходов на экране: по плану + добавленные */
function nSets(it){return it.def.s+(it.addN||0)}
function addSet(i){
 var it=WL[i];if(!it||nSets(it)>=SET_MAX)return;
 saveDraft();
 var dr=readDraft()||{ex:[]};dr.day=cur;
 if(!dr.addSets||typeof dr.addSets!=='object')dr.addSets={};
 dr.addSets[it.key]=(it.addN||0)+1;
 if(!dr.ts)dr.ts=Date.now();
 if(!writeDraft(dr))return;
 var y=scrollY;renderTrain({quiet:true});scrollTo(0,y);
 haptic(25);
 var k=nSets(WL[i])-1;
 var box=openSetBox(i,k);
 if(box)setTimeout(function(){var f=box.querySelector('input[data-f="w"]')||box.querySelector('input[data-f="r"]');if(f)focusSel(f);},80);
}
function delSet(i){
 var it=WL[i];if(!it||!it.addN)return;
 saveDraft();
 var dr=readDraft()||{ex:[]};dr.day=cur;
 if(!dr.addSets||typeof dr.addSets!=='object')dr.addSets={};
 dr.addSets[it.key]=it.addN-1;
 if(!dr.addSets[it.key])delete dr.addSets[it.key];
 /* числа убранного подхода не возвращаются при следующем «+ подход» */
 var gone=null, day=cur, id=ME.id, key=it.key, at=nSets(it)-1;
 if(Array.isArray(dr.ex))dr.ex.forEach(function(x){if(x&&x.key===key&&Array.isArray(x.sets)){gone=x.sets[at]||null;x.sets=x.sets.slice(0,at);}});
 if(!writeDraft(dr))return;
 var y=scrollY;renderTrain({quiet:true});scrollTo(0,y);
 haptic(25);
 /* «Вернуть» дописывает только этот подход: всё, что введено после удаления, остаётся */
 toast('Подход убран','undo',{undo:function(){undoDraft(id,day,function(d){
  if(!d.addSets||typeof d.addSets!=='object')d.addSets={};
  d.addSets[key]=(d.addSets[key]||0)+1;
  d.ex.forEach(function(x){if(x&&x.key===key&&Array.isArray(x.sets)&&gone&&x.sets.length===at)x.sets.push(gone);});
 });}});
}
function undoDraft(id,day,fix){
 if(!ME||ME.id!==id)return;
 if(cur!==day){if(!DAYS.some(function(d){return d.id===day;}))return;if(saveDraftDebounced.flush)saveDraftDebounced.flush();setDay(day);}
 saveDraft();
 var d=readDraft()||{ex:[]};d.day=cur;if(!d.ts)d.ts=Date.now();if(!Array.isArray(d.ex))d.ex=[];
 fix(d);if(!writeDraft(d))return;
 keepY(function(){renderTrain({quiet:true});});haptic(25);
}
function toggleCmt(i){
 var box=document.getElementById('cmtbox-'+i), b=document.querySelector('[data-cmtopen="'+i+'"]');
 if(!box)return;
 box.hidden=!box.hidden;
 if(b)b.setAttribute('aria-expanded',box.hidden?'false':'true');
 if(!box.hidden){var ta=box.querySelector('textarea');if(ta)ta.focus();}
}
/* своя заметка с последней тренировки этого упражнения (в этой программе) */
function lastCmt(key){
 var list=S.sessions.filter(inPack).sort(function(a,b){return b.ts-a.ts;});
 for(var n=0;n<list.length;n++){
  var exs=list[n].ex||[];
  for(var j=0;j<exs.length;j++)if(exs[j].key===key)return exs[j].cmt?{t:exs[j].cmt,ts:list[n].ts}:null;
 }
 return null;
}
/* что делали вместо этого упражнения плана в прошлый раз; null — делали по плану */
function lastSwapFor(planKey){
 var list=S.sessions.slice().sort(function(a,b){return b.ts-a.ts;});
 for(var n=0;n<list.length;n++){
  var exs=list[n].ex||[];
  for(var i=0;i<exs.length;i++){
   var x=exs[i];
   if(x.origin==='swap'&&x.swapOf&&x.swapOf.key===planKey)return x.name;
   if(x.key===planKey&&x.origin!=='swap'&&(x.sets||[]).some(function(st){return setCounts(x,st);}))return null;
  }
 }
 return null;
}
function swapHistory(planKey){
 var seen={},out=[];
 S.sessions.slice().sort(function(a,b){return b.ts-a.ts;}).forEach(function(s){
  (s.ex||[]).forEach(function(x){if(x.origin==='swap'&&x.swapOf&&x.swapOf.key===planKey&&!seen[x.key]){seen[x.key]=1;out.push(x.name);}});
 });
 return out;
}

/* ==== ПОДСКАЗКИ НАЗВАНИЙ ==== */
function historyIndex(){
 var idx={};
 S.sessions.forEach(function(s){(s.ex||[]).forEach(function(x){
  if(!x||!x.key||!x.name||!(x.sets||[]).some(function(st){return setCounts(x,st);}))return;
  var o=idx[x.key];if(!o||s.ts>o.ts)idx[x.key]={name:x.name,ts:s.ts,rec:x};
 });});
 return idx;
}
/* порядок: заменял раньше → делал недавно → упражнения программ (только при вводе).
   Каждое слово запроса — начало слова названия: «жим» найдёт «Жим ногами», но не «Отжимания» */
function suggestNames(query,first,exclude){
 var q=normName(query), words=q?q.split(' '):[];
 var hist=historyIndex(), seen={}, out=[];
 function push(name,src){
  var k=exKey(name);if(seen[k]||exclude[k])return;
  var parts=normName(name).split(/[^a-zа-я0-9]+/).filter(Boolean);
  for(var w=0;w<words.length;w++){
   var hit=false;for(var pi=0;pi<parts.length;pi++){if(parts[pi].indexOf(words[w])===0){hit=true;break;}}
   if(!hit)return;
  }
  seen[k]=1;out.push({name:name,key:k,h:hist[k]||null,src:src});
 }
 (first||[]).forEach(function(n){push(n,'swap');});
 Object.keys(hist).map(function(k){return hist[k];}).sort(function(a,b){return b.ts-a.ts;}).forEach(function(h){push(h.name,'hist');});
 if(q&&typeof PACKS!=='undefined'){
  Object.keys(PACKS).forEach(function(pk){(PACKS[pk].DAYS||[]).forEach(function(d){(d.ex||[]).forEach(function(e){push(e.n,'plan');});});});
 }
 return out.slice(0,6);
}
/* «28.11 · 3×12 · 30 кг» — что было в прошлый раз */
function lastStats(x){
 var cnt=0,reps='',top=null;
 (x.sets||[]).forEach(function(st){if(!setCounts(x,st))return;cnt++;if(reps==='')reps=st[1];if(st[0]==='')return;var w=+st[0];if(top===null||(x.mode==='assist'?w<top:w>top))top=w;});
 return {cnt:cnt,reps:reps,top:top};
}
function lastSummary(h){
 if(!h)return '';
 var x=h.rec, st=lastStats(x);
 var dt=new Date(h.ts).toLocaleDateString('ru-RU',{day:'2-digit',month:'2-digit'});
 var wt=x.mode==='assist'?'пом. '+fmtKg(st.top||0)+' кг':x.mode==='bw'?(st.top?'+'+fmtKg(st.top)+' кг':'свой вес'):(st.top!==null?fmtKg(st.top)+' кг':'');
 return dt+' · '+st.cnt+'×'+(st.reps===''?'–':st.reps)+(wt?' · '+wt:'');
}
function renderSugg(box,query,first,exclude,lastName){
 if(!box)return;
 var list=suggestNames(query,first,exclude);
 if(!list.length){
  var q=cleanName(query);
  box.innerHTML=q.length>=2?'<div class="sg-empty">Новое упражнение: «'+esc(q)+'»</div>':'';
  return;
 }
 box.innerHTML=list.map(function(it){
  var isLast=lastName&&it.name===lastName;
  var meta=(isLast?'в прошлый раз':it.src==='swap'?'заменял раньше':'')+(it.h?(isLast||it.src==='swap'?' · ':'')+lastSummary(it.h):(it.src==='swap'||isLast?'':'из программы'));
  return '<button type="button" class="sg'+(isLast?' last':'')+'" role="option" data-name="'+esc(it.name)+'"><b>'+esc(it.name)+'</b><span>'+esc(meta)+'</span></button>';
 }).join('');
}
function wlExclude(skipIdx){var ex={};WL.forEach(function(it,i){if(i!==skipIdx)ex[it.key]=1;});return ex;}
/* в подсказках замены нет того, что уже в тренировке, и самого заменяемого (для него — «↺ вернуть») */
function swapExclude(i){var ex=wlExclude(-1);if(WL[i]&&WL[i].planKey)ex[WL[i].planKey]=1;return ex;}

/* ==== ЗАМЕНА УПРАЖНЕНИЯ (только на эту тренировку) ==== */
function openSwap(i){
 var box=document.getElementById('swapbox-'+i);if(!box)return;
 document.querySelectorAll('.swapbox').forEach(function(b){if(b!==box)b.hidden=true;});
 box.hidden=false;
 var ob=document.querySelector('[data-swapopen="'+i+'"]');if(ob)ob.setAttribute('aria-expanded','true');
 renderSugg(document.getElementById('sw-sg-'+i),'',swapHistory(WL[i].planKey),swapExclude(i),WL[i].origin==='plan'?lastSwapFor(WL[i].planKey):null);
 var inp=document.getElementById('sw-in-'+i);if(inp)inp.focus();
}
function closeSwap(i){
 var b=document.getElementById('swapbox-'+i);if(b)b.hidden=true;
 var ob=document.querySelector('[data-swapopen="'+i+'"]');if(ob){ob.setAttribute('aria-expanded','false');ob.focus();}
}
function applySwap(i,name){
 var it=WL[i];if(!it||it.origin==='extra')return;
 var nm=cleanName(name);
 var err=document.getElementById('sw-err-'+i);
 if(nm.length<2){if(err)err.textContent='Впиши название упражнения';return;}
 var k=exKey(nm);
 if(k!==it.planKey&&wlExclude(i)[k]){if(err)err.textContent='Это упражнение уже есть в тренировке';return;}
 saveDraft();
 var dr=readDraft()||{ex:[]};
 if(!dr.swaps||typeof dr.swaps!=='object')dr.swaps={};
 /* числа в черновике привязаны к упражнению: в новую карточку не переносятся, при «вернуть» восстановятся */
 if(k===it.planKey)delete dr.swaps[it.planKey]; else dr.swaps[it.planKey]=nm;
 if(!writeDraft(dr))return;
 var y=scrollY;renderTrain({quiet:true});scrollTo(0,y);
 haptic(25);
 toast(k===it.planKey?'Возвращено по плану':'Упражнение заменено','ok',{sub:nm});
 var h=document.querySelector('#workout .ex[data-e="'+i+'"] h3');if(h){h.setAttribute('tabindex','-1');h.focus({preventScroll:true});}
}
function unswap(i){var it=WL[i];if(it&&it.origin==='swap')applySwap(i,it.plan.n);}

/* ==== ДОПОЛНИТЕЛЬНЫЕ УПРАЖНЕНИЯ ==== */
function xfVal(id){var el=document.getElementById(id);return el?el.value:''}
function xfErr(msg,focusId){
 var e=document.getElementById('xf-err');if(e)e.textContent=msg||'';
 if(focusId){var f=document.getElementById(focusId);if(f){f.focus();f.classList.add('bad');}}
}
function xfModeHint(){
 var nm=cleanName(xfVal('xf-name'));
 var modes=nm?exModes({n:nm}):null, inCard=weightInCard(modes);
 var wrap=document.getElementById('xf-wwrap'), hint=document.getElementById('xf-hint');
 if(wrap)wrap.hidden=inCard;
 if(hint)hint.textContent=inCard?'Вес для этого упражнения задаётся в карточке: свой вес + / гравитрон / блок.':(modes&&modes[0]==='db2'?'Вес одной гантели.':'');
}
function openExtra(){
 var f=document.getElementById('xform'),b=document.querySelector('[data-xopen]');if(!f)return;
 f.hidden=false;if(b){b.setAttribute('aria-expanded','true');b.hidden=true;}
 xfErr('');
 renderSugg(document.getElementById('xf-sg'),'',[],wlExclude(-1));
 var n=document.getElementById('xf-name');if(n)n.focus();
}
function closeExtra(){
 var f=document.getElementById('xform'),b=document.querySelector('[data-xopen]');if(!f)return;
 f.hidden=true;if(b){b.setAttribute('aria-expanded','false');b.hidden=false;b.focus();}
}
/* выбрал из подсказок то, что уже делал, — подставляем подходы, повторы и вес прошлого раза */
function prefillExtra(name){
 var n=document.getElementById('xf-name');if(n){n.value=name;n.classList.remove('bad');}
 var h=historyIndex()[exKey(name)];
 if(h){
  var st=lastStats(h.rec);
  if(st.cnt)document.getElementById('xf-s').value=Math.min(10,st.cnt);
  if(st.reps!=='')document.getElementById('xf-r').value=st.reps;
  if(st.top!==null&&!needsBW(h.rec.mode))document.getElementById('xf-w').value=st.top;
 }
 xfModeHint();
 document.getElementById('xf-sg').innerHTML='';
 xfErr('');
}
function addExtra(){
 var nm=cleanName(xfVal('xf-name'));
 var s=parseInt(xfVal('xf-s'),10), r=parseInt(xfVal('xf-r'),10);
 var wRaw=String(xfVal('xf-w')).replace(',','.'), w=wRaw===''?'':+wRaw;
 var modes=exModes({n:nm}), inCard=weightInCard(modes);
 if(nm.length<2)return xfErr('Впиши название упражнения','xf-name');
 if(wlExclude(-1)[exKey(nm)])return xfErr('Это упражнение уже есть в тренировке','xf-name');
 if(WL.filter(function(it){return it.origin==='extra';}).length>=EXTRA_MAX)return xfErr('Не больше '+EXTRA_MAX+' дополнительных упражнений');
 if(!(s>=1&&s<=10))return xfErr('Подходов: от 1 до 10','xf-s');
 if(!(r>=1&&r<=100))return xfErr('Повторов: от 1 до 100','xf-r');
 if(!inCard){
  if(w==='')return xfErr('Укажи вес (0 — если без веса)','xf-w');
  if(!(w>=0&&w<=500))return xfErr('Вес: от 0 до 500 кг','xf-w');
 }
 saveDraft();
 var dr=readDraft()||{ex:[]};
 if(!Array.isArray(dr.extras))dr.extras=[];
 if(!Array.isArray(dr.ex))dr.ex=[];
 dr.extras.push({name:nm,s:s,r:r});
 var sets=[];for(var k=0;k<s;k++)sets.push([inCard?'':String(w),String(r),0,0]);
 dr.ex=dr.ex.filter(function(x){return x&&x.key!==exKey(nm);});
 dr.ex.push({key:exKey(nm),sets:sets});
 if(!writeDraft(dr))return;
 renderTrain({quiet:true});
 var idx=-1;WL.forEach(function(it,i){if(it.key===exKey(nm))idx=i;});
 var card=document.querySelector('#workout .ex[data-e="'+idx+'"]');
 if(card){card.scrollIntoView({block:'center',behavior:fxOK()?'smooth':'auto'});var h=card.querySelector('h3');if(h){h.setAttribute('tabindex','-1');h.focus({preventScroll:true});}}
 haptic(25);
 toast('Упражнение добавлено','ok',{sub:nm});
}
function removeExtra(i){
 var it=WL[i];if(!it||it.origin!=='extra')return;
 saveDraft();
 var dr=readDraft()||{ex:[]};
 var id=ME.id, day=cur, key=it.key, pos=-1, ext=null;
 (dr.extras||[]).forEach(function(x,n){if(exKey(cleanName(x&&x.name))===key){pos=n;ext=x;}});
 var exr=(dr.ex||[]).filter(function(x){return x&&x.key===key;})[0], cm=(dr.cmts||{})[key], ad=(dr.addSets||{})[key];
 dr.extras=(dr.extras||[]).filter(function(x){return exKey(cleanName(x&&x.name))!==it.key;});
 dr.ex=(dr.ex||[]).filter(function(x){return x&&x.key!==it.key;});
 if(!writeDraft(dr))return;
 var y=scrollY;renderTrain({quiet:true});scrollTo(0,y);
 toast('Упражнение убрано','undo',{sub:it.def.n,undo:function(){undoDraft(id,day,function(d){
  if(!Array.isArray(d.extras))d.extras=[];
  if(!ext||d.extras.some(function(x){return exKey(cleanName(x&&x.name))===key;}))return;
  d.extras.splice(pos,0,ext);
  d.ex=d.ex.filter(function(x){return x&&x.key!==key;});if(exr)d.ex.push(exr);
  if(cm){d.cmts=d.cmts||{};d.cmts[key]=cm;}
  if(ad){d.addSets=d.addSets||{};d.addSets[key]=ad;}
 });}});
}

/* делегированные обработчики: без inline onclick — названия упражнений не попадают в JS-строки */
document.addEventListener('click',function(e){
 var t=e.target&&e.target.closest?e.target:null;if(!t)return;
 var b;
 if((b=t.closest('[data-swapopen]'))){var si=+b.dataset.swapopen;var sb=document.getElementById('swapbox-'+si);return sb&&!sb.hidden?closeSwap(si):openSwap(si);}
 if((b=t.closest('[data-swapcancel]')))return closeSwap(+b.dataset.swapcancel);
 if((b=t.closest('[data-swapok]'))){var i=+b.dataset.swapok;return applySwap(i,xfVal('sw-in-'+i));}
 if((b=t.closest('[data-swapquick]')))return applySwap(+b.dataset.swapquick,b.dataset.name);
 if((b=t.closest('[data-unswap]')))return unswap(+b.dataset.unswap);
 if((b=t.closest('[data-xopen]')))return openExtra();
 if((b=t.closest('[data-xcancel]')))return closeExtra();
 if((b=t.closest('[data-xadd]')))return addExtra();
 if((b=t.closest('[data-xdel]')))return removeExtra(+b.dataset.xdel);
 if((b=t.closest('[data-addset]')))return addSet(+b.dataset.addset);
 if((b=t.closest('[data-delset]'))){e.stopPropagation();return delSet(+b.dataset.delset);}
 if((b=t.closest('[data-tech]')))return toggleTech(+b.dataset.tech);
 if((b=t.closest('[data-cmtopen]')))return toggleCmt(+b.dataset.cmtopen);
 if((b=t.closest('.xs-b'))){
  var inp=document.getElementById(b.dataset.t);if(!inp)return;
  var st=+b.dataset.step, mn=+inp.min, mx=+inp.max;
  var v=inp.value===''?(+b.dataset.d>0?0:mn):parseFloat(String(inp.value).replace(',','.'))||0;
  v=Math.round((v+(+b.dataset.d)*st)*10)/10;
  inp.value=Math.min(mx,Math.max(mn,v));inp.classList.remove('bad');
  haptic(25);
  return;
 }
 if((b=t.closest('.sg'))){
  var box=b.closest('.sugg');
  if(box&&box.id==='xf-sg')return prefillExtra(b.dataset.name);
  if(box&&box.dataset.e!==undefined)return applySwap(+box.dataset.e,b.dataset.name);
 }
});
document.addEventListener('input',function(e){
 var t=e.target;if(!t||!t.classList)return;
 t.classList.remove('bad');
 if(t.id==='xf-name'){renderSugg(document.getElementById('xf-sg'),t.value,[],wlExclude(-1));xfModeHint();xfErr('');}
 else if(t.classList.contains('nm-in')&&t.dataset.e!==undefined){
  var i=+t.dataset.e;renderSugg(document.getElementById('sw-sg-'+i),t.value,swapHistory(WL[i].planKey),swapExclude(i),WL[i].origin==='plan'?lastSwapFor(WL[i].planKey):null);
  var er=document.getElementById('sw-err-'+i);if(er)er.textContent='';
 }
});
document.addEventListener('keydown',function(e){
 var t=e.target;if(!t||!t.classList)return;
 if(e.key==='Escape'){
  if(t.closest&&t.closest('#xform')){e.preventDefault();return closeExtra();}
  var sb=t.closest&&t.closest('.swapbox');if(sb){e.preventDefault();return closeSwap(+sb.dataset.e);}
 }
 if(e.key!=='Enter')return;
 if(t.classList.contains('nm-in')&&t.dataset.e!==undefined){e.preventDefault();applySwap(+t.dataset.e,t.value);}
 else if(t.id==='xf-name'){e.preventDefault();var nx=document.getElementById('xf-s');if(nx)nx.focus();}
 else if(t.classList.contains('xs-in')){e.preventDefault();var order=['xf-s','xf-r','xf-w'];var n=order.indexOf(t.id);
  var wrap=document.getElementById('xf-wwrap');
  if(n<order.length-1&&!(order[n+1]==='xf-w'&&wrap&&wrap.hidden))document.getElementById(order[n+1]).focus();else addExtra();}
});

/* текст свёрнутой строки подхода; для режимов — коротко, с фактической нагрузкой:
   «пом. 35 × 12 = 51 кг» помещается в строку на 360 px, «пом. 35 кг × 12 повт = 51 кг» — нет */
function setValsText(e,mode,wv,rv){
 if((e.kind||'weight')==='time')return rv!==''?rv+' сек':'—';
 if(!mode||mode==='db2')return (wv!==''?wv+' кг':'—')+' × '+(rv!==''?rv+' повт':'—');
 var rTxt=rv!==''?rv:'—';
 var empty=mode==='bw'?(wv===''&&rv===''):wv==='';
 var t;
 if(mode==='bw')t=(wv!==''&&+wv>0)?'+'+fmtKg(+wv):(empty?'—':'свой вес');
 else if(mode==='assist')t=wv!==''?'пом. '+fmtKg(+wv):'—';
 else t=wv!==''?fmtKg(+wv)+' кг':'—';
 var txt=t+' × '+rTxt;
 if(empty||mode==='stack')return txt;
 var bwv=bodyWeight();
 if(!bwv)return txt+' · нужен вес тела';
 var L=effLoad({mode:mode,bw:bwv.v},[wv===''?'':+wv,rv]);
 return txt+' = '+fmtKg(L)+' кг';
}

/* ==== черновики ==== */
function debounce(fn,ms){var t=null;var f=function(){clearTimeout(t);t=setTimeout(fn,ms);};f.flush=function(){clearTimeout(t);fn();};return f}
function DRAFT_KEY(){return ME?('ironlog_draft_'+ME.id+'_'+cur):'ironlog_draft_x'}
/* черновик пишется из того, что на экране (WL), и только в черновик того дня, для которого WL построен */
function saveDraft(){
 if(!ME||!WL.length||WL.day!==cur)return;
 try{
  var data=[], swaps={}, extras=[], addSets={}, cmts={};
  for(var i=0;i<WL.length;i++){
   var it=WL[i], row=[];
   if(it.addN)addSets[it.key]=it.addN;
   var ta=document.getElementById('cmt-'+i);
   var cv=ta?ta.value.slice(0,CMT_MAX):(it.cmt||'');
   if(cv.trim())cmts[it.key]=cv;
   for(var k=0;k<nSets(it);k++){
    var w=document.querySelector('input[data-e="'+i+'"][data-s="'+k+'"][data-f="w"]');
    var r=document.querySelector('input[data-e="'+i+'"][data-s="'+k+'"][data-f="r"]');
    /* 3-й/4-й элементы: поле унаследовано от прошлой тренировки и не правилось руками */
    var okb=document.querySelector('.set-ok[data-e="'+i+'"][data-s="'+k+'"]');
    /* 5-й элемент: подход отмечен галочкой */
    row.push([w?w.value:'', r?r.value:'', w&&w.dataset.inherited==='true'?1:0, r&&r.dataset.inherited==='true'?1:0, okb&&okb.classList.contains('on')?1:0]);
   }
   var item={key:it.key, sets:row};
   var cm=cardMode(i); if(cm)item.mode=cm;
   data.push(item);
   if(it.origin==='swap')swaps[it.planKey]=it.def.n;
   if(it.origin==='extra')extras.push({name:it.def.n,s:it.def.s,r:it.def.r});
  }
  var ckDone=document.getElementById('ck-done'), ckMin=document.getElementById('ck-min');
  /* руками ничего не менялось (только подставлены прошлые значения), нет замен и доп. упражнений — черновика нет */
  var touched=Object.keys(swaps).length>0||extras.length>0||Object.keys(addSets).length>0||Object.keys(cmts).length>0;
  for(var q2=0;q2<data.length&&!touched;q2++){for(var k2=0;k2<data[q2].sets.length;k2++){var sp=data[q2].sets[k2];if((sp[0]!==''&&sp[2]!==1)||(sp[1]!==''&&sp[3]!==1)||sp[4]===1){touched=true;break;}}}
  if(ckDone&&ckDone.checked!==(ckDone.dataset.def==='1'))touched=true;
  if(ckMin&&ckMin.value!=='')touched=true;
  if(!touched){localStorage.removeItem(DRAFT_KEY());if(typeof armSaveNag==='function')armSaveNag();return;}
  /* данные упражнений, которых сейчас нет на экране (заменили → вернули), сохраняем — до 20 записей */
  var onScreen={};data.forEach(function(x){onScreen[x.key]=1;});
  var old=readDraft();
  if(old&&Array.isArray(old.ex))old.ex.filter(function(x){return x&&x.key&&!onScreen[x.key]&&Array.isArray(x.sets);}).slice(-20).forEach(function(x){data.push(x);});
  /* и заметки к ним: иначе «заменить → вернуть» стирало заметку */
  if(old&&old.cmts&&typeof old.cmts==='object')Object.keys(old.cmts).slice(-20).forEach(function(k){if(!onScreen[k]&&typeof old.cmts[k]==='string')cmts[k]=old.cmts[k];});
  /* ts - момент последней правки: от него считается напоминание «не забыли сохранить»;
     def - значение галочки кардио по умолчанию (подставлено из прошлой тренировки), чтобы отличать его от вашего нажатия */
  var payload={ex:data, swaps:swaps, extras:extras, addSets:addSets, cmts:cmts, day:cur, ts:Date.now(), cardio:{done:ckDone?ckDone.checked:false, min:ckMin?ckMin.value:'', def:ckDone?ckDone.dataset.def==='1':false}};
  try{
   var prev=readDraft();
   /* содержимое не менялось (сохранение при выходе из приложения): не сбрасываем метку времени и счётчик напоминаний */
   if(prev&&JSON.stringify(prev.ex)===JSON.stringify(payload.ex)&&JSON.stringify(prev.cardio)===JSON.stringify(payload.cardio)&&JSON.stringify(prev.swaps||{})===JSON.stringify(payload.swaps)&&JSON.stringify(prev.extras||[])===JSON.stringify(payload.extras)){
    if(prev.ts)payload.ts=prev.ts;
    if(prev.nagN)payload.nagN=prev.nagN;
    if(prev.nagAt)payload.nagAt=prev.nagAt;
    if(prev.nagPending)payload.nagPending=prev.nagPending;
   }
  }catch(e){}
  localStorage.setItem(DRAFT_KEY(),JSON.stringify(payload));
  if(typeof armSaveNag==='function')armSaveNag();
 }catch(e){}
}
var saveDraftDebounced = debounce(saveDraft, 400);
function restoreDraft(){
 if(!ME)return false;
 var raw=localStorage.getItem(DRAFT_KEY());
 if(!raw)return false;
 try{
  var data=JSON.parse(raw);
  if(!data||!Array.isArray(data.ex))return false;
  var any=false;
  for(var n=0;n<data.ex.length;n++){
   var item=data.ex[n];
   if(!item||!item.key||!Array.isArray(item.sets))continue;
   var idx=-1;
   for(var i=0;i<WL.length;i++){if(WL[i].key===item.key){idx=i;break;}}
   if(idx<0)continue;
   for(var k=0;k<item.sets.length;k++){
    var pair=item.sets[k];
    if(!Array.isArray(pair))continue;
    var w=document.querySelector('input[data-e="'+idx+'"][data-s="'+k+'"][data-f="w"]');
    var r=document.querySelector('input[data-e="'+idx+'"][data-s="'+k+'"][data-f="r"]');
    if(w&&pair[0]!==''){w.value=pair[0];w.dataset.inherited=pair[2]===1?'true':'false';if(pair[2]!==1)any=true;}
    if(r&&pair[1]!==''){r.value=pair[1];r.dataset.inherited=pair[3]===1?'true':'false';if(pair[3]!==1)any=true;}
    if(pair[4]===1){var okr=document.querySelector('.set-ok[data-e="'+idx+'"][data-s="'+k+'"]');if(okr){okr.classList.add('on');any=true;}}
   }
  }
  if(data.cardio&&typeof data.cardio==='object'){
   var ckDone=document.getElementById('ck-done'), ckMin=document.getElementById('ck-min');
   if(ckDone){ckDone.checked=!!data.cardio.done; if(ckDone.checked!==(ckDone.dataset.def==='1'))any=true;}
   if(ckMin&&data.cardio.min!==''){ckMin.value=data.cardio.min; ckMin.dataset.inherited='false';}
  }
  return any;
 }catch(e){return false}
}
function dropDraft(){if(!ME)return;try{localStorage.removeItem(DRAFT_KEY());}catch(e){} if(typeof armSaveNag==='function')armSaveNag();}
function draftPlate(){
 var old=document.getElementById('draftplate'); if(old)old.remove();
 var d=document.createElement('div');d.id='draftplate';
 d.innerHTML='<span>⟲ черновик восстановлен</span><button class="copybtn" onclick="dropDraftAndRender()">очистить</button>';
 var w=document.getElementById('workout');
 if(w&&w.parentNode)w.parentNode.insertBefore(d,w);
}
function dropDraftAndRender(){dropDraft();renderTrain();toast('Черновик очищен','ok');}

/* ==== раскрытие компактной строки подхода ==== */
document.addEventListener('click',function(e){
 var lab=e.target&&e.target.closest?e.target.closest('.srow.expanded.open .lab'):null;
 if(lab){setSetOpen(lab.closest('.srow.expanded'),false);return;}
 if(e.target&&e.target.closest&&e.target.closest('.set-ok,.setdel'))return;
 var row=e.target&&e.target.closest?e.target.closest('.srow.compact'):null;
 if(!row)return;
 var box=row.nextElementSibling;
 if(!box||!box.classList.contains('expanded'))return;
 var open=box.classList.contains('open');
 document.querySelectorAll('.srow.expanded.open').forEach(function(b){setSetOpen(b,false);});
 if(!open)setSetOpen(box,true);
});
function setSetOpen(box,on){
 box.classList.toggle('open',on);
 box.setAttribute('aria-hidden',on?'false':'true');
 refreshCompactRow(+box.dataset.e,+box.dataset.s); /* на случай, если значение изменилось без события ввода (автозаполнение клавиатуры) */
 var row=box.previousElementSibling;
 if(row&&row.classList.contains('compact'))row.setAttribute('aria-expanded',on?'true':'false');
 document.body.classList.toggle('set-open',!!document.querySelector('.srow.expanded.open'));
 if(!on)return;
 prefillFromPrevSet(box);
 /* раскрывшийся блок не должен прятаться под нижними плашками: мягко подводим его в видимую область */
 setTimeout(function(){
  var navh=parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-h'))||64;
  var lim=innerHeight-navh-130, rc=box.getBoundingClientRect();
  if(rc.bottom>lim)scrollBy({top:rc.bottom-lim+12,behavior:'smooth'});
 },380);
}

/* новый подход часто повторяет предыдущий: подставляем его значения (приглушённо, их можно поправить) */
function prefillFromPrevSet(box){
 var e=box.dataset.e,k=+box.dataset.s;
 if(!k)return;
 ['w','r'].forEach(function(f){
  var cur=document.querySelector('input[data-e="'+e+'"][data-s="'+k+'"][data-f="'+f+'"]');
  var prev=document.querySelector('input[data-e="'+e+'"][data-s="'+(k-1)+'"][data-f="'+f+'"]');
  if(cur&&prev&&cur.value===''&&prev.value!==''){cur.value=prev.value;cur.dataset.inherited='true';}
 });
 refreshCompactRow(+e,k);
}
/* смахивание вниз за шапку закрывает подход */
(function(){
 var sy=0,sx=0,box=null;
 document.addEventListener('touchstart',function(e){
  var lab=e.target&&e.target.closest?e.target.closest('.srow.expanded.open .lab'):null;
  if(!lab||!e.touches[0]){box=null;return;}
  box=lab.closest('.srow.expanded');sy=e.touches[0].clientY;sx=e.touches[0].clientX;
 },{passive:true});
 document.addEventListener('touchend',function(e){
  if(!box||!e.changedTouches[0])return;
  var dy=e.changedTouches[0].clientY-sy, dx=e.changedTouches[0].clientX-sx;
  if(dy>28&&Math.abs(dx)<40){setSetOpen(box,false);haptic(25);}
  box=null;
 },{passive:true});
})();

/* ==== синхронизация компактной строки с полями ==== */
function refreshCompactRow(i,k){
 var compact=document.querySelector('.srow.compact[data-e="'+i+'"][data-s="'+k+'"]');
 if(!compact)return;
 var w=document.querySelector('input[data-e="'+i+'"][data-s="'+k+'"][data-f="w"]');
 var r=document.querySelector('input[data-e="'+i+'"][data-s="'+k+'"][data-f="r"]');
 var e=WL[i]&&WL[i].def;if(!e)return;
 var sv=compact.querySelector('.set-vals');
 if(sv)sv.textContent=setValsText(e,cardMode(i),w?w.value:'',r?r.value:'');
}
function refreshAllCompacts(){
 for(var i=0;i<WL.length;i++){for(var k=0;k<nSets(WL[i]);k++)refreshCompactRow(i,k);}
}

/* ==== СТЕППЕРЫ ==== */
document.addEventListener('click',function(e){
 var b=e.target&&e.target.closest?e.target.closest('.stp-b'):null;
 if(!b)return;
 var inp=document.querySelector('input[data-e="'+b.dataset.e+'"][data-s="'+b.dataset.s+'"][data-f="'+b.dataset.f+'"]');
 if(!inp)return;
 var md=cardMode(+b.dataset.e);
 var step=b.dataset.f==='w'?(md?LOAD_MODES[md].step:2.5):1;
 var curV=inp.value===''?0:(parseFloat(inp.value)||0);
 var nv=Math.round((curV+(+b.dataset.d)*step)*10)/10;
 inp.value=nv<=0?'':nv;
 inp.dataset.inherited='false';
 inp.classList.remove('bump');void inp.offsetWidth;inp.classList.add('bump');
 haptic(25);
 refreshCompactRow(+b.dataset.e,+b.dataset.s);
 saveDraftDebounced();
});
document.addEventListener('keydown',function(e){
 if(e.key!=='Enter')return;
 var t=e.target;
 if(!t||!t.closest||!t.closest('#workout')||t.tagName!=='INPUT')return;
 if(t.classList.contains('nm-in')||t.classList.contains('xs-in')||t.classList.contains('bw-in'))return;   /* у форм замены и добавления свой Enter */
 var box=t.closest('.srow.expanded');
 if(box){
  e.preventDefault();
  /* «Далее»: вес -> повторы этого же подхода; повторы -> следующий подход (или первый подход следующего упражнения) */
  if(t.dataset.f==='w'){var rr=box.querySelector('input[data-f="r"]');if(rr){focusSel(rr);return;}}
  goNextSet(box);return;
 }
 var all=[].slice.call(document.querySelectorAll('#workout input'));
 var idx=all.indexOf(t);
 if(idx>=0&&idx<all.length-1){e.preventDefault();all[idx+1].focus();}
});
function focusSel(inp){try{inp.focus();if(inp.select)inp.select();}catch(err){}}
function goNextSet(box){
 var e=+box.dataset.e,k=+box.dataset.s;
 if(!WL[e]||!WL[e].def)return; /* WL - список упражнений на экране: план + замены + дополнительные */
 var ne=e,nk=k+1;
 if(nk>=nSets(WL[e])){ne=e+1;nk=0;}
 setSetOpen(box,false);
 if(ne>=WL.length){if(document.activeElement)document.activeElement.blur();return;} /* последний подход последнего упражнения */
 var nb=document.querySelector('.srow.expanded[data-e="'+ne+'"][data-s="'+nk+'"]');
 if(!nb)return;
 setSetOpen(nb,true);
 setTimeout(function(){var f=nb.querySelector('input[data-f="w"]')||nb.querySelector('input[data-f="r"]');if(f)focusSel(f);},80);
}
/* ✓ = подход выполнен: старт таймера отдыха */
document.addEventListener('click',function(e){
 var b=e.target&&e.target.closest?e.target.closest('.set-ok'):null;
 if(!b)return;
 var i=+b.dataset.e;
 var ex=WL[i]&&WL[i].def; if(!ex)return;
 var sec=restParse(ex.rest);
 /* подход отмечается всегда; таймер отдыха запускается, только если для упражнения задана пауза */
 b.classList.add('on');
 b.classList.remove('pop');void b.offsetWidth;b.classList.add('pop');
 haptic(40);
 if(sec)startRest(sec,ex.n);
 saveDraftDebounced();
});

/* ==== ТАЙМЕР ОТДЫХА (нижняя панель) ==== */
var restTimer={endsAt:0,total:0,iv:null};
var restAC=null;
/* «90 сек» → 90; «2–3 мин» → 120 (по нижней границе); «без отдыха» → 0 */
function restParse(str){var t=String(str||'');var m=t.match(/(\d+)/);if(!m)return 0;return /мин/i.test(t)?(+m[1])*60:+m[1]}
function restWidget(){
 var w=document.getElementById('restwidget');
 if(!w){
  w=document.createElement('div');w.id='restwidget';w.className='panel';w.setAttribute('role','timer');
  w.innerHTML='<div id="rt-label">ОТДЫХ</div><div id="rt-time">00:00</div><div id="rt-bar"><i></i></div>'
   +'<div class="rt-btns"><button onclick="addRest(30)">+30 сек</button><button onclick="stopRest()">Пропустить</button></div>';
  document.body.appendChild(w);
 }
 return w;
}
/* сигнал конца отдыха — боксёрский гонг, три удара (gong.mp3, запись «Boxing bell #1», BigSoundBank, CC0).
   Файл в кэше приложения; не загрузился — короткий тон, чтобы сигнал не пропал */
var gongBuf=null, gongLoad=null, gongSrc=null;
function loadGong(){
 if(gongBuf||gongLoad||!restAC)return gongLoad||Promise.resolve();
 gongLoad=fetch('gong.mp3').then(function(r){if(!r.ok)throw 0;return r.arrayBuffer();})
  .then(function(b){return new Promise(function(ok,no){restAC.decodeAudioData(b,ok,no);});})
  .then(function(b){gongBuf=b;gongLoad=null;},function(){gongLoad=null;});
 return gongLoad;
}
function restHush(){if(gongSrc){try{gongSrc.stop();}catch(e){}gongSrc=null;}}
function restBeep(test){
 try{
  if(!test&&!soundOn())return;
  /* test=true вызывается из нажатия кнопки: звуковой контекст можно создать */
  if(!restAC){if(!test)return;restAC=new (window.AudioContext||window.webkitAudioContext)();}
  if(restAC.state==='suspended')restAC.resume();
  if(!gongBuf&&test){loadGong().then(function(){if(soundOn())restRing();});return;}
  restRing();
 }catch(e){}
}
function restRing(){
 try{
  restHush();
  if(gongBuf){
   var s=restAC.createBufferSource();s.buffer=gongBuf;s.connect(restAC.destination);
   s.onended=function(){if(gongSrc===s)gongSrc=null;};s.start();gongSrc=s;return;
  }
  var o=restAC.createOscillator(),g=restAC.createGain();
  o.connect(g);g.connect(restAC.destination);
  o.frequency.value=880;g.gain.value=0.15;
  o.start();o.stop(restAC.currentTime+0.18);
 }catch(e){}
}
function startRestFor(i){
 var e=WL[i]&&WL[i].def; if(!e)return;
 var sec=restParse(e.rest);
 if(!sec){toast('Для этого упражнения отдых не задан','info');return;}
 startRest(sec,e.n);
}
function startRest(sec,label){
 stopRest();
 restTimer.total=sec;
 restTimer.endsAt=Date.now()+sec*1000;
 var w=restWidget();
 w.querySelector('#rt-label').textContent=label||'ОТДЫХ';
 w.classList.add('on');
 document.body.classList.add('resting');
 document.documentElement.style.setProperty('--rest-h',w.offsetHeight+'px');
 try{
  if(!restAC)restAC=new (window.AudioContext||window.webkitAudioContext)();
  if(restAC.state==='suspended')restAC.resume();
  restHush();loadGong();
 }catch(e){}
 restTimer.iv=setInterval(tickRest,250);
 tickRest();
 if(typeof pxRest==='function')pxRest();
}
function tickRest(){
 if(!restTimer.iv)return;
 var w=document.getElementById('restwidget'); if(!w)return;
 var leftMs=Math.max(0,restTimer.endsAt-Date.now());
 var left=Math.ceil(leftMs/1000);
 var mm=String(Math.floor(left/60));if(mm.length<2)mm='0'+mm;
 var ss=String(left%60);if(ss.length<2)ss='0'+ss;
 w.querySelector('#rt-time').textContent=mm+':'+ss;
 var p=restTimer.total?leftMs/1000/restTimer.total:0;
 w.querySelector('#rt-bar i').style.width=(Math.max(0,Math.min(1,p))*100)+'%';
 if(typeof pxTick==='function')pxTick();
 if(left<=0)finishRest();
}
function addRest(sec){
 if(!restTimer.iv)return;
 restTimer.endsAt+=sec*1000;
 restTimer.total+=sec;
 tickRest();
}
function finishRest(){
 stopRest();
 haptic([250,120,250]);
 restBeep();
 toast('Отдых окончен','info',{sub:'Следующий подход'});
 eyeFlare();
}
function stopRest(){
 var was=!!restTimer.iv;
 if(restTimer.iv){clearInterval(restTimer.iv);restTimer.iv=null;}
 var w=document.getElementById('restwidget'); if(w)w.classList.remove('on');
 document.body.classList.remove('resting');
 if(was&&typeof pxRest==='function')pxRest();
}
document.addEventListener('visibilitychange',function(){
 if(!document.hidden&&restTimer.iv)tickRest();
});

/* ==== WAKE LOCK ==== */
var wl=null, wlEnabled=(localStorage.getItem('ironlog_wl')!=='0');
function keepAwake(on){
 if(on&&!wl&&navigator.wakeLock){navigator.wakeLock.request('screen').then(function(l){wl=l;l.addEventListener('release',function(){if(wl===l){wl=null;updateWlChip();}});updateWlChip();}).catch(function(){wl=null;updateWlChip();});}
 else if(!on&&wl){wl.release().then(function(){wl=null;updateWlChip();}).catch(function(){wl=null;updateWlChip();});}
}
function updateWlChip(){var c=document.getElementById('wl-chip');if(c)c.textContent=wl?'☀ экран: не гаснет':'☀ экран: как обычно';}
function toggleWake(){wlEnabled=!wlEnabled;try{localStorage.setItem('ironlog_wl',wlEnabled?'1':'0');}catch(e){}keepAwake(wlEnabled&&document.body.dataset.view==='train');}
new MutationObserver(function(){
 var inTrain=document.body.dataset.view==='train';
 if(inTrain){if(wlEnabled)keepAwake(true);}
 else{keepAwake(false);}
}).observe(document.body,{attributes:true,attributeFilter:['data-view']});
document.addEventListener('visibilitychange',function(){
 if(!document.hidden&&wlEnabled&&document.body.dataset.view==='train')keepAwake(true);
});

/* ==== СПАРКЛАЙН ==== */
function sparkline(points){
 if(!points||points.length<2)return '';
 var w=260,h=54,pad=6;
 var xs=[],ys=[];
 for(var i=0;i<points.length;i++){xs.push(points[i].t);ys.push(points[i].v);}
 var x0=Math.min.apply(null,xs),x1=Math.max.apply(null,xs);
 var y0=Math.min.apply(null,ys),y1=Math.max.apply(null,ys);
 var d='';
 for(var j=0;j<points.length;j++){
  var sx=pad+((xs[j]-x0)/((x1-x0)||1))*(w-pad*2);
  var sy=h-pad-((ys[j]-y0)/((y1-y0)||1))*(h-pad*2);
  d+=(j?'L':'M')+sx.toFixed(1)+','+sy.toFixed(1);
 }
 var lx=(pad+((xs[xs.length-1]-x0)/((x1-x0)||1))*(w-pad*2)).toFixed(1);
 var ly=(h-pad-((ys[ys.length-1]-y0)/((y1-y0)||1))*(h-pad*2)).toFixed(1);
 return '<svg viewBox="0 0 '+w+' '+h+'" class="spark" role="img" aria-label="динамика с '+ys[0]+' до '+ys[ys.length-1]+'">'
  +'<path d="'+d+'" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'
  +'<circle cx="'+lx+'" cy="'+ly+'" r="3.5" fill="currentColor"/></svg>';
}
function renderVolChart(){
 var host=document.getElementById('volchart');
 if(!host){
  host=document.createElement('div');host.id='volchart';
  var anchor=document.querySelector('#view-train .actions');
  if(anchor&&anchor.parentNode)anchor.parentNode.insertBefore(host,anchor.nextSibling); else return;
 }
 if(lookNew()&&typeof posterWeeks==='function'){posterWeeks();return;}
 var asc=S.sessions.slice().sort(function(a,b){return a.ts-b.ts;});
 var pts=[];
 for(var i=0;i<asc.length;i++){var v=vol(asc[i]);if(v>0)pts.push({t:asc[i].ts,v:v});}
 if(pts.length<2){host.innerHTML='';return;}
 var last=pts[pts.length-1].v, prev=pts[pts.length-2].v, df=last-prev;
 var cls=df>=0?'up':'dn', sign=df>=0?'▲':'▼';
 host.innerHTML='<div class="chart wide"><div class="ch-head"><span>тоннаж за тренировку</span><b>'
  +last.toLocaleString('ru-RU')+' кг</b><i class="'+cls+'">'+sign+Math.abs(df).toLocaleString('ru-RU')+'</i></div>'
  +sparkline(pts.slice(-12))+'</div>';
}

/* ==== PR по упражнению ====
   «Лучший подход» в записи; чем больше score, тем лучше: вес — больше вес; свой вес — больше отягощение;
   гравитрон — меньше помощи. Вес тела в score не входит, иначе похудение давало бы ложные рекорды. */
function topSet(rec){
 var m=rec.mode, top=null, topScore=-Infinity;
 var sets=rec.sets||[];
 for(var k=0;k<sets.length;k++){
  var st=sets[k];
  if(!setCounts(rec,st))continue;
  if((!m||m==='db2'||m==='stack')&&st[0]==='')continue;
  if(m==='assist'&&!(+st[1]>0))continue;
  var w=st[0]===''?0:(+st[0]||0);
  var sc=m==='assist'?-w:w;
  if(sc>topScore||(sc===topScore&&(+st[1]||0)>(+(top&&top[1])||0))){topScore=sc;top=st;}
 }
 return top?{set:top,score:topScore}:null;
}
/* рекорд: больше вес (гравитрон — меньше помощь) или тот же вес на больше повторов */
function beats(score,reps,b){return score>b.score||(score===b.score&&(+reps||0)>(+b.r||0));}
/* mode=null — обычное упражнение; иначе только записи в этом режиме; before — только то, что было раньше этой даты */
function exStats(key,mode,before){
 var best=null, series=[];
 for(var n=0;n<S.sessions.length;n++){
  var s=S.sessions[n];
  if(before&&s.ts>=before)continue;
  var exs=s.ex||[];
  for(var i=0;i<exs.length;i++){
   var x=exs[i];
   if(x.key!==key)continue;
   if(mode&&recMode(x)!==mode)continue;
   var t=topSet(x);
   if(!t)continue;
   var L=effLoad(x,t.set);
   /* на графике — фактическая нагрузка: линия вверх = прогресс в любом режиме */
   series.push({t:s.ts,v:L!==null?L:+t.set[0]||0});
   if(!best||beats(t.score,t.set[1],best)||(t.score===best.score&&(+t.set[1]||0)===(+best.r||0)&&s.ts<best.ts))best={score:t.score,w:t.set[0]===''?0:+t.set[0],r:t.set[1],ts:s.ts,L:L};
  }
 }
 series.sort(function(a,b){return a.t-b.t;});
 return {best:best,series:series};
}
function prText(b,mode){
 var dt=new Date(b.ts).toLocaleDateString('ru-RU',{day:'2-digit',month:'2-digit'});
 var reps=(b.r!==''&&b.r!==undefined)?b.r:'–';
 var hasL=b.L!==null&&b.L!==undefined&&(mode==='bw'||mode==='assist');
 var tail=hasL?' ('+fmtKg(b.L)+' кг)':'';
 if(mode==='bw')return 'PR <b>'+(b.w>0?'+'+fmtKg(b.w)+' кг':'свой вес')+'</b>'+tail+' × '+reps+' · '+dt+(hasL?' · e1RM ≈ '+e1rm(b.L,b.r):'');
 if(mode==='assist')return 'PR помощь <b>'+fmtKg(b.w)+' кг</b>'+tail+' × '+reps+' · '+dt;
 return 'PR <b>'+fmtKg(b.w)+'</b> × '+reps+' · '+dt+' · e1RM ≈ '+e1rm(b.w,b.r);
}
function e1rm(w,r){r=+r||0;return r>1?Math.round(w*(1+r/30)):Math.round(w);}

/* ==== рендер тренировки ==== */
/* правила дня: при первом показе раскрыты, со следующего запуска свёрнуты; нажатие помним до перезапуска */
var rulesSt={}, techSt={};
function rulesOpenFor(d){
 var k=(ME?ME.id:'x')+'_'+curPack()+'_'+d.id;
 if(rulesSt[k]===undefined){
  /* экран рисуется и заранее, пока открыта главная: показом это не считаем */
  if(document.body.dataset.view!=='train'||(typeof pxOn==='function'&&pxOn()&&(pxGo==='ex'||(PX[pxKey()]&&PX[pxKey()].i>=0))))return localStorage.getItem('ironlog_rules_'+k)!=='1';
  try{rulesSt[k]=localStorage.getItem('ironlog_rules_'+k)!=='1';localStorage.setItem('ironlog_rules_'+k,'1');}catch(e){rulesSt[k]=true;}
 }
 return rulesSt[k];
}
document.addEventListener('toggle',function(e){
 var t=e.target;if(t&&t.classList&&t.classList.contains('rules')&&t.isConnected&&document.body.dataset.view==='train'){var d=curDayDef();if(d)rulesSt[(ME?ME.id:'x')+'_'+curPack()+'_'+d.id]=t.open;}
},true);
function toggleTech(i){
 var it=WL[i],b=document.getElementById('tech-'+i),q=document.querySelector('[data-tech="'+i+'"]');if(!it||!b||!q)return;
 b.hidden=!b.hidden;techSt[it.key]=!b.hidden;q.setAttribute('aria-expanded',b.hidden?'false':'true');
}
function renderTrain(opts){
 opts=opts||{};
 tabs();
 var d=curDayDef();
 if(!d)return;
 document.getElementById('dayhead').textContent='День '+d.id+' · '+dayLabel(d.t)+' — '+d.sub;
 var prev=lastOf(cur);
 WL=buildWL(d,readDraft());WL.day=cur;
 var dm=draftModes();
 var html='';
 var cy=cycleInfo();
 html+=cycleBar(d,cy);
 if(d.rules){
  html+='<details class="ex ss rules"'+(rulesOpenFor(d)?' open':'')+'><summary><h3>'+esc(d.rulesTitle||'Правила безопасности')+'</h3></summary>';
  for(var r=0;r<d.rules.length;r++)html+='<div class="note">• '+esc(d.rules[r])+'</div>';
  html+='</details>';
 }
 for(var i=0;i<WL.length;i++)html+=cardHTML(i,WL[i],prev,dm);
 html+=extraFormHTML();
 var pc=prev?prev.cardio:null;
 var pcMin=(pc&&pc.min!=='')?pc.min:null;
 html+='<div class="ex cardio"><h3>Кардио <u style="text-decoration:none;color:var(--mut);font-weight:500">(заминка)</u></h3>'
  +'<div class="meta">низкая интенсивность · пульс 110–130 · после силовой</div>'
  +'<div class="ex-btns"><button class="copybtn" id="wl-chip" onclick="toggleWake()">☀ экран: …</button></div>'
  +'<label class="ckrow"><input type="checkbox" id="ck-done" data-def="'+((pc&&pc.done)?'1':'0')+'" '+((pc&&pc.done)?'checked':'')+'><span>выполнено</span></label>'
  +'<div class="sets"><div class="srow one"><span class="lab">минуты</span>'
  +'<input type="number" step="1" min="0" inputmode="numeric" id="ck-min" placeholder="'+(pcMin?pcMin:'мин')+'" value="">'
  +'</div></div></div>';
 document.getElementById('workout').innerHTML=html;
 var act=document.querySelector('#view-train .actions');
 if(act)act.classList.add('primary');
 updateWlChip();
 dockTabs();
 var restored=restoreDraft();
 refreshAllCompacts();
 var plate=document.getElementById('draftplate');
 /* после своих действий (замена, добавление, режим) плашка «черновик восстановлен» не нужна */
 if(restored&&!opts.quiet){draftPlate();}
 else if(plate&&!restored){plate.remove();}
 journal();
 if(typeof pxRender==='function')pxRender();
}

/* ==== ЦИКЛ (программы с CYCLE) И ПОДСКАЗКА ПРОГРЕССИИ (ВСЕ ПРОГРАММЫ) ====
   ПРАВИЛО: подсказка работает в любой программе сама, по полю r упражнения (диапазон повторов) — ничего настраивать не нужно.
   Полоса «Неделя N из …» и тишина в разгрузку — только если у программы есть CYCLE.
   Неделя цикла — от первой тренировки в программе. Подсказка по верхней границе диапазона повторов ±1:
   у упражнений с топ-сетом («6–8 / 8–10») смотрим подход 1, у остальных («8–10», «12–20») — последний подход.
   На гравитроне прогресс — меньше помощи, поэтому там «убавь помощь». */
function cycleInfo(){
 var pk=PACKS[(ME&&ME.pack)||'default'];var cy=pk&&pk.CYCLE;if(!cy||!cy.length)return null;
 var first=null;
 S.sessions.forEach(function(s){if(inPack(s)&&(first===null||s.ts<first))first=s.ts;});
 var w=0;
 if(first!==null){
  var d0=new Date(first);d0.setHours(0,0,0,0);var t=new Date();t.setHours(0,0,0,0);
  w=Math.floor(Math.max(0,Math.round((t-d0)/864e5))/7)%cy.length;
 }
 return {week:w+1,n:cy.length,rpe:cy[w].rpe,deload:!!cy[w].deload};
}
/* верхняя граница диапазона топ-сета: «6–8 / 8–10» → 8; без «/» — не топ-сет */
function topUpper(e){
 var r=String(e&&e.r||'');if(r.indexOf('/')<0)return null;
 var m=r.split('/')[0].match(/(\d+)\s*[–-]\s*(\d+)/)||r.split('/')[0].match(/(\d+)/);
 return m?+(m[2]||m[1]):null;
}
/* топ-сеты упражнения по порядку тренировок (в этой программе) */
function topSeries(key){
 var out=[];
 S.sessions.filter(inPack).sort(function(a,b){return a.ts-b.ts;}).forEach(function(s){
  (s.ex||[]).forEach(function(x){
   if(x.key!==key||!x.sets||!x.sets[0])return;
   var st=x.sets[0];if(st[0]===''||!(+st[1]>0))return;
   out.push({w:+st[0],r:+st[1],ts:s.ts});
  });
 });
 return out;
}
/* верхняя граница диапазона: «8–10» → 10, «8–12 на ногу» → 12, «12» → 12 */
function repUpper(e){
 var r=String(e&&e.r||'');var m=r.match(/(\d+)\s*[–-]\s*(\d+)/)||r.match(/(\d+)/);
 return m?+(m[2]||m[1]):null;
}
function progHint(e,key,cy,mode){
 if((cy&&cy.deload)||(e.kind||'weight')==='time')return '';
 var up=topUpper(e), w, r, lab;
 if(up){
  var ser=topSeries(key);if(!ser.length)return '';
  var T=ser[ser.length-1];w=T.w;r=T.r;lab='Прошлый топ-сет';
 }else{
  up=repUpper(e);if(!up)return '';
  var rec=lastRecFor(key,mode||null);if(!rec||!rec.sets)return '';
  var last=null;
  for(var k=Math.min(rec.sets.length,rec.xs||rec.sets.length)-1;k>=0;k--){var st=rec.sets[k];if(st&&+st[1]>0&&(st[0]!==''||mode==='bw')){last=st;break;}}
  if(!last)return '';
  w=last[0]===''?0:+last[0];r=+last[1];lab='Последний подход';
 }
 var go=r>=up-1;
 var wt=mode==='assist'?'пом. '+fmtKg(w)+' кг':mode==='bw'?(w>0?'+'+fmtKg(w)+' кг':'свой вес'):fmtKg(w)+' кг';
 var act=mode==='assist'?(go?'<b>убавь помощь</b>':'<b>оставь помощь</b>, добери до '+up):(go?'<b>прибавь вес</b>':'<b>оставь вес</b>, добери до '+up);
 return '<div class="proghint'+(go?' up':'')+'">'+lab+': '+wt+' × '+r+' — '+act+'</div>';
}
/* топ-сет падает 2 тренировки подряд (по e1RM): три последних — каждый ниже предыдущего */
function dropping(key){
 var s=topSeries(key);if(s.length<3)return false;
 var a=e1rm(s[s.length-3].w,s[s.length-3].r),b=e1rm(s[s.length-2].w,s[s.length-2].r),c=e1rm(s[s.length-1].w,s[s.length-1].r);
 return b<a&&c<b;
}
/* заметка программы с RPE текущей недели; в разгрузку — без бэк-офф и майо */
function noteText(e,cy){
 var t=String(e.note||'');if(!cy)return t.replace('{RPE}','8');
 if(cy.deload){
  if(t.indexOf('{RPE}')>=0)return 'Разгрузка: только подход 1 на RPE '+cy.rpe+', без бэк-офф';
  if(/майо/i.test(t))return 'Разгрузка: без майо';
 }
 return t.replace('{RPE}',cy.rpe);
}
function cycleBar(d,cy){
 if(!cy)return '';
 var h='<div class="cyclebar'+(cy.deload?' deload':'')+'">'+(cy.deload
  ?'<b>Цикл: неделя '+cy.week+' из '+cy.n+' — разгрузка:</b> топ-сет RPE '+esc(cy.rpe)+', без бэк-офф и майо'
  :'<b>Цикл: неделя '+cy.week+' из '+cy.n+'</b> · топ-сет RPE '+esc(cy.rpe))+'</div>';
 if(!cy.deload){
  var drop=[];WL.forEach(function(it){if(topUpper(it.def)&&dropping(it.key))drop.push(it.def.n);});
  if(drop.length)h+='<div class="cyclebar warn">Топ-сет падает 2 тренировки подряд: '+esc(drop.join(', '))+'. По правилам — разгрузка досрочно</div>';
 }
 return h;
}

/* одна карточка: упражнение плана, замена или дополнительное */
function cardHTML(i,it,prev,dm){
 var e=it.def, key=it.key;
 var mode=modeFor(e,dm), cy=cycleInfo(), nt=noteText(e,cy);
 var isTime=(e.kind||'weight')==='time';
 var prevRec=null;
 if(mode){
  /* прошлые числа — только из того же режима: «35» на гравитроне и «35» блина — разные вещи */
  prevRec=lastRecFor(key,mode);
 }else if(it.origin==='plan'){
  if(prev&&prev.ex){for(var z=0;z<prev.ex.length;z++){if(prev.ex[z].key===key){prevRec=prev.ex[z];break;}}}
 }else{
  prevRec=lastRecFor(key,null);
 }
 var hasAny=false;
 if(prevRec&&prevRec.sets){for(var y=0;y<prevRec.sets.length;y++){if(setCounts(prevRec,prevRec.sets[y])){hasAny=true;break;}}}
 var prline='';
 if(mode||(e.kind||'weight')==='weight'){
  var stt=exStats(key,mode);
  if(stt.best)prline='<div class="prline"><span>'+prText(stt.best,mode)+'</span>'+(stt.series.length>1?sparkline(stt.series.slice(-10)):'')+'</div>';
 }
 var btns='';
 /* кнопки — одной строкой на любой ширине: короткие подписи, полный текст — в aria-label */
 if(hasAny)btns+='<button class="copybtn" onclick="copyPrev('+i+')" aria-label="подставить прошлый раз">« прошлый</button>';
 var cmtOpen=!!it.cmt;
 if(restParse(e.rest))btns+='<button class="copybtn" onclick="startRestFor('+i+')" aria-label="таймер отдыха '+esc(e.rest)+'">⏱ '+esc(e.rest)+'</button>';
 var swapUI='';
 if(it.origin!=='extra'){
  /* прошлая замена — первой подсказкой в окне замены, а не отдельной кнопкой: так не появляется лишняя строка */
  btns+='<button class="copybtn" data-swapopen="'+i+'" aria-expanded="false" aria-controls="swapbox-'+i+'" aria-label="'+(it.origin==='swap'?'заменить на другое':'заменить упражнение')+'">⇄ '+(it.origin==='swap'?'другое':'замена')+'</button>';
  swapUI='<div class="swapbox" id="swapbox-'+i+'" data-e="'+i+'" hidden>'
   +'<label class="xf-l" for="sw-in-'+i+'">Чем заменить «'+esc(it.origin==='swap'?it.plan.n:e.n)+'»</label>'
   +'<input type="text" class="nm-in" id="sw-in-'+i+'" data-e="'+i+'" autocomplete="off" autocapitalize="sentences" maxlength="60" placeholder="название упражнения" enterkeyhint="done">'
   +'<div class="sugg" id="sw-sg-'+i+'" data-e="'+i+'" role="listbox" aria-label="Подсказки"></div>'
   +'<div class="xf-err" id="sw-err-'+i+'" aria-live="polite"></div>'
   +'<div class="xf-btns"><button type="button" class="xf-btn" data-swapcancel="'+i+'">Отмена</button>'
   +'<button type="button" class="xf-btn acc" data-swapok="'+i+'">Заменить</button></div>'
   +'<div class="modehint">Замена только на эту тренировку. В следующий раз будет упражнение из плана и кнопка «как в прошлый раз».</div>'
   +'</div>';
 }
 /* своя заметка: кнопка в строке, поле по нажатию */
 btns+='<button class="copybtn cmtbtn" data-cmtopen="'+i+'" aria-expanded="'+(cmtOpen?'true':'false')+'" aria-controls="cmtbox-'+i+'" aria-label="своя заметка к упражнению" title="заметка">✎</button>';
 var cmtUI='<div class="cmtbox" id="cmtbox-'+i+'"'+(cmtOpen?'':' hidden')+'><label class="xf-l" for="cmt-'+i+'">Моя заметка к упражнению</label>'
  +'<textarea id="cmt-'+i+'" class="cmt-in" data-cmt="'+i+'" rows="2" maxlength="'+CMT_MAX+'" placeholder="например: другой тренажёр, болело плечо">'+esc(it.cmt||'')+'</textarea></div>';
 var pc=lastCmt(key);
 var prevCmt=pc?'<div class="prevcmt"><span>Твоя заметка · '+new Date(pc.ts).toLocaleDateString('ru-RU',{day:'2-digit',month:'2-digit'})+'</span>'+esc(pc.t)+'</div>':'';
 var head='<div class="ex-head"><h3>'+esc(e.n)+'</h3>'
  +(it.origin==='extra'?'<button type="button" class="xdel" data-xdel="'+i+'" aria-label="Убрать «'+esc(e.n)+'» из тренировки">✕</button>':'')
  +'</div>';
 var sub=it.origin==='swap'?'<div class="swapof">вместо: <s>'+esc(it.plan.n)+'</s><button type="button" class="linkbtn" data-unswap="'+i+'">↺ вернуть</button></div>':'';
 var meta='<div class="meta"><b>'+e.s+' × '+esc(e.r)+'</b> · отдых '+esc(e.rest)+(it.origin==='extra'?' · <span class="xtag">доп.</span>':'')+(/майо/i.test(nt)&&!(cy&&cy.deload)?' · <b>майо</b>':'')+'</div>';
 /* хват и заметка программы — по нажатию «техника»; новое упражнение (ещё не делали) открыто сразу */
 if(e.grip||nt){
  var tOpen=techSt[key]!==undefined?techSt[key]:!lastRecFor(key,null);
  meta='<div class="metarow">'+meta+'<button type="button" class="techbtn" data-tech="'+i+'" aria-expanded="'+tOpen+'" aria-controls="tech-'+i+'" aria-label="хват и техника: '+esc(e.n)+'">техника</button></div>'
   +'<div class="tech" id="tech-'+i+'"'+(tOpen?'':' hidden')+'>'
   +(e.grip?'<div class="grip">Хват: '+esc(e.grip)+'</div>':'')+(nt?'<div class="note">'+esc(nt)+'</div>':'')+'</div>';
 }
 var unit=isTime?'сек':'кг', unitR=isTime?'сек':'повт';
 var wPh=mode?LOAD_MODES[mode].ph:unit;
 var wAria=mode==='bw'?'дополнительный груз':(mode==='assist'?'помощь гравитрона':(mode==='db2'?'вес одной гантели':'вес'));
 var sets='', NS=nSets(it);
 for(var k=0;k<NS;k++){
  var p=['',''], isX=k>=e.s;
  /* добавленный подход — пустой: прошлые числа только для подходов по плану */
  if(!isX&&prevRec&&prevRec.sets&&prevRec.sets[k]&&setCounts(prevRec,prevRec.sets[k]))p=prevRec.sets[k];
  var wVal=p[0];
  var rVal=(p[1]!==undefined&&p[1]!=='')?p[1]:'';
  sets+='<div class="srow compact'+(isX?' xset':'')+'" tabindex="0" role="button" aria-expanded="false" data-e="'+i+'" data-s="'+k+'">'
   +'<span class="set-num">'+(k+1)+'</span>'
   +'<span class="set-vals">—</span>'
   +(isX?'<span class="settag">доп.</span>':'')
   +(isX&&k===NS-1?'<button type="button" class="setdel" data-delset="'+i+'" aria-label="убрать подход '+(k+1)+'">✕</button>':'')
   +'<button class="set-ok" data-e="'+i+'" data-s="'+k+'" aria-label="подход выполнен">✓</button>'
   +'</div>'
   +'<div class="srow expanded" aria-hidden="true" data-e="'+i+'" data-s="'+k+'"><div class="ex-in">'
   +'<span class="lab" role="button" aria-label="свернуть подход"><span>Подход <b>'+(k+1)+'</b></span><i class="lab-chev" aria-hidden="true"></i></span>'
   +(isTime?'':'<div class="stp">'
    +'<button class="stp-b" data-e="'+i+'" data-s="'+k+'" data-f="w" data-d="-1" aria-label="минус: '+wAria+'">−</button>'
    +'<input type="number" step="0.5" min="0" inputmode="decimal" placeholder="'+wPh+'" aria-label="'+wAria+', кг" data-e="'+i+'" data-s="'+k+'" data-f="w" data-inherited="'+(wVal!==''?'true':'false')+'" value="'+esc(String(wVal))+'" enterkeyhint="next">'
    +'<button class="stp-b" data-e="'+i+'" data-s="'+k+'" data-f="w" data-d="1" aria-label="плюс: '+wAria+'">+</button>'
    +'</div>')
   +'<div class="stp">'
   +'<button class="stp-b" data-e="'+i+'" data-s="'+k+'" data-f="r" data-d="-1" aria-label="минус '+unitR+'">−</button>'
   +'<input type="number" step="1" min="0" inputmode="numeric" placeholder="'+unitR+'" aria-label="'+(isTime?'секунды':'повторы')+'" data-e="'+i+'" data-s="'+k+'" data-f="r" data-inherited="'+(rVal!==''?'true':'false')+'" value="'+esc(String(rVal))+'" enterkeyhint="next">'
   +'<button class="stp-b" data-e="'+i+'" data-s="'+k+'" data-f="r" data-d="1" aria-label="плюс '+unitR+'">+</button>'
   +'</div>'
   +'</div></div>';
 }
 var exCls=e.sup?'sup':(isTime?'tm':'');
 exCls+=(it.origin==='swap'?' is-swap':'')+(it.origin==='extra'?' is-extra':'');
 return '<div class="ex '+exCls+'" data-e="'+i+'" data-origin="'+it.origin+'"'+(mode?' data-mode="'+mode+'"':'')+'>'
  +head
  +(e.sup?'<span class="supbadge">СУПЕРСЕТ '+esc(e.sup)+'</span>':'')
  +sub+meta
  +modeBox(i,e,mode)
  +prline
  +progHint(e,key,cy,mode)
  +prevCmt
  +'<div class="ex-btns">'+btns+'</div>'
  +cmtUI
  +swapUI
  +'<div class="sets">'+sets+'</div>'
  +(NS<SET_MAX?'<button type="button" class="addset" data-addset="'+i+'" aria-label="добавить подход к «'+esc(e.n)+'»">+ подход</button>':'')
  +'</div>';
}

/* «+ Добавить упражнение» — форма раскрывается на месте, без модального окна */
function extraFormHTML(){
 var full=WL.filter(function(it){return it.origin==='extra';}).length>=EXTRA_MAX;
 function xs(id,label,val,min,max,step,mode){
  return '<div class="xs"'+(id==='xf-w'?' id="xf-wwrap"':'')+'><label class="xf-l" for="'+id+'">'+label+'</label><div class="xs-row">'
   +'<button type="button" class="xs-b" data-t="'+id+'" data-d="-1" data-step="'+step+'" aria-label="'+label+': меньше">−</button>'
   +'<input type="number" class="xs-in" id="'+id+'" value="'+val+'" min="'+min+'" max="'+max+'" step="'+step+'" inputmode="'+mode+'" enterkeyhint="next">'
   +'<button type="button" class="xs-b" data-t="'+id+'" data-d="1" data-step="'+step+'" aria-label="'+label+': больше">+</button></div></div>';
 }
 return '<div class="ex addx">'
  +'<button type="button" class="addx-open" data-xopen aria-expanded="false" aria-controls="xform"'+(full?' disabled':'')+'>'
  +(full?'Добавлено максимум упражнений ('+EXTRA_MAX+')':'+ Добавить упражнение')+'</button>'
  +'<div id="xform" class="xform" hidden>'
  +'<h3>Дополнительное упражнение</h3>'
  +'<label class="xf-l" for="xf-name">Название</label>'
  +'<input type="text" class="nm-in" id="xf-name" autocomplete="off" autocapitalize="sentences" maxlength="60" placeholder="например, Подтягивания обратным хватом" enterkeyhint="next">'
  +'<div class="sugg" id="xf-sg" role="listbox" aria-label="Подсказки"></div>'
  +'<div class="xf-grid">'
  +xs('xf-s','Подходы',3,1,10,1,'numeric')
  +xs('xf-r','Повторы',10,1,100,1,'numeric')
  +xs('xf-w','Вес, кг','',0,500,2.5,'decimal')
  +'</div>'
  +'<div class="modehint" id="xf-hint"></div>'
  +'<div class="xf-err" id="xf-err" aria-live="polite"></div>'
  +'<div class="xf-btns"><button type="button" class="xf-btn" data-xcancel>Отмена</button>'
  +'<button type="button" class="xf-btn acc" data-xadd>Добавить</button></div>'
  +'</div></div>';
}

function copyPrev(i){
 var it=WL[i]; if(!it)return;
 var key=it.key, cm=cardMode(i), prevEx=null;
 if(cm){prevEx=lastRecFor(key,cm);}
 else if(it.origin!=='plan'){prevEx=lastRecFor(key,null);}
 else{
  var prev=null;
  for(var n=S.sessions.length-1;n>=0;n--){
   var s=S.sessions[n];
   if(s.dayId===cur&&inPack(s)&&s.ex){for(var z=0;z<s.ex.length;z++){if(s.ex[z].key===key){prev=s;break;}}}
   if(prev)break;
  }
  if(prev){for(var z2=0;z2<prev.ex.length;z2++){if(prev.ex[z2].key===key){prevEx=prev.ex[z2];break;}}}
 }
 if(!prevEx||!Array.isArray(prevEx.sets)){if(cm)toast('В режиме «'+LOAD_MODES[cm].short+'» записей ещё нет','info');return;}
 for(var k=0;k<prevEx.sets.length;k++){
  var set=prevEx.sets[k];
  var wi=document.querySelector('input[data-e="'+i+'"][data-s="'+k+'"][data-f="w"]');
  var ri=document.querySelector('input[data-e="'+i+'"][data-s="'+k+'"][data-f="r"]');
  if(wi&&set[0]!==''){wi.value=set[0];wi.dataset.inherited='false';}
  if(ri&&set[1]!==''){ri.value=set[1];ri.dataset.inherited='false';}
  refreshCompactRow(i,k);
 }
 toast('Последние веса подставлены','ok');
 saveDraftDebounced();
}

function collect(){
 var out=[];
 for(var i=0;i<WL.length;i++){
  var it=WL[i], e=it.def, sets=[];
  for(var k=0;k<nSets(it);k++){
   var w=document.querySelector('input[data-e="'+i+'"][data-s="'+k+'"][data-f="w"]');
   var r=document.querySelector('input[data-e="'+i+'"][data-s="'+k+'"][data-f="r"]');
   var wv=w?w.value:'', rv=r?r.value:'';
   sets.push([wv===''?'':+wv, rv===''?'':+rv]);
  }
  var rec={ key:it.key, name:e.n, note:noteText(e,cycleInfo()), sets:sets };
  /* xs — сколько подходов было по плану: остальные добавлены («доп.») */
  if(nSets(it)>e.s)rec.xs=e.s;
  var cta=document.getElementById('cmt-'+i), cv=(cta?cta.value:'').trim().slice(0,CMT_MAX);
  if(cv)rec.cmt=cv;
  if(it.origin==='swap'){rec.origin='swap';rec.swapOf={key:it.planKey,name:it.plan.n};}
  if(it.origin==='extra')rec.origin='extra';
  var m=cardMode(i);
  if(m){
   rec.mode=m;
   /* вес тела фиксируем в записи: через месяц он будет другим, а нагрузка того дня — нет */
   var bwv=bodyWeight(); if(needsBW(m)&&bwv)rec.bw=bwv.v;
  }
  rec._i=i;rec._kind=e.kind||'weight';   /* служебное: для подсветки ошибки, в журнал не попадает */
  out.push(rec);
 }
 return out;
}
function openSetBox(i,k){
 /* новый вид: подход открывается крупно, а не в строке карточки */
 if(typeof pxOn==='function'&&pxOn()){pxTo(i,k,'px-w');return null;}
 var box=document.querySelector('.srow.expanded[data-e="'+i+'"][data-s="'+k+'"]');
 if(box&&!box.classList.contains('open')){document.querySelectorAll('.srow.expanded.open').forEach(function(b){setSetOpen(b,false);});setSetOpen(box,true);}
 return box;
}

function save(force){
 var ex=collect();
 var inputs=[].slice.call(document.querySelectorAll('#workout input[data-f]'));
 var anyVal=inputs.some(function(i){return i.value!=='';});
 var touched=inputs.some(function(i){return i.value!==''&&i.dataset.inherited!=='true';})
  /* отметки «Готово» — уже подтверждение: вопрос «записать как в прошлый раз» не нужен */
  ||!!document.querySelector('#workout .set-ok.on');
 if(!anyVal){toast('Заполни хотя бы один подход','err');return}
 for(var b1=0;b1<ex.length;b1++){
  var bx=ex[b1];
  /* без веса тела нагрузку в «своём весе» и на гравитроне не посчитать — неполные данные не пишем */
  if(needsBW(bx.mode)&&!bx.bw&&bx.sets.some(function(st){return setCounts(bx,st);})){
   toast('Введи вес тела','err',{sub:bx.name});
   if(typeof pxOn==='function'&&pxOn())pxTo(bx._i);
   var bin=document.querySelector('#workout .ex[data-e="'+bx._i+'"] .bw-in');
   if(bin){bin.scrollIntoView({block:'center'});bin.focus({preventScroll:true});}
   return;
  }
  /* в заменах и дополнительных весовых упражнениях вес обязателен: иначе подход с повторами молча потерял бы вес */
  if(bx.origin&&!needsBW(bx.mode)&&bx._kind==='weight'){
   for(var b2=0;b2<bx.sets.length;b2++){
    if(bx.sets[b2][1]!==''&&bx.sets[b2][0]===''){
     toast('Укажи вес в подходе '+(b2+1),'err',{sub:bx.name+'. Без веса — поставь 0'});
     var box=openSetBox(bx._i,b2);
     var wi=document.querySelector('input[data-e="'+bx._i+'"][data-s="'+b2+'"][data-f="w"]');
     if(wi){wi.classList.add('bad');setTimeout(function(){wi.focus({preventScroll:true});},60);}
     if(box)box.scrollIntoView({block:'center'});
     return;
    }
   }
  }
 }
 if(!touched&&force!==true){ask({t:'Записать как в прошлый раз?',m:'Ты не изменил ни одного поля: тренировка будет такой же, как прошлая.',ok:'Записать'}).then(function(y){if(y)save(true);});return;}
 /* добавленное, но не выполненное упражнение в журнал не пишем */
 ex=ex.filter(function(x){return x.origin!=='extra'||x.sets.some(function(st){return setCounts(x,st);});});
 ex.forEach(function(x){delete x._i;delete x._kind;});
 var mv=document.getElementById('ck-min').value;
 var cardio={done:document.getElementById('ck-done').checked, min:mv===''?'':+mv};
 var d=curDayDef();
 var ses={
  ts:Date.now(), v:2,
  packId:(ME&&ME.pack)||'default',
  dayId:cur,
  dayTitle:(d?d.t:'День '+cur),
  ex:ex, cardio:cardio
 };
 S.sessions.push(ses);
 if(!saveS()){S.sessions.pop();return;}
 dropDraft();stopRest();
 if(typeof PX!=='undefined')delete PX[pxKey()];
 renderTrain();
 var prs=recordsOf(ses), pr=prs.length>0;
 scheduleSync();
 if(lookNew()){haptic(pr?[60,60,120]:40);openSum(ses.ts,true);return;}
 if(pr)toast(prs.length>1?'Новые рекорды: '+prs.length:'Новый рекорд','pr',{sub:prs[0].x.name+': '+setBig(prs[0].x,prs[0].now.set).s+(prs.length>1?' и ещё '+(prs.length-1):'')});else toast('Тренировка записана','ok');
 var b=document.querySelector('#view-train .actions button');
 var r=b?b.getBoundingClientRect():null;
 fireReward(r?r.left+r.width/2:innerWidth/2, r?r.top+r.height/2:innerHeight/2, pr);
}
function clearInputs(){
 document.querySelectorAll('#workout input').forEach(function(i){if(i.type==='checkbox')i.checked=false;else{i.value='';if(i.dataset)i.dataset.inherited='false';}});
 document.querySelectorAll('.set-ok.on').forEach(function(b){b.classList.remove('on');});
 dropDraft();
 var plate=document.getElementById('draftplate');if(plate)plate.remove();
 refreshAllCompacts();
 if(typeof pxRender==='function')pxRender();
 toast('Поля очищены','ok');
}

function journal(){
 renderVolChart();
 var el=document.getElementById('journal');
 if(!S.sessions.length){el.innerHTML='<div class="empty">Журнал пуст — сохрани первую тренировку</div>';return;}
 var list=S.sessions.slice().sort(function(a,b){return b.ts-a.ts;});
 var html='', pn=lookNew()&&typeof posterSes==='function';
 /* раскрытые записи остаются раскрытыми после правки и удаления */
 var opened={};el.querySelectorAll('details.j-s[open]').forEach(function(x){opened[x.dataset.ts]=1;});
 for(var n=0;n<list.length;n++){
  var s=list[n];
  var same=null;
  for(var m=0;m<S.sessions.length;m++){
   var x=S.sessions[m];
   if(x.dayId===s.dayId&&(x.packId||'default')===(s.packId||'default')&&x.ts<s.ts){if(!same||x.ts>same.ts)same=x;}
  }
  var v=vol(s), pv=same?vol(same):null;
  var dl;
  if(pv===null)dl='<span class="dl eq">ПЕРВАЯ</span>';
  else if(v>pv)dl='<span class="dl up">▲ +'+(v-pv)+' кг</span>';
  else if(v<pv)dl='<span class="dl dn">▼ '+(v-pv)+' кг</span>';
  else dl='<span class="dl eq">= 0</span>';
  var rows='';
  for(var e2=0;e2<(s.ex||[]).length;e2++){
   var ex=s.ex[e2];var str='';
   for(var t2=0;t2<(ex.sets||[]).length;t2++){
    var set=ex.sets[t2];
    if(!setCounts(ex,set))continue;
    if(str)str+=', ';
    str+='<i>';
    if(ex.mode==='bw')str+=(set[0]===''||+set[0]===0?'св.':'+'+fmtKg(+set[0]))+'×'+(set[1]||'–');
    else if(ex.mode==='assist')str+='пом.'+fmtKg(+set[0]||0)+'×'+(set[1]||'–');
    else str+=esc((set[0]===''?'':set[0]+'×')+(set[1]||'–'));
    if(ex.xs&&t2>=ex.xs)str+=' (доп.)';
    str+='</i>';
   }
   var tag='';
   if(ex.origin==='swap'&&ex.swapOf)tag+='<i class="mtag sw">вместо: '+esc(ex.swapOf.name)+'</i>';
   if(ex.origin==='extra')tag+='<i class="mtag xt">доп.</i>';
   if(isLoadMode(ex.mode)&&ex.mode!=='db2')tag+='<i class="mtag">'+LOAD_MODES[ex.mode].short+(needsBW(ex.mode)&&ex.bw?' · вес '+fmtKg(ex.bw):'')+'</i>';
   if(str)rows+='<li><span class="n">'+esc(ex.name)+tag+'</span><span class="w wset">'+str+'</span></li>';
   if(str&&ex.cmt)rows+='<li class="cmt">'+esc(ex.cmt)+'</li>';
  }
  var c='';
  if(s.cardio)c='<li><span class="n">Кардио</span><span class="w">'+esc(s.cardio.done?(s.cardio.min!==''?s.cardio.min+' мин':'ДА'):'—')+'</span></li>';
  if(pn){html+=posterSes(s,v,pv,rows+c,opened[s.ts]);continue;}
  html+='<div class="ses"><div class="sh"><span class="d">'+new Date(s.ts).toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',year:'2-digit',hour:'2-digit',minute:'2-digit'})+' · '+esc(dayLabel(s.dayTitle||''))+'</span>'
   +'<span class="v">ТОННАЖ '+v.toLocaleString('ru-RU')+' кг</span>'+dl+'</div>'
   +'<ul>'+rows+c+'</ul>'
   +'<div class="sact"><button type="button" onclick="editSession('+s.ts+')">Изменить</button><button type="button" class="del" onclick="delSession('+s.ts+')">Удалить</button></div></div>';
 }
 el.innerHTML=html;
}

function exportJ(){
 var b=new Blob([JSON.stringify(S,null,2)],{type:'application/json'});
 var a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='iron-log.json';a.click();
 toast('Файл сохранён','ok');
}
document.getElementById('fileIn').addEventListener('change',function(e){
 var f=e.target.files[0]; if(!f)return;
 f.text().then(function(txt){
  try{
   var data=JSON.parse(txt);
   if(!data||(!Array.isArray(data.sessions)&&!Array.isArray(data.measures)))throw 0;
   var imported=0, skipped=0;
   (data.sessions||[]).forEach(function(s){
     var clean=sanitizeSession(s);
     if(clean&&!S.sessions.some(function(x){return x.ts===clean.ts;})){S.sessions.push(clean);imported++;}
     else skipped++;
   });
   (data.measures||[]).forEach(function(m){
     var clean=sanitizeMeasure(m);
     if(clean&&!S.measures.some(function(x){return x.ts===clean.ts;})){S.measures.push(clean);imported++;}
     else skipped++;
   });
   S.sessions.sort(function(a,b){return a.ts-b.ts;});
   S.measures.sort(byMeas);
   if(!saveS()){e.target.value='';return;}
   renderTrain();renderMeasure();
   toast('Загружено записей: '+imported,'ok',{sub:skipped?'Пропущено (уже есть или с ошибкой): '+skipped:''});
   scheduleSync();
  }catch(err){toast('Файл не подошёл','err',{sub:'Он повреждён или это не выгрузка журнала'});}
  e.target.value='';
 }).catch(function(){toast('Файл не читается','err');e.target.value='';});
});
function clearJ(){
 var n=S.sessions.length;if(!n){toast('Журнал и так пустой');return;}
 ask({t:'Очистить журнал?',m:'Удалится: '+n+' '+plural(n,'тренировка','тренировки','тренировок')+'. Вернуть их не получится. Замеры останутся.',ok:'Удалить всё',danger:true}).then(function(y){
  if(!y)return;
  if(saveDraftDebounced.flush)saveDraftDebounced.flush();
  var was=S.sessions;S.sessions=[];
  if(!saveS()){S.sessions=was;return;}
  allowOverwrite();renderTrain();toast('Журнал очищен','ok');scheduleSync();
 });
}
function keepY(f){var y=scrollY;f();scrollTo(0,y);}
function delSession(ts){
 var i=-1;for(var n=0;n<S.sessions.length;n++){if(S.sessions[n].ts===ts){i=n;break;}}
 if(i<0)return;
 if(saveDraftDebounced.flush)saveDraftDebounced.flush();
 var removed=S.sessions.splice(i,1)[0], back=undoFlag();
 allowOverwrite();
 if(!saveS()){S.sessions.splice(i,0,removed);return;}
 keepY(renderTrain);scheduleSync();
 toast('Тренировка удалена','undo',{undo:function(){
  if(!back.ok()||S.sessions.some(function(x){return x.ts===ts;}))return;
  if(saveDraftDebounced.flush)saveDraftDebounced.flush();
  S.sessions.push(removed);S.sessions.sort(function(a,b){return a.ts-b.ts;});
  if(!saveS()){S.sessions.splice(S.sessions.indexOf(removed),1);return;}
  back.restore();keepY(renderTrain);if(document.body.dataset.view==='home')renderHome();
  toast('Тренировка возвращена','ok');scheduleSync();
 }});
}
/* ==== ПРАВКА СОХРАНЁННОЙ ТРЕНИРОВКИ ====
   Меняются вес, повторы, заметка, число подходов и кардио. Дата, программа и упражнения — нет:
   по времени начала тренировка сверяется с облаком. */
var ed=null, edTrap=null, edSkipPop=false;
function isTimeKey(key){
 return Object.keys(PACKS).some(function(p){return PACKS[p].DAYS.some(function(d){return d.ex.some(function(e){return e.kind==='time'&&exKey(e.n)===key;});});});
}
function edVal(v){return v===''||v===undefined||v===null?'':String(v)}
function edRow(i,k,set,time,wLab){
 var w=set?edVal(set[0]):'', r=set?edVal(set[1]):'';
 var f=function(n,v,u,lab){return '<label class="edf"><input type="number" min="0" step="any" inputmode="'+(n==='w'?'decimal':'numeric')+'" data-n="'+n+'" data-was="'+v+'" value="'+v+'" placeholder="–" aria-label="'+lab+', подход '+(k+1)+'"><span>'+u+'</span></label>';};
 return '<div class="edrow'+(time?' time':'')+'" data-k="'+(set?k:'')+'"><span class="edn">'+(k+1)+'</span>'
  +(time?'':f('w',w,'кг',wLab))+f('r',r,time?'сек':'повт',time?'секунды':'повторы')
  +'<button type="button" class="edx" aria-label="убрать подход '+(k+1)+'">✕</button><div class="edwas" aria-live="polite"></div></div>';
}
function editSession(ts){
 var s=S.sessions.find(function(x){return x.ts===ts;});if(!s||ed)return;
 var h='';
 (s.ex||[]).forEach(function(x,i){
  var time=isTimeKey(x.key), m=recMode(x);
  var hint=time?'':(m==='db2'?'вес одной гантели':(m==='assist'?'гравитрон: в поле помощь, кг':(m==='bw'?'свой вес: в поле — добавленный груз':'')));
  h+='<div class="edex" data-i="'+i+'"><h4>'+esc(x.name)+'</h4>'+(hint?'<div class="edhint">'+hint+'</div>':'')
   +'<div class="edsets">'+(x.sets||[]).map(function(st,k){return edRow(i,k,st,time,m==='assist'?'помощь':'вес');}).join('')+'</div>'
   +'<button type="button" class="edadd">+ подход</button>'
   +'<label class="edcl">Твоя заметка<textarea rows="2" maxlength="'+CMT_MAX+'" data-was="'+esc(x.cmt||'')+'">'+esc(x.cmt||'')+'</textarea></label></div>';
 });
 var c=s.cardio||{done:false,min:''};
 h+='<div class="edex edcardio"><h4>Кардио</h4><div class="edcrow"><label class="edck"><input type="checkbox" id="ed-ck" data-was="'+(c.done?1:0)+'"'+(c.done?' checked':'')+'> сделано</label>'
  +'<label class="edf"><input type="number" min="0" step="1" inputmode="numeric" id="ed-min" data-was="'+edVal(c.min)+'" value="'+edVal(c.min)+'" placeholder="–" aria-label="минуты кардио"><span>мин</span></label></div></div>';
 var box=document.getElementById('edbox');
 document.getElementById('ed-sub').textContent=new Date(s.ts).toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',year:'2-digit',hour:'2-digit',minute:'2-digit'})+' · '+dayLabel(s.dayTitle||'');
 document.getElementById('ed-body').innerHTML=h;
 ed={ts:ts,y:scrollY,from:document.activeElement};
 box.classList.add('on');document.body.classList.add('ed-on');box.querySelector('.edscroll').scrollTop=0;
 edTrap=trapFocus(box,edCancel);
 try{history.pushState({v:'train',ed:1},'','#train');}catch(e){}
}
function edDirty(){
 var box=document.getElementById('edbox');
 return !!box.querySelector('.edrow.off,.edrow[data-k=""]')||[].some.call(box.querySelectorAll('input,textarea'),function(i){return (i.type==='checkbox'?(i.checked?'1':'0'):(i.value.trim()||(i.validity&&i.validity.badInput?'?':'')))!==i.dataset.was.trim();});
}
/* back — закрыли кнопкой: снимаем и запись в истории браузера */
function edClose(back){
 document.getElementById('edbox').classList.remove('on');document.body.classList.remove('ed-on');
 if(edTrap){edTrap();edTrap=null;}
 var was=ed;ed=null;document.getElementById('ed-body').innerHTML='';
 if(back&&history.state&&history.state.ed){edSkipPop=true;history.back();}
 scrollTo(0,was.y);
 if(was.from&&was.from.isConnected)was.from.focus({preventScroll:true});
}
function edAsk(){return ask({t:'Выйти без сохранения?',m:'Правки этой тренировки пропадут.',ok:'Выйти',no:'Остаться',danger:true});}
function edCancel(){if(!edDirty()){edClose(true);return;}edAsk().then(function(y){if(y&&ed)edClose(true);});}
/* системная кнопка «назад»: true — событие обработано редактором */
function edOnPop(){
 if(edSkipPop){edSkipPop=false;return true;}
 if(!ed)return false;
 if(edDirty()){try{history.pushState({v:'train',ed:1},'','#train');}catch(e){}edCancel();return true;}
 edClose(false);return true;
}
function edMark(row){
 var out=[];
 row.querySelectorAll('input').forEach(function(i){
  var ch=row.dataset.k!==''&&i.value!==i.dataset.was;
  i.parentNode.classList.toggle('ch',ch);
  if(ch)out.push((i.dataset.n==='w'?'вес: ':(row.classList.contains('time')?'секунды: ':'повторы: '))+(i.dataset.was===''?'пусто':i.dataset.was.replace('.',',')));
 });
 row.querySelector('.edwas').textContent=row.classList.contains('off')?'будет убран':(out.length?'было — '+out.join(', '):'');
}
function edErr(inp,msg){
 inp.parentNode.classList.add('bad');inp.setAttribute('aria-invalid','true');
 var w=inp.closest('.edrow');if(w)w.querySelector('.edwas').textContent=msg;else toast(msg.charAt(0).toUpperCase()+msg.slice(1),'err');
 inp.scrollIntoView({block:'center'});inp.focus({preventScroll:true});
}
function edSave(force){
 var i0=S.sessions.findIndex(function(x){return ed&&x.ts===ed.ts;});if(i0<0)return;
 if(!edDirty()){toast('Изменений нет','info');edClose(true);return;}
 var old=S.sessions[i0], s=JSON.parse(JSON.stringify(old)), gone=[], drop={};
 var cards=document.querySelectorAll('#ed-body .edex[data-i]');
 for(var c=0;c<cards.length;c++){
  var x=s.ex[+cards[c].dataset.i], had=x.sets.some(function(q){return setCounts(x,q);}), sets=[], xs=0, rows=cards[c].querySelectorAll('.edrow');
  for(var n=0;n<rows.length;n++){
   var row=rows[n];if(row.classList.contains('off'))continue;
   var time=row.classList.contains('time'), wi=row.querySelector('[data-n="w"]'), ri=row.querySelector('[data-n="r"]');
   var k=row.dataset.k, orig=k===''?['','']:x.sets[+k];
   var same=k!==''&&(!wi||wi.value===wi.dataset.was)&&ri.value===ri.dataset.was&&!ri.validity.badInput&&!(wi&&wi.validity.badInput);
   var w=orig[0], r=orig[1];
   if(!same){
    if(wi&&(wi.validity.badInput||(wi.value!==''&&!(+wi.value>=0&&+wi.value<=1000))))return edErr(wi,'вес от 0 до 1000 кг');
    if(ri.validity.badInput||(ri.value!==''&&!(+ri.value>=1&&+ri.value<=(time?3600:200)&&+ri.value%1===0)))return edErr(ri,time?'секунды от 1 до 3600':'повторы от 1 до 200, целое число');
    w=wi?(wi.value===''?'':Math.round(+wi.value*100)/100):orig[0];r=ri.value===''?'':+ri.value;
    if(r===''&&w!=='')return edErr(ri,'укажи повторы или убери подход крестиком');
    if(r===''&&w==='')continue;
    if(w===''&&(recMode(x)==='assist'||x.mode==='stack'))return edErr(wi,recMode(x)==='assist'?'укажи помощь, кг':'укажи вес');
   }
   sets.push([w,r]);if(k!==''&&x.xs&&+k<x.xs)xs++;
  }
  x.sets=sets;
  /* xs — подходы по плану; остальные в журнале помечены «доп.» */
  if(x.xs){if(xs>0&&xs<sets.length)x.xs=xs;else delete x.xs;}
  var t=cards[c].querySelector('textarea').value.trim().slice(0,CMT_MAX);if(t)x.cmt=t;else delete x.cmt;
  if(had&&!sets.some(function(q){return setCounts(x,q);})){gone.push(x.name);drop[cards[c].dataset.i]=1;}
 }
 var mi=document.getElementById('ed-min'), done=document.getElementById('ed-ck').checked;
 if(mi.validity.badInput||(mi.value!==''&&!(+mi.value>=0&&+mi.value<=600)))return edErr(mi,'минуты от 0 до 600');
 if(s.cardio||done||mi.value!=='')s.cardio={done:done,min:mi.value===''?'':Math.round(+mi.value)};
 s.ex=s.ex.filter(function(x,i){return !drop[i];});
 if(!s.ex.some(function(x){return x.sets.some(function(q){return setCounts(x,q);});})&&!(s.cardio&&s.cardio.done)){toast('В тренировке ничего не осталось','err',{sub:'Чтобы убрать её совсем, нажми «Удалить» в журнале'});return;}
 if(gone.length&&force!==true){ask({t:gone.length>1?'Убрать упражнения из тренировки?':'Убрать упражнение из тренировки?',m:'Без подходов пропадёт: '+gone.join(', ')+'.',ok:'Сохранить без него'.replace('него',gone.length>1?'них':'него')}).then(function(y){if(y&&ed)edSave(true);});return;}
 var before=csvRows(buildTrainCSV());
 S.sessions[i0]=s;
 if(!saveS()){S.sessions[i0]=old;return;}
 /* строк стало меньше — разрешаем заменить облачную таблицу более короткой */
 if(csvRows(buildTrainCSV())<before)allowOverwrite();
 if(typeof saveDraftDebounced!=='undefined'&&saveDraftDebounced.flush)saveDraftDebounced.flush();
 renderTrain();edClose(true);
 var b=document.querySelector('#journal [onclick="editSession('+s.ts+')"]');if(b)b.focus({preventScroll:true});
 toast('Правки сохранены','ok');scheduleSync();
}
document.getElementById('edbox').addEventListener('input',function(e){
 e.target.parentNode.classList.remove('bad');e.target.removeAttribute('aria-invalid');
 var r=e.target.closest('.edrow');if(r)edMark(r);
});
document.getElementById('edbox').addEventListener('click',function(e){
 var b=e.target.closest('.edx,.edadd');if(!b)return;
 var card=b.closest('.edex'), box=card.querySelector('.edsets');
 if(b.classList.contains('edadd')){
  if(box.children.length>=12){toast('Не больше 12 подходов','err');return;}
  var i=+card.dataset.i, x=S.sessions.find(function(q){return q.ts===ed.ts;}).ex[i];
  box.insertAdjacentHTML('beforeend',edRow(i,box.children.length,null,isTimeKey(x.key),recMode(x)==='assist'?'помощь':'вес'));
  box.lastElementChild.querySelector('input').focus();return;
 }
 var row=b.closest('.edrow'), num=row.querySelector('.edn').textContent;
 if(row.dataset.k===''){row.remove();[].forEach.call(box.children,function(r,n){r.querySelector('.edn').textContent=n+1;});card.querySelector('.edadd').focus();return;}
 var off=row.classList.toggle('off');b.textContent=off?'↺':'✕';b.setAttribute('aria-label',(off?'вернуть':'убрать')+' подход '+num);
 row.querySelectorAll('input').forEach(function(n){n.disabled=off;});edMark(row);
});
/* подход раскрывается и с клавиатуры */
document.addEventListener('keydown',function(e){
 if((e.key==='Enter'||e.key===' ')&&e.target&&e.target.classList&&e.target.classList.contains('compact')){e.preventDefault();e.target.click();}
});

/* ==== стыковка ленты дней к навигации ==== */
function dockTabs(){
 var nav=document.getElementById('nav');
 if(!nav)return;
 document.documentElement.style.setProperty('--nav-h',nav.offsetHeight+'px');
}
addEventListener('resize',function(){dockTabs();});
addEventListener('orientationchange',function(){setTimeout(dockTabs,150);});
dockTabs();

/* ==== ВОССТАНОВЛЕНИЕ ИЗ ОБЛАКА ==== */
function csvSplit(line){
 var out=[],cur='',q=false;
 for(var i=0;i<line.length;i++){
  var ch=line[i];
  if(q){
   if(ch=='"'){if(line[i+1]=='"'){cur+='"';i++;}else q=false;}
   else cur+=ch;
  }else{
   if(ch=='"')q=true;
   else if(ch==','){out.push(cur);cur='';}
   else cur+=ch;
  }
 }
 out.push(cur);return out;
}
function csvDayId(pk,title){var D=(PACKS[pk]&&PACKS[pk].DAYS)||[];for(var i=0;i<D.length;i++)if(D[i].t===title)return D[i].id;return null;}
function parseTrainCSV(text){
 var lines=text.split(/\r?\n/).filter(function(l){return l.trim()!=='';});
 if(lines.length<2)return [];
 var sessions=[],curS=null,curEx=null;
 for(var n=1;n<lines.length;n++){
  var r=csvSplit(lines[n]);
  var ds=r[0]||'',tm=r[1]||'',dayT=r[2]||'',exName=r[3]||'',w=r[5]||'',rep=r[6]||'',note=r[7]||'';
  if(!ds||!exName)continue;
  var keyS=ds+'|'+tm+'|'+dayT;
  if(!curS||curS._k!==keyS){
   var dmy=ds.split('.');
   var yy=+dmy[2];if(yy<100)yy+=2000;
   var hm=(tm||'00:00').split(':');
   var ts=new Date(yy,+dmy[1]-1,+dmy[0],+hm[0]||0,+hm[1]||0).getTime();
   /* программа и день — по точному названию дня: сначала текущая программа, потом остальные
      (в CSV одной персоны бывают тренировки разных программ, например «массонабор» и «мост A/B») */
   var pk=(ME&&ME.pack)||'default', dayId=csvDayId(pk,dayT);
   if(dayId===null)Object.keys(PACKS).some(function(p){var id=csvDayId(p,dayT);if(id!==null){pk=p;dayId=id;return true;}return false;});
   if(dayId===null){pk=(ME&&ME.pack)||'default';dayId=1;
    for(var q=0;q<DAYS.length;q++){var tt=DAYS[q].t;if(tt.indexOf(dayT)>=0||dayT.indexOf(tt)>=0){dayId=DAYS[q].id;break;}}}
   curS={_k:keyS,ts:ts,v:2,packId:pk,dayId:dayId,dayTitle:dayT,ex:[],cardio:null};
   sessions.push(curS);curEx=null;
  }
  if(exName.indexOf('Кардио')===0){
   var done=note!=='пропущено';
   var mm=String(note).match(/(\d+)\s*мин/);
   curS.cardio={done:done,min:mm?+mm[1]:''};
   continue;
  }
  if(!curEx||curEx.name!==exName){
   curEx={key:exKey(exName),name:exName,note:String(note||'').slice(0,200),sets:[]};
   if(r[13])curEx.cmt=String(r[13]).slice(0,200);
   /* новые колонки: Режим, Вес_тела_кг, Нагрузка_кг, Тип, Вместо (в старых CSV их нет) */
   var modeC=r[8]||'', bwC=r[9]||'', orgC=r[11]||'', ofC=r[12]||'';
   if(isLoadMode(modeC)){curEx.mode=modeC;if(+bwC>0)curEx.bw=+bwC;}
   if(orgC==='доп.')curEx.origin='extra';
   if(orgC==='замена'&&ofC){curEx.origin='swap';curEx.swapOf={key:exKey(ofC),name:ofC};}
   curS.ex.push(curEx);
  }
  if(r[14]==='да'&&curEx.xs===undefined)curEx.xs=curEx.sets.length;
  curEx.sets.push([w===''?'':+w, rep===''?'':+rep]);
 }
 return sessions.map(function(s){delete s._k;return s;});
}
function parseMeasCSV(text){
 var lines=text.split(/\r?\n/).filter(function(l){return l.trim()!=='';});
 if(lines.length<2)return [];
 var head=csvSplit(lines[0]);
 var cols=[];
 for(var h=1;h<head.length;h++){
  var lab=head[h].trim();
  if(!lab)continue;
  var key=null;
  METRICS_UNIFIED.forEach(function(mt){if(!key&&(mt.l+'_'+mt.u)===lab)key=mt.k;});
  if(!key&&typeof PACKS!=='undefined'){
   Object.keys(PACKS).forEach(function(pk){
    (PACKS[pk].METRICS||[]).forEach(function(mt){
     if(!key&&(mt.l+'_'+mt.u)===lab)key=mt.k;
    });
   });
  }
  if(!key)key='x_'+lab.toLowerCase().replace(/[^a-zа-яё0-9]+/g,'_');
  cols.push({idx:h,key:key});
 }
 var out=[];
 for(var n=1;n<lines.length;n++){
  var r=csvSplit(lines[n]);
  var raw=(r[0]||'').trim();
  var iso='';
  if(/^\d{4}-\d{2}-\d{2}/.test(raw)){
   iso=raw.slice(0,10);
  }else{
   var dm=raw.split('.');
   if(dm.length===3){
    var yy=+dm[2];if(yy<100)yy+=2000;
    var mm=dm[1];if(mm.length<2)mm='0'+mm;
    var dd=dm[0];if(dd.length<2)dd='0'+dd;
    iso=yy+'-'+mm+'-'+dd;
   }
  }
  if(!iso)continue;
  var v={};
  cols.forEach(function(c){
   var cell=(r[c.idx]||'').trim();
   v[c.key]=cell===''?'':+cell;
  });
  out.push({ts:new Date(+iso.slice(0,4),+iso.slice(5,7)-1,+iso.slice(8,10),8,0).getTime(),date:iso,v:v});
 }
 return out;
}
function ghGet(path){
 return fetch('https://api.github.com/repos/'+GH.owner+'/'+GH.repo+'/contents/'+path,{
  headers:{'Authorization':'Bearer '+GH.token,'Accept':'application/vnd.github+json'}
 }).then(function(r){
  if(r.status===404)return null;
  if(!r.ok)throw r.status;
  return r.text();
 }).then(function(txt){
  if(txt===null)return null;
  var t=String(txt).trim();
  if(t.charAt(0)==='{'){
   try{
    var j=JSON.parse(t);
    if(j&&j.content){
     var bin=atob(j.content.replace(/\s/g,''));
     var bytes=new Uint8Array(bin.length);
     for(var i=0;i<bin.length;i++)bytes[i]=bin.charCodeAt(i);
     return new TextDecoder('utf-8').decode(bytes);
    }
    if(j&&j.size&&j.size>1048576)throw new Error('ФАЙЛ >1МБ — ИСПОЛЬЗУЙ ЭКСПОРТ/ИМПОРТ JSON');
    return null;
   }catch(e){
    if(String(e.message||'').indexOf('>1МБ')>=0)throw e;
    return txt;
   }
  }
  return txt;
 });
}
/* облачные таблицы текущего профиля */
function cloudFetch(){
 var sl=slugName(ME?ME.name:'persona');
 return Promise.all([ghGet('trainings-'+sl+'.csv'),ghGet('measures-'+sl+'.csv')]).then(function(t){
  return {ses:(t[0]?parseTrainCSV(t[0]):[]).map(sanitizeSession).filter(Boolean),
          mes:(t[1]?parseMeasCSV(t[1]):[]).map(sanitizeMeasure).filter(Boolean)};
 });
}
/* чего нет на телефоне. Дубликат тренировки = та же минута начала (dayId из CSV может не совпасть, если программа сменилась), замера = та же дата */
function cloudDiff(c){
 var sk={},mk={};
 S.sessions.forEach(function(x){sk[Math.floor(x.ts/60000)]=true;});
 S.measures.forEach(function(x){mk[x.date]=true;});
 return {
  ses:c.ses.filter(function(s){var k=Math.floor(s.ts/60000);if(sk[k])return false;sk[k]=true;return true;}),
  mes:c.mes.filter(function(m){if(mk[m.date])return false;mk[m.date]=true;return true;})
 };
}
/* direct — из плашки на главной: без вопроса, записи только добавляются */
function ghRestore(direct){
 if(!GH.token){toast('Сначала подключи токен GitHub','err');return;}
 var id=ME.id;
 return cloudFetch().then(function(c){
  if(!ME||ME.id!==id)return;
  if(!c.ses.length&&!c.mes.length){toast('В облаке пусто','info');return;}
  if(direct!==true)return ask({t:'Восстановить из облака?',m:'В облаке тренировок: '+c.ses.length+', замеров: '+c.mes.length+'. Добавятся только те, которых нет на телефоне, ничего не удалится.',ok:'Восстановить'}).then(function(y){if(y&&ME&&ME.id===id)merge(c);});
  merge(c);
 }).catch(function(e){toast('Не удалось загрузить из облака','err',{sub:cloudErr(e)});});
 function merge(c){
  var n=cloudDiff(c), was=[S.sessions,S.measures];
  S.sessions=S.sessions.concat(n.ses).sort(function(a,b){return a.ts-b.ts;});
  S.measures=S.measures.concat(n.mes).sort(byMeas);
  if(!saveS()){S.sessions=was[0];S.measures=was[1];return;}
  cloudNew=null;
  if(typeof saveDraftDebounced!=='undefined'&&saveDraftDebounced.flush)saveDraftDebounced.flush();
  pickDay();
  renderTrain();renderMeasure();renderHome();
  n.ses.length||n.mes.length?toast('Загружено из облака','ok',{sub:'Тренировок: '+n.ses.length+', замеров: '+n.mes.length}):toast('Всё уже на телефоне','ok');
  scheduleSync();
 }
}
