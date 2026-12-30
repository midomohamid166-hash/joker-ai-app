import json, pathlib, hashlib, shutil
P=pathlib.Path(__file__).resolve().parent
O=P/'output'
O.mkdir(exist_ok=True)
cfg=json.loads((P/'world.json').read_text())
asset=P/'market.svg'
data=asset.read_bytes()
shutil.copyfile(asset,O/'market.svg')
manifest={'gate':1,'world':cfg['name'],'assets':[{'file':'market.svg','source':'game-batch1/gate1/market.svg','origin':'Original project SVG, authored for Joker AI','license':'Project original; no third-party assets','sha256':hashlib.sha256(data).hexdigest()}]}
(O/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2))
sections=[('لوحة أسلوب الرسام',cfg['style']),('دستور العالم',cfg['rules']),('خريطة المرحلة', '\n'.join(str(a)+'–'+str(b)+' '+n for a,b,n in cfg['zones']))]
(O/'world.md').write_text('# '+cfg['name']+'\n\n'+'\n\n'.join('## '+a+'\n'+b for a,b in sections))
import html
body=''.join('<section><h2>'+html.escape(a)+'</h2><p>'+html.escape(b).replace('\n','<br>')+'</p></section>' for a,b in sections)
page='<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{background:#182b49;color:#e1f4f5;font:18px system-ui;margin:0}main{max-width:960px;margin:auto;padding:16px}img{width:100%}section{background:#344f68;padding:16px;margin:12px 0;border-radius:12px}h1,h2{color:#e5b779}a{color:#c2e5e8}</style><main><h1>'+html.escape(cfg['name'])+'</h1><img src="market.svg" alt="لوحة العالم">'+body+'<a href="manifest.json">manifest</a></main></html>'
(O/'index.html').write_text(page)
print('Gate 1 generated:',O)
