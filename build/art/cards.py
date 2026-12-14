#!/usr/bin/env python3
"""Draws the playing cards counted in the frame table, one SVG each."""
import pathlib
W,H = 120,168
RED,BLACK,FACE,EDGE = '#D21B29','#17191F','#FBFAF7','#CFC9BE'
SUIT = {
 'S': ('M50 8 C50 26 22 34 22 54 C22 66 32 74 42 74 C47 74 50 71 50 71 C50 71 49 84 42 92 L58 92 C51 84 50 71 50 71 C50 71 53 74 58 74 C68 74 78 66 78 54 C78 34 50 26 50 8 Z', BLACK),
 'H': ('M50 92 C50 92 14 66 14 40 C14 24 26 14 38 14 C45 14 50 20 50 24 C50 20 55 14 62 14 C74 14 86 24 86 40 C86 66 50 92 50 92 Z', RED),
 'D': ('M50 6 L86 50 L50 94 L14 50 Z', RED),
 'C': ('M50 10 C40 10 32 18 32 28 C32 33 34 37 37 40 C33 37 29 36 25 36 C15 36 7 44 7 54 C7 64 15 72 25 72 C34 72 41 66 43 58 C44 70 42 84 34 92 L66 92 C58 84 56 70 57 58 C59 66 66 72 75 72 C85 72 93 64 93 54 C93 44 85 36 75 36 C71 36 67 37 63 40 C66 37 68 33 68 28 C68 18 60 10 50 10 Z', BLACK),
}
LAY = {
 '2':[(.5,.17),(.5,.83)],
 '3':[(.5,.17),(.5,.5),(.5,.83)],
 '4':[(.3,.17),(.7,.17),(.3,.83),(.7,.83)],
 '5':[(.3,.17),(.7,.17),(.5,.5),(.3,.83),(.7,.83)],
 '6':[(.3,.17),(.7,.17),(.3,.5),(.7,.5),(.3,.83),(.7,.83)],
 '7':[(.3,.17),(.7,.17),(.5,.335),(.3,.5),(.7,.5),(.3,.83),(.7,.83)],
 '8':[(.3,.17),(.7,.17),(.5,.335),(.3,.5),(.7,.5),(.5,.665),(.3,.83),(.7,.83)],
 '9':[(.3,.17),(.7,.17),(.3,.39),(.7,.39),(.5,.5),(.3,.61),(.7,.61),(.3,.83),(.7,.83)],
 '10':[(.3,.17),(.7,.17),(.3,.39),(.7,.39),(.5,.28),(.5,.72),(.3,.61),(.7,.61),(.3,.83),(.7,.83)],
}
def pip_px(cx,cy,scale,suit):
    path,col = SUIT[suit]
    return f'<path d="{path}" fill="{col}" transform="translate({cx},{cy}) scale({scale:.3f}) translate(-50,-50)"/>'

def pip(x,y,scale,suit,flip=False):
    path,col = SUIT[suit]
    cx,cy = x*W, y*H
    t = f'translate({cx:.1f},{cy:.1f}) scale({scale:.3f}) translate(-50,-50)'
    if flip: t = f'translate({cx:.1f},{cy:.1f}) rotate(180) scale({scale:.3f}) translate(-50,-50)'
    return f'<path d="{path}" fill="{col}" transform="{t}"/>'

def card(rank, suit):
    col = SUIT[suit][1]
    out=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">',
         f'<rect x="1.2" y="1.2" width="{W-2.4}" height="{H-2.4}" rx="9" fill="{FACE}" stroke="{EDGE}" stroke-width="1.6"/>']
    # the index in two corners, the second one upside down, as on a real card
    for rot in (False, True):
        t = '' if not rot else f' transform="rotate(180 {W/2} {H/2})"'
        x0 = 10 if rank != '10' else 7
        out.append(f'<g{t}><text x="{x0}" y="27" font-family="Georgia, \'Times New Roman\', serif" '
                   f'font-size="22" font-weight="600" fill="{col}">{rank}</text>'
                   + pip_px(x0 + (9 if rank != '10' else 11), 38, 0.19, suit) + '</g>')
    if rank in LAY:
        for i,(x,y) in enumerate(LAY[rank]):
            out.append(pip(x,y,0.30,suit, flip = y>0.52))
    else:   # a court card: its letter, large, with the suit behind it
        out.append(f'<rect x="20" y="30" width="{W-40}" height="{H-60}" rx="5" fill="none" stroke="{EDGE}" stroke-width="1.2"/>')
        out.append(pip(.5,.5,0.74,suit))
        out.append(f'<text x="{W/2}" y="{H/2+16}" text-anchor="middle" font-family="Georgia, \'Times New Roman\', serif" '
                   f'font-size="44" font-weight="700" fill="{FACE}" stroke="{col}" stroke-width="1.1">{rank}</text>')
    out.append('</svg>')
    return '\n'.join(out)

CARDS = ['7S','QD','5C','7C','KD','5S','7D','2D','KH','4S','9D','9S','3S','8C','2C','9H','QS','JC','10C']
d = pathlib.Path(__file__).resolve().parents[2]/'static/assets/img/cards'
d.mkdir(parents=True, exist_ok=True)
for c in CARDS:
    rank, suit = c[:-1], c[-1]
    (d/f'{c}.svg').write_text(card(rank,suit), encoding='utf-8')
print('wrote', len(CARDS), 'cards to', d)
