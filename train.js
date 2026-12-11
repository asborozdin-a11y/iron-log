/* IRON WORLD · ТРЕНИРОВКИ v62: компактный подход, таймер-панель, типы упражнений */

function tabs(){
 var h='';
 for(var i=0;i<DAYS.length;i++){
  var d=DAYS[i];
  h+='<button class="'+(d.id===cur?'on':'')+'" onclick="setDay('+d.id+')">'+dayLabel(d.t)+'</button>';
 }
 document.getElementById('tabs').innerHTML=h;
}
function setDay(id){cur=id;renderTrain()}

/* ==== черновики ==== */
function debounce(fn,ms){var t=null;var f=function(){clearTimeout(t);t=setTimeout(fn,ms);};f.flush=function(){clearTimeout(t);fn();};return f}
function DRAFT_KEY(){return ME?('ironlog_draft_'+ME.id+'_'+cur):'ironlog_draft_x'}
function saveDraft(){
 if(!ME)return;
 try{
  var d=null;for(var q=0;q<DAYS.length;q++){if(DAYS[q].id===cur)d=DAYS[q];}
  if(!d)return;
  var data=[];
  for(var i=0;i<d.ex.length;i++){
   var row=[];
   for(var k=0;k<d.ex[i].s;k++){
    var w=document.querySelector('input[data-e="'+i+'"][data-s="'+k+'"][data-f="w"]');
    var r=document.querySelector('input[data-e="'+i+'"][data-s="'+k+'"][data-f="r"]');
    /* 3-й/4-й элементы: поле унаследовано от прошлой тренировки и не правилось руками */
    var okb=document.querySelector('.set-ok[data-e="'+i+'"][data-s="'+k+'"]');
    /* 5-й элемент: подход отмечен галочкой */
    row.push([w?w.value:'', r?r.value:'', w&&w.dataset.inherited==='true'?1:0, r&&r.dataset.inherited==='true'?1:0, okb&&okb.classList.contains('on')?1:0]);
   }
   data.push({key:exKey(d.ex[i].n), sets:row});
  }
  var ckDone=document.getElementById('ck-done'), ckMin=document.getElementById('ck-min');
  /* руками ничего не менялось (только подставлены прошлые значения) - черновика нет */
  var touched=false;
  for(var q2=0;q2<data.length&&!touched;q2++){for(var k2=0;k2<data[q2].sets.length;k2++){var sp=data[q2].sets[k2];if((sp[0]!==''&&sp[2]!==1)||(sp[1]!==''&&sp[3]!==1)||sp[4]===1){touched=true;break;}}}
  if(ckDone&&ckDone.checked!==(ckDone.dataset.def==='1'))touched=true;
  if(ckMin&&ckMin.value!=='')touched=true;
  if(!touched){localStorage.removeItem(DRAFT_KEY());if(typeof armSaveNag==='function')armSaveNag();return;}
  /* ts - момент последней правки: от него считается напоминание «не забыли сохранить»;
     def - значение галочки кардио по умолчанию (подставлено из прошлой тренировки), чтобы отличать его от вашего нажатия */
  var payload={ex:data, day:cur, ts:Date.now(), cardio:{done:ckDone?ckDone.checked:false, min:ckMin?ckMin.value:'', def:ckDone?ckDone.dataset.def==='1':false}};
  try{
   var prev=JSON.parse(localStorage.getItem(DRAFT_KEY())||'null');
   /* содержимое не менялось (сохранение при выходе из приложения): не сбрасываем метку времени и счётчик напоминаний */
   if(prev&&JSON.stringify(prev.ex)===JSON.stringify(payload.ex)&&JSON.stringify(prev.cardio)===JSON.stringify(payload.cardio)){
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
  var d=null;for(var q=0;q<DAYS.length;q++){if(DAYS[q].id===cur)d=DAYS[q];}
  if(!d)return false;
  var any=false;
  for(var n=0;n<data.ex.length;n++){
   var item=data.ex[n];
   if(!item||!item.key||!Array.isArray(item.sets))continue;
   var idx=-1;
   for(var i=0;i<d.ex.length;i++){if(exKey(d.ex[i].n)===item.key){idx=i;break;}}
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
function dropDraftAndRender(){dropDraft();renderTrain();toast('ЧЕРНОВИК ОЧИЩЕН');}

/* ==== раскрытие компактной строки подхода ==== */
document.addEventListener('click',function(e){
 var lab=e.target&&e.target.closest?e.target.closest('.srow.expanded.open .lab'):null;
 if(lab){setSetOpen(lab.closest('.srow.expanded'),false);return;}
 if(e.target&&e.target.closest&&e.target.closest('.set-ok'))return;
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
 var d=null;for(var q=0;q<DAYS.length;q++){if(DAYS[q].id===cur)d=DAYS[q];}
 var e=d&&d.ex&&d.ex[i];
 var isTime=e&&(e.kind||'weight')==='time';
 var unit=isTime?'сек':'кг', unitR=isTime?'сек':'повт';
 var wv=w?w.value:'', rv=r?r.value:'';
 var txt=isTime?(rv!==''?rv+' '+unitR:'—'):((wv!==''?wv+' '+unit:'—')+' × '+(rv!==''?rv+' '+unitR:'—'));
 var sv=compact.querySelector('.set-vals');
 if(sv)sv.textContent=txt;
}
function refreshAllCompacts(){
 if(typeof DAYS==='undefined')return;
 var d=null;for(var q=0;q<DAYS.length;q++){if(DAYS[q].id===cur)d=DAYS[q];}
 if(!d)return;
 for(var i=0;i<d.ex.length;i++){for(var k=0;k<d.ex[i].s;k++)refreshCompactRow(i,k);}
}

/* ==== СТЕППЕРЫ ==== */
document.addEventListener('click',function(e){
 var b=e.target&&e.target.closest?e.target.closest('.stp-b'):null;
 if(!b)return;
 var inp=document.querySelector('input[data-e="'+b.dataset.e+'"][data-s="'+b.dataset.s+'"][data-f="'+b.dataset.f+'"]');
 if(!inp)return;
 var step=b.dataset.f==='w'?2.5:1;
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
 var d=null;for(var q=0;q<DAYS.length;q++){if(DAYS[q].id===cur)d=DAYS[q];}
 if(!d||!d.ex[e])return;
 var ne=e,nk=k+1;
 if(nk>=d.ex[e].s){ne=e+1;nk=0;}
 setSetOpen(box,false);
 if(ne>=d.ex.length){if(document.activeElement)document.activeElement.blur();return;} /* последний подход последнего упражнения */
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
 var d=null;for(var q=0;q<DAYS.length;q++){if(DAYS[q].id===cur)d=DAYS[q];}
 var ex=d&&d.ex&&d.ex[i]; if(!ex)return;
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
function restParse(str){var m=String(str||'').match(/(\d+)/);return m?+m[1]:0}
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
function restBeep(test){
 try{
  if(!test&&!soundOn())return;
  /* test=true вызывается из нажатия кнопки: звуковой контекст можно создать */
  if(!restAC){if(!test)return;restAC=new (window.AudioContext||window.webkitAudioContext)();}
  if(restAC.state==='suspended')restAC.resume();
  var o=restAC.createOscillator(),g=restAC.createGain();
  o.connect(g);g.connect(restAC.destination);
  o.frequency.value=880;g.gain.value=0.15;
  o.start();o.stop(restAC.currentTime+0.18);
 }catch(e){}
}
function startRestFor(i){
 var d=null;for(var q=0;q<DAYS.length;q++){if(DAYS[q].id===cur)d=DAYS[q];}
 var e=d&&d.ex&&d.ex[i]; if(!e)return;
 var sec=restParse(e.rest);
 if(!sec){toast('[!] ДЛЯ ЭТОГО УПРАЖНЕНИЯ ОТДЫХ НЕ ЗАДАН');return;}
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
 try{
  if(!restAC)restAC=new (window.AudioContext||window.webkitAudioContext)();
  if(restAC.state==='suspended')restAC.resume();
 }catch(e){}
 restTimer.iv=setInterval(tickRest,250);
 tickRest();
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
 toast('[T] ОТДЫХ ОКОНЧЕН — РАБОТАТЬ!');
 eyeFlare();
}
function stopRest(){
 if(restTimer.iv){clearInterval(restTimer.iv);restTimer.iv=null;}
 var w=document.getElementById('restwidget'); if(w)w.classList.remove('on');
 document.body.classList.remove('resting');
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

/* ==== PR по упражнению (только для весовых) ==== */
function exStats(key){
 var best=null, series=[];
 for(var n=0;n<S.sessions.length;n++){
  var s=S.sessions[n];
  var exs=s.ex||[];
  for(var i=0;i<exs.length;i++){
   if(exs[i].key!==key)continue;
   var top=null;
   var sets=exs[i].sets||[];
   for(var k=0;k<sets.length;k++){
    var st=sets[k];
    if(st[0]==='')continue;
    if(!top||+st[0]>+top[0])top=st;
   }
   if(!top)continue;
   series.push({t:s.ts,v:+top[0]});
   if(!best||+top[0]>+best.w)best={w:+top[0],r:top[1],ts:s.ts};
  }
 }
 series.sort(function(a,b){return a.t-b.t;});
 return {best:best,series:series};
}
function e1rm(w,r){r=+r||0;return r>1?Math.round(w*(1+r/30)):Math.round(w);}

/* ==== рендер тренировки ==== */
function renderTrain(){
 tabs();
 var d=null;
 for(var q=0;q<DAYS.length;q++){if(DAYS[q].id===cur)d=DAYS[q];}
 if(!d)return;
 document.getElementById('dayhead').textContent='День '+d.id+' · '+dayLabel(d.t)+' — '+d.sub;
 var prev=lastOf(cur);
 var html='';
 if(d.rules){
  html+='<div class="ex ss"><h3>Правила безопасности</h3>';
  for(var r=0;r<d.rules.length;r++)html+='<div class="note">• '+esc(d.rules[r])+'</div>';
  html+='</div>';
 }
 for(var i=0;i<d.ex.length;i++){
  var e=d.ex[i];
  var key=exKey(e.n);
  var prevRec=null;
  if(prev&&prev.ex){for(var z=0;z<prev.ex.length;z++){if(prev.ex[z].key===key){prevRec=prev.ex[z];break;}}}
  var hasAny=false;
  if(prevRec&&prevRec.sets){for(var y=0;y<prevRec.sets.length;y++){if(prevRec.sets[y]&&(prevRec.sets[y][0]!==''||prevRec.sets[y][1]!=='')){hasAny=true;break;}}}
  var stt=exStats(key);
  var prline='';
  if(stt.best&&(e.kind||'weight')==='weight'){
   prline='<div class="prline"><span>PR <b>'+stt.best.w+'</b> × '+(stt.best.r||'–')+' · '+new Date(stt.best.ts).toLocaleDateString('ru-RU',{day:'2-digit',month:'2-digit'})+' · e1RM ≈ '+e1rm(stt.best.w,stt.best.r)+'</span>'+(stt.series.length>1?sparkline(stt.series.slice(-10)):'')+'</div>';
  }
  var btns='';
  if(hasAny)btns+='<button class="copybtn" onclick="copyPrev('+i+')">&lt;&lt; прошлый раз</button>';
  if(restParse(e.rest))btns+='<button class="copybtn" onclick="startRestFor('+i+')">⏱ '+esc(e.rest)+'</button>';
  var sets='';
  for(var k=0;k<e.s;k++){
   var p=['',''];
   if(prevRec&&prevRec.sets&&prevRec.sets[k]&&(prevRec.sets[k][0]!==''||prevRec.sets[k][1]!==''))p=prevRec.sets[k];
   var wVal=p[0];
   var rVal=(p[1]!==undefined&&p[1]!=='')?p[1]:'';
   var isTime=(e.kind||'weight')==='time';
   var unit=isTime?'сек':'кг';
   var unitR=isTime?'сек':'повт';
   var valsTxt=isTime?(rVal!==''?rVal+' '+unitR:'—'):((wVal!==''?wVal+' '+unit:'—')+' × '+(rVal!==''?rVal+' '+unitR:'—'));
   sets+='<div class="srow compact" tabindex="0" role="button" aria-expanded="false" data-e="'+i+'" data-s="'+k+'">'
    +'<span class="set-num">'+(k+1)+'</span>'
    +'<span class="set-vals">'+valsTxt+'</span>'
    +'<button class="set-ok" data-e="'+i+'" data-s="'+k+'" aria-label="подход выполнен">✓</button>'
    +'</div>'
    +'<div class="srow expanded" aria-hidden="true" data-e="'+i+'" data-s="'+k+'"><div class="ex-in">'
    +'<span class="lab" role="button" aria-label="свернуть подход"><span>Подход <b>'+(k+1)+'</b></span><i class="lab-chev" aria-hidden="true"></i></span>'
    +(isTime?'':'<div class="stp">'
     +'<button class="stp-b" data-e="'+i+'" data-s="'+k+'" data-f="w" data-d="-1" aria-label="минус вес">−</button>'
     +'<input type="number" step="0.5" min="0" inputmode="decimal" placeholder="'+unit+'" data-e="'+i+'" data-s="'+k+'" data-f="w" data-inherited="'+(wVal!==''?'true':'false')+'" value="'+esc(String(wVal))+'" enterkeyhint="next">'
     +'<button class="stp-b" data-e="'+i+'" data-s="'+k+'" data-f="w" data-d="1" aria-label="плюс вес">+</button>'
     +'</div>')
    +'<div class="stp">'
    +'<button class="stp-b" data-e="'+i+'" data-s="'+k+'" data-f="r" data-d="-1" aria-label="минус '+unitR+'">−</button>'
    +'<input type="number" step="1" min="0" inputmode="numeric" placeholder="'+unitR+'" data-e="'+i+'" data-s="'+k+'" data-f="r" data-inherited="'+(rVal!==''?'true':'false')+'" value="'+esc(String(rVal))+'" enterkeyhint="next">'
    +'<button class="stp-b" data-e="'+i+'" data-s="'+k+'" data-f="r" data-d="1" aria-label="плюс '+unitR+'">+</button>'
    +'</div>'
    +'</div></div>';
  }
  var exCls=e.sup?'sup':((e.kind||'weight')==='time'?'tm':'');
  html+='<div class="ex '+exCls+'">'
   +'<h3>'+esc(e.n)+'</h3>'
   +(e.sup?'<span class="supbadge">СУПЕРСЕТ '+esc(e.sup)+'</span>':'')
   +'<div class="meta"><b>'+e.s+' × '+esc(e.r)+'</b> · отдых '+esc(e.rest)+'</div>'
   +prline
   +'<div class="note">'+esc(e.note||'')+'</div>'
   +'<div class="ex-btns">'+btns+'</div>'
   +'<div class="sets">'+sets+'</div>'
   +'</div>';
 }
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
 if(restored)refreshAllCompacts();
 var plate=document.getElementById('draftplate');
 if(restored){draftPlate();}
 else if(plate){plate.remove();}
 journal();
}

function copyPrev(i){
 var d=null;for(var q=0;q<DAYS.length;q++){if(DAYS[q].id===cur)d=DAYS[q];}
 var currentEx=d&&d.ex&&d.ex[i]; if(!currentEx)return;
 var key=exKey(currentEx.n);
 var prev=null;
 for(var n=S.sessions.length-1;n>=0;n--){
  var s=S.sessions[n];
  if(s.dayId===cur&&inPack(s)&&s.ex){for(var z=0;z<s.ex.length;z++){if(s.ex[z].key===key){prev=s;break;}}}
  if(prev)break;
 }
 if(!prev)return;
 var prevEx=null;
 for(var z2=0;z2<prev.ex.length;z2++){if(prev.ex[z2].key===key){prevEx=prev.ex[z2];break;}}
 if(!prevEx||!Array.isArray(prevEx.sets))return;
 for(var k=0;k<prevEx.sets.length;k++){
  var set=prevEx.sets[k];
  var wi=document.querySelector('input[data-e="'+i+'"][data-s="'+k+'"][data-f="w"]');
  var ri=document.querySelector('input[data-e="'+i+'"][data-s="'+k+'"][data-f="r"]');
  if(wi&&set[0]!==''){wi.value=set[0];wi.dataset.inherited='false';}
  if(ri&&set[1]!==''){ri.value=set[1];ri.dataset.inherited='false';}
  refreshCompactRow(i,k);
 }
 toast('[<<] ПОСЛЕДНИЕ ВЕСА ПОДСТАВЛЕНЫ');
 saveDraftDebounced();
}

function collect(){
 var d=null;for(var q=0;q<DAYS.length;q++){if(DAYS[q].id===cur)d=DAYS[q];}
 var out=[];
 for(var i=0;i<d.ex.length;i++){
  var e=d.ex[i];var sets=[];
  for(var k=0;k<e.s;k++){
   var w=document.querySelector('input[data-e="'+i+'"][data-s="'+k+'"][data-f="w"]');
   var r=document.querySelector('input[data-e="'+i+'"][data-s="'+k+'"][data-f="r"]');
   var wv=w?w.value:'', rv=r?r.value:'';
   sets.push([wv===''?'':+wv, rv===''?'':+rv]);
  }
  out.push({ key:exKey(e.n), name:e.n, note:e.note||'', sets:sets });
 }
 return out;
}

function save(){
 var ex=collect();
 var inputs=[].slice.call(document.querySelectorAll('#workout input[data-f]'));
 var anyVal=inputs.some(function(i){return i.value!=='';});
 var touched=inputs.some(function(i){return i.value!==''&&i.dataset.inherited!=='true';});
 if(!anyVal){toast('[!] ЗАПОЛНИ ВЕСА');return}
 if(!touched&&!confirm('Ни одно поле не изменено — записать тренировку, идентичную прошлой?'))return;
 var pr=false;
 for(var c1=0;c1<ex.length;c1++){
  var c=ex[c1];var nm=0;
  for(var c2=0;c2<c.sets.length;c2++){var wv=+c.sets[c2][0]||0;if(wv>nm)nm=wv;}
  if(nm>0){
   var old=0;
   for(var s1=0;s1<S.sessions.length;s1++){
    var s=S.sessions[s1];
    if(!s.ex)continue;
    for(var s2=0;s2<s.ex.length;s2++){
     if(s.ex[s2].key!==c.key||!s.ex[s2].sets)continue;
     for(var s3=0;s3<s.ex[s2].sets.length;s3++){var ov=+s.ex[s2].sets[s3][0]||0;if(ov>old)old=ov;}
    }
   }
   /* рекорд — только если у упражнения уже есть история (по всем дням, как плашка PR) */
   if(old>0&&nm>old)pr=true;
  }
 }
 var mv=document.getElementById('ck-min').value;
 var cardio={done:document.getElementById('ck-done').checked, min:mv===''?'':+mv};
 var d=null;for(var q=0;q<DAYS.length;q++){if(DAYS[q].id===cur)d=DAYS[q];}
 S.sessions.push({
  ts:Date.now(), v:2,
  packId:(ME&&ME.pack)||'default',
  dayId:cur,
  dayTitle:(d?d.t:'День '+cur),
  ex:ex, cardio:cardio
 });
 if(!saveS()){S.sessions.pop();return;}
 dropDraft();
 renderTrain();
 toast(pr?'[PR] НОВЫЙ РЕКОРД ВЕСА!':'[OK] ЗАПИСАНО В ЖУРНАЛ');
 var b=document.querySelector('#view-train .actions button');
 var r=b?b.getBoundingClientRect():null;
 fireReward(r?r.left+r.width/2:innerWidth/2, r?r.top+r.height/2:innerHeight/2, pr);
 scheduleSync();
}
function clearInputs(){
 document.querySelectorAll('#workout input').forEach(function(i){if(i.type==='checkbox')i.checked=false;else{i.value='';if(i.dataset)i.dataset.inherited='false';}});
 document.querySelectorAll('.set-ok.on').forEach(function(b){b.classList.remove('on');});
 dropDraft();
 var plate=document.getElementById('draftplate');if(plate)plate.remove();
 refreshAllCompacts();
 toast('ПОЛЯ ОЧИЩЕНЫ');
}

function journal(){
 renderVolChart();
 var el=document.getElementById('journal');
 if(!S.sessions.length){el.innerHTML='<div class="empty">// журнал пуст — сохрани первую тренировку</div>';return;}
 var list=S.sessions.slice().sort(function(a,b){return b.ts-a.ts;});
 var html='';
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
    if(set[0]===''&&set[1]==='')continue;
    if(str)str+=', ';
    str+=(set[0]===''?'':set[0]+'×')+(set[1]||'–');
   }
   if(str)rows+='<li><span class="n">'+esc(ex.name)+'</span><span class="w">'+str+'</span></li>';
  }
  var c='';
  if(s.cardio)c='<li><span class="n">Кардио</span><span class="w">'+esc(s.cardio.done?(s.cardio.min!==''?s.cardio.min+' мин':'ДА'):'—')+'</span></li>';
  html+='<div class="ses"><div class="sh"><span class="d">'+new Date(s.ts).toLocaleString('ru-RU',{day:'2-digit',month:'2-digit',year:'2-digit',hour:'2-digit',minute:'2-digit'})+' · '+esc(dayLabel(s.dayTitle||''))+'</span>'
   +'<span class="v">ТОННАЖ '+v.toLocaleString('ru-RU')+' кг</span>'+dl
   +'<button class="delbtn" aria-label="удалить тренировку" onclick="delSession('+s.ts+')">✕</button></div>'
   +'<ul>'+rows+c+'</ul></div>';
 }
 el.innerHTML=html;
}

function exportJ(){
 var b=new Blob([JSON.stringify(S,null,2)],{type:'application/json'});
 var a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='iron-log.json';a.click();
 toast('[>>] ФАЙЛ СОХРАНЁН');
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
   if(!saveS()){toast('[!] ОШИБКА СОХРАНЕНИЯ');e.target.value='';return;}
   renderTrain();renderMeasure();
   toast('[<<] ИМПОРТ: '+imported+' записей'+(skipped?', отклонено '+skipped:''));
   scheduleSync();
  }catch(err){toast('[!] ФАЙЛ ПОВРЕЖДЁН ИЛИ СОДЕРЖИТ НЕДОПУСТИМЫЕ ДАННЫЕ');}
  e.target.value='';
 }).catch(function(){toast('[!] НЕ ЧИТАЕТСЯ ФАЙЛ');e.target.value='';});
});
function clearJ(){if(confirm('Удалить все тренировки журнала? (замеры останутся)')){S.sessions=[];allowOverwrite();if(saveS()){renderTrain();toast('ЖУРНАЛ ОЧИЩЕН');scheduleSync();}}}
function delSession(ts){
 var i=-1;for(var n=0;n<S.sessions.length;n++){if(S.sessions[n].ts===ts){i=n;break;}}
 if(i<0)return;
 if(!confirm('Удалить эту тренировку из журнала?'))return;
 var removed=S.sessions.splice(i,1)[0];
 allowOverwrite();
 if(!saveS()){S.sessions.splice(i,0,removed);return;}
 renderTrain();toast('ТРЕНИРОВКА УДАЛЕНА');scheduleSync();
}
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
   var dayId=1;
   for(var q=0;q<DAYS.length;q++){var tt=DAYS[q].t;if(tt===dayT||tt.indexOf(dayT)>=0||dayT.indexOf(tt)>=0){dayId=DAYS[q].id;break;}}
   curS={_k:keyS,ts:ts,v:2,packId:(ME&&ME.pack)||'default',dayId:dayId,dayTitle:dayT,ex:[],cardio:null};
   sessions.push(curS);curEx=null;
  }
  if(exName.indexOf('Кардио')===0){
   var done=note!=='пропущено';
   var mm=String(note).match(/(\d+)\s*мин/);
   curS.cardio={done:done,min:mm?+mm[1]:''};
   continue;
  }
  if(!curEx||curEx.name!==exName){
   curEx={key:exKey(exName),name:exName,note:'',sets:[]};
   curS.ex.push(curEx);
  }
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
function ghRestore(){
 if(!GH.token){toast('[!] СНАЧАЛА ПОДКЛЮЧИ ТОКЕН');return;}
 var sl=slugName(ME?ME.name:'persona');
 ghGet('trainings-'+sl+'.csv').then(function(tTxt){
  return ghGet('measures-'+sl+'.csv').then(function(mTxt){
   var ses=(tTxt?parseTrainCSV(tTxt):[]).map(sanitizeSession).filter(function(x){return x;});
   var mes=(mTxt?parseMeasCSV(mTxt):[]).map(sanitizeMeasure).filter(function(x){return x;});
   if(!ses.length&&!mes.length){toast('[!] В ОБЛАКЕ ПУСТО');return;}
   if(!confirm('Восстановить из облака: тренировок '+ses.length+', замеров '+mes.length+'. Локальные записи не удаляются — будет слияние.'))return;
   var localSessionKeys={};
   S.sessions.forEach(function(x){localSessionKeys[x.dayId+'|'+Math.floor(x.ts/60000)]=true;});
   var localMeasureDates={};
   S.measures.forEach(function(x){localMeasureDates[x.date]=true;});
   var addS=0,addM=0;
   ses.forEach(function(s){
    var key=s.dayId+'|'+Math.floor(s.ts/60000);
    if(localSessionKeys[key])return;
    localSessionKeys[key]=true;
    S.sessions.push(s);addS++;
   });
   mes.forEach(function(m){
    if(localMeasureDates[m.date])return;
    localMeasureDates[m.date]=true;
    S.measures.push(m);addM++;
   });
   S.sessions.sort(function(a,b){return a.ts-b.ts;});
   S.measures.sort(byMeas);
   if(!saveS()){toast('[!] ОШИБКА СОХРАНЕНИЯ');return;}
   renderTrain();renderMeasure();renderHome();
   toast('[CLOUD] ВОССТАНОВЛЕНО: '+addS+' трен., '+addM+' зам.');
  });
 }).catch(function(e){toast('[CLOUD] ОШИБКА: '+e);});
}
