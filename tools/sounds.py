"""Mixes the game sounds from CC0 recordings (OpenGameArt, see README) into public/sounds/*.ogg.
python tools/sounds.py <folder with the unpacked packs>    needs numpy + ffmpeg; with the word breath instead of a folder only the breathing is made
Every swing or hit has its loudest moment at a fixed time (AT) so the game can line it up with the animation."""
import subprocess, sys, os, json, numpy as np
from concurrent.futures import ThreadPoolExecutor
SRC, OUT, R = sys.argv[1], os.path.join(os.path.dirname(__file__), '..', 'public', 'sounds'), 44100
rng = np.random.default_rng(7); AT = {}
def raw(f, a=0, d=None): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(a), *(['-t', str(d)] if d else []), '-i', os.path.join(SRC, f), '-ac', '1', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
def band(x, lo=0, hi=22050, k=3):
    F = np.fft.rfft(x, len(x) + 4096); f = np.fft.rfftfreq(len(x) + 4096, 1 / R); g = np.ones(len(f))
    if lo: g *= 1 / (1 + (lo / np.maximum(f, 1)) ** (2 * k))
    if hi < 22050: g *= 1 / (1 + (f / hi) ** (2 * k))
    return np.fft.irfft(F * g)[:len(x)]
def speed(x, p): return np.interp(np.arange(0, len(x) - 1, p), np.arange(len(x)), x)
def env(x, n=441): return np.convolve(x * x, np.ones(n) / n, 'same') ** .5
def norm(x, g=1): return x * g / max(1e-9, np.abs(x).max())
def cut(f, p=1, g=1, lo=0, hi=22050): x = speed(raw(f), p); x = band(x, lo, hi) if lo or hi < 22050 else x; return norm(x, g)
def noise(T, f0, f1, peak, g=1, w=.6):  # moving air: band of noise that rises and falls
    n = int(T * R); t = np.arange(n) / R; N = 24; out = np.zeros(n); fs = np.geomspace(120, 9000, N); src = rng.standard_normal(n); e = np.exp(-((t - peak) / (peak * .42 + (t > peak) * peak * .5)) ** 2); c = np.interp(t, [0, peak, T], [f0, f1, f0 * .8])
    for f in fs: out += band(src, f * .85, f * 1.18, 2) * np.exp(-(np.log(f / c) / w) ** 2)
    return norm(out * e, g)
def thump(f0, f1, T, g=1): t = np.arange(int(T * R)) / R; f = f1 + (f0 - f1) * np.exp(-t * 22); return norm(np.sin(2 * np.pi * np.cumsum(f) / R) * np.exp(-t * 5 / T) * np.minimum(1, t * 400), g)
def mix(T, *L):  # layers: (sound, time of its loudest moment)   or (sound, start, 's')
    o = np.zeros(int(T * R))
    for l in L:
        x, t = l[0], l[1]; i = int(t * R) - (0 if len(l) > 2 else int(np.argmax(env(x)))); a = max(0, -i); i = max(0, i); n = min(len(x) - a, len(o) - i)
        if n > 0: o[i:i + n] += x[a:a + n]
    return o
def save(name, x, peak=.8, at=None, q=4, loop=False, fade=.004):
    x = np.tanh(norm(x, 1.15)) if not loop else x; x = norm(x, peak); n = len(x)
    if not loop: f = max(1, int(fade * R)); x[:f] *= np.linspace(0, 1, f); g = min(n // 4, int(.09 * R)); x[-g:] *= np.linspace(1, 0, g) ** 1.5
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-c:a', 'libvorbis', '-q:a', str(q), '-map_metadata', '-1', os.path.join(OUT, name + '.ogg')], input=x.astype(np.float32).tobytes(), check=True)
    if at is not None: AT[name] = at
def seam(x, f=1.2):  # seamless loop: the end melts into the start
    k = int(f * R); a = np.sin(np.linspace(0, np.pi / 2, k)); y = x[k:].copy(); y[-k:] = y[-k:] * a[::-1] + x[:k] * a; return y
def bell(f, T, parts, g=1):
    t = np.arange(int(T * R)) / R; o = np.zeros(len(t))
    for r, a, d in parts:  # each tone is a close pair, which gives the slow beating of cast bronze
        for q in (-1, 1): o += a * np.sin(2 * np.pi * f * r * (1 + q * .0011) * t + rng.uniform(0, 6)) * np.exp(-t / d)
    return norm(o * np.minimum(1, t * 900), g)
sw = lambda i: f'sword/sword - StarNinjas/sword.{i}.ogg'
def kai():
    for i, (a, b, p) in enumerate(((3, 7, 1.12), (4, 1, 1.22), (7, 3, 1.0))): save(f'kai_{i + 1}', mix(.62, (cut(sw(a), p, .55, 900, 11000), .16), (noise(.6, 900, 3200 + i * 400, .16, .7), .16), (cut(f'v2/sfx100v2_air_0{i % 2 + 2}.ogg', .9, .28, 700, 8000), .2), (cut(sw(b), 1.35, .22, 1500), .24)), .62, .16)
def agni():
    for i, (a, f, p) in enumerate(((1, 6, .78), (2, 4, .72), (5, 3, .82))): save(f'agni_{i + 1}', mix(1.35, (cut(sw(a), p, .6, 350, 8500), .24), (noise(.8, 260, 900, .24, .7, .8), .24), (cut(f'rpg/spell_fire_0{f}.ogg', .85, .6, 60), .36), (cut('rpg/spell_fire_07.ogg', .8, .55, 50, 3000), .3), (thump(95, 48, .3, .35), .24, 's')), .75, .24)
def vajra():
    for i, (a, p) in enumerate(((10, .5), (5, .46), (1, .42))): save(f'vajra_{i + 1}', mix(1.0, (cut(sw(a), p, .4, 120, 3500), .4), (noise(.95, 130, 420, .4, .9, .8), .4), (cut('rpg/chain_02.ogg', .8, .12, 400, 6000), .2)), .6, .4)
    for i, (a, b, c) in enumerate((('sfx/slam_02.ogg', 1, 1), ('sfx/slam_03.ogg', 3, 2), ('sfx/slam_06.ogg', 2, 3))): save(f'slam_{i + 1}', mix(1.8, (cut(a, .8, .9, 90, 7000), .05), (cut('mw/wood_slam_02.ogg', .7, .6, 120, 5000), .055), (thump(150, 52, .5, .5), .03, 's'), (cut('mw/metal_slam_01.ogg', .8, .4, 150, 6000), .06), (cut(f'rpg/stones_0{b}.ogg', .72, .8, 200), .2), (cut(f'v2/sfx100v2_stones_0{c}.ogg', .62, .6, 200), .42), (cut('rpg/item_stone_01.ogg', .7, .4), .16), (cut('v2/sfx100v2_thunder_01.ogg', .9, .35, 25, 500), .3)), .9, .05)
def steps():
    st = ['steps/stone01.ogg', 'v2/sfx100v2_footstep_01.ogg', 'v2/sfx100v2_footstep_02.ogg', 'v2/sfx100v2_footstep_wood_03.ogg']; gr = ['steps/leaves01.ogg', 'steps/leaves02.ogg', 'steps/gravel.ogg', 'steps/mud02.ogg']
    for i in range(4):
        save(f'stone_{i + 1}', mix(.32, (cut(st[i], .95 + i * .04, .7, 90, 6500), .04), (cut('steps/wood03.ogg', .9 + i * .07, .4, 60, 900), .04)), .55, .04); save(f'grass_{i + 1}', mix(.36, (cut(gr[i], .9 + i * .06, .65, 300, 9000), .06), (cut(gr[(i + 1) % 3], 1.15, .3, 600), .1), (cut('steps/wood02.ogg', .85 + i * .05, .4, 60, 500), .05)), .5, .05)
        save(f'plate_{i + 1}', mix(.45, (cut(['mw/metal_hit_01.ogg', 'mw/metal_hit_03.ogg', 'v2/sfx100v2_metal_02.ogg', 'v2/sfx100v2_metal_04.ogg'][i], .75, .35, 250, 5000), .05), (cut('rpg/chain_0%d.ogg' % (i % 3 + 1), .95, .25, 600), .1)), .4, .05)
        if i < 3: save(f'wade_{i + 1}', mix(.5, (cut(f'v2/sfx100v2_footstep_wet_0{i + 1}.ogg', .9, .7, 120), .09), (cut(f'water/splash_{(15, 6, 14)[i]:02d}.ogg', .8, .35, 200, 7000), .1)), .5, .09)
    save('land', mix(.5, (cut('sfx/slam_04.ogg', .8, .7, 40, 2500), .04), (cut('steps/stone01.ogg', .75, .4), .05)), .6, .04)
def water():
    save('splash', mix(1.7, (thump(130, 50, .4, .6), .04, 's'), (cut('water/splash_08.ogg', .62, .8, 80), .13), (cut('water/splash_04.ogg', .8, .6), .22), (cut('water/splash_06.ogg', .7, .5), .3), (cut('water/splash_01.ogg', .8, .3), .6), (cut('water/bubble_03.ogg', .7, .3), .7)), .85, .13)
    for i, (a, b) in enumerate(((13, 11), (6, 3), (15, 7), (8, 12))): save(f'stroke_{i + 1}', mix(.95, (cut(f'water/splash_{a:02d}.ogg', .78, .6, 120, 8000), .16), (cut(f'water/splash_{b:02d}.ogg', .9, .3, 300), .42)), .55, .16)
    save('out', mix(1.2, (cut('water/splash_13.ogg', .7, .6), .15), (cut('water/splash_02.ogg', 1, .35), .5), (cut('water/splash_12.ogg', 1, .3), .8)), .6, .15)
def draw():
    save('draw_kai', mix(.8, (cut('rpg/blade_03.ogg', 1.1, .6), .08), (cut(sw(6), 1.25, .4, 1500), .14), (noise(.7, 700, 2600, .3, .3), .3)), .5); save('draw_agni', mix(1.3, (cut(sw(8), .85, .6, 500), .12), (cut('rpg/spell_fire_06.ogg', .9, .7, 60), .3)), .6); save('draw_vajra', mix(1., (cut('mw/metal_slam_01.ogg', .8, .7, 50, 5000), .08), (cut('rpg/chain_01.ogg', .8, .3), .2), (cut('rpg/stones_04.ogg', .7, .3), .3)), .6)
def bells():  # cast bronze: tones of a real temple bell, struck with an iron clapper
    hang = [(.5, .30, 3.6), (1, .62, 2.6), (1.19, .5, 2.2), (1.5, .24, 1.6), (2, .75, 1.7), (2.51, .3, 1.0), (2.66, .22, .9), (3.01, .34, .8), (4.1, .24, .55), (5.4, .16, .35), (6.8, .1, .22)]; hit = cut('mw/metal_hit_04.ogg', .8, .2, 800)
    save('bell_big', mix(7.5, (bell(233, 7.4, [(r, a, d * 1.35) for r, a, d in hang], .9), .01, 's'), (hit, .015), (cut('sfx/gong_02.ogg', .8, .18), .03)), .75, q=5); save('bell_small', mix(4.2, (bell(520, 4.1, [(r, a, d * .62) for r, a, d in hang], .9), .01, 's'), (hit, .015)), .6, q=5)
def loops():
    save('river', seam(band(raw('park/park_ambience_river.wav', 5, 13.2), 90, 9000)), .5, loop=True, q=3); save('stream', seam(band(raw('v2/sfx100v2_loop_water_02.ogg'), 120, 8000), .8), .5, loop=True, q=3); save('birds', seam(band(raw('birds/birds-isaiah658.ogg', 0, 24), 900, 12000)), .5, loop=True, q=2)
    w = raw('park/park_ambience_wind.wav', 2, 15.2); n = len(w); t = np.arange(n) / R; gust = .55 + .3 * np.sin(2 * np.pi * t / 14 * 2) + .15 * np.sin(2 * np.pi * t / 14 * 5 + 1); air = band(rng.standard_normal(n), 220, 700, 1) * gust; save('wind', seam(norm(band(w, 70, 1500), .5) + norm(air, .6)), .5, loop=True, q=2)
    f = raw('fire2/fire.wav', 3, 11.2); save('fire', seam(norm(band(f, 260), .8)), .7, loop=True, q=3)
def blows():  # what a blow sounds like when it lands; the loudest moment always 0.02 s in
    wet = ['v2/sfx100v2_footstep_wet_01.ogg', 'v2/sfx100v2_footstep_wet_02.ogg', 'v2/sfx100v2_footstep_wet_03.ogg']; me = ['mw/metal_hit_01.ogg', 'mw/metal_hit_04.ogg', 'mw/metal_hit_05.ogg']; wo = ['mw/wood_hit_03.ogg', 'mw/wood_hit_06.ogg', 'mw/wood_slam_02.ogg']; sl = ['sfx/slam_02.ogg', 'sfx/slam_03.ogg', 'sfx/slam_06.ogg']
    for i in range(3):
        save(f'cut_{i + 1}', mix(.5, (noise(.16, 2600, 5200, .018, .6, .8), .02), (cut(sw((3, 7, 4)[i]), 1.5, .5, 1200, 12000), .03), (thump(210, 70, .13, .8), .012, 's'), (cut(wet[i], 1.25, .55, 200, 6000), .035)), .8, .02, fade=.001)
        save(f'punch_{i + 1}', mix(.4, (thump(190 - i * 14, 58, .16, 1.), .012, 's'), (cut(wo[i], .8, .5, 80, 2200), .02), (noise(.1, 900, 1800, .012, .5, .9), .02)), .85, .02, fade=.001)
        save(f'crush_{i + 1}', mix(.9, (thump(140, 44, .3, 1.), .01, 's'), (cut(sl[i], 1.0, .7, 60, 5000), .025), (cut(me[i], .8, .35, 250, 6000), .02), (cut(wet[i], .9, .4, 150, 4000), .04)), .92, .02, fade=.001)
        save(f'clash_{i + 1}', mix(1.1, (noise(.05, 4000, 7000, .004, .6, 1.), .02), (cut(me[i], 1.2, .8, 500), .02), (cut(sw((8, 9, 2)[i]), 1.15, .6, 900), .03)), .75, .02, fade=.001)
        save(f'whoosh_{i + 1}', noise(.45, 420, 1500 + i * 250, .15, .7, .7), .5, .15)
    save('ko', mix(2.2, (thump(120, 34, .7, 1.), .01, 's'), (cut('sfx/slam_02.ogg', .6, .8, 40, 3500), .03), (cut('sfx/gong_02.ogg', .7, .5), .05)), .9, .02)
    save('gong', mix(4.2, (bell(118, 4.1, [(1, .8, 2.6), (1.48, .6, 2.2), (2.02, .5, 1.8), (2.74, .4, 1.4), (3.6, .3, 1.), (4.7, .22, .7), (6.1, .15, .4)], .8), .01, 's'), (cut('sfx/gong_02.ogg', .85, .8), .03)), .8, .03, q=4)
    save('win', mix(3.6, *[(bell(f, 2.6, [(1, .8, 1.4), (2, .5, .9), (3.01, .3, .6), (4.2, .15, .4)], .6), t, 's') for f, t in ((392, 0), (494, .18), (587, .36), (784, .56))], (cut('sfx/gong_02.ogg', 1.2, .25), .6)), .7)
def breath():  # out of breath: a short pull of air in, a longer push out. Made only from noise, so it needs no recordings
    def air(T, tones, peak):
        n = int(T * R); t = np.arange(n) / R; src = rng.standard_normal(n); e = np.where(t < peak, np.maximum(0, np.sin(np.pi / 2 * t / peak)) ** 1.6, np.maximum(0, np.cos(np.pi / 2 * (t - peak) / (T - peak))) ** 1.4); return norm(sum(norm(band(src, f * .8, f * 1.25, 2), g) for f, g in tones) * e)
    for i, k in enumerate((1, .93, 1.07)): save(f'breath_{i + 1}', mix(.95, (air(.34, ((1500 * k, .5), (2900 * k, .6), (5200, .2)), .2) * .5, .02, 's'), (air(.5, ((620 * k, 1.), (1250 * k, .7), (2500 * k, .3)), .11), .4, 's')), .5, fade=.01)
os.makedirs(OUT, exist_ok=True)
if SRC == 'breath': breath(); sys.exit()
for f in (breath, kai, agni, vajra, steps, water, draw, bells, loops, blows): f()
json.dump(AT, open(os.path.join(OUT, 'at.json'), 'w')); print(len(os.listdir(OUT)), 'files', sum(os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT)) // 1024, 'kB')
