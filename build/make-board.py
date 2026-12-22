# The wires behind One World City: a few thin traces growing out of each corner,
# after the title slide of the original presentation. Coordinates run from the
# corner inward; each trace ends in an open ring. Nothing touches anything.
import math
from shapely.geometry import LineString, Point
R=8
C={
'tl':[[(18,0),(18,262)],[(30,0),(30,122),(66,212)],[(42,0),(42,74),(84,166)],[(66,0),(82,38),(82,106)],[(78,0),(89,25),(134,68)]],
'bl':[[(18,0),(18,228)],[(30,0),(30,140),(70,232),(70,270)],[(42,0),(42,70),(90,176)],[(74,0),(90,36),(90,104)],[(86,0),(97,24),(140,64)]],
'tr':[[(24,0),(24,118),(56,150),(56,196)],[(40,0),(50,24),(94,66)]],
'br':[[(20,0),(20,44)],[(38,0),(38,58),(20,100),(20,126)],[(66,0),(66,140),(40,168),(40,206)]],
}
for k,T in C.items():
    W,H=170,300; f=lambda p:(W-p[0] if 'r' in k else p[0], H-p[1] if 'b' in k else p[1]); L=[];d='';o=''
    for t in T:
        (ax,ay),(bx,by)=t[-2:]; n=math.hypot(bx-ax,by-ay); e=(bx-(bx-ax)/n*R,by-(by-ay)/n*R)
        d+='M'+'L'.join('%.1f %.1f'%f(p) for p in t[:-1]+[e]); o+='<circle cx="%.1f" cy="%.1f" r="%d"/>'%(*f((bx,by)),R)
        L.append(LineString(t).union(Point(bx,by).buffer(R)))
    print(k,'closest pair',round(min([a.distance(b) for i,a in enumerate(L) for b in L[:i]]),1))
    open(f'static/assets/wires-{k}.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}"><defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2="{H}"><stop offset="0" stop-color="#5FD6D6"/><stop offset="1" stop-color="#4A97DB"/></linearGradient></defs><g fill="none" stroke="url(#g)" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="{d}"/>{o}</g></svg>')
