"""Turn the raw OSM extract and terrain tiles into a compact local-metre data package + overview maps.
usage: python -I build.py <raw_dir> <out_dir>
Local frame: x = metres east, z = metres south (north is -z), y = metres above sea level.
"""
import json, math, sys, os, glob
import numpy as np
from PIL import Image, ImageDraw, ImageFont

sys.stdout.reconfigure(encoding='utf-8')
RAW, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
LAT0, LON0 = -33.0450, -71.6290           # origin of the local frame
S, N, W, E = -33.0520, -33.0380, -71.6400, -71.6200
MX = 111320.0 * math.cos(math.radians(LAT0)); MZ = 110574.0
def loc(lat, lon): return ((lon - LON0) * MX, -(lat - LAT0) * MZ)

# ---------- elevation ----------
Z = 14; n = 2 ** Z
def tile_f(lat, lon):
    return ((lon + 180) / 360 * n, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n)
tiles = {}
for f in glob.glob(os.path.join(RAW, 'dem', '*.png')):
    _, x, y = os.path.basename(f)[:-4].split('_')
    a = np.asarray(Image.open(f).convert('RGB')).astype(np.float64)
    tiles[(int(x), int(y))] = a[:, :, 0] * 256 + a[:, :, 1] + a[:, :, 2] / 256 - 32768
xs = sorted({k[0] for k in tiles}); ys = sorted({k[1] for k in tiles})
mosaic = np.vstack([np.hstack([tiles[(x, y)] for x in xs]) for y in ys])
def elev(lat, lon):
    fx, fy = tile_f(lat, lon)
    px = (fx - xs[0]) * 256 - 0.5; py = (fy - ys[0]) * 256 - 0.5
    px = min(max(px, 0), mosaic.shape[1] - 1.001); py = min(max(py, 0), mosaic.shape[0] - 1.001)
    i, j = int(py), int(px); a, b = py - i, px - j
    return float(mosaic[i, j] * (1 - a) * (1 - b) + mosaic[i, j + 1] * (1 - a) * b + mosaic[i + 1, j] * a * (1 - b) + mosaic[i + 1, j + 1] * a * b)

STEP = 10.0
x_min, z_min = loc(N, W); x_max, z_max = loc(S, E)
gx = int((x_max - x_min) / STEP) + 1; gz = int((z_max - z_min) / STEP) + 1
grid = np.zeros((gz, gx))
for i in range(gz):
    for j in range(gx):
        x = x_min + j * STEP; z = z_min + i * STEP
        grid[i, j] = elev(LAT0 - z / MZ, LON0 + x / MX)
# light smoothing: the source is a ~30 m radar model, resampled
k = np.array([1, 2, 1]) / 4
sm = np.apply_along_axis(lambda r: np.convolve(np.pad(r, 1, mode='edge'), k, 'valid'), 1, grid)
sm = np.apply_along_axis(lambda r: np.convolve(np.pad(r, 1, mode='edge'), k, 'valid'), 0, sm)
grid = np.maximum(sm, 0)
def h(x, z):
    fj = min(max((x - x_min) / STEP, 0), gx - 1.001); fi = min(max((z - z_min) / STEP, 0), gz - 1.001)
    i, j = int(fi), int(fj); a, b = fi - i, fj - j
    return float(grid[i, j] * (1 - a) * (1 - b) + grid[i, j + 1] * (1 - a) * b + grid[i + 1, j] * a * (1 - b) + grid[i + 1, j + 1] * a * b)
json.dump({'frame': 'x east, z south, y up, metres', 'origin': {'lat': LAT0, 'lon': LON0},
           'x0': round(x_min, 2), 'z0': round(z_min, 2), 'step': STEP, 'cols': gx, 'rows': gz,
           'heights': [[round(float(v), 1) for v in row] for row in grid]},
          open(os.path.join(OUT, 'elevation.json'), 'w'), separators=(',', ':'))

# ---------- streets and buildings ----------
els = json.load(open(os.path.join(RAW, 'osm.json'), encoding='utf-8'))['elements']
streets, buildings = [], []
KEEP = ('name', 'surface', 'width', 'lanes', 'oneway', 'step_count', 'incline', 'handrail', 'bridge', 'tunnel', 'covered', 'layer')
for e in els:
    t = e.get('tags', {}); g = e.get('geometry')
    if not g: continue
    pts = [loc(p['lat'], p['lon']) for p in g]
    if 'building' in t:
        if pts[0] == pts[-1]: pts = pts[:-1]
        cx = sum(p[0] for p in pts) / len(pts); cz = sum(p[1] for p in pts) / len(pts)
        b = {'id': e['id'], 'ground': round(h(cx, cz), 1), 'pts': [[round(x, 1), round(z, 1)] for x, z in pts]}
        if 'building:levels' in t: b['levels'] = t['building:levels']
        if t.get('name'): b['name'] = t['name']
        if t['building'] not in ('yes',): b['kind'] = t['building']
        buildings.append(b)
    elif 'highway' in t or t.get('railway') == 'funicular':
        s = {'id': e['id'], 'kind': t.get('highway') or 'funicular'}
        for kk in KEEP:
            if kk in t: s[kk] = t[kk]
        s['nodes'] = e.get('nodes')
        s['pts'] = [[round(x, 1), round(h(x, z), 1), round(z, 1)] for x, z in pts]
        streets.append(s)
json.dump({'frame': 'x east, z south, y up, metres; pts are [x, y, z], y sampled from elevation.json',
           'note': 'nodes are OSM node ids: two ways that share a node id are connected there', 'ways': streets},
          open(os.path.join(OUT, 'streets.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
json.dump({'frame': 'x east, z south, metres; pts are [x, z] footprint corners; ground is terrain height at the centroid',
           'buildings': buildings}, open(os.path.join(OUT, 'buildings.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('streets', len(streets), 'buildings', len(buildings), 'grid', gx, gz, 'elev range', round(grid.min(), 1), round(grid.max(), 1))

# ---------- maps ----------
def font(sz):
    for f in ('arial.ttf', 'segoeui.ttf'):
        try: return ImageFont.truetype(f, sz)
        except Exception: pass
    return ImageFont.load_default()
COL = {'steps': (220, 30, 30), 'footway': (200, 120, 40), 'path': (200, 120, 40), 'pedestrian': (200, 120, 40),
       'living_street': (60, 60, 60), 'residential': (60, 60, 60), 'service': (120, 120, 120), 'funicular': (150, 0, 200)}
def draw(name, bx0, bz0, bx1, bz1, scale, label_all):
    Wd = int((bx1 - bx0) * scale); Hd = int((bz1 - bz0) * scale)
    im = Image.new('RGB', (Wd, Hd), (245, 243, 238)); d = ImageDraw.Draw(im)
    P = lambda x, z: ((x - bx0) * scale, (z - bz0) * scale)
    # hypsometric tint + contours
    px = np.zeros((Hd, Wd, 3), np.uint8)
    step = 4
    for yy in range(0, Hd, step):
        for xx in range(0, Wd, step):
            e = h(bx0 + xx / scale, bz0 + yy / scale)
            c = (170, 205, 235) if e < 1.5 else tuple(int(v) for v in np.array([238, 240, 225]) - np.array([48, 62, 95]) * min(e / 300, 1))
            if e >= 1.5 and int(e / 10) != int(h(bx0 + (xx + step) / scale, bz0 + (yy + step) / scale) / 10): c = (170, 150, 110)
            px[yy:yy + step, xx:xx + step] = c
    im = Image.fromarray(px); d = ImageDraw.Draw(im)
    for b in buildings:
        d.polygon([P(x, z) for x, z in b['pts']], fill=(205, 196, 186), outline=(150, 140, 130))
    for s in streets:
        c = COL.get(s['kind'], (20, 20, 20)); wd = 3 if s['kind'] == 'steps' else (2 if s['kind'] in COL else 3)
        d.line([P(p[0], p[2]) for p in s['pts']], fill=c, width=max(1, int(wd * scale / 2)))
    f1 = font(max(10, int(6 * scale))); seen = {}
    for s in streets:
        nm = s.get('name')
        if not nm: continue
        mid = s['pts'][len(s['pts']) // 2]; x, y = P(mid[0], mid[2])
        if not (0 < x < Wd and 0 < y < Hd): continue
        if any(abs(x - a) + abs(y - b) < (90 if label_all else 220) for a, b in seen.get(nm, [])): continue
        seen.setdefault(nm, []).append((x, y))
        d.text((x + 3, y - 6), nm, fill=(0, 40, 140) if s['kind'] != 'steps' else (160, 0, 0), font=f1, stroke_width=2, stroke_fill=(255, 255, 255))
    f2 = font(11)
    g0 = int(math.ceil(bx0 / 100) * 100)
    for gxv in range(g0, int(bx1), 100):
        x = P(gxv, 0)[0]; d.line([(x, 0), (x, Hd)], fill=(0, 0, 0, 40) if False else (190, 190, 190), width=1); d.text((x + 2, 2), f'x={gxv}', fill=(90, 90, 90), font=f2)
    g0 = int(math.ceil(bz0 / 100) * 100)
    for gzv in range(g0, int(bz1), 100):
        y = P(0, gzv)[1]; d.line([(0, y), (Wd, y)], fill=(190, 190, 190), width=1); d.text((2, y + 2), f'z={gzv}', fill=(90, 90, 90), font=f2)
    im.save(os.path.join(OUT, name))
    print(name, im.size)
draw('map_overview.png', x_min, z_min, x_max, z_max, 1.0, False)
draw('map_course_area.png', -760, -300, 480, 780, 1.7, True)
