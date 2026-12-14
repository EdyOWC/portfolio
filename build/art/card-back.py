#!/usr/bin/env python3
"""The back of the deck: his OyS disc on a black field with a green lattice
   and a vivid red frame. Run after changing the logo."""
import numpy as np, cv2, pathlib, math
S = 3
W, H = 120*S, 168*S
BLACK=(10,10,10); GREEN=(44,205,59); RED=(26,24,228); CREAM=(247,250,251)   # BGR
def round_mask(w,h,r):
    m = np.zeros((h,w), np.uint8)
    cv2.rectangle(m,(r,0),(w-1-r,h-1),255,-1); cv2.rectangle(m,(0,r),(w-1,h-1-r),255,-1)
    for (cx,cy) in ((r,r),(w-1-r,r),(r,h-1-r),(w-1-r,h-1-r)): cv2.circle(m,(cx,cy),r,255,-1,cv2.LINE_AA)
    return m

card_mask = round_mask(W,H,9*S)                    # the card itself
pad = 4*S
field = np.zeros((H,W), np.uint8)
field[pad:H-pad, pad:W-pad] = round_mask(W-2*pad, H-2*pad, 6*S)   # the printed face of the back

img = np.zeros((H,W,3), np.uint8); img[:] = BLACK
# a woven lattice, the way a card back is always some repeating thing
step = 11*S
for d in range(-H, W+H, step):
    cv2.line(img,(d,0),(d-H,H),(26,104,38),max(1,S//2),cv2.LINE_AA)
    cv2.line(img,(d,0),(d+H,H),(22,78,30),max(1,S//2),cv2.LINE_AA)
for d in range(-H, W+H, step*3):
    cv2.line(img,(d,0),(d-H,H),(26,30,120),max(1,S//2),cv2.LINE_AA)

def rr(im, x1,y1,x2,y2, r, col, t):
    cv2.rectangle(im,(x1+r,y1),(x2-r,y2),col,t,cv2.LINE_AA)
    cv2.rectangle(im,(x1,y1+r),(x2,y2-r),col,t,cv2.LINE_AA)
    for (cx,cy,a0,a1) in ((x1+r,y1+r,180,270),(x2-r,y1+r,270,360),(x2-r,y2-r,0,90),(x1+r,y2-r,90,180)):
        cv2.ellipse(im,(cx,cy),(r,r),0,a0,a1,col,t,cv2.LINE_AA)

rr(img, 7*S,7*S, W-7*S, H-7*S, 5*S, RED,   max(2,2*S))      # the red frame
rr(img, 11*S,11*S, W-11*S, H-11*S, 4*S, GREEN, max(1,S))    # a green keyline inside it

# his disc, centred
logo = cv2.imread('/mnt/user-data/uploads/67d03c68-image.png', cv2.IMREAD_UNCHANGED)
d = int(W*0.66)
logo = cv2.resize(logo, (d,d), interpolation=cv2.INTER_AREA)
mask = np.zeros((d,d), np.float32)
cv2.circle(mask,(d//2,d//2),d//2-1,1.0,-1,cv2.LINE_AA)
if logo.shape[2]==4:
    mask *= logo[...,3]/255.0
    logo = logo[...,:3]
ox, oy = (W-d)//2, (H-d)//2
roi = img[oy:oy+d, ox:ox+d].astype(np.float32)
img[oy:oy+d, ox:ox+d] = (logo.astype(np.float32)*mask[...,None] + roi*(1-mask[...,None])).astype(np.uint8)
cv2.circle(img,(W//2,H//2), d//2, RED, max(2,int(1.6*S)), cv2.LINE_AA)        # red ring
cv2.circle(img,(W//2,H//2), d//2+int(2.6*S), GREEN, max(1,S), cv2.LINE_AA)    # green ring

# the cream edge every card in this deck has
edge = np.zeros((H,W,3), np.uint8); edge[:] = CREAM
out = np.where(field[...,None] > 0, img, edge)
cv2.imwrite(str(pathlib.Path(__file__).resolve().parents[2]/'static/assets/img/cards/back.png'),
            np.dstack([out, card_mask]))
print('card back written')
