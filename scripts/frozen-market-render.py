"""Render original SVG geometry to deterministic WebP, with cinematic light and grain."""
import json, hashlib, io, math, random
from pathlib import Path
import cairosvg
from PIL import Image, ImageEnhance, ImageFilter
root=Path('assets/frozen-market')
items=json.loads((root/'source.json').read_text())
manifest=[]
for a in items:
    name=a['name']
    svg=root/(name.removesuffix('.webp')+'.svg')
    im=Image.open(io.BytesIO(cairosvg.svg2png(url=str(svg)))).convert('RGBA')
    w,h=im.size
    rng=random.Random(9271)
    pix=im.load()
    # Directional cold key light, warm rim and vignette, preserving alpha.
    for y in range(h):
        for x in range(w):
            r,g,b,alpha=pix[x,y]
            if not alpha: continue
            u,v=x/max(1,w-1),y/max(1,h-1)
            key=math.exp(-((u-.35)**2/.16+(v-.18)**2/.22))
            rim=math.exp(-((u-.88)**2/.025+(v-.42)**2/.32))
            vign=1-.26*((u-.5)**2+(v-.5)**2)
            grain=rng.uniform(-2.5,2.5)
            f=(.79+.30*key)*vign
            pix[x,y]=(max(0,min(255,int(r*f+13*rim+grain))),max(0,min(255,int(g*f+23*key+8*rim+grain))),max(0,min(255,int(b*f+30*key+grain))),alpha)
    dest=root/(name if name.endswith('.webp') else name+'.webp')
    im.save(dest,'WEBP',quality=90,method=6)
    data=dest.read_bytes()
    manifest.append(dict(name=dest.name,format='webp',width=w,height=h,license='procedural-original',sha256=hashlib.sha256(data).hexdigest()))
(root/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
for p in root.glob('*.svg'): p.unlink()
(root/'source.json').unlink()
