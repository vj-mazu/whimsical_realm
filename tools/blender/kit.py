"""Modelling kit for the Whimsical Realm characters. Runs inside Blender.
Shapes are written in game space (x = character's left, y = up, z = forward) and converted to Blender space.
Every part is weighted to bones by position, painted by a node material, and finally baked into one texture set."""
import bpy, bmesh, math, os, json, sys
from mathutils import Vector as V, Matrix, Euler, Color, kdtree
from contextlib import contextmanager
sin, cos, pi, rad = math.sin, math.cos, math.pi, math.radians
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
def clamp(x, a=0., b=1.): return min(b, max(a, x))
def lerp(a, b, t): return a + (b - a) * t
def smooth(a, b, x): x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x)
def g2b(p): return V((p[0], -p[2], p[1]))
def b2g(p): return V((p[0], p[2], -p[1]))
def lin(h):
    if not isinstance(h, str): return tuple(h[:3])
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c)
def mixc(a, b, t): a, b = lin(a), lin(b); return tuple(lerp(x, y, clamp(t)) for x, y in zip(a, b))
def catmull(pts, n):
    P = [V(p) for p in pts]; P = [P[0] * 2 - P[1]] + P + [P[-1] * 2 - P[-2]]; out = []; m = len(P) - 3
    for i in range(n + 1):
        t = i / n * m; k = min(m - 1, int(t)); f = t - k; a, b, c, d = P[k:k + 4]
        out.append(.5 * ((2 * b) + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3))
    return out

# ------------------------------------------------------------------ node expressions
class S:
    """a node socket you can do arithmetic with"""
    def __init__(s, g, k): s.g, s.k = g, k
    def __add__(s, o): return s.g.m('ADD', s, o)
    __radd__ = __add__
    def __mul__(s, o): return s.g.m('MULTIPLY', s, o)
    __rmul__ = __mul__
    def __sub__(s, o): return s.g.m('SUBTRACT', s, o)
    def __rsub__(s, o): return s.g.m('SUBTRACT', o, s)
    def __truediv__(s, o): return s.g.m('DIVIDE', s, o)
    def __pow__(s, o): return s.g.m('POWER', s, o)
    def __lt__(s, o): return s.g.m('LESS_THAN', s, o)
    def __gt__(s, o): return s.g.m('GREATER_THAN', s, o)
    def abs(s): return s.g.m('ABSOLUTE', s)
    def fract(s): return s.g.m('FRACT', s)
    def sin(s): return s.g.m('SINE', s)
    def max(s, o): return s.g.m('MAXIMUM', s, o)
    def min(s, o): return s.g.m('MINIMUM', s, o)
    def ss(s, a, b): return s.g.ss(a, b, s)
class Graph:
    def __init__(g, name):
        g.mat = bpy.data.materials.new(name); g.mat.use_nodes = True; g.t = g.mat.node_tree; g.t.nodes.clear(); g.cache = {}
    def n(g, kind, **kw):
        n = g.t.nodes.new('ShaderNode' + kind)
        for k, v in kw.items(): setattr(n, k, v)
        return n
    def put(g, sock, v):
        if isinstance(v, S): g.t.links.new(v.k, sock)
        elif sock.type in ('RGBA',): sock.default_value = (*lin(v), 1)
        elif sock.type == 'VECTOR' and not isinstance(v, (int, float)): sock.default_value = v
        else: sock.default_value = v
    def m(g, op, a, b=None):
        n = g.n('Math', operation=op); g.put(n.inputs[0], a)
        if b is not None: g.put(n.inputs[1], b)
        return S(g, n.outputs[0])
    def ss(g, a, b, x):
        flip = a > b; n = g.n('MapRange', interpolation_type='SMOOTHSTEP'); g.put(n.inputs[0], x); n.inputs[1].default_value = min(a, b); n.inputs[2].default_value = max(a, b); n.inputs[3].default_value = 1 if flip else 0; n.inputs[4].default_value = 0 if flip else 1; return S(g, n.outputs[0])
    def mix(g, a, b, t):
        n = g.n('Mix', data_type='RGBA'); g.put(n.inputs[0], t); g.put(n.inputs[6], a); g.put(n.inputs[7], b); return S(g, n.outputs[2])
    def mul(g, a, k):
        n = g.n('VectorMath', operation='SCALE'); g.t.links.new(a.k, n.inputs[0]) if isinstance(a, S) else setattr(n.inputs[0], 'default_value', lin(a)); g.put(n.inputs[3], k); return S(g, n.outputs[0])
    def once(g, key, fn):
        if key not in g.cache: g.cache[key] = fn()
        return g.cache[key]
    @property
    def pos(g): return g.once('pos', lambda: S(g, g.n('NewGeometry').outputs['Position']))
    def xyz(g, v): n = g.n('SeparateXYZ'); g.t.links.new(v.k, n.inputs[0]); return [S(g, o) for o in n.outputs]
    def vec(g, x, y, z=0.): n = g.n('CombineXYZ'); [g.put(i, v) for i, v in zip(n.inputs, (x, y, z))]; return S(g, n.outputs[0])
    def sc(g, v, s):
        n = g.n('VectorMath', operation='MULTIPLY'); g.t.links.new(v.k, n.inputs[0]); n.inputs[1].default_value = s if hasattr(s, '__len__') else (s, s, s); return S(g, n.outputs[0])
    def uv(g): return g.once('uv', lambda: g.xyz(S(g, g.n('UVMap', uv_map='P').outputs[0]))[:2])
    def attr(g, name): n = g.n('Attribute', attribute_name=name); return S(g, n.outputs['Color'])
    def noise(g, v, scale, detail=3., rough=.55, dist=0.): n = g.n('TexNoise'); g.put(n.inputs['Vector'], v); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = detail; n.inputs['Roughness'].default_value = rough; n.inputs['Distortion'].default_value = dist; return S(g, n.outputs[0])
    def cracks(g, v, scale):
        n = g.n('TexVoronoi', feature='DISTANCE_TO_EDGE'); w = g.n('VectorMath', operation='ADD'); g.t.links.new(v.k, w.inputs[0]); q = g.n('TexNoise'); g.t.links.new(v.k, q.inputs['Vector']); q.inputs['Scale'].default_value = scale * 1.6; o = g.n('VectorMath', operation='SCALE'); g.t.links.new(q.outputs[1], o.inputs[0]); o.inputs[3].default_value = .55 / scale; g.t.links.new(o.outputs[0], w.inputs[1]); g.t.links.new(w.outputs[0], n.inputs['Vector']); n.inputs['Scale'].default_value = scale; c = g.n('TexVoronoi', feature='F1'); g.t.links.new(w.outputs[0], c.inputs['Vector']); c.inputs['Scale'].default_value = scale; return S(g, n.outputs[0]), g.xyz(S(g, c.outputs[1]))[0]
    def edge(g, r=.006):
        """1 on convex or concave edges narrower than r"""
        def f():
            b = g.n('Bevel', samples=6); b.inputs[0].default_value = r; n = g.n('NewGeometry'); d = g.n('VectorMath', operation='DOT_PRODUCT'); g.t.links.new(b.outputs[0], d.inputs[0]); g.t.links.new(n.outputs['Normal'], d.inputs[1]); return S(g, d.outputs['Value'])
        return g.once(('edge', r), f)
    def ao(g, d=.12):
        def f(): n = g.n('AmbientOcclusion', samples=12); n.inputs['Distance'].default_value = d; return S(g, n.outputs['AO'])
        return g.once(('ao', d), f)
    def up(g): return g.once('up', lambda: g.xyz(S(g, g.n('NewGeometry').outputs['Normal']))[2])

class Mat:
    """surface recipe: colour, roughness, metal, glow, height. `trim` paints a crisp border from the P uv map"""
    def __init__(s, name, col, kind='cloth', trim=None, extra=None, glow=0., rough=None, bump=1., ao=.12):
        g = s.g = Graph(name); s.mat = g.mat; p = g.pos; base = dict(cloth=(.82, 0), silk=(.5, 0), skin=(.55, 0), hair=(.4, 0), steel=(.34, .85), dark=(.42, .6), gold=(.27, .95), leather=(.58, 0), stone=(.62, .25), glow=(.35, 0), gem=(.12, 0), lacquer=(.28, .15))[kind]; R, M = base; R = rough if rough is not None else R
        c = g.attr('Col') if col is None else g.mix(col, col, 0.); H = 0.; r = R; gl = glow
        big, fine = g.noise(p, 9.), g.noise(p, 70., 4.)
        if kind in ('cloth', 'silk'):
            c = g.mul(c, .86 + .28 * big); x, y, z = g.xyz(p); H = ((x * 1500.).sin() + (z * 1500.).sin()) * .02 + big * .25; r = R + (fine - .5) * .12
        elif kind == 'leather': c = g.mul(c, .72 + .55 * g.noise(p, 26., 5.)); H = g.noise(p, 160., 3.) * .22 + big * .3; r = R + (fine - .5) * .3
        elif kind in ('steel', 'dark', 'gold', 'lacquer'):
            e = g.edge(.0055); w = g.noise(p, 34., 5.); c = g.mul(c, .74 + .5 * w); wear = g.ss(.985, .86, e); hi = {'gold': '#ffe7a0', 'steel': '#f4f8ff', 'dark': '#b9c0cc', 'lacquer': '#ff9a6a'}[kind]; c = g.mix(c, hi, wear * (.75 if kind != 'lacquer' else .5)); scr = g.noise(g.sc(p, (30, 30, 260)), 1., 2.); H = w * .2 + scr * .08; r = R + (w - .5) * .35 - wear * .1
        elif kind == 'stone':
            e = g.edge(.007); w = g.noise(p, 22., 8., .7); c = g.mul(c, .62 + .75 * w); c = g.mix(c, '#d9dde2', g.ss(.985, .85, e) * .65); H = w * .9; r = R + (w - .5) * .3
        elif kind == 'hair': c = g.mul(c, .9 + .2 * g.noise(p, 14.))
        s.c, s.r, s.m, s.gl, s.H = c, r, M, gl, H
        if extra: extra(s, g)
        if trim:
            tc, tk, eu, ev = trim[:4]; sides = trim[4] if len(trim) > 4 else 'lrb'; u, v = g.uv(); d = None
            for k, e in (('l', (u, eu)), ('r', (1. - u, eu)), ('b', (1. - v, ev)), ('t', (v, ev))):
                if k in sides: q = e[0] / e[1]; d = q if d is None else d.min(q)
            t = d < 1.; t2 = g.ss(1.0, .82, d) * g.ss(.02, .2, d); tr, tm = dict(gold=(.27, .95), steel=(.34, .85), silk=(.5, 0), stone=(.6, .25), leather=(.6, 0))[tk]; w = g.noise(p, 40., 4.); s.c = g.mix(s.c, g.mul(g.mix(tc, tc, 0.), .72 + .5 * w), t); s.r = g.m('ADD', (1. - t) * s.r, t * tr); s.m = g.m('ADD', (1. - t) * s.m, t * tm); s.H = g.m('ADD', (1. - t) * s.H, t2 * 1.6); s.gl = (1. - t) * s.gl
        # painted light: darker in creases and underneath, as in the drawings
        a = g.ss(.15, .95, g.ao(ao)); s.c = g.mul(s.c, (.5 + .5 * a) * (.88 + .12 * g.up())); s.bump = bump
        out = g.n('OutputMaterial'); s.em = g.n('Emission'); s.out = out; pr = s.pr = g.n('BsdfPrincipled'); b = g.n('Bump'); b.inputs['Strength'].default_value = .55 * bump; b.inputs['Distance'].default_value = .004; bn = g.n('Bevel', samples=8); bn.inputs[0].default_value = .004
        if isinstance(s.H, S): g.t.links.new(s.H.k, b.inputs['Height'])
        g.t.links.new(bn.outputs[0], b.inputs['Normal']); g.t.links.new(b.outputs[0], pr.inputs['Normal']); g.put(pr.inputs['Base Color'], s.c); g.put(pr.inputs['Roughness'], s.r); g.put(pr.inputs['Metallic'], s.m); g.put(pr.inputs['Emission Color'], s.c); g.put(pr.inputs['Emission Strength'], s.gl); g.t.links.new(pr.outputs[0], out.inputs[0])
        s.orm = g.vec(s.gl, s.r, s.m)
    def mode(s, k):
        t = s.g.t
        if k == 'N': t.links.new(s.pr.outputs[0], s.out.inputs[0]); return
        t.links.new((s.c if k == 'C' else s.orm).k, s.em.inputs[0]); t.links.new(s.em.outputs[0], s.out.inputs[0])

# ------------------------------------------------------------------ model
class Model:
    def __init__(m, key):
        bpy.ops.wm.read_factory_settings(use_empty=True); m.key = key; m.bones = {}; m.order = []; m.chains = []; m.parts = []; m.mats = {}; m.T = Matrix(); m.w = None; m.face = None
    # ---- skeleton
    def bone(m, name, parent, p): m.bones[name] = (parent, V(p)); m.order.append(name); return name
    def chain(m, name, parent, pts, **o):
        n = [m.bone(name + str(i), name + str(i - 1) if i else parent, p) for i, p in enumerate(pts)]; m.chains.append(dict(names=n, stiff=.12, drag=.12, grav=3) | o); return n
    def along(m, name):
        """weights along a chain, from the nearest point on it"""
        n = next(c for c in m.chains if c['names'][0] == name + '0')['names']; P = [m.bones[b][1] for b in n]
        def f(p):
            best = (1e9, 0, 0)
            for i in range(len(P) - 1):
                d = P[i + 1] - P[i]; t = clamp((p - P[i]).dot(d) / d.length_squared); q = (P[i] + d * t - p).length
                if q < best[0]: best = (q, i, t)
            return [(n[best[1]], 1 - best[2]), (n[best[1] + 1], best[2])]
        return f
    # ---- where and what
    @contextmanager
    def at(m, x=0, y=0, z=0, rx=0, ry=0, rz=0, s=1):
        o = m.T; k = s if hasattr(s, '__len__') else (s, s, s); m.T = o @ Matrix.Translation((x, y, z)) @ Euler((rx, ry, rz), 'XYZ').to_matrix().to_4x4() @ Matrix.Diagonal((*k, 1)); yield; m.T = o
    @contextmanager
    def on(m, w):
        o = m.w; m.w = (lambda p: [(w, 1)]) if isinstance(w, str) else w; yield; m.w = o
    def mat(m, name, *a, **k):
        if name not in m.mats: m.mats[name] = Mat(name, *a, **k)
        return m.mats[name]
    def add(m, name, verts, faces, mat, uv=None, col=None, mods=(), flat=None, weight=None, tint=None):
        """verts in the current local frame; uv per vertex -> P map; col per vertex; mods = [(type, {settings})]"""
        me = bpy.data.meshes.new(name); me.from_pydata([g2b(m.T @ V(v)) for v in verts], [], faces); me.materials.append(mat.mat); ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
        if uv:
            l = me.uv_layers.new(name='P')
            for lp in me.loops: l.data[lp.index].uv = uv[lp.vertex_index]
        else: me.uv_layers.new(name='P')
        c = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        for i, d in enumerate(c.data): d.color = (*lin(col[i] if col else (tint or '#ffffff')), 1)
        bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces) if flat != 'keep' else None; bm.to_mesh(me); bm.free()
        for t, o in mods:
            q = ob.modifiers.new(t, t)
            for k, v in o.items(): setattr(q, k, v)
        if mods:
            dg = bpy.context.evaluated_depsgraph_get(); n = bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); ob.modifiers.clear(); ob.data = n; me = n
        for p in me.polygons: p.use_smooth = True
        if flat == 'auto' or flat is None:
            bpy.context.view_layer.objects.active = ob; ob.select_set(True); bpy.ops.object.shade_smooth_by_angle(angle=rad(38)); ob.select_set(False)
        W = weight or m.w; m.weigh(ob, W); m.parts.append(ob); return ob
    def weigh(m, ob, W):
        gr = {}
        for v in ob.data.vertices:
            for b, w in W(b2g(v.co)):
                if w <= .001: continue
                if b not in m.bones: raise Exception('no bone ' + b)
                gr.setdefault(b, ob.vertex_groups.get(b) or ob.vertex_groups.new(name=b)).add([v.index], w, 'REPLACE')
    # ---- shapes
    def sheet(m, name, f, nu, nv, th, mat, col=None, bevel=True, **k):
        """cloth, leather or metal sheet from f(u, v), given thickness"""
        U = [(i / nu, j / nv) for j in range(nv + 1) for i in range(nu + 1)]; w = nu + 1; F = [(j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i) for j in range(nv) for i in range(nu)]
        mods = [('SOLIDIFY', dict(thickness=th, offset=0))]
        if bevel: mods.append(('BEVEL', dict(width=th * .35, segments=1, limit_method='ANGLE', angle_limit=rad(50))))
        return m.add(name, [f(u, v) for u, v in U], F, mat, uv=U, col=[col(u, v) for u, v in U] if col else None, mods=mods, **k)
    def tube(m, name, secs, mat, seg=20, sub=0, shape=None, up=(0, 0, 1), cap=True, col=None, **k):
        """secs: (x, y, z, rx, rz). shape(angle, t) multiplies the radius. The P map runs round and along"""
        P = [V(s[:3]) for s in secs]; vs, uv, cs = [], [], []; last = V((0, -1, 0)); up = V(up); n = len(secs)
        for j, s in enumerate(secs):
            a, b = max(0, j - 1), min(n - 1, j + 1); d = P[b] - P[a]
            if d.length > 1e-6: last = d.normalized()
            x = up.cross(last); x = x.normalized() if x.length > 1e-3 else V((1, 0, 0)); z = last.cross(x).normalized()
            for i in range(seg):
                t = i / seg * 2 * pi; r = shape(t, j / (n - 1)) if shape else 1; vs.append(P[j] + x * cos(t) * s[3] * r + z * sin(t) * s[4] * r); uv.append((i / seg, j / (n - 1))); cs.append(col(i / seg, j / (n - 1)) if col else None)
        F = [(j * seg + i, j * seg + (i + 1) % seg, (j + 1) * seg + (i + 1) % seg, (j + 1) * seg + i) for j in range(n - 1) for i in range(seg)]
        if cap: F += [tuple(range(seg)), tuple((n - 1) * seg + i for i in reversed(range(seg)))]
        mods = [('SUBSURF', dict(levels=sub, render_levels=sub))] if sub else []
        return m.add(name, vs, F, mat, uv=uv, col=cs if col else None, mods=mods, **k)
    def ell(m, name, c, r, mat, seg=20, ring=14, f=None, **k):
        vs, uv = [], []
        for j in range(ring + 1):
            for i in range(seg):
                p, t = j / ring * pi, i / seg * 2 * pi; d = V((sin(p) * sin(t), cos(p), sin(p) * cos(t))); d = V(f(*d)) if f else d; vs.append((c[0] + d.x * r[0], c[1] + d.y * r[1], c[2] + d.z * r[2])); uv.append((i / seg, j / ring))
        F = [(j * seg + i, j * seg + (i + 1) % seg, (j + 1) * seg + (i + 1) % seg, (j + 1) * seg + i) for j in range(ring) for i in range(seg)]
        return m.add(name, vs, F, mat, uv=uv, mods=[('WELD', dict(merge_threshold=1e-5))], **k)
    def armor(m, name, out, h, mat, rim=None, w=.14, dome=.5, bend=None, back=.004, rings=3, sub=1, ridge=0., **k):
        """plate from a star-shaped outline: raised rim, sunk border, domed middle. bend(x, y, z) lays it on the body"""
        n = len(out); area = sum(out[i][0] * out[(i + 1) % n][1] - out[(i + 1) % n][0] * out[i][1] for i in range(n)); out = list(out) if area > 0 else list(reversed(out)); cx, cy = sum(p[0] for p in out) / n, sum(p[1] for p in out) / n
        L = [(1, -back), (1, h * .75), (1 - w * .22, h), (1 - w * .8, h), (1 - w, h * .62)] if rim else [(1, -back), (1, h * .5), (1 - w * .5, h * .8)]
        for i in range(1, rings + 1): q = i / (rings + 1); L.append(((1 - w) * (1 - q), h * (.62 if rim else .8) + h * dome * (1 - (1 - q) ** 2)))
        def B(x, y, z): z += ridge * h * max(0, 1 - abs(x - cx) / (max(abs(p[0] - cx) for p in out) * .6)) if ridge and z > 0 else 0; return bend(x, y, z) if bend else (x, y, z)
        vs = [B(cx + (x - cx) * s, cy + (y - cy) * s, z) for s, z in L for x, y in out]; F = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(len(L) - 1) for i in range(n)]; vs.append(B(cx, cy, h * ((.62 if rim else .8) + dome))); c = len(vs) - 1; j = (len(L) - 1) * n; F += [(j + i, j + (i + 1) % n, c) for i in range(n)]; F.append(tuple(reversed(range(n))))
        ob = m.add(name, vs, F, mat, uv=[((v % n) / n, v // n / len(L)) for v in range(len(vs))], mods=[('BEVEL', dict(width=min(h * .22, .004), segments=1, limit_method='ANGLE', angle_limit=rad(32)))], **k)
        if rim:  # rim faces get their own metal
            ob.data.materials.append(rim.mat); inv = None; N = len(ob.data.polygons); src = [V(p) for p in vs]; kd = kdtree.KDTree(len(src)); [kd.insert(m._w(p), i) for i, p in enumerate(src)]; kd.balance()
            for p in ob.data.polygons:
                ids = [kd.find(ob.data.vertices[v].co)[1] // n for v in p.vertices]
                if max(ids) <= 4 and min(ids) >= 0 and not (min(ids) == 4): p.material_index = 1
        return ob
    def _w(m, v): return g2b(m.T @ V(v))
    def gem(m, name, c, r, mat, **k): x, y, z = c; a, b, d = r; return m.add(name, [(x + a, y, z), (x, y, z + d), (x - a, y, z), (x, y, z - d), (x, y + b, z), (x, y - b, z), ], [(0, 4, 1), (1, 4, 2), (2, 4, 3), (3, 4, 0), (1, 5, 0), (2, 5, 1), (3, 5, 2), (0, 5, 3)], mat, mods=[('BEVEL', dict(width=min(r) * .12, segments=1))], **k)
    def poly(m, name, out, d, mat, bev=.004, bend=None, seg=2, **k):
        n = len(out); a = [(x, y, d / 2) for x, y in out]; b = [(x, y, -d / 2) for x, y in out]; vs = a + b; vs = [bend(*v) for v in vs] if bend else vs
        return m.add(name, vs, [tuple(range(n)), tuple(reversed(range(n, 2 * n)))] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)], mat, mods=[('BEVEL', dict(width=bev, segments=seg, limit_method='ANGLE', angle_limit=rad(25)))], **k)
    def strands(m, name, items, mat, voxel=.006, tris=6000, weight=None, solid=(), relax=2):
        """locks of hair fused into one sculpted mass. items: (points, width, thickness, colours[root, body, shine, tip], out(p), opts)"""
        vs, fs, tag, sam = [], [], [], []
        for pts, W, th, c, outf, o in items:
            path = catmull(pts, 16); n = 16; K = 12; b0 = len(vs)
            for i in range(n + 1):
                t = i / n; d = (path[min(n, i + 1)] - path[max(0, i - 1)]).normalized(); out = V(outf(path[i])); sd = out.cross(d).normalized(); nm = d.cross(sd).normalized(); w = W * (1 if o.get('blunt') else max(.02, 1 - t ** o.get('p', 2.3))) * lerp(o.get('w0', .7), 1, smooth(0, .3, t))
                for j in range(K):
                    a = j / K * 2 * pi; x, z = cos(a), sin(a); g = 1 + (.16 * cos(x * 7.5) if z > 0 else 0); q = path[i] + sd * x * w + nm * z * w * th * (g if z > 0 else .75); vs.append(q)
                    if z > -.3:
                        k = mixc(c[0], c[1], smooth(0, .4, t) * .65 + .35 * smooth(-.4, .8, z))
                        if c[2]: k = mixc(k, c[2], smooth(.2, .3, t) * smooth(.5, .4, t) * smooth(.1, .8, z) * .8)
                        if c[3]: k = mixc(k, c[3], smooth(o.get('tip', .6), .98, t))
                        sam.append((q, k))
            for i in range(n):
                for j in range(K): fs.append((b0 + i * K + j, b0 + i * K + (j + 1) % K, b0 + (i + 1) * K + (j + 1) % K, b0 + (i + 1) * K + j))
            fs.append(tuple(b0 + j for j in reversed(range(K)))); fs.append(tuple(b0 + n * K + j for j in range(K)))
        for (sv, sf, sc) in solid: b0 = len(vs); vs += [V(q) for q in sv]; fs += [tuple(b0 + i for i in f) for f in sf]; sam += [(V(q), lin(sc)) for q in sv]
        me = bpy.data.meshes.new(name); me.from_pydata([m._w(v) for v in vs], [], fs); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); ob = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(ob)
        for t, o in [('REMESH', dict(mode='VOXEL', voxel_size=voxel, use_smooth_shade=True)), ('SMOOTH', dict(iterations=relax, factor=.5))]:
            q = ob.modifiers.new(t, t); [setattr(q, k, v) for k, v in o.items()]
        dg = bpy.context.evaluated_depsgraph_get(); full = len(bpy.data.meshes.new_from_object(ob.evaluated_get(dg)).polygons) * 2; q = ob.modifiers.new('D', 'DECIMATE'); q.ratio = min(1, tris / full); dg = bpy.context.evaluated_depsgraph_get(); n = bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); ob.modifiers.clear(); ob.data = n; n.materials.clear(); n.materials.append(mat.mat)
        kd = kdtree.KDTree(len(sam)); [kd.insert(m._w(p), i) for i, (p, _) in enumerate(sam)]; kd.balance(); n.uv_layers.new(name='P'); ca = n.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
        for v in n.vertices:
            hit = kd.find_n(v.co, 3); ws = [1 / (h[2] + 1e-4) for h in hit]; s = sum(ws); ca.data[v.index].color = (*[sum(sam[h[1]][1][k] * w for h, w in zip(hit, ws)) / s for k in range(3)], 1)
        for p in n.polygons: p.use_smooth = True
        m.weigh(ob, weight or m.w); m.parts.append(ob); return ob
    # ---- finish: join, unwrap, bake, export
    def armature(m):
        a = bpy.data.armatures.new('Rig'); ob = bpy.data.objects.new('Rig_' + m.key, a); bpy.context.collection.objects.link(ob); bpy.context.view_layer.objects.active = ob; bpy.ops.object.mode_set(mode='EDIT')
        for n in m.order:  # all bones point straight up: their rest rotation is then zero in the game
            p = g2b(m.bones[n][1]); b = a.edit_bones.new(n); b.head = p; b.tail = p + V((0, 0, .04)); b.roll = 0; b.use_connect = False
            if m.bones[n][0]: b.parent = a.edit_bones[m.bones[n][0]]
        bpy.ops.object.mode_set(mode='OBJECT'); ob['chains'] = json.dumps(m.chains); return ob
    def finish(m, size=2048, bake=True, samples=24, uvscale=None, tris=46000):
        out = os.path.join(ROOT, 'public', 'models', 'hero_' + m.key); rig = m.armature(); face = m.face; body = [o for o in m.parts if o is not face]
        for o in bpy.context.selected_objects: o.select_set(False)
        for o in body: o.select_set(True)
        bpy.context.view_layer.objects.active = body[0]; bpy.ops.object.join(); B = body[0]; B.name = 'Body'; me = B.data; full = sum(len(p.vertices) - 2 for p in me.polygons); q = B.modifiers.new('D', 'DECIMATE'); q.ratio = min(1, tris / full); bpy.ops.object.modifier_apply(modifier='D'); me = B.data; me.uv_layers.new(name='UVMap'); me.uv_layers['UVMap'].active = True; me.uv_layers['UVMap'].active_render = True
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=rad(62), island_margin=.0015, scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); m.density(me); bpy.ops.uv.pack_islands(margin=.0015, rotate=True); bpy.ops.object.mode_set(mode='OBJECT')
        if bake:
            sc = m.gpu(samples); sc.cycles.use_denoising = False
            sc.world = sc.world or bpy.data.worlds.new('W'); im = {}
            for k, kind in (('C', 'EMIT'), ('M', 'EMIT'), ('N', 'NORMAL')):
                i = im[k] = bpy.data.images.new(f'{m.key}_{k}', size, size, float_buffer=False); i.colorspace_settings.name = 'sRGB' if k == 'C' else 'Non-Color'
                for q in m.mats.values():
                    q.mode(k); t = q.g.t; tx = t.nodes.get('BAKE') or t.nodes.new('ShaderNodeTexImage'); tx.name = 'BAKE'; tx.image = i; t.nodes.active = tx
                bpy.ops.object.bake(type=kind, margin=6, use_clear=True); i.filepath_raw = f'{out}_{k.lower()}.png'; i.file_format = 'PNG'; i.save(); print('baked', k)
            fm = bpy.data.materials.new('Hero_' + m.key); fm.use_nodes = True; t = fm.node_tree; pr = t.nodes['Principled BSDF']; nd = {}
            for k in im: nd[k] = t.nodes.new('ShaderNodeTexImage'); nd[k].image = im[k]; im[k].pack()
            sp = t.nodes.new('ShaderNodeSeparateColor'); nm = t.nodes.new('ShaderNodeNormalMap'); L = t.links.new; L(nd['C'].outputs[0], pr.inputs['Base Color']); L(nd['M'].outputs[0], sp.inputs[0]); L(sp.outputs[1], pr.inputs['Roughness']); L(sp.outputs[2], pr.inputs['Metallic']); L(nd['C'].outputs[0], pr.inputs['Emission Color']); L(sp.outputs[0], pr.inputs['Emission Strength']); L(nd['N'].outputs[0], nm.inputs[1]); L(nm.outputs[0], pr.inputs['Normal']); me.materials.clear(); me.materials.append(fm)
            for p in me.polygons: p.material_index = 0
        me.uv_layers.remove(me.uv_layers['P'])
        for a in list(me.color_attributes): me.color_attributes.remove(a)
        obs = [B] + ([face] if face else [])
        if face: face.name = 'Face'
        for o in obs: o.parent = rig; q = o.modifiers.new('Armature', 'ARMATURE'); q.object = rig
        for o in bpy.context.selected_objects: o.select_set(False)
        for o in obs + [rig]: o.select_set(True)
        bpy.ops.export_scene.gltf(filepath=out + '.glb', export_format='GLB', use_selection=True, export_yup=True, export_apply=False, export_skins=True, export_def_bones=False, export_animations=False, export_extras=True, export_image_format='NONE', export_materials='PLACEHOLDER', export_tangents=False, export_all_influences=False)
        bd = os.path.join(ROOT, 'blender'); os.makedirs(bd, exist_ok=True); bpy.ops.wm.save_as_mainfile(filepath=os.path.join(bd, m.key + '.blend'), compress=True)
        print('DONE', m.key, 'tris', sum(len(p.vertices) - 2 for o in obs for p in o.data.polygons), 'bones', len(m.order))
    def density(m, me):
        """parts marked with a 'den' face attribute get more (or less) of the picture than their size asks for"""
        if 'den' not in me.attributes: return
        bpy.ops.object.mode_set(mode='OBJECT'); d, l = me.attributes['den'].data, me.uv_layers['UVMap'].data
        for p in me.polygons:
            k = d[p.index].value or 1
            if k != 1:
                for i in p.loop_indices: l[i].uv = l[i].uv * k
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT')
    def gpu(m, samples):
        sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = samples; pf = bpy.context.preferences.addons['cycles'].preferences
        for t in ('CUDA',):  # OPTIX compiles for many minutes on first use, CUDA kernels come ready-made
            try: pf.compute_device_type = t; pf.get_devices(); [setattr(d, 'use', d.type == t) for d in pf.devices]; sc.cycles.device = 'GPU'; return sc
            except Exception as e: print('no', t, e)
        return sc
    def preview(m, path, views, res=(600, 800), samples=14):
        """quick pictures from several sides: views = [(angle, height, distance, target height, lens)]"""
        sc = m.gpu(samples); sc.cycles.use_denoising = True; sc.cycles.max_bounces = 3; sc.render.use_persistent_data = True; sc.render.resolution_x, sc.render.resolution_y = res; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'
        w = bpy.data.worlds.new('PV'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.42, .5, .62, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .9
        l = bpy.data.lights.new('Sun', 'SUN'); l.energy = 3.6; l.angle = .05; l.color = (1, .92, .8); lo = bpy.data.objects.new('Sun', l); bpy.context.collection.objects.link(lo); cd = bpy.data.cameras.new('Cam'); co = bpy.data.objects.new('Cam', cd); bpy.context.collection.objects.link(co); sc.camera = co
        for i, (a, h, d, ty, *ln) in enumerate(views):
            a = rad(a); c = g2b((sin(a) * d, h, cos(a) * d)); co.location = c; co.rotation_euler = (g2b((0, ty, 0)) - c).to_track_quat('-Z', 'Y').to_euler(); cd.lens = ln[0] if ln else 60; lo.rotation_euler = (g2b((0, 0, 0)) - g2b((-2, 3, 3.2))).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = f'{path}_{i}.png'; bpy.ops.render.render(write_still=True)

@contextmanager
def fuse(m, name, mat, voxel=.004, tris=1500, relax=3, weight=None):
    """everything modelled inside is melted into one smooth sculpted piece"""
    k = len(m.parts); yield; new = m.parts[k:]; del m.parts[k:]; sam = []
    for o in new:
        a = o.data.color_attributes['Col']
        for v in o.data.vertices: sam.append((v.co.copy(), tuple(a.data[v.index].color[:3])))
    for o in bpy.context.selected_objects: o.select_set(False)
    for o in new: o.select_set(True)
    bpy.context.view_layer.objects.active = new[0]
    if len(new) > 1: bpy.ops.object.join()
    ob = new[0]; ob.name = name; ob.vertex_groups.clear(); mods = [('REMESH', dict(mode='VOXEL', voxel_size=voxel, use_smooth_shade=True)), ('SMOOTH', dict(iterations=relax, factor=.5))]
    for t, o in mods:
        q = ob.modifiers.new(t, t); [setattr(q, a, b) for a, b in o.items()]
    dg = bpy.context.evaluated_depsgraph_get(); full = len(bpy.data.meshes.new_from_object(ob.evaluated_get(dg)).polygons) * 2; q = ob.modifiers.new('D', 'DECIMATE'); q.ratio = min(1, tris / max(1, full)); dg = bpy.context.evaluated_depsgraph_get(); n = bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); ob.modifiers.clear(); ob.data = n; n.materials.clear(); n.materials.append(mat.mat)
    for a in list(n.color_attributes): n.color_attributes.remove(a)
    for a in list(n.uv_layers): n.uv_layers.remove(a)
    n.uv_layers.new(name='P'); ca = n.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); kd = kdtree.KDTree(len(sam)); [kd.insert(p, i) for i, (p, _) in enumerate(sam)]; kd.balance()
    for v in n.vertices: ca.data[v.index].color = (*sam[kd.find(v.co)[1]][1], 1)
    for p in n.polygons: p.use_smooth = True; p.material_index = 0
    m.weigh(ob, weight or m.w); m.parts.append(ob)
