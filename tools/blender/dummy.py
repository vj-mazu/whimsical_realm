import sys, os; sys.path.insert(0, os.path.dirname(__file__))
from kit import *
m = Model('dummy'); B = [('root', None, (0, 0, 0)), ('hips', 'root', (0, .5, 0)), ('spine', 'hips', (0, .6, 0)), ('chest', 'spine', (0, .75, 0)), ('neck', 'chest', (0, .95, 0)), ('head', 'neck', (0, .97, 0))]
for n, p, q in B: m.bone(n, p, q)
for s, n in ((1, 'L'), (-1, 'R')):
    for b, p, q in (('arm', 'chest', (s * .15, .88, 0)), ('fore', 'arm' + n, (s * .18, .73, 0)), ('hand', 'fore' + n, (s * .2, .58, 0)), ('wep', 'hand' + n, (s * .2, .55, .015)), ('thigh', 'hips', (s * .07, .48, 0)), ('shin', 'thigh' + n, (s * .075, .26, 0)), ('foot', 'shin' + n, (s * .08, .05, 0))): m.bone(b + n, p, q)
for s in (1, -1): m.chain('scarf' + str(s), 'chest', [(s * .05, .9, -.08 - i * .08) for i in range(5)])
c = m.mat('red', '#b8201f', 'cloth'); g = m.mat('gold', '#e6ab3e', 'gold')
for n, (p, q) in m.bones.items():
    with m.on(n): m.ell(n + '_ball', q, (.05, .05, .05), g if 'wep' in n else c, seg=10, ring=8)
m.finish(256, bake='bake' in sys.argv, samples=2)
