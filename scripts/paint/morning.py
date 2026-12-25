"""The strip under every inner page's title: the footer's hill, in the morning.

Four places on it: the house (the same spot on the screen as the night at the foot of the page), the big
tree with the swing, the mailbox where the path starts, and a bare stretch. The sky is clear so the title
sits above it on plain paper. The ground dries to exactly --wash at the bottom, so a tinted section can
carry straight on from it.
"""
from dawn import *
from places import *
from ground import pigment, grass_mask, BODY


def over(top, under):
    a, b = top[..., 3:], under[..., 3:]
    o = a + b * (1 - a)
    c = (top[..., :3] * a + under[..., :3] * b * (1 - a)) / np.maximum(o, 1e-4)
    return np.dstack([c, o[..., 0]])


def place(small, H, W, x, y):
    out = np.zeros((H, W, 4), np.float32)
    h, w = small.shape[:2]
    x, y = int(round(x)), int(round(y))
    x0, y0, x1, y1 = max(0, x), max(0, y), min(W, x + w), min(H, y + h)
    out[y0:y1, x0:x1] = small[y0 - y:y1 - y, x0 - x:x1 - x]
    return out


def scene(W, H, S, hx, k, near, far, mid, light, pal, cols, paper, pig, leaf, under_leaf, smoke, lit=False, flip=False, seed=3, tree_dx=128, blades=(2.2, 7), what='house', away=176):
    c = W / 2
    paper, pig = hexrgb(paper), hexrgb(pig)
    sc = Scene(W, H, S, seed)
    sc.s.t = np.ones_like(sc.s.t) * hexrgb(cols[1])
    farl = hills(sc, far, 5)
    midl = hills(sc, mid, 9)
    c3 = hills(sc, near, 12, .9)
    m1 = lay_hill(sc, farl, cols[0], cols[1], 62, 101, rim=.20, patch=.05, grain=.035)
    m2 = lay_hill(sc, midl, cols[2], cols[3], 62, 131, rim=.24, patch=.06, grain=.035)
    hxp = c + hx
    side = -1 if flip else 1
    b = yat(sc, c3, hxp) + 2.5
    tx = hxp - tree_dx * k * side
    tb = yat(sc, c3, tx) + 2
    before = sc.s.t.copy()
    puffs = np.zeros((sc.p.h, sc.p.w), np.float32)
    # the house: here, or small on the next hill, at the other end of the path
    hk, hhx = (k, hxp) if what == 'house' else (.42 * k, hxp + away)
    hb = b if what == 'house' else yat(sc, midl, hhx) + 11 * k
    for dx, dy, rr, a in [(26, -99, 4, .5), (31, -110, 6, .36), (38, -122, 8.5, .24), (49, -134, 11, .13)] if what in ('house', 'mailbox') else []:
        puffs = np.maximum(puffs, a * np.exp(-(((sc.xx - hhx - dx * hk) / (rr * hk * 1.25)) ** 2 + ((sc.yy - hb - dy * hk) / (rr * hk)) ** 2) * 1.4))
    dirt = '#f4e3c2' if not lit else '#7d7359'
    if what == 'swing':
        big = 116 * k
        oak(sc, hxp, b, big, leaf[0], leaf[1], leaf[2], under_leaf, .95 if not lit else .62)
        swing(sc, hxp - .36 * big, b - .462 * big, .335 * big, k, pal['rope'], '#c98a4b' if not lit else '#8d6a48')
        kite(sc, hxp + .47 * big, b - .70 * big, 1.02 * k, ('#e2a63f', '#c9774f', '#e2a63f', '#c9774f') if not lit else ('#a77f3c', '#83523f', '#a77f3c', '#83523f'), '#7a6650' if not lit else '#a08f6d')
    elif what == 'mailbox':
        way = ribbon(sc, [(hhx + .4 * hk, hb, 6 * hk), (hhx - 3 * k, hb + 5 * k, 4 * k), (hhx - 34 * k, hb + 11 * k, 7 * k), (hhx - 60 * k, hb + 17 * k, 9 * k), (hhx - 62 * k, hb + 26 * k, 12 * k), (hhx - 92 * k, hb + 40 * k, 14 * k)])
        sc.s.gouache(way * m2, dirt, .85, warp=(1.0, .4))
        tree(sc, hhx - 38 * k, hb + 1, 40 * k, leaf[0], leaf[1], leaf[2], .85, seed=60)
        house(sc, hhx, hb, hk, pal, lit=lit, cat=False)
        mailbox(sc, hxp, b, .98 * k, pal, '#a8794c' if not lit else '#5d5140')
    elif what == 'house':
        crown = [(0, -.72, .62, .44), (-.20, -.60, .40, .32), (.21, -.62, .40, .34), (.02, -.90, .38, .26)]
        under = np.zeros((sc.p.h, sc.p.w), np.float32)
        for i, (dx, dy, w, hh) in enumerate(crown):
            under = np.maximum(under, stroke_blob(sc, tx + dx * 92 * k, tb + dy * 92 * k, w * 92 * k, hh * 92 * k, 60 + i))
        sc.s.gouache(under, under_leaf, 1.0, warp=(1.8, .7))
        tree(sc, tx, tb, 92 * k, leaf[0], leaf[1], leaf[2], .95, seed=60)
        house(sc, hxp, b, k, pal, lit=lit, cat=False)
        washing(sc, tx + 3 * k * side, tb - 34 * k, hxp - 47 * k * side, b - 37 * k, k, pal)
    things = smooth(.01, .06, np.abs(sc.s.t - before).max(axis=2))
    # the ground: the same pigment the page mixes, settled to --wash at the bottom
    m3 = sc.p.warp(below(sc.p.h, sc.p.w, c3 * S), 1.4 * S, .34 * S)
    a3 = pigment(sc, m3, 210, rim=.42, patch=.15, inner=smooth(H - 46, H - 14, sc.yy))
    g = grass_mask(sc, c3, int(W / 9), 92, tall=blades, width=.75) * (1 - smooth(H - 40, H - 12, sc.yy))
    for x, w, d in [(hxp, 60 * k, .20), (tx, 30 * k, .16)] if what == 'house' else [(hxp, 44 * k, .22)] if what == 'swing' else [(hxp, 15 * k, .22)] if what == 'mailbox' else []:
        y = yat(sc, c3, x) + 7
        a3 = a3 + d * m3 * np.exp(-(((sc.xx - x) / w) ** 2 + ((sc.yy - y) / 5.5) ** 2) ** 1.5) * (.75 + .5 * (.5 - sc.p.tooth))
    a3 = np.clip(np.maximum(a3, g * .72), 0, 1)
    cut = np.maximum(m3, np.clip(g * 1.25, 0, 1))
    earth = paper * (1 - a3[..., None]) + pig * a3[..., None]
    if what == 'mailbox':
        y1 = yat(sc, c3, hxp + 52 * k)
        way = ribbon(sc, [(hxp + 58 * k, y1 - 5, 12 * k), (hxp + 51 * k, y1 + 3 * k, 17 * k), (hxp + 26 * k, y1 + 11 * k, 25 * k), (hxp + 16 * k, y1 + 20 * k, 36 * k), (hxp - 22 * k, y1 + 36 * k, 58 * k), (hxp - 96 * k, y1 + 66 * k, 100 * k)], 14)
        way = sc.p.warp(way, 1.6 * S, .5 * S) * (1 - smooth(H - .27 * H, H - .10 * H, sc.yy)) * (.86 + .5 * (.5 - sc.p.tooth))
        earth = mix(earth, hexrgb(dirt), np.clip(way * (1 - np.clip(g * 1.1, 0, 1)), 0, 1) * (.92 if not lit else .5))
    sc.s.t = mix(sc.s.t, earth, cut)
    if lit and what != 'swing':
        wx, wy = hhx + 28.7 * hk, hb - 24 * hk
        halo = np.exp(-(((sc.xx - wx) / (26 * hk)) ** 2 + ((sc.yy - wy) / (24 * hk)) ** 2))
        sc.s.glow(halo, '#c07f2e', .16)
        spill = np.exp(-(((sc.xx - wx - 6 * hk) / (30 * hk)) ** 2 + ((sc.yy - hb - 7 * hk) / (6 * hk)) ** 2)) * (m3 if what == 'house' else m2 * (1 - cut))
        sc.s.glow(spill, '#d0913a', .4)
    a = np.maximum.reduce([m1, m2, cut, things])
    rgb = np.clip(sc.s.t, 0, 1)
    pa = puffs * (1 - a)
    rgb = mix(rgb, hexrgb(smoke), np.where(a < .02, 1, pa / np.maximum(pa + a, 1e-3)))
    a = np.maximum(a, pa)
    flat = paper * (1 - BODY) + pig * BODY
    rgb = mix(rgb, flat, smooth(H - 14, H - 2, sc.yy))
    land = np.dstack([rgb, np.clip(a, 0, 1)])
    # behind the hills: the light, and whatever is coming up
    behind = np.zeros_like(land)
    if light['kind'] == 'sun':
        r = light['r']
        w, h = light['sky']
        sk = sky(w, h, 1.0, tones=('#F9D78F', '#F3BFA4', '#FBE3B4'), cy=.62, amt=light.get('amt', .9))
        im = Image.fromarray((sk * 255).astype(np.uint8), 'RGBA').resize((int(w * S), int(h * S)), Image.LANCZOS)
        behind = place(np.asarray(im, np.float32) / 255, sc.p.h, sc.p.w, (c + light['x'] - w / 2) * S, (light['y'] - h * .62) * S)
        disc = sun(r * 2, S, core='#F5C063', deep='#EFA648', dens=.50)
    else:
        r = light['r']
        disc = moon(r * 2, S, pad=40)
    if what:      # on the bare stretch people stand where it would be, and it would only show between them
        behind = over(place(disc, sc.p.h, sc.p.w, (c + light['x']) * S - disc.shape[1] / 2, light['y'] * S - disc.shape[0] / 2), behind)
    top = smooth(0, 26, sc.yy)
    behind[..., 3] *= top
    return over(land, behind)


LEAF = ('#5d6f52', '#7fa98a', '#5f8f74')
DARKLEAF = ('#22403a', '#33605a', '#224a45')
DAYH = ('#b4d0c6', '#e6f0eb', '#98bdaf', '#dbe9e3')
DUSKH = ('#26443f', '#1a302c', '#28493f', '#1d352f')


def wide(theme, what='house'):
    W, H = 1920, 236
    c = W / 2
    hx, k = 300, 1.15
    far = [(0, 100), (c * .42, 82), (c * .80, 98), (c * 1.18, 72), (c * 1.66, 88), (W, 100)]
    mid = [(0, 134), (c * .46, 116), (c * .96, 132), (c + 170, 122), (c + 560, 108), (W, 134)]
    near = [(0, 180), (c * .55, 168), (c + hx - 172, 160), (c + hx + 10, 147), (c + hx + 190, 158), (W, 180)]
    if theme == 'day':
        return scene(W, H, 1.35, hx, k, near, far, mid, dict(kind='sun', x=-40, y=96, r=54, sky=(1180, 300)), DAY, DAYH, '#ffffff', '#b7d8cb', LEAF, '#dcebd9', '#d9dfdc', what=what)
    return scene(W, H, 1.35, hx, k, near, far, mid, dict(kind='moon', x=-40, y=78, r=36), DUSKY, DUSKH, '#142522', '#3b5f55', DARKLEAF, '#4f7a70', '#4c6a66', lit=bool(what), what=what)


def phone(theme, what='house'):
    W, H = 640, 172
    c = W / 2
    hx, k = 74, .82
    far = [(0, 70), (c * .5, 54), (c * .95, 70), (c * 1.4, 50), (W, 70)]
    mid = [(0, 96), (c * .6, 82), (c * 1.1, 94), (c * 1.6, 80), (W, 96)]
    near = [(0, 126), (c - 110, 120), (c + hx - 60, 114), (c + hx + 6, 108), (c + hx + 130, 116), (W, 126)]
    if theme == 'day':
        return scene(W, H, 2.0, hx, k, near, far, mid, dict(kind='sun', x=-20, y=70, r=34, sky=(560, 200)), DAY, DAYH, '#ffffff', '#b7d8cb', LEAF, '#dcebd9', '#d9dfdc', what=what, away=84, flip=True, tree_dx=112, blades=(1.6, 5))
    return scene(W, H, 2.0, hx, k, near, far, mid, dict(kind='moon', x=-20, y=58, r=24), DUSKY, DUSKH, '#142522', '#3b5f55', DARKLEAF, '#4f7a70', '#4c6a66', lit=bool(what), what=what, away=84, flip=True, tree_dx=112, blades=(1.6, 5))


JOBS = {}
for name, what in (('house', 'house'), ('swing', 'swing'), ('mailbox', 'mailbox'), ('hills', None)):
    JOBS.update({name: (wide, 'day', what), f'{name}-phone': (phone, 'day', what), f'{name}-dark': (wide, 'dark', what), f'{name}-dark-phone': (phone, 'dark', what)})
