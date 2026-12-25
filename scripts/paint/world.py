"""The place in the signature: a hill, a small house, a tree and a washing line.

Everything is laid out in CSS pixels and painted at `S` image pixels per CSS pixel, so the same
drawing can be rendered wide for a laptop or close up for a phone.
"""
from engine import *


class Scene:
    def __init__(self, W, H, S, seed=3, ox=0.0):
        self.W, self.H, self.S, self.ox = W, H, S, ox
        self.p = Paper(int(H * S), int(W * S), S, seed)
        self.s = Sheet(self.p)
        self.yy, self.xx = np.mgrid[0:self.p.h, 0:self.p.w].astype(np.float32) / S

    def pt(self, pts):
        return [((x + self.ox) * self.S, y * self.S) for x, y in pts]

    def poly(self, pts):
        return self.s.poly(self.pt(pts))

    def line(self, pts, w):
        return self.s.line(self.pt(pts), w * self.S)

    def disc(self, x, y, rx, ry=None):
        return self.s.disc((x + self.ox) * self.S, y * self.S, rx * self.S, (ry or rx) * self.S)

    def hill(self, pts, rough=1.6, seed=1):
        c = crest(self.p.w, self.pt(pts), rough * self.S, seed)
        return below(self.p.h, self.p.w, c), c / self.S

    def y_at(self, c, x):
        return float(c[int(np.clip((x + self.ox) * self.S, 0, self.p.w - 1))])


def stroke_blob(sc, x, y, w, h, seed, lean=0.0):
    """An irregular leaf-mass outline."""
    r = rng(seed)
    n = 16
    pts = []
    for i in range(n):
        a = 2 * np.pi * i / n
        k = 1 + (r.random() - .5) * .34
        pts.append((x + np.cos(a) * w / 2 * k + np.sin(a) * lean, y + np.sin(a) * h / 2 * k))
    return sc.poly(pts)


def tree(sc, x, base, h, trunk, leaf, leaf2, dens, seed=40):
    s = sc.s
    s.wash(sc.poly([(x - 2.4, base + 2), (x - 1.2, base - h * .55), (x + 1.4, base - h * .55), (x + 3.0, base + 2)]),
           trunk, dens * 1.2, edge=.6, edge_w=1, cloud=.2, warp=(.6, .3))
    s.wash(sc.line([(x, base - h * .36), (x - h * .15, base - h * .60)], 1.3), trunk, dens, edge=0, cloud=0, warp=(.6, .3))
    s.wash(sc.line([(x + .4, base - h * .42), (x + h * .14, base - h * .64)], 1.2), trunk, dens, edge=0, cloud=0, warp=(.6, .3))
    parts = [(0, -.72, .62, .44), (-.20, -.60, .40, .32), (.21, -.62, .40, .34), (.02, -.90, .38, .26)]
    whole = np.zeros((sc.p.h, sc.p.w), np.float32)
    for i, (dx, dy, w, hh) in enumerate(parts):
        whole = np.maximum(whole, stroke_blob(sc, x + dx * h, base + dy * h, w * h, hh * h, seed + i))
    m = s.wash(whole, leaf, dens, edge=.8, edge_w=1.2, cloud=.35, warp=(1.8, .7))
    s.glazes(m, leaf2, dens * .34, n=3, size=(7, 34), cover=.5, edge=.9, edge_w=.9, seed=seed)
    return m


def house(sc, x, base, k, pal, lit=True, cat=True):
    """A plain gabled house, front on. x is its middle, base its floor line, k its scale."""
    s = sc.s

    def P(pts):
        return [(x + px * k, base + py * k) for px, py in pts]
    wall = P([(-46, 1), (-45, -46), (45.5, -46), (46, 1)])
    gable = P([(-45, -46), (0, -83), (45.5, -46)])
    body = np.maximum(sc.poly(wall), sc.poly(gable))
    if pal.get('cover'):
        s.gouache(body, pal['cover'], 1.0, warp=(.7, .3))
    m = s.wash(body, pal['wall'], pal['dw'], edge=.8, edge_w=1.0, cloud=.35, warp=(.7, .3), seed=501)
    s.glazes(m, pal['wall2'], pal['dw'] * .22, n=3, size=(10, 60), cover=.45, edge=.7, edge_w=.8, seed=521)
    # the shadow the eaves throw
    s.wash(sc.poly(P([(-45, -46), (0, -83), (45.5, -46), (45.5, -40), (0, -76), (-45, -40)])), pal['shade'], pal['dw'] * .7,
           edge=.3, edge_w=.8, cloud=.2, warp=(.6, .3))
    # chimney, behind the roof slope
    chim = sc.poly(P([(20, -66), (20, -94), (31, -94), (31, -58)]))
    if pal.get('cover'):
        s.gouache(chim, pal['cover'], 1.0, warp=(.5, .3))
    s.wash(chim, pal['roof'], pal['dr'] * .8, edge=.7, edge_w=.8, cloud=.3, warp=(.5, .3))
    roof = np.maximum(sc.poly(P([(-55, -40), (-57, -46), (0, -93), (0, -82)])), sc.poly(P([(55.5, -40), (57.5, -46), (0, -93), (0, -82)])))
    if pal.get('cover'):
        s.gouache(roof, pal['cover'], 1.0, warp=(.6, .3))
    r = s.wash(roof, pal['roof'], pal['dr'], edge=.8, edge_w=.9, cloud=.35, warp=(.6, .3), seed=541)
    s.glazes(r, pal['roof2'], pal['dr'] * .3, n=2, size=(6, 30), cover=.5, edge=.8, edge_w=.7, seed=561)
    # door
    s.wash(sc.poly(P([(-8, 1), (-8, -27), (-5, -30.5), (6, -30.5), (9, -27), (9, 1)])), pal['door'], pal['dd'], edge=.8, edge_w=.8, cloud=.3, warp=(.4, .25))
    # windows
    dark = sc.poly(P([(-35, -14), (-35, -34), (-19, -34), (-19, -14)]))
    s.wash(dark, pal['pane'], pal['dp'], edge=.8, edge_w=.7, cloud=.4, warp=(.35, .2))
    attic = sc.disc(x, base - 59 * k, 6.2 * k)
    s.wash(attic, pal['pane'], pal['dp'], edge=.8, edge_w=.7, cloud=.4, warp=(.35, .2))
    lw = P([(20, -13), (20, -35), (37.5, -35), (37.5, -13)])
    pane = sc.poly(lw)
    if lit:
        s.gouache(pane, '#ffdf94', 1.0, warp=(.3, .2))
        s.wash(pane, '#f3b246', .55, edge=.8, edge_w=1.0, cloud=.7, cloud_hi=30, warp=(.3, .2))
    else:
        s.wash(pane, pal['pane'], pal['dp'], edge=.8, edge_w=.7, cloud=.4, warp=(.35, .2))
    if cat:
        c = pal['cat']
        body = np.maximum.reduce([
            sc.disc(x + 31.6 * k, base - 16.6 * k, 3.5 * k, 5.0 * k),
            sc.disc(x + 30.4 * k, base - 23.0 * k, 2.55 * k, 2.4 * k),
            sc.poly(P([(28.1, -23.6), (28.3, -27.6), (30.2, -25.2)])),
            sc.poly(P([(30.6, -25.2), (32.4, -27.5), (32.9, -23.4)])),
            sc.poly(P([(28, -13), (28.6, -17), (35, -17), (35.6, -13)]))])
        s.gouache(body, c, .96, warp=(.1, .06))
    # glazing bars
    bar = pal['bar']
    for m in (sc.line(P([(28.7, -35), (28.7, -13)]), .9 * k), sc.line(P([(20, -25.4), (37.5, -25.4)]), .8 * k),
              sc.line(P([(-27, -34), (-27, -14)]), .8 * k), sc.line(P([(-35, -24.6), (-19, -24.6)]), .8 * k)):
        s.gouache(m, bar, .82, warp=(.15, .1))
    s.gouache(sc.line(P([(18.4, -12.4), (39.0, -12.4)]), 1.5 * k), pal['sill'], .9, warp=(.15, .1))
    s.gouache(sc.line(P([(-36.6, -13.4), (-17.4, -13.4)]), 1.3 * k), pal['sill'], .8, warp=(.15, .1))
    return pane


def washing(sc, x0, y0, x1, y1, k, pal):
    """A line of small clothes: a babygro, two socks, a cloth, one bigger shirt."""
    s = sc.s
    n = 24
    sag = 7.5 * k

    def at(u):
        return x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + sag * 4 * u * (1 - u)
    s.gouache(sc.line([at(i / n) for i in range(n + 1)], .55 * k), pal['rope'], .85, warp=(.2, .1))

    def hang(u, pts, col, dens=.7):
        ox, oy = at(u)
        m = sc.poly([(ox + px * k, oy + py * k) for px, py in pts])
        s.gouache(m, pal['cloth'], pal['cloth_a'], warp=(.25, .15))
        s.wash(m, col, dens, edge=.8, edge_w=.6, cloud=.4, cloud_hi=24, warp=(.25, .15))
        for px in (pts[0][0] + .8, pts[1][0] - .8):
            s.gouache(sc.line([(ox + px * k, oy - 1.0 * k), (ox + px * k, oy + 1.4 * k)], .7 * k), pal['peg'], .9, warp=None)
    # cloth
    hang(.13, [(-5, 0), (5, 0), (5.3, 9.6), (-4.7, 10.2)], pal['c1'], .5)
    # babygro: shoulders, sleeves, two legs
    hang(.36, [(-3.6, 0), (3.6, 0), (7.2, 3.4), (5.6, 5.4), (3.9, 4.2), (4.1, 10.5), (4.0, 14.4), (1.2, 14.6), (.2, 11.0), (-1.0, 14.6), (-3.8, 14.4), (-4.0, 10.5), (-3.8, 4.2), (-5.6, 5.6), (-7.2, 3.6)], pal['c2'], .85)
    # socks
    hang(.555, [(-1.3, 0), (1.3, 0), (1.4, 4.2), (3.4, 5.4), (3.0, 7.0), (-1.0, 6.4)], pal['c3'], .8)
    hang(.635, [(-1.3, 0), (1.3, 0), (1.4, 4.0), (3.5, 5.0), (3.1, 6.7), (-1.0, 6.3)], pal['c3'], .8)
    # a grown-up's shirt
    hang(.835, [(-5, 0), (5, 0), (9.6, 4.6), (7.4, 7.4), (5.4, 5.6), (5.6, 16.8), (-5.4, 17.2), (-5.2, 5.6), (-7.4, 7.6), (-9.6, 4.8)], pal['c4'], .6)
