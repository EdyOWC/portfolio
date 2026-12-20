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
SW, SH = 170, 880
s, c = surface(SW, SH)
random.seed(5)
for k in range(3):
    cy = 140 + k * 294
    ang = math.radians((-14, 9, -6)[k])
    c.save(); c.translate(SW / 2, cy); c.rotate(ang)
    L, R = 74, 9                                     # shank length and radius
    steel(c, -R, -26, R * 2)
    c.move_to(-R, -26); c.line_to(R, -26)            # the shank, tapering to a point
    c.line_to(3.5, L); c.line_to(-3.5, L); c.close_path(); c.fill()
    c.set_source_rgba(*SHADE, .55)                   # the thread
    for t in range(11):
        y = -20 + t * (L + 16) / 12
        wdt = R - (R - 3.5) * (y + 26) / (L + 26)
        c.move_to(-wdt, y); c.line_to(wdt, y + 5)
        c.set_line_width(1.8); c.stroke()
    steel(c, -23, -38, 46)                           # the head
    c.rectangle(-23, -38, 46, 13); c.fill()
    c.move_to(-23, -25); c.line_to(23, -25); c.line_to(R + 2, -15); c.line_to(-R - 2, -15)
    c.close_path(); c.fill()
    c.set_source_rgba(*SHADE, .8)                    # the slot
    c.rectangle(-15, -34, 30, 5); c.fill()
    c.restore()
s.write_to_png(f'{OUT}/rig-screws.png'); print('rig-screws.png', SW, SH)

# ---------- the wrench the trail runs into: a plain combination one ----------
WW, WH = 260, 760
s, c = surface(WW, WH)

def chrome(x, w):
    """the look of polished steel across the width given"""
    g = cairo.LinearGradient(x, 0, x + w, 0)
    g.add_color_stop_rgba(0, .46, .50, .48, 1)
    g.add_color_stop_rgba(.2, .88, .91, .90, 1)
    g.add_color_stop_rgba(.5, .66, .71, .68, 1)
    g.add_color_stop_rgba(.78, .92, .94, .93, 1)
    g.add_color_stop_rgba(1, .40, .45, .43, 1)
    c.set_source(g)

c.save(); c.translate(WW / 2, 96); c.rotate(math.radians(5))

# the open end at the top, set at a slight angle as a real one is
chrome(-58, 116)
c.save(); c.rotate(math.radians(-15))
c.move_to(-54, 0); c.curve_to(-54, -66, -34, -86, 0, -86)
c.curve_to(34, -86, 54, -66, 54, 0); c.line_to(-54, 0); c.close_path(); c.fill()
c.set_operator(cairo.OPERATOR_CLEAR)                  # the jaws, cleared out
c.move_to(-25, -92); c.line_to(25, -92); c.line_to(25, -36)
c.curve_to(25, -22, 16, -16, 0, -16); c.curve_to(-16, -16, -25, -22, -25, -36)
c.close_path(); c.fill()
c.set_operator(cairo.OPERATOR_OVER)
c.restore()

chrome(-27, 54)                                       # the shank, waisted
c.move_to(-27, 0); c.curve_to(-20, 120, -19, 330, -22, 470)
c.line_to(22, 470); c.curve_to(19, 330, 20, 120, 27, 0)
c.close_path(); c.fill()
c.set_source_rgba(*SHADE, .18)                        # the marks stamped in it
for y in (236, 254, 272):
    c.rectangle(-11, y, 22, 3); c.fill()

chrome(-56, 112)                                      # the ring end at the foot
c.arc(0, 512, 56, 0, 2 * math.pi); c.fill()
c.set_operator(cairo.OPERATOR_CLEAR)
c.arc(0, 512, 35, 0, 2 * math.pi); c.fill()
c.set_operator(cairo.OPERATOR_OVER)
c.set_source_rgba(*SHADE, .28)
c.set_line_width(2.4); c.arc(0, 512, 36.5, 0, 2 * math.pi); c.stroke()
c.restore()
s.write_to_png(f'{OUT}/rig-wrench.png'); print('rig-wrench.png', WW, WH)

# ---------- the lead, one tile of its curl ----------
CW, CH = 300, 760
s, c = surface(CW, CH)
def cable_path(ctx, amp=26, cx=228):
    """the run of the lead, curling gently; it tiles head to tail"""
    ctx.move_to(cx, 0)
    steps = 140
    for i in range(1, steps + 1):
        t = i / steps
        ctx.line_to(cx + math.sin(t * 2 * math.pi) * amp, t * CH)
c.set_line_width(19); c.set_line_cap(cairo.LINE_CAP_ROUND)
c.set_source_rgba(0, 0, 0, .22); cable_path(c); c.translate(3, 4); c.stroke()
c.identity_matrix()
c.set_source_rgba(*CABLE, 1); c.set_line_width(17); cable_path(c); c.stroke()
c.set_source_rgba(1, 1, 1, .13); c.set_line_width(5)
c.save(); c.translate(-4, 0); cable_path(c); c.stroke(); c.restore()
s.write_to_png(f'{OUT}/rig-cable.png'); print('rig-cable.png', CW, CH)

# ---------- its two ends, curling back rather than running off the page ----------
def plug(name, flip):
    """the lead sweeps round and the connector lies across the turn"""
    w, h = 300, 430
    s, c = surface(w, h)
    c.save()
    if flip: c.translate(w, h); c.rotate(math.pi)

    def curl(ctx):
        ctx.move_to(228, h)                            # up from the run below
        ctx.curve_to(228, 300, 236, 170, 196, 118)     # round the bend
        ctx.curve_to(186, 96, 166, 92, 148, 92)

    c.set_line_cap(cairo.LINE_CAP_ROUND)
    c.set_source_rgba(0, 0, 0, .22); c.set_line_width(19)
    c.save(); c.translate(4, 5); curl(c); c.stroke(); c.restore()
    c.set_source_rgba(*CABLE, 1); c.set_line_width(17); curl(c); c.stroke()
    c.set_source_rgba(1, 1, 1, .15); c.set_line_width(4.5)
    c.save(); c.translate(-3, -3); curl(c); c.stroke(); c.restore()

    def rr(x, y, ww, hh, r):
        c.new_sub_path()
        c.arc(x + ww - r, y + r, r, -math.pi/2, 0)
        c.arc(x + ww - r, y + hh - r, r, 0, math.pi/2)
        c.arc(x + r, y + hh - r, r, math.pi/2, math.pi)
        c.arc(x + r, y + r, r, math.pi, 1.5 * math.pi)
        c.close_path()

    c.save(); c.translate(148, 92); c.rotate(math.radians(-6))
    c.set_source_rgba(0, 0, 0, .2)                     # its shadow
    rr(-124, -22, 128, 50, 14); c.fill()
    c.set_source_rgba(.09, .11, .10, 1)                # one moulded head, closed
    rr(-128, -26, 128, 50, 14); c.fill()
    c.set_source_rgba(1, 1, 1, .10)                    # a soft light along the top
    rr(-120, -20, 112, 13, 6); c.fill()
    c.set_source_rgba(.15, .18, .16, 1)                # the ribs where the lead meets it
    for k in range(4):
        rr(-6 + k * 7, -15 + k, 6, 30 - 2 * k, 3); c.fill()
    c.restore(); c.restore()
    s.write_to_png(f'{OUT}/{name}'); print(name, w, h)

plug('rig-plug-top.png', False)
plug('rig-plug-bottom.png', True)
