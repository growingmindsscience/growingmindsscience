"""The doorframe where a family pencils in how tall everyone is. We are inside the house from the hill:
its green door stands open, and the hill is outside."""
from ground import *

DAYDOOR = dict(wood='#fcf4e3', tone='#efdab4', line='#a9814f', shade='#c9a270', deep='#8d6740', light='#fffcf4',
               step='#c89c67', step2='#a57746',
               sky=('#fdf8ec', '#fcebcb', '#fad9ab'), far=('#b9d3c6', '#e4eee6'), near=('#9fc3b1', '#d3e5da'),
               leaf='#3c7263', leaf2='#285448', leaflight='#7fae9b', leafdark='#183a32', brass='#e2ab4a', brass2='#9a6a24')
NIGHTDOOR = dict(wood='#c9c2ab', tone='#ab9f80', line='#6f583a', shade='#7d6a4c', deep='#4c3c28', light='#ddd7c2',
                 step='#8a6a45', step2='#5f472d',
                 sky=('#21474d', '#3b5f5f', '#b98a57'), far=('#27484a', '#31595a'), near=('#1d3b38', '#294c47'),
                 leaf='#24493f', leaf2='#17332c', leaflight='#4f7a6b', leafdark='#0e231e', brass='#c8913c', brass2='#7a531d')


def streaks(sc, seed, vertical=True, size=(10, 240), pull=7.0, n=3):
    """Glaze patches pulled along the grain, 0..1."""
    h, w, S = sc.p.h, sc.p.w, sc.S
    out = np.zeros((h, w), np.float32)
    a, b = (h, w) if vertical else (w, h)
    bb = max(16, int(b * pull))
    for i in range(n):
        z = noise(a, bb, 2.6, size[0] * S, size[1] * S, seed + 31 * i)
        xi = np.linspace(0, bb - 1, b)
        x0 = np.floor(xi).astype(int)
        fr = (xi - x0)[None, :]
        z = z[:, x0] * (1 - fr) + z[:, np.minimum(x0 + 1, bb - 1)] * fr
        z = smooth(.485, .515, z)
        out += (z if vertical else z.T) / n
    return out


def groove(sc, at, w, seed, vertical=True, lo=None, hi=None):
    """A moulding line drawn with the tip of the brush: it swells and thins and never runs quite straight."""
    S = sc.S
    n = sc.p.h if vertical else sc.p.w
    wob = (noise(8, n, 2.6, 60 * S, 700 * S, seed)[3] - .5) * 3.0
    vary = .45 + 1.05 * noise(8, n, 2.0, 26 * S, 300 * S, seed + 1)[5]
    if vertical:
        d = (sc.xx - at - wob[:, None]) / (w * (.75 + .5 * vary[:, None]))
        a = np.exp(-d ** 2) * vary[:, None]
        t = sc.yy
    else:
        d = (sc.yy - at - wob[None, :]) / (w * (.75 + .5 * vary[None, :]))
        a = np.exp(-d ** 2) * vary[None, :]
        t = sc.xx
    if lo is not None:
        a = a * (t > lo)
    if hi is not None:
        a = a * (t < hi)
    return np.clip(a, 0, 1)


# Narrower, so that on a phone the whole doorway is on the screen, door and all.
PHONE = dict(W=390, S=2.0, post=(10, 134, 145), hung=(333, 383))


def door(pal, W=480, H=436, S=1.5, seed=81, post=(14, 158, 172), hung=(408, 473)):
    """post: its two sides and the inside of its jamb. hung: the door's hinge, and the edge that swung towards us."""
    sc = Scene(W, H, S, seed)
    x, y = sc.xx, sc.yy
    (L, R, J), (K, F) = post, hung
    T, B = 56, H - 16               # under the header board, top of the step
    col = np.ones((sc.p.h, sc.p.w, 3), np.float32) * hexrgb(pal['sky'][1])
    alpha = np.zeros((sc.p.h, sc.p.w), np.float32)
    w1 = (.7 * S, .16 * S)          # painted wood keeps its edges: hardly any wander

    def lay(mask, c, a=1.0):
        nonlocal col, alpha
        m = np.clip(mask * a, 0, 1)
        out = m + alpha * (1 - m)
        col = np.where(out[..., None] > 1e-4, (c * m[..., None] + col * (alpha * (1 - m))[..., None]) / np.maximum(out, 1e-4)[..., None], col)
        alpha = out

    def wood(vertical, sd, base=pal['wood'], tone=pal['tone'], k=1.0):
        t = streaks(sc, sd, vertical)
        fine = streaks(sc, sd + 5, vertical, size=(5, 120), pull=22, n=2)
        c = np.ones((sc.p.h, sc.p.w, 3), np.float32) * hexrgb(base)
        c = mix(c, hexrgb(tone), np.clip((.10 + .52 * (t - .30) + .20 * (fine - .5)) * k, 0, 1))
        return c * (1 + .035 * 2 * (sc.p.tooth - .5))[..., None]

    def rimmed(m, c, k=.42, ink=pal['line']):
        pooled = m * np.clip(1 - blur(m, 1.2 * S), 0, 1) * 2
        vary = smooth(.25, .75, noise(sc.p.h, sc.p.w, 2.2, 30 * S, 300 * S, seed + 77))
        return mix(c, hexrgb(ink), np.clip(pooled ** 1.3 * k * (.4 + .9 * vary), 0, 1))

    # outside: early light, and the hill
    drift = noise(sc.p.h * 2, sc.p.w, 2.8, 40 * S, 420 * S, seed + 2)[::2][:sc.p.h] - .5
    u = np.clip((y - T) / 210 + drift * .5, 0, 1)
    c = mix(np.ones_like(col) * hexrgb(pal['sky'][0]), hexrgb(pal['sky'][1]), smooth(0, .62, u))
    c = mix(c, hexrgb(pal['sky'][2]), smooth(.5, 1.0, u) * .85)
    c = c * (1 + .05 * (sc.p.tooth - .5))[..., None]
    for pts, tones, sd, thick in (([(J - 10, 262), (J + 70, 244), (J + 160, 258), (K + 20, 240)], pal['far'], 5, 90),
                                  ([(J - 10, 318), (J + 60, 312), (J + 150, 296), (K + 20, 300)], pal['near'], 9, 150)):
        line = hills(sc, pts, seed + sd, .9)
        m = sc.p.warp(below(sc.p.h, sc.p.w, line * S), 1.2 * S, .3 * S)
        depth = np.clip((y - line[None, :]) / thick, 0, 1)
        t = tex(sc, seed + sd, size=(24, 220), stretch=2.4) - .5
        h = mix(np.ones_like(col) * hexrgb(tones[0]), hexrgb(tones[1]), np.clip(depth ** .8 + t * .35, 0, 1))
        rim = m * np.clip(1 - blur(m, 1.6 * S), 0, 1) * 2
        h = h * (1 - .20 * np.clip(rim, 0, 1) ** 1.3)[..., None] * (1 + .06 * (sc.p.tooth - .5))[..., None]
        c = mix(c, h, m)
    c = mix(c, hexrgb(pal['shade']), np.exp(-np.clip(y - T, 0, None) / 9.0) * .30)       # shade under the header
    lay(sc.poly([(J - 6, T - 4), (K + 10, T - 4), (K + 10, B + 4), (J - 6, B + 4)]), c)

    # the step the family sits on
    step = sc.p.warp(sc.poly([(6, B + 1), (F - 3, B), (F - 4, H - 3), (6, H - 2)]), *w1)
    c = wood(False, seed + 40, pal['step'], pal['step2'], 1.5)
    c = mix(c, hexrgb(pal['light']), np.exp(-((y - B - 2.5) / 1.6) ** 2) * .40)
    lay(step, rimmed(step, c, .6))
    # inside of the jamb, in shade
    jamb = sc.p.warp(sc.poly([(R - 2, T - 2), (J, T - 2), (J, B + 1), (R - 2, B + 1)]), *w1)
    c = wood(True, seed + 50, pal['shade'], pal['deep'], .75)
    c = mix(c, hexrgb(pal['sky'][1]), smooth(R + 5, J, x) * .45)
    lay(jamb, c)
    # the post
    post = sc.p.warp(sc.poly([(L, T - 3), (R, T - 3), (R + .6, B + 2), (L - .6, B + 2)]), *w1)
    c = wood(True, seed + 4)
    for at, w, a in ((L + 7, 1.0, .55), (L + 10.5, 1.8, .26), (R - 8, 1.0, .60), (R - 12, 2.0, .28)):
        c = mix(c, hexrgb(pal['line']), groove(sc, at, w, seed + int(at)) * a)
    c = mix(c, hexrgb(pal['light']), groove(sc, L + 14.5, 1.6, seed + 9) * .55)
    c = mix(c, hexrgb(pal['light']), groove(sc, R - 16.5, 1.4, seed + 12) * .5)
    c = mix(c, hexrgb(pal['shade']), smooth(R - 7, R + 1, x) * .34)
    c = mix(c, hexrgb(pal['shade']), np.exp(-np.clip(y - T, 0, None) / 5.0) * .62)      # the shadow under the board
    r = rng(seed + 1)
    for _ in range(12):             # scuffs low down, where shoes and toys go
        sx, sy = L + 22 + r.random() * 96, B - 6 - r.random() ** 1.5 * 56
        ln, sl = 3 + r.random() * 9, (r.random() - .5) * .5
        s = np.exp(-(((x - sx) / ln) ** 2 + ((y - sy - (x - sx) * sl) / .8) ** 2)) * smooth(.35, .6, sc.p.tooth)
        c = mix(c, hexrgb(pal['deep']), np.clip(s * .42, 0, 1))
    lay(post, rimmed(post, c))
    # the far jamb, which the door hangs from
    jamb = sc.p.warp(sc.poly([(K - 5, T - 2), (K + 5, T - 2), (K + 5, B + 1), (K - 5, B + 1)]), *w1)
    lay(jamb, rimmed(jamb, wood(True, seed + 52, pal['tone'], pal['shade'], .8), .5))
    # the header board, with its cap
    lay(sc.p.warp(sc.poly([(R - 4, T - 2), (K + 6, T - 2), (K + 6, T + 7), (R - 4, T + 7)]), *w1), wood(False, seed + 55, pal['shade'], pal['deep'], .7), .80)
    board = sc.p.warp(sc.poly([(8, 14), (F - 3, 13.5), (F - 3, T), (8, T)]), *w1)
    c = wood(False, seed + 60)
    c = mix(c, hexrgb(pal['line']), groove(sc, T - 7, 1.0, seed + 61, False) * .42)
    c = mix(c, hexrgb(pal['shade']), np.exp(-np.clip(y - 15, 0, None) / 4.0) * .55)
    lay(board, rimmed(board, c))
    cap = sc.p.warp(sc.poly([(4, 5), (F + 1.5, 4.5), (F, 15), (5.5, 15)]), *w1)
    c = wood(False, seed + 70)
    c = mix(c, hexrgb(pal['light']), np.exp(-((y - 7) / 1.8) ** 2) * .7)
    lay(cap, rimmed(cap, c, .6))

    # the front door itself, swung open towards us, so its near edge is the taller one
    def on(p, q):
        """p across the door from its hinge, q down it, 0 to 1 each."""
        e = p / (p + (1 - p) * 1.16)                # the far half of anything looks narrower
        top, foot_ = (T + 4) * (1 - e) + (T - 19) * e, (B - 1) * (1 - e) + (H - 3.5) * e
        return K + 2 + (F - K - 2) * e, top + (foot_ - top) * q
    shade = sc.p.warp(sc.poly([on(-.02, -.012), on(1.05, -.03), on(1.05, 1.012), on(-.02, 1.004)]), 2 * S, .4 * S)
    lay(blur(shade, 2.6 * S) * alpha, np.ones_like(col) * hexrgb(pal['deep']), .34)      # the shade it throws on the frame
    leaf = sc.p.warp(sc.poly([on(0, 0), on(1, 0), on(1, 1), on(0, 1)]), *w1)
    c = wood(True, seed + 90, pal['leaf'], pal['leaf2'], 1.25)
    c = mix(c, hexrgb(pal['leaflight']), (1 - smooth(K, K + 34, x)) * .30)               # light from outside, on the hinge side
    for q0, q1 in ((.07, .43), (.54, .925)):
        inner = sc.p.warp(sc.poly([on(.22, q0), on(.80, q0), on(.80, q1), on(.22, q1)]), *w1)
        c = mix(c, hexrgb(pal['leaf2']), inner * .42)
        for a, b, ink, w, k in ((on(.22, q0), on(.80, q0), 'leafdark', 1.5, .85), (on(.22, q0), on(.22, q1), 'leafdark', 1.3, .75),
                                (on(.80, q0), on(.80, q1), 'leaflight', 1.2, .60), (on(.22, q1), on(.80, q1), 'leaflight', 1.4, .70)):
            c = mix(c, hexrgb(pal[ink]), sc.p.warp(sc.line([a, b], w), *w1) * k)
    lay(leaf, rimmed(leaf, c, .55, pal['leafdark']))
    edge = sc.p.warp(sc.poly([on(1, 0), (F + 3.6, T - 17.4), (F + 3.6, H - 4.4), on(1, 1)]), *w1)
    lay(edge, rimmed(edge, wood(True, seed + 95, pal['leaflight'], pal['leaf'], .8), .5, pal['leafdark']))
    kx, ky = on(.905, .5)
    lay(sc.p.warp(sc.disc(kx, ky, 3.6, 6.2), *w1), np.ones_like(col) * hexrgb(pal['brass2']))
    knob = sc.disc(kx - 3.4, ky, 5.0, 5.4)
    c = mix(np.ones_like(col) * hexrgb(pal['brass']), hexrgb(pal['brass2']), smooth(-2, 6, (x - kx + 3.4) * .5 + (y - ky)))
    c = mix(c, hexrgb(pal['light']), np.exp(-(((x - kx + 5.2) / 1.5) ** 2 + ((y - ky + 2.2) / 1.3) ** 2)) * .85)
    lay(knob, rimmed(knob, c, .8, pal['brass2']))
    alpha = alpha * (x > 2.5)       # the paper wraps sideways: drop what came round from the right
    return np.dstack([np.clip(col, 0, 1), np.clip(alpha, 0, 1)])
