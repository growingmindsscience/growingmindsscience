"""The place in the signature, at two hours of the same day.

dawn(): the hills behind the homepage's opening, with the house small in the distance.
night(): the foot of every page. Same hills, same house, one window lit.
Both are drawn in CSS pixels and painted at S image pixels per CSS pixel.
"""
from world import *


def mix(a, b, t):
    t = np.asarray(t, np.float32)
    if t.ndim == 2:
        t = t[..., None]
    return a * (1 - t) + b * t


def tex(sc, seed, size=(40, 280), stretch=2.8, n=3):
    """Patches of glaze with hard edges, 0..1, pulled sideways the way a flat brush lays them."""
    h, w, S = sc.p.h, sc.p.w, sc.S
    hh = max(16, int(h * stretch))
    out = np.zeros((h, w), np.float32)
    for i in range(n):
        z = noise(hh, w, 2.7, size[0] * S, size[1] * S, seed + 31 * i)
        yi = np.linspace(0, hh - 1, h)
        y0 = np.floor(yi).astype(int)
        fr = (yi - y0)[:, None]
        z = z[y0] * (1 - fr) + z[np.minimum(y0 + 1, hh - 1)] * fr
        out += smooth(.5 - .012, .5 + .012, sc.p.warp(z, 2.2 * S, .6 * S)) / n
    return out


def lay_hill(sc, line, crestc, mistc, depth, seed, rim=.35, patch=.10, grain=.05, wob=(1.5, .5)):
    """One hill: strongest at the crest where the paint pooled, thinning into mist below."""
    S = sc.S
    m = sc.p.warp(below(sc.p.h, sc.p.w, line * S), wob[0] * S, wob[1] * S)
    down = np.clip((sc.yy - line[None, :]) / depth, 0, 1)
    body = mix(hexrgb(crestc), hexrgb(mistc), smooth(0, 1, down))
    t = tex(sc, seed) - .5
    body = body * (1 - patch * 2 * t * (1 - .55 * down))[..., None]
    body = body * (1 + grain * 2 * (sc.p.tooth - .5))[..., None]
    pooled = m * np.clip(1 - blur(m, 1.5 * S), 0, 1) * 2
    vary = smooth(.25, .75, noise(sc.p.h, sc.p.w, 2.2, 40 * S, 340 * S, seed + 9))
    body = body * (1 - rim * np.clip(pooled ** 1.4 * (.35 + .9 * vary), 0, 1))[..., None]
    sc.s.t = mix(sc.s.t, np.clip(body, 0, 1), m)
    return m


def hills(sc, pts, seed, rough=1.1):
    c = crest(sc.p.w, sc.pt(pts), rough * sc.S, seed) / sc.S
    return c


def grass(sc, cn, x0, x1, n, colour, seed, tall=(2.6, 6.8), width=.62, amount=1.0):
    r = rng(seed)
    k = 2
    im = Image.new('L', (sc.p.w * k, sc.p.h * k), 0)
    d = ImageDraw.Draw(im)
    S2 = sc.S * k
    for _ in range(n):
        gx = x0 + (x1 - x0) * r.random()
        gy = sc.y_at(cn * sc.S / sc.S, gx) + 1.6
        for _ in range(int(r.integers(2, 6))):
            lean = (r.random() - .5) * 5.5
            hh = tall[0] + r.random() ** 1.6 * (tall[1] - tall[0])
            xx = gx + (r.random() - .5) * 6
            d.line([(xx * S2, gy * S2), ((xx + lean * .35) * S2, (gy - hh * .6) * S2), ((xx + lean) * S2, (gy - hh) * S2)],
                   fill=255, width=max(1, int(width * S2)))
    m = np.asarray(im.resize((sc.p.w, sc.p.h), Image.BOX), np.float32) / 255
    sc.s.gouache(m, colour, amount, warp=None)


def yat(sc, c, x):
    return float(c[int(np.clip(x * sc.S, 0, sc.p.w - 1))])


SKY = '#1a3f45'
HILL = '#0d2729'
NIGHT = dict(wall='#a9bdb4', wall2='#7d9c97', dw=.62, shade='#3c5f63', cover='#cfdcd4', roof='#7a4f42', roof2='#4b302d', dr=1.0,
             door='#23474b', dd=1.1, pane='#1d434b', dp=1.05, bar='#9fb8b3', sill='#a9c0bb', cat='#2a2420', cloth='#cfdcd5', cloth_a=1,
             rope='#8fa9a5', peg='#c9a878', c1='#b2c8c6', c2='#c8963c', c3='#c3d2cb', c4='#7ba19f')


def night(W, H, S, hx, seed=3, moon=(210, 30, 11), stars=9, k=1.0, y0=0, tree_dx=128):
    """hx: where the house stands, from the middle. Returns an opaque RGB array and the window's box."""
    c = W / 2
    sc = Scene(W, H, S, seed)
    # the sky: a deep wash with slow drifts, warmed low down by the last of the light
    v = noise(sc.p.h * 3, sc.p.w, 2.9, 60 * S, 620 * S, seed + 5)[::3][:sc.p.h] - .5
    t = np.ones_like(sc.s.t) * hexrgb(SKY)
    t = t * (1 + .15 * v[..., None])
    gx = np.exp(-(((sc.xx - (c + hx * .1)) / (W * .27)) ** 2))
    band = smooth(y0 + 24, y0 + 96, sc.yy)
    n1 = noise(sc.p.h * 5, sc.p.w, 3.0, 60 * S, 700 * S, seed + 6)[::5][:sc.p.h]
    warm = np.clip(gx * band * (.55 + 1.1 * (n1 - .5) + .35 * smooth(.5, .56, n1)), 0, 1) * .56
    glowc = mix(np.ones_like(t) * hexrgb('#b9857a'), hexrgb('#e2a45c'), smooth(y0 + 44, y0 + 100, sc.yy))
    t = mix(t, glowc, warm)
    t = t * (1 + .05 * 2 * (.5 - sc.p.tooth))[..., None]
    if moon:
        mx, my, mr = c + moon[0], y0 + moon[1], moon[2]
        cres = np.clip(sc.p.warp(sc.disc(mx, my, mr), .7 * S, .25 * S) - sc.p.warp(sc.disc(mx - mr * .52, my - mr * .22, mr * .97), .7 * S, .25 * S), 0, 1)
        halo = np.exp(-(((sc.xx - mx) ** 2 + (sc.yy - my) ** 2) / (mr * 3.4) ** 2))
        t = 1 - (1 - t) * (1 - .10 * halo[..., None] * hexrgb('#f6e2b4'))
        t = mix(t, hexrgb('#f4e1b2') * (1 - .16 * (.5 - sc.p.tooth))[..., None], cres)
    r = rng(seed + 77)
    for i in range(stars):
        sx, sy = r.random() * W, y0 + 4 + r.random() ** 1.3 * 60
        if moon and np.hypot(sx - c - moon[0], sy - y0 - moon[1]) < 36:
            continue
        a = sc.disc(sx, sy, .5 + r.random() * .6) * (.5 + .5 * r.random())
        t = mix(t, hexrgb('#f8ecd0' if r.random() < .6 else '#d9e8ea'), a)
    sc.s.t = t.astype(np.float32)

    far = hills(sc, [(0, y0 + 96), (c * .42, y0 + 77), (c * .86, y0 + 94), (c * 1.3, y0 + 70), (c * 1.72, y0 + 88), (W, y0 + 96)], 5)
    mid = hills(sc, [(0, y0 + 128), (c * .5, y0 + 113), (c, y0 + 128), (c + hx * .55, y0 + 121), (min(W - 60, c + hx + 260), y0 + 106), (W, y0 + 128)], 9)
    pts = [(0, y0 + 176)]
    if c + hx - 150 * k > c * .55 + 30:
        pts.append((c * .55, y0 + 170))
    pts += [(c + hx - 150 * k, y0 + 160), (c + hx + 10, y0 + 147), (min(W - 30, c + hx + 165 * k), y0 + 158), (W, y0 + 176)]
    near = hills(sc, sorted(pts), 12, 1.0)
    lay_hill(sc, far, '#39656a', '#5d8786', 62, 101, rim=.30, patch=.055)
    lay_hill(sc, mid, '#214a4e', '#3c6769', 60, 131, rim=.35, patch=.075)

    hxp = c + hx
    b = yat(sc, near, hxp) + 2.5
    tx = hxp - tree_dx * k
    tb = yat(sc, near, tx) + 2
    # a breath of smoke
    for i, (dx, dy, rr, a) in enumerate([(26, -99, 4, .20), (30, -109, 6, .15), (37, -120, 8.5, .10), (47, -131, 11, .06)]):
        puff = np.exp(-(((sc.xx - hxp - dx * k) / (rr * k * 1.25)) ** 2 + ((sc.yy - b - dy * k) / (rr * k)) ** 2) * 1.4)
        sc.s.t = mix(sc.s.t, hexrgb('#a9bdbb'), puff * a)
    crown = [(0, -.72, .62, .44), (-.20, -.60, .40, .32), (.21, -.62, .40, .34), (.02, -.90, .38, .26)]
    under = np.zeros((sc.p.h, sc.p.w), np.float32)
    for i, (dx, dy, w, hh) in enumerate(crown):
        under = np.maximum(under, stroke_blob(sc, tx + dx * 92 * k, tb + dy * 92 * k, w * 92 * k, hh * 92 * k, 60 + i))
    sc.s.gouache(under, '#5f8b82', 1.0, warp=(1.8, .7))
    tree(sc, tx, tb, 92 * k, '#27443f', '#3f7067', '#255650', 1.0, seed=60)
    house(sc, hxp, b, k, NIGHT, cat=False)
    washing(sc, tx + 3 * k, tb - 34 * k, hxp - 47 * k, b - 37 * k, k, NIGHT)
    # moonlight from the left, shade on the right of the house
    grass(sc, near, 0, W, int(W / 7), '#173d3d', 91)
    m3 = lay_hill(sc, near, '#12322f', HILL, 34, 161, rim=.0, patch=.05, grain=.07, wob=(1.2, .5))
    wx, wy = hxp + 28.7 * k, b - 24 * k
    spill = np.exp(-(((sc.xx - wx - 8 * k) / (33 * k)) ** 2 + ((sc.yy - b - 9 * k) / (7.0 * k)) ** 2)) * m3
    sc.s.glow(spill * (.8 + .6 * (sc.p.tooth - .5)), '#d0913a', .50)
    halo2 = np.exp(-(((sc.xx - wx) / (24 * k)) ** 2 + ((sc.yy - wy) / (22 * k)) ** 2))
    sc.s.glow(halo2, '#c07f2e', .18)
    out = np.clip(sc.s.t, 0, 1)
    out = mix(out, hexrgb(SKY), 1 - smooth(0, max(10, y0 + 16), sc.yy))
    out = mix(out, hexrgb(HILL), smooth(H - 34, H - 4, sc.yy))
    return out, (hxp + 20 * k, b - 35 * k, 17.5 * k, 22 * k)
