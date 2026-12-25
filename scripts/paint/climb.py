"""The hill the five ages climb. A mask, one for laptops and one for phones. The crest follows rise(),
which the page's footpath and stops use too, so the families sit on it at any width."""
from ground import *
KX = [-.45, -.30, 0, .20, .40, .60, .80, 1.0, 1.30, 1.45]
KY = [-.10, -.06, 0, .18, .42, .70, 1.0, 1.24, 1.42, 1.46]


def rise(u):
    """Height at u (0 = first stop, 1 = right edge of the row), as a share of the climb. Monotone cubic."""
    x, y = np.array(KX), np.array(KY)
    h = np.diff(x); d = np.diff(y) / h
    m = np.zeros_like(x)
    m[1:-1] = [(0 if d[i - 1] * d[i] <= 0 else 2 / (1 / d[i - 1] + 1 / d[i])) for i in range(1, len(x) - 1)]
    m[0], m[-1] = d[0], d[-1]
    i = np.clip(np.searchsorted(x, u, side='right') - 1, 0, len(x) - 2)
    t = (u - x[i]) / h[i]
    return ((2 * t ** 3 - 3 * t ** 2 + 1) * y[i] + (t ** 3 - 2 * t ** 2 + t) * h[i] * m[i]
            + (-2 * t ** 3 + 3 * t ** 2) * y[i + 1] + (t ** 3 - t ** 2) * h[i] * m[i + 1])


def climb(row, up, H, S, seed, foot, tall):
    """row: width of the row in px. up: the whole climb. foot: how far the first crest sits above the bottom."""
    W = int(row * 1.6)
    sc = Scene(W, H, S, seed)
    u = (np.arange(sc.p.w) / S - row * .3) / row
    c = (H - foot - rise(u) * up).astype(np.float32)
    n = noise(8, sc.p.w, 2.3, 16 * S, 240 * S, seed + 1)[3] - .5
    c = c + n * (4.4 if row > 600 else 2.4)
    m = sc.p.warp(below(sc.p.h, sc.p.w, c * S), 1.3 * S, .32 * S)
    a = pigment(sc, m, seed + 5, rim=.52, patch=.17, size=(30, 260))
    down = (sc.yy - c[None, :]) / (H - c[None, :])
    mist = 1 - smooth(.42, .97, down + .12 * (noise(sc.p.h * 3, sc.p.w, 2.8, 40 * S, 420 * S, seed + 8)[::3][:sc.p.h] - .5) * 2)
    a = a * mist * (1.18 - .30 * smooth(0, .5, down))
    g = grass_mask(sc, c, int(W / (11 if row > 600 else 8)), seed + 9, tall=tall, width=.7)
    a = np.maximum(a, g * .72)
    ends = smooth(0, W * .10, sc.xx) * smooth(0, W * .10, W - sc.xx)
    return np.clip(a, 0, 1) * ends
