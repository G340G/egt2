#!/usr/bin/env python3
"""Bakes the heads of the cast.

  git clone --depth 1 https://github.com/makehumancommunity/makehuman
  python3 scripts/build-heads.py path/to/makehuman [--only=ines,dario] [--size=1024]

Shape: the MakeHuman base mesh and its shape targets (CC0 1.0), mixed differently for each person
below, so that everybody shares one topology, one set of UVs and one set of facial actions.
Skin: painted here, not photographed. Every texel knows where it lies on the face, so pores,
stubble, freckles, eye bags and lips are placed by anatomy, and the shading in the folds is ambient
occlusion measured on that person's own head.

Out: assets/heads/heads.json (index), heads.bin (geometry), <name>.jpg (skin), skin-n.jpg (relief).
"""
import json, os, sys
import numpy as np
from PIL import Image, ImageFilter

SRC = next((a for a in sys.argv[1:] if not a.startswith('--')), '../makehuman')
OPT = dict(a[2:].split('=') for a in sys.argv[1:] if a.startswith('--') and '=' in a)
SIZE = int(OPT.get('size', 1024))
D = os.path.join(SRC, 'makehuman', 'data')
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'heads')
os.makedirs(OUT, exist_ok=True)
E = 'expression/units/caucasian/'

# ---- the people ------------------------------------------------------------------------------------
# sex, age, weight (-1 thin .. 1 heavy), the shape targets, and what the skin has been through
CAST = {
    'first': dict(sex='male', age=50, w=-.25, skin='c9ad95', t={'head/head-rectangular': .45, 'cheek/cheek-volume-decr': .8, 'cheek/cheek-bones-incr': .7, 'chin/chin-prominent-incr': .45, 'chin/chin-height-incr': .4, 'nose/nose-hump-incr': .35, 'nose/nose-scale-vert-incr': .3, 'mouth/mouth-scale-horiz-incr': .3, 'mouth/mouth-upperlip-volume-decr': .5, 'eyes/eye-bag-incr': .4, 'eyebrows/eyebrows-trans-down': .4, 'forehead/forehead-temple-decr': .5, 'mouth/mouth-laugh-lines-in': .6},
                  hair='2a2420', brow=1.05, stubble=.5, bags=.6, lines=.65, red=.25, scalp=.8),
    'ines': dict(sex='female', age=54, w=.45, skin='c49f86', t={'head/head-oval': .5, 'cheek/cheek-volume-incr': .5, 'mouth/mouth-lowerlip-volume-incr': .3, 'eyes/eye-bag-incr': .8, 'nose/nose-volume-incr': .35, 'nose/nose-point-down': .3, 'eyes/eye-corner2-down': .6, 'chin/chin-width-decr': .2, 'neck/neck-double-incr': .3},
                 hair='3b2f27', brow=.85, bags=1, lines=.8, red=.75, scalp=.9),
    'ottavio': dict(sex='male', age=46, w=-.8, skin='c9ae99', t={'head/head-rectangular': .7, 'head/head-scale-vert-incr': .25, 'cheek/cheek-volume-decr': 1, 'cheek/cheek-inner-decr': .5, 'nose/nose-scale-vert-incr': .5, 'nose/nose-scale-depth-incr': .45, 'nose/nose-point-down': .5, 'mouth/mouth-upperlip-volume-decr': .8, 'mouth/mouth-lowerlip-volume-decr': .5, 'ears/ear-scale-incr': .4, 'forehead/forehead-scale-vert-incr': .5, 'eyes/eye-push1-in': .4, 'chin/chin-triangle': .3},
                    hair='2b2622', brow=.8, stubble=.25, bags=.7, lines=.7, red=.15, scalp=.45, spots=.4),
    'anna': dict(sex='female', age=43, w=-.1, skin='b8937b', t={'head/head-square': .4, 'cheek/cheek-bones-incr': .8, 'cheek/cheek-volume-decr': .45, 'eyes/eye-corner2-down': .9, 'mouth/mouth-angles-down': .6, 'mouth/mouth-scale-horiz-decr': .3, 'nose/nose-width2-incr': .4, 'eyes/eye-bag-incr': .9, 'eyes/eye-scale-decr': .2, 'mouth/mouth-laugh-lines-in': .7, 'chin/chin-width-incr': .25},
                 hair='2d2622', brow=.95, bags=1, lines=.8, red=.7, scalp=1, spots=.3),
    'dario': dict(sex='male', age=26, w=-.5, skin='d0b09a', t={'head/head-invertedtriangular': .5, 'eyes/eye-scale-incr': .55, 'eyes/eye-height2-incr': .35, 'cheek/cheek-bones-incr': .65, 'cheek/cheek-volume-decr': .7, 'nose/nose-scale-horiz-decr': .4, 'nose/nose-greek-incr': .5, 'mouth/mouth-cupidsbow-incr': .6, 'mouth/mouth-scale-horiz-decr': .2, 'ears/ear-wing-incr': .55, 'chin/chin-width-decr': .3},
                  hair='1c1816', brow=1.15, stubble=.14, bags=.75, lines=.05, red=.3, scalp=1),
    'sergio': dict(sex='male', age=39, w=.75, skin='bb927b', t={'head/head-square': .4, 'head/head-fat-incr': .35, 'nose/nose-scale-horiz-incr': .6, 'nose/nose-volume-incr': .7, 'nose/nose-hump-incr': .3, 'eyes/eye-eyefold-down': .7, 'eyes/eye-scale-decr': .3, 'eyes/eye-bag-incr': 1, 'mouth/mouth-angles-down': .25, 'eyebrows/eyebrows-angle-down': .5},
                   hair='3a2e24', brow=1.3, stubble=.9, bags=.9, lines=.45, red=.95, scalp=1),
    'marta': dict(sex='female', age=31, w=-.55, skin='d3b6a2', t={'head/head-diamond': .6, 'cheek/cheek-bones-incr': 1, 'cheek/cheek-volume-decr': .8, 'nose/nose-hump-incr': .7, 'nose/nose-scale-vert-incr': .25, 'mouth/mouth-scale-horiz-incr': .45, 'mouth/mouth-upperlip-volume-incr': .3, 'chin/chin-width-incr': .4, 'chin/chin-prominent-incr': .3, 'eyes/eye-corner2-up': .7},
                  hair='3a2f28', brow=.9, bags=.55, lines=.15, red=.3, scalp=1, freckles=.35),
    'pino': dict(sex='male', age=37, w=-.35, skin='c09a80', t={'head/head-rectangular': .5, 'nose/nose-curve-convex': .8, 'nose/nose-scale-depth-incr': .5, 'cheek/cheek-volume-decr': .6, 'eyes/eye-push1-in': .5, 'eyes/eye-scale-decr': .3, 'mouth/mouth-lowerlip-volume-decr': .3, 'chin/chin-prominent-decr': .3, 'eyebrows/eyebrows-trans-down': .6},
                 hair='4a3a2a', brow=1.1, stubble=.9, bags=.8, lines=.65, red=.75, scalp=1),
    'gabri': dict(sex='male', age=21, w=-.6, skin='d8b8a4', t={'head/head-oval': .6, 'eyes/eye-scale-incr': .3, 'mouth/mouth-lowerlip-volume-incr': .6, 'mouth/mouth-upperlip-volume-incr': .5, 'nose/nose-point-up': .5, 'nose/nose-scale-vert-decr': .3, 'cheek/cheek-volume-decr': .3, 'ears/ear-wing-incr': .4, 'chin/chin-prominent-decr': .25},
                  hair='2b231d', brow=.95, stubble=.1, bags=.7, lines=0, red=.55, scalp=1, freckles=.8, acne=.7),
    'walter': dict(sex='male', age=46, w=.5, skin='b98d76', t={'head/head-square': .9, 'chin/chin-width-incr': .8, 'chin/chin-bones-incr': .6, 'chin/chin-cleft-incr': .5, 'nose/nose-scale-horiz-incr': .7, 'nose/nose-compression-compress': .4, 'nose/nose-trans-in': .25, 'eyes/eye-scale-decr': .45, 'eyebrows/eyebrows-trans-down': .8, 'mouth/mouth-upperlip-volume-decr': .6, 'mouth/mouth-scale-horiz-incr': .2, 'neck/neck-scale-horiz-incr': .6, 'forehead/forehead-nubian-decr': .2},
                   hair='35302a', brow=1.35, stubble=1, bags=.55, lines=.7, red=.8, scalp=1, spots=.25),
    'livia': dict(sex='female', age=28, w=-.7, skin='dcc4b4', t={'head/head-oval': .8, 'head/head-scale-horiz-decr': .3, 'eyes/eye-scale-incr': .7, 'eyes/eye-trans-out': .3, 'nose/nose-scale-horiz-decr': .5, 'mouth/mouth-scale-horiz-decr': .5, 'mouth/mouth-lowerlip-volume-incr': .25, 'chin/chin-triangle': .5, 'cheek/cheek-volume-decr': .4, 'forehead/forehead-scale-vert-incr': .4},
                  hair='17120f', brow=.6, bags=.9, lines=0, red=.2, scalp=1),
    'franco': dict(sex='male', age=45, w=1, skin='bf917a', t={'head/head-round': .7, 'head/head-fat-incr': .8, 'neck/neck-double-incr': .8, 'nose/nose-volume-incr': .8, 'nose/nose-nostrils-width-incr': .5, 'eyes/eye-scale-decr': .35, 'cheek/cheek-volume-incr': .7, 'mouth/mouth-lowerlip-volume-incr': .5, 'eyebrows/eyebrows-angle-up': .3, 'forehead/forehead-trans-forward': .3},
                   hair='2a201a', brow=1.25, stubble=.9, bags=.6, lines=.4, red=1, scalp=1),
    'don_remo': dict(sex='male', age=68, w=-.45, skin='cdb09c', t={'head/head-rectangular': .6, 'head/head-age-incr': .4, 'cheek/cheek-volume-decr': .7, 'nose/nose-scale-vert-incr': .5, 'nose/nose-volume-incr': .4, 'ears/ear-scale-incr': .7, 'eyes/eye-bag-incr': 1, 'eyes/eye-eyefold-down': .8, 'mouth/mouth-upperlip-volume-decr': .7, 'mouth/mouth-angles-down': .5, 'neck/neck-double-incr': .3},
                     hair='6b635a', brow=1, stubble=.35, bags=.9, lines=1, red=.6, scalp=.5, spots=.9),
    'the_widow': dict(sex='female', age=62, w=-.5, skin='cfb4a2', t={'head/head-oval': .5, 'cheek/cheek-bones-incr': .7, 'cheek/cheek-volume-decr': .9, 'mouth/mouth-upperlip-volume-decr': .6, 'mouth/mouth-angles-down': .6, 'eyes/eye-bag-incr': .9, 'eyes/eye-push1-in': .6, 'nose/nose-point-down': .4, 'eyes/eye-eyefold-down': .5},
                      hair='4a3f38', brow=.55, bags=1, lines=.95, red=.35, scalp=1, spots=.5),
    'tobia': dict(sex='male', age=26, w=-.35, skin='d2b29d', t={'head/head-oval': .5, 'eyes/eye-bag-incr': .5, 'nose/nose-hump-incr': .25, 'mouth/mouth-lowerlip-volume-incr': .2, 'cheek/cheek-volume-decr': .35, 'chin/chin-width-decr': .15},
                  hair='2e251f', brow=1, stubble=.45, bags=.9, lines=.05, red=.4, scalp=1),
}
ONLY = OPT.get('only', '').split(',') if OPT.get('only') else list(CAST)

# the facial actions (FACS), shared by everybody
ACTIONS = {
    'au1': [('eyebrows-left-inner-up', 1), ('eyebrows-right-inner-up', 1)],
    'au2': [('eyebrows-left-extern-up', 1), ('eyebrows-right-extern-up', 1)],
    'au4': [('eyebrows-left-down', 1), ('eyebrows-right-down', 1), ('nose-compression', .3)],
    'au5': [('eye-left-opened-up', 1), ('eye-right-opened-up', 1)],
    'au7': [('eye-left-slit', 1), ('eye-right-slit', 1)],
    'blink': [('eye-left-closure', 1), ('eye-right-closure', 1)],
    'au10': [('nose-left-elevation', 1), ('nose-right-elevation', 1), ('mouth-elevation', .6)],
    'au12': [('mouth-corner-puller', 1)],
    'au15': [('mouth-depression', 1)],
    'au20': [('mouth-retraction', 1)],
    'au23': [('mouth-compression', 1)],
    'open': [('mouth-open', 1)],
    'pucker': [('mouth-protusion', 1)],
    'part': [('mouth-upward-retraction', .8), ('mouth-part-later', .6)],
}

# ---- the base mesh ----------------------------------------------------------------------------------
V, VT, F, g = [], [], [], ''
for line in open(os.path.join(D, '3dobjs', 'base.obj')):
    p = line.split()
    if not p: continue
    if p[0] == 'v': V.append([float(x) for x in p[1:4]])
    elif p[0] == 'vt': VT.append([float(x) for x in p[1:3]])
    elif p[0] == 'g': g = p[1]
    elif p[0] == 'f': F.append((g, [tuple(int(n) - 1 for n in s.split('/')[:2]) for s in p[1:]]))
V, VT = np.array(V), np.array(VT)


_cache = {}
def target(name):
    """a sparse target as a full array; 'eyes/eye-x' and 'cheek/…' without a side mean both sides"""
    if name in _cache: return _cache[name]
    folder, base = name.rsplit('/', 1); paths = [os.path.join(D, 'targets', folder, base + '.target')]
    if not os.path.exists(paths[0]): paths = [os.path.join(D, 'targets', folder, s + base + '.target') for s in ('l-', 'r-')]
    out = np.zeros_like(V)
    for path in paths:
        for l in open(path):
            if l[0] == '#' or not l.strip(): continue
            q = l.split(); out[int(q[0])] += [float(x) for x in q[1:4]]
    _cache[name] = out; return out


CUT = 5.55
def group_faces(names, cut=-99): return [f for gg, f in F if gg in names and min(V[a][1] for a, b in f) > cut and max(abs(V[a][0]) for a, b in f) < 1.0]
skin_f = [f for f in group_faces({'body'}, CUT) if max(abs(V[a][0]) for a, b in f) < (.60 if min(V[a][1] for a, b in f) < 6.2 else 9) and max(V[a][1] for a, b in f) > 5.7 and np.mean([V[a][1] - .32 * abs(V[a][0]) * (abs(V[a][0]) > .45) for a, b in f]) > 5.62]
teeth_f = group_faces({'helper-upper-teeth', 'helper-lower-teeth'})
tongue_f = group_faces({'helper-tongue'})
lash_f = [f for gg, f in F if 'eyelashes' in gg]

# ---- UVs: the face island turned upright and magnified round the features; the hidden islands tucked in corners
def face_uv(u, v):
    # island: u .64 (crown) .. .995 (chin/neck), v .145 .. .855, the face centred on v .4825
    a, b = v - .4825, u
    s = np.sign(a) * np.power(np.abs(a) / .3375, .62) * .5 + .5                       # across the face
    t = np.clip((b - .64) / .355, 0, 1); k = .12; t = t + k * np.sin(2 * np.pi * (t - .0)) * -.9 / np.pi * .5
    return np.stack([s * .96 + .02, 1 - (t * .96 + .02)], -1)

def island(f):
    u = np.mean([VT[b][0] for a, b in f]); v = np.mean([VT[b][1] for a, b in f])
    if u > .6 and v > .14: return 'face'
    if u < .2: return 'lid'
    if v > .9: return 'neck'
    return 'mouth'


index, vmap, pos_i, uvs, parts = [], {}, [], [], []
def corner(a, uv, part):
    key = (a, round(uv[0], 5), round(uv[1], 5), part == 'lash')
    if key not in vmap: vmap[key] = len(pos_i); pos_i.append(a); uvs.append(uv); parts.append(part)
    return vmap[key]

tri_skin, tri_teeth, tri_lash = [], [], []
def emit(f, uvf, part, into):
    c = [corner(a, uvf(a, b), part) for a, b in f]
    for k in range(1, len(c) - 1): into.append((c[0], c[k], c[k + 1]))

BOX = {'mouth': (.004, .004, .085, .085), 'lid': (.915, .004, .08, .08), 'neck': (.3, .001, .4, .018), 'teeth': (.004, .95, .06, .045), 'tongue': (.936, .95, .06, .045)}
def boxed(name, src):
    x, y, w, h = BOX[name]; us = np.array([VT[b] for f in src for a, b in f]) if src else np.zeros((1, 2)); lo, hi = us.min(0), us.max(0)
    return lambda a, b: tuple(np.array([x, y]) + (VT[b] - lo) / np.maximum(hi - lo, 1e-6) * np.array([w, h]))

byisl = {}
for f in skin_f: byisl.setdefault(island(f), []).append(f)
for name, fs in byisl.items():
    fn = (lambda a, b: tuple(face_uv(VT[b][0], VT[b][1]))) if name == 'face' else boxed(name, fs)
    for f in fs: emit(f, fn, name, tri_skin)
for f in teeth_f: emit(f, boxed('teeth', teeth_f), 'teeth', tri_teeth)
for f in tongue_f: emit(f, boxed('tongue', tongue_f), 'tongue', tri_teeth)
for f in lash_f: emit(f, lambda a, b: tuple(VT[b]), 'lash', tri_lash)
pos_i = np.array(pos_i); uvs = np.array(uvs); parts = np.array(parts)
TRI = np.array(tri_skin + tri_teeth); LASH = np.array(tri_lash)
N = len(pos_i)
print('vertices', N, 'triangles', len(TRI), 'lashes', len(LASH), {k: len(v) for k, v in byisl.items()})

EYE = {s: [i for gg, f in F if gg == 'helper-%s-eye' % s for i, _ in f] for s in 'lr'}
EYE = {s: sorted(set(v)) for s, v in EYE.items()}

def shape(c):
    old = np.clip((c['age'] - 25) / 65, 0, 1) * 1.15; w = c['w']; P = V.copy(); sex = c['sex']
    for age, k in (('young', 1 - old), ('old', old)):
        if k <= 0: continue
        P += target('macrodetails/caucasian-%s-%s' % (sex, age)) * k
        heavy = 'maxweight' if w > 0 else 'minweight'
        P += target('macrodetails/universal-%s-%s-averagemuscle-averageweight' % (sex, age)) * k * (1 - abs(w))
        P += target('macrodetails/universal-%s-%s-averagemuscle-%s' % (sex, age, heavy)) * k * abs(w)
    for n, k in c['t'].items(): P += target(n) * k
    return P

def place(P):
    """into the rig's head space: metres, the pupils at y .132, the face on +z"""
    eyes = [P[EYE[s]].mean(0) for s in 'lr']; mid = (eyes[0] + eyes[1]) / 2
    k = .1 * (.0645 / (np.linalg.norm(eyes[0] - eyes[1]) * .1)) ** .55                    # keep some of the real difference in width
    o = np.array([0, mid[1], mid[2]]); M = lambda A: (A - o) * k + np.array([0, .132, .071])
    return M(P), [M(e) for e in eyes], k

# ---- a map from every texel to the face ---------------------------------------------------------------
def raster(tri, uv, size):
    fid = np.full((size, size), -1, np.int32); bar = np.zeros((size, size, 3), np.float32); px = uv * size
    for i, (a, b, c) in enumerate(tri):
        A, B, C = px[a], px[b], px[c]; x0, y0 = np.floor(np.minimum(np.minimum(A, B), C) - 1).astype(int); x1, y1 = np.ceil(np.maximum(np.maximum(A, B), C) + 1).astype(int)
        x0, y0 = max(0, x0), max(0, y0); x1, y1 = min(size - 1, x1), min(size - 1, y1)
        den = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1])
        if abs(den) < 1e-9 or x1 < x0 or y1 < y0: continue
        X, Y = np.meshgrid(np.arange(x0, x1 + 1) + .5, np.arange(y0, y1 + 1) + .5)
        l0 = ((B[1] - C[1]) * (X - C[0]) + (C[0] - B[0]) * (Y - C[1])) / den; l1 = ((C[1] - A[1]) * (X - C[0]) + (A[0] - C[0]) * (Y - C[1])) / den; l2 = 1 - l0 - l1
        e = -.08; m = (l0 >= e) & (l1 >= e) & (l2 >= e); inside = (l0 >= 0) & (l1 >= 0) & (l2 >= 0)
        fr = fid[y0:y1 + 1, x0:x1 + 1]; m &= (fr < 0) | inside
        fr[m] = i; bar[y0:y1 + 1, x0:x1 + 1][m] = np.stack([l0, l1, l2], -1)[m]
    return fid, bar

fid, bar = raster(TRI, uvs, SIZE)
mask = fid >= 0; ft = TRI[fid[mask]]; fb = bar[mask]
lerp3 = lambda A: (A[ft] * fb[..., None]).sum(1) if A.ndim == 2 else (A[ft] * fb).sum(1)

def normals(P, tri):
    n = np.zeros_like(P); fn = np.cross(P[tri[:, 1]] - P[tri[:, 0]], P[tri[:, 2]] - P[tri[:, 0]]); [np.add.at(n, tri[:, k], fn) for k in range(3)]
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)

# template space: the average face, where the anatomy is known; the masks are drawn once, there
T0 = V + target('macrodetails/caucasian-male-young') * .5 + target('macrodetails/caucasian-female-young') * .5
T, TE, _ = place(T0); T = T[pos_i]; Q = lerp3(T); tx, ty, tz = Q.T; ax = np.abs(tx)
QN = lerp3(normals(T0[pos_i], TRI)); PART = parts[ft[:, 0]]
def mag(*names):
    m = sum(np.linalg.norm(target(n), axis=1) for n in names); m = m / m.max(); return lerp3(m[pos_i])
ss = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
bell = lambda x, c, w: np.exp(-((x - c) / w) ** 2)

rng = np.random.default_rng(7)
def noise3(p, f, seed):
    r = np.random.default_rng(seed); G = r.random((64, 64, 64)).astype(np.float32); q = p * f + 100; i = np.floor(q).astype(int); t = q - i; t = t * t * (3 - 2 * t); out = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1): out = out + G[(i[:, 0] + dx) & 63, (i[:, 1] + dy) & 63, (i[:, 2] + dz) & 63] * (t[:, 0] if dx else 1 - t[:, 0]) * (t[:, 1] if dy else 1 - t[:, 1]) * (t[:, 2] if dz else 1 - t[:, 2])
    return out
fbm = lambda p, f, seed, o=4: sum(noise3(p, f * 2 ** k, seed + k) * .5 ** k for k in range(o)) / sum(.5 ** k for k in range(o))
def spots(p, f, seed, r=.32):
    """scattered soft dots: the distance to one random point per cell"""
    q = p * f + 50; i = np.floor(q).astype(int); best = np.full(len(p), 9., np.float32); size = np.zeros(len(p), np.float32); R = np.random.default_rng(seed).random((32, 32, 32, 4)).astype(np.float32)
    for dx in (-1, 0, 1):
        for dy in (-1, 0, 1):
            for dz in (-1, 0, 1):
                c = i + [dx, dy, dz]; h = R[c[:, 0] & 31, c[:, 1] & 31, c[:, 2] & 31]; d = np.linalg.norm(q - (c + h[:, :3]), axis=1); m = d < best; best[m] = d[m]; size[m] = h[m, 3]
    return np.clip(1 - best / (r * (.4 + size)), 0, 1)

face = PART == 'face'
lipm = mag('mouth/mouth-lowerlip-volume-incr', 'mouth/mouth-upperlip-volume-incr')
# the lips' outline in the template: a cupid's bow above, a full curve below
LX = .0265; my = .0665
up = my + .0074 * np.sqrt(np.clip(1 - (ax / LX) ** 2, 0, 1)) * (1 - .32 * bell(ax, 0, .0035)); lo = my - .0098 * np.clip(1 - (ax / LX) ** 2, 0, 1) ** .7
NOISE = {k: fbm(Q, f, s, o) for k, f, s, o in (('big', 28, 11, 4), ('mid', 110, 23, 3), ('pore', 900, 41, 2), ('fine', 420, 57, 3))}
PORE = spots(Q, 620, 5, .42); PORE2 = spots(Q, 950, 6, .4)

def find_lips():
    """where the mouth really is: the seam between the lips, from the mouth-open target"""
    o = target(E + 'mouth-open')[pos_i][:, 1]; m = (parts == 'face') & (np.abs(T[:, 0]) < .004) & (T[:, 2] > .07)
    ys, os_ = T[m][:, 1], o[m]; k = np.argsort(ys); ys, os_ = ys[k], os_[k]; j = np.argmax(np.diff(os_)); return (ys[j] + ys[j + 1]) / 2
MY = find_lips(); print('mouth at', round(MY, 4)); up += MY - my; lo += MY - my

def occlusion(P, Nn, dirs=110, res=300):
    """how much sky each point of the skin sees, from its own head's depth in many directions"""
    r = np.random.default_rng(3); acc = np.zeros(len(P), np.float32); wsum = np.zeros(len(P), np.float32); step = slice(None)
    for i in range(dirs):
        z = 1 - 2 * (i + .5) / dirs; a = i * 2.399963; s = np.sqrt(1 - z * z); d = np.array([s * np.cos(a), s * np.sin(a), z]); d = d if d[1] > -.75 else d * [1, -1, 1]
        h = np.array([0, 1, 0]) if abs(d[1]) < .9 else np.array([1, 0, 0]); u = np.cross(h, d); u /= np.linalg.norm(u); v = np.cross(d, u)
        X = ((P @ u + .2) / .4 * res).astype(int).clip(0, res - 1); Y = ((P @ v + .2) / .4 * res).astype(int).clip(0, res - 1); Z = P @ d; key = Y * res + X
        buf = np.full(res * res, -9, np.float32); np.maximum.at(buf, key, Z); buf = buf.reshape(res, res); b = buf.copy()
        for q in ((0, 1), (1, 0)): b = np.maximum(b, np.roll(buf, 1, q)); b = np.maximum(b, np.roll(buf, -1, q))
        w = np.clip(Nn @ d, 0, 1); acc += w * (Z >= b.ravel()[key] - .0035 - .004 * (1 - w)); wsum += w
    return acc / np.maximum(wsum, 1e-5)

BROW = lambda x: .1535 + .0055 * np.sin(np.clip((x - .012) / .045, 0, 1) * np.pi * .8) - .003 * ss(x, .042, .062)

def hexrgb(h): return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)]) / 255
lin = lambda c: np.power(c, 2.2)
def smooth(img, px): return np.asarray(Image.fromarray((np.clip(img, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(px))).astype(np.float32) / 255

def strokes(cv, starts, dirs, L, col, al, wid):
    """hairs, drawn straight into the texture, a few texels at a time"""
    for (x, y), (dx, dy), l, c, a, w in zip(starts, dirs, L, col, al, wid):
        n = max(3, int(l * 1.6)); t = np.linspace(0, 1, n); X = x + dx * l * t; Y = y + dy * l * t
        for xx, yy, q in zip(X, Y, 1 - t * .75):
            i, j = int(yy), int(xx)
            for di in (0, 1):
                for dj in (0, 1):
                    if 0 <= i + di < SIZE and 0 <= j + dj < SIZE:
                        k = min(1, a * q * w) * max(0, 1 - abs(yy - (i + di))) * max(0, 1 - abs(xx - (j + dj)))
                        cv[i + di, j + dj] = cv[i + di, j + dj] * (1 - k) + c * k

def texels_at(xs, ys):
    """the texel of the front of the template face at (x, y)"""
    f = np.where(face & (tz > .02) & (QN[:, 2] > .05))[0]; G = np.full((520, 420), -1); gx = ((tx[f] + .105) / .0005).astype(int).clip(0, 419); gy = ((ty[f] + .02) / .0005).astype(int).clip(0, 519); G[gy, gx] = f
    yy, xx = np.where(mask); out = []
    for x, y in zip(xs, ys):
        i, j = int((y + .02) / .0005), int((x + .105) / .0005); s = G[max(0, i - 2):i + 3, max(0, j - 2):j + 3]; s = s[s >= 0]
        out.append((xx[s[0]], yy[s[0]]) if len(s) else None)
    return out

def paint(name, c, P):
    r = np.random.default_rng(sum(map(ord, name)) * 7); fem = c['sex'] == 'female'; base = lin(hexrgb(c['skin'])); hair = lin(hexrgb(c['hair'])); n = len(Q)
    big, mid, pore, fine = (NOISE[k] for k in ('big', 'mid', 'pore', 'fine')); jitter = Q + r.random(3) * .5
    own = fbm(jitter, 45, 91, 3)
    col = np.tile(base, (n, 1)).astype(np.float32); L = lambda k, m, to: k * (1 - m[:, None]) + np.asarray(to, np.float32) * m[:, None]
    # the three zones of a face: the brow yellower, the middle redder, the jaw cooler (bluer in men)
    col = L(col, .16 * ss(ty, .15, .185) * face, base * [1.02, 1.0, .82])
    red = c['red']; rd = np.clip(bell(ax, .034, .02) * bell(ty, .098, .019) * .75 + bell(ax, 0, .013) * bell(ty, .098, .013) * .95 * (tz > .08) + ss(ax, .066, .074) * bell(tz, .0, .03) * bell(ty, .11, .035) * .8 + .28 * bell(ty, .03, .012) * bell(ax, 0, .02), 0, 1)
    col = L(col, np.clip(rd * (.25 + .5 * red) * (.65 + .7 * own), 0, .8), base * [1.02, .6, .53])
    if red > .7:   # broken capillaries over the cheeks and the wings of the nose
        ve = np.abs(fbm(jitter, 210, 33, 3) - .5); col = L(col, np.clip(1 - ve / .02, 0, 1) * np.clip(rd - .25, 0, 1) * .5 * red, base * [.85, .3, .3])
    # blotches, uneven melanin
    col *= (1 + (big - .5)[:, None] * [.34, .46, .5]) * (1 + (mid - .5)[:, None] * [.12, .18, .2])
    # the eyes: thin skin, blue-violet below, brown above, the lid itself pinker
    b = c['bags']; under = bell(ax, .031, .0165) * bell(ty, .1175, .0075); col = L(col, np.clip(under * (.3 + .58 * b), 0, .85), base * [.56, .42, .46])
    sock = bell(ax, .030, .019) * bell(ty, .1395, .0085); col = L(col, np.clip(sock * (.3 + .4 * b), 0, .75), base * [.62, .42, .37]); inner = bell(ax, .0145, .006) * bell(ty, .131, .009); col = L(col, inner * .45, base * [.62, .36, .34])
    lid = (PART == 'lid'); col[lid] = base * [.75, .36, .33]
    # the lid margins, wet and pink, and the line of the lashes
    rim = np.exp(-((np.hypot((ax - .0322) / 1.0, (ty - .1318) * 1.9) - .0152) / .0022) ** 2) * (tz > .055); col = L(col, rim * (.42 if not fem else .62), base * [.35, .2, .17])
    # lips
    inlip = np.minimum(ss(ty, 0, 1) * 0 + ss((ty - lo), -.0012, .0016), ss((up - ty), -.0012, .0016)) * (ax < LX + .001) * (tz > .05) * face
    lipcol = base * ([.72, .33, .32] if fem else [.68, .42, .38]); inlip = inlip * (.82 if fem else .6)
    wr = .5 + .5 * np.sin(tx * 5200 + 3 * fine * 6); col = L(col, inlip, lipcol); col *= (1 - inlip * .22 * wr * (fine))[:, None]
    seam = bell(ty, MY, .0011) * (ax < LX - .001) * (tz > .05); col = L(col, seam * .75, base * [.2, .08, .07])
    # lines: forehead, between the brows, crow's feet, from the nose to the mouth, the neck
    ln = c['lines']; H = np.zeros(n, np.float32)
    wob = (mid - .5) * .004 + (big - .5) * .008
    for k, y in enumerate((.1735, .1815, .1895)): H += np.clip(1 - np.abs(ty + wob - y - 3 * tx * tx) / .0009, 0, 1) * bell(ax, .004, .034) * (.95 - .2 * k)
    H += np.clip(1 - np.abs(ax - .0075 - (ty - .15) * .22 + wob * .4) / .0010, 0, 1) * bell(ty, .1535, .0075) * .9
    for k in (-1, 0, 1): H += np.clip(1 - np.abs((ty - .1315) - k * .0045 - (ax - .05) * k * .5 + wob * .5) / .0007, 0, 1) * ss(ax, .0475, .051) * (1 - ss(ax, .058, .064)) * .9
    nl = .0195 + .0095 * ss(-ty, -.092, -.058); H += np.clip(1 - np.abs(ax - nl + wob * .4) / .0015, 0, 1) * ss(ty, .054, .066) * (1 - ss(ty, .088, .094)) * 1.15
    H += np.clip(1 - np.abs(ty + wob - .1115 - (ax - .03) ** 2 * 6) / .0010, 0, 1) * bell(ax, .028, .014) * (.4 + .6 * b)
    for y in (.018, .002): H += np.clip(1 - np.abs(ty + wob * 1.4 - y + tz * .12 - .006) / .0012, 0, 1) * (ty < .03) * .6
    H = np.clip(H, 0, 1) * face; hl = H * np.clip(.12 + ln, 0, 1); col = L(col, hl * .5, base * [.42, .25, .22])
    # pores, darker in the T of the face
    tzone = np.clip(bell(ax, .0, .02) * ss(ty, .07, .09) + bell(ax, .03, .018) * bell(ty, .095, .018), 0, 1); col *= (1 - PORE * (.05 + .13 * tzone))[:, None]; col *= (1 + (pore - .5) * .1)[:, None]
    if c.get('freckles'): fr = np.maximum(spots(jitter, 300, 71, .34), spots(jitter, 430, 72, .3)); col = L(col, ss(fr, .1, .7) * c['freckles'] * np.clip(bell(ty, .108, .022) * bell(ax, .02, .032), 0, 1) * .62, base * [.55, .33, .22])
    if c.get('spots'): sp = spots(jitter, 75, 81, .16) * (big > .45); col = L(col, ss(sp, .05, .5) * c['spots'] * .5 * (1 - bell(ax, .0, .02) * .5) * face, base * [.52, .34, .24])
    if c.get('acne'): sp = spots(jitter, 110, 85, .14); m = np.clip(bell(ax, .044, .018) * bell(ty, .075, .025) + bell(ty, .18, .012) * .6, 0, 1); col = L(col, ss(sp, .05, .6) * c['acne'] * m * .75, base * [.9, .36, .32])
    mo = spots(jitter, 42, 95, .055); col = L(col, ss(mo, .2, .5) * .75 * face, base * [.25, .15, .11])
    # beard: where it grows, a blue-grey under the skin and a dot for every hair
    beard = np.zeros(n)
    if c.get('stubble'):
        jaw = ss(ax, 0, .001); top = .0775 + .042 * ss(ax, .034, .064) + (big - .5) * .012
        beard = ss(top - ty, -.003, .008) * ss(ty, .002, .024) * (tz > -.012) * (1 - inlip); beard = np.maximum(beard * (1 - .8 * bell(ax, .024, .007) * bell(ty, .074, .008)), bell(ty, .0785, .0055) * (ax < .027) * .95 * (1 - inlip)) * face
        s = c['stubble']; g_ = base * .35 + hair * .5 + np.array([.0, .004, .010]); col = L(col, beard * s * .42, g_); dots = np.maximum(PORE2, spots(Q, 1150, 8, .42)); col = L(col, ss(dots, .3, .75) * beard * min(1, s * 1.1) * .72, hair * 1.1)
    # the scalp under the hair is dark with it: no pale skull between the locks
    line = .196 + .010 * bell(ax, .03, .02) - .062 * ss(ax, .046, .066) + (fine - .5) * .010; sc = np.where(tz > .012, ss(ty - line, -.006, .006), ss(ty - (.075 + .05 * ss(tz, -.03, .012) + (fine - .5) * .012), -.012, .012)) * (1 - ss(ax, .0735, .078) * bell(ty, .115, .035) * (tz > -.03)) * face
    if name == 'ottavio': sc = sc * np.where(ty > .17, .12, 1)
    if name == 'don_remo': sc = sc * np.where((ty > .19) & (tz > -.03), .25, 1)
    col = L(col, sc * c['scalp'] * .9, hair * .9 + base * .06)
    inner = (PART == 'mouth'); col[inner] = np.array([.13, .035, .032]) * (1 + (mid[inner] - .5)[:, None]); teeth = PART == 'teeth'; col[teeth] = lin(np.array([.80, .74, .60])) * (.82 + .3 * mid[teeth])[:, None]; ton = PART == 'tongue'; col[ton] = np.array([.30, .085, .08]) * (.8 + .5 * fine[ton])[:, None]
    # the shading of the folds, warm because light comes through skin
    ao = occlusion(lerp3(P), lerp3(normals(P, TRI))); ao = np.where(PART == 'mouth', .5, np.where((PART == 'teeth') | (PART == 'tongue'), .75, ao)); a2 = np.clip(ao * 1.12, 0, 1)[:, None]; col *= np.concatenate([np.power(a2, .75), np.power(a2, 1.12), np.power(a2, 1.2)], 1)
    img = np.tile(base.astype(np.float32), (SIZE, SIZE, 1)); img[mask] = col
    # eyebrows, hair by hair, along the ridge
    bw = c['brow']; nn = int((420 if fem else 640) * bw); u = r.random(nn); xs = .011 + u * (.045 if fem else .046); sd = np.where(r.random(nn) < .5, -1, 1); thick = (.0026 if fem else .0043) * bw * (1.05 - .7 * u ** 2)
    ys = BROW(xs) + (r.random(nn) - .5) * 2 * thick; p0 = texels_at(sd * xs, ys); ang = np.radians(np.interp(u, [0, .25, 1], [75, 30, -12]) + r.normal(0, 9, nn)); l3 = (.0055 if fem else .0072) * (.7 + .5 * r.random(nn))
    p1 = texels_at(sd * (xs + np.cos(ang) * l3 * .5), ys + np.sin(ang) * l3 * .5); st, di, le = [], [], []
    for a, bb in zip(p0, p1):
        if a is None or bb is None: continue
        v = np.array([bb[0] - a[0], bb[1] - a[1]], float); q = np.hypot(*v)
        if 0 < q < 60: st.append(a); di.append(v / q); le.append(q * 2)
    k = len(st); strokes(img, st, di, le, [hair * (.22 + .4 * r.random()) for _ in range(k)], .7 + .3 * r.random(k), np.full(k, 1.7 if not fem else 1.35))
    # bleed the edges outwards so the seams never show through mipmaps
    m = mask.copy()
    for _ in range(10):
        for q, s in ((0, 1), (0, -1), (1, 1), (1, -1)): mm = np.roll(m, s, q) & ~m; img[mm] = np.roll(img, s, q)[mm]; m |= mm
    out = np.power(np.clip(img, 0, 1), 1 / 2.2); return Image.fromarray((out * 255).astype(np.uint8)), H, beard

# ---- run ----------------------------------------------------------------------------------------------
if __name__ == '__main__':
    morphs = {}
    for k, parts_ in ACTIONS.items():
        d = sum(target(E + n) * w for n, w in parts_)[pos_i] * .1; hot = np.where(np.linalg.norm(d, axis=1) > 2e-5)[0]; morphs[k] = (hot, d[hot])
    blob, meta = bytearray(), {'count': N, 'heads': {}, 'morphs': {}, 'size': SIZE}
    def put(a): off = len(blob); blob.extend(a.tobytes()); blob.extend(b'\0' * (-len(blob) % 4)); return off
    Q16 = 32767 / .3
    meta['uv'] = put((np.clip(uvs, 0, 1) * 65535).astype('<u2')); meta['index'] = [put(TRI.astype('<u2')), len(tri_skin) * 3, len(tri_teeth) * 3]; meta['lash'] = [put(LASH.astype('<u2')), len(LASH) * 3]
    # the seam vertices that are really one point, so that their normals can be welded
    meta['weld'] = put(np.unique(pos_i, return_inverse=True)[1].astype('<u2'))
    # where every vertex lies on the average face: hairlines and beards are laid out in these coordinates
    meta['template'] = put((T * Q16).round().clip(-32767, 32767).astype('<i2')); meta['part'] = put(np.array([{'face': 0, 'neck': 1}.get(p, 2) for p in parts], '<u1'))
    for k, (hot, d) in morphs.items(): meta['morphs'][k] = [put(hot.astype('<u2')), put((d * 32767 / .05).round().astype('<i2')), len(hot)]
    for name, c in CAST.items():
        P, eyes, k = place(shape(c)); er = np.mean([np.linalg.norm(P[EYE[s]] - e, axis=1).max() for s, e in zip('lr', eyes)]); Ph = P[pos_i]
        meta['heads'][name] = {'pos': put((Ph * Q16).round().clip(-32767, 32767).astype('<i2')), 'eyes': [[round(float(x), 5) for x in e] for e in eyes], 'er': round(float(er), 5), 'female': c['sex'] == 'female', 'age': c['age'], 'hair': c['hair'], 'skin': c['skin']}
        if name in ONLY: img, H, beard = paint(name, c, Ph); img.save(os.path.join(OUT, name + '.jpg'), quality=86, optimize=True, progressive=True); print(name, 'eye radius', round(er * 1000, 2), 'mm', flush=True)
    open(os.path.join(OUT, 'heads.bin'), 'wb').write(blob); json.dump(meta, open(os.path.join(OUT, 'heads.json'), 'w'), separators=(',', ':'))
    # relief shared by everyone: pores, the grain of the skin, a few lines. A height map turned into a normal map
    h = np.zeros((SIZE, SIZE), np.float32) + .5; hv = .5 - PORE * .16 + (NOISE['fine'] - .5) * .22 + (NOISE['pore'] - .5) * .10; hv = np.where(PART == 'face', hv, .5); h[mask] = hv
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 1.6; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 1.6; nz = np.ones_like(h); ln = np.sqrt(gx * gx + gy * gy + 1); nm = np.stack([-gx / ln, -gy / ln, nz / ln], -1) * .5 + .5
    Image.fromarray((nm * 255).astype(np.uint8)).save(os.path.join(OUT, 'skin-n.jpg'), quality=82); print('bytes', len(blob))
