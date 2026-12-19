"""The page's own background: a strip of film, drawn in the blue the page wears,
   tiling in both directions so it runs down the window on any screen."""
import cairocffi as cairo, math, random

W, H = 420, 660          # one strip, three frames; tiles seamlessly
FRAME = H / 3
random.seed(7)

surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
c = cairo.Context(surf)

def rgb(h, a=1):
    h = h.lstrip('#')
    return tuple(int(h[i:i+2], 16) / 255 for i in (0, 2, 4)) + (a,)

# the film base, a touch darker than the page
c.set_source_rgba(*rgb('#0B9FD8')); c.paint()
# grain in the emulsion
for _ in range(9000):
    x, y = random.random() * W, random.random() * H
    v = random.uniform(-.06, .06)
    c.set_source_rgba(1 if v > 0 else 0, 1 if v > 0 else 0, 1 if v > 0 else 0, abs(v))
    c.rectangle(x, y, 1.4, 1.4); c.fill()

def round_rect(x, y, w, h, r):
    c.new_sub_path()
    c.arc(x + w - r, y + r, r, -math.pi/2, 0)
    c.arc(x + w - r, y + h - r, r, 0, math.pi/2)
    c.arc(x + r, y + h - r, r, math.pi/2, math.pi)
    c.arc(x + r, y + r, r, math.pi, 1.5 * math.pi)
    c.close_path()

# the window of each frame, lighter, with a soft edge
for f in range(3):
    top = f * FRAME
    g = cairo.LinearGradient(0, top, 0, top + FRAME)
    g.add_color_stop_rgba(0, *rgb('#2FC4FF')[:3], .95)
    g.add_color_stop_rgba(.5, *rgb('#14B4F4')[:3], .95)
    g.add_color_stop_rgba(1, *rgb('#2FC4FF')[:3], .95)
    c.set_source(g)
    round_rect(66, top + 16, W - 132, FRAME - 32, 7); c.fill()
    # the line between frames
    c.set_source_rgba(*rgb('#0789BC')[:3], .55)
    c.rectangle(66, top + FRAME - 18, W - 132, 3); c.fill()

# the perforations down both edges
for f in range(3):
    top = f * FRAME
    for k in range(4):
        y = top + 14 + k * (FRAME / 4)
        for x in (20, W - 20 - 26):
            c.set_source_rgba(*rgb('#00BAFC')[:3], 1)
            round_rect(x, y, 26, 19, 5); c.fill()
            c.set_source_rgba(*rgb('#0789BC')[:3], .45)
            c.set_line_width(1.4); round_rect(x, y, 26, 19, 5); c.stroke()

surf.write_to_png('static/assets/img/film-strip.png')
print('static/assets/img/film-strip.png', W, 'x', H)
