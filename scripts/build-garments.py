#!/usr/bin/env python3
"""Cuts the clothes of the cast.

  python3 scripts/build-garments.py path/to/makehuman

The body is MakeHuman's (CC0 1.0): man, heavy man, woman. It is set on the proportions of the game's own
skeleton, smoothed and let out until it hangs like cloth, then cut as a tailor would cut it: shirt, open or
buttoned jacket with its lapels, trousers, collars, bare forearms. Everything is weighted to the joints that
rig.js already moves, for a body of height 1 and girth 1 (the game scales each person).
Out: assets/heads/garments.json, garments.bin
"""
import json, os, re, sys
import numpy as np

SRC = next((a for a in sys.argv[1:] if not a.startswith('--')), '../makehuman'); D = os.path.join(SRC, 'makehuman', 'data')
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'heads')
ss = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1)); lerp = lambda a, b, t: a + (b - a) * t

V, F, g, J = [], [], '', {}
for line in open(os.path.join(D, '3dobjs', 'base.obj')):
    p = line.split()
    if not p: continue
    if p[0] == 'v': V.append([float(x) for x in p[1:4]])
    elif p[0] == 'g': g = p[1]
    elif p[0] == 'f':
        f = [int(s.split('/')[0]) - 1 for s in p[1:]]
        if g == 'body': F.append(f)
        elif g.startswith('joint-'): J.setdefault(g[6:], set()).update(f)
V = np.array(V); J = {k: sorted(v) for k, v in J.items()}
TRI = np.array([(f[0], f[k], f[k + 1]) for f in F for k in range(1, len(f) - 1)])

BONES = ['hips', 'spine', 'chest', 'neck', 'sh0', 'el0', 'wr0', 'sh1', 'el1', 'wr1', 'th0', 'kn0', 'an0', 'th1', 'kn1', 'an1']
def bone_of(n):
    s = '1' if n.endswith('.L') else '0'; b = n.split('.')[0]
    if b in ('root', 'pelvis'): return 'hips'
    if b in ('spine05', 'spine04'): return 'spine'
    if b in ('spine03', 'spine02', 'spine01', 'breast', 'clavicle', 'shoulder01') or b.startswith('neck'): return 'chest'
    for a, c in (('upperarm', 'sh'), ('lowerarm', 'el'), ('upperleg', 'th'), ('lowerleg', 'kn'), ('foot', 'an'), ('toe', 'an'), ('wrist', 'wr'), ('finger', 'wr'), ('metacarpal', 'wr')):
        if b.startswith(a): return c + s
    return 'neck'
WT = np.zeros((len(V), len(BONES)))
for n, lst in json.load(open(os.path.join(D, 'rigs', 'default_weights.mhw')))['weights'].items():
    b = BONES.index(bone_of(n)); a = np.array(lst); np.add.at(WT[:, b], a[:, 0].astype(int), a[:, 1])
WT /= np.maximum(WT.sum(1, keepdims=True), 1e-9)
# the hands, joint by joint: thumb, index .. little finger, three bones each
FB = ['f%s%d%d' % (s, i, j) for s in '01' for i in range(5) for j in range(3)]; ALL = BONES + FB; WF = np.zeros((len(V), len(ALL)))
for n, lst in json.load(open(os.path.join(D, 'rigs', 'default_weights.mhw')))['weights'].items():
    m = re.match(r'finger(\d)-(\d)\.([LR])', n); b = ALL.index('f%s%d%d' % ('1' if m[3] == 'L' else '0', int(m[1]) - 1, int(m[2]) - 1)) if m else BONES.index(bone_of(n)); a = np.array(lst); np.add.at(WF[:, b], a[:, 0].astype(int), a[:, 1])
WF /= np.maximum(WF.sum(1, keepdims=True), 1e-9)
SK = json.load(open(os.path.join(D, 'rigs', 'default.mhskel'))); FING = [(.027, .041, .042), (.009, .046, .046), (-.009, .043, .043), (-.026, .035, .035)]

def target(n):
    o = np.zeros_like(V)
    for l in open(os.path.join(D, 'targets', n + '.target')):
        if l[0] != '#' and l.strip(): q = l.split(); o[int(q[0])] += [float(x) for x in q[1:4]]
    return o
def body(sex, w):
    P = V + target('macrodetails/caucasian-%s-young' % sex) * .6 + target('macrodetails/caucasian-%s-old' % sex) * .4
    for age, k in (('young', .6), ('old', .4)):
        P += target('macrodetails/universal-%s-%s-averagemuscle-averageweight' % (sex, age)) * k * (1 - abs(w))
        if w: P += target('macrodetails/universal-%s-%s-averagemuscle-%s' % (sex, age, 'maxweight' if w > 0 else 'minweight')) * k * abs(w)
    return P

# neighbours, for smoothing (rows of a sparse matrix, the body only)
import scipy.sparse as sp
from scipy.spatial import cKDTree
ed = np.concatenate([[(f[i], f[(i + 1) % len(f)]) for i in range(len(f))] for f in F]); ed = np.concatenate([ed, ed[:, ::-1]])
A = sp.coo_matrix((np.ones(len(ed)), (ed[:, 0], ed[:, 1])), shape=(len(V),) * 2).tocsr(); A.data[:] = 1; deg = np.maximum(np.asarray(A.sum(1)).ravel(), 1); A = sp.diags(1 / deg) @ A
def smooth(P, n, lam=.5, mask=None):
    for _ in range(n): Q = A @ P; P = P + (Q - P) * lam * (1 if mask is None else mask[:, None])
    return P
def normals(P):
    a, b, c = P[TRI[:, 0]], P[TRI[:, 1]], P[TRI[:, 2]]; n = np.cross(b - a, c - a); N = np.zeros_like(P)
    for k in range(3): np.add.at(N, TRI[:, k], n)
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)

# ---- the trunk the rest of the game measures against (anatomy.js, trunkRings) ----
def section(fem, heavy):
    b = .035 if heavy else 0; hip, waist, chest = (.19, .128, .158) if fem else (.172, .152, .172)
    R = [(-.135, hip * .8, .075, .1), (-.1, hip * .9, .085, .125), (-.05, hip * .97, .092, .13), (0, hip, .098, .122), (.05, hip * .95, .1, .108), (.12, waist * 1.03, .104 + b, .092), (.19, waist, .108 + b * 1.3, .09), (.27, chest * .9, .114 + b, .095), (.34, chest * .94, .118 + (.004 if fem else 0), .1), (.39, chest * .97, .118 if fem else .126, .105), (.46, chest * 1.01, .12 if fem else .13, .11), (.9, chest * 1.01, .12 if fem else .13, .11)]
    R = np.array(R); return lambda y: [np.interp(y, R[:, 0], R[:, i]) for i in (1, 2, 3)]

def canonical(sex, w):
    """MakeHuman's body on the game's joints, arms still held away from the sides"""
    P = body(sex, w); jt = lambda n: P[J[n]].mean(0); fem = sex == 'female'; sec = section(fem, w > .5)
    hipL, shL = jt('l-upper-leg'), jt('l-shoulder'); neck = jt('neck'); s0 = .107; out0 = {}; C = {}
    y = np.interp(P[:, 1], [hipL[1] - 3, hipL[1], shL[1], neck[1], neck[1] + 1], [-.3, 0, .51, .575, .675])
    # the trunk's half breadths, front and back, height by height
    tr = (WT[:, [4, 5, 6, 7, 8, 9]].sum(1) < .04) & (WT[:, [11, 12, 14, 15]].sum(1) < .01) & (WT[:, 3] < .5) & ~np.isin(np.arange(len(V)), sum([J[k] for k in J], [])) & np.isin(np.arange(len(V)), TRI); ys = np.arange(0, .5, .02); a, zf, zb = [], [], []
    for q in ys:
        m = tr & (abs(y - q) < .018); a.append(np.percentile(abs(P[m, 0]), 99)); zf.append(np.percentile(P[m, 2], 98)); zb.append(np.percentile(P[m, 2], 2))
    a, zf, zb = [np.convolve(np.pad(v, 2, mode='edge'), np.ones(5) / 5, 'valid') for v in (a, zf, zb)]; zc = (zf * .47 + zb * .53)
    q = np.clip(y, 0, .45); A0, B0, C0 = sec(q); ra = A0 / np.interp(q, ys, a); rf = B0 / (np.interp(q, ys, zf) - np.interp(q, ys, zc)); rb = C0 / (np.interp(q, ys, zc) - np.interp(q, ys, zb)); zcy = np.interp(q, ys, zc)
    rs = .21 / shL[0]; zsh = lerp(zcy, shL[2], ss(y, .4, .5) * .6); rx = lerp(ra, rs, ss(y, .36, .46) * ss(abs(P[:, 0]), .8, 1.5)); dz = P[:, 2] - zsh
    nk = ss(y, .54, .6); trunk = np.stack([P[:, 0] * lerp(rx, .112, nk), y, dz * lerp(np.where(dz > 0, rf, rb), .112, nk)], 1)
    out = trunk * WT[:, [0, 1, 2, 3]].sum(1, keepdims=True)
    for b, p in (('hips', (0, 0, 0)), ('spine', (0, 0, 0)), ('chest', (0, .27, 0)), ('neck', (0, .57, 0))): C[b] = (np.eye(3), np.array(p, float))
    for s, m in (('1', 'l'), ('0', 'r')):
        sd = 1 if s == '1' else -1
        for chain, j0 in (((('sh', m + '-shoulder', m + '-elbow', .3), ('el', m + '-elbow', m + '-hand', .27), ('wr', m + '-hand', m + '-hand-2', .09)), (sd * .21, .51, 0)), ((('th', m + '-upper-leg', m + '-knee', .44), ('kn', m + '-knee', m + '-ankle', .43), ('an', m + '-ankle', m + '-foot-1', .09)), (sd * .09, 0, 0))):
            o = np.array(j0, float)
            for b, a0, a1, L in chain:
                p0, p1 = jt(a0), jt(a1); d = p1 - p0; ln = np.linalg.norm(d); d = d / ln
                if b == 'an': d = np.array([0, -1., 0])
                Y = -d; Z = np.array([0, 0, 1.]) - Y * Y[2]; Z /= np.linalg.norm(Z); R = np.stack([np.cross(Y, Z), Y, Z], 1)
                loc = (P - p0) @ R; loc = loc * [s0, L / ln if b not in ('an', 'wr') else s0, s0]; w1 = WT[:, BONES.index(b + s)]; out0[(b, s)] = loc @ R.T + o
                out += (loc @ R.T + o) * w1[:, None]; C[b + s] = (R, o.copy()); o = o + R @ np.array([0, -L, 0])
    # the hands, on the finger joints of anatomy.js (buildHand)
    hs = .91 if fem else 1; hand = np.zeros_like(P)
    for s, m, sd in (('1', 'L', 1), ('0', 'R', -1)):
        bj = lambda i, j, e='head': P[SK['joints']['finger%d-%d.%s____%s' % (i + 1, j + 1, m, e)]].mean(0); w0 = jt(('l' if s == '1' else 'r') + '-hand'); kn = [bj(i, 0) for i in range(1, 5)]
        Y = w0 - (kn[1] + kn[2]) / 2; ly = np.linalg.norm(Y); Y /= ly; X = (kn[3] - kn[0]) * sd; X -= Y * (X @ Y); lx = np.linalg.norm(X); X /= lx; Z = np.cross(X, Y); R0 = np.stack([X, Y, Z], 1); Re, oe = C['el' + s]; o = oe + Re @ np.array([0, -.27, 0]); sc = np.array([.053 * hs / lx, .086 * hs / ly, .104 * hs])
        hand += (((P - w0) @ R0) * sc @ R0.T + o) * WF[:, BONES.index('wr' + s)][:, None]; hand += out0[('el', s)] * WF[:, BONES.index('el' + s)][:, None]; C['w' + s] = (R0, o)
        for i in range(5):
            if i: fx, l1, l2 = FING[i - 1]; L = l1 + l2; ls = [l1 * hs, L * .32 * hs, L * .21 * hs + .004 + .006]; pos = o + R0 @ np.array([-sd * fx * hs, -.086 * hs, .002])
            else: ls = [.036 * hs, .029 * hs, .025 * hs + .007]; pos = o + R0 @ np.array([-sd * .026 * hs, -.02 * hs, .006])
            D3 = [bj(i, j, 'tail') - bj(i, j) for j in range(3)]; bend = D3[1] / np.linalg.norm(D3[1]) - D3[2] / np.linalg.norm(D3[2])
            for j in range(3):
                ln = np.linalg.norm(D3[j]); y = -D3[j] / ln; z = Z if i else (bend / (np.linalg.norm(bend) + 1e-9) if np.linalg.norm(bend) > .06 else Z * .5 - X * sd * .85); z = z - y * (z @ y); z /= np.linalg.norm(z); R = np.stack([np.cross(y, z), y, z], 1); f = 'f%s%d%d' % (s, i, j)
                w = WF[:, ALL.index(f)][:, None]; hand += (((P - bj(i, j)) @ R) * [.104 * hs, ls[j] / ln, .104 * hs] @ R.T + pos) * w; C[f] = (R, pos.copy()); pos = pos - y * ls[j]
        C['wr' + s] = C['w' + s]; C['forearm' + s] = None
    C['hand'] = hand
    return out, C, fem

# ---- cloth ----
def let_out(P, off, fem, C, hang=.985, leg=False):
    """off the skin by `off`; below the chest it falls instead of following the waist"""
    N = normals(P); Q = P + N * (off if np.ndim(off) else np.full(len(P), off))[:, None]
    arms = WT[:, 4:10].sum(1); tr = (arms < .3) & (Q[:, 1] > -.16) & (WT[:, [11, 12, 14, 15]].sum(1) < .05)
    if hang:
        nt, ny = 40, 44; th = np.arctan2(Q[:, 0], Q[:, 2]); r = np.hypot(Q[:, 0], Q[:, 2]); ti = ((th / (2 * np.pi) + .5) * nt).astype(int) % nt; yi = np.clip(((Q[:, 1] + .16) / .62 * ny).astype(int), 0, ny - 1)
        T = np.zeros((nt, ny)); np.maximum.at(T, (ti[tr], yi[tr]), r[tr])
        for _ in range(6): Z = T == 0; M = np.maximum(np.maximum(np.roll(T, 1, 0), np.roll(T, -1, 0)), np.maximum(np.pad(T, ((0, 0), (1, 0)))[:, :-1], np.pad(T, ((0, 0), (0, 1)))[:, 1:])); T[Z] = M[Z]
        H = T.copy(); top = int((.43 + .16) / .62 * ny)
        for j in range(top, -1, -1): H[:, j] = np.maximum(T[:, j], H[:, j + 1] * (hang if not fem else lerp(hang, .965, .6)))
        for _ in range(4): H = (H + np.roll(H, 1, 0) + np.roll(H, -1, 0)) / 3
        K = np.clip(H / np.maximum(T, 1e-6), 1, 1.32); K = (np.roll(K, 1, 0) + K * 2 + np.roll(K, -1, 0)) / 4; k = np.ones(len(Q)); k[tr] = K[ti[tr], yi[tr]]; k = np.where(tr, k, 1)
        for _ in range(6): k = A @ k * .5 + k * .5
        k = np.where(arms > .3, 1, k); Q[:, 0] *= k; Q[:, 2] *= k
    if leg:   # trousers: a tube from the knee down, breaking over the shoe
        for s in '01':
            for b, t0, r0, r1 in (('th', .25, .07, .072), ('kn', 0, .072, .066)):
                R, o = C[b + s]; w = WT[:, BONES.index(b + s)]; l = (Q - o) @ R; t = np.clip(-l[:, 1] / .435, 0, 1); rr = np.hypot(l[:, 0], l[:, 2]); want = np.maximum(rr, lerp(r0, r1, t) + .004 * np.sin(t * 31) * ss(t, .7, .95)); u = ss(t, t0 - .1, t0 + .3) if b == 'th' else 1
                f = lerp(1, want / np.maximum(rr, 1e-6), u); l2 = l * np.stack([f, np.ones_like(f), f], 1); Q += ((l2 - l) @ R.T) * w[:, None]
    return smooth(Q, 3, .4, (WT[:, 3] < .3).astype(float))

class Soup:   # triangles with everything they carry: position 0-2, normal 3-5, uv 6-7, weights 8-23, fields 24..
    def __init__(s, t): s.t = t
    def clip(s, f, eps=1e-6):
        v = f(s.t); v = np.where(abs(v) < eps, eps, v); k = (v > 0).sum(1); keep = [s.t[k == 3]]
        for n in (1, 2):
            for tri, d in zip(s.t[k == n], v[k == n]):
                i = int(np.argmax(d > 0)) if n == 1 else int(np.argmax(d < 0)); a, b, c = tri[i], tri[(i + 1) % 3], tri[(i + 2) % 3]; da, db, dc = d[i], d[(i + 1) % 3], d[(i + 2) % 3]
                p = a + (b - a) * da / (da - db); q = a + (c - a) * da / (da - dc)
                keep.append(np.array([[a, p, q]]) if n == 1 else np.array([[p, b, c], [p, c, q]]))
        return Soup(np.concatenate(keep) if len(keep) else s.t[:0])
    def rim(s, depth):   # turn every open edge inward, so that cloth has a thickness
        key = lambda p: tuple(np.round(p[:3] * 20000).astype(int)); E = {}
        for tri in s.t:
            for i in range(3): a, b = tri[i], tri[(i + 1) % 3]; ka, kb = key(a), key(b); E.setdefault((min(ka, kb), max(ka, kb)), []).append((a, b))
        add = []
        for (ka, kb), l in E.items():
            if len(l) != 1 or ka == kb: continue
            a, b = l[0]; c, d = a.copy(), b.copy(); c[:3] -= c[3:6] * depth; d[:3] -= d[3:6] * depth; tg = b[:3] - a[:3]; n = np.cross(tg, a[3:6]); n /= np.linalg.norm(n) + 1e-9; a, b = a.copy(), b.copy()
            for q in (a, b): q[3:6] = q[3:6] * .6 + n * .5
            for q in (c, d): q[3:6] = n
            add += [[b, a, c], [b, c, d]]
        return Soup(np.concatenate([s.t, np.array(add)]) if add else s.t)
    def lift(s, d): t = s.t.copy(); t[:, :, :3] += t[:, :, 3:6] * d; return Soup(t)

def soup(P, C, faces):
    N = normals(P); T = TRI[faces]; n = len(P); arm = WT[:, 4:10].sum(1); U = np.zeros((n, 2)); al = np.zeros(n)
    for s in '01':
        for b, L, y0 in (('sh', .3, 0), ('el', .27, 1)):
            R, o = C[b + s]; l = (P - o) @ R; w = WT[:, BONES.index(b + s)] + (WT[:, BONES.index('wr' + s)] if b == 'el' else 0); t = -l[:, 1] / L; al += w * (y0 + t)
        for b in ('sh', 'el'):
            R, o = C[b + s]; l = (P - o) @ R; m = (WT[:, BONES.index(b + s)] >= .5); U[m] = np.stack([(np.arctan2(l[m, 0], l[m, 2]) / (2 * np.pi)) % 1, -l[m, 1] / (.3 if b == 'sh' else .27)], 1)
    legl = np.zeros(n)
    for s in '01':
        R, o = C['kn' + s]; legl = np.maximum(legl, np.where(WT[:, BONES.index('kn' + s)] + WT[:, BONES.index('an' + s)] > .5, -((P - o) @ R)[:, 1], 0))
    Wx = WT.copy()
    for s in '01': Wx[:, BONES.index('el' + s)] += Wx[:, BONES.index('wr' + s)]; Wx[:, BONES.index('wr' + s)] = 0
    X = np.concatenate([P, N, U, Wx, arm[:, None], al[:, None], legl[:, None]], 1); t = X[T]
    # round the trunk and the legs: u starts in the middle of the front, as in the lofted body
    c = t[:, :, :3].mean(1); lower = t[:, :, 8 + 10:8 + 16].sum(2).mean(1) > .5; trunk = t[:, :, 24].mean(1) < .5
    th = np.arctan2(t[:, :, 0], t[:, :, 2]); side = np.sign(c[:, 0])[:, None]; u = np.where((abs(t[:, :, 0]) < 1e-5) & (t[:, :, 2] > 0), np.where(side > 0, 0, 1), (th / (2 * np.pi)) % 1)
    t[:, :, 6] = np.where(trunk[:, None], u, t[:, :, 6]); t[:, :, 7] = np.where(trunk[:, None], (.635 - t[:, :, 1]) / .315, t[:, :, 7])
    if lower.any():
        ax = np.sign(c[:, 0:1]) * .09; tl = np.arctan2(t[:, :, 0] - ax, t[:, :, 2]) / (2 * np.pi) % 1; t[:, :, 6] = np.where(lower[:, None], tl, t[:, :, 6]); t[:, :, 7] = np.where(lower[:, None], -t[:, :, 1] / .43, t[:, :, 7])
    m = t[:, :, 6].max(1) - t[:, :, 6].min(1) > .5; t[m, :, 6] = np.where(t[m, :, 6] < .5, t[m, :, 6] + 1, t[m, :, 6]); return Soup(t)

XYZ = lambda t: (t[..., 0], t[..., 1], t[..., 2])
def neckline(drop=0, front=.02):   # distance from the root of the neck, measured along the slope of the shoulders
    def f(t):
        x, y, z = XYZ(t); r = np.hypot(x / 1.08, z + .012); return r - .066 - drop - front * ss(z, 0, .06) + np.maximum(0, .575 - y) * .9 - np.maximum(0, y - .6) * 2 + 9 * (t[..., 24] > .3)
    return f

def collar(S, base, rows, gap=0, n=44, pts=0):
    """rows: [height above the neckline, distance out, or None + how far down the garment it lies, lift]. The
    collar is laid on the garment itself: S gives the surface below the neckline, `base` its field."""
    q = S.t.reshape(-1, S.t.shape[2]); q = q[(q[:, 24] < .6) & (q[:, 1] > .38)]; f = base(q); th = np.arctan2(q[:, 0], q[:, 2]); keep = f < .2; q, f, th = q[keep], f[keep], th[keep]
    qq = np.concatenate([q] * 3); T = cKDTree(np.stack([np.concatenate([th - 2 * np.pi, th, th + 2 * np.pi]) * .1, np.tile(f, 3)], 1)); out = []
    def at(t, d):
        w, i = T.query([t * .1, max(d, 0)], 7); w = 1 / (w + 2e-3) ** 2; w /= w.sum(); p = (qq[i, :3] * w[:, None]).sum(0); nn = (qq[i, 3:6] * w[:, None]).sum(0); return p, nn / np.linalg.norm(nn)
    G = []
    for j, (kind, a, b, gp) in enumerate(rows):
        L = []
        for i in range(n + 1):
            g0 = gap if gp is None else gp; t = lerp(g0, 2 * np.pi - g0, i / n); fr = max(0, np.cos(t))
            if kind == 'up': p, nn = at(t, 0); d = np.array([np.sin(t), 0, np.cos(t)]); p = p + np.array([0, a, 0]) + d * b
            else: ln = a + pts * fr ** 6; p, nn = at(t, ln); p = p + nn * b
            L.append(p)
        G.append(L)
    G = np.array(G); closed = all(r[3] == 0 for r in rows)
    for _ in range(7):      # a sewn edge is even
        if closed: H = (np.roll(G[:, :-1], 1, 1) + np.roll(G[:, :-1], -1, 1)) / 2; G[:, :-1] = (G[:, :-1] + H) / 2; G[:, -1] = G[:, 0]
        else: G[:, 1:-1] = G[:, 1:-1] / 2 + (G[:, 2:] + G[:, :-2]) / 4
    du = np.gradient(G, axis=1); dv = np.gradient(G, axis=0) if len(G) > 1 else du; N = np.cross(du, dv); N /= np.linalg.norm(N, axis=2, keepdims=True) + 1e-9
    w = np.zeros(16); w[2] = 1; X = lambda j, i: np.concatenate([G[j, i], N[j, i], [i / n * 3, j / len(G) * .4], w, [0, 0, 0]]); tr = []
    for j in range(len(G) - 1):
        for i in range(n): a, b, c, d = X(j, i), X(j, i + 1), X(j + 1, i), X(j + 1, i + 1); tr += [[a, b, c], [b, d, c]]
    return Soup(np.array(tr))

BIN = bytearray(); META = {'bones': ALL, 'bodies': {}}
def put(a, al=4):
    while len(BIN) % al: BIN.append(0)
    o = len(BIN); BIN.extend(a.tobytes()); return o
def export(S):
    t = S.t.reshape(-1, S.t.shape[2]); k = np.concatenate([np.round(t[:, :3] * 26000), np.round(t[:, 3:6] * 60), np.round(t[:, 6:8] * 8000)], 1).astype(int); _, first, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); v = t[first]; idx = inv.reshape(-1, 3); idx = idx[(idx[:, 0] != idx[:, 1]) & (idx[:, 1] != idx[:, 2]) & (idx[:, 0] != idx[:, 2])]
    w = v[:, 8:-3]; o = np.argsort(-w, 1)[:, :4]; ww = np.take_along_axis(w, o, 1); ww /= ww.sum(1, keepdims=True); wi = np.floor(ww * 255 + .5).astype(int); wi[:, 0] += 255 - wi.sum(1); nn = v[:, 3:6] / (np.linalg.norm(v[:, 3:6], axis=1, keepdims=True) + 1e-9)
    return dict(n=len(v), pos=put((v[:, :3] / 1.2 * 32767).round().astype('<i2')), nor=put((np.c_[nn, np.zeros(len(v))] * 127).round().astype('i1')), uv=put((np.clip(v[:, 6:8] / 4 + .25, 0, 1) * 65535).round().astype('<u2')), si=put(o.astype('u1')), sw=put(wi.clip(0, 255).astype('u1')), index=[put(idx.astype('<u2')), idx.size])

for name, sex, w in (('m', 'male', -.15), ('h', 'male', .62), ('f', 'female', -.1)):
    P, C, fem = canonical(sex, w); used = np.zeros(len(V), bool); used[TRI.ravel()] = True
    hand = WT[:, [6, 9]].sum(1); head = P[:, 1] > .66
    # MakeHuman's jaw sits lower than the game's: the throat is laid back on the line of the neck before anything is cut on it
    m = (P[:, 1] > .53) & (P[:, 2] > 0); P[m, 2] = np.minimum(P[m, 2], .069 - .3 * (P[m, 1] - .53)); P[:, 0] *= lerp(1, .5, WT[:, 3] * (P[:, 1] > .53))
    foot = WT[:, [12, 15]].sum(1); legw = WT[:, [10, 11, 13, 14]].sum(1); armw = WT[:, 4:10].sum(1)
    up = (~head[TRI].any(1)) & (hand[TRI].min(1) < .7) & (P[TRI][:, :, 1].max(1) > -.14); lo = (P[TRI][:, :, 1].min(1) < .13) & (armw[TRI].max(1) < .1) & (foot[TRI].min(1) < .8)
    parts = {}
    sh = let_out(smooth(P, 14), .0075 + .004 * ss(armw, .5, 1) + .006 * ss(-P[:, 1], -.12, .0) * (armw < .2), fem, C); jk = let_out(smooth(P, 26), .017 + .001 * ss(armw, .5, 1), fem, C, .995); tr = let_out(smooth(P, 10), .001 + .008 * ss(-P[:, 1], .02, .12), fem, C, 0, True)
    arm_split = lambda t: t[..., 24] - .5
    def pieces(S, key, short=None, belly=True):
        a = S.clip(lambda t: arm_split(t)); b = S.clip(lambda t: -arm_split(t)); parts[key + '_sleeve'] = a; parts[key + '_chest'] = b.clip(lambda t: t[..., 1] - .32); parts[key + '_belly'] = b.clip(lambda t: .32 - t[..., 1])
    nl = neckline(0, .012); wrist = lambda t: 1.96 - t[..., 25] + 9 * (t[..., 24] < .5)
    hem = lambda y: (lambda t: t[..., 1] - y + 9 * (t[..., 24] > .6))
    S = soup(sh, C, up); whole = S; S = S.clip(nl).clip(wrist)
    pieces(S.clip(hem(-.045)).rim(.007), 'shirt')
    tq = S.t.copy(); tq[:, :, :3] += tq[:, :, 3:6] * (.012 * ss(tq[:, :, 25], .15, .6) * (tq[:, :, 24] > .5))[..., None]; tee = Soup(tq).clip(lambda t: .66 - t[..., 25] + 9 * (t[..., 24] < .5)).rim(.006); parts['tee_sleeve'] = tee.clip(arm_split)
    parts['front'] = S.clip(lambda t: t[..., 1] - .2).clip(lambda t: .085 + .1 * ss(t[..., 1], .3, .5) - abs(t[..., 0])).clip(lambda t: t[..., 2]).clip(lambda t: .4 - t[..., 24])           # what a shirt shows under a jacket
    # jackets: 'v' buttons at the breastbone, 'open' hangs open
    B = soup(jk, C, up).clip(neckline(.008, .012)).clip(lambda t: 1.93 - t[..., 25] + 9 * (t[..., 24] < .5)); front = lambda t: np.where(t[..., 2] > 0, 0, 9.)
    for key, opening, y0, hm, lw in (('v', lambda y: .066 * np.clip((y - .27) / .28, 0, 1) ** .9, .27, -.075, .058), ('open', lambda y: lerp(.05, .082, np.clip((y + .02) / .56, 0, 1)), .22, .005, .07)):
        O = B.clip(hem(hm)).clip(lambda t: abs(t[..., 0]) - opening(t[..., 1]) + front(t) if key == 'open' else np.where(t[..., 1] > .27, abs(t[..., 0]) - opening(t[..., 1]), 1) + front(t)); pieces(O.rim(.011), key)
        wd = lambda y: lw * ss(y, y0, .46) * (1 - .42 * ss(y, .492, .5))
        L = B.clip(lambda t: t[..., 1] - y0 - .004).clip(lambda t: abs(t[..., 0]) - opening(t[..., 1]) + .001).clip(lambda t: opening(t[..., 1]) + wd(t[..., 1]) - abs(t[..., 0])).clip(lambda t: t[..., 2]).clip(lambda t: .45 - t[..., 24]); parts[key + '_lapel'] = L.lift(.0055).rim(.006)
        if key == 'open': parts['open_zip'] = B.clip(hem(hm)).clip(lambda t: abs(t[..., 0]) - opening(t[..., 1]) + .001).clip(lambda t: opening(t[..., 1]) + .007 - abs(t[..., 0])).clip(lambda t: t[..., 2]).clip(lambda t: y0 + .02 - t[..., 1]).lift(.002)
        bj = neckline(.008, .012); parts[key + '_collar'] = collar(B, bj, [('up', -.004, 0, None), ('up', .026, -.010, None), ('up', .031, -.004, None), ('up', .024, .010, None), ('on', .022, .010, None), ('on', .046, .0065, None)], .62, pts=-.01)
    parts['belt'] = B.clip(lambda t: t[..., 1] - .012).clip(lambda t: .05 - t[..., 1]).clip(lambda t: abs(t[..., 0]) - .06 + front(t)).clip(lambda t: .5 - t[..., 24]).lift(.004).rim(.006)
    parts['long_belly'] = parts['v_belly']
    # collars on the shirt
    parts['c_shirt'] = collar(S, nl, [('up', -.006, 0, .10), ('up', .026, -.006, .13), ('up', .031, -.001, .15), ('up', .022, .009, .14), ('on', .018, .008, .13), ('on', .034, .005, .12)], .1, pts=.03)
    parts['c_crew'] = collar(S, neckline(.003, .03), [('up', -.012, .002, 0), ('up', -.001, .003, 0), ('up', .006, 0, 0), ('up', .006, -.006, 0), ('up', -.004, -.009, 0)])
    parts['c_roll'] = collar(S, nl, [('up', -.006, .001, 0), ('up', .022, -.004, 0), ('up', .046, -.007, 0), ('up', .053, -.002, 0), ('up', .046, .006, 0), ('up', .020, .008, 0), ('up', .008, .007, 0), ('up', .006, .001, 0)])
    parts['c_stand'] = collar(S, nl, [('up', -.006, .001, .0), ('up', .02, -.002, .05), ('up', .044, -.001, .13), ('up', .045, -.007, .13), ('up', .0, -.009, .05)])
    parts['c_roman'] = collar(S, nl, [('up', -.006, .002, .0), ('up', .012, 0, .0), ('up', .034, -.003, .27), ('up', .034, -.007, .27)]); parts['c_tab'] = collar(S, nl, [('up', .004, -.0015, 0), ('up', .034, -.0045, 0)])
    # the hands
    HP = C.pop('hand'); hw = WF[:, [ALL.index(b) for b in FB] + [BONES.index('wr0'), BONES.index('wr1')]].sum(1); HN = normals(HP); q = hw[TRI].max(1) > .25; ft = np.zeros(len(P))
    for s in '01': R, o = C['el' + s]; ft = np.where(P[:, 0] * (1 if s == '1' else -1) > 0, -((HP - o) @ R)[:, 1] / .27, ft)
    HX = np.concatenate([HP, HN, HP[:, :2] * 6, WF, hw[:, None], ft[:, None], np.zeros((len(P), 1))], 1)[TRI[q]]; parts['hand'] = Soup(HX).clip(lambda t: t[..., -2] - .9)
    # the neck and the notch of the collarbones, in skin; it turns with the head toward the top
    nk, rows, M2 = [], [(.672, .053, .048, .064), (.64, .0525, .049, .063), (.61, .054, .051, .064), (.585, .057, .054, .067), (.565, .064, .058, .073), (.548, .078, .061, .08), (.53, .098, .066, .088), (.505, .125, .082, .095)], 36
    G = np.zeros((len(rows), M2 + 1, 3)); fk = .87 if fem else 1.0
    for j, (y, rx, rf, rb) in enumerate(rows):
        for i in range(M2 + 1):
            th = i / M2 * 2 * np.pi; c = np.cos(th); q = j / 5; e = .0045 * np.exp(-((abs(np.arctan2(np.sin(th), c)) - lerp(1.15, .22, min(1, q))) / .17) ** 2) * (1 if j < 6 else .5); lar = (0 if fem else .006) * np.exp(-(np.arctan2(np.sin(th), c) / .2) ** 2 - ((y - .618) / .016) ** 2); pit = -.006 * np.exp(-(np.arctan2(np.sin(th), c) / .16) ** 2 - ((y - .54) / .012) ** 2)
            k = fk if j < 5 else lerp(fk, 1, .5); o = e + lar + pit; G[j, i] = [np.sin(th) * (rx * k + o), y, c * ((rf if c > 0 else rb) * k + o) - .008]
    dv, du = np.gradient(G, axis=0), np.gradient(G, axis=1); du[:, 0] = du[:, -1] = (G[:, 1] - G[:, -2]) / 2; Nk = np.cross(dv, du); Nk /= np.linalg.norm(Nk, axis=2, keepdims=True)
    if (Nk[2, 0] @ [0, 0, 1.]) < 0: Nk = -Nk
    def Xn(j, i): w = np.zeros(16); h = ss(G[j, i, 1], .56, .65); w[2] = 1 - h; w[3] = h; return np.concatenate([G[j, i], Nk[j, i], [i / M2, j / 7], w, [0, 0, 0]])
    for j in range(len(rows) - 1):
        for i in range(M2): a, b, c, d = Xn(j, i), Xn(j, i + 1), Xn(j + 1, i), Xn(j + 1, i + 1); nk += [[a, c, b], [b, c, d]]
    parts['neck'] = Soup(np.array(nk))
    # trousers
    T = soup(tr, C, lo).clip(lambda t: .085 - t[..., 1]).clip(lambda t: .418 - t[..., 26]).rim(.008); parts['trousers'] = T
    # bare arms
    bare = soup(P, C, up & (armw[TRI].mean(1) > .5)).clip(lambda t: 2.02 - t[..., 25]).clip(lambda t: t[..., 25] - .45); parts['bare_upper'] = bare.clip(lambda t: 1.0 - t[..., 25]); parts['bare_fore'] = bare.clip(lambda t: t[..., 25] - 1.0)
    del parts['long_belly']; inv = {}
    for i, b in enumerate(ALL): R, o = C[b]; M = np.eye(4); M[:3, :3] = R.T; M[:3, 3] = -R.T @ o; inv[b] = [round(float(x), 6) for x in M.T.ravel()]
    META['bodies'][name] = dict(inv=inv, parts={k: export(s) for k, s in parts.items() if len(s.t)})
    print(name, {k: len(s.t) for k, s in parts.items()})
json.dump(META, open(os.path.join(OUT, 'garments.json'), 'w'), separators=(',', ':')); open(os.path.join(OUT, 'garments.bin'), 'wb').write(BIN); print('bytes', len(BIN))
