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

def edge(alpha=.34):
    c.set_source_rgba(*SHADE, alpha); c.set_line_width(2.2); c.stroke()

c.save(); c.translate(WW / 2, 104); c.rotate(math.radians(4))

# the open end, set at the angle a real one is cut to
c.save(); c.rotate(math.radians(-15))
def head_path():
    c.move_to(-52, 16)
    c.curve_to(-56, -40, -38, -84, 0, -84)
    c.curve_to(38, -84, 56, -40, 52, 16)
    c.curve_to(40, 34, -40, 34, -52, 16); c.close_path()
chrome(-56, 112); head_path(); c.fill()
head_path(); edge(.3)
c.set_operator(cairo.OPERATOR_CLEAR)                  # the jaws
c.move_to(-24, -96); c.line_to(24, -96); c.line_to(24, -34)
c.curve_to(24, -20, 15, -14, 0, -14); c.curve_to(-15, -14, -24, -20, -24, -34)
c.close_path(); c.fill()
c.set_operator(cairo.OPERATOR_OVER)
c.set_source_rgba(*SHADE, .3)                         # the inner wall of the jaws
c.set_line_width(2); c.move_to(-24, -74); c.line_to(-24, -34)
c.curve_to(-24, -20, -15, -14, 0, -14); c.curve_to(15, -14, 24, -20, 24, -34)
c.line_to(24, -74); c.stroke()
c.set_source_rgba(1, 1, 1, .3)                        # a light along the top of the head
c.set_line_width(4); c.move_to(-40, -56); c.curve_to(-26, -76, 16, -78, 34, -62); c.stroke()
c.restore()

def shank_path():                                     # the shank, waisted and bevelled
    c.move_to(-30, 6); c.curve_to(-22, 110, -20, 330, -21, 452)
    c.curve_to(-21, 470, 21, 470, 21, 452)
    c.curve_to(20, 330, 22, 110, 30, 6); c.close_path()
chrome(-30, 60); shank_path(); c.fill()
shank_path(); edge(.26)
c.set_source_rgba(1, 1, 1, .2)                        # the bevel down its face
c.set_line_width(3.4); c.move_to(-12, 40); c.curve_to(-7, 180, -7, 330, -8, 440); c.stroke()
c.set_source_rgba(*SHADE, .16)                        # the marks stamped in it
for y in (238, 256, 274):
    c.rectangle(-11, y, 22, 3); c.fill()

chrome(-21, 42)                                       # a plain rounded tip
c.arc(0, 452, 21, 0, 2 * math.pi); c.fill()
c.arc(0, 452, 21, 0, 2 * math.pi); edge(.22)
c.restore()
s.write_to_png(f'{OUT}/rig-wrench.png'); print('rig-wrench.png', WW, WH)

# ---------- a plain screwdriver beside it ----------
DW, DH = 170, 640
s, c = surface(DW, DH)
c.save(); c.translate(DW / 2, 0); c.rotate(math.radians(-3)); c.translate(0, 26)

def chrome2(x, w):
    g = cairo.LinearGradient(x, 0, x + w, 0)
    g.add_color_stop_rgba(0, .44, .48, .46, 1)
    g.add_color_stop_rgba(.22, .88, .91, .90, 1)
    g.add_color_stop_rgba(.55, .64, .69, .66, 1)
    g.add_color_stop_rgba(.82, .90, .92, .91, 1)
    g.add_color_stop_rgba(1, .38, .43, .41, 1)
    c.set_source(g)

g = cairo.LinearGradient(-46, 0, 46, 0)               # the handle, moulded dark
g.add_color_stop_rgba(0, .07, .10, .08, 1)
g.add_color_stop_rgba(.3, .20, .25, .21, 1)
g.add_color_stop_rgba(.62, .12, .16, .13, 1)
g.add_color_stop_rgba(1, .05, .07, .06, 1)
c.set_source(g)
c.move_to(-40, 36); c.curve_to(-40, 2, -28, -14, 0, -14)
c.curve_to(28, -14, 40, 2, 40, 36)
c.curve_to(44, 150, 40, 210, 30, 238)
c.line_to(-30, 238); c.curve_to(-40, 210, -44, 150, -40, 36); c.close_path(); c.fill()
c.set_source_rgba(0, 0, 0, .5)                        # its flutes
for k in range(5):
    x = -30 + k * 15
    c.set_line_width(5); c.move_to(x, 10); c.curve_to(x + 2, 120, x + 1, 190, x, 232); c.stroke()
c.set_source_rgba(1, 1, 1, .1)
c.set_line_width(3); c.move_to(-22, 6); c.curve_to(-20, 120, -21, 190, -22, 230); c.stroke()

chrome2(-20, 40)                                      # the ferrule
c.rectangle(-20, 236, 40, 22); c.fill()
chrome2(-11, 22)                                      # the shaft
c.rectangle(-11, 252, 22, 272); c.fill()
c.set_source_rgba(*SHADE, .3)
c.set_line_width(2); c.rectangle(-11, 252, 22, 272); c.stroke()
chrome2(-15, 30)                                      # ground to a flat blade
c.move_to(-11, 506); c.line_to(11, 506)
c.line_to(15, 556); c.line_to(15, 584); c.line_to(-15, 584)
c.line_to(-15, 556); c.close_path(); c.fill()
c.set_source_rgba(*SHADE, .34)                        # the two ground faces
c.set_line_width(1.8)
c.move_to(-11, 506); c.line_to(-15, 556); c.line_to(-15, 584)
c.line_to(15, 584); c.line_to(15, 556); c.line_to(11, 506); c.stroke()
c.set_source_rgba(1, 1, 1, .22)
c.set_line_width(3); c.move_to(-4, 516); c.line_to(-6, 580); c.stroke()
c.set_source_rgba(*SHADE, .45)                        # the squared-off end
c.rectangle(-15, 580, 30, 4); c.fill()
c.restore()
s.write_to_png(f'{OUT}/rig-driver.png'); print('rig-driver.png', DW, DH)

# ---------- the lead, one tile of its curl; the page fits a whole number of them ----------
CW, CH = 300, 760
s, c = surface(CW, CH)
def cable_path(ctx, amp=44, cx=228):
    ctx.move_to(cx, 0)
    steps = 300
    for i in range(1, steps + 1):
        t = i / steps
        ctx.line_to(cx + math.sin(t * 2 * math.pi) * amp, t * CH)
c.set_line_cap(cairo.LINE_CAP_ROUND)
c.set_source_rgba(0, 0, 0, .22); c.set_line_width(19)
c.save(); c.translate(3, 2); cable_path(c); c.stroke(); c.restore()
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
    if flip: c.translate(0, h); c.scale(1, -1)

    def curl(ctx):
        ctx.move_to(228, h)                            # up from the run below
        ctx.curve_to(228, 300, 236, 170, 196, 118)     # round the bend
        ctx.curve_to(186, 96, 166, 92, 148, 92)

    c.set_line_cap(cairo.LINE_CAP_ROUND)
    c.set_source_rgba(0, 0, 0, .22); c.set_line_width(19)
    c.save(); c.translate(4, 5); curl(c); c.stroke(); c.restore()
    c.set_source_rgba(*CABLE, 1); c.set_line_width(17); curl(c); c.stroke()
    c.set_source_rgba(1, 1, 1, .13); c.set_line_width(5)
    c.save(); c.translate(-4, 0); curl(c); c.stroke(); c.restore()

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
