# The pictures that appear when a page is shared (1200x630) and the site's icons.
# Run after changing a cover:  python3 build/make-share.py
import json,os,subprocess
from PIL import Image,ImageFilter,ImageOps,ImageEnhance
R='static/'; O=R+'assets/share/'; os.makedirs(O,exist_ok=True)
d=json.load(open('content.json')); W,H=1200,630
def load(p):
    if p.endswith(('.mp4','.webm')):
        subprocess.run(['ffmpeg','-v','error','-y','-i',p,'-frames:v','1','/tmp/_f.png'],check=True); p='/tmp/_f.png'
    im=ImageOps.exif_transpose(Image.open(p)); im.seek(0) if getattr(im,'n_frames',1)>1 else 0
    im=im.convert('RGBA'); bg=Image.new('RGBA',im.size,(16,18,22,255)); bg.alpha_composite(im); return bg.convert('RGB')
for p in d['pages']:
    if p.get('shareFrom')=='default': continue
    src=R+(p.get('shareFrom') or p.get('cover') or '')
    if not os.path.isfile(src): print('no cover',p['slug']); continue
    if p.get('shareFrom')=='default': continue
    im=load(src); a=im.width/im.height
    if 1.3<=a<=2.6: out=ImageOps.fit(im,(W,H),Image.LANCZOS,centering=(.5,.4))
    else:   # tall or very wide: the whole picture, over its own blurred colors
        out=ImageEnhance.Brightness(ImageOps.fit(im,(W,H)).filter(ImageFilter.GaussianBlur(40))).enhance(.45)
        if sum(im.resize((1,1)).crop((0,0,1,1)).getpixel((0,0)))<90 and max(im.crop((im.width-6,0,im.width,im.height)).resize((1,1)).getpixel((0,0)))<12: out=Image.new('RGB',(W,H),(0,0,0))
        f=ImageOps.contain(im,(W,H),Image.LANCZOS); out.paste(f,((W-f.width)//2,(H-f.height)//2))
    out.save(O+p['slug']+'.jpg',quality=84,optimize=True,progressive=True)
