/* IRON WORLD · ПИТАНИЕ v63: КБЖУ-плитки и приёмы из data.js */
function renderFood(){
 if(typeof posterFood==='function')posterFood();
 var mh=document.getElementById('macros');
 if(mh){
  mh.innerHTML='<div class="macro-grid">'+MACROS.map(function(m){
   return '<div class="macro"><span class="ml">'+esc(m.l)+'</span><b>'+m.v+' '+esc(m.u)+'</b><i style="background:'+m.c+'"></i></div>';
  }).join('')+'</div>';
 }
 /* необязательные поля пакета: FOOD_INTRO — вводная, FOOD_TIPS — замены; у приёма kb — «Б / Ж / У»,
    head — подзаголовок блока, total — строка итога */
 var pk=(typeof PACKS==='object'&&PACKS[(typeof ME==='object'&&ME&&ME.pack)||'default'])||{};
 var fh=document.getElementById('meals');
 if(fh){
  var html=pk.FOOD_INTRO?'<p class="food-intro">'+esc(pk.FOOD_INTRO)+'</p>':'';
  html+=FOOD.map(function(meal){
   if(meal.head)return '<h3 class="meal-head">'+esc(meal.t)+'</h3>';
   if(meal.total)return '<div class="meal-total"><span>'+esc(meal.t)+'</span><b>'+esc(meal.total)+'</b></div>';
   return '<div class="meal"><h3><span>'+esc(meal.t)+'</span>'+(meal.kb?'<span class="kb" aria-label="белки, жиры, углеводы, граммы">Б/Ж/У '+esc(meal.kb)+'</span>':'')+'</h3><ul>'+(meal.items||[]).map(function(it){
    return '<li><span class="n">'+esc(it.n)+'</span><span class="w">'+esc(it.g)+'</span></li>';
   }).join('')+'</ul></div>';
  }).join('');
  if(pk.FOOD_TIPS&&pk.FOOD_TIPS.length)html+='<div class="meal tips"><h3><span>Замены и советы</span></h3><ul>'+pk.FOOD_TIPS.map(function(t){return '<li>'+esc(t)+'</li>';}).join('')+'</ul></div>';
  fh.innerHTML=html;
 }
}
