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

# ---------- the wrench the trail runs into: an adjustable one ----------
WW, WH = 260, 760
s, c = surface(WW, WH)

def chrome(x, w):
    """the look of polished steel across the width given"""
    g = cairo.LinearGradient(x, 0, x + w, 0)
    g.add_color_stop_rgba(0, .46, .50, .48, 1)
    g.add_color_stop_rgba(.18, .86, .89, .88, 1)
    g.add_color_stop_rgba(.42, .62, .67, .65, 1)
    g.add_color_stop_rgba(.58, .93, .95, .94, 1)
    g.add_color_stop_rgba(.84, .55, .60, .58, 1)
    g.add_color_stop_rgba(1, .38, .43, .41, 1)
    c.set_source(g)

def rrect(x, y, w, h, r):
    c.new_sub_path()
    c.arc(x + w - r, y + r, r, -math.pi/2, 0)
    c.arc(x + w - r, y + h - r, r, 0, math.pi/2)
    c.arc(x + r, y + h - r, r, math.pi/2, math.pi)
    c.arc(x + r, y + r, r, math.pi, 1.5 * math.pi)
    c.close_path()

c.save(); c.translate(WW / 2, 118); c.rotate(math.radians(6))

# the head is one flat slab, with the mouth cut out of its top edge
chrome(-62, 124)
c.move_to(-62, 130)
c.line_to(-62, -74); c.curve_to(-62, -104, -52, -112, -34, -112)
c.line_to(-30, -112); c.line_to(-30, 6); c.line_to(22, 6); c.line_to(22, -92)
c.curve_to(22, -98, 30, -100, 40, -100)
c.curve_to(56, -100, 62, -92, 62, -74)
c.line_to(62, 130); c.close_path(); c.fill()

c.set_operator(cairo.OPERATOR_CLEAR)                  # the mouth is open, not shaded
c.move_to(-30, -112); c.line_to(22, -112); c.line_to(22, 2); c.line_to(-30, 2); c.close_path(); c.fill()
c.set_operator(cairo.OPERATOR_OVER)
c.set_source_rgba(*SHADE, .3)                         # the seam the jaw slides in
c.set_line_width(2.2); c.move_to(22, 8); c.line_to(22, -88); c.stroke()
c.set_source_rgba(1, 1, 1, .22)                       # a light along the top of the slab
c.set_line_width(3); c.move_to(-56, -96); c.line_to(-36, -108); c.stroke()

c.set_source_rgba(.22, .26, .24, .9)                  # the worm, knurled, in its slot
rrect(-28, 74, 58, 58, 8); c.fill()
for i in range(14):
    t = i / 13
    g = .55 + .35 * math.sin(t * math.pi)
    c.set_source_rgba(g, g + .03, g, 1)
    c.rectangle(-26 + t * 54, 78, 3.4, 50); c.fill()
c.set_source_rgba(*SHADE, .5)
c.set_line_width(2.4); rrect(-28, 74, 58, 58, 8); c.stroke()

chrome(-19, 38)                                       # the handle, tapering
c.move_to(-19, 146); c.curve_to(-15, 300, -14, 420, -17, 560)
c.line_to(17, 560); c.curve_to(14, 420, 15, 300, 19, 146)
c.close_path(); c.fill()
c.set_source_rgba(*SHADE, .22)                        # the marks stamped in it
for y in (250, 268, 286):
    c.rectangle(-9, y, 18, 3); c.fill()
chrome(-26, 52)                                       # the eye at the end
c.arc(0, 584, 26, 0, 2 * math.pi); c.fill()
c.set_operator(cairo.OPERATOR_CLEAR)
c.arc(0, 584, 11, 0, 2 * math.pi); c.fill()
c.set_operator(cairo.OPERATOR_OVER)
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
    c.set_source_rgba(.07, .09, .08, 1)                # the moulded body
    rr(-84, -27, 86, 54, 9); c.fill()
    c.set_source_rgba(1, 1, 1, .12)                    # a highlight along it
    rr(-79, -22, 76, 12, 5); c.fill()
    c.set_source_rgba(.1, .12, .11, 1)                 # the strain relief, ribbed
    for k in range(5):
        rr(2 + k * 7, -16 + k, 6, 32 - 2 * k, 3); c.fill()
    g = cairo.LinearGradient(0, -20, 0, 20)            # the shell of the connector
    g.add_color_stop_rgba(0, .88, .90, .89, 1)
    g.add_color_stop_rgba(.5, .62, .66, .64, 1)
    g.add_color_stop_rgba(1, .80, .83, .81, 1)
    c.set_source(g); rr(-130, -20, 48, 40, 3); c.fill()
    c.set_source_rgba(.26, .29, .27, 1)                # the tongue inside it
    c.rectangle(-126, -12, 33, 24); c.fill()
    c.set_source_rgba(.86, .76, .33, 1)                # and its contacts
    for k in range(4):
        c.rectangle(-122 + k * 7.5, -7, 4, 14); c.fill()
    c.restore(); c.restore()
    s.write_to_png(f'{OUT}/{name}'); print(name, w, h)

plug('rig-plug-top.png', False)
plug('rig-plug-bottom.png', True)
