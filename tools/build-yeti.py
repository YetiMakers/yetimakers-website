"""Sculpts the 3D yeti (web/public/models/yeti.json) from the logo (tools/logo.png), with its fur and markings.
The points below are in the logo picture's pixels and give the solid body behind the fur. Needs numpy, scipy, opencv. Run: python3 tools/build-yeti.py"""
import json, os
from collections import Counter
import cv2, numpy as np
from scipy.spatial import Delaunay

root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
logo = cv2.imread(os.path.join(root, 'tools/logo.png'), cv2.IMREAD_UNCHANGED)
if logo.shape[2] == 4:                       # flatten onto white
    a = logo[..., 3:] / 255
    logo = (logo[..., :3] * a + 255 * (1 - a)).astype(np.uint8)
DARK = (cv2.cvtColor(logo, cv2.COLOR_BGR2GRAY) < 128).astype(np.uint8)
H, W = DARK.shape
OX, OY, S = 560, 967, 100.0   # model origin on the ground; 100 px = 1 unit
SHOULDER = (440, 432)

BODY = [(560,300),(618,316),(654,362),(666,408),(654,436),(636,452),(618,482),(592,512),(566,512),(545,545),(505,590),(455,612),(410,614),
  (380,642),(402,668),(455,692),(498,736),(514,785),(506,842),(482,882),(476,908),(508,922),(529,946),(530,967),(445,967),(358,967),(360,930),(372,880),
  (386,838),(396,808),(368,798),(335,768),(312,816),(282,862),(236,898),(192,918),(226,936),(238,967),(155,967),(74,967),(88,920),(114,868),
  (158,816),(196,784),(186,736),(192,680),(212,615),(236,545),(262,470),(312,402),(380,352),(448,322),(508,304)]

def spline(p, k=10):
    p = np.array(p, float); n = len(p); out = []
    for i in range(n):
        a, b, c, d = p[i-1], p[i], p[(i+1) % n], p[(i+2) % n]
        for t in np.linspace(0, 1, k, endpoint=False):
            out.append(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return np.array(out)

def limb(points):  # a chain of tapered capsules: (x, y, radius)
    m = np.zeros((H, W), np.uint8)
    for (x0, y0, r0), (x1, y1, r1) in zip(points, points[1:]):
        for t in np.linspace(0, 1, 60):
            cv2.circle(m, (round(x0+(x1-x0)*t), round(y0+(y1-y0)*t)), round(r0+(r1-r0)*t), 1, -1)
    return cv2.medianBlur(m, 21)

def sculpt(m, step, depth, limit, rng, origin, light):
    dist = cv2.distanceTransform(m, cv2.DIST_L2, 5)
    c = max(cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=len)[:, 0].astype(float)
    edge = []
    p = cv2.approxPolyDP(c.astype(np.float32)[:, None], 1.5, True)[:, 0].astype(float)
    for a, b in zip(p, np.roll(p, -1, 0)):
        k = max(1, int(np.hypot(*(b - a)) // (step * .9)))
        edge += [a + (b - a) * i / k for i in range(k)]
    inner = []
    for j, y in enumerate(np.arange(0, H, step * .866)):
        for x in np.arange((j % 2) * step / 2, W, step):
            q = np.array([x, y]) + rng.uniform(-.28, .28, 2) * step
            if dist[int(np.clip(q[1], 0, H-1)), int(np.clip(q[0], 0, W-1))] > step * .42: inner.append(q)
    pts, ne, N = np.vstack([edge, inner]), len(edge), len(edge) + len(inner)
    at = lambda img, q: img[np.clip(q[:, 1].round().astype(int), 0, H-1), np.clip(q[:, 0].round().astype(int), 0, W-1)]
    tri = Delaunay(pts).simplices
    near = cv2.dilate(m, np.ones((5, 5), np.uint8))
    ok = at(m, pts[tri].mean(1)) > 0
    for i in range(3): ok &= at(near, (pts[tri[:, i]] + pts[tri[:, (i+1) % 3]]) / 2) > 0   # no slivers across gaps
    tri = tri[ok]
    d = np.minimum(at(dist, pts), limit)
    z = depth * np.sqrt(np.clip(d * (2 * limit - d), 0, None)) / limit
    z[:ne] = 4
    z += rng.uniform(-1, 1, N) * np.where(z > 14, 3.5, 0)          # slight facets, like carved stone
    # a face is light where the logo has a white patch of fur there; the rim is always dark
    pale = at(light, pts[tri].mean(1)) > 0
    out = lambda zz: np.column_stack([(pts[:, 0] - origin[0]) / S, (origin[1] - pts[:, 1]) / S, zz / S])
    v = np.vstack([out(z), out(-z)])
    a, b, c_ = v[tri[:, 0]], v[tri[:, 1]], v[tri[:, 2]]
    flip = np.cross(b - a, c_ - a)[:, 2] < 0
    tri[flip] = tri[flip][:, ::-1]
    e = [(t[i], t[(i+1) % 3]) for t in tri for i in range(3)]
    cnt = Counter(tuple(sorted(x)) for x in e)
    rim = [t for a, b in e if cnt[tuple(sorted((a, b)))] == 1 for t in ((b, a, a + N), (b, a + N, b + N))]
    f = np.vstack([tri, tri[:, ::-1] + N, np.array(rim)])
    return {'p': np.round(v, 3).ravel().tolist(), 'i': f.ravel().tolist(), 'light': [int(k) for k in np.flatnonzero(np.concatenate([pale, pale]))]}

rng = np.random.default_rng(4)
def fill(points): m = np.zeros((H, W), np.uint8); cv2.fillPoly(m, [np.array(points, np.int32)], 1); return m
solid = np.zeros((H, W), np.uint8); cv2.fillPoly(solid, [spline(BODY).round().astype(np.int32)], 1)
solid = cv2.erode(solid, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (31, 31)))   # leaves room for the tufts of fur
arms = fill([(412,604),(480,560),(552,512),(620,520),(780,560),(780,730),(560,730),(430,650)])   # where the arms and hammer cross the body
yeti = fill([(40,200),(700,200),(700,512),(560,512),(560,700),(530,800),(530,937),(530,969),(40,969)])
whole = lambda m: (lambda n, l, s, _: (l == 1 + np.argmax(s[1:, 4])).astype(np.uint8))(*cv2.connectedComponentsWithStats(m))
closed = lambda m: cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
gap = fill([(240,955),(357,955),(357,972),(240,972)])                                                # the logo's ground line
body = whole(closed(solid | (DARK & yeti & ~arms & ~gap)))
x, y = SHOULDER
near = limb([(x, y, 84), (x+46, y+136, 58), (650, 648, 38), (664, 646, 42)])
far = limb([(x+20, y+6, 70), (x+112, y+116, 48), (712, 622, 34), (720, 620, 40)])
skin = near.copy()
# fur along the undersides of both arms
for m, tufts in ((near, [(410,560,372,640),(450,596,418,676),(500,622,478,694),(556,650,540,712)]), (far, [(540,600,518,680),(600,630,585,694)])):
    for x0, y0, x1, y1 in tufts: cv2.fillPoly(m, [np.array([(x0-20, y0-26), (x0+42, y0+8), (x1, y1)], np.int32)], 1)
# white patches: the shoulder and forearm belong to the near arm, the hip to the body
white = 1 - DARK
patch = cv2.morphologyEx(white & skin, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
hip = white & solid & fill([(150,570),(330,570),(330,830),(150,830)])
none = np.zeros((H, W), np.uint8)
out = {'shoulder': [(x - OX) / S, (OY - y) / S, 0], 'body': sculpt(body, 17, 122, 125, rng, (OX, OY), hip),
       'near': sculpt(near, 13, 52, 60, rng, SHOULDER, patch), 'far': sculpt(far, 20, 48, 56, rng, SHOULDER, none)}
json.dump(out, open(os.path.join(root, 'web/public/models/yeti.json'), 'w'), separators=(',', ':'))
print({k: len(v['i']) // 3 for k, v in out.items() if k != 'shoulder'}, 'triangles')
