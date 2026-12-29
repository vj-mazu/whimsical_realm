"""Carved stone of the Chalukyas for the Badami & Pattadakal map: pillars, gods in relief, Nandi, lattice windows, horseshoe arches, roof shrines.
Like props.py: every piece hangs on a bone of its own name, one texture set for all; the game cuts them apart.
blender -b --factory-startup --python-exit-code 1 -P tools/blender/heritage.py -- [preview <path>]
Origins: middle of the bottom edge, front towards +z. Pillars are 3 m high, reliefs stand on y = 0 with their back at z = 0."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from kit import *
def sandstone(dark='#7d4630', pale='#dba679', k=1.):
    def f(s, g):
        x, y, z = g.xyz(g.pos); n = g.noise(g.pos, 3., 7., .68); fine = g.noise(g.pos, 45., 5., .7); bed = g.noise(g.sc(g.pos, (1.2, 1.2, 9.)), 2.2, 4., .6)
        s.c = g.mix(s.c, dark, g.ss(.46, .72, n) * .55); s.c = g.mix(s.c, pale, g.ss(.52, .7, bed) * .45); s.c = g.mul(s.c, .74 + .5 * fine); e = g.edge(.012); s.c = g.mix(s.c, pale, g.ss(.985, .8, e) * .5)
        s.H = (fine * 1.1 + n * 1.4) * k; s.r = .86 + (fine - .5) * .2; s.m = 0. * n
    return f
def polished(s, g): n = g.noise(g.pos, 6., 6., .6); s.c = g.mul(s.c, .7 + .7 * n); s.H = n * .3; s.r = .24 + n * .22; s.m = 0. * n
def build():
    m = Model('heritage'); X = [0]; names = []
    red = m.mat('red', '#b9704c', 'cloth', extra=sandstone(), ao=.3); gold = m.mat('tan', '#c78a60', 'cloth', extra=sandstone('#84533a', '#e2b585'), ao=.25); fine = m.mat('relief', '#c27d57', 'cloth', extra=sandstone(k=.6), ao=.16); black = m.mat('black', '#23262a', 'cloth', extra=polished, ao=.25); hole = m.mat('hole', '#1c110c', 'cloth'); flower = m.mat('flower', '#f0a21e', 'cloth')
    @contextmanager
    def piece(name):
        x = X[0]; X[0] += 5; names.append(name); m.bone(name, None, (x, 0, 0))
        with m.on(name), m.at(x, 0, 0): yield
    def box(x0, x1, y0, y1, z0, z1, mat, bev=.015): return m.poly('box', [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], z1 - z0, mat, bev, bend=lambda x, y, z: (x, y, z + (z0 + z1) / 2), seg=1)
    def sq(levels, mat, cut=0., d=1.):  # stack of square rings (y, half width); cut = corners taken off
        k = [(1, -1 + cut), (1, 1 - cut), (1 - cut, 1), (-1 + cut, 1), (-1, 1 - cut), (-1, -1 + cut), (-1 + cut, -1), (1 - cut, -1)] if cut else [(1, -1), (1, 1), (-1, 1), (-1, -1)]; n = len(k); vs = [(a * w, y, b * w * d) for y, w in levels for a, b in k]
        fs = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(levels) - 1) for i in range(n)] + [tuple(range(n)), tuple(range((len(levels) - 1) * n, len(levels) * n))]
        return m.add('sq', vs, fs, mat, mods=[('BEVEL', dict(width=.012, segments=1, limit_method='ANGLE', angle_limit=rad(30)))])
    def rnd(levels, mat, seg=24, fl=0, n=0): return m.tube('rnd', [(0, y, 0, r, r) for y, r in levels], mat, seg=seg, shape=(lambda a, t: 1 - fl * (.5 - .5 * cos(a * n))) if fl else None)
    def rosette(x, y, z, r, mat, n=8, half=False):
        with m.at(x, y, z):
            m.tube('ros', [(cos(a) * r, sin(a) * r, 0, r * .1, r * .1) for a in [i / 24 * (pi if half else 2 * pi) for i in range(25)]], mat, seg=6, up=(0, 0, 1), cap=half)
            for i in range(n): a = (i + .5) / n * (pi if half else 2 * pi); m.ell('pt', (cos(a) * r * .55, sin(a) * r * .55, 0), (r * .2, r * .2, r * .13), mat, seg=8, ring=5)
            m.ell('c', (0, 0, 0), (r * .2, r * .2, r * .18), mat, seg=8, ring=5)
    def beads(x0, x1, y, z, r, mat, n):
        for i in range(n): m.ell('bd', (lerp(x0, x1, (i + .5) / n), y, z), (r, r, r), mat, seg=6, ring=4)
    def roll(y0, w, d, h, mat):  # roll bracket: wavy corbel to both sides
        out = [(-w, y0 + h), (w, y0 + h), (w, y0 + h * .78)] + [(w * (1 - .72 * t) + .03 * sin(t * pi * 6), y0 + h * (.78 - .78 * t ** 1.3) - .02 * abs(sin(t * pi * 4))) for t in [i / 14 for i in range(15)]]; out += [(-x, y) for x, y in reversed(out[3:])] + [(-w, y0 + h * .78)]; m.poly('roll', out, d * 2, mat, .012, seg=1)
    # ---- pillar of the caves: square below with lotus medallions, then a fluted cushion under the roll bracket
    with piece('cavepillar'):
        w = .33; sq([(0, w * 1.18), (.14, w * 1.18), (.17, w), (1.42, w), (1.44, w * .94), (1.5, w * .94), (1.52, w), (1.66, w)], red)
        for a in range(4):
            with m.at(ry=a * pi / 2):
                rosette(0, .86, w, .22, fine, 10); rosette(0, 1.44, w, .2, fine, 6, True); beads(-w * .9, w * .9, 1.56, w, .022, fine, 11); beads(-w * .9, w * .9, .25, w, .022, fine, 11)
                for s in (-1, 1): m.tube('fest', [(s * (w * .15 + t * w * .75), 1.36 - .09 * sin(t * pi), w, .014, .014) for t in [i / 10 for i in range(11)]], fine, seg=5)
        rnd([(1.64, .25), (1.7, .27), (1.72, .3), (1.78, .3), (1.8, .25), (1.9, .245)], red, 24); rnd([(1.9, .25), (1.94, .33), (2.02, .39), (2.12, .415), (2.22, .4), (2.3, .34), (2.34, .27)], red, 48, .07, 24); rnd([(2.06, .43), (2.09, .445), (2.14, .445), (2.17, .43)], fine, 32); rnd([(2.33, .29), (2.36, .33), (2.4, .33), (2.43, .29)], red); sq([(2.42, .4), (2.54, .43), (2.6, .43)], red); roll(2.58, .78, .32, .42, red)
    # ---- pillar of Pattadakal: massive square shaft carved with story bands
    with piece('templepillar'):
        w = .34; sq([(0, w * 1.22), (.2, w * 1.22), (.24, w * 1.04), (.3, w * 1.04), (.32, w), (2.02, w), (2.06, w * .82), (2.12, w * .82)], gold)
        for a in range(4):
            with m.at(ry=a * pi / 2):
                for y, h in ((.5, .3), (1.22, .3)):
                    box(-w * .92, w * .92, y - .05, y - .01, w - .01, w + .02, fine, .004); box(-w * .92, w * .92, y + h, y + h + .04, w - .01, w + .02, fine, .004)
                    for i in range(4):
                        x = (i - 1.5) * .15; q = (i * 7 + int(y * 10) + a * 3) % 3 - 1; m.ell('b', (x, y + .13, w), (.035, .075, .03), fine, seg=7, ring=5); m.ell('h', (x + q * .01, y + .235, w), (.026, .03, .026), fine, seg=7, ring=5); m.tube('l', [(x - .02, y + .08, w, .017, .017), (x - .035 - q * .015, y, w, .014, .014)], fine, seg=5); m.tube('l', [(x + .02, y + .08, w, .017, .017), (x + .035 + q * .02, y, w, .014, .014)], fine, seg=5); m.tube('a', [(x + .03, y + .18, w, .012, .012), (x + .065, y + .15 + q * .06, w + .01, .01, .01)], fine, seg=5)
                rosette(0, 1.74, w, .19, fine, 9); rosette(0, .98, w, .12, fine, 6, True); beads(-w * .9, w * .9, 1.1, w, .02, fine, 12)
        rnd([(2.12, .27), (2.16, .3), (2.2, .3), (2.22, .25), (2.26, .26), (2.32, .37), (2.4, .39), (2.46, .33), (2.48, .26)], gold, 32, .05, 16); sq([(2.48, .4), (2.56, .44), (2.62, .44)], gold); roll(2.6, .8, .34, .4, gold)
    # ---- people in relief
    def person(h, arms, legs, mat, crown=1, sway=0., lean=0., belly=1., z=.1, female=False, tris=2600, vox=.012):
        """h tall, standing at x = 0; arms: [(elbow x, y, hand x, y)] with heights as parts of h; legs: [(knee x, y, foot x, y)]"""
        with fuse(m, 'person', mat, voxel=vox * h / 1.6, tris=tris, relax=2), m.at(0, 0, z, s=h):
            hx = sway; sx = sway * .2 + lean; T = lambda *p: m.tube('t', list(p), mat, seg=10); E = lambda c, r: m.ell('e', c, r, mat, seg=12, ring=8)
            for (kx, ky, fx, fy), s in zip(legs, (-1, 1)): T((hx + s * .045, .5, 0, .058, .055), (kx, ky, .03, .046, .045), (fx, fy + .04, 0, .03, .03)); E((fx + s * .015, fy + .018, .03), (.03, .02, .055)); E((kx, ky, .035), (.04, .04, .04))
            T((hx, .46, 0, .098 * (1.1 if female else 1), .07), (hx * .8 + sx * .2, .56, 0, .078 * belly, .062 * belly), (lerp(hx, sx, .5), .63, .005, .07 * belly, .06 * belly), (sx, .72, 0, .1, .066), (sx, .775, 0, .1, .055), (sx, .8, 0, .045, .04))
            for s in (-1, 1): E((sx + s * .1, .765, 0), (.04, .035, .038)); E((hx + s * .06, .47, .035), (.05, .05, .04))
            if female:
                for s in (-1, 1): E((sx + s * .045, .715, .055), (.04, .04, .036))
            T((sx, .79, 0, .032, .032), (sx * 1.1, .84, .0, .03, .03)); E((sx * 1.15, .875, .015), (.05, .06, .052)); E((sx * 1.15, .868, .066), (.01, .016, .012))
            for s in (-1, 1): E((sx * 1.15 + s * .055, .85, .01), (.014, .03, .012))
            if crown: T((sx * 1.15, .915, 0, .056, .052), (sx * 1.15, .935, 0, .06, .055), (sx * 1.15, .96, 0, .05, .045), (sx * 1.15, .98, 0, .052, .047), (sx * 1.15, 1.03, 0, .036, .032), (sx * 1.15, 1.07, 0, .014, .012))
            for y, r in ((.515, .098), (.535, .094)): m.tube('belt', [(hx + cos(a) * r, y + .008 * sin(a * 2), sin(a) * .072, .011, .011) for a in [i / 24 * 2 * pi for i in range(25)]], mat, seg=6, cap=False)
            m.tube('neck', [(sx + .055 * cos(a), .775 + .05 * sin(a), .055, .01, .01) for a in [pi + i / 12 * pi for i in range(13)]], mat, seg=6); m.tube('sash', [(hx + .03, .5, .07, .02, .012), (hx + .035, .38, .075, .017, .01), (hx + .02, .26, .06, .02, .008)], mat, seg=6)
            for i, (ex, ey, qx, qy) in enumerate(arms): s = -1 if ex < sx else 1; zz = -.01 - .012 * (i // 2); T((sx + s * .1, .765, zz, .03, .03), (ex, ey, zz + .02, .026, .026), (qx, qy, zz + .035, .02, .02)); E((qx, qy, zz + .04), (.026, .026, .024)); m.tube('bang', [(ex * .55 + (sx + s * .1) * .45 + .001, ey * .55 + .765 * .45, zz + .01, .034, .034), (ex * .6 + (sx + s * .1) * .4, ey * .6 + .765 * .4, zz + .01, .034, .034)], mat, seg=8)
    def niche(w, h, mat, arch=True):
        box(-w / 2 - .02, w / 2 + .02, 0, h, -.05, .02, mat)
        for s in (-1, 1): box(min(s * w / 2, s * (w / 2 + .14)), max(s * w / 2, s * (w / 2 + .14)), .1, h - .1, -.05, .2, mat); box(min(s * (w / 2 - .03), s * (w / 2 + .17)), max(s * (w / 2 - .03), s * (w / 2 + .17)), h - .28, h - .14, -.05, .24, mat); box(min(s * (w / 2 - .02), s * (w / 2 + .16)), max(s * (w / 2 - .02), s * (w / 2 + .16)), .1, .24, -.05, .24, mat)
        box(-w / 2 - .2, w / 2 + .2, -.0, .11, -.05, .28, mat); box(-w / 2 - .24, w / 2 + .24, h - .12, h, -.05, .3, mat)
    with piece('nataraja'):  # the eighteen-armed dancing Shiva beside cave 1, with his bull and little Ganesha
        w, h = 1.9, 2.1; out = [(-w / 2, 0), (w / 2, 0), (w / 2, h * .9), (w / 2 - .12, h), (-w / 2 + .12, h), (-w / 2, h * .9)]; m.poly('slab', out, .1, red, .03, bend=lambda x, y, z: (x, y, z - .02 + .03 * sin(x * 3) * sin(y * 4)), seg=1)
        for s in (-1, 1): box(min(s * .86, s * 1.02), max(s * .86, s * 1.02), 0, h, -.06, .16, red, .03)
        box(-1.02, 1.02, h - .05, h + .13, -.06, .2, red, .03); box(-1.02, 1.02, -.02, .12, -.06, .26, red, .02); A = []
        for i in range(9):
            for s in (-1, 1): a = rad(-52 + i * 16.5); r1, r2 = .17 + .012 * (i % 2), .345 - .02 * (i % 3); A.append((s * (.08 + cos(a) * r1), .765 + sin(a) * r1 * .9, s * (.08 + cos(a + .14) * r2), .765 + sin(a + .14) * r2 * .95))
        with m.at(0, .13, 0): person(1.62, A, [(-.17, .33, -.09, .06), (.17, .31, .12, 0)], fine, sway=.02, z=.13, tris=6000, vox=.0095)
        with m.at(-.68, .13, 0): person(.62, [(-.16, .66, -.1, .55), (.16, .66, .1, .55)], [(-.09, .25, -.06, 0), (.09, .25, .06, 0)], fine, belly=1.7, crown=0, z=.12, tris=900); m.tube('trunk', [(0, .55, .19, .03, .03), (.02, .45, .22, .025, .025), (.06, .4, .22, .018, .018)], fine, seg=8)
        with m.at(.66, .13, .1): m.ell('bull', (0, .2, 0), (.2, .13, .1), fine); m.ell('bh', (-.2, .34, .03), (.09, .07, .07), fine); m.ell('hump', (-.08, .33, 0), (.07, .07, .06), fine); [m.tube('lg', [(q, .12, .03, .035, .035), (q, 0, .03, .03, .03)], fine, seg=8) for q in (-.12, .13)]
    with piece('vishnu'):  # Vishnu standing with eight arms, cave 3
        niche(1.05, 2.15, gold); m.tube('halo', [(cos(a) * .24, 1.64 + sin(a) * .26, .04, .025, .02) for a in [i / 28 * 2 * pi for i in range(29)]], fine, seg=6, cap=False)
        with m.at(0, .12, 0): person(1.72, [(-.19, .66, -.17, .5), (.19, .66, .16, .52), (-.22, .72, -.25, .62), (.22, .72, .26, .64), (-.2, .84, -.27, .95), (.2, .84, .27, .95), (-.21, .78, -.28, .82), (.21, .78, .28, .82)], [(-.055, .27, -.05, 0), (.065, .27, .07, 0)], fine, sway=.015, tris=3600)
    with piece('guardian'):  # dvarapala leaning on his club
        niche(.9, 2.05, gold)
        with m.at(0, .12, 0): person(1.66, [(-.18, .63, -.1, .52), (.2, .66, .23, .5), (-.2, .8, -.22, .93), (.2, .8, .2, .95)], [(-.05, .27, -.02, 0), (.13, .27, .02, .0)], fine, sway=-.045, tris=3000)
        m.tube('club', [(.38, .14, .16, .075, .07), (.38, .3, .16, .06, .06), (.37, .7, .16, .035, .035), (.37, .92, .16, .03, .03)], fine, seg=10)
    with piece('couple'):  # loving couple under a mango tree, on brackets and walls
        niche(1.05, 2.05, gold)
        with m.at(-.23, .12, 0): person(1.55, [(-.18, .64, -.12, .5), (.2, .74, .32, .74)], [(-.06, .27, -.06, 0), (.05, .27, .08, 0)], fine, sway=.02, tris=2300)
        with m.at(.25, .12, 0): person(1.42, [(-.17, .62, -.1, .6), (.19, .64, .15, .48)], [(-.05, .27, -.07, 0), (.06, .27, .02, 0)], fine, sway=.05, female=True, tris=2300)
        for i in range(9): a = i / 8 * pi; m.ell('leaf', (cos(a) * .42, 1.72 + sin(a) * .16, .06), (.1, .07, .04), fine, seg=8, ring=5)
    with piece('ganas'):  # frieze of dancing dwarfs, 1.8 x .62
        box(-.9, .9, 0, .62, -.06, .01, red); box(-.9, .9, 0, .05, -.06, .12, red); box(-.9, .9, .57, .62, -.06, .14, red)
        for i in range(4):
            q = 1 if i % 2 else -1
            with m.at(-.675 + i * .45, .05, 0): person(.5, [(-.2, .7 + q * .06, -.26, .72 + q * .2), (.2, .7 - q * .06, .25, .7 - q * .15)], [(-.15, .27, -.08, .05 if q > 0 else 0), (.15, .27, .1, 0 if q > 0 else .06)], fine, belly=1.75, crown=0, sway=.02 * q, z=.06, tris=700, vox=.016)
    with piece('beasts'):  # elephants and lions along the plinth of Virupaksha, 1.8 x .62
        box(-.9, .9, 0, .62, -.06, .01, gold); box(-.9, .9, 0, .05, -.06, .16, gold); box(-.9, .9, .57, .62, -.06, .18, gold)
        with fuse(m, 'ele', fine, voxel=.011, tris=1500), m.at(-.42, .05, .05):
            m.ell('b', (.02, .29, 0), (.25, .17, .13), fine); m.ell('h', (-.24, .33, .03), (.12, .13, .11), fine); m.ell('ear', (-.17, .32, .13), (.07, .1, .025), fine); m.tube('tr', [(-.33, .3, .04, .05, .05), (-.38, .18, .05, .035, .035), (-.36, .07, .06, .025, .025), (-.3, .05, .06, .02, .02)], fine, seg=8); m.tube('tk', [(-.32, .23, .1, .016, .016), (-.4, .2, .13, .008, .008)], fine, seg=6)
            for q in (-.14, -.05, .11, .2): m.tube('l', [(q, .22, .03, .055, .055), (q, 0, .03, .045, .045)], fine, seg=8)
        with fuse(m, 'lion', fine, voxel=.011, tris=1500), m.at(.45, .05, .05):
            m.ell('b', (.05, .27, 0), (.21, .11, .09), fine); m.ell('mane', (-.17, .37, .02), (.12, .13, .11), fine); m.ell('m', (-.27, .34, .04), (.07, .06, .06), fine); m.tube('tl', [(.24, .3, 0, .02, .02), (.34, .4, .02, .016, .016), (.28, .49, .03, .016, .016), (.2, .46, .03, .025, .025)], fine, seg=6)
            for a, b in ((-.14, -.24), (-.06, -.02), (.14, .1), (.2, .27)): m.tube('l', [(a, .22, .03, .045, .045), (b, 0, .04, .032, .032)], fine, seg=8)
    # ---- Nandi of polished black stone, 2.5 long, with a marigold garland
    with piece('nandi'):
        sq([(0, .82), (.1, .82), (.12, .76), (.2, .76)], black, d=1.55)
        with fuse(m, 'bull', black, voxel=.03, tris=5200, relax=4), m.at(0, .2, -.1):
            E = lambda c, r: m.ell('e', c, r, black, seg=18, ring=12); T = lambda *p: m.tube('t', list(p), black, seg=14)
            E((0, .56, -.25), (.52, .5, .95)); E((0, .62, -.75), (.5, .5, .5)); E((0, 1.0, .2), (.26, .3, .32)); T((0, .7, .3, .4, .45), (0, 1.05, .62, .27, .3), (0, 1.42, .82, .2, .21)); E((0, 1.56, .92), (.21, .2, .25)); T((0, 1.55, .98, .18, .17), (0, 1.42, 1.2, .13, .12), (0, 1.36, 1.3, .13, .1)); T((0, .35, .55, .1, .3), (0, .85, .88, .04, .16), (0, 1.25, 1.02, .03, .05))
            for s in (-1, 1):
                T((s * .13, 1.7, .86, .065, .065), (s * .19, 1.85, .84, .05, .05), (s * .17, 1.98, .88, .025, .025)); T((s * .18, 1.6, .82, .05, .04), (s * .36, 1.56, .76, .08, .03), (s * .47, 1.5, .74, .02, .015)); E((s * .165, 1.58, 1.02), (.035, .045, .05))
                T((s * .4, .4, .3, .17, .2), (s * .5, .14, .72, .11, .12), (s * .42, .1, .95, .09, .09)); T((s * .42, .12, .92, .09, .09), (s * .3, .08, .55, .07, .07)); T((s * .5, .42, -.75, .2, .3), (s * .62, .14, -.2, .12, .13), (s * .55, .08, -.65, .08, .08)); E((s * .42, .06, 1.0), (.1, .07, .12))
            T((.15, .75, -1.15, .06, .06), (.35, .4, -1.2, .04, .04), (.55, .1, -.95, .05, .05))
        m.tube('bells', [(cos(a) * .33, 1.12 + sin(a) * .16 , .66 + sin(a) * -.36, .035, .035) for a in [i / 30 * 2 * pi for i in range(31)]], black, seg=8, cap=False)
        for i in range(34): a = pi + i / 33 * pi; q = sin(a); m.ell('mg', (cos(a) * .3, 1.52 + q * .62, 1.0 + (1 + q) * .02 - abs(cos(a)) * .3 + (.03 if i % 2 else 0)), (.055, .055, .05), flower, seg=7, ring=5)
    # ---- lattice windows, 1 x 1.3
    def frame(mat):
        for s in (-1, 1): box(min(s * .4, s * .54), max(s * .4, s * .54), .1, 1.2, 0, .15, mat)
        box(-.54, .54, 1.18, 1.3, 0, .16, mat); box(-.58, .58, 0, .12, 0, .2, mat); box(-.42, .42, .1, 1.2, -.02, .0, hole, .002)
    with piece('jali'):
        frame(gold)
        for i in range(-5, 9):
            for d in (1, -1):
                P = [(x, y) for x, y in [(d * (y - .65 - (i - 1.5) * .2), y) for y in [.12 + t / 60 * 1.06 for t in range(61)]] if abs(x) <= .4]
                if len(P) > 2: a, b = P[0], P[-1]; m.tube('lat', [(a[0], a[1], .05 + d * .008, .026, .035), (b[0], b[1], .05 + d * .008, .026, .035)], gold, seg=4)
    with piece('jali2'):
        frame(gold)
        for i in range(4):
            for j in range(5): m.tube('ring', [(-.3 + i * .2 + cos(a) * .115, .24 + j * .205 + sin(a) * .115, .055 + (.012 if (i + j) % 2 else 0), .02, .032) for a in [k / 16 * 2 * pi for k in range(17)]], gold, seg=4, cap=False)
    # ---- horseshoe arch (kudu / gavaksha), 1 wide, a face looking out
    with piece('kudu'):
        P = [(cos(a) * .34, .4 + sin(a) * .34) for a in [rad(-50 + i * 280 / 24) for i in range(25)]]; m.tube('arch', [(x, y, .05, .05, .07) for x, y in P], gold, seg=8, up=(0, 0, 1)); m.tube('arch2', [(x * 1.22, .4 + (y - .4) * 1.24, .03, .035, .05) for x, y in P], gold, seg=6, up=(0, 0, 1)); m.ell('in', (0, .4, .0), (.32, .32, .04), red, seg=16, ring=8)
        m.ell('face', (0, .4, .06), (.14, .17, .1), fine, seg=14, ring=10); m.ell('hair', (0, .54, .04), (.16, .09, .09), fine); m.ell('nose', (0, .39, .15), (.02, .04, .025), fine, seg=8, ring=6); m.tube('fin', [(0, .78, .04, .07, .05), (0, .88, .04, .09, .05), (0, 1.0, .03, .01, .01)], gold, seg=8)
        for s in (-1, 1): m.tube('fl', [(s * .26, .13, .04, .05, .05), (s * .4, .06, .04, .06, .05), (s * .54, .12, .04, .03, .03), (s * .5, .19, .04, .012, .012)], gold, seg=8)
        box(-.55, .55, -.02, .06, -.03, .13, gold)
    # ---- little shrines of the roof garland: square (kuta) and barrel-vaulted (shala)
    with piece('kuta'):
        sq([(0, .5), (.08, .5), (.1, .42), (.42, .42), (.44, .54), (.5, .56), (.56, .44), (.6, .44)], gold); sq([(.6, .46), (.66, .52), (.76, .53), (.88, .46), (.98, .3), (1.04, .12)], gold, .18); rnd([(1.03, .1), (1.07, .14), (1.12, .13), (1.16, .06), (1.24, .05), (1.3, .0)], gold, 10)
        for a in range(4):
            with m.at(ry=a * pi / 2):
                m.tube('k', [(cos(t) * .17, .78 + sin(t) * .15, .5, .035, .04) for t in [rad(-30 + i * 24) for i in range(11)]], gold, seg=5); m.ell('ki', (0, .78, .48), (.12, .1, .04), fine, seg=8, ring=5)
                for s in (-1, 1): box(min(s * .36, s * .27), max(s * .36, s * .27), .1, .42, .4, .46, gold, .006)
                m.ell('d', (0, .25, .42), (.07, .13, .05), fine, seg=8, ring=6)
    with piece('shala'):
        with m.at(s=(1.85, 1, .82)): sq([(0, .5), (.08, .5), (.1, .44), (.42, .44), (.44, .53), (.5, .55), (.56, .46), (.6, .46)], gold)
        n = 12; pr = [(cos(a) * .4, .6 + .06 + sin(a) * .4) for a in [i / n * pi for i in range(n + 1)]]; pr = [(.38, .58)] + pr + [(-.38, .58)]; vs = [(x, y, z) for x in (-.86, .86) for z, y in pr]; k = len(pr); m.add('vault', vs, [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)] + [tuple(range(k)), tuple(range(k, 2 * k))], gold, mods=[('BEVEL', dict(width=.012, segments=1, limit_method='ANGLE', angle_limit=rad(40)))])
        for x in (-.55, 0, .55): rnd_ = m.tube('fi', [(x, 1.05, 0, .06, .06), (x, 1.1, 0, .1, .1), (x, 1.15, 0, .08, .08), (x, 1.19, 0, .035, .035), (x, 1.3, 0, .004, .004)], gold, seg=8)
        for z, r in ((1, 0), (-1, pi)):
            with m.at(ry=r): m.tube('k', [(cos(t) * .24, .78 + sin(t) * .2, .4, .045, .05) for t in [rad(-30 + i * 20) for i in range(13)]], gold, seg=6); m.ell('ki', (0, .78, .38), (.17, .15, .05), fine, seg=10, ring=6); [box(x - .04, x + .04, .1, .42, .35, .4, gold, .006) for x in (-.72, -.38, .38, .72)]; m.ell('d', (0, .25, .37), (.09, .14, .05), fine, seg=8, ring=6)
    with piece('linga'):
        rnd([(0, .55), (.12, .55), (.16, .46), (.34, .4), (.42, .5), (.56, .52), (.58, .46)], black, 32); rnd([(.5, .23), (.95, .23), (1.06, .19), (1.12, .1), (1.14, .0)], black, 24); m.poly('spout', [(-.13, .42), (.13, .42), (.1, .56), (-.1, .56)], .7, black, .01, bend=lambda x, y, z: (x, y, z + .62), seg=1); [m.ell('mg', (cos(a) * .25, .84 + .03 * sin(a * 3), sin(a) * .25), (.04, .04, .04), flower, seg=6, ring=4) for a in [i / 18 * 2 * pi for i in range(18)]]
    with piece('lionseat'):  # guardian lion beside the steps
        box(-.32, .32, 0, .16, -.45, .45, red, .02)
        with fuse(m, 'gl', fine, voxel=.018, tris=2200, relax=3), m.at(0, .16, 0):
            m.ell('b', (0, .3, -.12), (.2, .3, .28), fine); m.ell('ch', (0, .5, .08), (.2, .26, .19), fine); m.ell('mane', (0, .82, .1), (.26, .28, .22), fine); m.ell('f', (0, .84, .28), (.13, .11, .15), fine); m.ell('j', (0, .7, .31), (.09, .035, .1), fine); m.ell('nz', (0, .88, .42), (.05, .035, .03), fine); [m.ell('cu', (cos(a) * .24, .84 + sin(a) * .27, .14), (.07, .07, .07), fine, seg=8, ring=6) for a in [i / 11 * 2 * pi for i in range(11)]]
            for s in (-1, 1): m.tube('fl', [(s * .13, .5, .16, .08, .08), (s * .14, .2, .26, .065, .065), (s * .14, .03, .32, .07, .1)], fine, seg=10); m.ell('hl', (s * .2, .14, -.05), (.1, .15, .24), fine); m.ell('ea', (s * .16, 1.03, .1), (.05, .07, .04), fine); m.ell('ey', (s * .07, .87, .37), (.035, .03, .03), fine)
    return m, names
if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []; m, names = build(); print('TRIS', sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in m.parts))
    if a[:1] == ['preview']:
        m.preview(a[1], [], (420, 520), 8); co = bpy.context.scene.camera; hh = dict(cavepillar=3, templepillar=3, nataraja=2.2, vishnu=2.2, guardian=2.1, couple=2.1, ganas=.62, beasts=.62, nandi=2.3, jali=1.3, jali2=1.3, kudu=1, kuta=1.3, shala=1.3, linga=1.15, lionseat=1.3)
        for i, n in enumerate(names):
            if len(a) > 2 and n not in a[2:]: continue
            x, h = i * 5, hh[n]; d = max(h, 1.9 if n in ('ganas', 'beasts', 'shala', 'nataraja') else 1.3 if n == 'nandi' else 0) * 2.5; c = g2b((x + d * .4, h * .5 + d * .12, d)); co.location = c; co.rotation_euler = (g2b((x, h / 2, 0)) - c).to_track_quat('-Z', 'Y').to_euler(); co.data.lens = 60; bpy.context.scene.render.filepath = f'{a[1]}_{i:02d}.png'; bpy.ops.render.render(write_still=True)
    else: m.finish(2048, samples=16, tris=60000)
