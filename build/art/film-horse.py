"""Muybridge's galloping horse, four plates of the sixteen, set into the frames
   of the strip that runs behind the page. The photographs themselves, cut from
   the sheet and laid in: no drawing of them."""
from PIL import Image, ImageFilter, ImageOps
import numpy as np, os

W, FRAME, N = 1200, 465, 4
H = FRAME * N
HERE = os.path.dirname(__file__)

tile = Image.new('RGBA', (W, H), (0, 0, 0, 0))

# the film runs downward, so a reader meets the plates from the bottom up
order = [4, 3, 2, 1]

for i, n in enumerate(order):
    plate = Image.open(f'{HERE}/plates/horse{n}.png').convert('L')
    plate = ImageOps.autocontrast(plate, cutoff=1)
    w = 330
    h = round(plate.height * w / plate.width)
    plate = plate.resize((w, h), Image.LANCZOS)

    # a soft edge, so the plate sits in the frame instead of being stuck on it
    mask = Image.new('L', (w, h), 255)
    m = np.asarray(mask).copy()
    edge = 18
    ramp = (np.arange(edge) / edge * 255).astype(np.uint8)
    m[:edge, :] = np.minimum(m[:edge, :], ramp[:, None])
    m[-edge:, :] = np.minimum(m[-edge:, :], ramp[::-1, None])
    m[:, :edge] = np.minimum(m[:, :edge], ramp[None, :])
    m[:, -edge:] = np.minimum(m[:, -edge:], ramp[::-1][None, :])
    mask = Image.fromarray(m).filter(ImageFilter.GaussianBlur(3))

    shot = Image.merge('RGBA', (plate, plate, plate, mask))
    x = 215 - w // 2
    y = i * FRAME + (FRAME - h) // 2
    tile.alpha_composite(shot, (x, y))

tile.save(f'{HERE}/../../static/assets/img/film-horse.png')
print('film-horse.png', W, 'x', H, '| plates', order)
