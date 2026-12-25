"""A small watercolor simulator: numpy and Pillow only.

Paint is modelled the way it behaves on cold-press paper. A wash has a thickness (pigment
density) at every point. The density pools into a dark line where the wet edge dried, drifts in
slow clouds, settles into the valleys of the paper, and skips the peaks when the brush runs dry.
Color comes from absorbing light (Beer-Lambert), so two glazes on top of each other deepen the
way glazes do instead of averaging to grey.
"""
import numpy as np
from PIL import Image, ImageDraw


def rng(seed):
    return np.random.default_rng(seed)


def noise(h, w, beta=2.0, lo=2.0, hi=None, seed=0):
    """Periodic 1/f^beta noise, 0..1 with mean near .5. Keeps wavelengths between lo and hi px."""
    f = np.hypot(np.fft.fftfreq(h)[:, None], np.fft.rfftfreq(w)[None, :])
    f[0, 0] = 1
    amp = f ** (-beta / 2)
    amp *= f <= 1.0 / lo
    if hi:
        amp *= 1 / (1 + (1.0 / (f * hi)) ** 6)
    amp[0, 0] = 0
    r = rng(seed)
    spec = amp * np.exp(2j * np.pi * r.random(f.shape))
    n = np.fft.irfft2(spec, s=(h, w))
    n /= n.std() + 1e-9
    return np.clip(.5 + n * .2, 0, 1).astype(np.float32)


def blur(a, s):
    """Gaussian blur. Wraps left to right, holds its edge value top to bottom."""
    if s <= 0:
        return a
    p = int(s * 4) + 2
    b = np.pad(a, ((p, p), (0, 0)), mode='edge')
    h, w = b.shape
    fy = np.fft.fftfreq(h)[:, None]
    fx = np.fft.rfftfreq(w)[None, :]
    g = np.exp(-2 * (np.pi * s) ** 2 * (fx ** 2 + fy ** 2))
    return np.fft.irfft2(np.fft.rfft2(b) * g, s=(h, w))[p:-p].astype(np.float32)


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def hexrgb(c):
    c = c.lstrip('#')
    return np.array([int(c[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)


class Paper:
    """The sheet: tooth is the height of the paper surface, 0 (valley) to 1 (peak)."""

    def __init__(self, h, w, scale=1.0, seed=7):
        self.h, self.w, self.scale = h, w, scale
        fine = noise(h, w, .6, 2.0 * scale, 9 * scale, seed)
        mid = noise(h, w, 1.2, 5 * scale, 26 * scale, seed + 1)
        self.tooth = np.clip(.62 * fine + .38 * mid, 0, 1)
        self.warpx = noise(h, w, 2.4, 6 * scale, 220 * scale, seed + 2) - .5
        self.warpy = noise(h, w, 2.4, 6 * scale, 220 * scale, seed + 3) - .5
        self.finex = noise(h, w, 1.4, 2 * scale, 22 * scale, seed + 4) - .5
        self.finey = noise(h, w, 1.4, 2 * scale, 22 * scale, seed + 5) - .5

    def warp(self, m, amount=8.0, fine=2.0):
        """Push a hard shape around so its edge looks led by a hand and held by the tooth."""
        yy, xx = np.mgrid[0:self.h, 0:self.w].astype(np.float32)
        x = xx + self.warpx * amount * 2.4 + self.finex * fine * 2.4
        y = yy + self.warpy * amount * 2.4 + self.finey * fine * 2.4
        x0 = np.floor(x).astype(int)
        y0 = np.floor(y).astype(int)
        fx = x - x0
        fy = y - y0

        def at(yi, xi):
            return m[np.clip(yi, 0, self.h - 1), xi % self.w]
        return ((at(y0, x0) * (1 - fx) + at(y0, x0 + 1) * fx) * (1 - fy)
                + (at(y0 + 1, x0) * (1 - fx) + at(y0 + 1, x0 + 1) * fx) * fy).astype(np.float32)


class Sheet:
    """What light gets through: 1 is bare paper."""

    def __init__(self, paper):
        self.p = paper
        self.t = np.ones((paper.h, paper.w, 3), np.float32)
        self.opaque = np.zeros((paper.h, paper.w), np.float32)
        self.n = 100

    def _seed(self):
        self.n += 17
        return self.n

    def poly(self, pts, ss=3):
        im = Image.new('L', (self.p.w * ss, self.p.h * ss), 0)
        ImageDraw.Draw(im).polygon([(x * ss, y * ss) for x, y in pts], fill=255)
        return np.asarray(im.resize((self.p.w, self.p.h), Image.BOX), np.float32) / 255

    def disc(self, cx, cy, rx, ry=None):
        ry = ry or rx
        yy, xx = np.mgrid[0:self.p.h, 0:self.p.w].astype(np.float32)
        d = np.hypot((xx - cx) / rx, (yy - cy) / ry)
        return np.clip((1 - d) * min(rx, ry) + .5, 0, 1).astype(np.float32)

    def line(self, pts, width, ss=4):
        im = Image.new('L', (self.p.w * ss, self.p.h * ss), 0)
        d = ImageDraw.Draw(im)
        q = [(x * ss, y * ss) for x, y in pts]
        d.line(q, fill=255, width=max(1, int(width * ss)), joint='curve')
        return np.asarray(im.resize((self.p.w, self.p.h), Image.BOX), np.float32) / 255

    def wash(self, mask, color, density=1.0, edge=.55, edge_w=4.0, cloud=.45, cloud_hi=260,
             gran=.35, wet=None, dry=0.0, warp=(6, 2), lost=0.0, seed=None):
        """Lay one wash. mask: 0..1. wet: optional 0..1 map that thins the paint (a pull of clean
        water). dry: how much of the paper's peaks the brush skips. lost: how much of the outline
        melts instead of drying to a line."""
        p, s = self.p, self.p.scale
        seed = seed or self._seed()
        m = p.warp(mask, warp[0] * s, warp[1] * s) if warp else mask
        if lost:
            soft = blur(m, 16 * s)
            where = smooth(.42, .62, noise(p.h, p.w, 2.6, 60 * s, 520 * s, seed + 3)) * lost
            m = m * (1 - where) + np.minimum(m, smooth(.35, 1.0, soft)) * where
        body = 1 + cloud * 2 * (noise(p.h, p.w, 3.0, 60 * s, cloud_hi * s, seed) - .5)
        d = m * body
        if edge:
            thin = m * np.clip(1 - blur(m, edge_w * s), 0, 1) * 2
            broad = m * np.clip(1 - blur(m, edge_w * 4.5 * s), 0, 1) * 2
            vary = smooth(.25, .75, noise(p.h, p.w, 2.2, 40 * s, 340 * s, seed + 1))
            d = d + edge * (thin ** 1.5 * (.3 + 1.0 * vary) + .28 * broad)
        d = d * (1 + gran * 2 * (.5 - p.tooth))
        if dry:
            catch = smooth(-.12, .12, (1 - dry) - (p.tooth - .5) * 1.6 - .5)
            d = d * (m * .0 + catch)
        if wet is not None:
            d = d * wet
        d = np.clip(d, 0, None) * density
        self.t *= np.exp(-d[..., None] * -np.log(np.clip(hexrgb(color), .004, .996)))
        return m

    def glazes(self, inside, color, density=.16, n=3, size=(50, 320), cover=.5, stretch=1.0, edge=.9,
               edge_w=1.8, seed=None, wet=None):
        """Loose patches of the same paint laid over a dry wash, each with its own hard edge. This
        layering is what the site's paintings are built from (look at the skirt on the homepage)."""
        p, s = self.p, self.p.scale
        seed = seed or self._seed()
        for i in range(n):
            if stretch != 1.0:
                hh = max(16, int(p.h * stretch))
                z = noise(hh, p.w, 2.7, size[0] * s, size[1] * s, seed + 31 * i)
                yi = np.linspace(0, hh - 1, p.h)
                y0 = np.floor(yi).astype(int)
                fr = (yi - y0)[:, None]
                z = z[y0] * (1 - fr) + z[np.minimum(y0 + 1, hh - 1)] * fr
            else:
                z = noise(p.h, p.w, 2.7, size[0] * s, size[1] * s, seed + 31 * i)
            level = .5 + (.5 - cover) * .42
            soft = .006 / s
            m = smooth(level - soft, level + soft, z) * inside
            self.wash(m, color, density * (1 - .12 * i), edge=edge, edge_w=edge_w, cloud=.25, gran=.3,
                      warp=(2.5, .7), seed=seed + 31 * i + 7, wet=wet)

    def gouache(self, mask, color, amount=1.0, warp=(2, 1)):
        """Body color: covers what is under it. Used for lights painted last."""
        m = self.p.warp(mask, warp[0] * self.p.scale, warp[1] * self.p.scale) if warp else mask
        a = np.clip(m * amount, 0, 1)[..., None]
        self.t = self.t * (1 - a) + hexrgb(color) * a
        return m

    def glow(self, mask, color, amount):
        a = np.clip(mask * amount, 0, 1)[..., None]
        self.t = 1 - (1 - self.t) * (1 - a * hexrgb(color))

    def lift(self, mask, amount=.6):
        """Take paint back off with a damp brush."""
        a = np.clip(mask * amount, 0, 1)[..., None]
        self.t = self.t + (1 - self.t) * a

    def rgb(self, ground='#ffffff'):
        return np.clip(self.t * hexrgb(ground), 0, 1)

    def rgba(self):
        """The paint without the paper: color and coverage, exact when laid back on white."""
        t = np.clip(self.t, 0, 1)
        a = 1 - t.min(axis=2)
        c = np.where(a[..., None] > 1e-3, (t - (1 - a[..., None])) / np.maximum(a[..., None], 1e-3), 1)
        return np.dstack([np.clip(c, 0, 1), a])


def crest(w, pts, rough=6.0, seed=1):
    """A hill line through the given (x, y) points, with a hand's wobble. x runs 0..w."""
    x = np.arange(w)
    px = np.array([p[0] for p in pts], float)
    py = np.array([p[1] for p in pts], float)
    t = np.clip(np.searchsorted(px, x, side='right') - 1, 0, len(px) - 2)
    u = (x - px[t]) / (px[t + 1] - px[t])
    u = u * u * (3 - 2 * u)
    y = py[t] * (1 - u) + py[t + 1] * u
    n = noise(8, w, 2.2, 12, 700, seed)[3] - .5
    return (y + n * rough * 4).astype(np.float32)


def below(h, w, line):
    yy = np.arange(h, dtype=np.float32)[:, None]
    return np.clip(yy - line[None, :] + .5, 0, 1)


def save(arr, path, q=78, **kw):
    a = (np.clip(arr, 0, 1) * 255 + .5).astype(np.uint8)
    im = Image.fromarray(a, 'RGBA' if a.ndim == 3 and a.shape[2] == 4 else ('RGB' if a.ndim == 3 else 'L'))
    im.save(path, quality=q, method=6, **kw)
    return im
