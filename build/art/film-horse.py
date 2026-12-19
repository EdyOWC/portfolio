"""Muybridge's galloping horse set into the frames of the strip behind the page.
   Four plates of the sixteen, a quarter of the stride apart and including the
   one where all four hooves are off the ground. The photographs themselves,
   cut from the sheet and lifted off their white field."""
from PIL import Image
import os

W, FRAME, N = 1200, 465, 4
H = FRAME * N
HERE = os.path.dirname(__file__)

# the film runs downward, so the reader meets the plates from the bottom up
order = [14, 10, 6, 2]
LEFT, WIDE = 122, 252          # inside the frame's window, clear of the text

tile = Image.new('RGBA', (W, H), (0, 0, 0, 0))
for i, n in enumerate(order):
    shot = Image.open(f'{HERE}/plates/horse-cut-{n}.png').convert('RGBA')
    h = round(shot.height * WIDE / shot.width)
    shot = shot.resize((WIDE, h), Image.LANCZOS)
    y = i * FRAME + round(FRAME * .62) - h // 2        # standing a little low in the frame
    tile.alpha_composite(shot, (LEFT, y))

tile.save(f'{HERE}/../../static/assets/img/film-horse.png')
print('film-horse.png', W, 'x', H, '| plates', order, '| x', LEFT, 'to', LEFT + WIDE)
