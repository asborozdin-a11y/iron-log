/* ==== «ПЛАКАТ»: ТРЕНИРОВКА ПО ОДНОМУ УПРАЖНЕНИЮ ====
   Карточки train.js остаются в #workout и хранят все данные: поля, галочки, черновик, запись.
   Этот слой только показывает текущий подход крупно и нажимает те же кнопки и поля. */
var PX={}, pxPeek=false;
function pxOn(){return lookNew()&&document.body.dataset.view==='train'&&WL.length>0;}
function pxKey(){return (ME?ME.id:'x')+'_'+curPack()+'_'+cur;}
function pxIn(i,k,f){return document.querySelector('#workout input[data-e="'+i+'"][data-s="'+k+'"][data-f="'+f+'"]');}
function pxOkB(i,k){return document.querySelector('#workout .set-ok[data-e="'+i+'"][data-s="'+k+'"]');}
function pxIsOk(i,k){var b=pxOkB(i,k);return !!b&&b.classList.contains('on');}
function pxCnt(i){var n=0,N=nSets(WL[i]);for(var k=0;k<N;k++)if(pxIsOk(i,k))n++;return {n:n,all:N};}
function pxTotal(){var n=0,a=0;WL.forEach(function(_,i){var c=pxCnt(i);n+=c.n;a+=c.all;});return {n:n,all:a};}
function pxFree(i){for(var k=0,N=nSets(WL[i]);k<N;k++)if(!pxIsOk(i,k))return k;return -1;}

/* суперсет: соседние упражнения с одной меткой («5А» + «5Б», «A» + «A») делаются по кругу */
function pxSup(i){var s=WL[i]&&WL[i].def.sup;if(!s)return '';var m=String(s).match(/^\d+/);return m?m[0]:String(s);}
function pxGrp(i){
 var s=pxSup(i),a=i,b=i,out=[];if(!s)return [i];
 while(a>0&&pxSup(a-1)===s)a--;while(b<WL.length-1&&pxSup(b+1)===s)b++;
 for(;a<=b;a++)out.push(a);return out;
}
/* следующий неотмеченный подход: дальше по кругу, потом пропущенные раньше; null — всё сделано */
function pxNext(i,k){
 var g=pxGrp(i),seq=[],mx=Math.max.apply(null,g.map(function(j){return nSets(WL[j]);}));
 for(var q=0;q<mx;q++)g.forEach(function(j){if(q<nSets(WL[j]))seq.push([j,q]);});
 var at=seq.findIndex(function(x){return x[0]===i&&x[1]===k;}), free=function(x){return !pxIsOk(x[0],x[1]);};
 return seq.slice(at+1).find(free)||seq.slice(0,at+1).find(free)||null;
}
/* куда ведёт «Дальше»; -1 — ко всем упражнениям */
function pxAfter(i){
 var g=pxGrp(i),all=g.every(function(j){return pxFree(j)<0;}),n=all?g[g.length-1]+1:i+1;
 return n<WL.length?n:-1;
}
function pxFirst(){for(var i=0;i<WL.length;i++)if(pxFree(i)>=0)return i;return -1;}

/* i=-1 — все упражнения; k=-1 — упражнение сделано */
function pxTo(i,k,foc){
 pxPeek=k!==undefined&&k>=0;
 PX[pxKey()]={i:i,key:i<0?'':WL[i].key,k:i<0?-1:(k===undefined?pxFree(i):k)};
 pxRender();
 if(foc){var f=document.getElementById(foc)||document.getElementById('px-r');if(f){f.focus();if(f.select)f.select();return;}}
 if(k===undefined){scrollTo(0,0);var h=document.getElementById('px-title');if(h)h.focus({preventScroll:true});}
}
/* «Начать» на главной: сразу первое упражнение; в первый раз — список, там раскрыты правила дня.
   Экран может открыться с задержкой (эффект перехода), поэтому только просим, а выполняет pxRender */
var pxGo='';
function pxStart(){
 var d=curDayDef(),seen=true;
 try{seen=!d||!d.rules||localStorage.getItem('ironlog_rules_'+pxKey())==='1';}catch(e){}
 pxGo=seen?'ex':'list';
}
function pxState(){
 var key=pxKey(),st=PX[key];
 if(!st){
  /* экран открыт из меню: начатую тренировку продолжаем с места, иначе показываем список */
  var f=pxFirst();st=PX[key]={i:-1,key:'',k:-1};
  if(pxTotal().n&&f>=0)st=PX[key]={i:f,key:WL[f].key,k:pxFree(f)};
 }
 if(st.i>=0){
  /* список мог измениться: замена меняет ключ на том же месте, удаление сдвигает остальные */
  if(!WL[st.i]||(WL[st.i].key!==st.key&&WL[st.i].origin==='extra')){var n=WL.findIndex(function(w){return w.key===st.key;});st.i=n;}
  if(st.i>=0){st.key=WL[st.i].key;if(st.k>=nSets(WL[st.i]))st.k=pxFree(st.i);}
 }
 return st;
}

/* предлог не остаётся в конце строки */
function pxNb(t){return String(t).replace(/(^|[\s(])([а-яё]{1,2}) /gi,'$1$2\u00a0');}
function pxNum(v){return String(v).replace('.',',');}
/* «90 × 12» — короткое значение подхода */
function pxVal(i,k){
 var w=pxIn(i,k,'w'),r=pxIn(i,k,'r'),wv=w?w.value:'',rv=r?r.value:'',m=cardMode(i);
 if(!w)return rv===''?'–':rv+' с';
 if(wv===''&&rv==='')return '–';
 if(m==='bw')return (+wv>0?'+'+pxNum(wv)+'×':'')+(rv||'–')+(+wv>0?'':' повт');
 return (wv===''?'–':pxNum(wv))+'×'+(rv||'–');
}
function pxRestLeft(){return restTimer.iv?Math.max(0,Math.ceil((restTimer.endsAt-Date.now())/1000)):0;}
function pxClock(s){return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');}

var PXI={
 tech:'<path d="M12 11v6M12 7.500v.01"/><circle cx="12" cy="12" r="9"/>',
 swap:'<path d="M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4"/>',
 note:'<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>',
 rest:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>',
 go:'<path d="M5 12h14M13 6l6 6-6 6"/>',back:'<path d="M19 12H5M11 6l-6 6 6 6"/>',list:'<path d="M4 7h16M4 12h16M4 17h16"/>'};
function pxIc(n){return '<svg viewBox="0 0 24 24" aria-hidden="true">'+PXI[n]+'</svg>';}

function pxStep(f,lab,v,step,ph){
 return '<div class="x-n"><label for="px-'+f+'">'+lab+'</label>'
  +'<input id="px-'+f+'" class="p-h" type="text" inputmode="'+(f==='w'?'decimal':'numeric')+'" autocomplete="off" maxlength="6" enterkeyhint="'+(f==='w'?'next':'done')+'" placeholder="'+ph+'" value="'+esc(pxNum(v))+'">'
  +'<div><button type="button" data-px="step" data-f="'+f+'" data-d="-1" aria-label="'+lab+': меньше на '+pxNum(step)+'">−</button>'
  +'<button type="button" data-px="step" data-f="'+f+'" data-d="1" aria-label="'+lab+': больше на '+pxNum(step)+'">+</button></div></div>';
}
function pxChips(i,k){
 var N=nSets(WL[i]),h='';
 for(var q=0;q<N;q++){
  var ok=pxIsOk(i,q);
  h+='<button type="button" class="x-c'+(ok?' ok':'')+'" data-px="set" data-k="'+q+'"'+(q===k?' aria-current="step"':'')+' aria-label="подход '+(q+1)+', '+pxVal(i,q)+(ok?', сделан':'')+'"><i>'+(ok?'✓':q+1)+'</i><b>'+pxVal(i,q)+'</b></button>';
 }
 if(N<SET_MAX)h+='<button type="button" class="x-c x-add" data-px="add" aria-label="добавить подход">+</button>';
 return '<div class="x-cs">'+h+'</div>';
}

function pxExHTML(st){
 var i=st.i,it=WL[i],e=it.def,k=st.k,md=cardMode(i),isT=(e.kind||'weight')==='time',N=nSets(it),cy=cycleInfo();
 var left=pxRestLeft(),rest=left>0&&!pxPeek,all=k<0;
 var myo=/майо/i.test(noteText(e,cy))&&!(cy&&cy.deload);
 var h='<div class="p-x x-x"><div class="p-f p-top"><b>'+(i+1)+' из '+WL.length+(e.sup?', суперсет '+esc(e.sup):'')+(it.origin==='extra'?', доп.':'')+'</b>'
  +'<button type="button" class="x-all" data-px="list">'+pxIc('list')+'Все упражнения</button></div>'
  +'<h2 class="p-h" id="px-title" tabindex="-1">'+esc(pxNb(e.n))+'</h2>';
 var nx=pxAfter(i),nxName=nx<0?'Все упражнения':WL[nx].def.n;
 if(rest){
  var nk=k<0?'':'подход '+(k+1)+', '+pxVal(i,k);
  h+=pxChips(i,-2)+'<p class="x-s">Отдых</p><div class="p-h x-clock" role="timer" id="px-clock">'+pxClock(left)+'</div><div class="x-bar"><i id="px-bar"></i></div>'
   +'<p class="x-s">'+(k<0?'Дальше: '+(nx<0?'сохранить тренировку':esc(nxName)):'Дальше: '+nk)+'</p>'
   +'<div class="x-2"><button type="button" class="x-o" data-px="plus">+30 сек</button><button type="button" class="p-go x-go" data-px="'+(k<0?'next':'skip')+'"><span>'+(k<0?'Дальше':'Пропустить')+'</span></button></div>';
 }else if(all){
  h+='<p class="x-s">Все подходы отмечены</p>'+pxChips(i,-2)
   +'<button type="button" class="p-go" data-px="next"><span>'+(nx<0?'К сохранению':'Дальше')+'</span>'+pxIc('go')+'</button>';
 }else{
  prefillFromPrevSet(document.querySelector('#workout .srow.expanded[data-e="'+i+'"][data-s="'+k+'"]'));
  var w=pxIn(i,k,'w'),r=pxIn(i,k,'r'),ok=pxIsOk(i,k),xset=k>=e.s;
  var wl=md==='bw'?'Доп. вес, кг':md==='assist'?'Помощь, кг':md==='db2'?'Одна гантель, кг':'Вес, кг';
  h+='<p class="x-s" aria-live="polite">Подход '+(k+1)+' из '+N+', цель '+esc(e.r)+(myo?', <b>майо</b>':'')+(xset?', сверх плана':'')+'</p>'
   +progHint(e,it.key,cy,md)
   +pxChips(i,k)
   +'<div class="x-in'+(w?'':' one')+'">'+(w?pxStep('w',wl,w.value,md?LOAD_MODES[md].step:2.5,md==='bw'?'0':'–'):'')+pxStep('r',isT?'Секунды':'Повторы',r?r.value:'',1,'–')+'</div>'
   +(left?'<p class="x-mini">Отдых <b id="px-clock">'+pxClock(left)+'</b></p>':'')
   +'<button type="button" class="p-go" data-px="done"><span>'+(ok?'Подход уже отмечен, дальше':'Готово')+'</span>'+(ok?pxIc('go'):'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 13l5 5L20 7"/></svg>')+'</button>'
   +(xset&&k===N-1?'<button type="button" class="x-del" data-px="del">Убрать этот подход</button>':'');
 }
 h+='</div><div class="p-b x-b">';
 /* прошлый раз и рекорд */
 var prev=lastOf(cur),pr=md?lastRecFor(it.key,md):null;
 if(!md&&it.origin==='plan'&&prev&&prev.ex)pr=prev.ex.find(function(x){return x.key===it.key;})||null;
 if(!md&&it.origin!=='plan')pr=lastRecFor(it.key,null);
 var ps=pr?(pr.sets||[]).filter(function(s){return setCounts(pr,s);}):[];
 var best=isT?null:exStats(it.key,md).best;
 var sv=function(s){return isT?s[1]+' сек':setBig(pr,s).s.replace(/ × /g,'×');};
 h+='<div class="p-t"><div class="p-f"><span class="p-m">В прошлый раз</span>'+(ps.length?'<button type="button" class="x-l" data-px="prev">Подставить</button>':'')+'</div>'
  +(ps.length?'<p class="x-pv">'+ps.map(function(s){return '<span class="nw">'+esc(sv(s))+'</span>';}).join(', ')+'</p>':'<p class="p-m">Записей ещё нет: поставь вес, с которым уверенно сделаешь все повторы</p>')
  +(best&&(best.w>0||md)?'<p class="p-m">Рекорд '+esc(setBig({key:it.key,name:e.n,mode:md||undefined},[best.w,best.r]).s)+', '+shortDate(new Date(best.ts))+'</p>':'')+'</div>';
 /* инструменты: открывают блоки самой карточки ниже */
 var T=function(a,n,l,open,dis){return '<button type="button" data-px="'+a+'"'+(open===null?'':' aria-expanded="'+open+'"')+(dis?' disabled':'')+'>'+pxIc(n)+'<span>'+l+'</span></button>';};
 var isO=function(id){var b=document.getElementById(id+i);return !!b&&!b.hidden;};
 var rs=restParse(e.rest);
 h+='<div class="x-t">'+T('tech','tech','Техника',isO('tech-'),!document.getElementById('tech-'+i))+T('swap','swap','Замена',isO('swapbox-'),it.origin==='extra')
  +T('note','note','Заметка',isO('cmtbox-'))+T('rest','rest',rs?pxClock(rs):'Отдых',null,!rs)+'</div>'
  +(it.origin==='extra'?'<button type="button" class="x-l x-xd" data-px="xdel">Убрать упражнение из тренировки</button>':'')+'</div>';
 return h;
}

function pxListHTML(){
 var d=curDayDef(),p=dayParts(d.t),t=pxTotal(),cy=cycleInfo(),f=pxFirst(),done=t.n>0&&f<0,left=pxRestLeft();
 var h='<div class="p-x x-x"><div class="p-f p-top"><b>'+(p.l?'Тренировка '+esc(p.l):'Тренировка')+'</b><b>'+(cy?'Неделя '+cy.week+' из '+cy.n+', RPE '+esc(cy.rpe):'')+'</b></div>'
  +'<h2 class="p-h" id="px-title" tabindex="-1">'+esc(p.n)+'</h2>'
  +'<p class="x-s">'+(t.n?'Сделано '+t.n+' из '+t.all+' '+plural(t.all,'подхода','подходов','подходов'):WL.length+' '+plural(WL.length,'упражнение','упражнения','упражнений')+', '+t.all+' '+plural(t.all,'подход','подхода','подходов'))+(cy&&cy.deload?'. Неделя разгрузки':'')+'</p>'
  +(t.n?'<div class="x-bar"><i style="width:'+t.n/t.all*100+'%"></i></div>':'')
  +(left?'<p class="x-mini">Отдых <b id="px-clock">'+pxClock(left)+'</b></p>':'')
  +'<button type="button" class="p-go" data-px="'+(done?'save':'ex')+'" data-i="'+f+'"><span>'+(done?'Сохранить':t.n?'Продолжить':'Начать')+'</span>'+pxIc('go')+'</button></div>'
  +'<div class="p-b x-b"><ol class="p-t x-list">';
 WL.forEach(function(it,i){
  var c=pxCnt(i),e=it.def,ok=c.n===c.all;
  h+='<li><button type="button" data-px="ex" data-i="'+i+'"'+(ok?' class="ok"':'')+'><i>'+(ok?'✓':i+1)+'</i><span><b>'+esc(e.n)+'</b><small>'+c.all+' × '+esc(e.r)+(e.sup?', суперсет '+esc(e.sup):'')+(it.origin==='swap'?', замена':it.origin==='extra'?', дополнительное':'')+'</small></span><em>'+(c.n&&!ok?c.n+' из '+c.all:'')+'</em></button></li>';
 });
 return h+'</ol></div>';
}

function pxHosts(){
 var w=document.getElementById('workout');
 ['px','px2'].forEach(function(id,n){
  if(document.getElementById(id))return;
  var d=document.createElement('div');d.id=id;w.parentNode.insertBefore(d,n?w.nextSibling:document.getElementById('tabs'));
 });
}
function pxRender(){
 pxHosts();
 var a=document.getElementById('px'),b=document.getElementById('px2'),on=pxOn();
 document.body.classList.toggle('px-ex',false);
 if(!on){a.innerHTML=b.innerHTML='';return;}
 if(pxGo){var go=pxGo==='ex'?pxFirst():-1;pxGo='';pxPeek=false;PX[pxKey()]={i:go,key:go<0?'':WL[go].key,k:go<0?-1:pxFree(go)};}
 var st=pxState(),ex=st.i>=0;
 document.body.classList.toggle('px-ex',ex);
 document.querySelectorAll('#workout .ex[data-e]').forEach(function(c){c.classList.toggle('px-cur',ex&&+c.dataset.e===st.i);});
 if(ex){
  a.innerHTML=pxExHTML(st);
  var n=pxAfter(st.i);
  b.innerHTML='<div class="x-nav"><button type="button" data-px="back" aria-label="'+(st.i?'предыдущее упражнение: '+esc(WL[st.i-1].def.n):'все упражнения')+'">'+pxIc('back')+'</button>'
   +'<button type="button" data-px="next"><span><small>Дальше</small><b>'+(n<0?'Все упражнения и сохранение':esc(WL[n].def.n))+'</b></span>'+pxIc('go')+'</button></div>';
 }else{
  a.innerHTML=pxListHTML();
  var t=pxTotal(),un=0,alt=DAYS.filter(function(d){return d.id!==cur;});
  /* подходы без отметки, в которых стоят числа: они тоже попадут в запись */
  WL.forEach(function(it,i){for(var k=0;k<nSets(it);k++){var r=pxIn(i,k,'r');if(!pxIsOk(i,k)&&r&&r.value!=='')un++;}});
  b.innerHTML=(alt.length?'<div class="p-t p-alt"><span class="p-m">Другая тренировка</span><div>'+alt.map(function(d){var q=dayParts(d.t);return '<button type="button" onclick="setDay('+d.id+')">'+esc((q.l?q.l+' · ':'')+q.n)+'</button>';}).join('')+'</div></div>':'')
   +(t.n&&un?'<p class="x-warn">Без отметки «Готово»: '+un+' '+plural(un,'подход','подхода','подходов')+'. Числа в них тоже запишутся</p>':'');
 }
 pxTick();
 fitText(document.getElementById('px-title'),ex?(innerHeight<640?40:54):84,28,ex?2:3);
}
/* вызывают startRest, stopRest и tickRest. Пока вводишь число, экран не перерисовываем */
function pxRest(){
 if(!pxOn())return;
 var f=document.activeElement;
 if(f&&(f.id==='px-w'||f.id==='px-r'||(f.closest&&f.closest('#workout'))&&/INPUT|TEXTAREA/.test(f.tagName))){var m=document.querySelector('.x-mini');if(m&&!restTimer.iv)m.remove();return;}
 pxRender();
}
function pxTick(){
 var c=document.getElementById('px-clock');if(!c||!restTimer.iv)return;
 var s=pxClock(pxRestLeft());if(c.textContent!==s)c.textContent=s;
 var b=document.getElementById('px-bar');if(b)b.style.width=Math.max(0,Math.min(1,(restTimer.endsAt-Date.now())/1000/(restTimer.total||1)))*100+'%';
}

function pxCopyIn(f,st){
 var p=document.getElementById('px-'+f),r=pxIn(st.i,st.k,f);if(p&&r)p.value=pxNum(r.value);
 var c=document.querySelector('.x-c[data-k="'+st.k+'"] b');if(c)c.textContent=pxVal(st.i,st.k);
}
function pxDone(st){
 var i=st.i,k=st.k,it=WL[i],w=pxIn(i,k,'w'),r=pxIn(i,k,'r'),m=cardMode(i);
 if(!pxIsOk(i,k)){
  if(needsBW(m)&&!bodyWeight()){toast('Введи вес тела','err',{sub:'Без него нагрузку не посчитать'});var bi=document.querySelector('#workout .px-cur .bw-in');if(bi){bi.scrollIntoView({block:'center'});bi.focus({preventScroll:true});}return;}
  if(w&&w.value===''&&m!=='bw'&&(m||(it.def.kind||'weight')==='weight')){toast('Укажи вес','err',{sub:'Без веса поставь 0'});document.getElementById('px-w').focus();return;}
  if(!r||r.value===''||!(+r.value>0)){toast(w?'Укажи повторы':'Укажи секунды','err');document.getElementById('px-r').focus();return;}
  if(document.activeElement)document.activeElement.blur();
  pxPeek=false;pxOkB(i,k).click();
 }
 var n=pxNext(i,k);
 if(n)PX[pxKey()]={i:n[0],key:WL[n[0]].key,k:n[1]};else st.k=-1;
 pxPeek=false;pxRender();
 var h=document.getElementById('px-title');if(h&&n&&n[0]!==i){scrollTo(0,0);h.focus({preventScroll:true});}
}
document.addEventListener('click',function(ev){
 var b=ev.target&&ev.target.closest?ev.target.closest('[data-px]'):null;if(!b||!pxOn())return;
 var a=b.dataset.px,st=pxState(),i=st.i;
 if(a==='list')return pxTo(-1);
 if(a==='ex')return pxTo(+b.dataset.i);
 if(a==='save')return save();
 if(i<0)return;
 if(a==='set')return pxTo(i,+b.dataset.k);
 if(a==='step'){
  var s=document.querySelector('#workout .stp-b[data-e="'+i+'"][data-s="'+st.k+'"][data-f="'+b.dataset.f+'"][data-d="'+b.dataset.d+'"]');
  if(s){s.click();pxCopyIn(b.dataset.f,st);}
  return;
 }
 if(a==='done')return pxDone(st);
 if(a==='next')return pxTo(pxAfter(i));
 if(a==='back')return pxTo(i-1);
 if(a==='plus'){addRest(30);return;}
 if(a==='skip')return stopRest();
 if(a==='add')return addSet(i);
 if(a==='del')return delSet(i);
 if(a==='xdel')return removeExtra(i);
 if(a==='prev'){copyPrev(i);return pxRender();}
 if(a==='rest'){pxPeek=false;return startRestFor(i);}
 if(a==='tech')toggleTech(i);
 if(a==='note')toggleCmt(i);
 if(a==='swap'){var sb=document.getElementById('swapbox-'+i);if(sb)sb.hidden?openSwap(i):closeSwap(i);}
 var id={tech:'tech-',note:'cmtbox-',swap:'swapbox-'}[a],box=id&&document.getElementById(id+i);
 if(box){b.setAttribute('aria-expanded',box.hidden?'false':'true');if(!box.hidden)box.scrollIntoView({block:'nearest'});}
});
document.addEventListener('input',function(ev){
 var t=ev.target;if(!t||(t.id!=='px-w'&&t.id!=='px-r')||!pxOn())return;
 var st=pxState(),f=t.id.slice(3),r=pxIn(st.i,st.k,f);if(!r)return;
 var v=t.value.replace(',','.').replace(f==='w'?/[^\d.]/g:/\D/g,'').replace(/(\..*)\./g,'$1');
 t.value=pxNum(v);
 r.value=v.replace(/\.$/,'');r.dataset.inherited='false';
 refreshCompactRow(st.i,st.k);saveDraftDebounced();
 var c=document.querySelector('.x-c[data-k="'+st.k+'"] b');if(c)c.textContent=pxVal(st.i,st.k);
});
document.addEventListener('focusin',function(ev){var t=ev.target;if(t&&(t.id==='px-w'||t.id==='px-r'))setTimeout(function(){try{t.select();}catch(e){}},0);});
document.addEventListener('keydown',function(ev){
 var t=ev.target;if(ev.key!=='Enter'||!t||(t.id!=='px-w'&&t.id!=='px-r'))return;
 ev.preventDefault();var r=document.getElementById('px-r');if(t.id==='px-w'&&r)r.focus();else t.blur();
});
/* отмена замены клавишей или кнопкой внутри карточки: подписи кнопок держим верными */
document.addEventListener('click',function(ev){
 if(ev.target&&ev.target.closest&&ev.target.closest('[data-swapcancel]')){var b=document.querySelector('[data-px="swap"]');if(b){b.setAttribute('aria-expanded','false');b.focus();}}
});
addEventListener('resize',function(){if(pxOn())fitText(document.getElementById('px-title'),pxState().i>=0?(innerHeight<640?40:54):84,28,pxState().i>=0?2:3);});
