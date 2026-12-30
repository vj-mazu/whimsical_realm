"""Kai, Agni, Vajra, Meera, Rudra and Simha. blender -b --factory-startup --python-exit-code 1 -P tools/blender/heroes.py -- kai [preview <path>]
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

# ================================================================== the Indian three
def buti(col='#f0c04a', nu=9, nv=7, r=.17, metal=.7):  # small woven flowers in rows
    def f(s, g):
        u, v = g.uv(); y = v * nv; row = g.m('FLOOR', y); x = u * nu + g.m('MODULO', row, 2.) * .5; a, b = x.fract() - .5, y.fract() - .5; d = (a * a + b * b).max(0.) ** .5; k = g.ss(r, r * .8, d) * g.ss(r * .32, r * .42, d) + g.ss(r * .24, r * .18, d); s.c = g.mix(s.c, col, k); s.m = k * metal; s.r = g.m('ADD', s.r * (1. - k), k * .3); s.H = s.H + k * .8
    return f
def tiger(s, g):
    x, y, z = g.xyz(g.pos); n = g.noise(g.pos, 7., 2.); w = ((z * 62. + n * 9. + (x * 14.).sin() * 1.2).sin()).ss(.35, .62); f = g.noise(g.sc(g.pos, (60., 60., 14.)), 1., 3.); s.c = g.mix(g.mul(s.c, .75 + .5 * f), '#1d1410', w); s.H = s.H + f * .8
def cross(p, q, w, rx, z0, z1, side=1, lift=.012):  # a cloth worn from the shoulder p down to the hip q, w wide, lying on the chest
    dx, dy = q[0] - p[0], q[1] - p[1]; L = math.hypot(dx, dy); nx, ny = -dy / L, dx / L
    def f(u, v):
        k = (u - .5) * w; x, y = lerp(p[0], q[0], v) + nx * k, lerp(p[1], q[1], v) + ny * k
        return (x, y, side * (lerp(z0, z1, smooth(0, .45, v)) * math.sqrt(max(.04, 1 - (x / rx) ** 2)) + lift + .003 * sin(u * 11 + v * 5)))
    return f
def bead_ring(m, c, r, n, rb, mat, z=1., a0=0, a1=360, dip=0., tilt=0.):
    for i in range(n): a = rad(lerp(a0, a1, (i + .5) / n)); m.ell('bead', (c[0] + sin(a) * r, c[1] - dip * max(0, cos(a)) ** 1.5 + tilt * sin(a), c[2] + cos(a) * r * z), (rb, rb, rb), mat, seg=10, ring=7)
def bangles(m, s, ts, r, mat, th=.0042):
    for t in ts: p = armP(m, s, t); m.tube('bangle', [(p[0] + sin(a) * r, p[1], cos(a) * r, th, th) for a in [i / 24 * 2 * pi for i in range(25)]], mat, seg=8, up=(0, 1, 0), cap=False)

def meera():
    """lotus archer: green and marigold, long braid with flowers, quiver"""
    m = Model('meera'); skin = '#e3a77e'; A = lambda n, *a, **k: m.mat(n, *a, **k); GR, MA, PK, GO = '#0f6b4c', '#f0921e', '#d83a72', '#dba033'
    rig(m, dict(hip=.545, neck=.9, sh=.843, shx=.122, ua=.146, fa=.142, out=.034, lx=.064, th=.232, sn=.222, hand=.045)); R, HC = .222, 1.118
    green = A('green', GR, 'silk', extra=buti()); gold = A('gold', GO, 'gold'); sk = A('skin', skin, 'skin'); lea = A('leather', '#5a3624', 'leather'); pink = A('pink', PK, 'silk', trim=(GO, 'gold', .001, .1, 'lr')); mar = A('mari', MA, 'cloth'); ruby = A('ruby', '#d8264a', 'gem'); wht = A('jas', '#fff6e2', 'cloth'); hair = A('hair', None, 'hair', extra=streaks, ao=.05)
    with m.at(0, HC, .012, 0, 0, 0, R):
        face(m, R, .27, dict(skin=skin, w=1.01, jp=2.0, cheek=.05, chin=.04, nose=.05)); H = ['#120d0c', '#2a1f1b', '#7a5c49', '#1a1311']; it = []
        for s in (1, -1):
            for az, e0, e1, w, a2, f in ((10, 86, 26, .27, 46, .02), (24, 84, 12, .3, 44, .03), (44, 82, -6, .32, 34, .04), (66, 78, -30, .3, 20, .05), (84, 70, -52, .27, 8, .06)): it.append(lock(s * az, e0, e1, w, H, az2=s * a2, flare=f, th=.5, lift=.1))
            for az, e0, e1, w, f in ((74, 34, -74, .11, .1), (92, 20, -80, .12, .1)): it.append(lock(s * az, e0, e1, w, H, az2=s * -8, flare=f, up=-.18, th=.7))
        for az in (108, 132, 156, 180, -156, -132, -108): it.append(lock(az, 78, -36, .4, H, az2=(180 - abs(az)) * .3 * (1 if az > 0 else -1), th=.5, lift=.11))
        m.strands('hair', it, hair, voxel=.0046, tris=8000, weight=lambda p: [('head', 1)], solid=[cap('#17110f', 1.07)], relax=3)
        with m.on('head'):
            m.tube('chainT', [(0, y, z, .013, .013) for y, z in ((1.16, -.1), (1.17, .2), (1.08, .52), (.93, .76), (.74, .93))], gold, seg=8, up=(1, 0, 0)); m.ell('tikka', (0, .66, .985), (.075, .085, .03), gold, seg=16, ring=10); m.gem('tikg', (0, .66, 1.02), (.036, .042, .022), ruby)
            for i in range(5): a = rad(-60 + i * 30); m.ell('td', (sin(a) * .085, .66 - cos(a) * .1, .985), (.017, .02, .015), wht, seg=8, ring=6)
            for s in (1, -1):
                with m.at(s * 1.06, -.46, -.02): m.ell('stud', (0, .07, 0), (.045, .045, .045), gold, seg=12, ring=8); m.tube('jhum', [(0, .02, 0, .02, .02), (0, -.02, 0, .07, .07), (0, -.09, 0, .105, .105), (0, -.12, 0, .11, .11), (0, -.125, 0, .08, .08)], gold, seg=18); bead_ring(m, (0, -.145, 0), .092, 9, .018, wht)
            for i in range(17): a = rad(110 + i * 8.75); m.ell('fl', (sin(a) * 1.24, .3 + .05 * sin(i * 2.4) + .1 * cos(a), cos(a) * 1.27 - .04), (.12, .11, .12), wht if i % 3 else mar, seg=10, ring=8, f=lambda x, y, z: (x * (1 + .16 * sin(9 * y + 7 * x)), y, z * (1 + .16 * cos(9 * y + 6 * z))))
    b = [(0, HC - .02, -.2), (0, HC - .15, -.235), (.005, HC - .29, -.215), (.012, HC - .43, -.2), (.018, HC - .56, -.2), (.02, HC - .66, -.205)]; m.chain('braid', 'head', b, stiff=.1, grav=2.4, drag=.13); P = catmull(b, 44); W = m.along('braid')
    for ph in range(3): m.tube('plait', [(p.x + sin(i * .62 + ph * 2.094) * .026 * (1 - .4 * i / 44), p.y, p.z + sin(i * 1.24 + ph * 4.19) * .014, .027 * (1 - .45 * i / 44), .024 * (1 - .45 * i / 44)) for i, p in enumerate(P)], A('plait', '#251a17', 'hair', extra=streaks), seg=9, weight=W)
    for k in (5, 14, 23, 32, 41): p = P[k]; m.tube('btie', [(p.x + sin(a) * .036 * (1 - k * .008), p.y, p.z + cos(a) * .033 * (1 - k * .008), .009, .009) for a in [i / 14 * 2 * pi for i in range(15)]], mar if k % 2 else gold, seg=8, up=(0, 1, 0), cap=False, weight=W)
    m.tube('btas', [(P[-1].x, P[-1].y + .01, P[-1].z, .014, .014), (P[-1].x, P[-1].y - .03, P[-1].z, .024, .024), (P[-1].x, P[-1].y - .085, P[-1].z, .03, .03)], A('btas', PK, 'cloth'), seg=30, shape=lambda t, v: 1 + .15 * v * cos(t * 9), weight=W)
    with m.on(bodyW(m)):
        m.tube('torso', [(0, .52, 0, .098, .08), (0, .565, 0, .088, .072), (0, .62, 0, .078, .064), (0, .68, 0, .086, .072), (0, .735, .004, .1, .086), (0, .785, 0, .106, .08), (0, .835, -.002, .098, .068), (0, .865, -.004, .064, .054)], green, seg=36, sub=1, shape=lambda t, v: 1 + .012 * cos(t * 4 + v * 12))
        m.tube('neck', [(0, .845, -.004, .047, .043), (0, .9, -.002, .04, .038), (0, .97, 0, .042, .04)], sk, seg=18); m.tube('neckline', [(sin(a) * .066, .857 - .03 * max(0, cos(a)) ** 2, cos(a) * .058 + .006 * max(0, cos(a)) - .003, .0065, .0085) for a in [i / 36 * 2 * pi for i in range(37)]], gold, seg=8, up=(0, 1, 0), cap=False)
        bead_ring(m, (0, .852, .002), .094, 30, .0066, gold, .8, dip=.038); m.ell('pend', (0, .787, .088), (.017, .02, .008), gold, seg=14, ring=10); m.gem('pg', (0, .787, .095), (.009, .012, .006), ruby)
        # leather guard and quiver strap
        m.tube('strap', [(-.094, .826, .035, .006, .014), (-.05, .775, .083, .006, .014), (.012, .7, .086, .006, .014), (.066, .63, .058, .006, .014), (.083, .6, .012, .006, .014)], lea, seg=10); m.tube('strapb', [(-.094, .826, .035, .006, .014), (-.07, .84, -.05, .006, .014), (0, .74, -.09, .006, .014), (.066, .64, -.06, .006, .014), (.083, .6, .012, .006, .014)], lea, seg=10)
        with m.at(-.012, .727, .092, -.05, 0, .75): m.armor('sbk', [(-.022, .015), (.022, .015), (.022, -.015), (-.022, -.015)], .006, gold, gold, w=.25, dome=.3)
        m.tube('belt', [(0, .53, 0, .102, .084), (0, .536, 0, .108, .089), (0, .572, 0, .098, .081), (0, .578, 0, .092, .076)], A('belt', GO, 'gold', extra=engraved), seg=36); m.ell('bjewel', (0, .554, .09), (.026, .024, .012), gold, seg=18, ring=12); m.gem('bg', (0, .554, .101), (.014, .015, .008), ruby)
        bead_ring(m, (0, .536, 0), .112, 30, .006, wht, .84, dip=.022)
    with m.on('chest'), m.at(.045, .735, -.135, .12, 0, -.42):
        m.tube('quiver', [(0, -.19, 0, .026, .026), (0, -.185, 0, .034, .034), (0, .1, 0, .044, .044), (0, .115, 0, .046, .046), (0, .117, 0, .036, .036)], A('quiver', '#7c2438', 'leather', extra=filigree(scale=17., th=.03)), seg=24)
        for y, r_ in ((-.17, .037), (-.04, .041), (.1, .0475)): m.tube('qr', [(0, y, 0, r_, r_), (0, y + .016, 0, r_ + .001, r_ + .001)], gold, seg=24)
        for i in range(6):
            a = i / 6 * 2 * pi; x, z = cos(a) * .02, sin(a) * .02; m.tube('ar', [(x, .05, z, .0036, .0036), (x * 1.3, .2, z * 1.3, .0036, .0036)], A('wood', '#8a5a34', 'leather'), seg=6)
            for q in range(3):
                with m.at(x * 1.3, .175, z * 1.3, 0, q * 2.094 + a): m.poly('fe', [(0, .025), (.013, .018), (.013, -.022), (0, -.034)], .0016, mar if i % 2 else A('fpink', PK, 'cloth'), .0004)
    r0 = (.104, .086); sk1 = A('skirt', GR, 'silk', trim=(GO, 'gold', .001, .16, 'b'), extra=buti(nu=5, nv=8, r=.15), ao=.09)
    for n, a0, a1, fo in (('skF1', -4, 52, 'L'), ('skL', 44, 104, 'L'), ('skB', 96, 184, None), ('skC', -184, -96, None), ('skR', -104, -44, 'R'), ('skF2', -52, 4, 'R')): drape(m, n, 'hips', a0, a1, .54, r0, .31, .15, sk1, .16, fo, fd=.011, nf=4, curve=.9, nv=14)
    drape(m, 'patka', 'hips', -15, 15, .54, (.112, .094), .3, .15, A('patka', MA, 'silk', trim=(PK, 'silk', .1, .12), extra=buti('#b3193f', 2, 8, .2, 0.)), .16, 'front', nf=1, fd=.004, nv=14)
    for s, n in ((1, 'L'), (-1, 'R')):
        with m.on(armW(m, n)):
            limb(m, 'arm', armP, s, [(-.06, .028, .031), (.06, .034, .035), (.25, .031, .032), (.5, .026, .027), (.62, .027, .028), (.85, .022, .022), (1.02, .019, .02)], sk, seg=18, sub=1); limb(m, 'sleeve', armP, s, [(-.07, .036, .042), (.05, .043, .044), (.24, .04, .041), (.33, .037, .038), (.335, .033, .034)], green, seg=24, sub=1); limb(m, 'scuff', armP, s, [(.295, .039, .04), (.302, .0415, .0425), (.335, .0405, .0415), (.342, .036, .037)], gold, seg=24)
            if s > 0: limb(m, 'guard', armP, s, [(.6, .031, .031), (.61, .036, .036), (.75, .033, .033), (.9, .029, .029), (.91, .025, .025)], A('guard', '#7c2438', 'leather', extra=filigree(scale=22., th=.03)), seg=22)
        with m.on('fore' + n): bangles(m, s, (.92, .945, .97) if s > 0 else (.8, .83, .86, .89, .92, .95), .029 if s > 0 else .0285, gold if s > 0 else A('bang', PK, 'lacquer')); bangles(m, s, (.775, .975) if s < 0 else (), .0295, gold)
        hand(m, s, .042, skin)
    A('dup', PK, 'silk', trim=(GO, 'gold', .11, .03, 'lrb'), extra=buti(nu=2, nv=16, r=.13))
    with m.on(bodyW(m)):
        for q in (1, -1): m.sheet('sash', cross((.082, .862), (-.092, .575), .056, .13, .066, .094, q, .008), 10, 20, .005, m.mats['dup'])
    for q in (1, -1):
        with m.on(lambda p, n='L' if q > 0 else 'R': [('arm' + n, .5), ('chest', .5)]): m.ell('cap', (q * .1, .84, 0), (.042, .03, .042), green, seg=22, ring=14)
    ribbon(m, 'dupA', 'chest', [(.09 + i * .012, .858 + (.012 if i == 1 else 0) - max(0, i - 1) * .07, -.03 - i * .038) for i in range(8)], .085, m.mats['dup'], stiff=.05, grav=1.6); ribbon(m, 'dupB', 'hips', [(-.105 - i * .012, .56 - i * .056, -.01 - i * .012) for i in range(6)], .06, m.mats['dup'], stiff=.05, grav=1.8)
    for s, n in ((1, 'L'), (-1, 'R')):
        with m.on(legW(m, n)):
            limb(m, 'legging', legP, s, [(-.12, .05, .068), (.0, .062, .07), (.2, .063, .066), (.44, .052, .054), (.55, .045, .047), (.7, .041, .044), (.9, .031, .034), (.98, .029, .033)], A('legging', MA, 'silk', extra=stripes(26, '#ffb648', .16)), seg=30, sub=1)
            for t, r_ in ((.94, .035), (.97, .036)): limb(m, 'anklet', legP, s, [(t, r_ - .004, r_), (t + .004, r_, r_ + .004), (t + .016, r_, r_ + .004), (t + .02, r_ - .004, r_)], gold, seg=22)
        def jutti(x, y, w, L):
            m.tube('curl', [(*p, q, q) for p, q in zip(catmull([(x, y * .28, L * .72), (x, y * .4, L * .93), (x, y * .85, L * 1.0), (x, y * .95, L * .86)], 8), (.017, .015, .013, .011, .009, .007, .006, .005, .004))], gold, seg=9, up=(1, 0, 0))
        boot(m, s, .039, .1, A('shoe', PK, 'silk', extra=filigree(scale=24., th=.03)), A('sole', '#4a2a1c', 'leather'), sandal=jutti)
    return m

def rudra():
    """storm ascetic: ash-blue skin, dreadlocks tied high, tiger skin, seed beads"""
    m = Model('rudra'); skin = '#a7bbd6'; A = lambda n, *a, **k: m.mat(n, *a, **k); NV, SI = '#22345f', '#c4cfdd'
    rig(m, dict(hip=.585, neck=.955, sh=.893, shx=.152, ua=.16, fa=.152, out=.036, lx=.073, th=.25, sn=.238, hand=.053)); R, HC = .214, 1.17
    sk = A('skin', skin, 'skin'); sil = A('silver', SI, 'steel'); gold = A('gold', '#d09a34', 'gold'); seed = A('seed', '#7a3a22', 'leather'); nav = A('navy', NV, 'cloth', trim=('#8fb4ff', 'silk', .001, .07, 'b')); lea = A('leather', '#33262a', 'leather'); tig = A('tiger', '#e0892e', 'hair', extra=tiger); glow = A('spark', '#6fb0ff', 'gem', glow=.8); hair = A('hair', None, 'hair', extra=streaks, ao=.05); ash = A('ash', '#e9edf2', 'cloth')
    with m.at(0, HC, .014, 0, 0, 0, R):
        face(m, R, .27, dict(skin=skin, w=1.0, jp=2.2, cheek=.03, chin=.055, nose=.065, brow=.02)); H, F = ['#171419', '#3a3036', '#8d7a78', '#221c24'], ['#171419', '#33405f', '#8fb4ff', '#6fa4ff']; it = []
        for i, az in enumerate((0, 16, -16, 33, -33, 51, -51, 70, -70, 90, -90)): it.append(lock(az, 34 - abs(az) * .32, 86, .165, F if i in (3, 6) else H, blunt=1, r=1.06, lift=.08, th=.62))
        for az in (112, -112, 135, -135, 158, -158, 180): it.append(lock(az, -26 - (abs(az) - 112) * .22, 84, .27, H, blunt=1, r=1.06, lift=.07, th=.5))
        for s in (1, -1):
            for az, e1, w, f in ((78, -62, .085, .1), (96, -80, .1, .16), (112, -74, .1, .2)): it.append(lock(s * az, 30, e1, w, F if az == 96 else H, az2=s * 6, flare=f, up=-.2, th=.9))
        for az in (128, 150, 172, -172, -150, -128): it.append(lock(az, 10, -84, .13, F if abs(az) == 150 else H, flare=.24, up=-.36, th=.85))
        m.strands('hair', it, hair, voxel=.0046, tris=9000, weight=lambda p: [('head', 1)], solid=[cap('#1a161b', 1.045, .1)], relax=2)
        with m.on('head'), m.at(0, 1.02, -.06, -.12):
            for y in (.02, .1): bead_ring(m, (0, y, 0), .3, 15, .052, seed)
            it = []
            for i in range(9): a = i / 9 * 2 * pi; it.append(([(sin(a) * .1, .05, cos(a) * .1), (sin(a) * .3, .24, cos(a) * .3), (sin(a + .5) * .33, .44, cos(a + .5) * .33), (sin(a + 1.1) * .24, .62, cos(a + 1.1) * .24), (sin(a + 1.8) * .08, .7, cos(a + 1.8) * .08)], .13, .85, F if i % 4 == 0 else H, lambda p: V((p.x, .1, p.z)).normalized() if abs(p.x) + abs(p.z) > 1e-4 else V((0, 0, 1)), dict(w0=.8)))
            for x, z, h in ((.1, -.1, .98), (-.12, -.05, .92), (.02, .1, .9)): it.append(([(x * .4, .5, z * .4), (x, .74, z), (x * 2, h, z * 1.7), (x * 3.4, h - .08, z * 3)], .1, .9, F if x > .05 else H, lambda p: V((0, 0, 1)), {}))
            m.strands('knot', it, hair, voxel=.0046, tris=3000, weight=lambda p: [('head', 1)], relax=2)
            with m.at(.0, .27, .34, -.12): m.armor('bolt', [(.03, .2), (-.12, -.01), (-.02, -.01), (-.05, -.2), (.12, .04), (.02, .04)], .035, sil, dome=.5)
        with m.on('head'):
            for s in (1, -1): m.tube('hoop', [(s * 1.05, -.46 + cos(a) * .1, sin(a) * .1 - .02, .02, .02) for a in [i / 18 * 2 * pi for i in range(19)]], gold, seg=8, up=(1, 0, 0), cap=False)
    with m.on(bodyW(m)):
        m.tube('torso', [(0, .56, 0, .108, .086), (0, .61, 0, .1, .08), (0, .68, 0, .104, .08), (0, .76, 0, .128, .09), (0, .83, 0, .143, .092), (0, .885, -.002, .122, .082), (0, .925, -.004, .072, .062)], sk, seg=36, sub=1, shape=lambda t, v: 1 + .022 * smooth(.35, .6, v) * smooth(.95, .8, v) * (cos(t * 2) + .4 * abs(cos(t))) - .01 * cos(t * 4))
        for s in (1, -1):
            with m.at(s * .052, .825, .07, -.1, s * .4): m.ell('pec', (0, 0, 0), (.062, .042, .0165), sk, seg=20, ring=14)
            for y in (.735, .69, .65): m.ell('ab', (s * .023, y, .071), (.027, .023, .0095), sk, seg=14, ring=10)
        for s in (1, -1): m.ell('trap', (s * .075, .905, -.012), (.075, .034, .05), sk, seg=22, ring=14)
        m.tube('neck', [(0, .9, -.002, .055, .052), (0, .97, 0, .049, .047), (0, 1.03, 0, .05, .048)], sk, seg=18)
        for y in (.80, .787, .774): m.sheet('ashl', lambda u, v, y=y: ((u - .5) * .15, y + (v - .5) * .006 + abs(u - .5) * .02, .094 * math.sqrt(1 - ((u - .5) * .15 / .19) ** 2) + .004), 10, 1, .002, ash)
        bead_ring(m, (0, .917, .002), .078, 22, .0115, seed, .92, dip=.03); bead_ring(m, (0, .907, .004), .098, 34, .0105, seed, .82, dip=.115); m.ell('tassb', (0, .775, .105), (.012, .016, .01), sil, seg=12, ring=8); m.gem('pen', (0, .748, .106), (.014, .02, .009), glow)
        # tiger skin over one shoulder
        for q in (1, -1): m.sheet('tigs', cross((.1, .94), (-.1, .63), .1, .165, .078, .096, q), 14, 24, .009, tig)
        with m.at(.092, .925, .062, -.4, .5): m.armor('clasp', [(cos(t) * .024, sin(t) * .024) for t in [i / 10 * 2 * pi for i in range(10)]], .01, sil, sil, w=.3, dome=.8); m.gem('cg', (0, 0, .012), (.011, .011, .008), glow)
        m.tube('belt', [(0, .575, 0, .112, .09), (0, .582, 0, .118, .095), (0, .628, 0, .108, .087), (0, .634, 0, .1, .08)], lea, seg=34); m.tube('rope', [(sin(a) * (.12 + .004 * cos(a * 16)), .604 + .006 * sin(a * 16), cos(a) * (.098 + .004 * cos(a * 16)), .008, .008) for a in [i / 90 * 2 * pi for i in range(91)]], A('rope', '#5f7fc4', 'cloth'), seg=7, up=(0, 1, 0), cap=False)
        with m.at(0, .604, .104, -.05): m.armor('buck', [(cos(t) * .036 * (1 + .16 * cos(t * 4)), sin(t) * .034 * (1 + .16 * cos(t * 4))) for t in [i / 24 * 2 * pi for i in range(24)]], .012, sil, sil, w=.22, dome=.7); m.gem('bkg', (0, 0, .017), (.014, .014, .01), glow)
    with m.on('hips'), m.at(-.128, .535, .04, .15, 0, .25): m.tube('damaru', [(0, .032, 0, .027, .027), (0, .03, 0, .029, .029), (0, 0, 0, .009, .009), (0, -.03, 0, .029, .029), (0, -.032, 0, .027, .027)], seed, seg=20); m.tube('dc', [(0, 0, 0, .0125, .0125), (0, .003, 0, .0125, .0125)], sil, seg=14)
    r0 = (.112, .09); tigd = A('tigerd', '#e0892e', 'hair', extra=tiger, ao=.09)
    for n, a0, a1, fo, L in (('tgL', 18, 104, 'L', .25), ('tgB', 96, 184, None, .28), ('tgC', -184, -96, None, .26), ('tgR', -104, -18, 'R', .22)): drape(m, n, 'hips', a0, a1, .59, r0, L, .085, tigd, .24, fo, point=.24, fd=.007, nf=3, th=.009)
    drape(m, 'clF', 'hips', -26, 26, .592, (.106, .084), .36, .06, nav, .2, 'front', point=.12, fd=.007, nf=3, nv=14)
    for s, n in ((1, 'L'), (-1, 'R')):
        with m.on(armW(m, n)):
            limb(m, 'arm', armP, s, [(-.07, .042, .046), (.06, .053, .054), (.24, .052, .052), (.42, .043, .043), (.52, .038, .039), (.62, .042, .042), (.8, .036, .036), (1.02, .028, .029)], sk, seg=22, sub=1); limb(m, 'wrap', armP, s, [(.66, .044, .044), (.67, .047, .047), (.8, .044, .044), (.94, .036, .036), (.95, .032, .032)], A('wrap', '#dfe4ea', 'cloth', extra=stripes(9, '#9fb0c8', .1)), seg=24)
            limb(m, 'band', armP, s, [(.26, .053, .053), (.268, .057, .057), (.31, .056, .056), (.318, .051, .051)], sil, seg=24)
        with m.on('fore' + n): p = armP(m, s, .97); bead_ring(m, p, .036, 13, .0085, seed)
        with m.on('arm' + n): p = armP(m, s, .37); bead_ring(m, p, .053, 17, .0095, seed)
        hand(m, s, .048, skin)
    for s, n in ((1, 'L'), (-1, 'R')):
        with m.on(lambda p, n=n: [('arm' + n, .55), ('chest', .45)]): m.ell('delt', (s * .137, .888, 0), (.056, .044, .054), sk, seg=26, ring=18)
    shawl2 = A('shawl2', NV, 'cloth', trim=('#8fb4ff', 'silk', .1, .06, 'lrb'), ao=.08)
    for s in (1, -1): ribbon(m, 'shw' + str(s), 'chest', [(s * (.05 + i * .03), .915 - i * .062, -.09 - i * .04) for i in range(8)], .1, shawl2, stiff=.05, grav=1.5)
    for s, n in ((1, 'L'), (-1, 'R')):
        with m.on(legW(m, n)):
            limb(m, 'dhoti', legP, s, [(-.13, .056, .076), (0, .07, .08), (.16, .078, .083), (.34, .08, .083), (.48, .07, .072), (.56, .052, .054), (.585, .045, .047)], nav, seg=38, sub=1, shape=gather(8, .06, s)); limb(m, 'calf', legP, s, [(.54, .043, .045), (.68, .045, .049), (.85, .034, .038), (1.04, .03, .036)], sk, seg=22, sub=1); limb(m, 'lwrap', legP, s, [(.72, .049, .053), (.73, .051, .055), (.96, .037, .042), (.98, .033, .038)], m.mats['wrap'], seg=24); limb(m, 'tie', legP, s, [(.565, .053, .055), (.572, .057, .059), (.6, .056, .058), (.607, .05, .052)], m.mats['rope'], seg=24)
        def paduka(x, y, w, L):
            for q in (1, -1): m.tube('thong', [(*p, .009, .007) for p in catmull([(x + q * w * .98, y * .3, L * .16), (x + q * w * .74, y * .78 + .006, L * .34), (x + q * .004, y * .64 + .006, L * .64)], 10)], lea, seg=8, up=(0, 1, 0))
            m.ell('knob', (x, y * .72 + .008, L * .64), (.012, .012, .012), sil, seg=12, ring=8)
        boot(m, s, .045, .108, sk, A('sole', '#5a3a26', 'leather'), sole_h=.022, sandal=paduka)
    return m

def simha():
    """royal guard of Vijayanagara: tall brocade cap, moustache, gold lion armour, red cloak"""
    m = Model('simha'); skin = '#b97a50'; A = lambda n, *a, **k: m.mat(n, *a, **k); MR, GO, CR, TL = '#8c1526', '#dfa22c', '#f4ead4', '#12606a'
    rig(m, dict(hip=.56, neck=.94, sh=.878, shx=.182, ua=.162, fa=.156, out=.046, lx=.086, th=.238, sn=.226, hand=.057)); R, HC = .204, 1.135
    sk = A('skin', skin, 'skin'); gold = A('gold', GO, 'gold'); eng = A('eng', GO, 'gold', extra=engraved); mar = A('maroon', MR, 'silk', extra=buti(nu=12, nv=9)); steel = A('steel', '#a9b2bd', 'steel'); lea = A('leather', '#3c2620', 'leather'); ruby = A('ruby', '#e02a3c', 'gem', glow=.15); emer = A('emer', '#1aa06a', 'gem', glow=.1); hair = A('hair', None, 'hair', extra=streaks, ao=.05); mail = A('mail', '#7d858f', 'steel', extra=scales)
    with m.at(0, HC, .018, 0, 0, 0, R):
        face(m, R, .17, dict(skin=skin, w=1.03, jp=2.5, cheek=.04, chin=.065, nose=.08, brow=.03)); H = ['#120e0d', '#2a201c', '#6d5648', '#1a1412']; it = []
        for az in (100, -100, 122, -122, 146, -146, 168, -168): it.append(lock(az, 22, -58, .26, H, flare=.1, th=.55, lift=.08))
        for s in (1, -1): it.append(lock(s * 84, 24, -34, .1, H, th=.6, lift=.05))
        m.strands('hair', it, hair, voxel=.0046, tris=3600, weight=lambda p: [('head', 1)], solid=[cap('#17110f', 1.045)], relax=3)
        st = []  # moustache with turned-up ends, and short beard on the jaw
        for s in (1, -1):
            for dy, w in ((0, .085), (-.045, .07)): st.append(([(s * .02, -.43 + dy, 1.0), (s * .2, -.47 + dy, .97), (s * .4, -.45 + dy, .87), (s * .56, -.31 + dy, .82), (s * .6, -.17 + dy, .82)], w, .7, H, lambda p: V((p.x * .3, 0, 1)).normalized(), dict(w0=.75, p=2.6)))
        m.strands('stache', st, hair, voxel=.0034, tris=1100, weight=lambda p: [('head', 1)], relax=2)
        with m.on('head'):
            capm = A('capm', MR, 'silk', extra=buti(nu=11, nv=7, r=.2)); m.tube('kull', [(0, .4, -.05, 1.1, 1.1), (0, .56, -.06, 1.12, 1.13), (0, .8, -.08, 1.05, 1.06), (0, 1.12, -.12, .88, .9), (0, 1.5, -.18, .64, .66), (0, 1.8, -.24, .4, .42), (0, 1.93, -.27, .18, .2)], capm, seg=40, sub=1)
            for ph in range(3): m.tube('roll', [(sin(a) * (1.13 + .03 * cos(a * 7 + ph * 2.09)), .47 + .085 * sin(a * 7 + ph * 2.09) + .06 * cos(a), cos(a) * (1.13 + .03 * cos(a * 7 + ph * 2.09)) - .05, .09, .09) for a in [i / 84 * 2 * pi for i in range(85)]], A('roll', TL, 'silk') if ph else eng, seg=9, up=(0, 1, 0), cap=False)
            with m.at(0, .82, 1.0, -.34): m.armor('front', [(0, .34), (.13, .16), (.2, -.04), (.1, -.18), (0, -.24), (-.1, -.18), (-.2, -.04), (-.13, .16)], .06, eng, gold, w=.2, dome=.9); m.gem('fg', (0, -.02, .1), (.07, .095, .05), ruby)
            m.ell('knob', (0, 1.99, -.28), (.1, .11, .1), gold, seg=16, ring=12); m.tube('ringk', [(sin(a) * .22, 1.83, cos(a) * .23 - .25, .035, .035) for a in [i / 24 * 2 * pi for i in range(25)]], gold, seg=8, up=(0, 1, 0), cap=False)
            m.strands('plume', [([(.12, 1.0, .82), (.16, 1.4, .8), (.12, 1.78, .66), (-.02, 2.05, .4)], .12, .35, ['#f4ead4', '#ffffff', None, '#e9eef0'], lambda p: V((0, 0, 1)), dict(p=3))], hair, voxel=.004, tris=300, weight=lambda p: [('head', 1)])
            for s in (1, -1): m.ell('ear', (s * 1.06, -.42, -.02), (.05, .065, .065), gold, seg=14, ring=10)
    with m.on(bodyW(m)):
        m.tube('torso', [(0, .53, 0, .134, .106), (0, .6, 0, .13, .104), (0, .68, 0, .138, .106), (0, .78, 0, .166, .118), (0, .855, 0, .176, .116), (0, .905, -.004, .146, .1), (0, .94, -.006, .08, .07)], mail, seg=36, sub=1); m.tube('neck', [(0, .9, -.002, .064, .06), (0, .965, 0, .06, .056), (0, 1.02, 0, .06, .056)], sk, seg=20)
        m.tube('gorget', [(0, .885, -.004, .112, .09), (0, .892, -.004, .118, .094), (0, .945, -.004, .086, .076), (0, .952, -.004, .08, .07)], eng, seg=34)
        z = lambda x, k: k * math.sqrt(max(.05, 1 - (x / .2) ** 2))
        with m.at(0, .8, .105): m.armor('plate', [(-.13, .07), (-.06, .092), (0, .08), (.06, .092), (.13, .07), (.138, -.01), (.108, -.082), (.05, -.112), (0, -.122), (-.05, -.112), (-.108, -.082), (-.138, -.01)], .024, A('plate', MR, 'lacquer'), gold, w=.12, dome=.7, bend=lambda x, y, zz: (x, y, zz - x * x * 2.3))
        with m.at(0, .806, .134):  # the lion
            mane = [(sin(i / 28 * 2 * pi) * (.066 if i % 2 else .05), cos(i / 28 * 2 * pi) * (.068 if i % 2 else .052)) for i in range(28)]; m.armor('mane', [(x * 1.12, y * 1.12) for x, y in mane], .022, gold, dome=.5); m.ell('lface', (0, -.002, .022), (.034, .038, .02), gold, seg=22, ring=16); m.ell('muz', (0, -.018, .038), (.018, .014, .013), gold, seg=16, ring=12); m.ell('nose', (0, -.009, .05), (.007, .005, .005), lea, seg=10, ring=8)
            for s in (1, -1): m.ell('learw', (s * .03, .03, .016), (.011, .012, .008), gold, seg=12, ring=8); m.gem('leye', (s * .014, .008, .039), (.006, .005, .004), ruby)
        for s in (1, -1):
            with m.at(s * .05, .665, z(.05, .11), -.04, s * .36): m.armor('belly', [(s * x, y) for x, y in ((-.046, .034), (.044, .038), (.054, 0), (.04, -.036), (-.044, -.04))], .015, eng, gold, w=.14, dome=.6)
        sash = A('sash', TL, 'silk', trim=(GO, 'gold', .16, .001, 'lr')); m.tube('belt', [(0, .562, 0, .14, .112), (0, .57, 0, .148, .119), (0, .628, 0, .143, .115), (0, .636, 0, .134, .107)], sash, seg=38, shape=lambda t, v: 1 + .012 * cos(v * 16 + 2 * sin(t * 2)))
        for y in (.573, .625): m.tube('bline', [(sin(t) * .149, y, cos(t) * .12, .005, .005) for t in [i / 40 * 2 * pi for i in range(41)]], gold, seg=7, up=(0, 1, 0), cap=False)
        with m.at(0, .6, .122): m.armor('buckle', [(cos(t) * .046, sin(t) * .04) for t in [i / 18 * 2 * pi for i in range(18)]], .016, eng, gold, w=.2, dome=.6); m.gem('bkg', (0, 0, .024), (.017, .017, .012), emer)
        bead_ring(m, (0, .895, .0), .135, 30, .0085, A('pearl', '#fff4e0', 'gem'), .82, dip=.05)
    r0 = (.142, .114); dh = A('dhoti', CR, 'silk', trim=(MR, 'silk', .06, .1), extra=stripes(14, '#e6d3a8', .1), ao=.09); tas = A('tas', MR, 'silk', trim=(GO, 'gold', .07, .1), extra=buti(nu=4, nv=5))
    for n, a0, a1, fo in (('dhL', 10, 104, 'L'), ('dhB', 96, 184, None), ('dhC', -184, -96, None), ('dhR', -104, -10, 'R')): drape(m, n, 'hips', a0, a1, .575, r0, .27, .1, dh, .2, fo, fd=.012, nf=4, point=.08)
    for s in (1, -1): d = 'L' if s > 0 else 'R'; q = (40, 100) if s > 0 else (-100, -40); drape(m, f'ts{d}', 'hips', *q, .585, (.152, .124), .19, .095, tas, .34, d, point=.2, nf=1, fd=.002, th=.012)
    drape(m, 'patk', 'hips', -19, 19, .58, (.15, .122), .33, .05, A('patk', TL, 'silk', trim=(GO, 'gold', .1, .09), extra=buti(nu=3, nv=9)), .22, 'front', point=.14, nf=1, fd=.003, nv=14)
    cl = A('cloak', MR, 'cloth', trim=(GO, 'gold', .05, .045), ao=.09)
    m.chain('cloak', 'chest', [(0, .915 - i * .1, -.105 - .022 * i) for i in range(7)], stiff=.06, grav=2.1, drag=.14); m.sheet('cloak_c', lambda u, v: ((u - .5) * lerp(.27, .5, v ** .8), .925 - v * .62, -.098 - .13 * v + (sin(u * 19) * .013 + .02 * cos((u - .5) * pi)) * smooth(0, .4, v) - .03 * (1 - abs(u - .5) * 2)), 26, 24, .007, cl, weight=m.along('cloak'))
    for s in (1, -1):
        with m.on('chest'), m.at(s * .118, .915, -.02): m.ell('clp', (0, 0, .04), (.026, .026, .014), gold, seg=18, ring=12); m.gem('clg', (0, 0, .055), (.012, .012, .008), ruby)
    for s, n in ((1, 'L'), (-1, 'R')):
        with m.on(armW(m, n)):
            limb(m, 'arm', armP, s, [(-.07, .046, .052), (.06, .061, .063), (.24, .062, .062), (.42, .052, .052), (.52, .046, .047), (.62, .05, .05), (.8, .042, .042), (1.03, .033, .034)], sk, seg=24, sub=1); limb(m, 'slv', armP, s, [(-.06, .055, .06), (.05, .068, .07), (.2, .068, .069), (.32, .061, .062), (.335, .055, .056)], mar, seg=28, sub=1); limb(m, 'sb', armP, s, [(.3, .0615, .0625), (.306, .066, .067), (.345, .064, .065), (.352, .057, .058)], gold, seg=26)
            limb(m, 'vam', armP, s, [(.6, .053, .053), (.61, .06, .06), (.75, .056, .056), (.93, .045, .045), (.94, .04, .04)], eng, seg=26)
            for a, b, q in ((.6, .64, .063), (.905, .945, .049)): limb(m, 'vr', armP, s, [(a, q - .006, q - .006), (a + .006, q, q), (b - .006, q - .001, q - .001), (b, q - .006, q - .006)], gold, seg=26)
        p = armP(m, s, .77)
        with m.on('fore' + n), m.at(p[0] + s * .054, p[1], .004, 0, s * pi / 2): m.gem('vg', (0, 0, 0), (.013, .02, .009), emer)
        with m.on(lambda p, n=n: [('arm' + n, .75), ('chest', .25)]):
            for k in (3, 2, 1, 0): lame(m, 'lame', (s * .186, .868, 0), 2.7, .02 + k * .34, .5 + k * .36, (.092 + (3 - k) * .004, .08, .096), eng if k % 2 == 0 else A('lamr', MR, 'lacquer', trim=(GO, 'gold', .05, .2)), .01, s=s)
            with m.at(s * .225, .94, 0, 0, 0, s * -.55): m.ell('boss', (0, 0, 0), (.026, .015, .026), gold, seg=18, ring=12)
        hand(m, s, .052, skin)
    for s, n in ((1, 'L'), (-1, 'R')):
        with m.on(legW(m, n)):
            limb(m, 'trs', legP, s, [(-.13, .066, .088), (0, .082, .092), (.18, .086, .09), (.36, .084, .086), (.5, .07, .072), (.56, .058, .06), (.58, .052, .054)], A('trs', CR, 'silk', extra=stripes(22, '#e2cf9e', .12)), seg=36, sub=1, shape=gather(7, .05, s)); limb(m, 'greave', legP, s, [(.55, .056, .058), (.56, .063, .066), (.68, .062, .067), (.85, .05, .056), (.98, .047, .055), (1.0, .043, .05)], steel, seg=24)
            for a, b, r1 in ((.555, .595, .068), (.94, .985, .053)): limb(m, 'gt', legP, s, [(a, r1 - .006, r1 - .003), (a + .006, r1, r1 + .004), (b - .006, r1 - .001, r1 + .003), (b, r1 - .007, r1 - .003)], gold, seg=24)
        a, b = legP(m, s, .5), legP(m, s, .76)
        with m.on('shin' + n):
            with m.at(a[0], a[1], .078, -.1): m.armor('knee', [(cos(t) * .048, sin(t) * .052) for t in [i / 14 * 2 * pi for i in range(14)]], .018, eng, gold, w=.18, dome=1.1, bend=lambda x, y, z: (x, y, z - x * x * 8))
            with m.at(b[0], b[1], .058, .06): m.armor('sh', [(-.032, .07), (0, .084), (.032, .07), (.034, 0), (.022, -.06), (0, -.078), (-.022, -.06), (-.034, 0)], .013, eng, gold, w=.16, dome=.6, ridge=.7, bend=lambda x, y, z: (x, y, z - x * x * 9))
        def moj(x, y, w, L): m.tube('curl', [(*p, q, q) for p, q in zip(catmull([(x, y * .3, L * .72), (x, y * .45, L * .94), (x, y * .95, L * 1.02), (x, y * 1.12, L * .86)], 8), (.022, .019, .017, .014, .012, .01, .008, .006, .005))], gold, seg=9, up=(1, 0, 0))
        boot(m, s, .053, .125, A('shoe', MR, 'leather', extra=filigree(scale=20., th=.03)), A('sole', '#3a2219', 'leather'), sole_h=.016, sandal=moj)
    return m


def pulakeshi():
    """Chalukya emperor of Badami: tall gold crown, bare chest with royal jewels, purple silk, the boar Varaha on the belt"""
    m = Model('pulakeshi'); skin = '#a5683f'; A = lambda n, *a, **k: m.mat(n, *a, **k); PU, GO, CR = '#5a2496', '#e0a42c', '#f3e6c8'
    rig(m, dict(hip=.56, neck=.94, sh=.878, shx=.178, ua=.162, fa=.156, out=.044, lx=.08, th=.238, sn=.226, hand=.057)); R, HC = .206, 1.14
    sk = A('skin', skin, 'skin'); gold = A('gold', GO, 'gold'); eng = A('eng', GO, 'gold', extra=engraved); lea = A('leather', '#3c2620', 'leather'); ruby = A('ruby', '#e02a3c', 'gem', glow=.2); sap = A('sapph', '#7a4dff', 'gem', glow=.3); pearl = A('pearl', '#fff4e0', 'gem'); hair = A('hair', None, 'hair', extra=streaks, ao=.05); pur = A('purple', PU, 'silk', trim=(GO, 'gold', .1, .09), extra=buti(nu=5, nv=6))
    with m.at(0, HC, .018, 0, 0, 0, R):
        face(m, R, .17, dict(skin=skin, w=1.02, jp=2.4, cheek=.035, chin=.065, nose=.08, brow=.03)); H = ['#0f0c0d', '#251d1c', '#5e4a42', '#171212']; it = []
        for az in (92, -92, 108, -108, 126, -126, 146, -146, 166, -166, 180): it.append(lock(az, 24, -78, .2, H, flare=.2, up=-.3, th=.62, lift=.09))
        for s in (1, -1): it.append(lock(s * 82, 24, -44, .09, H, th=.7, lift=.05))
        m.strands('hair', it, hair, voxel=.0046, tris=4600, weight=lambda p: [('head', 1)], solid=[cap('#141011', 1.045)], relax=3); st = []
        for s in (1, -1):
            for dy, w in ((0, .09), (-.05, .075)): st.append(([(s * .02, -.42 + dy, 1.0), (s * .2, -.47 + dy, .98), (s * .42, -.44 + dy, .88), (s * .55, -.36 + dy, .82), (s * .62, -.24 + dy, .8)], w, .7, H, lambda p: V((p.x * .3, 0, 1)).normalized(), dict(w0=.8, p=2.6)))
        m.strands('stache', st, hair, voxel=.0034, tris=1300, weight=lambda p: [('head', 1)], relax=2)
        with m.on('head'):  # kirita: the tall crown of the emperor
            m.tube('kirita', [(0, .36, -.05, 1.08, 1.08), (0, .42, -.05, 1.13, 1.13), (0, .62, -.06, 1.13, 1.13), (0, .68, -.07, 1.04, 1.04), (0, .98, -.11, .94, .95), (0, 1.34, -.15, .78, .79), (0, 1.7, -.19, .58, .59), (0, 1.95, -.22, .37, .38), (0, 2.06, -.235, .16, .17)], eng, seg=44, sub=1)
            ring = lambda y, z, r, th, mat: m.tube('kr', [(sin(a) * r, y, cos(a) * r + z, th, th) for a in [i / 60 * 2 * pi for i in range(61)]], mat, seg=9, up=(0, 1, 0), cap=False)
            for y, z, r, th in ((.42, -.05, 1.13, .05), (.63, -.06, 1.12, .045), (1.0, -.112, .945, .05), (1.36, -.152, .78, .045), (1.72, -.192, .575, .04)): ring(y, z, r, th, gold)
            for y, z, r, n, q in ((.525, -.055, 1.16, 22, .05), (1.18, -.132, .88, 18, .055), (1.54, -.172, .7, 14, .05)): bead_ring(m, (0, y, z), r, n, q, pearl if y < .6 else sap)
            for a, w in ((0, 1.35), (62, .85), (-62, .85), (124, .75), (-124, .75), (180, .85)):
                t = rad(a)
                with m.at(sin(t) * 1.1, .84, cos(t) * 1.1 - .07, -.12 * cos(t), t, .12 * sin(t), w): m.armor('leaf', [(0, .52), (.1, .3), (.2, .12), (.21, -.06), (.12, -.2), (0, -.25), (-.12, -.2), (-.21, -.06), (-.2, .12), (-.1, .3)], .06, gold, eng, w=.2, dome=.9); m.gem('lg', (0, .0, .1), (.07, .1, .05), ruby if a % 124 == 0 else sap)
            m.ell('kalasha', (0, 2.1, -.24), (.15, .11, .15), gold, seg=20, ring=14); m.ell('bud', (0, 2.23, -.25), (.08, .12, .08), ruby, seg=14, ring=10)
            for s in (1, -1): m.tube('makara', [(s * 1.08, -.44 + cos(a) * .13, sin(a) * .13 - .02, .045, .045) for a in [i / 20 * 2 * pi for i in range(21)]], gold, seg=9, up=(1, 0, 0), cap=False); m.gem('mg', (s * 1.1, -.62, -.02), (.05, .08, .05), ruby)
    with m.on(bodyW(m)):
        m.tube('torso', [(0, .535, 0, .13, .102), (0, .59, 0, .122, .095), (0, .66, 0, .124, .094), (0, .745, 0, .152, .106), (0, .815, 0, .17, .109), (0, .868, -.002, .146, .096), (0, .91, -.004, .086, .072)], sk, seg=36, sub=1, shape=lambda t, v: 1 + .022 * smooth(.35, .6, v) * smooth(.95, .8, v) * (cos(t * 2) + .4 * abs(cos(t))) - .01 * cos(t * 4))
        for s in (1, -1):
            with m.at(s * .062, .812, .084, -.1, s * .4): m.ell('pec', (0, 0, 0), (.074, .048, .02), sk, seg=20, ring=14)
            for y in (.72, .675, .635): m.ell('ab', (s * .027, y, .084), (.031, .024, .011), sk, seg=14, ring=10)
            m.ell('trap', (s * .09, .89, -.012), (.09, .038, .058), sk, seg=22, ring=14)
        m.tube('neck', [(0, .885, -.002, .064, .06), (0, .955, 0, .059, .056), (0, 1.02, 0, .06, .056)], sk, seg=20)
        m.tube('kanthi', [(0, .868, .004, .134, .1), (0, .874, .004, .141, .106), (0, .905, .002, .114, .092), (0, .935, 0, .078, .07), (0, .94, 0, .072, .064)], eng, seg=38); bead_ring(m, (0, .872, .006), .141, 34, .0088, pearl, .77, dip=.012)
        for i in range(9): a = rad(-64 + i * 16); m.gem('kg', (sin(a) * .128, .893, cos(a) * .099 + .006), (.009, .012, .007), ruby if i % 2 else sap)
        bead_ring(m, (0, .872, .018), .125, 40, .0105, gold, .84, dip=.115); bead_ring(m, (0, .872, .022), .135, 48, .009, pearl, .82, dip=.185)
        with m.at(0, .752, .122, -.12): m.armor('pendant', [(0, .04), (.03, .018), (.034, -.012), (0, -.046), (-.034, -.012), (-.03, .018)], .014, gold, eng, w=.24, dome=.8); m.gem('pdg', (0, 0, .02), (.014, .018, .01), ruby)
        m.sheet('thread', cross((.115, .915), (-.115, .6), .012, .19, .092, .11, 1, .012), 3, 26, .005, A('thread', CR, 'silk')); m.sheet('thread2', cross((.115, .915), (-.115, .6), .012, .19, .092, .11, -1, .012), 3, 26, .005, m.mats['thread'])
        m.tube('belt', [(0, .548, 0, .135, .107), (0, .555, 0, .144, .115), (0, .618, 0, .137, .108), (0, .626, 0, .127, .1)], eng, seg=40)
        for y, r in ((.556, .147), (.616, .14)): m.tube('bline', [(sin(t) * r, y, cos(t) * r * .8, .0065, .0065) for t in [i / 44 * 2 * pi for i in range(45)]], gold, seg=8, up=(0, 1, 0), cap=False)
        bead_ring(m, (0, .586, 0), .143, 26, .008, ruby, .8)
        with m.at(0, .588, .122):  # Varaha, the boar of the Chalukyas
            m.armor('disc', [(cos(t) * .054, sin(t) * .05) for t in [i / 22 * 2 * pi for i in range(22)]], .018, pur, gold, w=.2, dome=.6); m.ell('bface', (0, .004, .024), (.026, .03, .016), gold, seg=20, ring=14); m.ell('snout', (0, -.012, .04), (.014, .012, .014), gold, seg=16, ring=12)
            for s in (1, -1): m.ell('bear', (s * .025, .032, .02), (.008, .014, .006), gold, seg=10, ring=8); m.gem('beye', (s * .011, .012, .038), (.004, .004, .003), ruby); m.tube('tusk', [(s * .012, -.016, .042, .004, .004), (s * .022, -.016, .046, .0036, .0036), (s * .027, -.002, .046, .001, .001)], pearl, seg=8)
    r0 = (.138, .11); dh = A('dhoti', PU, 'silk', trim=(GO, 'gold', .05, .13), extra=buti(nu=4, nv=5), ao=.09)
    for n, a0, a1, fo in (('dhL', 12, 104, 'L'), ('dhB', 96, 184, None), ('dhC', -184, -96, None), ('dhR', -104, -12, 'R')): drape(m, n, 'hips', a0, a1, .59, (.143, .114), .27, .085, dh, .2, fo, fd=.011, nf=4, point=.12)
    drape(m, 'patk', 'hips', -21, 21, .575, (.143, .115), .36, .05, A('patk', '#c2571a', 'silk', trim=(GO, 'gold', .1, .09), extra=buti(nu=3, nv=9)), .22, 'front', point=.2, nf=2, fd=.005, nv=14)
    for s, n in ((1, 'L'), (-1, 'R')): tassel(m, f'tas{n}', 'hips', [(s * .075, .56 - i * .05, .108 + i * .008) for i in range(5)], .0055, gold, ruby, A('tsl', '#c2571a', 'silk'))
    for s, n in ((1, 'L'), (-1, 'R')):
        with m.on(armW(m, n)):
            limb(m, 'arm', armP, s, [(-.07, .05, .055), (.06, .066, .066), (.24, .064, .064), (.42, .052, .052), (.52, .046, .047), (.62, .051, .051), (.8, .043, .043), (1.03, .033, .034)], sk, seg=24, sub=1)
            for a, b, q in ((.25, .36, .069), (.72, .94, .0525)): limb(m, 'key', armP, s, [(a, q - .008, q - .008), (a + .008, q, q), (b - .008, q - (.006 if a > .5 else 0), q - (.006 if a > .5 else 0)), (b, q - .014, q - .014)], eng, seg=28)
        with m.on('arm' + n):
            for a, r in ((.25, .068), (.36, .066)): bangles(m, s, (a,), r, gold, .006)
        with m.on('fore' + n): bangles(m, s, (.71, .95), .05, gold, .006)
        p = armP(m, s, .3)
        with m.on('arm' + n), m.at(p[0] + s * .07, p[1] + .012, .0, 0, s * pi / 2): m.armor('kleaf', [(0, .06), (.024, .02), (.03, -.012), (0, -.034), (-.03, -.012), (-.024, .02)], .013, gold, eng, w=.2, dome=.9); m.gem('kgem', (0, 0, .018), (.011, .016, .009), ruby)
        with m.on(lambda p, n=n: [('arm' + n, .55), ('chest', .45)]): m.ell('delt', (s * .162, .872, 0), (.066, .05, .062), sk, seg=26, ring=18)
        hand(m, s, .052, skin)
    shw = A('shawl', '#c2571a', 'silk', trim=(GO, 'gold', .1, .06, 'lrb'), ao=.08)
    for s in (1, -1): ribbon(m, 'shw' + str(s), 'chest', [(s * (.08 + i * .03), .905 - i * .068, -.1 - i * .035) for i in range(9)], .125, shw, stiff=.05, grav=1.7)
    with m.on('chest'): m.sheet('shawlb', lambda u, v: (lerp(-.125, .125, u), .915 - .05 * v - .035 * sin(u * pi), -.1 - .012 * sin(u * pi)), 18, 3, .01, shw)
    for s, n in ((1, 'L'), (-1, 'R')):
        with m.on(legW(m, n)):
            limb(m, 'trs', legP, s, [(-.13, .064, .086), (0, .08, .09), (.18, .086, .09), (.36, .085, .087), (.5, .074, .076), (.6, .06, .062), (.64, .05, .052)], A('trs', CR, 'silk', extra=stripes(20, '#d9b75c', .1)), seg=36, sub=1, shape=gather(7, .06, s)); limb(m, 'calf', legP, s, [(.54, .046, .048), (.68, .049, .053), (.85, .038, .042), (1.04, .033, .039)], sk, seg=22, sub=1)
            limb(m, 'tie', legP, s, [(.615, .056, .058), (.622, .06, .062), (.65, .057, .059), (.657, .05, .052)], gold, seg=24); limb(m, 'ank', legP, s, [(.86, .042, .046), (.867, .048, .052), (.96, .043, .05), (.967, .037, .044)], eng, seg=24)
        def paduka(x, y, w, L):
            for q in (1, -1): m.tube('thong', [(*p, .012, .008) for p in catmull([(x + q * w * .98, y * .3, L * .16), (x + q * w * .74, y * .78 + .006, L * .34), (x + q * .004, y * .64 + .006, L * .64)], 10)], gold, seg=8, up=(0, 1, 0))
            m.gem('pg', (x, y * .8 + .01, L * .6), (.014, .012, .014), ruby)
        boot(m, s, .049, .118, sk, A('sole', '#5a2b1a', 'leather'), sole_h=.02, sandal=paduka)
    return m


if __name__ == '__main__':
    a = sys.argv[sys.argv.index('--') + 1:]; mk = globals()[a[0]]; mo = mk()
    if len(a) > 2 and a[1] == 'preview': mo.preview(a[2], [(0, .8, 4.2, .74, 80), (40, .85, 4.2, .74, 80), (180, .8, 4.2, .74, 80), (12, 1.05, 2.0, 1.0, 85)], (420, 560), 8); print('TRIS', sum(sum(len(p.vertices) - 2 for p in o.data.polygons) for o in mo.parts))
    else: mo.finish(int(a[1]) if len(a) > 1 else 2048)
