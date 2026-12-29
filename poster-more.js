/* ==== «ПЛАКАТ»: ЗАМЕРЫ, ПИТАНИЕ, ПРОФИЛЬ, ЖУРНАЛ ====
   Только показ. Поля, запись, удаление и облако — прежние функции measure.js, train.js и app.js. */
var pmWant=false, pwSel=-1;

/* линия по датам: шкала от минимума до максимума, поэтому крайние значения подписаны словами */
function pmLine(pts,h){
 var W=320,p=8,x0=pts[0].t,x1=pts[pts.length-1].t,v=pts.map(function(q){return q.v;}),lo=Math.min.apply(null,v),hi=Math.max.apply(null,v);
 var X=function(t){return p+(t-x0)/((x1-x0)||1)*(W-2*p);},Y=function(n){return hi===lo?h/2:h-p-(n-lo)/(hi-lo)*(h-2*p);};
 var d=pts.map(function(q,i){return (i?'L':'M')+X(q.t).toFixed(1)+' '+Y(q.v).toFixed(1);}).join(''),l=pts[pts.length-1];
 return '<svg class="m-ln" viewBox="0 0 '+W+' '+h+'" role="img" aria-label="от '+fmtNum(v[0])+' до '+fmtNum(l.v)+', минимум '+fmtNum(lo)+', максимум '+fmtNum(hi)+'"><path d="'+d+'"/><circle cx="'+X(l.t).toFixed(1)+'" cy="'+Y(l.v).toFixed(1)+'" r="6"/></svg>';
}
function pmPts(k){
 return S.measures.slice().sort(byMeas).filter(function(m){return m.v[k]!==undefined&&m.v[k]!=='';}).map(function(m){return {t:measKey(m),v:+m.v[k]};});
}
function pmDelta(pts,mt){
 if(pts.length<2)return '';
 var d=Math.round((pts[pts.length-1].v-pts[pts.length-2].v)*10)/10,good=mt.rule==='dn'?d<0:d>0;
 return '<b class="p-d'+(d&&!good?' dn':'')+'">'+(d?(d>0?'+':'−')+fmtNum(Math.abs(d)):'0')+'</b>';
}
/* ==== ЗАМЕРЫ ==== */
function posterMeasure(){
 var top=document.getElementById('measChart'),hist=document.getElementById('measHist'),view=document.getElementById('view-measure');
 view.classList.remove('m-open');
 if(!lookNew()){top.innerHTML='';return;}
 var mt=METRICS.find(function(m){return m.k==='w';})||METRICS[0],pts=pmPts(mt.k),n=pts.length,l=pts[n-1];
 var d=n>1?Math.round((l.v-pts[n-2].v)*10)/10:null;
 var h='<div class="p-x"><div class="p-f p-top"><b>Замеры</b><b>'+(n?new Date(l.t).toLocaleDateString('ru-RU',{day:'numeric',month:'long'}):'')+'</b></div>'
  +'<p class="s-k">'+esc(mt.l)+(n?', '+esc(mt.u):'')+'</p><h2 class="p-h" id="m-big">'+(n?fmtNum(l.v):'Первый замер')+'</h2>'
  +'<p class="p-s">'+(d===null?(n?'Со второго замера здесь будет разница':'Запиши вес и обхваты: со второго замера появятся графики'):(d?(d>0?'+':'−')+fmtNum(Math.abs(d))+' '+esc(mt.u):'Столько же')+' к замеру '+shortDate(new Date(pts[n-2].t)))+'</p>'
  +'<button type="button" class="p-go" id="m-go" aria-expanded="false" aria-controls="measForm" onclick="pmForm()"><span>Записать замер</span>'+pxIc('go')+'</button></div>';
 top.innerHTML=h;
 /* графики: вес — на всю ширину, остальные — по два в ряд */
 var g='';
 if(n>1){
  var a=pts.slice(-12),v=a.map(function(q){return q.v;});
  g+='<div class="p-t m-w"><div class="p-f"><span class="p-m">'+esc(mt.l)+' с '+shortDate(new Date(a[0].t))+'</span><span class="p-m">от '+fmtNum(Math.min.apply(null,v))+' до '+fmtNum(Math.max.apply(null,v))+' '+esc(mt.u)+'</span></div>'+pmLine(a,120)+'</div>';
 }
 METRICS.forEach(function(q){
  if(q===mt)return;var p=pmPts(q.k);if(!p.length)return;
  g+='<div class="p-t"><div class="p-f"><span class="p-m">'+esc(q.l)+'</span>'+pmDelta(p,q)+'</div><b class="p-h p-n">'+fmtNum(p[p.length-1].v)+' <small>'+esc(q.u)+'</small></b>'+(p.length>1?pmLine(p.slice(-12),90):'')+'</div>';
 });
 hist.innerHTML=g||'<p class="p-m m-e">Графики появятся после второго замера</p>';
 fitText(document.getElementById('m-big'),n?150:84,44,n?1:2);
 if(pmWant){pmWant=false;pmForm(true);}
}
function pmForm(on){
 var v=document.getElementById('view-measure'),b=document.getElementById('m-go');if(!b)return;
 if(on===undefined)on=!v.classList.contains('m-open');
 v.classList.toggle('m-open',on);b.setAttribute('aria-expanded',on?'true':'false');b.firstChild.textContent=on?'Скрыть форму':'Записать замер';
 if(on){var f=document.querySelector('#m-metrics input');document.getElementById('measForm').scrollIntoView({block:'start'});if(f)f.focus({preventScroll:true});}
}
/* ==== ПИТАНИЕ ==== */
function posterFood(){
 var top=document.getElementById('foodTop');if(!top)return;
 if(!lookNew()||!MACROS.length){top.innerHTML='';return;}
 var k=MACROS[0];
 top.innerHTML='<div class="p-x"><div class="p-f p-top"><b>Питание</b><b>на день</b></div><p class="s-k">'+esc(k.l)+', '+esc(k.u)+'</p><h2 class="p-h" id="f-big">'+esc(k.v)+'</h2>'
  +'<dl class="f-m">'+MACROS.slice(1).map(function(m){return '<div><dt>'+esc(m.l)+'</dt><dd class="p-h">'+esc(m.v)+' <small>'+esc(m.u)+'</small></dd></div>';}).join('')+'</dl></div>';
 fitText(document.getElementById('f-big'),150,56,1);
}
/* ==== ПРОФИЛЬ ==== */
function posterProfileHTML(){
 var ns=S.sessions.length,nm=S.measures.length,others=PERSONAS.filter(function(p){return p.id!==ME.id;});
 var h='<div class="p-x"><div class="p-f p-top"><b>Профиль</b></div><h2 class="p-h" id="pr-big">'+esc(ME.name)+'</h2><p class="p-s">'+ns+' '+plural(ns,'тренировка','тренировки','тренировок')+', '+nm+' '+plural(nm,'замер','замера','замеров')+'</p></div><div class="p-b">';
 if(others.length)h+='<div class="p-t p-alt"><span class="p-m">Другие профили</span><div>'+others.map(function(p){return '<button type="button" onclick="switchPersona(\''+p.id+'\')">'+esc(p.name)+'</button>';}).join('')+'</div></div>';
 h+='<div class="p-t setl"><label class="setf" for="pf-pack">Программа</label><select id="pf-pack" data-k="pack" onchange="setPack(this.value)">'+Object.keys(PACKS).map(function(k){return '<option value="'+k+'"'+(ME.pack===k?' selected':'')+'>'+esc(PACKS[k].label||k)+'</option>';}).join('')+'</select>'
  +'<span class="setf">Цвет</span><div class="setth">'+TH_LIST.map(function(t){var on=ME.theme===t;return '<button type="button" class="ob-th'+(on?' on':'')+'" data-k="th-'+t+'" style="background:'+TH_SW[t]+'" aria-label="цвет '+PR_TH[t]+'" aria-pressed="'+on+'" onclick="setTheme(\''+t+'\')"></button>';}).join('')+'</div></div>'
  +'<div class="p-t setl">'+setSw('snd','Звук отдыха',soundOn(),'toggleSound()')+setSw('hap','Вибрация',hapticOn(),'toggleHaptic()')
  +(hapticOn()?setBt('hapl','Сила вибрации',HAPTIC_LV[hapticLevel()].n,'cycleHapticLevel()')+setBt('hapt','Проверить вибрацию','▸','hapticTest()'):'')
  +setSw('nag','Напомнить сохранить тренировку',nagOn(),'toggleNag()')+'</div>'
  +'<div class="p-t setl">'+setSw('look','Новый вид',true,'toggleLook()')+setSw('fx','Эффекты',localStorage.getItem('ironlog_fxoff')!=='1','toggleFx()')
  +setBt('pin','PIN-код',ME.pinHash?'сменить':'установить','pinSetup()')+(ME.pinHash?setBt('pinx','Убрать PIN-код','снять','pinRemove()'):'')+'</div>'
  +'<button type="button" class="x-o r-add" onclick="onboardCreate(false)">Добавить профиль</button>'
  +'<div class="ver"><span id="appver">версия: …</span><button type="button" class="x-l" onclick="forceUpdate()">Обновить приложение</button></div></div>';
 return h;
}
var PR_TH={'terminator':'красный','tiffany-noir':'бирюзовый на тёмном','tiffany-audrey':'бирюзовый на светлом','rose-champagne':'розовый'};
/* ==== ЖУРНАЛ ==== */
function weekTon(){
 var out=[],now=weekStartOf(Date.now()),first=S.sessions.reduce(function(a,s){return Math.min(a,s.ts);},Infinity);
 for(var i=7;i>=0;i--){
  var a=new Date(now);a.setDate(a.getDate()-7*i);var b=new Date(a);b.setDate(b.getDate()+7);
  if(b.getTime()<=first)continue;
  var l=S.sessions.filter(function(s){return s.ts>=a.getTime()&&s.ts<b.getTime();});
  b.setDate(b.getDate()-1);
  out.push({a:a,b:b,n:l.length,v:l.reduce(function(q,s){return q+vol(s);},0)});
 }
 return out;
}
function pwPick(i){pwSel=i;posterWeeks();var b=document.querySelector('#volchart [data-w="'+i+'"]');if(b)b.focus({preventScroll:true});}
function posterWeeks(){
 var host=document.getElementById('volchart');if(!host)return;
 var w=weekTon();
 if(!S.sessions.length||!w.some(function(q){return q.v>0;})){host.innerHTML='';return;}
 var i=pwSel>=0&&pwSel<w.length?pwSel:w.length-1,c=w[i],mx=Math.max.apply(null,w.map(function(q){return q.v;}));
 host.innerHTML='<div class="p-t"><div class="p-m" aria-live="polite">Тоннаж за неделю '+shortDate(c.a)+' – '+shortDate(c.b)+'</div><div class="p-f"><div class="p-h p-n">'+kg(c.v)+' <small>кг</small></div><b class="p-d">'+(c.n?c.n+' '+plural(c.n,'тренировка','тренировки','тренировок'):'без тренировок')+'</b></div>'
  +'<div class="p-bars" style="--n:'+Math.max(3,w.length)+'">'+w.map(function(q,k){return '<button type="button" data-w="'+k+'" onclick="pwPick('+k+')" aria-pressed="'+(k===i)+'" aria-label="неделя с '+shortDate(q.a)+': '+kg(q.v)+' кг"><i class="'+(k===i?'on':'')+'" style="height:'+Math.max(4,Math.round(q.v/mx*88))+'px"></i><span>'+(w.length<=5||k===0||k===w.length-1?shortDate(q.a):'')+'</span></button>';}).join('')+'</div></div>';
}
function posterSes(s,v,pv,rows,open){
 var p=dayParts(s.dayTitle||''),d=pv===null?'первая':(v===pv?'столько же':dKg(v-pv));
 return '<details class="p-t j-s" data-ts="'+s.ts+'"'+(open?' open':'')+'><summary><span><small>'+new Date(s.ts).toLocaleDateString('ru-RU',{day:'numeric',month:'long'})+(p.l?', '+esc(p.l):'')+'</small><b>'+esc(p.n)+'</b></span><span class="j-v"><b>'+kg(v)+' кг</b><small>'+d+'</small></span></summary>'
  +'<ul>'+rows+'</ul><div class="sact"><button type="button" onclick="openSum('+s.ts+')">Итог</button><button type="button" onclick="editSession('+s.ts+')">Изменить</button><button type="button" class="del" onclick="delSession('+s.ts+')">Удалить</button></div></details>';
}
function fitMore(){if(!lookNew())return;fitText(document.getElementById('m-big'),S.measures.length?150:84,44,S.measures.length?1:2);fitText(document.getElementById('f-big'),150,56,1);fitText(document.getElementById('pr-big'),150,44,1);}
addEventListener('resize',function(){if(typeof ME!=='undefined'&&ME)fitMore();});
