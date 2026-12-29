"""Carved granite of Vijayanagara for the Hampi map: pillars, the wheels and elephants of the stone chariot, Ugra Narasimha, Ganesha, gopuram figures.
Like heritage.py: every piece hangs on a bone of its own name, one texture set for all; the game cuts them apart (src/props.js, buildCarved).
blender -b --factory-startup --python-exit-code 1 -P tools/blender/hampi.py -- [preview <path> [piece ...]]
Origins: middle of the bottom edge, front towards +z. Pillars are 3 m high."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from kit import *
def granite(dark='#5b4c3f', pale='#d8c3a4', k=1.):
    def f(s, g):
        n = g.noise(g.pos, 2.6, 6., .66); fine = g.noise(g.pos, 60., 4., .7); big = g.noise(g.pos, 1.1, 3.)
        s.c = g.mix(s.c, dark, g.ss(.5, .74, n) * .6); s.c = g.mix(s.c, pale, g.ss(.52, .68, big) * .4); s.c = g.mul(s.c, .68 + .62 * fine); e = g.edge(.012); s.c = g.mix(s.c, pale, g.ss(.985, .8, e) * .45)
        s.H = (fine * 1. + n * 1.2) * k; s.r = .84 + (fine - .5) * .2; s.m = 0. * n
    return f
def build():
    m = Model('hampi'); X = [0]; names = []
    st = m.mat('st', '#a89076', 'cloth', extra=granite(), ao=.3); fine = m.mat('fine', '#b09a80', 'cloth', extra=granite(k=.6), ao=.16); dk = m.mat('dk', '#6f5f50', 'cloth', extra=granite('#3d332b', '#9a876f'), ao=.2); stu = m.mat('stucco', '#d9bd8c', 'cloth', extra=granite('#8a6a45', '#f0dcb4', .5), ao=.14)
    @contextmanager
    def piece(name):
        x = X[0]; X[0] += 5; names.append(name); m.bone(name, None, (x, 0, 0))
        with m.on(name), m.at(x, 0, 0): yield
    def box(x0, x1, y0, y1, z0, z1, mat, bev=.012): return m.poly('box', [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], z1 - z0, mat, bev, bend=lambda x, y, z: (x, y, z + (z0 + z1) / 2), seg=1)
    def sq(levels, mat, cut=0.):
        k = [(1, -1 + cut), (1, 1 - cut), (1 - cut, 1), (-1 + cut, 1), (-1, 1 - cut), (-1, -1 + cut), (-1 + cut, -1), (1 - cut, -1)] if cut else [(1, -1), (1, 1), (-1, 1), (-1, -1)]; n = len(k); vs = [(a * w, y, b * w) for y, w in levels for a, b in k]
        return m.add('sq', vs, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(levels) - 1) for i in range(n)] + [tuple(range(n)), tuple(range((len(levels) - 1) * n, len(levels) * n))], mat, mods=[('BEVEL', dict(width=.01, segments=1, limit_method='ANGLE', angle_limit=rad(30)))])
    def rnd(levels, mat, seg=16): return m.tube('rnd', [(0, y, 0, r, r) for y, r in levels], mat, seg=seg)
    def lotus(x, y, z, r, mat, n=8):
        with m.at(x, y, z):
            for i in range(n): a = i / n * 2 * pi; m.ell('pt', (cos(a) * r * .6, sin(a) * r * .6, 0), (r * .3, r * .3, r * .16), mat, seg=6, ring=4)
            m.ell('c', (0, 0, 0), (r * .3, r * .3, r * .22), mat, seg=8, ring=5)
    def bracket(y, w, mat):  # four arms that end in hanging lotus buds
        for a in range(4):
            with m.at(ry=a * pi / 2):
                m.poly('br', [(0, y), (0, y + .2), (w, y + .2), (w, y + .1), (w * .8, y + .06), (w * .55, y)], .26, mat, .01, seg=1); m.tube('bud', [(w * .9, y + .1, 0, .07, .07), (w * .9, y + .03, 0, .1, .1), (w * .9, y - .04, 0, .07, .07), (w * .9, y - .1, 0, .015, .015)], mat, seg=6)
    def cubes(w, mat, rel=True):  # square - eight sides - square - eight sides - square
        sq([(0, w * 1.28), (.12, w * 1.28), (.16, w), (.72, w)], mat); sq([(.7, w * .94), (1.18, w * .94)], mat, .56); sq([(1.16, w), (1.62, w)], mat); sq([(1.6, w * .94), (2.04, w * .94)], mat, .56); sq([(2.02, w), (2.36, w)], mat)
        if rel:
            for a in range(4):
                with m.at(ry=a * pi / 2): lotus(0, 1.39, w, .15, fine, 7); m.ell('f', (0, .42, w), (.06, .12, .035), fine, seg=6, ring=5); m.ell('fh', (0, .59, w), (.045, .05, .04), fine, seg=6, ring=4)
    with piece('bazaarpillar'): cubes(.25, st); sq([(2.36, .32), (2.46, .36), (2.52, .36)], st); bracket(2.62, .62, st); sq([(2.5, .3), (2.84, .3), (3., .3)], st)
    # ---- Vittala: a cluster of slender "singing" columns, and a rearing yali with its rider in front
    with piece('yalipillar'):
        box(-.46, .46, 0, .16, -.42, .78, st, .02); box(-.4, .4, .16, .34, -.36, .7, fine, .02); [m.ell('eb', (x, .25, .7), (.07, .06, .03), fine, seg=6, ring=4) for x in (-.27, -.09, .09, .27)]
        with m.at(0, 0, -.06):
            sq([(.34, .15), (2.4, .15)], st); [m.tube('col', [(cos(a) * .24, .34, sin(a) * .24, .07, .07), (cos(a) * .24, .46, sin(a) * .24, .045, .045), (cos(a) * .24, 1.3, sin(a) * .24, .042, .042), (cos(a) * .24, 1.36, sin(a) * .24, .06, .06), (cos(a) * .24, 1.42, sin(a) * .24, .042, .042), (cos(a) * .24, 2.2, sin(a) * .24, .045, .045), (cos(a) * .24, 2.34, sin(a) * .24, .08, .08)], fine, seg=7) for a in [i / 8 * 2 * pi + pi / 8 for i in range(8)]]
            sq([(2.32, .32), (2.42, .37), (2.5, .37)], st); bracket(2.62, .66, st); sq([(2.48, .32), (3., .32)], st)
        with fuse(m, 'yali', fine, voxel=.018, tris=3400, relax=2):
            m.tube('b', [(0, .62, .34, .13, .14), (0, 1.0, .38, .14, .16), (0, 1.4, .44, .16, .17), (0, 1.68, .48, .14, .15)], fine, seg=12); m.ell('h', (0, 1.86, .56), (.17, .18, .2), fine); m.ell('sn', (0, 1.82, .76), (.1, .07, .12), fine); m.ell('jw', (0, 1.7, .7), (.08, .03, .1), fine); m.tube('horn', [(0, 1.98, .66, .05, .05), (0, 2.12, .74, .035, .035), (0, 2.16, .84, .02, .02)], fine, seg=6)
            for s in (-1, 1): m.tube('hl', [(s * .13, .74, .34, .1, .13), (s * .16, .56, .5, .08, .09), (s * .15, .38, .44, .06, .08), (s * .15, .36, .58, .07, .05)], fine, seg=8); m.tube('fl', [(s * .13, 1.42, .52, .07, .08), (s * .15, 1.3, .72, .055, .06), (s * .15, 1.12, .7, .05, .05)], fine, seg=8); m.ell('ey', (s * .1, 1.92, .68), (.045, .05, .04), fine, seg=8, ring=6); m.ell('ea', (s * .16, 2.02, .5), (.05, .08, .04), fine, seg=8, ring=6); [m.ell('cu', (s * .17, 1.6 + i * .1, .42), (.06, .06, .08), fine, seg=6, ring=5) for i in range(4)]
            m.ell('rb', (0, 1.3, .18), (.1, .17, .1), fine)
    with piece('chariotwheel'):  # stands on y = 0, turned towards +z, radius .8
        with m.at(0, .8, 0):
            m.tube('disc', [(0, 0, -.1, .7, .7), (0, 0, .05, .7, .7)], st, seg=32, up=(0, 1, 0)); m.tube('rim', [(cos(a) * .73, sin(a) * .73, 0, .11, .09) for a in [i / 36 * 2 * pi for i in range(37)]], st, seg=8, cap=False); m.tube('ring', [(cos(a) * .36, sin(a) * .36, .05, .03, .03) for a in [i / 24 * 2 * pi for i in range(25)]], fine, seg=6, cap=False)
            m.tube('hub', [(0, 0, .04, .27, .27), (0, 0, .15, .25, .25), (0, 0, .17, .16, .16), (0, 0, .25, .14, .14), (0, 0, .28, .07, .07)], st, seg=20, up=(0, 1, 0))
            for r, n, z, q in ((.735, 26, .12, .042), (.5, 14, .06, .1), (.24, 8, .17, .05)):
                for i in range(n): a = i / n * 2 * pi; m.ell('pt', (cos(a) * r, sin(a) * r, z), (q * (1.5 if n == 14 else 1), q * (1.5 if n == 14 else 1), q * .5), fine, seg=6, ring=4)
    with piece('chariotelephant'):
        with fuse(m, 'el', fine, voxel=.022, tris=2600, relax=3):
            m.ell('b', (0, .82, -.2), (.34, .36, .56), fine); m.ell('h', (0, 1.02, .46), (.25, .29, .27), fine); [m.ell('dm', (s * .1, 1.24, .46), (.12, .1, .14), fine) for s in (-1, 1)]; m.tube('t', [(0, .98, .64, .13, .13), (0, .74, .8, .1, .1), (0, .46, .84, .08, .08), (0, .24, .88, .065, .065), (0, .16, 1.0, .055, .055), (0, .24, 1.08, .045, .045)], fine, seg=10)
            for s in (-1, 1): [m.tube('l', [(s * .2, .7, z, .15, .16), (s * .2, .3, z, .12, .12), (s * .2, 0, z, .135, .14)], fine, seg=10) for z in (.2, -.55)]; m.ell('ear', (s * .28, .98, .34), (.05, .25, .19), fine); m.tube('tk', [(s * .13, .8, .66, .035, .035), (s * .16, .72, .84, .025, .025)], fine, seg=6)
            m.ell('sd', (0, 1.17, -.18), (.26, .06, .34), fine); m.tube('ta', [(0, .95, -.74, .04, .04), (0, .5, -.78, .03, .03)], fine, seg=6)
    # ---- Ugra Narasimha under the seven hoods of Shesha, cut from one boulder in 1528. 3.35 m here, twice that in the game
    with piece('narasimha'):
        box(-1.15, 1.15, 0, .3, -.5, .85, st, .03); box(-1.05, 1.05, .3, .42, -.45, .78, fine, .02)
        for s in (-1, 1):
            with m.at(s * 1.08, 0, -.12): sq([(.3, .16), (.5, .16), (.54, .12), (1.5, .12), (1.56, .17), (1.7, .17)], st)
        m.tube('arch', [(cos(a) * 1.08, 1.7 + sin(a) * 1.12, -.14, .13, .16) for a in [i / 22 * pi for i in range(23)]], st, seg=8); [m.ell('fl', (cos(a) * 1.2, 1.7 + sin(a) * 1.24, -.12), (.09, .09, .07), fine, seg=6, ring=4) for a in [i / 18 * pi for i in range(19)]]; m.ell('ky', (0, 2.98, -.05), (.24, .22, .16), fine)
        with m.at(0, 1.6, -.25): m.ell('back', (0, 0, 0), (.92, 1.3, .2), dk, seg=24, ring=16)
        with fuse(m, 'nar', fine, voxel=.028, tris=9000, relax=2):
            m.ell('belly', (0, .92, .1), (.42, .42, .32), fine); m.ell('chest', (0, 1.35, .08), (.52, .36, .3), fine); m.ell('neck', (0, 1.66, .08), (.26, .2, .22), fine)
            for s in (-1, 1):
                m.tube('leg', [(s * .28, .62, .1, .24, .24), (s * .62, .72, .34, .22, .22), (s * .88, .8, .42, .19, .19), (s * .66, .6, .6, .16, .16), (s * .3, .5, .7, .14, .14), (s * .02, .5, .72, .11, .1)], fine, seg=12); m.tube('arm', [(s * .5, 1.5, .06, .2, .2), (s * .72, 1.26, .1, .16, .16), (s * .84, 1.02, .24, .13, .13), (s * .86, .98, .44, .13, .11)], fine, seg=12); m.ell('bang', (s * .7, 1.32, .1), (.2, .06, .19), fine)
                m.ell('eye', (s * .17, 2.0, .36), (.115, .115, .1), fine); m.ell('brow', (s * .17, 2.12, .34), (.15, .05, .11), fine); m.ell('cheek', (s * .22, 1.82, .3), (.15, .13, .13), fine); m.tube('fang', [(s * .15, 1.74, .4, .04, .04), (s * .15, 1.64, .43, .015, .015)], fine, seg=6); m.ell('ear', (s * .36, 2.1, .1), (.09, .12, .07), fine); [m.ell('mane', (s * (.36 + .1 * sin(i * 1.4)), 2.0 - i * .13, .06), (.13, .1, .15), fine) for i in range(5)]
            m.ell('head', (0, 1.94, .12), (.34, .32, .28), fine); m.ell('nose', (0, 1.9, .44), (.1, .09, .08), fine); m.tube('lip', [(-.26, 1.82, .34, .04, .05), (0, 1.8, .46, .05, .05), (.26, 1.82, .34, .04, .05)], fine, seg=8); m.tube('jaw', [(-.22, 1.66, .3, .05, .05), (0, 1.6, .4, .06, .05), (.22, 1.66, .3, .05, .05)], fine, seg=8)
            m.tube('crown', [(0, 2.14, .1, .34, .3), (0, 2.22, .1, .36, .32), (0, 2.28, .09, .28, .26), (0, 2.46, .07, .22, .2), (0, 2.6, .05, .12, .12), (0, 2.68, .04, .04, .04)], fine, seg=20); m.tube('neckl', [(sin(a) * .36, 1.56 - .2 * max(0, cos(a)), cos(a) * .3 + .1, .05, .05) for a in [i / 20 * 2 * pi for i in range(21)]], fine, seg=6, up=(0, 1, 0), cap=False)
        m.tube('band', [(-.9, .72, .52, .09, .035), (-.5, .74, .72, .09, .035), (0, .74, .78, .09, .035), (.5, .74, .72, .09, .035), (.9, .72, .52, .09, .035)], st, seg=8)
        with fuse(m, 'hood', fine, voxel=.03, tris=4200, relax=2):
            for i in range(7): a = rad(90 + (i - 3) * 21); x, y = cos(a) * .72, 2.08 + sin(a) * .72; m.tube('hs', [(cos(a) * .25, 2.05 + sin(a) * .3, -.1, .13, .1), (x * .8, 2.08 + sin(a) * .6, -.02, .16, .09), (x, y, .1, .14, .08), (x * 1.02, y + .06, .24, .07, .06)], fine, seg=10)
    with piece('ganesha'):  # Sasivekalu Ganesha, 2.4 m, with the snake tied round his belly
        box(-.9, .9, 0, .26, -.55, .75, st, .03)
        with fuse(m, 'gan', fine, voxel=.026, tris=7000, relax=3):
            m.ell('belly', (0, .82, .14), (.56, .5, .48), fine); m.ell('ch', (0, 1.3, .02), (.46, .3, .3), fine); m.ell('back', (0, .9, -.24), (.5, .7, .24), fine)
            for s in (-1, 1): m.tube('leg', [(s * .34, .46, .1, .25, .24), (s * .74, .44, .4, .2, .18), (s * .4, .38, .66, .15, .13), (s * .06, .36, .66, .11, .1)], fine, seg=12); m.tube('a1', [(s * .42, 1.36, .04, .15, .15), (s * .66, 1.08, .12, .12, .12), (s * .62, .84, .4, .1, .1)], fine, seg=10); m.tube('a2', [(s * .4, 1.42, -.06, .14, .14), (s * .72, 1.36, -.04, .11, .11), (s * .78, 1.66, .06, .09, .09), (s * .78, 1.8, .1, .11, .08)], fine, seg=10); m.ell('ear', (s * .46, 1.8, -.02), (.25, .29, .07), fine); m.tube('tk', [(s * .15, 1.6, .34, .05, .05), (s * .2, 1.5, .52, .03, .03)], fine, seg=7); m.ell('ey', (s * .14, 1.86, .28), (.05, .04, .04), fine)
            m.ell('hd', (0, 1.82, .08), (.31, .32, .3), fine); m.tube('tr', [(0, 1.74, .32, .16, .15), (0, 1.5, .44, .13, .13), (-.02, 1.22, .56, .11, .11), (-.08, 1.0, .66, .09, .09), (-.24, .94, .7, .08, .08), (-.3, 1.04, .7, .06, .06)], fine, seg=12); m.tube('cr', [(0, 2.02, .06, .28, .26), (0, 2.1, .06, .3, .28), (0, 2.2, .04, .2, .19), (0, 2.34, .02, .14, .13), (0, 2.42, .02, .03, .03)], fine, seg=18); m.tube('sn', [(sin(a) * .57, .9 + .06 * cos(a), cos(a) * .5 + .12, .045, .045) for a in [i / 24 * 2 * pi for i in range(25)]], fine, seg=6, up=(0, 1, 0), cap=False)
    # ---- plaster figures of a gopuram: a storey bay with a god between two attendants
    with piece('towergods'):
        box(-.95, .95, 0, .07, -.05, .28, stu, .01); box(-.95, .95, 1.12, 1.2, -.05, .3, stu, .01)
        with fuse(m, 'tg', stu, voxel=.022, tris=1500, relax=1):
            for x, k in ((0, 1.), (-.52, .8), (.52, .8)):
                with m.at(x, .07, .08, s=k): m.ell('t', (0, .58, 0), (.12, .2, .09), stu, seg=10, ring=7); m.ell('h', (0, .86, .02), (.085, .1, .085), stu, seg=10, ring=7); m.tube('c', [(0, .93, 0, .085, .08), (0, 1.02, 0, .05, .05), (0, 1.1, 0, .015, .015)], stu, seg=8); [m.tube('l', [(s * .06, .44, 0, .07, .07), (s * .08, .22, .02, .055, .055), (s * .08, 0, .02, .06, .08)], stu, seg=8) for s in (-1, 1)]; [m.tube('a', [(s * .12, .7, 0, .045, .045), (s * .23, .56, .03, .04, .04), (s * .2, .74 if s > 0 else .4, .1, .035, .035)], stu, seg=7) for s in (-1, 1)]
        for x in (-.28, .28, -.86, .86): box(x - .035, x + .035, .07, 1.12, 0, .16, stu, .006)
    return m, names
if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []; m, names = build(); print('TRIS', sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in m.parts))
    if a[:1] == ['preview']:
        m.preview(a[1], [], (420, 520), 8); co = bpy.context.scene.camera; hh = dict(bazaarpillar=3, yalipillar=3, chariotwheel=1.7, chariotelephant=1.6, narasimha=3.4, ganesha=2.5, towergods=1.4)
        for i, n in enumerate(names):
            if len(a) > 2 and n not in a[2:]: continue
            x, h = i * 5, hh[n]; d = max(h, 2) * 2.5; c = g2b((x + d * .4, h * .5 + d * .12, d)); co.location = c; co.rotation_euler = (g2b((x, h / 2, 0)) - c).to_track_quat('-Z', 'Y').to_euler(); co.data.lens = 60; bpy.context.scene.render.filepath = f'{a[1]}_{i:02d}.png'; bpy.ops.render.render(write_still=True)
    else: m.finish(2048, samples=16, tris=46000)
