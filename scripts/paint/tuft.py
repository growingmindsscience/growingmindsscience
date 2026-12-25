"""The cat's hiding place: a hillock with long grass, and the cat itself cut from the homepage story."""
from ground import *


def tuft(W=150, H=58, S=2.0, seed=402):
    sc = Scene(W, H, S, seed)
    pts = [(0, H + 6), (14, H - 1), (44, H - 17), (74, H - 24), (102, H - 18), (134, H - 2), (W, H + 6)]
    c = crest(sc.p.w, sc.pt(pts), .5 * S, seed) / S
    m = sc.p.warp(below(sc.p.h, sc.p.w, c * S), .9 * S, .3 * S)
    a = pigment(sc, m, seed + 5, rim=.46, patch=.16, size=(14, 90))
    ink = np.clip((a - BODY * m) / (1 - BODY), 0, 1)
    g = grass_mask(sc, c, 26, seed + 9, 20, 130, tall=(4, 11), width=.85)
    g = np.maximum(g, grass_mask(sc, c, 5, seed + 11, 56, 96, tall=(12, 21), width=1.05))
    edge = smooth(0, 16, sc.xx) * smooth(0, 16, W - sc.xx)
    ink = np.maximum(ink, g * .62) * (1 - smooth(H - 9, H - 1, sc.yy))
    cut = np.maximum(m, np.clip(g * 1.3, 0, 1)) * (1 - smooth(H - 7, H - .5, sc.yy))
    return cut * edge, np.clip(ink, 0, 1) * edge
