from scenes import *

DAY = dict(wall='#f3dfbf', wall2='#e6c79c', dw=.42, shade='#b98f68', cover='#fffaf0', roof='#c9774f', roof2='#a4553a', dr=.95,
           door='#2f6b62', dd=1.0, pane='#6d9297', dp=.95, bar='#fff8ea', sill='#fff4e0', cat='#2a2420', cloth='#ffffff', cloth_a=1,
           rope='#7d8f86', peg='#c08a4e', c1='#cfe0dd', c2='#e2a63f', c3='#d8cdbb', c4='#6ea39b')
DUSKY = dict(NIGHT, wall='#7f9892', wall2='#5f7f79', cover='#a5b8b0', dw=.75, bar='#8ea69f', sill='#8ea69f', cloth='#a5b8b1', c1='#93aaa6', c3='#a4b5ae', c4='#5f857f')


def dawn_hills(W, H, S, hx, k, pal, cols, seed=3, lit=False, flip=False, fade=(.02, .34), leaf=('#5d6f52', '#7fa98a', '#5f8f74'), rise=0, tree_dx=128, smoke='#d9dfdc'):
    """The far hills with the house on them, on clear ground. Fades out sideways like a vignette."""
    c = W / 2
    sc = Scene(W, H, S, seed)
    sc.s.t = np.ones_like(sc.s.t) * hexrgb(cols[0])
    y0 = H - 168
    far = hills(sc, [(0, y0 + 176), (c * .40, y0 + 150), (c * .64, y0 + 92), (c * .84, y0 + 50), (c * 1.08, y0 + 62), (c * 1.40, y0 + 34), (c * 1.72, y0 + 64), (W, y0 + 84)], 5)
    hxp = c + hx
    pts = sorted([(0, y0 + 190), (c * .44, y0 + 172), (c * .74, y0 + 118), (hxp - 190 * k, y0 + 104), (hxp + 8, y0 + 92 - rise), (hxp + 210 * k, y0 + 106), (W, y0 + 140)])
    mid = hills(sc, pts, 9)
    m1 = lay_hill(sc, far, cols[0], cols[1], 84, 101, rim=.22, patch=.05, grain=.035)
    # what stands on the middle hill
    b = yat(sc, mid, hxp) + 2.5
    tx = hxp - tree_dx * k * (-1 if flip else 1)
    tb = yat(sc, mid, tx) + 2
    before = sc.s.t.copy()
    puffs = np.zeros((sc.p.h, sc.p.w), np.float32)
    for dx, dy, rr, a in [(26, -99, 4, .5), (31, -110, 6, .38), (38, -122, 8.5, .26), (49, -134, 11, .15)]:
        puffs = np.maximum(puffs, a * np.exp(-(((sc.xx - hxp - dx * k) / (rr * k * 1.25)) ** 2 + ((sc.yy - b - dy * k) / (rr * k)) ** 2) * 1.4))
    crown = [(0, -.72, .62, .44), (-.20, -.60, .40, .32), (.21, -.62, .40, .34), (.02, -.90, .38, .26)]
    under = np.zeros((sc.p.h, sc.p.w), np.float32)
    for i, (dx, dy, w, hh) in enumerate(crown):
        under = np.maximum(under, stroke_blob(sc, tx + dx * 92 * k, tb + dy * 92 * k, w * 92 * k, hh * 92 * k, 60 + i))
    sc.s.gouache(under, '#dcebd9' if not lit else '#4f7a70', 1.0, warp=(1.8, .7))
    tree(sc, tx, tb, 92 * k, leaf[0], leaf[1], leaf[2], .95, seed=60)
    house(sc, hxp, b, k, pal, lit=lit, cat=False)
    side = -1 if flip else 1
    washing(sc, tx + 3 * k * side, tb - 34 * k, hxp - 47 * k * side, b - 37 * k, k, pal)
    things = smooth(.01, .06, np.abs(sc.s.t - before).max(axis=2))
    things = np.where(blur(things, .5 * S) > .04, np.maximum(things, 0), 0)
    grass(sc, mid, 0, W, int(W / 9), cols[4], 91, tall=(1.8, 4.6), width=.5, amount=.9)
    m2 = lay_hill(sc, mid, cols[2], cols[3], 74, 131, rim=.26, patch=.06, grain=.035)
    if lit:
        wx, wy = hxp + 28.7 * k, b - 24 * k
        halo = np.exp(-(((sc.xx - wx) / (26 * k)) ** 2 + ((sc.yy - wy) / (24 * k)) ** 2))
        sc.s.glow(halo, '#c07f2e', .16)
        spill = np.exp(-(((sc.xx - wx - 6 * k) / (30 * k)) ** 2 + ((sc.yy - b - 7 * k) / (6 * k)) ** 2)) * m2
        sc.s.glow(spill, '#d0913a', .4)
    a = np.maximum.reduce([m1, m2, things])
    rgb = np.clip(sc.s.t, 0, 1)
    pa = puffs * (1 - a)
    rgb = mix(rgb, hexrgb(smoke), np.where(a < .02, 1, pa / np.maximum(pa + a, 1e-3)))
    a = np.maximum(a, pa)
    d = np.abs(sc.xx - c) / c
    v = noise(sc.p.h, sc.p.w, 2.6, 60 * S, 500 * S, seed + 40) - .5
    a = a * (1 - smooth(1 - fade[1], 1 - fade[0], d + v * .16))
    a = a * (1 - smooth(H - 64, H - 6, sc.yy + v * 40))
    return np.dstack([rgb, np.clip(a, 0, 1)]), (hxp + 20 * k, b - 35 * k)


def sun(D, S, core='#F0B24A', deep='#E8983A', dens=.5, seed=21, pad=14):
    n = D + pad * 2
    sc = Scene(n, n, S, seed)
    m = sc.s.wash(sc.disc(n / 2, n / 2, D / 2), core, dens, edge=.75, edge_w=1.8, cloud=.3, warp=(3.2, .7))
    sc.s.glazes(m, deep, dens * .20, n=3, size=(40, 210), cover=.45, edge=.9)
    t = np.clip(sc.s.t, 0, 1)
    a = m
    c = np.where(a[..., None] > .02, (t - (1 - a[..., None])) / np.maximum(a[..., None], .02), hexrgb(core))
    return np.dstack([np.clip(c, 0, 1), a])


def sky(W, H, S, seed=31, tones=('#F7CE80', '#F3B596', '#FBE3B4'), cx=.5, cy=.66, amt=1.0):
    """Sideways pulls of dilute paint around where the sun comes up. Clear at every edge."""
    sc = Scene(W, H, S, seed)
    dx = (sc.xx - W * cx) / (W * .5)
    dy = (sc.yy - H * cy) / np.where(sc.yy < H * cy, H * .66, H * .40)
    r = np.hypot(dx, dy)
    v = noise(sc.p.h * 3, sc.p.w, 2.9, 90 * S, 900 * S, seed + 3)[::3][:sc.p.h] - .5
    wet = 1 - smooth(.10, .96, r + v * .42)
    t1 = tex(sc, seed + 50, size=(90, 620), stretch=2.4, n=4)
    t2 = tex(sc, seed + 90, size=(70, 420), stretch=3.2, n=3)
    a = wet * (.62 + .62 * t1)
    m = np.ones((sc.p.h, sc.p.w), np.float32)
    sc.s.wash(m, tones[0], .30 * amt, edge=0, cloud=.12, gran=.22, wet=a, warp=None)
    low = smooth(H * .22, H * .74, sc.yy)
    sc.s.wash(m, tones[1], .26 * amt, edge=0, cloud=.2, gran=.22, wet=wet * low * (.45 + .9 * t2), warp=None)
    edge = np.clip(1 - np.abs(t1 - blur(t1, 1.2 * S)) * 0, 0, 1)
    rgba = sc.s.rgba()
    clear = smooth(0, 60, sc.xx) * smooth(0, 60, W - sc.xx) * smooth(0, 40, sc.yy) * smooth(0, 40, H - sc.yy)
    rgba[..., 3] *= clear
    return rgba


def moon(D, S, seed=23, pad=90):
    """A full moon, low, with the light it throws on the damp air."""
    n = D + pad * 2
    sc = Scene(n, n, S, seed)
    m = sc.p.warp(sc.disc(n / 2, n / 2, D / 2), 2.4 * S, .4 * S)
    t = tex(sc, seed, size=(40, 200), stretch=1.0, n=4)
    v = noise(sc.p.h, sc.p.w, 2.8, 40 * S, 260 * S, seed + 4)
    c = mix(np.ones((sc.p.h, sc.p.w, 3), np.float32) * hexrgb('#efe3bd'), hexrgb('#c9c2a0'), np.clip(.16 + .50 * (t - .5) + 1.0 * (v - .5), 0, 1))
    c = c * (1 + .05 * 2 * (sc.p.tooth - .5))[..., None]
    rr = np.hypot(sc.xx - n / 2, sc.yy - n / 2)
    halo = np.exp(-np.clip(rr - D / 2, 0, None) / 26.0) * .26 * smooth(0, 30, n / 2 - rr)
    a = np.maximum(m * .93, halo)
    c = mix(np.ones_like(c) * hexrgb('#d9cf9f'), c, m)
    return np.dstack([np.clip(c, 0, 1), np.clip(a, 0, 1)])


DAYC = ('#a9c8bd', '#e4efe9', '#8ab1a2', '#d6e6df', '#7fa695')
DUSKC = ('#2c4f4c', '#1b3330', '#284944', '#1b302b', '#33574f')
