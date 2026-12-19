"""The furniture of the page: a trail of screws down the right that ends in a
   wrench, and a USB lead down the left that curls a little and is plugged in
   at the top and the bottom of the page."""
import cairocffi as cairo, math, random, os

OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'static', 'assets', 'img')
STEEL   = (0.78, 0.81, 0.78)
STEEL_D = (0.49, 0.53, 0.50)
SHADE   = (0.16, 0.22, 0.17)
CABLE   = (0.11, 0.15, 0.12)

def surface(w, h):
    s = cairo.ImageSurface(cairo.FORMAT_ARGB32, w, h)
    return s, cairo.Context(s)

def steel(c, x, y, w):
    """a brushed-metal fill across the width given"""
    g = cairo.LinearGradient(x, y, x + w, y)
    g.add_color_stop_rgba(0, *STEEL_D, 1)
    g.add_color_stop_rgba(.35, *STEEL, 1)
    g.add_color_stop_rgba(.62, *STEEL, 1)
    g.add_color_stop_rgba(1, *STEEL_D, 1)
    c.set_source(g)

# ---------- the screws, one tile of the trail ----------
SW, SH = 230, 900
s, c = surface(SW, SH)
random.seed(5)
for k in range(3):
    cy = 150 + k * 300
    ang = math.radians((-14, 9, -6)[k])
    c.save(); c.translate(SW / 2, cy); c.rotate(ang)
    L, R = 112, 13                                   # shank length and radius
    steel(c, -R, -40, R * 2)
    c.move_to(-R, -40); c.line_to(R, -40)            # the shank, tapering to a point
    c.line_to(5, L); c.line_to(-5, L); c.close_path(); c.fill()
    c.set_source_rgba(*SHADE, .55)                   # the thread
    for t in range(13):
        y = -32 + t * (L + 24) / 14
        wdt = R - (R - 5) * (y + 40) / (L + 40)
        c.move_to(-wdt, y); c.line_to(wdt, y + 7)
        c.set_line_width(2.6); c.stroke()
    steel(c, -34, -56, 68)                           # the head
    c.rectangle(-34, -56, 68, 20); c.fill()
    c.move_to(-34, -36); c.line_to(34, -36); c.line_to(R + 3, -22); c.line_to(-R - 3, -22)
    c.close_path(); c.fill()
    c.set_source_rgba(*SHADE, .8)                    # the slot
    c.rectangle(-22, -50, 44, 7); c.fill()
    c.restore()
s.write_to_png(f'{OUT}/rig-screws.png'); print('rig-screws.png', SW, SH)

# ---------- the wrench the trail runs into ----------
WW, WH = 250, 620
s, c = surface(WW, WH)
c.save(); c.translate(WW / 2, 48); c.rotate(math.radians(8))

def ring(cy, outer, inner, hexy=False):
    steel(c, -outer, cy - outer, outer * 2)
    c.arc(0, cy, outer, 0, 2 * math.pi); c.fill()
    c.set_operator(cairo.OPERATOR_CLEAR)
    if hexy:
        for i in range(6):
            a0 = i * math.pi / 3
            (c.move_to if i == 0 else c.line_to)(math.cos(a0) * inner, cy + math.sin(a0) * inner)
        c.close_path(); c.fill()
    else:
        c.arc(0, cy, inner, 0, 2 * math.pi); c.fill()
    c.set_operator(cairo.OPERATOR_OVER)

steel(c, -22, 0, 44)                                  # the shaft
c.move_to(-20, 40); c.curve_to(-13, 180, -13, 320, -20, 468)
c.line_to(20, 468); c.curve_to(13, 320, 13, 180, 20, 40)
c.close_path(); c.fill()

steel(c, -52, 0, 104)                                 # the open jaw at the top
c.move_to(-52, 44); c.curve_to(-52, 2, 52, 2, 52, 44)
c.line_to(52, 86); c.curve_to(40, 104, -40, 104, -52, 86)
c.close_path(); c.fill()
c.set_operator(cairo.OPERATOR_CLEAR)                  # the mouth, open to one side
c.move_to(52, 20); c.line_to(6, 34); c.line_to(6, 70); c.line_to(52, 84)
c.close_path(); c.fill()
c.set_operator(cairo.OPERATOR_OVER)

ring(500, 52, 30, hexy=True)                          # the ring at the other end
c.restore()
s.write_to_png(f'{OUT}/rig-wrench.png'); print('rig-wrench.png', WW, WH)

# ---------- the lead, one tile of its curl ----------
CW, CH = 190, 760
s, c = surface(CW, CH)
def cable_path(ctx, amp=30, w=CW):
    ctx.move_to(w / 2, 0)
    steps = 120
    for i in range(1, steps + 1):
        t = i / steps
        x = w / 2 + math.sin(t * 2 * math.pi) * amp
        ctx.line_to(x, t * CH)
c.set_line_width(19); c.set_line_cap(cairo.LINE_CAP_ROUND)
c.set_source_rgba(0, 0, 0, .22); cable_path(c); c.translate(3, 4); c.stroke()
c.identity_matrix()
c.set_source_rgba(*CABLE, 1); c.set_line_width(17); cable_path(c); c.stroke()
c.set_source_rgba(1, 1, 1, .13); c.set_line_width(5)
c.save(); c.translate(-4, 0); cable_path(c); c.stroke(); c.restore()
s.write_to_png(f'{OUT}/rig-cable.png'); print('rig-cable.png', CW, CH)

# ---------- its two ends ----------
def plug(name, flip):
    w, h = 190, 240
    s, c = surface(w, h)
    c.save()
    if flip: c.translate(w, h); c.rotate(math.pi)
    cx = w / 2
    c.set_source_rgba(*CABLE, 1)                     # the lead into the moulding
    c.set_line_width(17); c.set_line_cap(cairo.LINE_CAP_ROUND)
    c.move_to(cx, h); c.line_to(cx, 150); c.stroke()
    c.set_source_rgba(.13, .17, .14, 1)              # the moulding
    c.rectangle(cx - 34, 74, 68, 86); c.fill()
    steel(c, cx - 27, 10, 54)                        # the shell
    c.rectangle(cx - 27, 10, 54, 68); c.fill()
    c.set_source_rgba(*SHADE, .9)                    # the tongue inside it
    c.rectangle(cx - 19, 24, 38, 22); c.fill()
    c.restore()
    s.write_to_png(f'{OUT}/{name}'); print(name, w, h)
plug('rig-plug-top.png', False)
plug('rig-plug-bottom.png', True)
