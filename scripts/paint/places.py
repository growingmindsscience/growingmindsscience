"""Two more spots on the same hill: the big tree with the swing, and the mailbox where the path starts.

Each is drawn like the house: x is its middle, base the ground under it, in page pixels.
"""
from scenes import *


def turned(pts, x, y, deg):
    a = np.radians(deg)
    return [(x + px * np.cos(a) - py * np.sin(a), y + px * np.sin(a) + py * np.cos(a)) for px, py in pts]


CROWN = [(0, -.76, .74, .44), (-.34, -.65, .50, .33), (.35, -.66, .52, .36), (-.17, -.88, .46, .25), (.19, -.88, .44, .25), (-.55, -.58, .30, .20), (.57, -.58, .30, .22)]


def oak(sc, x, base, h, trunk, leaf, leaf2, under, dens, seed=300):
    """An old wide tree, with one low limb that is good for a swing."""
    s = sc.s

    def P(pts):
        return [(x + px * h, base + py * h) for px, py in pts]
    whole = np.zeros((sc.p.h, sc.p.w), np.float32)
    for i, (dx, dy, w, hh) in enumerate(CROWN):
        whole = np.maximum(whole, stroke_blob(sc, x + dx * h, base + dy * h, w * h, hh * h, seed + i))
    # loose leaves round the outside
    r, k = rng(seed + 50), 2
    im = Image.new('L', (sc.p.w * k, sc.p.h * k), 0)
    d = ImageDraw.Draw(im)
    for _ in range(150):
        dx, dy, w, hh = CROWN[int(r.integers(len(CROWN)))]
        a, out = r.random() * 2 * np.pi, .47 + r.random() * .08
        lx, ly, q = x + (dx + np.cos(a) * w * out) * h, base + (dy + np.sin(a) * hh * out) * h, (.011 + r.random() * .012) * h
        d.ellipse([v * sc.S * k for v in (lx - q, ly - q * .7, lx + q, ly + q * .7)], fill=255)
    whole = np.maximum(whole, np.asarray(im.resize((sc.p.w, sc.p.h), Image.BOX), np.float32) / 255)
    wood = np.maximum.reduce([
        sc.poly(P([(-.095, .015), (-.052, -.04), (-.036, -.20), (-.040, -.36), (-.020, -.56), (.034, -.56), (.042, -.36), (.040, -.20), (.060, -.04), (.115, .018), (.03, .006)])),
        sc.poly(P([(-.036, -.30), (-.15, -.405), (-.30, -.448), (-.50, -.462), (-.50, -.482), (-.30, -.476), (-.14, -.445), (-.02, -.38)])),
        sc.poly(P([(.030, -.31), (.14, -.43), (.28, -.53), (.29, -.55), (.13, -.475), (.02, -.40)]))])
    s.gouache(whole, under, 1.0, warp=(1.8, .7))
    s.gouache(wood, under, .8, warp=(.7, .3))
    s.wash(wood, trunk, dens * 1.25, edge=.7, edge_w=1.0, cloud=.4, cloud_hi=40, warp=(.7, .3), seed=seed + 11)
    m = s.wash(whole, leaf, dens, edge=.8, edge_w=1.3, cloud=.4, cloud_hi=90, warp=(1.8, .7), seed=seed + 12)
    s.glazes(m, leaf2, dens * .34, n=4, size=(8, 46), cover=.5, edge=.9, edge_w=1.0, seed=seed)
    low = smooth(-.80 * h, -.44 * h, sc.yy - base)
    s.wash(m * low, leaf2, dens * .42, edge=0, cloud=.5, cloud_hi=60, warp=None, seed=seed + 13)


def swing(sc, x, top, drop, k, rope, seat, lean=3.0):
    """Two ropes and a plank, with a little sway left in it."""
    s = sc.s
    dx = np.tan(np.radians(lean)) * drop
    for side in (-1, 1):
        s.gouache(sc.line([(x + side * 5.4 * k, top), (x + side * 5.6 * k + dx, top + drop)], .95 * k), rope, .95, warp=(.15, .1))
    plank = sc.poly(turned([(-8.2 * k, -1.1 * k), (8.2 * k, -1.1 * k), (8.4 * k, 1.5 * k), (-8.4 * k, 1.5 * k)], x + dx, top + drop, lean))
    s.gouache(plank, seat, 1.0, warp=(.2, .1))


def kite(sc, x, y, k, cols, line, lean=26):
    """Stuck in the branches, with its tail hanging out."""
    s = sc.s
    top, right, foot, left = (0, -15 * k), (10.5 * k, -4 * k), (0, 17 * k), (-10.5 * k, -4 * k)
    for corner, col in zip(((top, right), (right, foot), (foot, left), (left, top)), cols):
        m = sc.poly(turned([(0, -4 * k), *corner], x, y, lean))
        s.gouache(m, '#fff6e2', 1.0, warp=(.25, .15))
        s.wash(m, col, .9, edge=.7, edge_w=.7, cloud=.4, cloud_hi=24, warp=(.25, .15))
    for a, b in ((top, foot), (left, right)):
        s.gouache(sc.line(turned([a, b], x, y, lean), .7 * k), line, .8, warp=None)
    (fx, fy), n = turned([foot], x, y, lean)[0], 26
    tail = [(fx + (np.sin(i / n * 7.2) * 3.2 - i * .34) * k, fy + i * 1.55 * k) for i in range(n)]
    s.gouache(sc.line(tail, .7 * k), line, .9, warp=None)
    for i, col in ((7, cols[0]), (14, cols[2]), (21, cols[0])):
        bx, by = tail[i]
        for side in (-1, 1):
            s.gouache(sc.poly([(bx, by), (bx + side * 4.4 * k, by - 2.6 * k), (bx + side * 4.4 * k, by + 2.4 * k)]), col, 1.0, warp=(.2, .1))


def mailbox(sc, x, base, k, pal, post):
    """On a post beside the path, its flag up and a letter showing."""
    s = sc.s

    def P(pts):
        return [(x + px * k, base + py * k) for px, py in pts]

    def coat(pts, col, dens, cover=pal['cover']):
        m = sc.poly(P(pts))
        s.gouache(m, cover, 1.0, warp=(.35, .2))
        return s.wash(m, col, dens, edge=.8, edge_w=.8, cloud=.35, cloud_hi=30, warp=(.35, .2))
    coat([(-2.3, 3), (-2.0, -36), (2.0, -36), (2.5, 3)], post, 1.0)
    coat([(2, -20), (11.5, -35), (8.2, -35), (1.6, -24)], post, 1.0)
    arc = [(-10 + 7.2 * np.cos(a), -46 + 9.2 * np.sin(a)) for a in np.linspace(np.pi, 2 * np.pi, 9)]
    coat([(-17.2, -35), *arc[:5], (14, -54.4), (18.6, -50.5), (20.4, -45), (20.4, -35)], pal['roof'], pal['dr'])
    coat([(-17.2, -35), *arc, (-2.8, -35)], pal['roof2'], pal['dr'])
    coat([(-20.5, -47.5), (-7.6, -45), (-9.0, -37.4), (-21.8, -39.8)], '#d9cdb8', .35, cover=pal['cloth'])     # the letter
    s.gouache(sc.line(P([(9.5, -46), (9.5, -63)]), 1.2 * k), pal['peg'], 1.0, warp=None)
    coat([(9.6, -63.5), (18.4, -62.4), (18.2, -56.6), (9.6, -57.2)], pal['c2'], 1.0)


def ribbon(sc, pts, seed=9):
    """A path through (x, y, width) points, narrower as it goes away."""
    x, y, w = np.array(pts, float).T
    t, u = np.arange(len(x)), np.linspace(0, len(x) - 1, 90)

    def bend(v):
        i = np.clip(u.astype(int), 0, len(v) - 2)
        a, b, f = np.take(v, np.maximum(i - 1, 0)), v[i], u - i
        c, d = v[i + 1], np.take(v, np.minimum(i + 2, len(v) - 1))
        return b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))
    X, Y, half = bend(x), bend(y), np.maximum(np.interp(u, t, w), .5) / 2
    r = rng(seed)
    half = half * (1 + (np.interp(u, np.arange(0, len(x), .25), r.random(len(x) * 4)) - .5) * .28)
    return sc.poly([*zip(X - half, Y), *reversed([*zip(X + half, Y)])])
