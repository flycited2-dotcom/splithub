"""Run from /opt/splithub-preview with a clean git archive under src/."""
from pathlib import Path
import re, json, shutil
src=Path('src')
ui=src/'preview'
public=Path('public')
backend=Path('backend')
def read(path):
    return path.read_text(encoding='utf-8-sig')
def save(path,data):
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(data,encoding='utf8')
def replace(s,a,b):
    assert s.count(a)==1,a
    return s.replace(a,b)
page=read(src/'index.html')
assert page==read(Path('live.html'))
page=re.sub('<!-- Yandex.Metrika counter -->.*?<!-- /Yandex.Metrika counter -->','',page,flags=re.S)
page=page.replace('href="/','target="_blank" rel="noopener" href="https://splithub.ru/')
page=replace(page,'</head>','<link rel="stylesheet" href="/style.css"></head>')
page=page.replace("Заявка отправлена! Менеджер перезвонит","Тестовая заявка сохранена. Менеджеру не отправляется.")
page=page.replace("Мы используем cookie и Яндекс.Метрику для аналитики и улучшения сайта.","В тестовой версии cookie нужны для работы личного кабинета.")
start=page.index('<section id="hero">')
end=page.index('</section>',page.index('<section id="catalog"'))+10
page=page[:start]+read(ui/'layout.html').replace('<!-- storefront -->',page[start:end])+page[end:]
page=replace(page,'<script src="products.js"></script>','<script src="products.js"></script><script src="app.js"></script>')
page=replace(page,'api/admin.php?action=products_overrides_public','overrides.json')
page=replace(page,'rebuildProductsFromAdmin();','rebuildProductsFromAdmin(); wideOptions(); reconcileWideCart();')
page=replace(page,'var list = PRODUCTS.filter(productVisible);','var list = PRODUCTS.filter(widePredicate());')
page=replace(page,'function syncFab() {','function syncFab() { summaryWide();')
page=replace(page,'function goFilter(fkey) {',"""function goFilter(fkey) {
  wide('kind').value=wide('size').value='';
  if (!fkey) {
    for(const id of ['maker','area','shade','modelSearch']) wide(id).value='';
    wide('available').checked=false;
  }""")
page=replace(page,'top - (nav ? nav.offsetHeight : 0)','top - wide("lookup").offsetHeight - (nav ? nav.offsetHeight : 0)')
page=replace(page,"showAuthForm('resetCode');","showAuthForm('resetCode'); if(d.preview_code) alert('Тестовый код без отправки письма: '+d.preview_code);")
page=replace(page,'var cart = [];','var cart = []; wideOptions(); restoreWideCart();')
save(backend/'index.php','<?php require __DIR__."/bootstrap.php"; readfile(__DIR__."/page.html");')
save(backend/'page.html',page)
save(backend/'bootstrap.php',read(ui/'bootstrap.php'))
for f in ['style.css','app.js']:
    save(public/f,read(ui/f))
for f in ['send.php','api/auth.php','db/init.php','api/lib/catalog.php','api/lib/app_config.php','api/lib/password_reset.php','api/img.php']:
    s=read(src/f)
    if f in ['send.php','api/auth.php']:
        s=replace(s,'<?php',"<?php\nrequire '/opt/splithub-preview/backend/bootstrap.php';")
    s=s.replace("sys_get_temp_dir() . '/splithub_sess'","session_save_path()")
    if f=='send.php':
        s=replace(s,'sendTg(BOT_TOKEN, CHAT_ID, $tgMsg);','[];')
        s=replace(s,'@mail(EMAIL_TO, $emailSubj, $emailHtml, $headers);','false;')
    if f=='api/lib/password_reset.php':
        s=replace(s,'pr_sendResetEmail($user[\'email\'], $code);','')
        s=replace(s,"['state' => 'sent',","['state' => 'sent', 'preview_code' => $code,")
    if f=='api/img.php':
        s=s.replace('dirname(__DIR__)',"'/opt/splithub-preview/public'")
    save(backend/f,s)
save(Path('private/config.php'),"<?php const BOT_TOKEN='', CHAT_ID='', EMAIL_TO='';")
products=read(public/'products.js').split('=',1)[1].strip().rstrip(';')
save(backend/'products.json',json.dumps(json.loads(products),ensure_ascii=False))
save(public/'pricelist.js',read(Path('pricelist.js')).replace("const PRICE_SITE = 'https://splithub.ru';","const PRICE_SITE = location.origin;"))
assert json.loads(read(public/'overrides.json'))['ok']

