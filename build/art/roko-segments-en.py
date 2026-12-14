#!/usr/bin/env python3
"""Draws the English twin of the hand-made segments chart on the Roko diary.
   Run it after changing a label: python3 build/art/roko-segments-en.py"""
import math, pathlib
INK='#F2EFE9'; DIM='#A8AEBA'; MARK='#FF3D6E'; PAPER='#0E0F13'
FONT="Spectral, Georgia, 'Times New Roman', serif"
W,H=520,690
labels={'credits':'Credits','p1':'Part 1','card':'The card','knife':'The knife','p3':'Part 3',
        'money':'Money','instr':'Instructions','photo':'The photograph','fail':'Failure',
        'succ':'Success','map':'The map'}
pos={'credits':(260,50),'p1':(260,132),'card':(135,214),'knife':(385,214),'p3':(260,296),
     'money':(260,374),'instr':(140,456),'photo':(375,456),'fail':(78,540),'succ':(210,540),'map':(390,540)}
boxes={k:(x,y,max(84,9.6*len(labels[k])+28),30) for k,(x,y) in pos.items()}
p=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img" aria-label="The segments chart, in English">',
   f'<style>text{{font-family:{FONT};fill:{INK}}} .n{{font-size:15px}} .e{{font-size:12.5px;fill:{DIM}}} .t{{font-size:15px;letter-spacing:.09em}}</style>']
def star(x,y,r=6):
    return ''.join(f'<line x1="{x-r*math.cos(math.radians(a)):.1f}" y1="{y-r*math.sin(math.radians(a)):.1f}" x2="{x+r*math.cos(math.radians(a)):.1f}" y2="{y+r*math.sin(math.radians(a)):.1f}" stroke="{MARK}" stroke-width="1.4" stroke-linecap="round"/>' for a in (90,30,150))
def dot(x,y,r=3.4): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{MARK}"/>'
def hashm(x,y,s=4.8):
    o=[]
    for d in (-s*0.45, s*0.45):
        o.append(f'<line x1="{x+d-1.1:.1f}" y1="{y-s:.1f}" x2="{x+d+1.1:.1f}" y2="{y+s:.1f}" stroke="{MARK}" stroke-width="1.3" stroke-linecap="round"/>')
        o.append(f'<line x1="{x-s:.1f}" y1="{y+d:.1f}" x2="{x+s:.1f}" y2="{y+d:.1f}" stroke="{MARK}" stroke-width="1.3" stroke-linecap="round"/>')
    return ''.join(o)
G={'*':star,'.':dot,'#':hashm}
p.append('<text class="t" x="260" y="24" text-anchor="middle">SEGMENTS CHART</text>')
p.append(f'<line x1="120" y1="33" x2="400" y2="33" stroke="{DIM}" stroke-width="1" opacity=".6"/>')
def edge(a,b,marks=(),label=None,side=1):
    ax,ay,aw,ah=boxes[a]; bx,by,bw,bh=boxes[b]
    x1,y1=ax,ay+ah/2; x2,y2=bx,by-bh/2
    p.append(f'<path d="M{x1} {y1} L{x2} {y2}" stroke="{INK}" stroke-width="1.2" fill="none" opacity=".7"/>')
    mx,my=(x1+x2)/2,(y1+y2)/2; cx=mx+11*side
    for i,m in enumerate(marks): p.append(G[m](cx+(i*14+6)*side, my))
    if label:
        lx=cx+(len(marks)*14+9)*side
        p.append(f'<text class="e" x="{lx:.0f}" y="{my+4:.0f}" text-anchor="{"start" if side>0 else "end"}">{label}</text>')
edge('credits','p1',('*',),'80 to 20')
edge('p1','card',('.',),None,-1); edge('p1','knife',('.',))
edge('card','p3'); edge('knife','p3')
edge('p3','money',('#',))
edge('money','instr',('.',),None,-1); edge('money','photo',('.',))
edge('instr','fail',('#',),None,-1); edge('instr','succ',('#',))
edge('photo','map',('*','#'),'20 to 0',-1)
p.append(f'<path d="M210 555 L210 574" stroke="{INK}" stroke-width="1.2" opacity=".7"/>')
p.append(star(140,590)); p.append(f'<text class="e" x="154" y="594">20 to 80, back to the beginning</text>')
p.append(f'<line x1="30" y1="616" x2="490" y2="616" stroke="{DIM}" stroke-width="1" opacity=".45"/>')
for i,(g,txt) in enumerate((('*','a change in volume'),('.','a choice made as a bar fills'),('#','a choice made by holding the gaze'))):
    y=640+i*22
    p.append(G[g](40,y)); p.append(f'<text class="e" x="56" y="{y+4}">{txt}</text>')
for k,(cx,cy,w,h) in boxes.items():
    p.append(f'<rect x="{cx-w/2}" y="{cy-h/2}" width="{w}" height="{h}" rx="3" fill="{PAPER}" stroke="{INK}" stroke-width="1.2" opacity=".95"/>')
    p.append(f'<text class="n" x="{cx}" y="{cy+5}" text-anchor="middle">{labels[k]}</text>')
p.append('</svg>')
out=pathlib.Path(__file__).resolve().parents[2]/'static/assets/img/roko-segments-en.svg'
out.write_text('\n'.join(p), encoding='utf-8')
print('wrote', out)
