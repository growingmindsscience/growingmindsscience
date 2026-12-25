"""The people and the cat: the site's own watercolors, repainted for the hill.

The originals stay where they were and are the source for everything here. Each figure is gone over with
the hill's brush: flat washes for cloth, softer ones for hair, on the same paper. Faces, hands, toys, the
picture book and the cat's face are left as they were drawn, because looking at them is the point.
The one picture of Matthew is only trimmed and scaled, never repainted, and the Lens pages' pictures are
left alone.
"""
from ground import *
from PIL import ImageDraw, ImageFilter

WC = 'assets/img/site/wc/'
FLO = 'assets/flo/'
AGES = 'assets/img/site/explore/'
# name: (source, height in image pixels, twice the height it shows at)
PEOPLE = {
    'infant': (WC + 'wc-infant.webp', 300), 'comfort': (WC + 'wc-comfort.webp', 310), 'blocks': (WC + 'wc-toddler.webp', 290),
    'tea': (WC + 'wc-preschool.webp', 230), 'listen': (WC + 'wc-listen.webp', 290), 'upset': (WC + 'big-feelings-1.webp', 290),
    'asking': (WC + 'big-feelings-2.webp', 290), 'story': (FLO + 'story-1.webp', 300), 'wave': (FLO + 'ba-1.webp', 290),
    'turn': (FLO + 'ba-2.webp', 290), 'reach': (FLO + 'ba-3.webp', 290), 'look': (FLO + 'cat-1.webp', 290),
    'point': (FLO + 'cat-2.webp', 290), 'slide': (FLO + 'park-1.webp', 300), 'wait': (FLO + 'park-2.webp', 300),
    'walk': (FLO + 'park-3.webp', 420), 'reading': (FLO + 'matthew-reading.webp', 310),
}


# The same, by width: whoever sits in the doorway, 224 page pixels wide.
DOORWAY = {'door-baby': 'assets/img/site/explore/strip-birth-to-1-beat.webp', 'door-toddler': WC + 'wc-comfort.webp', 'door-preschool': WC + 'wc-preschool.webp'}
# Every figure a page shows on its own, on its full canvas so any handwriting over it stays put:
# (folder, image pixels per page pixel, narrower copies, boxes to keep as drawn: a cat's face, a book's page).
PAGES = {
    'cat-1': (FLO, 1.75, (400, 600), [(560, 350, 670, 470)]), 'cat-2': (FLO, 1.75, (600,), [(590, 330, 726, 460)]),
    'cat-3': (FLO, 1.75, (600,), [(600, 330, 745, 460)]),
    'ba-1': (FLO, 1.75, (400,), []), 'ba-2': (FLO, 1.75, (400,), []), 'ba-3': (FLO, 1.75, (400,), []),
    'book-1': (FLO, 1.75, (400,), []), 'book-2': (FLO, 1.75, (), []), 'book-3': (FLO, 1.75, (400,), []),
    'park-1': (FLO, 1.75, (), []), 'park-2': (FLO, 1.75, (400,), []), 'park-3': (FLO, 1.75, (240,), []), 'story-1': (FLO, 1.75, (), []),
    'wc-infant': (WC, 1.5, (240,), []), 'wc-comfort': (WC, 1.5, (), []), 'wc-toddler': (WC, 1.5, (240,), []),
    'wc-preschool': (WC, 1.5, (240,), []), 'wc-listen': (WC, 1.5, (240,), []),
    'big-feelings-1': (WC, 1.75, (), []), 'big-feelings-2': (WC, 1.75, (), []), 'big-feelings-3': (WC, 1.75, (), []),
    'strip-birth-to-1': (AGES, 1.4, (800,), []), 'strip-2-to-3': (AGES, 1.4, (800,), []),
    'strip-3-to-4': (AGES, 1.4, (800,), [(256, 278, 360, 362), (822, 278, 948, 366), (1358, 278, 1486, 364)]),
    'strip-1-to-2': (AGES, 1.4, (800,), [(400, 222, 485, 312), (948, 222, 1032, 312), (1478, 215, 1565, 305)]),
    'strip-birth-to-1-beat': (AGES, 1.75, (), []), 'strip-3-to-4-beat': (AGES, 1.75, (), [(362, 312, 516, 424)]),
    'strip-1-to-2-beat': (AGES, 1.75, (), []),
}


def box(a, r):
    """Mean over a square, 2r+1 on a side."""
    p = np.pad(a, ((r + 1, r), (r + 1, r)) + ((0, 0),) * (a.ndim - 2), mode='edge').astype(np.float64)
    c, k = p.cumsum(0).cumsum(1), 2 * r + 1
    return ((c[k:, k:] - c[:-k, k:] - c[k:, :-k] + c[:-k, :-k]) / (k * k)).astype(np.float32)


LUMA = np.array([.3, .59, .11], np.float32)


def touches(rgb, r):
    """A Kuwahara filter: every spot takes the colour of the calmest patch beside it, so an area goes flat
    while its border stays sharp. It is how a loaded brush simplifies."""
    lum, half = rgb @ LUMA, max(1, r // 2 + r % 2)
    mean, var = box(rgb, half), np.maximum(box(lum * lum, half) - box(lum, half) ** 2, 0)
    num, den = np.zeros_like(rgb), np.zeros(lum.shape, np.float32)
    for i in range(8):
        step = (round(np.sin(np.pi * i / 4) * r), round(np.cos(np.pi * i / 4) * r))
        w = 1 / (1 + 255 * np.sqrt(np.roll(var, step, (0, 1)))) ** 8
        num += np.roll(mean, step, (0, 1)) * w[..., None]
        den += w
    return num / np.maximum(den, 1e-20)[..., None]


def drawn(rgb, al, S):
    """Where the drawing matters: faces and hands with the eyes and mouths inside them, wooden toys, and
    the picture in the picture book, which is the only green leaf anywhere."""
    red, green, blue = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    mx, mn = rgb.max(-1), rgb.min(-1)
    c = mx - mn + 1e-6
    sat = c / np.maximum(mx, 1e-3)
    warm = (red >= green) & (green >= blue) & (mx > .40)
    hue = 60 * (green - blue) / c
    skin = warm & (hue > 8) & (hue < 30.5) & (sat > .17) & (sat < .70)
    toy = warm & (hue >= 30.5) & (hue < 37) & (sat > .32) & (sat < .60)
    solid = smooth(.50, .70, blur((skin | toy).astype(np.float32) * al, 1.5 * S))     # cloth gives scattered hits, a face a patch
    kept = np.clip(blur((blur(solid, 1.7 * S) > .30).astype(np.float32), .8 * S), 0, 1)
    leaf = (green > red * 1.02) & (green > blue * 1.12) & (sat > .14) & (mx > .3)
    page = blur((blur(leaf.astype(np.float32) * al, 5 * S) > .10).astype(np.float32), 1.5 * S)
    return np.maximum(kept, np.clip(page, 0, 1))


def repaint(im, S=2.0, seed=5, keep=()):
    """im as the hill's painter would do it. S: image pixels per page pixel. keep: boxes to leave alone."""
    pad = 16
    a = np.pad(np.asarray(im.convert('RGBA'), np.float32) / 255, ((pad, pad), (pad, pad), (0, 0)))
    al = a[..., 3:]
    # carry the colour out past the outline first, so the edge does not go grey
    rgb, w = a[..., :3] * al, al.copy()
    for s in (1, 2, 4, 8):
        near = blur(w[..., 0], s)[..., None]
        fill = np.dstack([blur(rgb[..., i], s) for i in range(3)]) / np.maximum(near, 1e-4)
        reach = np.clip(near * 3, 0, 1)
        rgb = np.where(w > .98, rgb, rgb + (1 - w) * fill * reach)
        w = np.maximum(w, reach)
    rgb = np.clip(rgb / np.maximum(w, 1e-3), 0, 1)
    lum = rgb @ LUMA
    face = drawn(rgb, al[..., 0], S)
    for spot in keep:
        x0, y0, x1, y1 = (v + pad for v in spot)
        m = np.zeros_like(face)
        m[max(0, y0):y1, max(0, x0):x1] = 1
        face = np.maximum(face, blur(m, 3 * S))
    face = np.clip(face, 0, 1)[..., None]
    hair = smooth(.50, .34, blur(lum, 1.2 * S)) * (np.abs(rgb[..., 0] - rgb[..., 2]) > .06) * (rgb[..., 0] >= rgb[..., 2])
    hair = np.clip(blur(hair.astype(np.float32), .8 * S), 0, 1)[..., None]
    r = max(2, round(1.5 * S))
    cloth, soft = touches(touches(rgb, r), r), touches(rgb, 2)
    k = cloth * (1 - hair) + soft * hair
    # tones in steps, each with its own slow wander, and pigment gathered where two of them meet
    lum = k @ LUMA
    h, wide = lum.shape
    j = noise(h, wide, 2.6, 8 * S, 70 * S, seed) - .5
    x = lum * 8 + j
    q = np.clip((np.floor(x) + smooth(.25, .75, x - np.floor(x)) - j) / 8, .02, 1)
    k = k * (1 - .55 * (1 - q / np.maximum(lum, .02)) * (1 - .5 * hair[..., 0]))[..., None]
    meet = np.hypot(*np.gradient(blur(q, .35 * S)))
    k = k * (1 - .45 * np.clip(meet * 3 - .05, 0, .5))[..., None]
    out = k * (1 - face) + (rgb * .55 + touches(rgb, 1) * .45) * face
    out = out * (1 + (.085 + .10 * (1 - lum)) * (Paper(h, wide, S * .625, 7).tooth - .5))[..., None]
    out = np.dstack([np.clip(out, 0, 1), al[..., 0]])[pad:-pad, pad:-pad]
    return Image.fromarray((out * 255 + .5).astype(np.uint8), 'RGBA')


def scaled(im, w, h):
    """Resized premultiplied, so no pale fringe creeps in at the edge."""
    f = np.asarray(im, np.float32) / 255
    f = np.dstack([f[..., :3] * f[..., 3:], f[..., 3]])
    o = np.stack([np.asarray(Image.fromarray(f[..., i]).resize((w, h), Image.LANCZOS)) for i in range(4)], -1)
    al = np.clip(o[..., 3:], 0, 1)
    o = np.dstack([np.clip(o[..., :3] / np.maximum(al, 1e-3), 0, 1), al[..., 0]])
    return Image.fromarray((o * 255 + .5).astype(np.uint8), 'RGBA')


def trim(im, floor=40):
    ys, xs = np.where(np.asarray(im)[..., 3] > floor)
    return im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))


def person(name, root):
    src, h = PEOPLE[name]
    im = trim(Image.open(root / src).convert('RGBA'))
    if name == 'walk':
        # the end of the slide belongs to the playground pictures, not to a walk over a hill
        m = Image.fromarray(((np.asarray(im)[..., 3] > 24) * 255).astype(np.uint8)).copy()
        ImageDraw.floodfill(m, (round(im.width * .06), round(im.height * .6)), 128, thresh=0)
        cut = np.asarray(Image.fromarray(((np.asarray(m) == 128) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7))) > 0
        b = np.array(im)
        assert .02 < cut.mean() < .08, cut.mean()
        b[cut] = 0
        im = trim(Image.fromarray(b, 'RGBA'))
    im = scaled(im, round(im.width * h / im.height), h)
    return im if name == 'reading' else repaint(im)


def in_doorway(name, root):
    im = Image.open(root / DOORWAY[name]).convert('RGBA')
    return repaint(scaled(im, 448, round(im.height * 448 / im.width)))


def on_page(name, root):
    folder, S, _, keep = PAGES[name]
    wide = '-1600' if name.startswith('strip-') and not name.endswith('-beat') else ''
    return repaint(Image.open(root / f'{folder}{name}{wide}.webp').convert('RGBA'), S, keep=keep)


def cat(root):
    """The cat on its own, from the homepage story, without the scraps of the people beside it."""
    a = np.asarray(on_page('cat-1', root).crop((528, 356, 675, 640))).copy()
    seen = Image.fromarray(((a[..., 3] > 30) * 255).astype(np.uint8)).copy()
    ImageDraw.floodfill(seen, (75, 180), 128, thresh=0)
    keep = np.asarray(blur((np.asarray(seen) == 128).astype(np.float32), 1.2) > .12)
    a[..., 3] = np.where(keep, a[..., 3], 0)
    im = trim(Image.fromarray(a, 'RGBA'), 24)
    return im.resize((round(im.width * 176 / im.height), 176), Image.LANCZOS)


def cat_watching(root):
    im = on_page('cat-1', root)
    ys, xs = np.where(np.asarray(im)[..., 3] > 24)
    im = im.crop((max(xs.min() - 2, 0), max(ys.min() - 2, 0), min(xs.max() + 3, im.width), min(ys.max() + 3, im.height)))
    return im.resize((round(im.width * 580 / im.height), 580), Image.LANCZOS)
