#!/usr/bin/env python3
"""Renders the popcorn kernels that settle on the pictures in the cinema diary.
   Shape is a cluster of lobes; shading is a real light on a height field."""
import numpy as np, cv2, pathlib
S, OUT = 4, 112                     # supersample, final size
def kernel(seed):
    rng = np.random.default_rng(seed)
    N = OUT * S
    y, x = np.mgrid[0:N, 0:N].astype(np.float32)
    cx = cy = N / 2.0
    lobes = []
    n = rng.integers(5, 7)
    for i in range(n):
        a = (i / n) * 2 * np.pi + rng.normal(0, .35)
        d = (0.16 + rng.random() * 0.13) * N
        lobes.append((cx + np.cos(a) * d, cy + np.sin(a) * d,
                      (0.17 + rng.random() * 0.09) * N, rng.random() * 0.12 * N))
    lobes.append((cx + rng.normal(0, .02) * N, cy + rng.normal(0, .02) * N, 0.175 * N, 0.05 * N))

    h = np.zeros((N, N), np.float32)
    occ = np.zeros((N, N), np.float32)
    for lx, ly, r, z in lobes:
        d2 = (x - lx) ** 2 + (y - ly) ** 2
        inside = d2 < r * r
        hh = np.zeros_like(h)
        hh[inside] = np.sqrt(r * r - d2[inside]) + z
        h = np.maximum(h, hh)
        occ += (d2 < (r * 1.08) ** 2).astype(np.float32)
    m = h > 0

    gx = cv2.Sobel(h, cv2.CV_32F, 1, 0, ksize=5) / 12.0
    gy = cv2.Sobel(h, cv2.CV_32F, 0, 1, ksize=5) / 12.0
    nrm = np.stack([-gx, -gy, np.full_like(h, 0.9)], -1)
    nrm /= np.linalg.norm(nrm, axis=-1, keepdims=True)
    L = np.array([-.45, -.60, .66], np.float32); L /= np.linalg.norm(L)
    V = np.array([0, 0, 1], np.float32); Hv = (L + V); Hv /= np.linalg.norm(Hv)
    diff = np.clip(nrm @ L, 0, 1)
    spec = np.clip(nrm @ Hv, 0, 1) ** 22

    valley = h / (h.max() + 1e-6)                      # the folds between lobes sit lower
    valley = cv2.GaussianBlur(valley, (0, 0), 1.2 * S)
    ao = np.clip(0.74 + 0.26 * valley, 0, 1)

    pale  = np.array([1.00, 0.975, 0.905], np.float32)  # the popped flesh
    amber = np.array([0.86, 0.70, 0.44], np.float32)    # butter in the folds
    base = pale * (0.66 + 0.34 * diff)[..., None] + amber * (0.16 * (1 - diff))[..., None]
    col = base * ao[..., None]
    col += spec[..., None] * 0.35
    grain = cv2.GaussianBlur(rng.normal(0, 1, (N, N)).astype(np.float32), (0, 0), 1.4 * S)
    col *= (1 + 0.05 * grain / (grain.std() + 1e-6))[..., None]
    col = np.clip(col, 0, 1)

    a = (m.astype(np.float32))
    rgba = np.dstack([col[..., ::-1] * 255, a * 255]).astype(np.uint8)
    return cv2.resize(rgba, (OUT, OUT), interpolation=cv2.INTER_AREA)

d = pathlib.Path(__file__).resolve().parents[2] / 'static/assets/img'
for i, seed in enumerate((11, 23, 57), start=1):
    cv2.imwrite(str(d / f'kernel-{i}.png'), kernel(seed))
    print('wrote', d / f'kernel-{i}.png')
