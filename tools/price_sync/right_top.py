from pathlib import Path
css = b"""
#scrollTop{left:auto!important;right:max(20px,env(safe-area-inset-right),calc(50% - 546px))}
body:has(.fab.on) #scrollTop{bottom:calc(148px + env(safe-area-inset-bottom))!important}
@media(prefers-reduced-motion:no-preference){
  #scrollTop.on::after{content:"";position:absolute;inset:-2px;border-radius:50%;border:2px solid #2a7fff;pointer-events:none;animation:topRing 10s infinite ease-out}
  @keyframes topRing{0%{opacity:.85;transform:scale(1)}12%,100%{opacity:0;transform:scale(1.46)}}
}
"""
def patch(data):
    assert data.count(b'id="scrollTop"') == 1 and b'@keyframes topRing' not in data
    i=data.rindex(b'</style>',0,data.index(b'</head>'))
    return data[:i]+css+data[i:]

if __name__=='__main__':
    import requests,time
    from tools.price_sync.deploy_file import upload
    def read():
        res=requests.get('https://splithub.ru/',params={'v':time.time()},timeout=25)
        res.raise_for_status()
        return res.content
    old=read()
    new=patch(old)
    folder=Path('tools/price_sync/out/right-top')
    folder.mkdir(exist_ok=True,parents=True)
    backup=folder/'before.html'
    backup.write_bytes(old)
    target=folder/'index.html'
    target.write_bytes(new)
    p=next(x for x in requests.get('https://splithub.ru/products.json',timeout=25).json() if x['stock']=='in_stock')
    assert read()==old
    upload([(target,'index.html')])
    try:
        assert read()==new
        item=dict(id=p['id'],brand=p['brand'],name=p['model'],group=p['group'],price=p['price'],qty=1)
        result=requests.post('https://splithub.ru/send.php',json=dict(name='ТЕСТ кнопки Наверх — не обрабатывать',phone='+70000000000',comment='Техническая проверка, не звонить',items=[item]),timeout=45).json()
        print(result.get('ok'))
        assert result.get('ok') is True
    except Exception:
        upload([(backup,'index.html')])
        raise
