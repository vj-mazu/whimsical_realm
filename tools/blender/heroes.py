"""Kai, Agni and Vajra. blender -b --factory-startup --python-exit-code 1 -P tools/blender/heroes.py -- kai [preview <path>]
Units: character about 1.3-1.5 tall, feet at 0, facing +z, x = the character's own left."""
import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from kit import *
UPZ = lambda p: V((0, 0, 1)); UPY = lambda p: V((0, 1, 0))

# ------------------------------------------------------------------ patterns
def flames(s, g):  # burnt hem with gold flame embroidery
    u, v = g.uv(); q = g.vec(u * 5., v * 4.); n = g.noise(q, 1., 2., .5, .9); t = g.ss(.72, 1.02, v + n * .22 - .1); s.c = g.mix(s.c, '#e8641c', t * .55); ln = g.ss(.03, .012, (g.noise(g.vec(u * 4., v * 3.2 + 7.), 1.4, .5, .5, 1.6) - .5).abs()) * g.ss(.6, .7, v); s.c = g.mix(s.c, '#f0b545', ln); s.r = g.m('ADD', s.r * (1. - ln), ln * .3); s.m = ln * .8; s.H = s.H + ln * .8
def lacing(rows, cols, tie='#d8342a', band='#120e12'):
    def f(s, g):
        u, v = g.uv(); vv, uu = (v * rows).fract(), (u * cols).fract(); k = g.ss(.17, .13, (uu - .5).abs()) * g.ss(.24, .28, vv) * g.ss(.72, .68, vv); b = g.ss(.93, .97, vv) + g.ss(.05, .02, vv); s.c = g.mix(g.mix(s.c, tie, k), band, b.min(1.)); s.r = g.m('ADD', s.r * (1. - k), k * .8); s.m = s.m * (1. - k); s.H = s.H + k * .9 - b * 1.2 + g.ss(0., .5, vv) * .6
    return f
def filigree(col='#f3c25a', scale=9., th=.03, metal=.8):
    def f(s, g): ln = g.ss(th, th * .4, (g.noise(g.pos, scale, .5, .5, 1.8) - .5).abs()); s.c = g.mix(s.c, col, ln); s.H = s.H + ln * 1.1; s.m = ln * metal; s.r = g.m('ADD', s.r * (1. - ln), ln * .32)
    return f
def cracked(scale=17., glow=None, w=.028):
    def f(s, g):
        d, i = g.cracks(g.pos, scale); k = g.ss(w, w * .25, d); s.c = g.mul(s.c, .82 + .34 * i)
        if glow: s.c = g.mix(s.c, glow, k); s.gl = k; s.H = s.H - k * 1.6
        else: s.c = g.mix(s.c, '#26262b', k * .7 * g.ss(.38, .6, g.noise(g.pos, 5.))); s.H = s.H - k * 1.6
    return f
def scales(s, g):
    u, v = g.uv(); y = v * 11.; row = g.m('FLOOR', y); x = u * 7. + g.m('MODULO', row, 2.) * .5; a, b = x.fract() - .5, y.fract(); d = (a * a * 1.6 + b * b).max(0.) ** .5; k = g.ss(.85, 1.0, d); s.c = g.mul(s.c, .55 + .6 * g.ss(1., .2, d)); s.c = g.mix(s.c, '#33363c', k); s.H = s.H + (1. - d) * 1.6
def stripes(n, col, w=.2):
    def f(s, g): u, v = g.uv(); k = g.ss(w, w * .8, ((v * n).fract() - .5).abs()); s.c = g.mix(s.c, col, k); s.H = s.H + k * .8
    return f
def streaks(s, g): n = g.noise(g.sc(g.pos, (52., 52., 5.)), 1., 3.); s.c = g.mul(s.c, .74 + .52 * n); s.H = n * 1.2
def amber(s, g): d, i = g.cracks(g.pos, 9.); s.c = g.mix(g.mul('#f2a318', .72 + .55 * i), '#ffeeb0', g.ss(.02, .004, d) * .5); s.gl = .2 + .3 * i; s.r = .14; s.m = .15

# ------------------------------------------------------------------ body parts shared by all
def rig(m, k):
    m.k = k; H, N, SH, X, UA, FA, LX, TH, SN, O = (k[i] for i in ('hip', 'neck', 'sh', 'shx', 'ua', 'fa', 'lx', 'th', 'sn', 'out')); D = SH - H
    for n, p, q in (('root', None, (0, 0, 0)), ('hips', 'root', (0, H, 0)), ('spine', 'hips', (0, H + D * .3, 0)), ('chest', 'spine', (0, H + D * .65, 0)), ('neck', 'chest', (0, N, 0)), ('head', 'neck', (0, N + .02, 0))): m.bone(n, p, q)
    for s, n in ((1, 'L'), (-1, 'R')):
        for b, p, q in (('arm', 'chest', (s * X, SH, 0)), ('fore', 'arm' + n, (s * (X + O), SH - UA, 0)), ('hand', 'fore' + n, (s * (X + O * 1.6), SH - UA - FA, 0)), ('wep', 'hand' + n, (s * (X + O * 1.6), SH - UA - FA - k['hand'] * .75, .015)), ('thigh', 'hips', (s * LX, H - .02, 0)), ('shin', 'thigh' + n, (s * LX * 1.08, H - .02 - TH, .005)), ('foot', 'shin' + n, (s * LX * 1.12, H - .02 - TH - SN, -.005))): m.bone(b + n, p, q)
def bodyW(m):
    H, D = m.k['hip'], m.k['sh'] - m.k['hip']
    def f(p): t = (p.y - H) / D; a = smooth(-.05, .3, t); b = smooth(.35, .75, t); return [('hips', 1 - a), ('spine', a)] if t < .3 else [('spine', 1 - b), ('chest', b)]
    return f
def armW(m, n):
    e = m.k['sh'] - m.k['ua']; w = e - m.k['fa']
    def f(p): a = smooth(e + .035, e - .035, p.y); h = smooth(w + .015, w - .02, p.y); return [('arm' + n, 1 - a), ('fore' + n, a * (1 - h)), ('hand' + n, a * h)]
    return f
def legW(m, n):
    H = m.k['hip']; kn = H - .02 - m.k['th']; an = kn - m.k['sn']
    def f(p): h = smooth(H + .01, H - .07, p.y); a = smooth(kn + .035, kn - .035, p.y); q = smooth(an + .012, an - .018, p.y); return [('hips', 1 - h), ('thigh' + n, h * (1 - a)), ('shin' + n, h * a * (1 - q)), ('foot' + n, h * a * q)]
    return f
def armP(m, s, t): L = m.k['ua'] + m.k['fa']; return (s * (m.k['shx'] + m.k['out'] * 1.6 * t * (1.2 if t < .5 else 1)), m.k['sh'] - L * t, 0)
def legP(m, s, t): L = m.k['th'] + m.k['sn']; return (s * m.k['lx'] * (1 + .12 * t), m.k['hip'] - .02 - L * t, .005 - .02 * (t - .5) if t > .5 else .01 * t)
def limb(m, name, P, s, rows, mat, **k): return m.tube(name, [(*P(m, s, r[0]), r[1], r[2]) for r in rows], mat, **k)
def folds(n, d, a=0, k=2.): return lambda t, v: 1 + d * cos(t * n + v * k + a) * cos(t * 2 + 1 + a) + d * .6 * cos(v * 34 + 2 * sin(t * 2 + a))
def gather(n, d, a=0):  # cloth pulled together at both ends
    return lambda t, v: 1 + d * cos(t * n + a) * (abs(v - .5) * 2) ** 2 + d * .55 * sin(v * 21 + 1.7 * sin(t * 2 + a)) * (1 - abs(v - .5) * 1.4)
def face(m, R, jaw, o):
    """head with cheeks, chin, nose and eye sockets; the features are painted on"""
    c = o.get('centre', (0, 0, 0)); g = lambda d, p, s, a: a * math.exp(-sum(((d[i] - p[i]) / s[i]) ** 2 for i in range(3)))
    def f(x, y, z):
        d = (x, y, z); t = max(0, -y - .06) / .94; k = 1 - jaw * t ** o.get('jp', 2.2); X, Y, Z = x * k * o.get('w', 1), y * (1 + .02 * t), z * (1 - .1 * t) * (.93 if z > 0 else .98)
        e = sum(g(d, (s * .62, -.45, .62), (.3, .22, .34), o.get('cheek', .05)) - g(d, (s * .4, -.1, .9), (.24, .16, .3), .04) + g(d, (s * .34, .2, .92), (.3, .07, .3), o.get('brow', .012)) for s in (1, -1)) + g(d, (0, -.9, .4), (.26, .18, .4), o.get('chin', .04)); n = g(d, (0, -.31, .95), (.075, .1, .3), o.get('nose', .055)) + g(d, (0, -.2, .97), (.05, .14, .3), o.get('nose', .055) * .4) + g(d, (0, -.68, .7), (.16, .03, .4), .012)
        return X + x * e, Y + y * e, Z + z * e + n
    sk = m.mat('face', o['skin'], 'skin', ao=.05); ob = m.ell('face', (0, 0, 0), (1, .98, .97), sk, seg=64, ring=48, f=f, weight=lambda p: [('head', 1)]); me = ob.data; inv = (m.T).inverted(); uv = me.uv_layers['P']; uv.name = 'UVMap'
    for lp in me.loops: q = inv @ b2g(me.vertices[lp.vertex_index].co); uv.data[lp.index].uv = ((520 + clamp(q.x, -1.05, 1.05) * 465) / 2048, .5 + clamp(q.y, -1.05, 1.05) * 465 / 1024)
    fm = bpy.data.materials.new('Face_' + m.key); fm.use_nodes = True; t = fm.node_tree; im = os.path.join(ROOT, 'public', 'models', f'face_{m.key}.webp')
    if os.path.exists(im): x = t.nodes.new('ShaderNodeTexImage'); x.image = bpy.data.images.load(im); x.image.pack(); t.links.new(x.outputs[0], t.nodes['Principled BSDF'].inputs['Base Color']); t.nodes['Principled BSDF'].inputs['Roughness'].default_value = .6
    me.materials.clear(); me.materials.append(fm); m.face = ob
    body = m.mat('skin', o['skin'], 'skin')
    for s in (1, -1):
        with m.on('head'), m.at(s * .985 * o.get('w', 1), -.2, -.04, 0, s * .38, s * -.1):
            with fuse(m, 'ear', body, voxel=.0035, tris=420): 
                n = 18; ring = [(0 + s * .02, cos(i / n * 2 * pi) * .2 + .01, sin(i / n * 2 * pi) * .13 * (1 if i < n / 2 else .9) - .01) for i in range(n)]; m.tube('rim', [(*p, .045, .045) for p in ring + ring[:1]], body, seg=8, up=(1, 0, 0)); m.ell('lobe', (0, -.02, -.01), (.05, .19, .125), body, seg=12, ring=8); m.ell('trag', (s * .04, -.04, .08), (.04, .07, .035), body, seg=8, ring=6)
def lock(az, e0, e1, W, c, az2=0, flare=0., up=0., lift=.09, r=1.07, th=.42, z0=-.03, **o):
    P = []
    for i in range(10): t = i / 9; e = rad(lerp(e0, e1, t)); a = rad(az + az2 * t * t); q = r + lift * sin(pi * min(1, t * 1.1)) + flare * max(0, (t - .45) / .55) ** 2.2 - (.2 * (1 - smooth(0, .2, t)) if o.get('blunt') else 0); P.append(V((sin(a) * cos(e) * q, sin(e) * q + up * max(0, (t - .4) / .6) ** 2., cos(a) * cos(e) * q + z0)))
    return (P, W, th, c, lambda p: V((p.x, p.y * .6, p.z)).normalized(), o)
def cap(col, r=1.07, peak=0., seg=56, ring=40):
    vs, fs = [], []
    for j in range(ring + 1):
        for i in range(seg):
            p, t = j / ring * pi, i / seg * 2 * pi; x, y, z = sin(p) * sin(t), cos(p), sin(p) * cos(t); q = max(min(z - .06, .7 - abs(x) * .7 - y - peak * max(0, .16 - abs(x))), min(z + .1, -.12 - y), -.62 - y + .25 * z); k = r * (1 - .17 * smooth(-.03, .07, q)); vs.append((x * k, y * k + .02, z * k - .03))
    for j in range(ring):
        for i in range(seg): fs.append((j * seg + i, j * seg + (i + 1) % seg, (j + 1) * seg + (i + 1) % seg, (j + 1) * seg + i))
    return vs, fs, col
def drape(m, name, par, a0, a1, y, r0, L, flare, mat, stiff=.16, follow=None, n=3, taper=1., point=0., nf=3, fd=.008, curve=1., th=.006, nu=16, nv=12, hold=None):
    """cloth panel hanging round the hips on its own bones"""
    am = rad((a0 + a1) / 2); fl = lambda v: flare * v ** curve; o = dict(stiff=stiff, grav=2.2, drag=.15)
    if follow: o['follow'] = follow
    m.chain(name, par, [(sin(am) * (r0[0] + fl(i / n)), y - L * i / n, cos(am) * (r0[1] + fl(i / n))) for i in range(n + 1)], **o)
    def f(u, v): a = rad((a0 + a1) / 2 + (u - .5) * (a1 - a0) * lerp(1, taper, v)); q = fl(v) + (sin(u * pi * nf) + .5 * sin(u * pi * nf * 2.3 + 1)) * fd * v ** .8; return (sin(a) * (r0[0] + q), y - L * v * (1 - point * (abs(u - .5) * 2) ** 1.4), cos(a) * (r0[1] + q))
    return m.sheet(name + '_c', f, nu, nv, th, mat, weight=m.along(name))
def hand(m, s, r, skin, glove=None, fingers=None):
    """closed fist round a grip"""
    n = 'L' if s > 0 else 'R'; k = m.k; x, y = s * (k['shx'] + k['out'] * 1.6), k['sh'] - k['ua'] - k['fa'] - r * .75; sk = m.mats['skin']; g = glove or skin; fk = fingers or g; pm = m.mat('hand', None, 'skin' if not glove else 'leather')
    with m.on('hand' + n), fuse(m, 'hand' + n, pm, voxel=.0028, tris=1500, relax=2):
        m.tube('wrist', [(x, y + r * 1.15, 0, r * .62, r * .66), (x, y + r * .5, 0, r * .74, r * .9)], pm, seg=14, tint=g); m.ell('palm', (x + s * r * .1, y + r * .1, 0), (r * .72, r * .8, r * 1.0), pm, seg=16, ring=12, tint=g)
        for i in range(4):
            z = r * (.72 - i * .47); q = r * (.29 - .015 * abs(i - 1.2)); pts = [(x + s * r * .62, y + r * .18, z), (x + s * r * .7, y - r * .5, z), (x + s * r * .12, y - r * .95, z), (x - s * r * .5, y - r * .62, z), (x - s * r * .42, y - r * .3, z)]; pc = catmull(pts, 12); m.tube('f', [(*p, q * lerp(1, .82, j / 12), q * lerp(1, .82, j / 12)) for j, p in enumerate(pc)], pm, seg=8, up=(0, 0, 1), col=lambda u, v: g if v < .34 else fk); m.ell('t', pc[-1], (q * .8,) * 3, pm, seg=8, ring=6, tint=fk)
        pc = catmull([(x - s * r * .35, y + r * .35, r * .5), (x - s * r * .62, y - r * .15, r * .85), (x - s * r * .3, y - r * .62, r * .98), (x + s * r * .15, y - r * .82, r * .85)], 10); m.tube('th', [(*p, r * .29, r * .29) for p in pc], pm, seg=8, up=(0, 1, .3), col=lambda u, v: g if v < .4 else fk); m.ell('tt', pc[-1], (r * .27,) * 3, pm, seg=8, ring=6, tint=fk)
def ring(m, name, r, t, mat, z=0, n=28, seg=8, f=None):  # ring facing +z
    P = [(cos(i / n * 2 * pi) * r * (f(i / n) if f else 1), sin(i / n * 2 * pi) * r * (f(i / n) if f else 1), z) for i in range(n + 1)]; return m.tube(name, [(*p, t, t) for p in P], mat, seg=seg, up=(0, 0, 1), cap=False)
def rivet(m, c, r, mat): m.ell('rivet', c, (r, r, r * .7), mat, seg=10, ring=6)
def lame(m, name, c, a, b0, b1, R, mat, th=.01, s=1, nu=16, nv=5):
    """one strip of a shoulder guard: part of a dome over the shoulder joint, on side s"""
    def f(u, v): q = (u - .5) * a; b = lerp(b0, b1, v); return (c[0] + s * sin(b) * cos(q) * R[0], c[1] + cos(b) * R[1], c[2] - s * sin(b) * sin(q) * R[2] * s)
    return m.sheet(name, f, nu, nv, th, mat)

# ================================================================== KAI - wind, swift duelist
def kai():
    m = Model('kai'); skin = '#ffdcc6'; W, W2, INK, NAVY, RED = '#dcdbe4', '#cfcfdf', '#262229', '#262b4c', '#c4231f'
    rig(m, dict(hip=.375, neck=.665, sh=.618, shx=.112, ua=.122, fa=.118, out=.034, lx=.058, th=.155, sn=.155, hand=.044)); R, HC = .292, .945; A = lambda n, *a, **k: m.mat(n, *a, **k)
    white = A('white', W, 'silk'); ink = A('ink', INK, 'cloth'); lea = A('leather', '#33292d', 'leather'); steel = A('steel', '#a9b2c2', 'steel'); gold = A('gold', '#d99a2b', 'gold'); red = A('red', RED, 'cloth'); jade = A('jade', '#35d089', 'gem', glow=.7); sk = A('skin', skin, 'skin')
    hair = A('hair', None, 'hair', extra=streaks, ao=.05)
    with m.at(0, HC, .012, 0, 0, 0, R):
        face(m, R, .24, dict(skin=skin, w=1.03, jp=2.0, cheek=.05, chin=.035, nose=.05)); H = ['#8f8fb2', '#d3d3e4', '#f6f6ff', '#a9a8c8']
        it = []
        for a in ((-15, 84, 0, .3, H, dict(az2=12, flare=.07, lift=.15)), (12, 84, -2, .25, H, dict(az2=-14, flare=.1, lift=.13)), (33, 82, 2, .3, H, dict(az2=2, flare=.1, lift=.13)), (-38, 82, 2, .32, H, dict(az2=-2, flare=.1, lift=.14)), (57, 80, -16, .3, H, dict(az2=6, flare=.14)), (-60, 80, -16, .3, H, dict(az2=-6, flare=.14)), (4, 88, 40, .2, H, dict(az2=26, flare=.05, lift=.17)), (-26, 83, -14, .27, H, dict(az2=-4, flare=.08, lift=.13)), (22, 83, -12, .26, H, dict(az2=4, flare=.08, lift=.12)), (-3, 83, 14, .24, H, dict(az2=-9, flare=.06, lift=.12))): it.append(lock(*a[:5], **a[5]))
        for s in (1, -1):
            for az, e0, e1, w, f, u, th in ((86, 72, -14, .34, .62, .3, .6), (97, 60, -26, .33, .68, .2, .65), (106, 44, -44, .32, .42, .06, .65), (72, 40, -50, .19, .06, -.06, .6), (122, 60, -32, .38, .42, .1, .6), (130, 44, -54, .36, .28, 0, .6)): it.append(lock(s * az, e0, e1, w, H, az2=s * 9, flare=f, up=u, th=th))
        for az, e1, w, f, u in ((150, -44, .42, .42, .05), (172, -54, .42, .34, 0), (-168, -48, .42, .36, .03), (-146, -50, .42, .44, .05), (160, -16, .42, .2, 0), (-158, -10, .42, .2, 0), (180, 4, .4, .16, 0)): it.append(lock(az, 76, e1, w, H, az2=5, flare=f, up=u, th=.6, lift=.12))
        it.append(lock(46, 58, 72, .055, H, az2=46, flare=.46, up=.22, r=1.09, th=.7))
        m.strands('hair', it, hair, voxel=.0052, tris=9000, weight=lambda p: [('head', 1)], solid=[cap('#9796b8', 1.07)], relax=3)
        with m.on('head'), m.at(-.06, 1.1, -.16, -.32, 0, .06):
            m.tube('tie', [(0, -.1, 0, .23, .23), (0, 0, 0, .215, .215), (0, .1, 0, .2, .2), (0, .2, 0, .19, .19)], A('tie', '#201c26', 'leather', extra=stripes(3, RED, .16)), seg=24); m.armor('tiebead', [(cos(t) * .07 * (1 + .25 * cos(2 * t)), sin(t) * .12) for t in [i / 14 * 2 * pi for i in range(14)]], .04, gold, dome=1.2, bend=lambda x, y, z: (x, y + .06, z + .2))
    # ponytail: one big swoosh with curled ends
    b = [(-.012, HC + .345, -.055), (-.03, HC + .465, -.1), (-.06, HC + .485, -.215), (-.09, HC + .39, -.315), (-.115, HC + .27, -.345)]; m.chain('pony', 'head', b, stiff=.3, grav=1.2, drag=.16); P = catmull(b, 12); T = ['#2c2e4a', '#5c5f82', '#a4a7c6', '#34365a']; items = []
    for ox, oy, W0, L, cu in ((0, .02, .092, 1, .0), (.055, -.01, .066, .97, .05), (-.06, 0, .07, 1, .06), (.02, -.05, .06, .8, -.03), (-.02, -.045, .055, .92, .1)):
        pts = []
        for i in range(12): t = i / 11; q = P[0].lerp(P[1], 0) if i == 0 else catmull(b, 22)[int(round(t * L * 22))]; pts.append(q + V((ox * 1.6 * smooth(0, 1, t), oy + cu * .9 * smooth(.62, 1, t), -cu * 1.1 * smooth(.6, 1, t))))
        items.append((pts, W0, .85, T, lambda p: V((0, 1, .3)).normalized(), dict(w0=.62, p=2.0, tip=.55)))
    m.strands('pony', items, A('pony', None, 'hair', extra=streaks, ao=.05), voxel=.0052, tris=2600, weight=m.along('pony'), relax=3)
    m.strands('forelock', [([(.028, HC + .33, -.04), (.062, HC + .4, -.035), (.078, HC + .475, -.045), (.06, HC + .545, -.065)], .021, .7, ['#cfcfe4', '#ffffff', None, '#ffffff'], UPZ, {})], hair, voxel=.0035, tris=260, weight=lambda p: [('head', 1)])
    # sleeveless wrap top
    with m.on(bodyW(m)):
        m.tube('torso', [(0, .36, 0, .094, .076), (0, .4, 0, .09, .073), (0, .45, 0, .083, .067), (0, .51, 0, .094, .073), (0, .57, 0, .106, .077), (0, .61, -.002, .1, .072), (0, .636, -.004, .066, .056), (0, .645, -.004, .05, .046)], white, seg=32, sub=1, shape=lambda t, v: 1 + .018 * cos(t * 3 + v * 14))
        m.tube('neck', [(0, .62, -.004, .05, .046), (0, .66, -.002, .044, .042), (0, .72, 0, .046, .044)], sk, seg=18); m.tube('collarin', [(0, .625, -.002, .057, .052), (0, .652, -.004, .052, .049), (0, .66, -.004, .048, .046)], ink, seg=24)
        for s, mt, rr, tr in ((-1, A('lapel2', INK, 'cloth', trim=('#d99a2b', 'gold', .16, .001, 'r')), .004, 0), (1, A('lapel', W, 'silk', trim=('#b9bccd', 'silk', .16, .02, 'lr')), .011, 1)):
            def lap(u, v, s=s, rr=rr): a = lerp(s * .054, -s * .06, smooth(0, 1, v)); y = lerp(.662, .468, v); k = math.sqrt(max(.05, 1 - (a / .125) ** 2)); return (a + (u - .5) * .042, y + (u - .5) * s * .022, lerp(.05, .078, smooth(0, .5, v)) * k + rr)
            m.sheet('lap', lap, 6, 18, .007, mt)
        m.tube('clasp', [(-.022, .53, .089, .004, .004), (.0, .532, .093, .0045, .0045), (.022, .537, .088, .004, .004)], gold, seg=8, up=(0, 1, 0))
        for q in (-.024, .024): m.ell('cl', (q, .53 + q * .15, .0885), (.0075,) * 3, gold, seg=10, ring=8)
        m.tube('belt', [(0, .388, 0, .098, .082), (0, .394, 0, .104, .087), (0, .438, 0, .0985, .082), (0, .446, 0, .092, .076)], lea, seg=32)
        for y, a in ((.408, .004), (.425, -.004)): m.tube('cord', [(sin(t) * .1065, y + a * cos(t * 2), cos(t) * .0895, .0058, .0058) for t in [i / 40 * 2 * pi for i in range(41)]], A('cord', RED, 'cloth', extra=stripes(60, '#e8493a', .2)), seg=8, up=(0, 1, 0), cap=False)
        with m.at(.0, .416, .094):
            ring(m, 'buckle', .021, .0055, gold, f=lambda t: 1.0 if t < .8 else .55, n=24); m.armor('leafL', [(0, 0), (.02, .013), (.05, .006), (.03, -.012), (.008, -.012)], .006, gold, dome=.7); 
            with m.at(0, 0, 0, 0, 0, 0, (-1, 1, 1)): m.tube('knot', [(.015, 0, .003, .008, .008), (.045, .002, 0, .012, .01), (.064, -.004, -.006, .006, .006)], lea, seg=10, up=(0, 1, 0))
    wt = A('panel', W, 'silk', trim=('#aeb2c6', 'silk', .055, .055), ao=.09); r0 = (.1, .084)
    drape(m, 'apron', 'hips', -26, 26, .395, r0, .085, .022, A('apron', NAVY, 'silk', trim=('#59609a', 'silk', .06, .09)), .3, 'front', point=.3, nf=2, fd=.004)
    drape(m, 'skL', 'hips', 14, 100, .395, r0, .2, .11, wt, follow='L', point=.24, fd=.011, nf=4, curve=.85); drape(m, 'skR', 'hips', -98, -22, .395, r0, .15, .075, wt, follow='R', point=.3, fd=.009); drape(m, 'skB', 'hips', 92, 186, .395, r0, .25, .16, wt, point=.3, fd=.013, nf=4, curve=.85); drape(m, 'skC', 'hips', -186, -92, .395, r0, .25, .16, wt, point=.3, fd=.013, nf=4, curve=.85)
    with m.on('hips'), m.at(.1, .37, .062, -.1, .95, .06):
        o = [(-.05, .024), (-.02, .034), (.03, .03), (.054, .012), (.044, -.022), (.012, -.036), (-.03, -.03), (-.056, -.008)]; m.armor('hipplate', o, .012, steel, steel, w=.16, dome=.9, bend=lambda x, y, z: (x, y, z - x * x * 5)); ring(m, 'scroll', .012, .004, steel, z=.013)
    # arms: bare right, long left sleeve under a silver shoulder guard
    for s, n in ((1, 'L'), (-1, 'R')):
        with m.on(armW(m, n)):
            limb(m, 'arm', armP, s, [(-.06, .026, .03), (.06, .034, .035), (.25, .033, .034), (.5, .028, .029), (.62, .029, .03), (.85, .024, .024), (1.02, .021, .022)], sk, seg=18, sub=1)
            if s > 0: limb(m, 'sleeve', armP, s, [(.28, .034, .034), (.31, .042, .042), (.42, .052, .052), (.56, .06, .058), (.67, .06, .058), (.74, .05, .048), (.775, .036, .036)], white, seg=32, sub=1, shape=gather(7, .07, .4)); limb(m, 'strap', armP, s, [(.18, .037, .038), (.2, .04, .041), (.27, .04, .041), (.29, .037, .038)], A('strap', '#3a2d31', 'leather', extra=stripes(1, RED, .16)), seg=20)
            bm = A('bracerL', '#3a2d33', 'leather') if s > 0 else steel; limb(m, 'bracer', armP, s, [(.69, .044, .044), (.7, .0475, .0475), (.74, .045, .045), (.86, .036, .036), (.95, .034, .034), (.97, .0385, .0385), (.99, .037, .037)], bm, seg=26)
            for t0, t1, r1 in ((.695, .725, .0495), (.95, .99, .0385)): limb(m, 'brim', armP, s, [(t0, r1 - .003, r1 - .003), (t0 + .006, r1, r1), (t1 - .006, r1 - .001, r1 - .001), (t1, r1 - .004, r1 - .004)], steel if s > 0 else A('dark', '#4b4f5c', 'dark'), seg=26)
            if s < 0: limb(m, 'band', armP, s, [(.8, .042, .042), (.81, .0435, .0435), (.87, .04, .04), (.88, .038, .038)], A('dark', '#4b4f5c', 'dark'), seg=26)
        hand(m, s, .041, skin)
    with m.on(lambda p: [('armL', .75), ('chest', .25)]):
        for k in (2, 1, 0): lame(m, 'lame', (.118, .612, 0), 2.8, .12 + k * .36, .8 + k * .38, (.078 + (2 - k) * .004, .07, .08), A('lame', '#b7c0cf', 'steel', trim=('#eef3fb', 'steel', .05, .16)), .0085)
        with m.at(.162, .652, .0, 0, 0, -.7): 
            with m.at(0, 0, 0, -pi / 2): ring(m, 'sw1', .015, .005, steel); ring(m, 'sw2', .026, .0035, steel, f=lambda t: 1 - .35 * t)
        m.ell('pin', (.17, .655, 0), (.0085,) * 3, gold, seg=12, ring=8)
    # trousers gathered into tall boots
    for s, n in ((1, 'L'), (-1, 'R')):
        with m.on(legW(m, n)):
            limb(m, 'trouser', legP, s, [(-.16, .046, .062), (0, .06, .07), (.16, .069, .076), (.36, .076, .08), (.5, .075, .078), (.6, .062, .064), (.655, .046, .048), (.67, .038, .04)], white, seg=36, sub=1, shape=gather(8, .06, s)); limb(m, 'shaft', legP, s, [(.6, .046, .048), (.62, .052, .054), (.66, .05, .052), (.8, .041, .044), (.95, .038, .043), (1.06, .038, .046)], lea, seg=26); limb(m, 'cuff', legP, s, [(.615, .0525, .0545), (.622, .056, .058), (.665, .0545, .0565), (.672, .051, .053)], A('cuff', '#4a3a3e', 'leather', trim=('#d99a2b', 'gold', .001, .3, 'b')), seg=26)
        p = legP(m, s, .74)
        with m.on('shin' + n), m.at(p[0], p[1], .042, -.06): m.armor('chev', [(-.03, .036), (0, .02), (.03, .036), (.026, -.018), (0, -.044), (-.026, -.018)], .007, A('chev', '#40333a', 'leather'), gold, w=.16, dome=.6, bend=lambda x, y, z: (x, y, z - x * x * 9))
        boot(m, s, .04, .098, lea, A('sole', '#17131a', 'leather'), A('dark', '#4b4f5c', 'dark'))
    for n, par, a, dy in (('cordA', 'hips', (-.098, .41, -.03), .036), ('cordB', 'chest', (-.092, .575, -.035), .036)): tassel(m, n, par, [(a[0] - i * .013, a[1] - i * dy, a[2] - .008 * i) for i in range(6)], .0058, A('cord', RED, 'cloth'), gold, red)
    return m
def boot(m, s, w, L, top, sole, plate=None, sole_h=.012, sandal=None):
    n = 'L' if s > 0 else 'R'; k = m.k; x = s * k['lx'] * 1.12; y = k['hip'] - .02 - k['th'] - k['sn']
    with m.on('foot' + n):
        def f(a, b, d): b = max(-.8, b); t = max(0, d); return (a * (1 + .16 * d - .1 * t * t), b * (1 - .3 * t * (b > 0)) - (.1 * t if b > 0 else 0), d)
        m.ell('foot', (x, y * .58 + .004, L * .22), (w, y * .8, L * .64), top, seg=26, ring=20, f=f); out = [(x + sin(a) * w * (1.04 + .1 * cos(a)), L * .22 + cos(a) * L * .68) for a in [i / 26 * 2 * pi for i in range(26)]]
        with m.at(0, sole_h / 2, 0, pi / 2): m.poly('sole', [(a, b) for a, b in out], sole_h, sole, .003)
        if plate: m.sheet('toe', lambda u, v: (x + sin((u - .5) * 2.7) * w * lerp(1.04, .8, v ** 2), y * .34 + cos((u - .5) * 2.7) * y * lerp(.86, .46, v), L * lerp(.36, .84, v)), 12, 6, .005, plate)
        if sandal: sandal(x, y, w, L)
def tassel(m, n, par, pts, r, cord, bead, silk, L=.06):
    m.chain(n, par, pts, stiff=.02, grav=3.2, drag=.07); m.tube(n + '_c', [(*p, r, r) for p in catmull(pts[:-1], 18)], cord, seg=8, weight=m.along(n))
    p = pts[-2]
    with m.on(n + str(len(pts) - 2)): m.ell('bead', p, (r * 2.2,) * 3, bead, seg=14, ring=10); ring_ = [(p[0], p[1] - r * 1.6, p[2], r * 1.3, r * 1.3), (p[0], p[1] - r * 2.2, p[2], r * 1.8, r * 1.8), (p[0], p[1] - r * 4.5, p[2], r * 2.5, r * 2.5), (p[0], p[1] - L * .75, p[2], r * 3.3, r * 3.3), (p[0], p[1] - L, p[2], r * 3.6, r * 3.6)]; m.tube('tas', ring_, silk, seg=40, shape=lambda t, v: 1 + .16 * smooth(.2, 1, v) * cos(t * 10))

# ================================================================== AGNI - fire, blade master
def ribbon(m, name, par, pts, w, mat, flame=False, **o):
    """ribbon on its own bones; flame: the end splits into burning tongues"""
    m.chain(name, par, pts, **(dict(stiff=.05, grav=1.4, drag=.09, wind=1) | o)); n = 40; C = catmull(pts, n); W = m.along(name)
    def at(v): x = clamp(v) * n; i = min(n - 1, int(x)); return C[i].lerp(C[i + 1], x - i)
    def f(u, v): p = at(v); k = lerp(.75, 1.15, smooth(0, .4, v)) - (1.12 * smooth(.6, 1, v) ** 1.3 if flame else .3 * v - (.25 if v > .97 and abs(u - .5) < .2 else 0)); return (p.x, p.y + (u - .5) * w * k + sin(v * 11) * .012 * v, p.z + sin(v * 9 + u * 2.4) * .012)
    m.sheet(name + '_c', f, 8, 36, .005, mat, weight=W)
    if flame:
        for k, t0, t1, W0 in ((1, .44, .92, .34), (-1, .52, .97, .32), (1, .64, .86, .2), (-1, .34, .7, .2)):
            def g(u, v, k=k, t0=t0, t1=t1, W0=W0): t = lerp(t0, t1, v); p = at(t); ww = w * W0 * (1 - v ** 1.6) + .0015; return (p.x, p.y + k * w * (.36 + .62 * v * v) + (u - .5) * ww + sin(t * 11) * .012 * t, p.z + sin(t * 9) * .012)
            m.sheet(name + '_f', g, 3, 14, .004, m.mats['tongue'], weight=W)
def burn(a, b, uvv=lambda v: v):  # cloth turning to fire along v
    def f(s, g): u, v = g.uv(); n = g.noise(g.vec(u * 3., v * 9.), 1., 3., .6, .8); t = g.ss(a, b, uvv(v) + (n - .5) * .3); s.c = g.mix(g.mix(s.c, '#ff6a14', t), '#ffdf6a', g.ss(.55, 1., t) * g.ss(.35, .65, n)); s.gl = t * .85
    return f
def redmark(s, g): n = g.noise(g.sc(g.pos, (13., 13., 7.)), 1., 1.5, .5, 1.6); y = g.xyz(g.pos)[2]; k = g.ss(.6, .625, n) * g.ss(.42, .38, y); s.c = g.mix(s.c, '#8e1a1c', k)
def engraved(s, g): ln = g.ss(.05, .015, (g.noise(g.pos, 26., .5, .5, 1.9) - .5).abs()); s.c = g.mul(s.c, 1. - ln * .5); s.H = s.H - ln * 1.6
def agni():
    m = Model('agni'); skin = '#ffd8bd'; A = lambda n, *a, **k: m.mat(n, *a, **k); RD, BK, GO = '#8e1417', '#1f1b21', '#d9952a'
    rig(m, dict(hip=.575, neck=.945, sh=.885, shx=.14, ua=.155, fa=.15, out=.032, lx=.07, th=.245, sn=.235, hand=.052)); R, HC = .222, 1.165
    red = A('red', RD, 'cloth'); blk = A('black', BK, 'cloth'); lea = A('leather', '#2f2428', 'leather'); gold = A('gold', GO, 'gold'); gol2 = A('goldeng', GO, 'gold', extra=engraved); steel = A('steel', '#8f8b96', 'steel'); dark = A('dark', '#49434b', 'dark'); lac = A('lacquer', '#b11e1f', 'lacquer'); sk = A('skin', skin, 'skin'); wht = A('white', '#f2eee9', 'silk')
    hair = A('hair', None, 'hair', extra=streaks, ao=.05); A('tongue', '#ff8a1e', 'glow', glow=.8, extra=burn(-.2, .5))
    with m.at(0, HC, .014, 0, 0, 0, R):
        face(m, R, .3, dict(skin=skin, w=1.0, jp=2.1, cheek=.035, chin=.05, nose=.06)); H, F, T = ['#0d0b10', '#211c24', '#6d6476', '#17131a'], ['#4a0d10', '#c4201c', '#ff6a4a', '#ee3a1c'], ['#0d0b10', '#211c24', '#6d6476', '#cc241c']; it = []
        for a in ((-8, 82, 2, .27, H, dict(az2=8, flare=.12)), (13, 84, 8, .13, F, dict(az2=-16, flare=.17, r=1.12)), (26, 80, 0, .27, H, dict(az2=10, flare=.16)), (-30, 80, 2, .27, H, dict(az2=-8, flare=.16)), (46, 78, -10, .27, H, dict(az2=12, flare=.22)), (-52, 78, -18, .27, T, dict(az2=-10, flare=.22)), (64, 74, -24, .24, H, dict(az2=8, flare=.18)), (-20, 82, 26, .11, F, dict(az2=12, flare=.13, r=1.12))): it.append(lock(*a[:5], **a[5]))
        for s in (1, -1):
            for az, e0, e1, w, f, u, c in ((76, 60, -50, .2, .16, -.05, T), (92, 64, -16, .34, .72, .26, H), (100, 56, -42, .34, .54, .08, T), (84, 40, -62, .2, .14, -.12, H), (118, 60, -28, .36, .66, .26, H), (104, 74, 14, .3, .58, .36, T if s > 0 else H), (128, 70, 26, .3, .5, .34, H)): it.append(lock(s * az, e0, e1, w, c, az2=s * 12, flare=f, up=u, th=.8))
        for az, e1, w, f, u, c in ((142, -46, .38, .56, .1, H), (166, -56, .38, .44, 0, T), (-170, -52, .38, .5, .05, H), (-146, -48, .38, .56, .1, T)): it.append(lock(az, 64, e1, w, c, az2=6, flare=f, up=u, th=.7))
        for az, e1, w, f, u in ((156, -6, .38, .5, .18), (-158, -2, .38, .48, .18), (180, 24, .36, .44, .26), (-118, 34, .3, .46, .34)): it.append(lock(az, 80, e1, w, H, flare=f, up=u, lift=.13, th=.7))
        m.strands('hair', it, hair, voxel=.0044, tris=10000, weight=lambda p: [('head', 1)], solid=[cap('#141118', 1.07)], relax=2)
        aho = [(.0, .98, .04), (-.09, 1.2, .07), (-.08, 1.45, .09), (.06, 1.62, .11), (.26, 1.63, .13), (.42, 1.5, .14), (.47, 1.33, .14)]
        m.strands('ahoge', [(aho, .1, .6, ['#17131a', '#211c24', '#7d7180', '#ee3a1c'], lambda p: V((0, 0, 1)), dict(w0=.8)), ([(x * .96 + .015, y + .03, z + .03) for x, y, z in aho[2:]], .05, .7, ['#c4201c', '#ee3a1c', '#ff8a5a', '#ff4a24'], lambda p: V((0, 0, 1)), {})], hair, voxel=.0034, tris=700, weight=lambda p: [('head', 1)], relax=2)
    with m.on(bodyW(m)):
        m.tube('torso', [(0, .55, 0, .108, .086), (0, .6, 0, .104, .084), (0, .67, 0, .098, .078), (0, .76, 0, .117, .086), (0, .84, 0, .132, .09), (0, .895, -.002, .114, .078), (0, .925, -.004, .07, .06)], red, seg=36, sub=1, shape=lambda t, v: 1 + .02 * cos(t * 4 + v * 13))
        m.tube('neck', [(0, .9, -.002, .048, .045), (0, .97, 0, .044, .042), (0, 1.03, 0, .045, .043)], sk, seg=18); m.tube('col', [(0, .895, -.002, .068, .06), (0, .94, -.004, .056, .052), (0, .952, -.004, .05, .047)], wht, seg=26)
        for s, mt, rr in ((-1, A('lap2', BK, 'cloth', trim=(GO, 'gold', .14, .001, 'r')), .004), (1, A('lap', RD, 'cloth', trim=(GO, 'gold', .14, .001, 'l')), .012)):
            def lap(u, v, s=s, rr=rr): a = lerp(s * .062, -s * .05, smooth(0, 1, v)); y = lerp(.95, .7, v); k = math.sqrt(max(.05, 1 - (a / .145) ** 2)); return (a + (u - .5) * .046, y + (u - .5) * s * .022, lerp(.058, .089, smooth(0, .5, v)) * k + rr)
            m.sheet('lap', lap, 6, 18, .008, mt)
        with m.at(.012, .79, .099, -.1): m.armor('star', [(sin(i / 16 * 2 * pi) * r, cos(i / 16 * 2 * pi) * r) for i in range(16) for r in [.052 if i % 4 == 0 else .029 if i % 4 == 2 else .015]], .006, A('star', '#fbf8f0', 'gem', glow=.12), dome=1.4)
        m.tube('strap', [(-.1, .87, .06, .006, .012), (-.05, .8, .092, .006, .012), (.03, .73, .09, .006, .012), (.09, .69, .055, .006, .012)], lea, seg=10); m.tube('strap2', [(-.112, .715, .03, .012, .005), (-.06, .712, .078, .012, .005), (0, .71, .092, .012, .005), (.06, .712, .078, .012, .005), (.112, .715, .03, .012, .005)], lea, seg=10, up=(0, 1, 0))
        fur = []  # white fur over the right shoulder
        for row, (r0, r1, y0, y1, n) in enumerate(((.07, .155, .945, .88, 15), (.065, .125, .957, .915, 13), (.06, .1, .962, .945, 11))):
            for i in range(n): a = rad(-168 + i * 150 / n + row * 5); d = V((sin(a), 0, cos(a) * .82)); j = (i * 7 % 5) / 5 * .02; fur.append(([d * r0 + V((0, y0, 0)), d * lerp(r0, r1, .5) + V((0, y0 - .004, 0)), d * (r1 + j) + V((0, y1 - j, 0))], .021, .62, ['#b8aca6', '#f4eee8', None, '#ffffff'], UPY, {}))
        m.strands('fur', fur, A('fur', None, 'hair', extra=streaks, ao=.04), voxel=.0042, tris=2600, weight=lambda p: [('chest', 1)], relax=1)
        m.tube('belt', [(0, .588, 0, .116, .094), (0, .595, 0, .12, .098), (0, .662, 0, .112, .091), (0, .668, 0, .108, .087)], lea, seg=32)
        rope = A('rope', '#9c1a18', 'cloth')
        for y, sg in ((.614, 1), (.642, -1)):
            for ph in range(3): m.tube('rope', [(sin(a) * (.121 + .0055 * cos(a * 13 * sg + ph * 2.094)), y + .0062 * sin(a * 13 * sg + ph * 2.094) - .012 * max(0, sin(a)) * (y < .63), cos(a) * (.0995 + .0055 * cos(a * 13 * sg + ph * 2.094)), .0072, .0072) for a in [i / 104 * 2 * pi for i in range(105)]], rope, seg=6, up=(0, 1, 0), cap=False)
        with m.at(0, .628, .112, -.06):
            for s in (1, -1): m.armor('leaf', [(s * x, y) for x, y in ((.004, 0), (.014, .02), (.034, .026), (.062, .006), (.05, -.01), (.03, -.02), (.014, -.018))], .009, gol2, dome=1.1, bend=lambda x, y, z: (x, y, z - x * x * 4))
            m.armor('clasp', [(0, .034), (.026, .004), (0, -.034), (-.026, .004)], .016, gold, gold, dome=.8, w=.2)
        with m.at(-.055, .915, .085, .1, -.6): m.armor('pin', [(cos(t) * .017, sin(t) * .017) for t in [i / 8 * 2 * pi for i in range(8)]], .008, gol2, gold, dome=.8)
    r0 = (.114, .094); cu = lambda n, **k: A(n, '#8e1416', 'cloth', trim=(GO, 'gold', k.get('eu', .05), .035), extra=flames, ao=.09)
    drape(m, 'under', 'hips', -44, 44, .6, r0, .25, .05, A('underw', '#f2eee9', 'silk', trim=(GO, 'gold', .035, .05)), .2, 'front', point=.42, taper=.8, nf=2, fd=.006, nu=20)
    drape(m, 'underT', 'hips', -17, 17, .6, (.12, .101), .1, .022, A('undert', '#2a242a', 'leather', trim=(GO, 'gold', .08, .09)), .3, 'front', point=.45, nf=1, fd=0)
    drape(m, 'coatL', 'hips', 30, 102, .597, r0, .34, .2, cu('coat'), follow='L', point=.24, fd=.013, nu=20, nv=16, curve=1.15); drape(m, 'coatR', 'hips', -102, -30, .597, r0, .34, .2, cu('coat'), follow='R', point=.24, fd=.013, nu=20, nv=16, curve=1.15)
    drape(m, 'coatA', 'hips', 94, 184, .597, r0, .43, .27, cu('coat'), point=.2, fd=.016, nf=4, nu=24, nv=16, curve=1.1); drape(m, 'coatB', 'hips', -184, -94, .597, r0, .43, .27, cu('coat'), point=.2, fd=.016, nf=4, nu=24, nv=16, curve=1.1)
    lam = A('lamb', '#3a333a', 'lacquer', trim=(GO, 'gold', .04, .001, 'lr'), extra=lacing(1, 7)); lamg = A('lambg', '#3a333a', 'lacquer', trim=(GO, 'gold', .06, .34), extra=lacing(1, 7))
    for s in (1, -1):  # hip plates of laced black strips
        n = 'tas' + str(s); am = rad(s * 82); m.chain(n, 'hips', [(sin(am) * (.128 + i * .034), .595 - i * .062, cos(am) * (.108 + i * .034)) for i in range(4)], stiff=.4, grav=2.2, drag=.15, follow='L' if s > 0 else 'R')
        for k in (4, 3, 2, 1, 0):
            def f(u, v, k=k): a = rad(s * lerp(54, 112, u) + s * (u - .5) * -k * 1.5); q = .013 + (k + v) * .0195 + (1 - v) * .004; return (sin(a) * (.12 + q), .604 - (k + v * 1.12) * .035, cos(a) * (.1 + q))
            m.sheet('strip', f, 14, 3, .009, lamg if k == 4 else lam, weight=m.along(n))
    for s, n in ((1, 'L'), (-1, 'R')):
        with m.on(armW(m, n)):
            limb(m, 'sleeve', armP, s, [(-.06, .036, .042), (.06, .049, .052), (.2, .052, .054), (.36, .055, .057), (.5, .062, .062), (.585, .058, .058), (.63, .046, .046)], red, seg=34, sub=1, shape=gather(6, .05, s)); limb(m, 'glove', armP, s, [(.6, .042, .042), (.9, .034, .034), (1.03, .032, .032)], lea, seg=20)
            limb(m, 'bracer', armP, s, [(.605, .05, .05), (.615, .052, .052), (.72, .049, .049), (.86, .041, .041), (.955, .038, .038), (.96, .035, .035)], A('bracer', '#b32021', 'lacquer', extra=filigree(scale=20., th=.025)), seg=28)
            for a, b, q in ((.6, .635, .056), (.93, .962, .0425)): limb(m, 'rim', armP, s, [(a, q - .005, q - .005), (a + .006, q, q), (b - .006, q - .001, q - .001), (b, q - .005, q - .005)], gold, seg=28)
        p = armP(m, s, .77)
        with m.on('fore' + n), m.at(p[0] + s * .043, p[1], .008, 0, s * pi / 2.3): m.armor('brplate', [(0, .05), (.026, .026), (.02, -.02), (0, -.046), (-.02, -.02), (-.026, .026)], .01, lac, gold, w=.24, dome=.6, bend=lambda x, y, z: (x, y, z - x * x * 9))
        hand(m, s, .047, skin, '#2c2226', skin)
    with m.on(lambda p: [('armL', .8), ('chest', .2)]):  # layered guard on the left shoulder
        lr = A('lamr', '#b52021', 'lacquer', trim=(GO, 'gold', .035, .001, 'lr'), extra=lacing(1, 8, '#e8432f', '#140e11')); lr2 = A('lamr2', '#2c252b', 'lacquer', trim=(GO, 'gold', .035, .001, 'lr'), extra=lacing(1, 8, '#d8342a', '#140e11')); lr3 = A('lamr3', GO, 'gold', extra=engraved)
        for k in (5, 4, 3, 2, 1, 0):
            def f(u, v, k=k): a = (u - .5) * 2.5; q = .05 + k * .0105 + v * .013; y = .925 - k * .031 - v * .037 - (0 if k < 5 else .014 * abs(cos((u - .5) * pi * 3)) * v); return (.142 + cos(a) * q * 1.05 + .012, y, sin(a) * (q + .022) * 1.02)
            m.sheet('lam', f, 20, 3, .009, lr3 if k in (5,) else lr2 if k == 2 else lr, bevel=True)
        def top(u, v): a = (u - .5) * 2.9; q = lerp(.012, .078, v ** .7); return (.135 + cos(a) * q * .95 + .012, .945 - .026 * v ** 2 + .012 * cos(a * 3) * (v > .9), sin(a) * q * 1.12)
        m.sheet('lamtop', top, 22, 5, .013, gol2)
        m.tube('knot', [(.1, .93, .06, .006, .006), (.125, .935, .078, .008, .008), (.14, .915, .086, .008, .008), (.12, .905, .088, .007, .007)], m.mats['rope'], seg=8)
    for s, n in ((1, 'L'), (-1, 'R')):
        with m.on(legW(m, n)):
            limb(m, 'trouser', legP, s, [(-.13, .054, .076), (.0, .068, .079), (.16, .074, .079), (.34, .081, .083), (.46, .079, .08), (.54, .064, .066), (.58, .048, .05), (.6, .043, .045)], A('trouser', '#2a252b', 'cloth', extra=redmark), seg=38, sub=1, shape=gather(7, .055, s))
            limb(m, 'shaft', legP, s, [(.55, .047, .049), (.6, .047, .049), (.74, .045, .048), (.9, .039, .043), (1.05, .037, .045)], lea, seg=24)
            for t in (.585, .9): limb(m, 'tie', armP if 0 else legP, s, [(t, .05 if t < .8 else .042, .052 if t < .8 else .046), (t + .008, .053 if t < .8 else .045, .055 if t < .8 else .049), (t + .022, .053 if t < .8 else .045, .055 if t < .8 else .049), (t + .03, .05 if t < .8 else .042, .052 if t < .8 else .046)], m.mats['rope'], seg=22)
        a, b = legP(m, s, .515), legP(m, s, .77); mir = lambda pts: pts
        with m.on([('shin' + n)][0]):
            with m.at(a[0], a[1], .073, -.1): m.armor('knee', [(0, .058), (.036, .036), (.04, -.008), (.022, -.04), (0, -.056), (-.022, -.04), (-.04, -.008), (-.036, .036)], .013, steel, gold, w=.2, dome=1.5, ridge=.9, bend=lambda x, y, z: (x, y, z - x * x * 9 - y * y * 2))
            with m.at(a[0], a[1] - .066, .058): m.poly('kred', [(-.022, .02), (.022, .02), (0, -.034)], .006, lac)
            with m.at(b[0], b[1], .044, .05): m.armor('greave', [(-.034, .074), (-.014, .058), (0, .078), (.014, .058), (.034, .074), (.036, .01), (.03, -.05), (0, -.078), (-.03, -.05), (-.036, .01)], .01, dark, gold, w=.17, dome=.7, ridge=.7, bend=lambda x, y, z: (x, y, z - x * x * 13))
            for q in (1, -1):
                with m.at(b[0] + q * .042, b[1], .004, 0, q * 1.35, 0): m.armor('side', [(-.024, .06), (.024, .05), (.022, -.05), (-.016, -.06)], .007, dark, gold, w=.16, dome=.4, bend=lambda x, y, z: (x, y, z - x * x * 9))
        def sandal(x, y, w, L):
            for a0, z0, z1 in ((.0, .062, .102), (1, .05, .08)): 
                for q in (1, -1): m.tube('thong', [(*p, .0085, .0065) for p in catmull([(x + q * w * .98, y * .3, L * .22), (x + q * w * .75, y * .72 + .008, L * .42), (x + q * .004, y * .62 + .006, L * .66)], 10)], m.mats['rope'], seg=8, up=(0, 1, 0))
            with m.at(x, y * .98 + .012, .052, -.95): m.armor('instep', [(-.03, .032), (.03, .032), (.028, -.022), (0, -.036), (-.028, -.022)], .008, dark, gold, w=.2, dome=.6, bend=lambda x, y, z: (x, y, z - x * x * 9))
        boot(m, s, .046, .112, lea, A('sole', '#3a1d1a', 'leather'), sole_h=.02, sandal=sandal)
    A('scarf', '#971618', 'cloth', extra=burn(.55, .95))
    with m.on('chest'): m.tube('scarfn', [(sin(a) * .078, .935 - cos(a) * .014, cos(a) * .068 - .002, .017 + .003 * cos(a * 5), .024 + .003 * sin(a * 7)) for a in [i / 36 * 2 * pi for i in range(37)]], red, seg=14, up=(0, 1, 0), cap=False, shape=lambda t, v: 1 + .1 * cos(t * 3 + v * 20))
    for s in (1, -1): ribbon(m, 'scarf' + str(s), 'chest', [(s * (.035 + i * .055), .93 + sin(i * .9) * .035, -.078 - i * .066) for i in range(7)], .092, m.mats['scarf'], True)
    tassel(m, 'tass', 'hips', [(-.115 - i * .012, .612 - i * .044, .06 + i * .004) for i in range(6)], .0105, m.mats['rope'], gold, m.mats['rope'], L=.085)
    return m

# ================================================================== VAJRA - stone, guardian
def goldrock(s, g): d, i = g.cracks(g.pos, 20.); k = g.ss(.06, .02, d); s.c = g.mix(g.mul('#d8962a', .7 + .6 * i), '#5a4a3c', k * .8); s.H = s.H - k * 1.6
def lava(s, g):  # cracked stone with light in the deepest cracks
    d, i = g.cracks(g.pos, 13.); k = g.ss(.055, .018, d); s.c = g.mul(s.c, .8 + .36 * i); s.c = g.mix(s.c, '#ffb52e', k); s.gl = k * .95; s.H = s.H - k * 2.
def vajra():
    m = Model('vajra'); skin = '#eab48c'; A = lambda n, *a, **k: m.mat(n, *a, **k); ST, GO, TAN = '#989da5', '#d0902a', '#8a6238'
    rig(m, dict(hip=.54, neck=.93, sh=.87, shx=.205, ua=.165, fa=.16, out=.05, lx=.098, th=.225, sn=.22, hand=.062)); R, HC = .196, 1.115
    st = A('stone', ST, 'stone', extra=cracked(11.)); st2 = A('stone2', '#6f757e', 'stone', extra=cracked(13.)); stl = A('stonel', '#c3c8ce', 'stone', extra=cracked(9.)); steel = A('steel', '#a5abb4', 'steel'); dk = A('darkplate', '#464b56', 'dark', extra=cracked(8., w=.02)); gold = A('gold', GO, 'gold'); grock = A('goldrock', GO, 'gold', extra=goldrock); amb = A('amber', '#f0a016', 'gem', extra=amber)
    brn = A('brown', '#5a3b29', 'leather'); tan = A('tan', TAN, 'leather'); blk = A('black', '#26262d', 'cloth'); lth = A('leather', '#2c2a30', 'leather'); sk = A('skin', skin, 'skin'); hair = A('hair', None, 'hair', extra=streaks, ao=.05); rt = A('rivet', '#c9ced6', 'steel')
    with m.at(0, HC, .02, 0, 0, 0, R):
        face(m, R, .14, dict(skin=skin, w=1.03, jp=2.6, cheek=.03, chin=.075, nose=.075, brow=.04)); H = ['#4d4c58', '#8a8995', '#dcdbe4', '#8a8995']; it = []
        for az, e0, e1, w in ((0, 44, 86, .2), (19, 48, 85, .2), (-19, 48, 85, .2), (38, 43, 84, .22), (-38, 43, 84, .22), (57, 30, 83, .24), (-57, 30, 83, .24), (78, 8, 82, .27), (-78, 8, 82, .27), (102, -20, 80, .3), (-102, -20, 80, .3), (128, -34, 80, .33), (-128, -34, 80, .33), (155, -42, 80, .35), (-155, -42, 80, .35), (180, -44, 80, .35)): it.append(lock(az, e0, e1, w, H, blunt=1, r=1.06, lift=.06, th=.34))
        def scalp(col):  # hairline high on the brow
            vs, fs, c = cap(col, 1.045); out = []
            for x, y, z in vs: k = 1 - .1 * smooth(.02, -.06, (y - .5 + abs(x) * -.12) if z > .1 and abs(x) < .86 else (y + .25 if abs(x) > .7 and z > -.1 else 1)); out.append((x * k, y * k, z * k))
            return out, fs, c
        m.strands('hair', it, hair, voxel=.0044, tris=5200, weight=lambda p: [('head', 1)], solid=[scalp('#6b6a77')], relax=7)
        with m.on('head'), m.at(0, 1.0, -.08, -.1):
            m.tube('band', [(0, -.04, 0, .3, .3), (0, 0, 0, .31, .31), (0, .08, 0, .28, .28), (0, .11, 0, .25, .25)], lth, seg=26)
            for i in range(9):
                a = rad(-140 + i * 35); big = i in (3, 4, 5)
                with m.at(sin(a) * .29, .1, cos(a) * .29, .16, a): m.armor('spike', [(-.085, -.05), (.085, -.05), (.07, .07), (0, .3 if i == 4 else .22 if big else .13), (-.07, .07)], .05, gold, dome=1.1, ridge=1.)
            it = []
            for i in range(13): a = i / 13 * 2 * pi + .24; o = .32 if i % 2 else .44; h = .66 if i % 2 else .56; it.append(([(sin(a) * .08, .1, cos(a) * .08), (sin(a) * .26, .26, cos(a) * .26), (sin(a) * o, .46, cos(a) * o), (sin(a) * o * 1.02, h * 1.12, cos(a) * o * 1.02), (sin(a) * o * .84, h * 1.55, cos(a) * o * .84)], .17, .55, H, lambda p: V((p.x, .1, p.z)).normalized() if abs(p.x) + abs(p.z) > 1e-4 else V((0, 0, 1)), dict(w0=.7)))
            for x, h, z in ((0, 1.32, .02), (.15, 1.05, -.06), (-.16, 1.08, -.04), (.04, 1.0, .17), (-.05, 1.1, -.16)): it.append(([(x * .4, .12, z * .5), (x * 1.3, .42, z * 1.3), (x * 1.1, .76, z), (x * .5 + .03, h, z * .5)], .2, .65, H, lambda p: V((0, 0, 1)), {}))
            m.strands('knot', it, hair, voxel=.0046, tris=3000, weight=lambda p: [('head', 1)], relax=2)
        with m.on('head'):  # short sideburns
            for s in (1, -1): m.strands('side', [([(s * 1.0, .32, .3), (s * 1.04, .1, .28), (s * 1.02, -.16, .26)], .1, .4, H, lambda p, s=s: V((s, 0, 0)), {})], hair, voxel=.004, tris=160, weight=lambda p: [('head', 1)])
    for s in (1, -1): ribbon(m, 'tie' + str(s), 'head', [(.02 + i * .012 + s * i * .006, HC + .21 + s * .004 * i, -.07 - i * .062) for i in range(6)], .04, lth, stiff=.06)
    with m.on(bodyW(m)):
        m.tube('torso', [(0, .51, 0, .142, .112), (0, .59, 0, .14, .11), (0, .67, 0, .15, .114), (0, .77, 0, .185, .13), (0, .85, 0, .198, .13), (0, .9, -.004, .16, .112), (0, .935, -.006, .085, .075)], A('mailbody', '#33353e', 'dark'), seg=36, sub=1); m.tube('neck', [(0, .9, -.002, .07, .064), (0, .96, 0, .066, .06), (0, 1.02, 0, .064, .06)], sk, seg=20)
        z = lambda x, k: k * math.sqrt(max(.05, 1 - (x / .215) ** 2))
        for s in (1, -1):
            with m.at(s * .078, .805, z(.078, .132), .08, s * .4): m.armor('breast', [(s * x, y) for x, y in ((-.076, .062), (.02, .078), (.078, .04), (.07, -.036), (.01, -.074), (-.072, -.05))], .026, dk, dome=.9, ridge=.4)
            with m.at(s * .045, .705, z(.045, .12), -.06, s * .34): m.armor('belly', [(s * x, y) for x, y in ((-.042, .034), (.04, .042), (.052, .0), (.034, -.034), (-.04, -.04))], .018, dk, dome=.8, ridge=.5)
            with m.at(s * .128, .71, z(.128, .115), 0, s * .95): m.armor('flank', [(-.04, .05), (.04, .05), (.046, -.03), (-.036, -.044)], .015, dk, dome=.6)
        # broken stone collar, high at the back
        N = 11
        for i in range(N):
            a0 = lerp(38, 322, i / N); a1 = a0 + 284 / N * .97; hb = .5 - .5 * cos(rad((a0 + a1) / 2)); jag = (i * 5 % 4) * .011
            def f(u, v, a0=a0, a1=a1, hb=hb, jag=jag): a = rad(lerp(a0, a1, u)); q = lerp(.215, .148, v ** .8); lift = lerp(.868, .955 + .075 * hb + jag * (1 if abs(u - .5) < .3 else .4), v); return (sin(a) * q * 1.12, lift, cos(a) * q * .86 - .012)
            m.sheet('collar', f, 5, 4, .026, stl if i % 3 == 0 else st, bevel=True)
        for i in (0, 1, 2, 3, 4):  # lower mantle slabs over the chest
            for s in (1, -1):
                a = rad(s * (24 + i * 19)); 
                with m.at(sin(a) * .2, .868 + (.012 if i < 1 else 0), cos(a) * .152, -.5 + .1 * i, a, s * .05 * i): m.armor('slab', [(-.043, .036), (.043, .04), (.046, -.03 - .01 * (i % 2)), (.004, -.052), (-.04, -.032)], .02, st if i % 2 else stl, dome=.4)
        with m.at(0, .9, .155, -.42):  # amber gorget
            m.armor('gorget', [(-.115, .034), (-.05, .05), (0, .058), (.05, .05), (.115, .034), (.092, -.02), (.04, -.052), (0, -.062), (-.04, -.052), (-.092, -.02)], .024, grock, gold, w=.13, dome=.8, ridge=.5, bend=lambda x, y, z: (x, y, z - x * x * 4.2))
            for x in (-.034, 0, .034):
                with m.at(x, -.006, .034 - x * x * 4, 0, 0, -.5): m.gem('claw', (0, 0, 0), (.008, .028, .01), amb)
        m.tube('belt', [(0, .558, 0, .148, .118), (0, .565, 0, .155, .124), (0, .625, 0, .151, .121), (0, .632, 0, .144, .114)], brn, seg=36)
        for y in (.567, .62): m.tube('stitch', [(sin(t) * .1555, y, cos(t) * .1245, .0035, .0035) for t in [i / 40 * 2 * pi for i in range(41)]], tan, seg=6, up=(0, 1, 0), cap=False)
        with m.at(0, .595, .124):
            m.armor('buckle', [(-.034, .036), (.034, .036), (.036, -.036), (-.036, -.036)], .017, gold, gold, w=.22, dome=.15)
            for k in range(3): m.poly('mark', [(-.012 + k * .003, .016 - k * .013), (.014 - k * .002, .016 - k * .013), (.013, .01 - k * .013), (-.012, .01 - k * .013)], .036, brn, .001)
        for s in (1, -1):
            for a, kind in ((29, 'g'), (55, 'd'), (84, 'g'), (118, 'd')):
                r_ = rad(a) * s
                with m.at(sin(r_) * .155, .595, cos(r_) * .1245, 0, r_):
                    if kind == 'g': m.armor('bplate', [(-.026, .031), (.026, .031), (.026, -.031), (-.026, -.031)], .012, gold, gold, w=.2, dome=.2)
                    else: m.tube('disc', [(0, 0, 0, .026, .026), (0, 0, .008, .026, .026), (0, 0, .013, .021, .021), (0, 0, .014, .012, .012), (0, 0, .02, .01, .01)], tan, seg=22, up=(0, 1, 0)); rivet(m, (0, 0, .02), .009, gold)
            with m.at(s * .052, .545, .128, .1): m.gem('fang', (0, 0, 0), (.011, .026, .008), gold)
    r0 = (.148, .118); tasm = lambda n: A(n, '#3d414c', 'dark', trim=(TAN, 'leather', .07, .3, 'lrb'), extra=filigree('#e0a548', 13., .03, .5))
    drape(m, 'fald', 'hips', -21, 21, .585, r0, .17, .03, A('fald', '#59606c', 'dark', trim=('#8d939d', 'steel', .08, .08), extra=cracked(8., w=.02)), .3, 'front', point=.2, taper=.8, nf=1, fd=0, th=.014)
    for s in (1, -1):
        d = 'L' if s > 0 else 'R'; q = lambda a, b: (a, b) if s > 0 else (-b, -a)
        drape(m, f'mailF{s}', 'hips', *q(13, 40), .57, (.143, .113), .21, .035, A('mail', '#a4a9b1', 'steel', trim=('#d5dade', 'steel', .08, .05), extra=scales), .25, d, point=.45, nf=1, fd=.002)
        drape(m, f'tasF{s}', 'hips', *q(30, 98), .59, (.158, .128), .17, .085, tasm('tasset'), .4, d, point=.16, nf=1, fd=0, th=.018); drape(m, f'tasB{s}', 'hips', *q(94, 179), .59, (.152, .122), .2, .09, tasm('tasset'), .3, point=.14, nf=1, fd=.004, th=.016)
        with m.on(f'tasF{s}1'):
            a = rad(s * 64); rivet(m, (sin(a) * .19, .55, cos(a) * .16), .008, rt)
    for s, n in ((1, 'L'), (-1, 'R')):
        with m.on(armW(m, n)):
            limb(m, 'arm', armP, s, [(-.08, .05, .056), (.06, .07, .072), (.24, .076, .074), (.4, .062, .06), (.5, .055, .055), (.62, .06, .06), (.8, .05, .05), (1.03, .038, .04)], sk, seg=24, sub=1); limb(m, 'pad', armP, s, [(.52, .062, .062), (.53, .066, .066), (.6, .068, .068), (.62, .064, .064)], brn, seg=24)
            limb(m, 'gaunt', armP, s, [(.585, .07, .07), (.595, .077, .077), (.68, .074, .074), (.7, .068, .068), (.71, .066, .066), (.82, .06, .06), (.83, .064, .064), (.9, .062, .062), (.915, .056, .056)], A('gaunt', '#aeb4bc', 'steel', extra=cracked(8., w=.02)), seg=16); limb(m, 'cuff', armP, s, [(.88, .052, .052), (.9, .054, .054), (1.0, .05, .05), (1.02, .046, .046)], brn, seg=20)
        p = armP(m, s, .72)
        with m.on('fore' + n), m.at(p[0] + s * .066, p[1], 0, 0, s * pi / 2):
            m.armor('gplate', [(-.044, .062), (0, .074), (.044, .062), (.05, 0), (.034, -.062), (-.034, -.062), (-.05, 0)], .017, stl, dome=.5, ridge=.7, bend=lambda x, y, z: (x, y, z - x * x * 6))
            for q in (.04, -.04): rivet(m, (0, q, .028), .0075, rt)
        hand(m, s, .057, skin, '#4a3024', skin)
        with m.on(lambda p, n=n: [('arm' + n, .6), ('chest', .4)]), m.at(s * .225, .885, 0):  # huge broken shoulder stones
            for k in (2, 1, 0):
                Q = .148 + (2 - k) * .008
                def f(u, v, k=k, Q=Q): a = (u - .5) * 3.0; b = lerp(.1 + k * .36, .92 + k * .37, v); j = .012 * sin(u * 17 + k * 2) * (v > .85); return (s * (sin(b) * cos(a) * Q * 1.05 + k * .012), cos(b) * Q * .98 - .012 - k * .014 - j, sin(b) * sin(a) * Q * 1.16)
                m.sheet('paul', f, 12, 5, .026, (st, grock if s > 0 else st2, st2)[k] if k else st, bevel=True)
            with m.at(s * .1, .075, .082, -.55, s * .62): m.armor('socket', [(cos(t) * .05 * (1.25 if i % 2 else 1), sin(t) * .05 * (1.1 if i % 2 else .95)) for i, t in enumerate([i / 7 * 2 * pi + .3 for i in range(7)])], .02, st2, grock, w=.26, dome=.1); m.gem('core', (0, 0, .02), (.032, .034, .026), amb)
            with m.at(s * .055, .1, -.015, 0, 0, s * -.16): m.tube('horn', [(0, 0, 0, .056, .056), (0, .04, 0, .05, .048), (s * .008, .1, 0, .03, .028), (s * .012, .16, 0, .004, .004)], stl, seg=6)
            for q in (1, -1): rivet(m, (s * .13, -.03, q * .1), .011, rt)
            with m.at(s * .15, -.06, .06, .2, s * .9): m.armor('charm', [(0, .04), (.036, 0), (0, -.04), (-.036, 0)], .012, brn, gold, w=.24, dome=.2); m.gem('ch', (0, 0, .012), (.012, .014, .008), amb)
    for s, n in ((1, 'L'), (-1, 'R')):
        with m.on(legW(m, n)):
            limb(m, 'trouser', legP, s, [(-.13, .076, .1), (0, .094, .104), (.18, .099, .102), (.36, .096, .097), (.46, .08, .082), (.53, .066, .068), (.56, .06, .062)], A('trouser', '#322e33', 'cloth'), seg=36, sub=1, shape=gather(7, .05, s)); limb(m, 'garter', legP, s, [(.36, .1, .101), (.37, .103, .104), (.41, .1, .101), (.42, .097, .098)], brn, seg=24)
            limb(m, 'greave', legP, s, [(.52, .066, .068), (.53, .074, .077), (.62, .077, .08), (.76, .071, .075), (.9, .06, .066), (1.0, .06, .068), (1.03, .055, .064)], st, seg=14)
            for a, b, r1, r2 in ((.555, .6, .082, .076), (.865, .905, .07, .066)): limb(m, 'trim', legP, s, [(a, r1 - .008, r1 - .005), (a + .006, r1, r1 + .003), (b - .006, r1 - .002, r1 + .001), (b, r1 - .01, r1 - .007)], tan, seg=18)
        a, b = legP(m, s, .47), legP(m, s, .74)
        with m.on('shin' + n):
            with m.at(a[0], a[1], .09, -.12):
                m.armor('knee', [(-.066, .046), (-.03, .062), (.03, .062), (.066, .046), (.064, -.022), (.03, -.05), (0, -.066), (-.03, -.05), (-.064, -.022)], .022, steel, dome=1., ridge=.5, bend=lambda x, y, z: (x, y, z - x * x * 7))
                for q in (.042, -.042): rivet(m, (q, .022, .02), .009, rt)
            with m.at(b[0], b[1], .07, .07): m.armor('shinp', [(-.044, .076), (0, .056), (.044, .076), (.046, 0), (.036, -.06), (0, -.084), (-.036, -.06), (-.046, 0)], .018, stl, dome=.7, ridge=.9, bend=lambda x, y, z: (x, y, z - x * x * 7))
            with m.at(b[0], b[1] + .064, .082, .07): m.armor('chev', [(-.05, .024), (0, -.006), (.05, .024), (.05, -.002), (0, -.036), (-.05, -.002)], .012, gold, dome=.3, bend=lambda x, y, z: (x, y, z - x * x * 6))
            with m.at(b[0] + s * .066, b[1], .02, 0, s * 1.4): m.gem('crack', (0, .01, .004), (.007, .044, .008), amb)
        x = s * m.k['lx'] * 1.12; boot(m, s, .068, .15, st2, A('sole', '#2e2b2e', 'leather'), sole_h=.018)
        with m.on('foot' + n):
            for i in range(4):
                def f(u, v, i=i): a = (u - .5) * 2.9; t = (i + v * 1.15) / 4; return (x + sin(a) * .073 * (1 - .22 * t ** 2.5), .012 + cos(a) * lerp(.082, .036, t ** 1.1) + .008, lerp(-.012, .132, t))
                m.sheet('sab', f, 14, 3, .013, stl if i == 3 else st if i % 2 else steel)
    return m


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]; mk = globals()[a[0]]; mo = mk()
    if len(a) > 2 and a[1] == 'preview': mo.preview(a[2], [(0, .8, 4.2, .74, 80), (40, .85, 4.2, .74, 80), (180, .8, 4.2, .74, 80), (12, 1.05, 2.0, 1.0, 85)], (420, 560), 8); print('TRIS', sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in mo.parts))
    else: mo.finish(int(a[1]) if len(a) > 1 else 2048)
