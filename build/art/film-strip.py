"""One strip of film, in grey, to run down the back of the page."""
import cairocffi as cairo, math, random

W, H = 1600, 620         # one frame per tile, as wide as the window; tiles top to bottom
FRAME = H
random.seed(11)

surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
c = cairo.Context(surf)

def rgb(h, a=1):
    h = h.lstrip('#')
    return tuple(int(h[i:i+2], 16) / 255 for i in (0, 2, 4)) + (a,)

c.set_source_rgba(*rgb('#8A8B86')); c.paint()          # the film base
for _ in range(26000):                                  # grain in the emulsion
    x, y = random.random() * W, random.random() * H
    v = random.uniform(-.07, .07)
    t = 1 if v > 0 else 0
    c.set_source_rgba(t, t, t, abs(v))
    c.rectangle(x, y, 1.4, 1.4); c.fill()

def round_rect(x, y, w, h, r):
    c.new_sub_path()
    c.arc(x + w - r, y + r, r, -math.pi/2, 0)
    c.arc(x + w - r, y + h - r, r, 0, math.pi/2)
    c.arc(x + r, y + h - r, r, math.pi/2, math.pi)
    c.arc(x + r, y + r, r, math.pi, 1.5 * math.pi)
    c.close_path()

for f in range(1):                                      # the window of each frame
    top = f * FRAME
    g = cairo.LinearGradient(0, top, 0, top + FRAME)
    g.add_color_stop_rgba(0, *rgb('#C9CAC5')[:3], .96)
    g.add_color_stop_rgba(.5, *rgb('#BCBDB8')[:3], .96)
    g.add_color_stop_rgba(1, *rgb('#C9CAC5')[:3], .96)
    c.set_source(g)
    round_rect(132, top + 24, W - 264, FRAME - 48, 10); c.fill()
    c.set_source_rgba(*rgb('#6F706B')[:3], .5)          # the line between frames
    c.rectangle(132, top + FRAME - 26, W - 264, 3); c.fill()

for f in range(1):                                      # the perforations
    top = f * FRAME
    for k in range(5):
        y = top + 18 + k * (FRAME / 5)
        for x in (42, W - 42 - 34):
            c.set_source_rgba(*rgb('#E4E4E0')[:3], 1)
            round_rect(x, y, 34, 24, 6); c.fill()
            c.set_source_rgba(*rgb('#70716C')[:3], .42)
            c.set_line_width(1.5); round_rect(x, y, 34, 24, 6); c.stroke()

surf.write_to_png('static/assets/img/film-strip.png')
print('film-strip.png', W, 'x', H)
