"""A painted panel that can be any size: corners stay put, the sides repeat (CSS border-image)."""
from ground import *

C, L = 64, 420          # corner size, length of one repeat, in CSS px


def ring_noise(n, beta, lo, hi, seed):
    z = noise(8, n, beta, lo, hi, seed)[3] - .5
    return z


def panel(S=1.5, seed=301):
    N = int((2 * C + L) * S)
    sc = Scene(2 * C + L, 2 * C + L, S, seed)
    x, y = sc.xx + .5 / S, sc.yy + .5 / S
    W = 2 * C + L
    Ln = int(L * S)
    mg = 13.0

    def side(k):
        slow = ring_noise(Ln, 2.5, 50 * S, 420 * S, seed + k)
        mid = ring_noise(Ln, 2.2, 14 * S, 90 * S, seed + k + 1)
        fine = ring_noise(Ln, 1.4, 2 * S, 12 * S, seed + k + 2)
        w = slow * 22 + mid * 5 + fine * 1.7
        v = np.clip(.35 + 2.0 * (ring_noise(Ln, 2.0, 30 * S, 260 * S, seed + k + 3) + .25), .05, 1.4)
        return w - w[0], v / v[0] * .62

    d = np.full((sc.p.h, sc.p.w), 1e3, np.float32)
    vary = np.full((sc.p.h, sc.p.w), .62, np.float32)
    along = {'t': (y, x, y < W / 2), 'b': (W - y, x, y >= W / 2), 'l': (x, y, x < W / 2), 'r': (W - x, y, x >= W / 2)}
    for i, (name, (depth, t, half)) in enumerate(along.items()):
        w, v = side(10 * i)
        inside = (t >= C) & (t < C + L) & half
        ti = np.clip(((t - C) * S).astype(int), 0, Ln - 1)
        dd = depth - mg - w[ti]
        use = inside & (dd < d)
        d = np.where(use, dd, d)
        vary = np.where(use, v[ti], vary)
    for i, (cx, cy) in enumerate([(C, C), (W - C, C), (C, W - C), (W - C, W - C)]):
        qx = (x < C) if cx == C else (x >= W - C)
        qy = (y < C) if cy == C else (y >= W - C)
        q = qx & qy
        a = np.arctan2(np.abs(y - cy), np.abs(x - cx)) / (np.pi / 2)       # 0..1 along the corner
        n = ring_noise(512, 2.4, 40, 500, seed + 90 + i)
        f = ring_noise(512, 1.6, 6, 40, seed + 95 + i)
        ti = np.clip((a * 511).astype(int), 0, 511)
        win = np.sin(np.pi * a) ** 1.0
        r = C - mg + (n[ti] * 18 + f[ti] * 5) * win
        d = np.where(q, r - np.hypot(x - cx, y - cy), d)
    m = np.clip(d * S * .8 + .5, 0, 1)
    dd = np.clip(d, 0, None)
    rim = np.exp(-(dd / 1.9) ** 1.2) * vary
    wide = np.exp(-dd / 9.0) * vary
    # glazes only near the edges, gone before the middle so the repeats never show
    t = tex(sc, seed + 40, size=(30, 220), stretch=1.6) - .5
    near = np.exp(-(dd / 26) ** 2)
    a = BODY * (1 + .22 * t * near) + .46 * rim + .13 * wide
    return np.clip(a, 0, 1) * m
