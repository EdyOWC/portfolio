"""The walking figure that stands in the left of every frame, one phase of the
   stride per frame, in the manner of a motion study: six plates, and the film
   plays them as it runs."""
import cairocffi as cairo, math

W, FRAME, N = 1200, 465, 6          # matches the strip's 1600x620, six frames
H = FRAME * N
surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
c = cairo.Context(surf)

CX, SCALE = 215, 1.0                # where he walks, left of the text
INK = (0.13, 0.13, 0.11)

def limb(a, b, w1, w2):
    """a tapered bone, drawn as a rounded quad"""
    (x1, y1), (x2, y2) = a, b
    dx, dy = x2 - x1, y2 - y1
    L = math.hypot(dx, dy) or 1
    nx, ny = -dy / L, dx / L
    c.move_to(x1 + nx * w1, y1 + ny * w1)
    c.line_to(x2 + nx * w2, y2 + ny * w2)
    c.line_to(x2 - nx * w2, y2 - ny * w2)
    c.line_to(x1 - nx * w1, y1 - ny * w1)
    c.close_path(); c.fill()
    for (x, y, w) in ((x1, y1, w1), (x2, y2, w2)):
        c.arc(x, y, w, 0, 2 * math.pi); c.fill()

def pt(x, y, ang, L):
    """a point L away at ang, measured from straight down"""
    return (x + math.sin(ang) * L, y + math.cos(ang) * L)

def figure(phase, base_y):
    """one phase of the stride; base_y is the ground he walks on"""
    t = phase * 2 * math.pi
    bob = 6 * abs(math.cos(t))
    hipx, hipy = CX, base_y - 148 + bob
    shox, shoy = CX + 9, base_y - 246 + bob

    def leg(p, w, alpha):
        c.set_source_rgba(*INK, alpha)
        th = math.radians(27) * math.sin(p)
        kn = math.radians(48) * max(0, math.sin(p + 2.2))
        knee = pt(hipx, hipy, th, 74)
        ankle = pt(knee[0], knee[1], th - kn, 72)
        toe = pt(ankle[0], ankle[1], math.radians(96) + th * .3, 26)
        limb((hipx, hipy), knee, w, w * .78)
        limb(knee, ankle, w * .74, w * .46)
        limb(ankle, toe, w * .44, w * .3)

    def arm(p, w, alpha):
        c.set_source_rgba(*INK, alpha)
        up = math.radians(26) * math.sin(p)
        el = math.radians(34) * max(0, math.sin(p + 1.7)) + math.radians(10)
        elbow = pt(shox, shoy, up, 54)
        hand = pt(elbow[0], elbow[1], up - el, 48)
        limb((shox, shoy), elbow, w, w * .76)
        limb(elbow, hand, w * .7, w * .44)

    leg(t + math.pi, 13, .55)                      # the far leg and arm, held back
    arm(t, 9.5, .55)

    c.set_source_rgba(*INK, .95)                   # the trunk
    c.move_to(shox - 24, shoy)
    c.curve_to(shox + 24, shoy - 4, hipx + 19, hipy - 34, hipx + 18, hipy + 4)
    c.line_to(hipx - 18, hipy + 4)
    c.curve_to(hipx - 20, hipy - 34, shox - 28, shoy + 30, shox - 24, shoy)
    c.close_path(); c.fill()

    c.set_source_rgba(*INK, .95)                   # neck and head
    limb((shox + 2, shoy - 2), (shox + 6, shoy - 20), 9, 9)
    c.save(); c.translate(shox + 8, shoy - 40); c.scale(1, 1.16)
    c.arc(0, 0, 21, 0, 2 * math.pi); c.fill(); c.restore()

    leg(t, 14, .95)                                # the near leg and arm
    arm(t + math.pi, 10.5, .95)

for i in range(N):
    figure(i / N, (i + 1) * FRAME - 72)

surf.write_to_png('static/assets/img/film-walk.png')
print('film-walk.png', W, 'x', H, '| frames', N)
