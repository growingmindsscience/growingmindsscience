"""Small pieces: a pencil line, a ring drawn round something, the ground under a cut-out figure, the night edge."""
from ground import *


def pencil(W=240, H=12, S=2.0, seed=5):
    sc = Scene(W, H, S, seed)
    wob = (noise(8, sc.p.w, 2.4, 24 * S, 260 * S, seed)[3] - .5) * 5
    w = .85 + .5 * noise(8, sc.p.w, 2.0, 10 * S, 120 * S, seed + 1)[3]
    d = np.abs(sc.yy - H / 2 - wob[None, :] - (sc.xx / W - .5) * -1.6)
    a = np.clip(1.15 - d / w[None, :], 0, 1)
    a = a * smooth(0, 5, sc.xx) * smooth(0, 14, W - sc.xx) * np.clip(.62 + 1.1 * (sc.p.tooth - .42), .25, 1)
    return np.clip(a, 0, 1)


def ring(W=96, H=80, S=2.0, seed=15):
    """A loose circle drawn round the chosen number, ends overlapping."""
    sc = Scene(W, H, S, seed)
    n = 120
    pts = []
    for i in range(n + 1):
        u = i / n
        a = -2.3 + u * 6.95
        r = 1 - .07 * u + .025 * np.sin(a * 2 + 1)
        pts.append((W / 2 + np.cos(a) * (W / 2 - 6) * r, H / 2 + np.sin(a) * (H / 2 - 6) * r + 1.2 * np.sin(a * 3)))
    m = sc.line(pts, 1.9)
    m = sc.p.warp(m, .8 * S, .3 * S)
    return np.clip(m * np.clip(.74 + 1.0 * (sc.p.tooth - .42), .3, 1), 0, 1)


def puddle(W=640, H=150, S=1.25, seed=171):
    """The bit of ground a cut-out figure sits on."""
    sc = Scene(W, H, S, seed)
    dx = (sc.xx - W / 2) / (W * .47)
    dy = (sc.yy - H * .52) / (H * .40)
    v = noise(sc.p.h * 2, sc.p.w, 2.7, 26 * S, 300 * S, seed + 3)[::2][:sc.p.h] - .5
    r = (np.abs(dx) ** 2.4 + np.abs(dy) ** 2.0) + v * .75
    m = smooth(1.02, .97, r)
    m = sc.p.warp(m, 2.2 * S, .35 * S)
    a = pigment(sc, m, seed + 5, rim=.46, patch=.16, grain=.05, stretch=2.2, size=(26, 220))
    a = a * (.72 + .5 * np.exp(-((dy + .05) / .62) ** 2) * np.exp(-(dx / .72) ** 2))
    return np.clip(a, 0, 1)


def nightedge(W=1500, H=52, S=1.25, seed=141):
    """Where evening meets the page: a first thin wash, dry, then the dark one over it."""
    sc = Scene(W, H, S, seed)
    n1 = noise(8, sc.p.w, 2.6, 60 * S, 900 * S, seed + 1)[3] - .5
    n2 = noise(8, sc.p.w, 2.3, 22 * S, 200 * S, seed + 2)[5] - .5
    n3 = noise(8, sc.p.w, 2.6, 50 * S, 700 * S, seed + 3)[5] - .5
    low = (34 + n1 * 34 + n2 * 6).astype(np.float32)
    high = (low - 11 - np.clip(n3, -.35, .5) * 26).astype(np.float32)
    m2 = sc.p.warp(below(sc.p.h, sc.p.w, low * S), 1.4 * S, .32 * S)
    m1 = sc.p.warp(below(sc.p.h, sc.p.w, high * S), 1.4 * S, .32 * S)
    rim = m1 * np.clip(1 - blur(m1, 1.6 * S), 0, 1) * 2
    thin = m1 * (.42 + .10 * (tex(sc, seed + 8, size=(20, 200)) - .5) + .10 * (.5 - sc.p.tooth)) + .30 * rim ** 1.3
    return np.clip(np.maximum(thin, m2), 0, 1)
