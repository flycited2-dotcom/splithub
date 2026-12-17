'use strict';
const $=id=>document.getElementById(id);
const dialog=document.querySelector('dialog');
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const money=n=>Number(n).toLocaleString('ru-RU')+' ₽';
const norm=s=>s.toLowerCase().replace(/[^а-яёa-z0-9]/g,'');
const names={inv:'Инверторные',onoff:'On/Off',pac_inv:'Полупром · Инвертор',pac_onoff:'Полупром · On/Off',truba:'Медная труба',rashod:'Расходники'};
const byId=new Map(PRODUCTS.map(p=>[String(p.id),p]));
const unique=k=>[...new Set(PRODUCTS.map(p=>p[k]).filter(Boolean))];
for(const k of unique('group')) $('category').add(new Option(names[k]||k,k));
for(const b of unique('brand').sort()) $('brand').add(new Option(b,b));
for(const a of unique('area').sort((a,b)=>a-b)) $('area').add(new Option('До '+a+' м²',a));
const photo=p=>p.photo?'<img loading="lazy" src="img/'+esc(encodeURIComponent(p.photo))+'" alt="'+esc(p.model)+'">':'';
const buy=p=>p.stock==='out'||!(p.price>0)?'':'<button data-add="'+esc(p.id)+'">В заявку</button>';
const price=p=>p.price>0?money(p.price):'По запросу';
function card(p){
 return '<article data-id="'+esc(p.id)+'">'+photo(p)+'<b>'+esc([p.brand,p.series].filter(Boolean).join(' · '))+'</b><button class="link">'+esc(p.model)+'</button><small>'+esc(p.descShort)+'</small><p>'+esc(p.cardBenef)+'</p><em class="'+(p.stock==='in_stock'?'':'wait')+'">'+esc(p.stockLabel)+'</em><strong>'+price(p)+'</strong>'+buy(p)+'</article>';
}
function group(rows,key){
 const map=new Map();
 for(const p of rows){
  if(!map.has(p[key])) map.set(p[key],[]);
  map.get(p[key]).push(p);
 }
 return map;
}
function render(){
 const terms=$('query').value.split(/\s+/).map(norm);
 const rows=PRODUCTS.filter(p=>
  (!$('stock').checked||p.stock==='in_stock')&&
  (!$('category').value||p.group===$('category').value)&&
  ['area','color','brand'].every(k=>!$(k).value||String(p[k])===$(k).value)&&
  terms.every(t=>norm([p.brand,p.series,p.model,p.sku].join(' ')).includes(t)));
 $('found').textContent='Найдено '+rows.length;
 let html='';
 for(const [cat,items] of group(rows,'group')){
  html+='<h3>'+esc(names[cat]||cat)+'</h3>';
  for(const [status,set] of [...group(items,'stock')].sort(([a],[b])=>Number(b==='in_stock')-Number(a==='in_stock'))){
   html+='<em class="tier '+(status==='in_stock'?'':'wait')+'">'+esc(set[0].stockLabel)+' · '+set.length+'</em>';
   const singles=[], brands=[];
   for(const [brand,products] of group(set,'brand')){
    if(products.length===1) singles.push(products[0]);
    else brands.push([brand,products]);
   }
   if(singles.length) brands.push(['Другие бренды',singles]);
   for(const [brand,products] of brands) html+='<h4>'+esc(brand)+'</h4><div class="grid">'+products.map(card).join('')+'</div>';
  }
 }
 $('list').innerHTML=html||'<p>Совпадений нет. Попробуйте другую модель.</p><button class="reset">Сбросить фильтры</button>';
 window.scrollTo(0,0);
}
const extras=['Медная труба','Кронштейны','Дренаж','Ленты и изолента'].filter((s,i)=>!i||unique('brand').includes(s)).map(s=>'<button data-extra="'+s+'">+ '+s+'</button>').join('<br>');
$('extras').innerHTML=extras.replaceAll('<br>','');
let cart=new Map();
try{cart=new Map(JSON.parse(localStorage.previewCart||'[]').filter(([id,q])=>byId.has(id)&&Number.isInteger(q)&&q>0&&q<=999))}catch{}
function basket(review=false){
 let total=0,count=0,html='';
 for(const [id,q] of cart){
  const p=byId.get(id);
  count+=q;
  total+=p.price*q;
  html+='<div class="line">'+esc(p.model)+'<div class="row"><button data-minus="'+esc(id)+'">−</button>'+q+'<button data-add="'+esc(id)+'">+</button><b>'+money(p.price*q)+'</b></div></div>';
 }
 $('items').innerHTML=html||'<p>Добавьте товары из каталога</p>';
 $('sum').textContent=money(total);
 $('count').textContent=count;
 if(review){
  $('inside').innerHTML='<h2>Ваша заявка</h2>'+$('items').innerHTML+'<h2>Итого '+money(total)+'</h2><p>Тестовая версия. Заявка не отправляется.</p><h3>Для монтажа</h3>'+extras;
  dialog.showModal();
 }
}
function details(p){
 const power=window.SPLIT_POWER[p.sku];
 const approx=window.APPROX_INPUT.includes(p.sku);
 const value=i=>power[i]==null?'—':(i>=2&&approx?'≈ ':'')+Number(power[i]).toLocaleString('ru-RU');
 const table=power?'<table><tr><th>кВт</th><th>Охлаждение</th><th>Обогрев</th></tr><tr><td>Производительность</td><td>'+value(0)+'</td><td>'+value(1)+'</td></tr><tr><td>Потребление</td><td>'+value(2)+'</td><td>'+value(3)+'</td></tr></table>':'';
 $('inside').innerHTML=photo(p)+'<p>'+esc(p.brand)+' · '+esc(p.series)+'</p><h2>'+esc(p.model)+'</h2>'+esc(p.descShort)+table+'<p>'+esc((p.benefits||[]).join(' · ')||p.cardBenef)+'</p><div class="row"><strong>'+price(p)+'</strong>'+buy(p)+'</div>';
 dialog.showModal();
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button'), article=e.target.closest('article');
 const d=b?.dataset||{};
 if(d.add||d.minus){
  const id=d.add||d.minus,q=(cart.get(id)||0)+(d.add?1:-1);
  if(q) cart.set(id,Math.min(q,999)); else cart.delete(id);
  try{localStorage.previewCart=JSON.stringify([...cart])}catch{}
  if(dialog.open&&!b.closest('.line')) dialog.close();
  basket(dialog.open);
  if(article){b.textContent='Добавлено ✓';setTimeout(()=>b.textContent='В заявку',1100)}
 }else if(article) details(byId.get(article.dataset.id));
 else if(d.extra||b?.classList.contains('reset')){
  dialog.close();
  $('stock').checked=false;
  for(const k of ['query','category','area','brand','color']) $(k).value='';
  if(d.extra==='Медная труба') $('category').value='truba';
  else if(d.extra){$('category').value='rashod';$('brand').value=d.extra}
  render();
 }
});
$('close').onclick=()=>dialog.close();
$('review').onclick=$('open').onclick=()=>basket(true);
$('toggle').onclick=()=>$('filters').classList.toggle('show');
$('apply').onclick=()=>$('filters').classList.remove('show');
$('filters').onchange=$('query').oninput=render;
$('up').onclick=()=>window.scrollTo({top:0,behavior:'smooth'});
window.onscroll=()=>$('up').hidden=scrollY<500;
render();
basket();
