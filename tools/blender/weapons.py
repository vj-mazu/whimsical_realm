"""The melee weapons.  blender -b --factory-startup --python-exit-code 1 -P tools/blender/weapons.py -- <signature|forge|armory> [preview <path>]
signature: katana, axe, shield, dagger, cutlass, made from the three drawings in ref/ (outline, bevels, engraving and paint are read from the picture).
forge: talwar, gada, trishul, katar.
armory: khanda, parashu, bhala, dhanush, chakram, and what flies: arrow, knife, stone.
Every weapon hangs on a bone of its own name. It is drawn upright: +y towards the tip, x across the blade, z towards the viewer, origin in the middle of the grip."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from kit import *
import numpy as np
REF = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'ref')

# ------------------------------------------------------------------ reading the drawings
class Pic:
    """a drawing on a plain background. a: colours [y, x, rgb] 0..1 counted from the top, m: where something is drawn"""
    def __init__(s, f, holes=()):
        s.im = bpy.data.images.load(os.path.join(REF, f)); w, h = s.im.size; s.w, s.h = w, h; a = np.empty(w * h * 4, np.float32); s.im.pixels.foreach_get(a); s.a = a.reshape(h, w, 4)[::-1, :, :3].copy()
        bg = np.median(s.a[:12].reshape(-1, 3), 0); near = np.abs(s.a - bg).max(2) < .05; out = np.zeros((h, w), bool); out[0] = out[-1] = True; out[:, 0] = out[:, -1] = True; out &= near
        for x, y in holes: out[y, x] = True
        n = 0
        while n != out.sum(): 
            n = out.sum()
            for _ in range(12): o = out; out = o.copy(); out[1:] |= o[:-1]; out[:-1] |= o[1:]; out[:, 1:] |= o[:, :-1]; out[:, :-1] |= o[:, 1:]; out &= near
        s.m = ~out
def blur(a, k):
    r = int(k * 3 + 1); g = np.exp(-np.arange(-r, r + 1) ** 2 / (2 * k * k)); g /= g.sum(); a = np.pad(a.astype(np.float32), r, mode='edge'); a = np.apply_along_axis(lambda v: np.convolve(v, g, 'valid'), 0, a); return np.apply_along_axis(lambda v: np.convolve(v, g, 'valid'), 1, a)
def inside(poly, X, Y):
    r = np.zeros(X.shape, bool); n = len(poly)
    for i in range(n):
        (x0, y0), (x1, y1) = poly[i - 1], poly[i]
        if y0 != y1: r ^= ((y0 > Y) != (y1 > Y)) & (X < (x1 - x0) * (Y - y0) / (y1 - y0) + x0)
    return r
def dist(mask):
    """distance to the edge, in pixels"""
    o = ~mask; e = np.zeros_like(mask); e[1:] |= o[:-1]; e[:-1] |= o[1:]; e[:, 1:] |= o[:, :-1]; e[:, :-1] |= o[:, 1:]; e &= mask; by, bx = np.nonzero(e); py, px = np.nonzero(mask); d = np.empty(len(py), np.float32)
    for i in range(0, len(py), 4000): d[i:i + 4000] = np.sqrt(((py[i:i + 4000, None] - by) ** 2 + (px[i:i + 4000, None] - bx) ** 2).min(1))
    r = np.zeros(mask.shape, np.float32); r[py, px] = d + .5; return r
class Frame:
    """picture pixels -> the weapon's own space: origin (ox, oy) = middle of the grip, turned so that `ang` points up, k metres per pixel"""
    def __init__(s, m, pic, x, ox, oy, k, up=(0, -1)):
        s.m, s.p, s.x, s.o, s.k = m, pic, x, (ox, oy), k; l = math.hypot(*up); s.u = (up[0] / l, up[1] / l); s.r = (-s.u[1], s.u[0])
    def __call__(s, x, y, z=0): dx, dy = x - s.o[0], y - s.o[1]; return (s.x + (dx * s.r[0] + dy * s.r[1]) * s.k, (dx * s.u[0] + dy * s.u[1]) * s.k, z * s.k)
    def paint(s, k=1., bump=1.2):
        """colour taken from the drawing wherever the surface faces the viewer (or his mirror image behind)"""
        def f(q, g):
            X, _, Z = g.xyz(g.pos); K = s.k; X = X - s.x; W, H = s.p.w, s.p.h
            u = (X * (s.r[0] / K) + Z * (s.u[0] / K) + s.o[0] + .5) * (1 / W); v = 1. - (X * (s.r[1] / K) + Z * (s.u[1] / K) + s.o[1] + .5) * (1 / H)
            t = g.n('TexImage', interpolation='Cubic', extension='EXTEND'); t.image = s.p.im; g.t.links.new(g.vec(u, v).k, t.inputs[0]); c = S(g, t.outputs[0]); n = g.xyz(S(g, g.n('NewGeometry').outputs['Normal']))[1].abs()
            w = g.ss(.2, .5, n) * k; q.c = g.mix(q.c, c, w); r, gg, b = g.xyz(c); q.H = q.H * .5 + (r + gg + b) * (bump / 3) * w
        return f
    def mask(s, *polys, cut=(), grow=0): Y, X = np.mgrid[0:s.p.h, 0:s.p.w]; r = np.zeros(X.shape, bool); [r.__ior__(inside(q, X, Y)) for q in polys]; [r.__iand__(~inside(q, X, Y)) for q in cut]; return r & s.p.m
    def relief(s, name, mask, f, mat, tris=2600, back=None, edge=1., den=None, step=1, z0=0.):
        """solid cut out along the mask; f(distance to the edge, x, y) = half its thickness in pixels. back: thickness behind (default: the same)"""
        ys, xs = np.nonzero(mask); y0, y1, x0, x1 = ys.min() - 4, ys.max() + 5, xs.min() - 4, xs.max() + 5; M = mask[y0:y1, x0:x1]; d = blur(dist(M), .6) * M; F = blur(M, 1.1) - .5; gy, gx = np.gradient(F); Y, X = np.mgrid[y0:y1, x0:x1].astype(np.float32); hgt = blur(np.where(M, f(d, X, Y), 0), .5)
        cell = (F[:-1, :-1] + F[1:, :-1] + F[:-1, 1:] + F[1:, 1:]) > 0; use = np.zeros(M.shape, bool); use[:-1, :-1] |= cell; use[1:, :-1] |= cell; use[:-1, 1:] |= cell; use[1:, 1:] |= cell
        full = np.zeros(M.shape, int); full[:-1, :-1] += cell; full[1:, :-1] += cell; full[:-1, 1:] += cell; full[1:, 1:] += cell; rim = use & (full < 4); g2 = np.maximum(gx * gx + gy * gy, 4e-3); mv = np.clip(F / g2, -1.5, 1.5); X = np.where(rim, X - gx * mv, X); Y = np.where(rim, Y - gy * mv, Y); hgt = np.where(rim, edge, np.maximum(hgt, edge))
        ix = -np.ones(M.shape, int); ix[use] = np.arange(use.sum()); n = int(use.sum()); xa, ya, ha = X[use], Y[use], hgt[use]; B = ha if back is None else np.full(n, float(back)); B = np.where(rim[use], np.minimum(B, edge), B); vs = [s(a, b, z0 + c) for a, b, c in zip(xa, ya, ha)] + [s(a, b, z0 - c) for a, b, c in zip(xa, ya, B)]
        a, b, c, e = ix[:-1, :-1][cell], ix[:-1, 1:][cell], ix[1:, 1:][cell], ix[1:, :-1][cell]; fs = [tuple(q) for q in np.stack([a, e, c, b], 1).tolist()] + [tuple(q) for q in np.stack([a + n, b + n, c + n, e + n], 1).tolist()]
        cp = np.pad(cell, 1); 
        for (dy, dx), (p, q) in {(-1, 0): ((0, 0), (0, 1)), (1, 0): ((1, 1), (1, 0)), (0, -1): ((1, 0), (0, 0)), (0, 1): ((0, 1), (1, 1))}.items():
            j, i = np.nonzero(cell & ~cp[1 + dy:1 + dy + cell.shape[0], 1 + dx:1 + dx + cell.shape[1]]); A, C = ix[j + p[0], i + p[1]], ix[j + q[0], i + q[1]]; fs += [tuple(t) for t in np.stack([A, C, C + n, A + n], 1).tolist()]
        full = 2 * len(fs); return den_(s.m.add(name, vs, fs, mat, mods=[('DECIMATE', dict(ratio=min(1., tris / full)))]), den)
    def turn(s, name, a, b, prof, mat, seg=20, flat=1., rot=0., cap=True, den=None):
        """turned part along the picture line a..b. prof: (position 0..1, radius in pixels). flat: depth against width"""
        P = [s(lerp(a[0], b[0], t), lerp(a[1], b[1], t)) for t, _ in prof]; d = V(P[-1]) - V(P[0]); cs = lambda t: (cos(t + rot), sin(t + rot)); n = len(P); vs = []; uv = []; sd = V((0, 0, 1)).cross(d).normalized()
        for j, ((t, r), p) in enumerate(zip(prof, P)):
            for i in range(seg): c, z = cs(i / seg * 2 * pi); vs.append(tuple(V(p) + sd * (c * r * s.k) + V((0, 0, z * r * flat * s.k)))); uv.append((i / seg, t))
        F = [(j * seg + i, j * seg + (i + 1) % seg, (j + 1) * seg + (i + 1) % seg, (j + 1) * seg + i) for j in range(n - 1) for i in range(seg)] + ([tuple(range(seg)), tuple((n - 1) * seg + i for i in reversed(range(seg)))] if cap else [])
        return den_(s.m.add(name, vs, F, mat, uv=uv), den)
def den_(ob, k):
    if k: at = ob.data.attributes.new('den', 'FLOAT', 'FACE'); at.data.foreach_set('value', [k] * len(ob.data.polygons))
    return ob
def sm(a, b, x): x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)

# ------------------------------------------------------------------ the drawings as weapons
def katana(m, pic, X):
    F = Frame(m, pic, X, 212, 358, .00091, up=(330, 25)); P = F.paint(); m.bone('katana', None, (X, 0, 0)); A = lambda n, *a, **k: m.mat('kat_' + n, *a, extra=k.pop('extra', P), **k)
    gold, wrap_, blade_ = A('gold', '#94702f', 'gold'), A('wrap', '#22252a', 'leather'), A('blade', '#8f98a2', 'steel', rough=.2, bump=.5); gp = A('goldplain', '#b98a35', 'gold', extra=lambda s, g: None); dk = A('golddark', '#4d3812', 'gold', extra=lambda s, g: None)
    with m.on('katana'):
        F.turn('grip', (92, 347), (368, 373), [(0, 26), (.03, 27.5), (.5, 26.2), (.97, 27.5), (1, 27)], wrap_, 28, .74, den=1.2)
        for i in range(24):  # the cord stands proud of the grip
            t = .04 + i * .04; F.turn('cord', (92 + 276 * (t - .012), 347 + 26 * (t - .012)), (92 + 276 * (t + .012), 347 + 26 * (t + .012)), [(0, 26.6), (.25, 28.4), (.75, 28.4), (1, 26.6)], wrap_, 24, .74, cap=False)
        F.turn('kashira', (51, 344), (97, 348), [(0, 17), (.05, 23), (.16, 27), (.8, 29.5), (.88, 31), (1, 30.5)], gold, 28, .76, den=1.2); F.turn('fuchi', (364, 372.5), (401, 376), [(0, 27), (.07, 30), (.52, 31), (.6, 27), (1, 27)], gold, 28, .76, den=1.2)
        F.turn('menuki', (279, 360), (279, 374), [(0, 1), (.5, 6), (1, 1)], gold, 10, 1); 
        # guard: a flower-shaped plate across the blade, with raised rim, scrolls and an oval seat
        c = F(406, 374); k = F.k; ang = math.atan2(F(500, 374)[0] - c[0], F(500, 374)[1] - c[1])
        with m.at(c[0], c[1], 0, -pi / 2, 0, 0):
            lob = lambda t: 1 - .10 * (1 - abs(sin(t * 2)) ** .55) ; R = 71 * k; n = 72; pts = [(cos(t) * R * lob(t) * .93, sin(t) * R * lob(t)) for t in [i / n * 2 * pi for i in range(n)]]
            for i, (s, z) in enumerate(((1, 1),)):
                V0 = lambda q, z: [(x * q, y * q, z * k) for x, y in pts]; L = [(.97, -10), (1, -7), (1, 7), (.97, 10), (.87, 10), (.85, 6), (.01, 6)]; L = [(.01, -6), (.85, -6), (.87, -10)] + L; vs = [p for q, z in L for p in V0(q, z)]; fs = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(L) - 1) for i in range(n)]
                m.add('tsuba', vs, fs, gp)
            for sd in (1, -1):
                m.tube('seat', [(cos(t) * 21 * k, sin(t) * 35 * k, sd * 7 * k, 5 * k, 4 * k) for t in [i / 28 * 2 * pi for i in range(29)]], gp, seg=8, cap=False)
                for q in range(4):
                    a0 = q * pi / 2 + pi / 4
                    for h in (1, -1):  # a pair of curling leaves in every lobe
                        sp = [((40 + 9 * cos(a) * (1 - a / 9)) * k, h * (13 + 9 * sin(a) * (1 - a / 9)) * k) for a in [j / 16 * 5.6 for j in range(17)]]; stem = catmull([(25 * k, h * 5 * k, 0), (33 * k, h * 3 * k, 0), (43 * k, h * 5 * k, 0), (*sp[0], 0)], 8); cc, ss_ = cos(a0), sin(a0); pp = [(p[0], p[1]) for p in stem[:-1]] + sp; N = len(pp)
                        m.tube('scroll', [(x * cc - y * ss_, x * ss_ + y * cc, sd * 6.5 * k, (3.2 - 1.6 * j / N) * k, (3 - 1.4 * j / N) * k) for j, (x, y) in enumerate(pp)], gp, seg=7, cap=True, up=(0, 0, 1))
                    m.tube('leaf', [((26 + j * 7) * cos(a0) * k, (26 + j * 7) * sin(a0) * k, sd * 6.5 * k, r * k, r * k * .8) for j, r in enumerate((1.5, 3.6, 4.2, 3, .6))], gp, seg=8)
        F.relief('habaki', F.mask([(411, 330), (449, 330), (449, 420), (411, 420)]), lambda d, x, y: 11.5 + 0 * x, gold, 300, edge=10.5, den=1.2)
        pa = F.mask([(447, 330), (640, 300), (1240, 270), (1240, 330), (1100, 380), (640, 420), (447, 420)])
        def th(d, x, y): t = (x - 447) / 780; return np.minimum(d * .34, 7.6 - 1.9 * t) + .1
        F.relief('blade', pa, th, blade_, 3400, edge=.25, den=1.7)
def axe(m, pic, X):
    F = Frame(m, pic, X, 359, 480, .00150); P = F.paint(); m.bone('axe', None, (X, 0, 0)); A = lambda n, *a, **k: m.mat('axe_' + n, *a, extra=P, **k); steel, gold, dark, lea, wood = A('steel', '#6d6f73', 'steel', rough=.42), A('gold', '#b9822e', 'gold'), A('dark', '#4a4c50', 'dark'), A('leather', '#4d2d1d', 'leather'), A('wood', '#4a3a30', 'leather'); c = 359
    with m.on('axe'):
        F.relief('blade', F.mask([(165, 30), (330, 30), (330, 360), (165, 360)]), lambda d, x, y: np.minimum(1.0 + d * .42, 9 + 15 * sm(235, 322, x)) + 7 * sm(4, 0, np.abs(y - 183) - 14 - 3 * sm(300, 268, x)) * sm(246, 262, x), steel, 3600, edge=1., den=1.15)
        hd = [(415, 41), (439, 72), (492, 72), (511, 51)]; oc = lambda h: [(-1, .56), (-.56, 1), (.56, 1), (1, .56), (1, -.56), (.56, -1), (-.56, -1), (-1, -.56)]  # hammer: an eight-sided block
        vs = [F(x, 181 - h * a, h * b * .86) for x, h in hd for a, b in oc(h)]; fs = [(j * 8 + i, j * 8 + (i + 1) % 8, (j + 1) * 8 + (i + 1) % 8, (j + 1) * 8 + i) for j in range(3) for i in range(8)] + [tuple(range(8)), tuple(range(31, 23, -1))]; m.add('hammer', vs, fs, steel, mods=[('BEVEL', dict(width=.0035, segments=2, limit_method='ANGLE', angle_limit=rad(20)))])
        vs = [F(x, 181 - h * a, h * b * .9) for x, h in ((385, 38), (416, 38)) for a, b in oc(h)]; m.add('neck', vs, [(i, (i + 1) % 8, 8 + (i + 1) % 8, 8 + i) for i in range(8)], dark)
        r8 = pi / 8; F.turn('socket', (c, 131), (c, 233), [(0, 30), (.07, 38), (.2, 37), (.5, 31), (.8, 37), (.94, 39), (1, 32)], dark, 8, .92, r8, den=1.2)
        F.turn('gold1', (c, 122), (c, 132), [(0, 26), (.3, 29), (.8, 29), (1, 27)], gold, 24); F.turn('gold2', (c, 230), (c, 243), [(0, 30), (.2, 31.5), (.6, 31.5), (1, 28)], gold, 24)
        vs = [F(x + q * h, 0 + y, z * h) for y, h in ((38, .2), (106, 29.5), (122, 20)) for x, q, z in ((c, -1, 0), (c, 0, 1), (c, 1, 0), (c, 0, -1))]; m.add('spike', vs, [(j * 4 + i, j * 4 + (i + 1) % 4, j * 4 + 4 + (i + 1) % 4, j * 4 + 4 + i) for j in range(2) for i in range(4)] + [(0, 1, 2, 3), (11, 10, 9, 8)], steel, mods=[('BEVEL', dict(width=.002, segments=1, limit_method='ANGLE', angle_limit=rad(20)))])
        F.turn('ferrule', (c, 242), (c, 279), [(0, 26), (.7, 26), (.86, 23), (1, 20)], dark, 24); m.ell('stud', F(359, 257.5, 25), (.0085, .0085, .006), dark, seg=12, ring=8)
        F.turn('shaft', (c, 270), (c, 368), [(0, 19.6), (1, 19.6)], wood, 20, cap=False); F.turn('ring1', (c, 361), (c, 384), [(0, 22), (.2, 26), (.8, 26), (1, 22)], gold, 28)
        F.turn('gripin', (c, 380), (c, 602), [(0, 19), (1, 19)], lea, 20, cap=False)
        for i in range(11):  # leather strap wound round the shaft, each turn overlapping the last
            y = 386 + i * 19.6; n = 24; vs, uv = [], []
            for j in range(n + 1):
                a = j / n * 2 * pi; yy = y + 7 * sin(a) + (a / (2 * pi) - .5) * 2
                for dy, r in ((0, 19.2), (1, 21), (19.5, 20), (21, 19)): vs.append(F(c + cos(a) * r, yy + dy, sin(a) * r)); uv.append((j / n, dy / 21))
            m.add('strap', vs, [(j * 4 + i2, j * 4 + i2 + 1, j * 4 + i2 + 5, j * 4 + i2 + 4) for j in range(n) for i2 in range(3)], lea, uv=uv, mods=[('SOLIDIFY', dict(thickness=.0006, offset=0))])
        F.turn('ring2', (c, 597), (c, 620), [(0, 22), (.2, 27), (.8, 27), (1, 22)], gold, 28); F.turn('pommel', (c, 619), (c, 686), [(0, 21), (.55, 37.5), (.78, 28), (1, 2)], dark, 6, .92, 0, den=1.2)
def shield(m, pic, X):
    F = Frame(m, pic, X, 900, 350, .00122); P = F.paint(); m.bone('shield', None, (X, 0, 0)); Y, XX = np.mgrid[0:pic.h, 0:pic.w]; a = pic.a; lum = a.mean(2); box = F.mask([(680, 50), (1120, 50), (1120, 675), (680, 675)])
    A = lambda n, *q, **k: m.mat('sh_' + n, *q, extra=k.pop('extra', P), **k); steel, gold, inn = A('steel', '#8b9096', 'steel', rough=.45), A('gold', '#c08a35', 'gold'), A('inner', '#4a423e', 'leather'); wood = A('back', '#4b2f1e', 'leather', extra=None); lea = A('strap', '#2f1d14', 'leather', extra=None)
    curve = lambda x, y: 26 - ((x - 900) ** 2) * .00085 - ((y - 350) ** 2) * .0002  # the whole shield bulges forward
    g = blur((a[..., 0] - a[..., 2] > .19) & box, 1.); sym = lambda q: [(1800 - x, y) for x, y in q]
    base = lambda f: (lambda d, x, y: np.maximum(1., curve(x, y) + f(d, x, y)))
    with m.on('shield'):
        F.relief('body', box, base(lambda d, x, y: 7 * sm(40, 30, d) - 0 * d + np.minimum(0, (d - 5) * 1.6)), A('mix', '#6b6f74', 'dark'), 5200, back=1., edge=1.5, den=1.)
        crest = [(900, 57), (991, 121), (988, 133), (968, 176), (900, 221), (834, 176), (812, 133), (810, 121)]; F.relief('crest', F.mask(crest), base(lambda d, x, y: np.minimum(d * .9, 9) + 5 * (1 - np.abs(x - 900) / 90) + 6 + 4 * sm(-4, 4, np.abs(x - 900) * -.62 + y - 141)), steel, 1300, back=0, edge=14.)
        cor = [(686, 180), (756, 157), (782, 197), (737, 224), (740, 293), (703, 316)]
        for i, q in enumerate((cor, sym(cor))): F.relief('corner', F.mask(q), base(lambda d, x, y: 8 + np.minimum(d * .8, 9)), gold, 700, back=0, edge=8.)
        star = [(900, 218), (928, 293), (943, 304), (998, 334), (940, 374), (930, 392), (900, 484), (870, 392), (860, 374), (802, 334), (857, 304), (872, 293)]
        F.relief('star', F.mask(star), base(lambda d, x, y: 6 + np.minimum(d * 1.0, 10) + np.clip(d - 14, 0, 40) * .62), gold, 1800, back=0, edge=8., den=1.3)
        wing = [[(745, 252), (815, 284), (832, 312), (806, 326), (792, 304), (748, 292)], [(748, 294), (797, 307), (808, 326), (800, 332), (752, 324)], [(760, 330), (802, 332), (822, 352), (790, 358), (776, 352)], [(804, 354), (836, 353), (820, 369)], [(845, 370), (867, 383), (832, 440), (786, 478), (773, 440), (811, 418)], [(864, 382), (872, 402), (810, 512), (785, 478), (830, 440)]]
        for w in wing:
            for q in (w, sym(w)): F.relief('ray', F.mask(q), base(lambda d, x, y: 3 + np.minimum(d * .7, 5)), gold, 260, back=0, edge=4.)
        F.relief('foot', F.mask([(900, 530), (932, 577), (900, 606), (868, 577)]), base(lambda d, x, y: 5 + np.minimum(d * .8, 14)), gold, 260, back=0, edge=5.)
        for x, y, mt, r in ((735, 387, steel, 8), (761, 488, steel, 8), (820, 568, steel, 8), (843, 128, steel, 8.5), (900, 99, steel, 8.5), (748, 184, gold, 8), (714, 279, gold, 8)):
            for xx in {x, 1800 - x}: z = curve(xx, y) + (7 if x in (735, 761, 820) else 19 if mt is steel else 15); m.ell('rivet', F(xx, y, z), (r * F.k, r * F.k, r * .8 * F.k), mt, seg=12, ring=8)
        O = [(0, 285), (85, 225), (205, 165), (190, 40), (155, -140), (80, -235), (0, -300)]; O = O + [(-x, y) for x, y in reversed(O[1:-1])]; k = F.k; den_(m.poly('back', [(X + x * k, y * k) for x, y in O], .006, wood, .001), .4)
        for y in (.09, -.11): den_(m.tube('arm', [(X + x, y, z, .02, .006) for x, z in ((-.12, -.002), (-.085, -.05), (0, -.075), (.085, -.05), (.12, -.002))], lea, seg=8, up=(0, 1, 0)), .6)
def crystal(s, g):  # light inside the stone
    r, gg, b = g.xyz(s.c); s.gl = g.ss(.05, .4, gg - r) * .3; s.r = .14; s.m = .05
def dagger(m, pic, X):
    F = Frame(m, pic, X, 337, 555, .00086); P = F.paint(bump=.8); m.bone('dagger', None, (X, 0, 0)); both = lambda s, g: (P(s, g), crystal(s, g)); A = lambda n, *q, **k: m.mat('dg_' + n, *q, extra=k.pop('extra', P), **k)
    gold, lea, bl, cord, gem = A('gold', '#b08a45', 'gold'), A('leather', '#26262a', 'leather'), A('blade', '#9fc9c6', 'steel', rough=.22, bump=.5, extra=both), A('cord', '#4b3a28', 'leather'), A('gem', '#5fc7a6', 'gem', extra=both); c = 337
    with m.on('dagger'):
        ho = [(337, 46), (312, 96), (302, 131), (293, 193), (302, 231), (305, 275), (303, 322), (296, 358), (283, 391), (299, 410), (304, 440), (370, 440), (375, 410), (391, 391), (378, 358), (371, 322), (369, 275), (372, 231), (381, 193), (372, 131), (362, 96)]
        F.relief('blade', F.mask([(280, 40), (394, 40), (394, 440), (280, 440)], cut=[[(240, 397), (283, 397), (290, 404), (301, 440), (240, 440)], [(434, 397), (391, 397), (384, 404), (373, 440), (434, 440)]]), lambda d, x, y: np.minimum(d * .5, 7) + .1 + np.clip(d - 14, 0, 30) * .1, bl, 2600, edge=.3, den=1.5)
        gd = F.mask([(245, 345), (430, 345), (430, 480), (366, 482), (337, 505), (308, 482), (245, 480)], cut=[[(280, 340), (330, 340), (318, 390), (320, 398), (307, 424), (290, 432), (272, 420), (262, 392), (283, 397)], [(394, 340), (344, 340), (356, 390), (354, 398), (367, 424), (384, 432), (402, 420), (412, 392), (391, 397)]])
        F.relief('guard', gd, lambda d, x, y: 5 + np.minimum(d * 1.1, 6) + 7 * sm(58, 8, np.abs(x - c)), gold, 2600, edge=3., den=1.3)
        for q in (1, -1): vs = [F(337, 414, q * 17), F(356, 441, q * 17), F(337, 468, q * 17), F(318, 441, q * 17), F(337, 441, q * 25)]; m.add('gem', vs, [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (3, 2, 1, 0)], gem)
        F.turn('neck', (c, 474), (c, 490), [(0, 22), (.3, 27), (.8, 25), (1, 22)], gold, 20, .9); F.turn('grip', (c, 480), (c, 616), [(0, 23), (.2, 21), (.6, 19.6), (1, 22)], lea, 24, .9, den=1.2)
        for i in range(6): y = 528 + i * 14.5; F.turn('wrap', (c, y - 6), (c, y + 9), [(0, 19.6), (.12, 22.2), (.85, 21), (1, 19.6)], lea, 22, .9, cap=False)
        for y, h in ((509, 5), (524, -5)): m.tube('cord', [(*F(c + cos(a) * 24, y + h * cos(a) * 1.0, sin(a) * 22), 4.2 * F.k, 4.2 * F.k) for a in [i / 24 * 2 * pi for i in range(25)]], cord, seg=8, up=(0, 1, 0), cap=False)
        m.ell('knot', F(337, 516, 24), (8 * F.k, 8 * F.k, 6 * F.k), cord, seg=12, ring=8); m.tube('end', [(*F(x, y, z), 3.6 * F.k, 3 * F.k) for x, y, z in ((338, 518, 26), (342, 528, 27), (346, 539, 24))], cord, seg=8)
        F.relief('pommel', F.mask([(295, 598), (380, 598), (380, 690), (295, 690)]), lambda d, x, y: 9 + np.minimum(d * .9, 6) + 9 * sm(640, 612, y) * sm(30, 10, np.abs(x - c)), gold, 1500, edge=6., den=1.3)
def cutlass(m, pic, X):
    F = Frame(m, pic, X, 939, 548, .00086); P = F.paint(bump=.8); m.bone('cutlass', None, (X, 0, 0)); both = lambda s, g: (P(s, g), crystal(s, g)); A = lambda n, *q, **k: m.mat('cl_' + n, *q, extra=k.pop('extra', P), **k)
    gold, lea, bl, iron, gem = A('gold', '#b08a45', 'gold'), A('leather', '#26262a', 'leather'), A('blade', '#7fd6bd', 'gem', bump=.6, extra=both), A('iron', '#33353a', 'dark'), A('gem', '#5fc7a6', 'gem', extra=both); c = 940
    with m.on('cutlass'):
        F.relief('blade', F.mask([(870, 40), (996, 40), (996, 398), (980, 412), (972, 440), (910, 440), (902, 412), (884, 398)]), lambda d, x, y: np.minimum(d * .5, 7.2) + .1 + np.clip(d - 14, 0, 30) * .08, bl, 2400, edge=.3, den=1.5)
        gd = F.mask([(860, 405), (884, 412), (906, 435), (924, 400), (926, 390), (940, 360), (956, 392), (957, 400), (976, 435), (1002, 412), (1024, 405), (1024, 474), (985, 474), (964, 470), (964, 486), (940, 486), (916, 486), (912, 472), (886, 474), (860, 474)], cut=[[(956, 474), (970, 466), (990, 474), (985, 490), (964, 482)]])
        F.relief('guard', gd, lambda d, x, y: 5 + np.minimum(d * .9, 8) + 7 * sm(50, 8, np.abs(x - c)), gold, 2200, edge=3., den=1.3)
        for q in (1, -1): vs = [F(940, 423, q * 18), F(956.5, 443.5, q * 18), F(940, 464, q * 18), F(925, 443.5, q * 18), F(940, 443.5, q * 25)]; m.add('gem', vs, [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (3, 2, 1, 0)], gem)
        F.turn('neck', (939, 473), (939, 487), [(0, 25), (.3, 27), (.8, 25), (1, 22)], gold, 20, .9); GP = [(940, 484), (941, 520), (940, 552), (936, 584), (934.5, 612)]
        for i, (p, q) in enumerate(zip(GP, GP[1:])): F.turn('grip', p, q, [(0, 21.5 + .6 * (i == 0)), (1, 21)], lea, 24, .9, cap=False, den=1.2)
        for i in range(8): t = .06 + i * .115; k = min(3, int(t * 4)); f = t * 4 - k; x, y = lerp(GP[k][0], GP[k + 1][0], f), lerp(GP[k][1], GP[k + 1][1], f); F.turn('wrap', (x, y - 6), (x, y + 10), [(0, 21), (.12, 23.4), (.85, 22.4), (1, 21)], lea, 22, .9, cap=False)
        F.turn('ring', (934, 609), (934, 623), [(0, 22), (.2, 25), (.8, 25.5), (1, 22)], gold, 22, .9); F.relief('pommel', F.mask([(890, 621), (970, 621), (970, 690), (890, 690)], cut=[[(955, 618), (972, 612), (980, 632), (958, 636)]]), lambda d, x, y: 8 + np.minimum(d * .8, 13), gold, 700, edge=5., den=1.3)
        K = catmull([(958, 470, 0), (985, 482, 0), (1015, 505, 0), (1031, 530, 0), (1036, 545, 0), (1031, 566, 0), (1012, 598, 0), (985, 616, 0), (955, 627, 0), (936, 632, 10), (925, 643, 19), (932, 653, 20), (939, 643, 20)], 44); m.tube('bow', [(*F(*p), (8 if i < 32 else 7 - (i - 32) * .25) * F.k, 6.4 * F.k) for i, p in enumerate(K)], iron, seg=8, up=(0, 0, 1))

# ------------------------------------------------------------------ weapons of the Indian smiths
def smith(m):
    """shared surfaces: watered steel, brass with cut flowers, red velvet, rosewood"""
    def wootz(s, g): a = g.noise(g.sc(g.pos, (60., 60., 26.)), 1., 5., .6, 2.2); b = g.ss(.46, .54, (a * 9.).sin() * .5 + .5); s.c = g.mix('#59636d', '#c3ccd4', b * .55 + .3); s.r = .22 + b * .12; s.H = b * .12
    def cut_(s, g): u = g.noise(g.pos, 75., 1., .5, 2.4); ln = g.ss(.05, .015, (u - .5).abs()); s.c = g.mix(s.c, '#4c300d', ln * .85); s.H = s.H - ln * 1.3
    def velvet(s, g): n = g.noise(g.pos, 260., 2.); s.c = g.mul(s.c, .7 + .6 * n); s.H = n * .5
    def grain(s, g): n = g.noise(g.sc(g.pos, (60., 60., 7.)), 1., 5., .6, .8); s.c = g.mul(s.c, .5 + 1. * n); s.H = n * .8
    A = m.mat; return dict(steel=A('wootz', '#9aa4ad', 'steel', extra=wootz), bright=A('bright', '#d5dbe2', 'steel', rough=.16), gold=A('fg_gold', '#c8952f', 'gold'), cut=A('fg_cut', '#c8952f', 'gold', extra=cut_), red=A('velvet', '#8e1420', 'cloth', extra=velvet), wood=A('rose', '#4a2114', 'leather', extra=grain), ruby=A('ruby', '#c01028', 'gem', extra=lambda s, g: setattr(s, 'gl', .22)), iron=A('fg_iron', '#4b4e55', 'dark'), green=A('emer', '#0f8f56', 'gem', extra=lambda s, g: setattr(s, 'gl', .18)))
def slab(m, name, X, mid, wid, th, mat, n=40, y0=0., y1=1., den=None, groove=0., tip=0.):
    """flat blade: mid(t) and wid(t) give centre and half width, th(t) half thickness at the ridge; both edges ground sharp"""
    pr = [(-1, .03), (-.72, .62), (-.3, 1.), (0, 1. - groove), (.3, 1.), (.72, .62), (1, .03)]; K = len(pr); vs, uv = [], []
    for i in range(n + 1):
        t = i / n; y = lerp(y0, y1, t); c = mid(t); w = max(.0006, wid(t)); h = max(.0004, th(t))
        ring_ = [(X + c + a * w, y, b * h) for a, b in pr] + [(X + c + a * w, y, -b * h) for a, b in reversed(pr)]; vs += ring_; uv += [(j / (2 * K), t) for j in range(2 * K)]
    N = 2 * K; return den_(m.add(name, vs, [(i * N + j, i * N + (j + 1) % N, (i + 1) * N + (j + 1) % N, (i + 1) * N + j) for i in range(n) for j in range(N)] + [tuple(range(N)), tuple(n * N + j for j in reversed(range(N)))], mat, uv=uv), den)
def lathe(m, name, X, pts, mat, seg=24, flat=1., shape=None, x=0): return m.tube(name, [(X + x, y, 0, r, r * flat) for y, r in pts], mat, seg=seg, up=(0, 0, 1), shape=shape)
def petals(m, X, y, z, r, mat, core, n=8, x=0):
    for i in range(n): a = i / n * 2 * pi; m.ell('petal', (X + x + cos(a) * r * .6, y + sin(a) * r * .6, z), (r * .3, r * .3, r * .16), mat, seg=8, ring=5)
    m.ell('heart', (X + x, y, z + math.copysign(r * .1, z)), (r * .3, r * .3, r * .24), core, seg=10, ring=6)
def talwar(m, M, X):  # curved Rajput sword with disc pommel; the edge is on the left (-x)
    m.bone('talwar', None, (X, 0, 0)); g, cu = M['gold'], M['cut']
    with m.on('talwar'):
        cv = lambda t: .012 * sin(t * pi * .5) - .012 + .15 * t ** 2.1; slab(m, 'blade', X, lambda t: cv(t), lambda t: lerp(.0205, .0235, smooth(.3, .75, t)) * (1 - smooth(.86, 1., t) ** 1.6 * .97), lambda t: lerp(.0052, .0032, t), M['steel'], 54, .072, .87, 1.6, groove=.22)
        lathe(m, 'grip', X, [(-.062, .0135), (-.045, .0125), (-.005, .0185), (.03, .0135), (.052, .013)], cu, 22, .85); lathe(m, 'neck', X, [(-.07, .017), (-.06, .0145)], g, 20); lathe(m, 'disc', X, [(-.0745, .002), (-.076, .03), (-.073, .043), (-.069, .046), (-.066, .043), (-.064, .02)], cu, 40); lathe(m, 'dome', X, [(-.104, .001), (-.102, .004), (-.098, .0045), (-.094, .004), (-.088, .012), (-.08, .02), (-.074, .022)], g, 24)
        for i in range(12): a = i / 12 * 2 * pi; m.ell('bead', (X + cos(a) * .0375, -.0635, sin(a) * .0375), (.0036,) * 3, M['ruby'] if i % 3 == 0 else g, seg=8, ring=5)
        for s in (1, -1): m.tube('quillon', [(X + s * x, y, 0, r, r * .95) for x, y, r in ((.0, .057, .0125), (.02, .058, .0095), (.042, .06, .0072), (.055, .061, .0085), (.064, .062, .0115), (.072, .063, .0075), (.0745, .063, .002))], g, seg=14); m.ell('collar', (X, .058, s * .009), (.016, .017, .007), cu, seg=16, ring=8); petals(m, X, .058, s * .0155, .0115, g, M['ruby'])
        for s in (1, -1): m.poly('langet', [(X - .008, .06), (X + .008, .06), (X + .0065, .098), (X, .108), (X - .0065, .098)], .0135, g, .002)
        P = catmull([(X - .04, .058, 0), (X - .062, .035, 0), (X - .066, -.005, 0), (X - .05, -.045, 0), (X - .034, -.068, 0)], 24); m.tube('bow', [(*p, .0052, .0064) for p in P], g, seg=10); m.ell('bowb', P[12], (.008, .01, .009), cu, seg=12, ring=8)
def gada(m, M, X):  # Hanuman's mace: a lobed iron-heavy brass head on a long shaft
    m.bone('gada', None, (X, 0, 0)); g, cu = M['gold'], M['cut']; lob = lambda t, v: 1 + .05 * abs(cos(t * 6)) - .025
    with m.on('gada'):
        lathe(m, 'shaft', X, [(-.24, .0175), (-.1, .0165), (.1, .0165), (.47, .0195)], M['wood'], 22); lathe(m, 'grip', X, [(-.105, .0185), (-.1, .0205), (.1, .0205), (.105, .0185)], M['red'], 22)
        for i in range(9): y = -.09 + i * .0225; m.tube('wire', [(X + cos(a) * .0212, y + .006 * sin(a), sin(a) * .0212, .0017, .0017) for a in [j / 24 * 2 * pi for j in range(25)]], g, seg=6, up=(0, 1, 0), cap=False)
        for y, r in ((-.115, .026), (.115, .026), (.24, .0265), (.36, .028)): lathe(m, 'band', X, [(y - .009, .017), (y - .007, r * .9), (y, r), (y + .007, r * .9), (y + .009, .017)], cu, 24)
        lathe(m, 'butt', X, [(-.315, .001), (-.31, .009), (-.3, .012), (-.288, .008), (-.275, .024), (-.255, .03), (-.238, .021)], g, 24)
        prof = [(.445, .02), (.452, .044), (.462, .05), (.472, .04), (.482, .062), (.5, .094), (.53, .121), (.565, .132), (.6, .127), (.635, .107), (.66, .08), (.672, .056), (.68, .05), (.692, .054), (.7, .044)]; lathe(m, 'head', X, prof, cu, 60, 1., lambda t, v: lob(t, v) if .2 < v < .85 else 1)
        for y, r in ((.487, .078), (.565, .136), (.65, .093)): m.tube('hoop', [(X + cos(a) * r, y, sin(a) * r, .0065, .0075) for a in [j / 48 * 2 * pi for j in range(49)]], g, seg=8, up=(0, 1, 0), cap=False)
        for i in range(12):
            a = i / 12 * 2 * pi; m.ell('jewel', (X + cos(a) * .131, .565, sin(a) * .131), (.0125,) * 3, M['ruby'] if i % 2 else M['green'], seg=10, ring=7); a += pi / 12
            m.tube('petal', [(X + cos(a) * r, y, sin(a) * r, w, .006) for y, r, w in ((.49, .083, .004), (.505, .1, .013), (.525, .118, .017), (.545, .13, .01), (.553, .134, .002))], g, seg=8, up=(cos(a), 0, sin(a))); m.tube('petal', [(X + cos(a) * r, y, sin(a) * r, w, .006) for y, r, w in ((.645, .1, .003), (.63, .112, .012), (.612, .124, .015), (.592, .13, .008), (.58, .133, .002))], g, seg=8, up=(cos(a), 0, sin(a)))
        lathe(m, 'crown', X, [(.698, .04), (.708, .046), (.718, .034), (.73, .02), (.742, .024), (.752, .018), (.762, .006), (.785, .0012)], g, 28)
def trishul(m, M, X):  # Shiva's trident with the damaru drum and a red scarf
    m.bone('trishul', None, (X, 0, 0)); g, cu = M['gold'], M['cut']
    with m.on('trishul'):
        lathe(m, 'shaft', X, [(-.62, .0125), (-.2, .0145), (.2, .0145), (.62, .013)], M['iron'], 18); lathe(m, 'butt', X, [(-.71, .0008), (-.66, .011), (-.645, .014), (-.63, .019), (-.615, .014)], g, 20)
        for y in (-.42, -.16, .16, .42): lathe(m, 'band', X, [(y - .012, .0145), (y - .009, .019), (y - .003, .017), (y, .0205), (y + .003, .017), (y + .009, .019), (y + .012, .0145)], cu, 22)
        lathe(m, 'grip', X, [(-.148, .0155), (-.144, .0175), (.144, .0175), (.148, .0155)], M['red'], 20)
        lathe(m, 'seat', X, [(.6, .013), (.61, .026), (.622, .02), (.634, .032), (.65, .036), (.664, .028), (.676, .018)], cu, 28)
        def prong(P, w, th, name): m.tube(name, [(*p, w(i / (len(P) - 1)), th(i / (len(P) - 1))) for i, p in enumerate(P)], M['bright'], seg=4, up=(0, 0, 1))
        slab(m, 'mid', X, lambda t: 0, lambda t: (lerp(.011, .017, smooth(0, .12, t)) if t < .3 else lerp(.017, .031, smooth(.3, .48, t))) * (1 - smooth(.46, 1.02, t) * 1.), lambda t: lerp(.0085, .005, t), M['bright'], 34, .67, 1.0, 1.4)
        for s in (1, -1):
            C = catmull([(0, .672, 0), (.05, .664, 0), (.098, .69, 0), (.118, .745, 0), (.112, .81, 0), (.106, .87, 0), (.122, .945, 0)], 30); prong([(X + s * p[0], p[1], 0) for p in C], lambda t: (.0125 + .009 * smooth(.55, .72, t)) * (1 - smooth(.74, 1., t) * .97), lambda t: .008 * (1 - .8 * t), 'side'); m.ell('knob', (X + s * .052, .665, 0), (.013, .013, .013), g, seg=12, ring=8)
            m.ell('eye', (X, .65, s * .035), (.0095, .0095, .006), M['ruby'], seg=12, ring=7)
        lathe(m, 'drum1', X, [(.52, .042), (.527, .044), (.532, .04), (.556, .017), (.58, .04), (.585, .044), (.592, .042)], M['wood'], 26)
        for y in (.523, .589): m.tube('hoop', [(X + cos(a) * .0435, y, sin(a) * .0435, .0036, .0045) for a in [j / 28 * 2 * pi for j in range(29)]], g, seg=7, up=(0, 1, 0), cap=False)
        for j in range(8): a = j / 8 * 2 * pi; m.tube('string', [(X + cos(a) * .042, .524, sin(a) * .042, .0011, .0011), (X + cos(a + .4) * .02, .556, sin(a + .4) * .02, .0011, .0011), (X + cos(a + .8) * .042, .588, sin(a + .8) * .042, .0011, .0011)], M['red'], seg=5)
        for s, l in ((1, .2), (-1, .15)): m.sheet('scarf', lambda u, v, s=s, l=l: (X + s * (.016 + .05 * v + .012 * sin(v * 7 + u)) + (u - .5) * .012, .51 - l * v, (u - .5) * (.03 + .04 * v) + .012 * sin(v * 9)), 6, 14, .0022, M['red'])
        m.tube('knot', [(X + cos(a) * .019, .51, sin(a) * .019, .009, .007) for a in [j / 20 * 2 * pi for j in range(21)]], M['red'], seg=8, up=(0, 1, 0), cap=False)
def katar(m, M, X):  # punch dagger: two bars across an H-shaped frame
    m.bone('katar', None, (X, 0, 0)); g, cu = M['gold'], M['cut']
    with m.on('katar'):
        slab(m, 'blade', X, lambda t: 0, lambda t: lerp(.041, .023, smooth(0, .62, t)) * (1 - smooth(.62, 1, t) * .985), lambda t: lerp(.0072, .0062, t) if t < .8 else lerp(.0062, .001, (t - .8) / .2), M['steel'], 40, .058, .36, 1.5, groove=.45)
        for q in (1, -1): m.poly('ridge', [(X - .0035, .06), (X + .0035, .06), (X + .001, .27), (X - .001, .27)], .0155, g, .001); 
        m.poly('base', [(X - .049, .04), (X + .049, .04), (X + .046, .058), (X + .02, .068), (X, .088), (X - .02, .068), (X - .046, .058)], .021, cu, .003)
        for s in (1, -1):
            m.poly('arm', [(X + s * .0405, .05), (X + s * .0515, .05), (X + s * .054, -.06), (X + s * .058, -.135), (X + s * .05, -.15), (X + s * .044, -.135), (X + s * .043, -.06)], .013, cu, .003); m.ell('fin', (X + s * .051, -.152, 0), (.007, .009, .007), g, seg=10, ring=7)
            m.ell('jew', (X, .064, s * .0115), (.0085, .0105, .005), M['ruby'], seg=12, ring=7)
        for y in (-.012, .017): m.tube('bar', [(X + x, y, 0, r, r) for x, r in ((-.045, .006), (-.03, .0078), (0, .0098), (.03, .0078), (.045, .006))], g, seg=14, up=(0, 1, 0)); m.ell('ball', (X, y, 0), (.0085, .0118, .0118), cu, seg=12, ring=8)

def khanda(m, M, X):  # straight war sword: broad, widening to a blunt tip, strengthened spine, basket hilt with a spike
    m.bone('khanda', None, (X, 0, 0)); g, cu = M['gold'], M['cut']
    with m.on('khanda'):
        slab(m, 'blade', X, lambda t: 0, lambda t: lerp(.027, .041, smooth(.25, .92, t)) * (1 - smooth(.93, 1., t) ** 1.5 * .96), lambda t: lerp(.0062, .0038, t), M['steel'], 70, .075, .92, 1.6, groove=.3)
        for q in (1, -1): m.poly('spine', [(X - .0085, .07), (X + .0085, .07), (X + .006, .56), (X, .6), (X - .006, .56)], .0165, cu, .0015)
        lathe(m, 'grip', X, [(-.066, .0145), (-.055, .0165), (0, .0175), (.05, .0155), (.058, .0145)], M['red'], 22, .85)
        for i in range(7): y = -.052 + i * .017; m.tube('wire', [(X + cos(a) * .0178, y, sin(a) * .0152, .0015, .0015) for a in [j / 20 * 2 * pi for j in range(21)]], g, seg=6, up=(0, 1, 0), cap=False)
        m.poly('plate', [(X - .062, .058), (X - .05, .048), (X + .05, .048), (X + .062, .058), (X + .054, .074), (X + .022, .079), (X, .092), (X - .022, .079), (X - .054, .074)], .03, cu, .004)
        for sg in (1, -1): petals(m, X, .066, sg * .0165, .012, g, M['ruby']); m.ell('end', (X + sg * .064, .06, 0), (.009, .011, .012), g, seg=12, ring=8)
        P = catmull([(X - .056, .056, 0), (X - .074, .03, 0), (X - .074, -.02, 0), (X - .052, -.056, 0), (X - .02, -.074, 0)], 22); m.sheet('guard', lambda u, v: (V(P[int(round(v * 22))]) + V((0, 0, (u - .5) * lerp(.034, .014, v)))).to_tuple(), 4, 22, .004, cu)
        lathe(m, 'disc', X, [(-.066, .012), (-.069, .032), (-.073, .038), (-.078, .034), (-.084, .014)], cu, 32); lathe(m, 'spike', X, [(-.083, .012), (-.095, .0085), (-.12, .009), (-.128, .011), (-.136, .008), (-.165, .0012)], g, 18)
def parashu(m, M, X):  # crescent axe on a banded shaft
    m.bone('parashu', None, (X, 0, 0)); g, cu = M['gold'], M['cut']
    with m.on('parashu'):
        lathe(m, 'shaft', X, [(-.3, .0165), (-.1, .0155), (.15, .0155), (.62, .0175)], M['wood'], 20); lathe(m, 'grip', X, [(-.115, .0165), (-.11, .0192), (.11, .0192), (.115, .0165)], M['red'], 20)
        for y in (-.125, .125, .26, .36, .43): lathe(m, 'band', X, [(y - .01, .0165), (y - .007, .0225), (y, .0245), (y + .007, .0225), (y + .01, .0165)], cu, 22)
        lathe(m, 'butt', X, [(-.352, .001), (-.345, .01), (-.33, .02), (-.312, .023), (-.298, .018)], g, 20)
        N = 26; out = [(X - .012, .585), (X - .05, .582)]  # neck of the blade, then the long curved edge
        E = [V((X - .055 - .15 * sin(q) ** .8 if sin(q) > 0 else X - .055, .515 + .2 * -cos(q), 0)) for q in [lerp(.12, pi - .12, i / N) for i in range(N + 1)]]
        top = [(X - .012, .565), (X - .055, .57), (X - .085, .62), (X - .10, .70)]; bot = [(X - .10, .33), (X - .085, .41), (X - .055, .462), (X - .012, .467)]
        edge = [(X - .10 - .115 * sin(q), .515 - .185 * cos(q)) for q in [lerp(pi, 0, i / N) for i in range(N + 1)]]
        poly = top + edge[1:-1] + bot; n = len(poly); L = [(0, .0125), (.35, .0105), (.62, .008), (.9, .0036), (1., .0004)]; cx, cy = X - .035, .515; vs = []; fs = []
        for sg in (1, -1):
            for k, h in L:
                for (x, y) in poly: f = 1 if x > X - .06 else k; vs.append((lerp(cx, x, k) if k < 1 else x, lerp(cy, y, k), sg * (h if x < X - .06 else max(h, .009))))
        w = len(L) * n
        for j in range(len(L) - 1):
            for i in range(n): a, b = j * n + i, j * n + (i + 1) % n; fs += [(a, b, b + n, a + n), (w + a, w + a + n, w + b + n, w + b)]
        fs += [((len(L) - 1) * n + i, (len(L) - 1) * n + (i + 1) % n, w + (len(L) - 1) * n + (i + 1) % n, w + (len(L) - 1) * n + i) for i in range(n)]; den_(m.add('blade', vs, fs, M['steel']), 1.5)
        for sg in (1, -1):
            m.tube('vine', [(*p, .0035, .0035) for p in catmull([(X - .05, .47, sg * .0125), (X - .1, .455, sg * .010), (X - .13, .5, sg * .008), (X - .1, .54, sg * .010), (X - .075, .515, sg * .0115), (X - .095, .505, sg * .0105)], 26)], g, seg=7); m.ell('sun', (X - .045, .515, sg * .0125), (.017, .017, .006), M['ruby'], seg=14, ring=8)
        lathe(m, 'socket', X, [(.45, .0175), (.455, .026), (.47, .0285), (.56, .0285), (.575, .026), (.58, .0175)], cu, 24)
        m.poly('back', [(X + .02, .485), (X + .062, .5), (X + .095, .515), (X + .062, .53), (X + .02, .545)], .024, g, .005); lathe(m, 'top', X, [(.61, .0175), (.618, .024), (.63, .021), (.65, .013), (.69, .0012)], g, 20)
def bhala(m, M, X, name='bhala', half=.78, k=1.):  # war and throwing spear
    m.bone(name, None, (X, 0, 0)); g, cu = M['gold'], M['cut']
    with m.on(name):
        lathe(m, 'shaft', X, [(-half, .011), (-.2, .0135), (.2, .0135), (half, .012)], M['wood'], 18); lathe(m, 'grip', X, [(-.15, .0142), (-.146, .0162), (.146, .0162), (.15, .0142)], M['red'], 20)
        for y in (-.5, -.165, .165, .5, half - .05): lathe(m, 'band', X, [(y - .011, .0132), (y - .007, .0175), (y, .0192), (y + .007, .0175), (y + .011, .0132)], cu, 20)
        lathe(m, 'butt', X, [(-half - .1, .0008), (-half - .05, .008), (-half - .02, .0135), (-half + .02, .0155), (-half + .03, .0125)], g, 18); lathe(m, 'seat', X, [(half - .02, .0125), (half, .02), (half + .012, .024), (half + .03, .017), (half + .06, .0125)], cu, 24)
        slab(m, 'head', X, lambda t: 0, lambda t: lerp(.0095, .039, smooth(.05, .32, t)) * (1 - smooth(.3, 1., t) ** 1.15 * .985), lambda t: lerp(.0105, .0032, t), M['bright'], 40, half + .04, half + .34, 1.5, groove=-.25)
        for i in range(16): a = i / 16 * 2 * pi; r = .016; m.tube('tas', [(X + cos(a) * r, half - .02, sin(a) * r, .0042, .0042), (X + cos(a) * r * 2.3, half - .06, sin(a) * r * 2.3, .0052, .0052), (X + cos(a) * r * 2.1, half - .13, sin(a) * r * 2.1, .0022, .0022)], M['red'], seg=6)
def dhanush(m, M, X):  # recurved bow; the arrow flies towards -x. The string is drawn by the game (src/hero.js)
    m.bone('dhanush', None, (X, 0, 0)); g, cu = M['gold'], M['cut']
    with m.on('dhanush'):
        C = catmull([(.012, 0, 0), (.004, .11, 0), (.014, .26, 0), (.066, .43, 0), (.128, .545, 0), (.136, .63, 0), (.098, .69, 0)], 40)
        for sg in (1, -1):
            P = [(X + p.x, p.y * sg, 0) for p in C]; W = lambda t: lerp(.0165, .0085, t); m.tube('limb', [(*p, W(i / 40) * .78, W(i / 40) * 1.2) for i, p in enumerate(P)], M['wood'], seg=14, up=(0, 0, 1))
            for i in (9, 13, 19, 25, 31): p, q = P[i], P[i + 1]; m.tube('band', [(*p, W(i / 40) * .98, W(i / 40) * 1.4), (*q, W(i / 40) * .98, W(i / 40) * 1.4)], cu if i % 2 else g, seg=14, up=(0, 0, 1))
            m.ell('tip', P[40], (.013, .017, .013), g, seg=12, ring=8); m.tube('nock', [(P[38][0], P[38][1], -.013, .0035, .0035), (P[38][0], P[38][1], .013, .0035, .0035)], M['ruby'], seg=8, up=(0, 1, 0))
            for z in (1, -1): petals(m, X + .012, sg * .1, z * .02, .012, g, M['ruby'])
        lathe(m, 'grip', X, [(-.062, .0165), (-.056, .0215), (0, .0195), (.056, .0215), (.062, .0165)], M['red'], 20, 1.15, x=.01)
        for y in (-.066, .066): lathe(m, 'ringg', X, [(y - .008, .017), (y - .004, .025), (y + .004, .025), (y + .008, .017)], g, 20, x=.008)
def chakram(m, M, X):  # steel throwing ring with a cross grip
    m.bone('chakram', None, (X, 0, 0)); g, cu = M['gold'], M['cut']; R0, R1 = .108, .178; n = 120
    with m.on('chakram'):
        L = [(R0, .0035), (R0 + .006, .0075), (R0 + .03, .0072), (R1 - .024, .0046), (R1, .0003), (R1 - .024, -.0046), (R0 + .03, -.0072), (R0 + .006, -.0075), (R0, -.0035)]; K = len(L)
        vs = [(X + cos(a) * r, sin(a) * r, z) for a in [i / n * 2 * pi for i in range(n)] for r, z in L]; den_(m.add('ring', vs, [(i * K + j, i * K + (j + 1) % K, ((i + 1) % n) * K + (j + 1) % K, ((i + 1) % n) * K + j) for i in range(n) for j in range(K)], M['steel']), 1.4)
        for z in (1, -1):
            m.tube('inlay', [(X + cos(a) * (R0 + .018), sin(a) * (R0 + .018), z * .0075, .0032, .0022) for a in [i / 60 * 2 * pi for i in range(61)]], g, seg=6, cap=False)
            for i in range(8): a = i / 8 * 2 * pi + pi / 8; m.ell('dot', (X + cos(a) * (R0 + .036), sin(a) * (R0 + .036), z * .0062), (.0072, .0072, .003), M['ruby'] if i % 2 else g, seg=10, ring=6)
        m.tube('grip', [(X + x, 0, 0, r, r) for x, r in ((-.112, .009), (-.085, .0125), (0, .0145), (.085, .0125), (.112, .009))], M['red'], seg=16, up=(0, 1, 0))
        for x in (-.08, .08): m.tube('gb', [(X + x - .007, 0, 0, .0165, .0165), (X + x + .007, 0, 0, .0165, .0165)], cu, seg=16, up=(0, 1, 0))
def arrow(m, M, X):
    m.bone('arrow', None, (X, 0, 0)); g = M['gold']
    with m.on('arrow'):
        lathe(m, 'shaft', X, [(-.36, .0052), (.36, .0052)], M['wood'], 10); slab(m, 'head', X, lambda t: 0, lambda t: lerp(.017, .004, t) if t > .12 else lerp(.006, .017, t / .12), lambda t: lerp(.0055, .001, t), M['bright'], 12, .35, .45, 2.); lathe(m, 'b', X, [(.32, .0052), (.33, .0085), (.355, .0085), (.36, .0052)], g, 12); lathe(m, 'n', X, [(-.385, .004), (-.38, .0075), (-.36, .0075), (-.355, .0052)], g, 12)
        for i in range(3):
            a = i / 3 * 2 * pi; c, q = cos(a), sin(a); m.sheet('vane', lambda u, v: (X + c * (.004 + .026 * v * min(1, u * 5) * (1 - .35 * u)), -.35 + .13 * u - .02 * v, q * (.004 + .026 * v * min(1, u * 5) * (1 - .35 * u))), 6, 2, .0016, M['red'], bevel=False)
def knife(m, M, X):  # throwing dagger
    m.bone('knife', None, (X, 0, 0)); g = M['gold']
    with m.on('knife'):
        slab(m, 'blade', X, lambda t: 0, lambda t: lerp(.012, .027, smooth(0, .4, t)) * (1 - smooth(.42, 1, t) * .98), lambda t: lerp(.0055, .002, t), M['bright'], 26, .03, .24, 1.8, groove=-.2); lathe(m, 'grip', X, [(-.09, .0085), (-.03, .0105), (.02, .0085)], M['red'], 14); lathe(m, 'ring', X, [(.012, .009), (.018, .02), (.03, .021), (.038, .01)], g, 18)
        m.tube('loop', [(X + cos(a) * .017, -.105 + sin(a) * .017, 0, .0042, .0042) for a in [i / 24 * 2 * pi for i in range(25)]], g, seg=8, cap=False)
def rock(m, M, X):
    m.bone('stone', None, (X, 0, 0)); st = m.mat('boulder', '#8b7f74', 'stone', extra=lambda s, g: setattr(s, 'gl', g.ss(.05, .015, g.cracks(g.pos, 7.)[0]) * .9))
    with m.on('stone'): m.ell('rock', (X, 0, 0), (.2, .18, .19), st, seg=22, ring=16, f=lambda x, y, z: (x * (1 + .16 * sin(y * 5 + z * 3)), y * (1 + .14 * sin(z * 6 + 1)), z * (1 + .15 * sin(x * 5 + y * 4))))

def warbow(m, M, X):  # gilded war bow of the emperor's archers; the arrow flies towards -x
    m.bone('warbow', None, (X, 0, 0)); g, cu = M['gold'], M['cut']; hot = m.mat('fireopal', '#ff6a1c', 'gem', extra=lambda s, q: setattr(s, 'gl', .75))
    with m.on('warbow'):
        C = catmull([(.02, 0, 0), (-.004, .09, 0), (.004, .2, 0), (.06, .36, 0), (.142, .5, 0), (.176, .6, 0), (.15, .69, 0), (.095, .74, 0)], 48)
        for sg in (1, -1):
            P = [(X + p.x, p.y * sg, 0) for p in C]; W = lambda t: lerp(.019, .0085, t); m.tube('limb', [(*p, W(i / 48) * .8, W(i / 48) * 1.3) for i, p in enumerate(P)], M['red'], seg=16, up=(0, 0, 1))
            m.tube('spine', [(P[i][0] - W(i / 48) * .7, P[i][1], 0, .0055, W(i / 48) * .7) for i in range(6, 47)], g, seg=10, up=(0, 0, 1))
            for i in (8, 11, 17, 24, 31, 38): m.tube('band', [(*P[i], W(i / 48) * 1.02, W(i / 48) * 1.52), (*P[i + 1], W(i / 48) * 1.02, W(i / 48) * 1.52)], cu if i in (8, 11) else g, seg=16, up=(0, 0, 1))
            for z in (1, -1): m.gem('go', (P[14][0], P[14][1], z * .018), (.0095, .017, .007), hot)
            m.ell('tip', P[48], (.014, .02, .014), g, seg=14, ring=10); m.tube('nock', [(P[46][0], P[46][1], -.014, .004, .004), (P[46][0], P[46][1], .014, .004, .004)], hot, seg=8, up=(0, 1, 0))
            # a flame of brass on the outer side of each limb
            for k, (i, L) in enumerate(((20, .055), (24, .045), (28, .034))): m.tube('flame', [(P[i][0] - .012, P[i][1], 0, .011, .0045), (P[i][0] - .012 - L * .5, P[i][1] + sg * L * .35, 0, .0085, .004), (P[i][0] - .012 - L * .62, P[i][1] + sg * L * 1.05, 0, .001, .001)], g, seg=8, up=(0, 0, 1))
        lathe(m, 'grip', X, [(-.066, .0175), (-.06, .023), (0, .0205), (.06, .023), (.066, .0175)], M['wood'], 20, 1.15, x=.018)
        for y in (-.07, .07): lathe(m, 'ringg', X, [(y - .009, .018), (y - .004, .027), (y + .004, .027), (y + .009, .018)], g, 20, x=.012)
def firearrow(m, M, X):
    m.bone('firearrow', None, (X, 0, 0)); g = M['gold']; hot = m.mat('ember', '#ff7a1e', 'gem', extra=lambda s, q: setattr(s, 'gl', 1.)); fl = m.mat('vane', '#ff9a2a', 'cloth')
    with m.on('firearrow'):
        lathe(m, 'shaft', X, [(-.38, .0056), (.36, .0056)], M['wood'], 10); slab(m, 'head', X, lambda t: 0, lambda t: lerp(.024, .002, ((t - .3) / .7) ** .8) if t > .3 else lerp(.006, .024, t / .3), lambda t: lerp(.006, .001, t), M['bright'], 16, .36, .49, 2.); lathe(m, 'b', X, [(.34, .006), (.35, .0105), (.37, .0105), (.38, .006)], g, 12)
        lathe(m, 'wrap', X, [(.24, .006), (.255, .016), (.285, .02), (.315, .016), (.338, .006)], hot, 14, shape=lambda t, v: 1 + .14 * sin(t * 3 + v * 30)); lathe(m, 'n', X, [(-.405, .004), (-.4, .008), (-.38, .008), (-.375, .0056)], g, 12)
        for i in range(3): a = i / 3 * 2 * pi; c, q = cos(a), sin(a); m.sheet('vane', lambda u, v: (X + c * (.004 + .032 * v * min(1, u * 5) * (1 - .35 * u)), -.37 + .16 * u - .025 * v, q * (.004 + .032 * v * min(1, u * 5) * (1 - .35 * u))), 6, 2, .0018, fl, bevel=False)
def quiver(m, M, X):  # worn on the back, full of arrows; +y is the open end
    m.bone('quiver', None, (X, 0, 0)); g, cu = M['gold'], M['cut']; fl = m.mat('vane', '#ff9a2a', 'cloth'); hot = m.mat('fireopal', '#ff6a1c', 'gem', extra=lambda s, q: setattr(s, 'gl', .75))
    with m.on('quiver'):
        lathe(m, 'case', X, [(-.27, .03), (-.262, .042), (-.1, .05), (.1, .058), (.17, .061), (.172, .054), (.12, .05), (.115, .0)], M['red'], 30, .8)
        for y, r in ((-.255, .046), (-.16, .0505), (.05, .0585), (.16, .064)): lathe(m, 'hoop', X, [(y - .012, r - .004), (y - .008, r + .002), (y + .008, r + .003), (y + .012, r - .003)], cu, 30, .8)
        lathe(m, 'foot', X, [(-.31, .004), (-.3, .014), (-.285, .012), (-.272, .034)], g, 20, .8); petals(m, X, -.055, -.047, .034, g, hot, n=8)
        for y in (-.055,): petals(m, X, y, .047, .034, g, hot, n=8)
        for i, (x, z) in enumerate(((0, 0), (.028, .008), (-.028, .01), (.012, -.022), (-.014, -.024), (.012, .026), (-.034, -.012), (.036, -.014))):
            t = .27 + .035 * sin(i * 2.3); m.tube('sh', [(X + x * .8, .1, z * .8, .005, .005), (X + x * 1.35, t, z * 1.35, .005, .005)], M['wood'], seg=8); m.ell('nk', (X + x * 1.35, t + .004, z * 1.35), (.0075, .008, .0075), g, seg=8, ring=6)
            for k in range(3): a = k / 3 * 2 * pi + i; c, q = cos(a), sin(a); m.sheet('v', lambda u, v: (X + x * 1.3 + c * (.004 + .024 * v * min(1, (1 - u) * 5)), t - .1 + .09 * u + .012 * v, z * 1.3 + q * (.004 + .024 * v * min(1, (1 - u) * 5))), 4, 1, .0018, fl, bevel=False)

def signature():
    m = Model('weapons'); katana(m, Pic('katana.png'), 0); a = Pic('axe.png'); axe(m, a, 2); shield(m, a, 4); b = Pic('blades.png', holes=((337, 652), (1000, 555))); dagger(m, b, 6); cutlass(m, b, 8); return m
def forge():
    m = Model('forge'); M = smith(m); talwar(m, M, 0); gada(m, M, 2); trishul(m, M, 4); katar(m, M, 6); return m
def armory():
    m = Model('armory'); M = smith(m); khanda(m, M, 0); parashu(m, M, 2); bhala(m, M, 4); dhanush(m, M, 6); chakram(m, M, 8); arrow(m, M, 10); knife(m, M, 12); rock(m, M, 14); return m
def archery():
    m = Model('archery'); M = smith(m); warbow(m, M, 0); firearrow(m, M, 2); quiver(m, M, 4); return m
VIEW = dict(archery=[(0, 0, 1.65), (2, .05, 1.05), (4, 0, .75)], armory=[(0, .38, 1.35), (2, .17, 1.2), (4, .1, 2.2), (6, 0, 1.55), (8, 0, .5), (10, 0, 1.), (12, .05, .45), (14, 0, .6)], signature=[(0, .33, 1.35), (2, .12, 1.35), (4, 0, 1.0), (6, .15, .75), (8, .15, .75)], forge=[(0, .37, 1.25), (2, .22, 1.35), (4, .15, 1.95), (6, .1, .68)])
if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]; mo = globals()[a[0]](); print('TRIS', {b: sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in mo.parts if o.vertex_groups and o.vertex_groups[0].name == b) for b in mo.order})
    if len(a) > 2 and a[1] == 'preview':
        sc = mo.gpu(10); sc.cycles.use_denoising = True; sc.cycles.max_bounces = 3; sc.view_settings.view_transform = 'Standard'; w = bpy.data.worlds.new('PV'); sc.world = w; w.use_nodes = True; bgn = w.node_tree.nodes['Background']; bgn.inputs[0].default_value = (.62, .67, .7, 1); l = bpy.data.lights.new('Sun', 'SUN'); l.energy = 2.4; l.angle = .1; lo = bpy.data.objects.new('Sun', l); lo.rotation_euler = (g2b((0, 0, 0)) - g2b((-1.5, 2, 3))).to_track_quat('-Z', 'Y').to_euler(); bpy.context.collection.objects.link(lo); cd = bpy.data.cameras.new('Cam'); cd.type = 'ORTHO'; co = bpy.data.objects.new('Cam', cd); bpy.context.collection.objects.link(co); sc.camera = co; i = 0
        for x, y, h in VIEW[a[0]]:
            for an in (0, 50):
                q = rad(an); c = g2b((x + sin(q) * 3, y + .5 * (an > 0), cos(q) * 3)); co.location = c; co.rotation_euler = (g2b((x, y, 0)) - c).to_track_quat('-Z', 'Y').to_euler(); cd.ortho_scale = h; sc.render.resolution_x, sc.render.resolution_y = 520 if an == 0 else 420, 900; sc.render.filepath = f'{a[2]}_{i}.png'; bpy.ops.render.render(write_still=True); i += 1
    else: mo.finish(int(a[1]) if len(a) > 1 else 2048)
