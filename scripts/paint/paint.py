#!/usr/bin/env python3
"""Paint the hill: every picture in assets/flo/world/, assets/flo/hill/ and assets/flo/people/.

  python3 scripts/paint/paint.py                 all of it, a few minutes
  python3 scripts/paint/paint.py night panel     only these
  python3 scripts/paint/paint.py --to DIR        somewhere else, to compare before replacing

Needs numpy and Pillow. Every seed is fixed, so the same code paints the same picture. DESIGN.md, "The
hill", says where each one goes. assets/css/hill.css gives the masks their colour.
"""
import sys
import time
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np

sys.dont_write_bytecode = True
ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(Path(__file__).resolve().parent))


def masks(out, pairs):
    from ground import mask_save
    for name, a, aq in pairs:
        mask_save(a, str(out / f'{name}.webp'), **({'aq': aq} if aq else {}))


def picture(out, name, a, q, alpha=None):
    from engine import save
    save(a, str(out / f'{name}.webp'), q=q, **({'alpha_quality': alpha} if alpha else {}))


def paint(name, world, hill, people):
    import dawn as d
    if name == 'dawn-hills':
        picture(world, name, d.dawn_hills(1840, 262, 1.4, 286, .56, d.DAY, d.DAYC, flip=True, tree_dx=118)[0], 72, 80)
    elif name == 'dusk-hills':
        picture(world, name, d.dawn_hills(1840, 262, 1.4, 286, .56, d.DUSKY, d.DUSKC, 3, True, True, (.02, .34),
                                          ('#22403a', '#33605a', '#224a45'), 0, 118, '#4c6a66')[0], 68, 80)
    elif name == 'sun':
        picture(world, name, d.sun(330, 1.5, core='#F5C063', deep='#EFA648', dens=.50), 76, 85)
    elif name == 'moon':
        picture(world, name, d.moon(250, 1.3), 72, 80)
    elif name == 'sky':
        picture(world, name, d.sky(1240, 620, 1.0), 62, 62)
    elif name == 'night':
        picture(world, name, d.night(1920, 236, 1.5, 300, 3, (474, 34, 12), 13, 1.15)[0], 86)
    elif name == 'night-phone':
        picture(world, name, d.night(640, 250, 2.0, 74, 5, (-112, 34, 12), 7, 1.2)[0], 86)
    elif name.split('-')[0] in ('house', 'swing', 'mailbox', 'hills'):
        import morning
        size, theme, what = morning.JOBS[name]
        picture(world, name, size(theme, what), 70, 72)
    elif name == 'hill':
        from ground import near_hill
        ground, ink = near_hill()
        masks(world, [('hill', ground, 60), ('hill-ink', ink, 62)])
    elif name in ('edge-a', 'edge-b'):
        from ground import band, foot
        masks(world, [(name, band() if name == 'edge-a' else foot(), 60 if name == 'edge-a' else 45)])
    elif name == 'edge-night':
        import bits
        masks(world, [(name, bits.nightedge(), 88)])
    elif name in ('pencil', 'ring', 'puddle'):
        import bits
        masks(world, [(name, getattr(bits, name)(), 70 if name == 'puddle' else 80)])
    elif name in ('climb', 'climb-phone'):
        from climb import climb
        masks(world, [(name, climb(1192, 66, 300, 1.25, 610, 118, (2.5, 8)) if name == 'climb'
                       else climb(360, 32, 150, 2.0, 620, 72, (1.5, 5)), 60)])
    elif name == 'tuft':
        from tuft import tuft
        solid, ink = tuft()
        masks(world, [('tuft', solid, 74), ('tuft-ink', ink, 74)])
    elif name in ('door', 'door-night', 'door-phone', 'door-night-phone'):
        import door
        pal = door.NIGHTDOOR if 'night' in name else door.DAYDOOR
        a = door.door(pal, **door.PHONE) if name.endswith('phone') else door.door(pal)
        picture(world, name, a, 60 if 'night' in name else 64, 70)
    elif name in ('panel', 'panel-dark'):
        from nine import panel
        a = panel()
        ink = d.hexrgb('#b7d8cb' if name == 'panel' else '#3b5f55')
        picture(world, name, np.dstack([np.ones(a.shape + (3,), np.float32) * ink, a]), 60, 62)
    elif name == 'panel-night':
        # opaque inside, so light words on it always read
        from ground import BODY
        from nine import panel
        a = panel(seed=377)
        ink = d.hexrgb('#1a3f45') * (1 - .22 * np.clip((a / BODY - 1) / 1.6, 0, 1))[..., None]
        picture(world, name, np.dstack([np.clip(ink, 0, 1), np.clip(a / BODY * .97, 0, 1)]), 60, 70)
    elif name == 'people':
        import figures
        for who in figures.PEOPLE:
            figures.person(who, ROOT).save(hill / f'{who}.webp', quality=80, alpha_quality=85, method=6)
        for who in figures.DOORWAY:
            figures.in_doorway(who, ROOT).save(hill / f'{who}.webp', quality=78, alpha_quality=80, method=6)
    elif name in ('pages-1', 'pages-2', 'pages-3'):
        import figures
        for who in list(figures.PAGES)[int(name[-1]) - 1::3]:
            im = figures.on_page(who, ROOT)
            strip = im.width == 1600
            im.save(people / f"{who}{'-1600' if strip else ''}.webp", quality=78, alpha_quality=80, method=6)
            for w in figures.PAGES[who][2]:
                figures.scaled(im, w, round(im.height * w / im.width)).save(people / f'{who}-{w}.webp', quality=78, alpha_quality=80, method=6)
    elif name == 'cat':
        import figures
        figures.cat(ROOT).save(world / 'cat.webp', quality=80, method=6)
        im = figures.cat_watching(ROOT)
        im.save(hill / 'cat-watching.webp', quality=78, method=6, alpha_quality=80)
        # The same three at the size of a row on the class list.
        figures.scaled(im, 330, round(im.height * 330 / im.width)).save(hill / 'family.webp', quality=80, method=6, alpha_quality=80)
    elif name == 'park':
        from park import park
        im = park(ROOT)
        for file, w in (('playground-park', 1000), ('playground-park-560', 560)):
            im.resize((w, round(w * 1.25)), d.Image.LANCZOS).save(hill / f'{file}.webp', quality=80, method=6)
    else:
        raise SystemExit(f'No picture called {name}. Choose from: {" ".join(ALL)}')
    return name


ALL = ['night', 'dawn-hills', 'dusk-hills', 'hill', 'house', 'house-dark', 'hills', 'hills-dark', 'night-phone', 'house-phone',
       'house-dark-phone', 'hills-phone', 'hills-dark-phone', 'swing', 'swing-dark', 'swing-phone', 'swing-dark-phone',
       'mailbox', 'mailbox-dark', 'mailbox-phone', 'mailbox-dark-phone', 'sky', 'park', 'door', 'door-night', 'door-phone', 'door-night-phone', 'pages-1', 'pages-2', 'pages-3', 'climb', 'climb-phone', 'moon', 'sun',
       'edge-a', 'edge-b', 'edge-night', 'panel', 'panel-dark', 'panel-night', 'people', 'cat', 'tuft', 'pencil', 'ring', 'puddle']

if __name__ == '__main__':
    args = sys.argv[1:]
    base = ROOT / 'assets/flo'
    if '--to' in args:
        i = args.index('--to')
        base = Path(args[i + 1])
        del args[i:i + 2]
    world, hill, people = base / 'world', base / 'hill', base / 'people'
    for folder in (world, hill, people):
        folder.mkdir(parents=True, exist_ok=True)
    t0 = time.time()
    with ProcessPoolExecutor(3) as pool:
        for done in [pool.submit(paint, name, world, hill, people) for name in args or ALL]:
            print('painted', done.result(), flush=True)
    print('%.0f seconds' % (time.time() - t0))
