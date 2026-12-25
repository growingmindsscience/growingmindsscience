"""Leaving the playground, as one tall picture: the painted pair from the Lens page's opening, in a painted park.
Tall (4 by 5) with open sky at the top, because the Lens hangs its labels there."""
from dawn import *
from PIL import ImageFilter
from figures import repaint
from morning import place, LEAF, grass_mask, pigment


def park(root):
    W, H, S = 1000, 1250, 1.0
    sc = Scene(W, H, S, 17)
    white = hexrgb('#ffffff')
    sc.s.t = np.ones_like(sc.s.t) * hexrgb('#fdfbf5')
    sk = sky(1500, 760, 1.0, tones=('#F9D78F', '#F6CDB2', '#FBE3B4'), cy=.62, amt=.95)
    im = Image.fromarray((np.clip(sk, 0, 1) * 255).astype(np.uint8), 'RGBA')
    L = place(np.asarray(im, np.float32) / 255, H, W, 620 - 750, 455 - 760 * .62)
    sc.s.t = sc.s.t * (1 - L[..., 3:]) + L[..., :3] * L[..., 3:]
    far = hills(sc, [(0, 470), (260, 432), (520, 470), (780, 436), (W, 462)], 5)
    mid = hills(sc, [(0, 560), (300, 536), (640, 566), (W, 530)], 9)
    near = hills(sc, [(0, 700), (330, 682), (700, 694), (W, 676)], 12, .9)
    lay_hill(sc, far, '#bad3c2', '#e8f1e9', 120, 101, rim=.20, patch=.05, grain=.035)
    def big_tree(x, base, h, seed):
        crown = [(0, -.72, .62, .44), (-.20, -.60, .40, .32), (.21, -.62, .40, .34), (.02, -.90, .38, .26)]
        under = np.zeros((sc.p.h, sc.p.w), np.float32)
        for i, (dx, dy, w, hh) in enumerate(crown):
            under = np.maximum(under, stroke_blob(sc, x + dx * h, base + dy * h, w * h, hh * h, seed + i))
        sc.s.gouache(under, '#dcebd9', 1.0, warp=(1.8, .7))
        tree(sc, x, base, h, LEAF[0], LEAF[1], LEAF[2], .95, seed=seed)
    big_tree(172, 566, 196, 61); big_tree(548, 572, 138, 71); big_tree(884, 566, 250, 83)
    lay_hill(sc, mid, '#a3c4a9', '#dcebdd', 150, 131, rim=.24, patch=.06, grain=.035)
    m3 = sc.p.warp(below(sc.p.h, sc.p.w, near * S), 1.4, .34)
    a3 = pigment(sc, m3, 210, rim=.42, patch=.15, inner=smooth(H - 30, H + 40, sc.yy))
    g = grass_mask(sc, near, 130, 92, tall=(4, 13), width=1.0)
    a3 = np.clip(np.maximum(a3 * 1.12, g * .72), 0, 1)
    cut = np.maximum(m3, np.clip(g * 1.25, 0, 1))
    sc.s.t = mix(sc.s.t, white * (1 - a3[..., None]) + hexrgb('#bdd8c2') * a3[..., None], cut)
    # the pair. The moment pictures are printed pale, so bring the colour up to the other cut-outs' strength.
    p = Image.open(root / 'assets/img/site/moments/playground-2-1200.webp').convert('RGBA')
    a = np.asarray(p, np.float32) / 255
    rgb = a[..., :3] ** 1.32; g0 = rgb.mean(axis=2, keepdims=True); rgb = np.clip(g0 + (rgb - g0) * 1.12, 0, 1)
    a = np.dstack([rgb, a[..., 3]])
    a = np.asarray(repaint(Image.fromarray((a * 255 + .5).astype(np.uint8), 'RGBA'), 2.0), np.float32) / 255
    # paint out the pale ground it came with: only the people, the slide and a soft shade stay
    warm = (a[..., 0] - a[..., 2] < .16) & (a[..., :3].mean(axis=2) > .80)
    yy = np.arange(a.shape[0])[:, None] / a.shape[0]
    fade = np.where(warm & (yy > .86), .25, 1.0).astype(np.float32)
    fade = np.asarray(Image.fromarray((fade * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(3)), np.float32) / 255
    a[..., 3] *= fade
    w = 985; h = round(a.shape[0] * w / a.shape[1])
    f = a.copy(); f[..., :3] *= f[..., 3:]
    ch = [np.asarray(Image.fromarray(f[..., i]).resize((w, h), Image.LANCZOS)) for i in range(4)]
    al = np.clip(ch[3], 0, 1)[..., None]
    f = np.dstack([np.clip(np.dstack(ch[:3]) / np.maximum(al, 1e-3), 0, 1), al[..., 0]])
    top = 330
    sh = np.exp(-(((sc.xx - 270) / 190) ** 2 + ((sc.yy - (top + h * .895)) / 17) ** 2)) + np.exp(-(((sc.xx - 770) / 215) ** 2 + ((sc.yy - (top + h * .90)) / 19) ** 2)) + .8 * np.exp(-(((sc.xx - 70) / 120) ** 2 + ((sc.yy - (top + h * .905)) / 15) ** 2))
    sc.s.t = mix(sc.s.t, hexrgb('#86ab90'), np.clip(sh * .5 * (.8 + .4 * (.5 - sc.p.tooth)), 0, 1))
    L = place(f, H, W, 8, top)
    out = sc.s.t * (1 - L[..., 3:]) + L[..., :3] * L[..., 3:]
    im = Image.fromarray((np.clip(out, 0, 1) * 255 + .5).astype(np.uint8), 'RGB')
    return im
