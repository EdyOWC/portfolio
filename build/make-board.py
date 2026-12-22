# Draws the circuit board behind One World City. Every trace keeps a minimum
# clearance from every other trace and via, so nothing touches or crosses.
import random, sys
from shapely.geometry import LineString, Point, box
W,H,GAP,PITCH=460,1200,8.5,11
D=[(0,1),(1,1),(1,0),(1,-1),(0,-1),(-1,-1),(-1,0),(-1,1)]
def master(rnd,start,d):
    p=[start]; k=d; n=rnd.randint(3,6)
    for i in range(n):
        L=rnd.choice([60,90,130,180,240]) if k%2==0 else rnd.choice([40,60,85])
        x,y=p[-1]; s=1 if k%2==0 else .7071
        p.append((x+D[k][0]*L*s,y+D[k][1]*L*s)); 
        k=(k+rnd.choice([-1,1]))%8 if k%2==0 else (rnd.choice([(k-1)%8,(k+1)%8]))
    return LineString(p)
def draw(seed,name):
    rnd=random.Random(seed); done=[]; vias=[]
    def ok(l,v):
        if any(l.distance(o)<GAP for o,_ in done): return False
        if any(l.distance(Point(q))<GAP+3.6 for q in vias): return False
        return all(Point(v).distance(o)>=GAP+3.6 for o,_ in done) and all(Point(v).distance(Point(q))>=GAP+8 for q in vias)
    for t in range(9000):
        side=rnd.choice('LLLTB') if t<6000 else 'F'
        if side=='L': s,d=(-6,rnd.randint(20,H-20)),rnd.choice([2,2,1,3])
        elif side=='T': s,d=(rnd.randint(8,330),-6),0
        elif side=='B': s,d=(rnd.randint(8,330),H+6),4
        else: s,d=(rnd.randint(14,300),rnd.randint(20,H-20)),rnd.choice([0,4,1,3,5,7])
        if side!='F': s=(s[0]-D[d][0]*70,s[1]-D[d][1]*70)   # begin well outside the frame
        m=master(rnd,s,d); n=rnd.randint(3,7) if t<1500 else rnd.randint(1,3); hue=rnd.random()<.5; got=[]
        for i in range(n):
            o=m if i==0 else m.parallel_offset(i*PITCH,'left',join_style=2,mitre_limit=5)
            if o.geom_type!='LineString' or len(o.coords)<2: continue
            c=list(o.coords)
            if Point(c[0]).distance(Point(s))>Point(c[-1]).distance(Point(s)): c=c[::-1]
            # stagger the ends so the vias step back like stairs
            l=LineString(c); cut=l.length-i*17
            if cut<150: continue
            q=[c[0]]; run=0
            for a,b in zip(c,c[1:]):
                e=Point(a).distance(Point(b))
                if run+e>=cut: f=(cut-run)/e; q.append((a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f)); break
                q.append(b); run+=e
            l=LineString(q); v=q[-1]
            if not l.is_simple or not box(10,10,W-14,H-10).contains(Point(v)): continue
            if side!='F' and not box(-160,-160,W-8,H+160).contains(l): continue
            if side!='F' and box(-1,-1,W,H+1).contains(Point(q[0])): continue
            if side=='F' and not box(10,10,W-14,H-10).contains(l): continue
            if not ok(l,v) or (side=='F' and (any(Point(q[0]).distance(o)<GAP+3.6 for o,_ in done) or any(Point(q[0]).distance(Point(z))<GAP+8 for z in vias))): continue
            if any(l.distance(g)<GAP for g in got): continue
            done.append((l,hue)); vias.append(v); got.append(l)
            if side=='F': vias.append(q[0])
        # a bundle of one from the edge looks lost: fine later, not at first
    worst=min(a.distance(b) for i,(a,_) in enumerate(done) for b,_ in done[:i])
    print(name,len(done),'traces, closest pair',round(worst,1))
    T,B='#35C3B8','#4C9BE0'; flip=name=='right'
    out=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}"><defs><linearGradient id="g" x1="{1 if flip else 0}" x2="{0 if flip else 1}" y1="0" y2="0"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="#fff" stop-opacity=".8"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><mask id="m"><rect width="{W}" height="{H}" fill="url(#g)"/></mask></defs><g mask="url(#m)"><g fill="none" stroke-width="1.7" stroke-linejoin="round"'+(f' transform="matrix(-1 0 0 1 {W} 0)"' if flip else '')+'>']
    for h,c in ((True,T),(False,B)):
        d=''.join('M'+'L'.join(f'{x:.1f} {y:.1f}' for x,y in l.coords) for l,k in done if k==h)
        out.append(f'<path stroke="{c}" d="{d}"/>')
        # rings sit over the line ends, filled with the page color
        ends=[]
        for l,k in done:
            if k!=h: continue
            for q in (l.coords[0],l.coords[-1]):
                if q in vias: ends.append(q)
        out.append(f'<g stroke="{c}" fill="#17384E">'+''.join(f'<circle cx="{x:.1f}" cy="{y:.1f}" r="3.6"/>' for x,y in ends)+'</g>')
    out.append('</g></g></svg>'); open(f'static/assets/board-{name}.svg','w').write(''.join(out))
draw(int(sys.argv[1]),'left'); draw(int(sys.argv[2]),'right')
