"""Doors, window, gate and temple bell. Each prop hangs on a bone of the same name, so one file and one texture set carries them all;
the game cuts them apart again.  blender -b --factory-startup --python-exit-code 1 -P tools/blender/props.py -- [preview <path>]
Origins: doors and window = middle of the bottom edge, front towards +z; gate = hinge; bell, clapper, link = hanging point."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from kit import *
def grain(axis='z', dark='#2a170c'):
    def f(s, g):
        k = (7., 7., .7) if axis == 'z' else (.7, 7., 7.); n = g.noise(g.sc(g.pos, k), 5., 6., .65, .6); fine = g.noise(g.sc(g.pos, tuple(x * 6 for x in k)), 4., 3.); s.c = g.mix(s.c, dark, g.ss(.42, .72, n) * .6); s.c = g.mul(s.c, .75 + .5 * fine); s.H = n * 1.4 + fine * .6; s.r = g.m('ADD', .62, fine * .2)
    return f
def patina(s, g):
    n = g.noise(g.pos, 5., 6., .65); a = g.ss(.75, .35, g.ao(.1)); t = (a * .8 + g.ss(.6, .78, n) * .55).min(1.); s.c = g.mix(s.c, '#4f6a55', t * .6); s.c = g.mul(s.c, .72 + .5 * n); s.m = .92 * (1. - t * .75); s.r = g.m('ADD', .3 + n * .15, t * .35)
def rust(s, g): n = g.noise(g.pos, 12., 6., .7); s.c = g.mix(s.c, '#5a2f1a', g.ss(.5, .75, n) * .7); s.m = .7 * (1. - g.ss(.5, .75, n)); s.r = .5 + n * .3
def build():
    m = Model('props'); A = lambda n, *a, **k: m.mat(n, *a, **k); X = 0
    teak = A('teak', '#5e3218', 'leather', extra=grain(), ao=.2); teakh = A('teakh', '#5e3218', 'leather', extra=grain('x'), ao=.2); old = A('old', '#6d5138', 'leather', extra=grain(), ao=.2); oldh = A('oldh', '#5c4129', 'leather', extra=grain('x'), ao=.2); brass = A('brass', '#b9812c', 'gold', extra=patina); iron = A('iron', '#4a4744', 'dark', extra=rust); bronze = A('bronze', '#a8742f', 'gold', extra=patina, ao=.25); dark = A('hole', '#120d0a', 'cloth')
    def box(x0, x1, y0, y1, z0, z1, mat, bev=.012): return m.poly('box', [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], z1 - z0, mat, bev, bend=lambda x, y, z: (x, y, z + (z0 + z1) / 2), seg=1)
    def prop(name, x): m.bone(name, None, (x, 0, 0)); return name
    def stud(x, y, z, r, mat, h=1.): m.ell('stud', (x, y, z), (r, r, r * h), mat, seg=8, ring=4)
    def flower(x, y, z, r, mat, n=8):
        for i in range(n):
            a = i / n * 2 * pi; m.ell('petal', (x + cos(a) * r * .62, y + sin(a) * r * .62, z), (r * .3, r * .3, r * .22), mat, seg=6, ring=4)
        m.ell('mid', (x, y, z), (r * .34, r * .34, r * .4), mat, seg=8, ring=4)
    def ringpull(x, y, z, r, mat): stud(x, y, z, r * .45, mat, .8); m.tube('ringp', [(x + sin(a) * r, y - r * .9 + cos(a) * r, z + r * .3 + .01 * cos(a), r * .16, r * .16) for a in [i / 20 * 2 * pi for i in range(21)]], mat, seg=8, up=(0, 0, 1), cap=False)
    # ---- temple door, 1.7 x 3.2: two carved leaves in a stepped frame
    prop('temple', 0)
    with m.on('temple'):
        for i, (o, z) in enumerate(((0, .2), (.09, .15), (.17, .1))):
            w = .85 - o; t = .1
            for s in (1, -1): box(min(s * w, s * (w - t)), max(s * w, s * (w - t)), 0, 3.2 - o, 0, z, teak)
            box(-w, w, 3.2 - o - t, 3.2 - o, 0, z, teakh)
        for i in range(9): flower((i - 4) * .185, 3.15, .2, .062, teak, 6)
        for s in (1, -1):
            for i in range(10): stud(s * .8, .25 + i * .28, .2, .03, teak, .7)
        box(-.85, .85, 0, .09, 0, .24, teakh); box(-.62, .62, .02, 2.97, -.02, .01, dark, .002)
        for s in (1, -1):
            x0, x1 = (.012, .59) if s > 0 else (-.59, -.012); box(x0, x1, .09, 2.94, 0, .055, teak, .006); c = (x0 + x1) / 2
            for q in (x0, x1 - .055): box(q, q + .055, .09, 2.94, .05, .085, teak)
            for j in range(6): box(x0, x1, .09 + j * .56, .15 + j * .56, .05, .088, teakh)
            for j in range(5):
                y = .4 + j * .56
                with m.at(c, y, .05): m.armor('panel', [(-.2, -.2), (.2, -.2), (.2, .2), (-.2, .2)], .035, teak, teak, w=.16, dome=.3)
                if j == 2: flower(c, y, .085, .15, brass, 10)
                else: stud(c, y, .09, .05, brass, .9)
                for a, b in ((-.215, -.23), (.215, -.23), (-.215, .23), (.215, .23)): stud(c + a, y + b, .088, .017, brass)
            ringpull(s * .09, 1.62, .1, .075, brass)
            for y in (.5, 2.55): box(min(s * .3, s * .59), max(s * .3, s * .59), y - .035, y + .035, .085, .1, brass, .004)
    # ---- village door, 1.5 x 2.4: planks, iron straps, carved lintel
    prop('house', 4)
    with m.on('house'), m.at(4, 0, 0):
        for s in (1, -1): box(min(s * .6, s * .76), max(s * .6, s * .76), 0, 2.4, 0, .2, old)
        box(-.82, .82, 2.2, 2.42, 0, .24, oldh); box(-.76, .76, 0, .1, 0, .22, oldh)
        for i in range(7): stud((i - 3) * .2, 2.31, .24, .055, old, .6)
        for i in range(8): x = -.6 + i * .15; box(x + .004, x + .146, .1, 2.2, .02, .085 + (i * 7 % 3) * .008, old, .008)
        for y in (.5, 1.75):
            box(-.58, .58, y - .1, y + .1, .08, .125, oldh); box(-.6, .32, y - .032, y + .032, .125, .138, iron, .004)
            for i in range(5): stud(-.54 + i * .2, y, .138, .02, iron)
        ringpull(.44, 1.18, .12, .07, iron); box(.36, .52, 1.3, 1.36, .09, .13, iron, .004)
    # ---- window, 1 x 1.5: carved lattice in a frame with a sill
    prop('window', 8)
    with m.on('window'), m.at(8, 0, 0):
        box(-.42, .42, .05, 1.42, -.02, .0, dark, .002)
        for s in (1, -1): box(min(s * .4, s * .5), max(s * .4, s * .5), .06, 1.44, 0, .13, old)
        box(-.5, .5, 1.38, 1.5, 0, .15, oldh); box(-.56, .56, 0, .09, 0, .2, oldh); box(-.03, .03, .09, 1.4, .02, .09, old); box(-.42, .42, .5, .56, .02, .085, oldh)
        for s in (1, -1):
            with m.at(s * .215, .3, .03): m.armor('panel', [(-.165, -.18), (.165, -.18), (.165, .18), (-.165, .18)], .03, old, old, w=.2, dome=.5)
            for i in range(-3, 6):
                for d in (1, -1):
                    P = []
                    for t in range(41):
                        y = .57 + t / 40 * .8; x = s * .215 + d * (y - .97 - (i - 1) * .2)
                        if abs(x - s * .215) <= .185: P.append((x, y))
                    if len(P) > 2: a, b = P[0], P[-1]; m.tube('lat', [(a[0], a[1], .045 + d * .006, .012, .012), (b[0], b[1], .045 + d * .006, .012, .012)], old, seg=4)
    # ---- gate leaf, 2.5 x 5: hinge at x = 0, iron bands and long spikes against elephants
    prop('gate', 12)
    with m.on('gate'), m.at(12, 0, 0):
        for i in range(8): x = i * .3125; box(x + .006, x + .3065, 0, 5, -.07, .07 + (i * 5 % 3) * .008, old, .012)
        for y in (.3, 1.5, 2.7, 3.9, 4.75): box(0, 2.5, y - .13, y + .13, .06, .15, oldh); box(-.05, 2.5, y - .05, y + .05, .15, .17, iron, .004); box(0, 2.5, y - .13, y + .13, -.14, -.06, oldh)
        for y in (.9, 2.1, 3.3, 4.35):
            for i in range(6): x = .25 + i * .4; m.tube('spike', [(x, y, .06, .07, .07), (x, y, .085, .07, .07), (x, y, .1, .035, .035), (x, y, .27, .002, .002)], iron, seg=10, up=(0, 1, 0))
        for y in (.3, 1.5, 2.7, 3.9, 4.75):
            for i in range(9): stud(.12 + i * .285, y, .17, .03, iron)
        ringpull(2.3, 2.25, .19, .13, iron); m.tube('pivot', [(0, -.05, 0, .1, .1), (0, 5.1, 0, .1, .1)], old, seg=12)
    # ---- cast bell, 1.45 high, hung from y = 0
    prop('bell', 18)
    with m.on('bell'), m.at(18, 0, 0):
        pr = [(.0, -.17), (.16, -.175), (.3, -.2), (.4, -.27), (.45, -.38), (.475, -.5), (.49, -.62), (.505, -.76), (.53, -.9), (.575, -1.04), (.64, -1.18), (.73, -1.31), (.8, -1.4), (.815, -1.44), (.8, -1.46), (.74, -1.455), (.66, -1.33), (.56, -1.15), (.49, -.95), (.46, -.7), (.42, -.45), (.3, -.29), (.0, -.26)]
        n = 48; vs = [(sin(i / n * 2 * pi) * r, y, cos(i / n * 2 * pi) * r) for r, y in pr for i in range(n)]; fs = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(pr) - 1) for i in range(n)]; m.add('bellb', vs, fs, bronze, uv=[(i / n, j / len(pr)) for j in range(len(pr)) for i in range(n)], mods=[('WELD', dict(merge_threshold=1e-4))])
        for r, y, t in ((.455, -.36, .013), (.468, -.41, .009), (.51, -.76, .011), (.52, -.81, .016), (.532, -.86, .011), (.655, -1.19, .012), (.685, -1.235, .016), (.79, -1.375, .018)): m.tube('band', [(sin(a) * r, y, cos(a) * r, t, t) for a in [i / 40 * 2 * pi for i in range(41)]], bronze, seg=6, up=(0, 1, 0), cap=False)
        for i in range(16): a = i / 16 * 2 * pi; m.ell('petal', (sin(a) * .555, -.98, cos(a) * .555), (.05, .075, .05), bronze, seg=8, ring=6); m.ell('bead', (sin(a + .196) * .484, -.55, cos(a + .196) * .484), (.018, .018, .018), bronze, seg=8, ring=5)
        for a in (0, pi / 2): m.tube('crown', [(*p, .035, .035) for p in catmull([(sin(a) * .2, -.19, cos(a) * .2), (sin(a) * .19, -.06, cos(a) * .19), (0, .0, 0), (-sin(a) * .19, -.06, -cos(a) * .19), (-sin(a) * .2, -.19, -cos(a) * .2)], 14)], bronze, seg=10, up=(sin(a + pi / 2), 0, cos(a + pi / 2)))
    prop('clapper', 21)
    with m.on('clapper'), m.at(21, 0, 0): m.tube('rod', [(0, -.24, 0, .024, .024), (0, -1.2, 0, .03, .03)], iron, seg=10); m.ell('ball', (0, -1.27, 0), (.11, .13, .11), iron, seg=18, ring=12); m.tube('tail', [(0, -1.38, 0, .03, .03), (0, -1.55, 0, .022, .022), (0, -1.6, 0, .034, .034), (0, -1.64, 0, .012, .012)], iron, seg=10)
    prop('link', 23)  # one piece of chain, .25 long, hung from y = 0
    with m.on('link'), m.at(23, 0, 0):
        for q in (0, 1):
            y = -.0625 - q * .125; m.tube('ln', [((sin(a) * .038 if q else 0), y + cos(a) * .078, (0 if q else sin(a) * .038), .012, .012) for a in [i / 18 * 2 * pi for i in range(19)]], iron, seg=6, up=((0, 0, 1) if q else (1, 0, 0)), cap=False)
    return m
if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []; m = build()
    if a[:1] == ['preview']:
        sc = [(0, 1.6), (4, 1.2), (8, .75), (13.2, 2.5), (18, -.75)]; vw = []
        import kit; m.preview(a[1], [], (420, 560), 10); co = bpy.context.scene.camera; lo = bpy.data.objects['Sun']; lo.rotation_euler = (g2b((0, 0, 0)) - g2b((-2, 3, 3.2))).to_track_quat('-Z', 'Y').to_euler()
        for i, ((x, y), d) in enumerate(zip(sc, (6.2, 5, 3.4, 10, 3.6))): c = g2b((x + d * .3, y + d * .08, d)); co.location = c; co.rotation_euler = (g2b((x, y, 0)) - c).to_track_quat('-Z', 'Y').to_euler(); co.data.lens = 55; bpy.context.scene.render.filepath = f'{a[1]}_{i}.png'; bpy.ops.render.render(write_still=True)
        print('TRIS', sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in m.parts))
    else: m.finish(2048, samples=16)
