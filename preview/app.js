const wide=id=>document.getElementById(id);
const wideNav=wide('main-nav');
new ResizeObserver(()=>document.documentElement.style.setProperty('--navHeight',wideNav.offsetHeight+'px')).observe(wideNav);
function jumpWide(){
 const y=wide('catalog').getBoundingClientRect().top+scrollY-wideNav.offsetHeight-wide('lookup').offsetHeight;
 window.scrollTo({top:y,behavior:'instant'});
}
function toggleWide(force){
 const el=wide('selector');
 el.classList.toggle('show',force===undefined?!el.classList.contains('show'):force);
}
function wideOptions(){
 for(const [id,key] of [['area','area'],['maker','brand']]){
  const el=wide(id), selected=el.value;
  el.length=1;
  const values=[...new Set(PRODUCTS.filter(productVisible).map(p=>p[key]).filter(Boolean))];
  values.sort(key==='area'?(a,b)=>a-b:undefined);
  for(const v of values) el.add(new Option(key==='area'?'До '+v+' м²':v,v));
  el.value=selected;
 }
}
function widePredicate(){
 const [kind,size,area,brand,color,query]=['kind','size','area','maker','shade','modelSearch'].map(id=>wide(id).value);
 const stock=wide('available').checked;
 const norm=s=>s.toLowerCase().replace(/[^а-яёa-z0-9]/g,'');
 const terms=query.split(/\s+/).map(norm).filter(Boolean);
 const range={'79':[1,10],'12':[11,14],'18':[15,21],'2436':[22,99]}[size];
 return p=>productVisible(p)&&(!stock||p.stock==='in_stock')&&(!kind||FILTER_MAP[kind].test(p))&&
  (!range||btuIn(p,...range))&&(!area||String(p.area)===area)&&(!brand||brand===p.brand)&&(!color||color===p.color)&&
  terms.every(term=>norm([p.model,p.brand,p.series,p.sku].join(' ')).includes(term));
}
function resetWide(){
 for(const id of ['kind','size','area','maker','shade','modelSearch']) wide(id).value='';
 wide('available').checked=false;
 toggleWide(false);
 goFilter(null);
}
function updateWide(){
 renderAll(); revealCatalogCards(); jumpWide();
}
wide('selector').onchange=()=>{
 currentFilter=null;
 wide('filter-bar').style.display='none';
 wide('btn-reset').style.display='none';
 document.querySelectorAll('.qbtn-filter.active').forEach(el=>el.classList.remove('active'));
 updateWide();
};
wide('modelSearch').oninput=updateWide;
function summaryWide(){
 try {localStorage.previewCart=JSON.stringify(cart.map(p=>[p.id,p.qty]))} catch {}
 const box=wide('selection');
 box.replaceChildren();
 if(!cart.length) box.textContent='Добавьте товары из каталога';
 for(const item of cart){
  const line=document.createElement('div');
  line.className='between';
  const adjust=d=>{
   const button=document.createElement('button');
   button.textContent=d>0?'+':'−';
   button.onclick=()=>chQty(item.id,d);
   return button;
  };
  line.append(adjust(-1),String(item.qty),adjust(1),(item.price*item.qty).toLocaleString('ru-RU')+' ₽');
  box.append(item.name,line);
 }
 wide('subtotal').textContent=cart.reduce((sum,p)=>sum+p.price*p.qty,0).toLocaleString('ru-RU')+' ₽';
}

window.addEventListener('DOMContentLoaded',()=>{
const cookieNotice=wide('shCookieBar');
if(cookieNotice) new ResizeObserver(()=>document.documentElement.style.setProperty('--cookieHeight',cookieNotice.offsetHeight+'px')).observe(cookieNotice);

});

function restoreWideCart(){
 try {
  for(const [id,qty] of JSON.parse(localStorage.previewCart||'[]')){
   const p=findVisibleProduct(id);
   if(p && Number.isInteger(qty) && qty>0 && qty<=999 && p.stock!=='out'){
    cart.push({id:p.id,name:p.model,brand:p.brand,price:p.price,brandCode:p.brandCode,group:p.group,qty});
   }
  }
 } catch {}
}
function reconcileWideCart(){
 cart=cart.flatMap(item=>{
  const p=findVisibleProduct(item.id);
  return p && p.stock!=='out' ? [{...item,name:p.model,brand:p.brand,price:p.price,group:p.group}] : [];
 });
 syncFab();
}
