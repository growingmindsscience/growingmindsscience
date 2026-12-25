"""The ground the family sits on, and the painted edges every tinted band shares.

These are one-colour masks. Opacity is how much pigment sits there: BODY in the middle of a wash,
more where it pooled at the edge, less where the brush ran dry. The page supplies the colour, so the
same file serves every tint in both themes.
"""
from scenes import *

BODY = .40


def pigment(sc, m, seed, rim=.55, patch=.12, grain=.06, inner=None, stretch=2.6, size=(40, 300)):
    """Amount of paint inside mask m. inner: 0..1, where the wash has settled to exactly BODY."""
    S = sc.S
    t = tex(sc, seed, size=size, stretch=stretch) - .5
    pooled = m * np.clip(1 - blur(m, 1.9 * S), 0, 1) * 2
    wide = m * np.clip(1 - blur(m, 9 * S), 0, 1) * 2
    vary = smooth(.22, .78, noise(sc.p.h, sc.p.w, 2.2, 40 * S, 380 * S, seed + 9))
    a = BODY * (1 + patch * 2 * t + grain * 2 * (.5 - sc.p.tooth))
    a = a + rim * np.clip(pooled ** 1.25 * (.35 + .95 * vary), 0, 1) + .16 * wide * (.4 + .8 * vary)
    if inner is not None:
        a = a * (1 - inner) + BODY * inner
    return np.clip(a, 0, 1) * m


def grass_mask(sc, c, n, seed, x0=0, x1=None, tall=(3, 9), width=.8):
    r = rng(seed)
    k = 2
    im = Image.new('L', (sc.p.w * k, sc.p.h * k), 0)
    d = ImageDraw.Draw(im)
    S2 = sc.S * k
    x1 = x1 or sc.W
    for _ in range(n):
        gx = x0 + (x1 - x0) * r.random()
        gy = yat(sc, c, gx) + 2.2
        for _ in range(int(r.integers(2, 6))):
            lean = (r.random() - .5) * 7
            hh = tall[0] + r.random() ** 1.8 * (tall[1] - tall[0])
            xx = gx + (r.random() - .5) * 8
            d.line([(xx * S2, gy * S2), ((xx + lean * .3) * S2, (gy - hh * .6) * S2), ((xx + lean) * S2, (gy - hh) * S2)],
                   fill=int(150 + 105 * r.random()), width=max(1, int(width * S2 * (.7 + .6 * r.random()))))
    return np.asarray(im.resize((sc.p.w, sc.p.h), Image.BOX), np.float32) / 255


def near_hill(S=1.25, F=460):
    """The hill the family sits on: six figures wide, tiles sideways. x is measured from the middle
    of the figure, in figures. Two masks: the shape itself (solid, so nothing shows through it), and
    the extra pigment on top (rim, grass, glazes, the shade under whoever is sitting there)."""
    W, H = int(6 * F), int(.62 * F)
    sc = Scene(W, H, S, 44)
    cx = 3.35 * F
    top = .80 * F     # the strip starts this far below the top of the figure

    def P(x, y):
        return (cx + x * F, y * F - top)
    end = P(0, 1.20)[1]
    pts = [(0, end), P(-2.3, 1.15), P(-1.55, 1.19), P(-.80, 1.075), P(-.35, .90), P(.08, .872), P(.40, .842), P(.55, .885), P(.72, .94), P(1.25, 1.03), P(1.85, 1.12), (W, end)]
    c = hills(sc, pts, 77, .75)
    m = sc.p.warp(below(sc.p.h, sc.p.w, c * S), 1.6 * S, .34 * S)
    a = pigment(sc, m, 210, rim=.50, patch=.15, inner=smooth(H - 150, H - 36, sc.yy))
    ink = np.clip((a - BODY * m) / (1 - BODY), 0, 1)
    for x, y, rx, ry, k in [(-.27, .915, .245, .020, .40), (.14, .935, .20, .017, .38), (.375, .862, .125, .013, .40)]:
        px, py = P(x, y)
        e = np.exp(-(((sc.xx - px) / (rx * F)) ** 2 + ((sc.yy - py) / (ry * F)) ** 2) ** 1.6)
        ink = ink + e * k * m * (.75 + .5 * (.5 - sc.p.tooth))
    g = grass_mask(sc, c, int(W / 9), 92, tall=(2.5, 8.5), width=.75)
    # a few longer tufts, the kind a cat chews
    r = rng(5)
    for x in (-2.0, -1.12, -.56, .60, .98, 1.5):
        g = np.maximum(g, grass_mask(sc, c, 5, int(300 + x * 40), P(x, 0)[0] - 7, P(x, 0)[0] + 7, tall=(8, 17), width=.95))
    ink = np.maximum(ink, g * .50) * (1 - smooth(H - 60, H - 8, sc.yy))
    cut = np.maximum(m, np.clip(g * 1.25, 0, 1))
    return cut, np.clip(ink, 0, 1)


# hill.css lays a flat BODY of colour under each band and fades it in between these two lines, in page
# pixels from the outer edge of the strip.
TOP_EDGE, FOOT = (42, 63), (74, 95)


def over_flat(a, y, lines):
    """What to paint so that this strip and the page's own flat colour under it add up to a."""
    flat = BODY * np.clip((y - lines[0]) / (lines[1] - lines[0]), 0, 1)
    return np.clip(1 - (1 - a) / (1 - flat), 0, 1)


def band(W=1500, S=1.25, seed=60, H=64, rough=2.6, deep=.42):
    """The top of a band, tiling sideways: a hill's own outline, darker where the colour pooled."""
    sc = Scene(W, H, S, seed)
    base = H * deep
    n1 = noise(8, sc.p.w, 2.6, 60 * S, 900 * S, seed + 1)[3] - .5
    n2 = noise(8, sc.p.w, 2.3, 22 * S, 200 * S, seed + 2)[5] - .5
    line = (base + n1 * H * .56 + n2 * rough * 2.0).astype(np.float32)
    m = sc.p.warp(below(sc.p.h, sc.p.w, line * S), 1.4 * S, .32 * S)
    a = pigment(sc, m, seed + 5, rim=.60, inner=smooth(H - 38, H - 22, sc.yy), size=(26, 240))
    # the brush lifting off: a few dry strokes past the edge
    dry = np.zeros_like(m)
    r = rng(seed + 9)
    for i in range(7):
        x0 = r.random() * W
        ln = 90 + r.random() * 260
        u = np.clip(1 - np.abs(((sc.xx - x0 + W / 2) % W) - W / 2) / (ln / 2), 0, 1) ** .5
        y = line - (3.5 + r.random() * 5.5)
        th = 1.0 + r.random() * 2.2
        s = np.exp(-((sc.yy - y[None, :]) / th) ** 2) * u
        dry = np.maximum(dry, s)
    dry = dry * smooth(.46, .60, 1 - sc.p.tooth + (.5 - noise(sc.p.h * 4, sc.p.w, 2.0, 4 * S, 60 * S, seed + 11)[::4][:sc.p.h]) * .5)
    return over_flat(np.maximum(a, dry * .34), sc.yy, TOP_EDGE)


def foot(W=1500, S=1.0, seed=117, H=96):
    """The bottom of a band. It thins out into the paper, the way each hill does where the next one starts."""
    sc = Scene(W, H, S, seed)
    up = H - sc.yy                       # page pixels from the outer edge
    drift = noise(sc.p.h * 4, sc.p.w, 2.5, 40 * S, 620 * S, seed + 1)[::4][:sc.p.h] - .5
    cloud = noise(sc.p.h * 3, sc.p.w, 2.2, 14 * S, 190 * S, seed + 2)[::3][:sc.p.h] - .5
    edge = noise(8, sc.p.w, 2.5, 90 * S, 900 * S, seed + 3)[3] - .5
    wet = np.clip((up - 4 - edge[None, :] * 26 - drift * 26) / 64, 0, 1)
    wet = wet * wet * (3 - 2 * wet)
    thin = 1 - wet
    a = BODY * wet * (1 + thin * (cloud * 1.1 + .7 * (.5 - sc.p.tooth)))   # thin paint settles in the valleys of the paper
    settled = smooth(50, 74, up)
    a = a * (1 - settled) + BODY * settled
    return over_flat(np.clip(a, 0, BODY * 1.15) * smooth(0, 7, up), up, FOOT)


def mask_save(a, path, q=60, aq=70):
    """Opacity only. The colour is black and never seen."""
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8), 'L')
    z = Image.new('L', im.size, 0)
    Image.merge('RGBA', (z, z, z, im)).save(path, quality=q, alpha_quality=aq, method=6)
