"""Contrôle métrique des trois traces. Exécuter avec Python >=3.10, Shapely >=2.1, NumPy et Node >=22."""
import csv
import gzip
import io
import json
import subprocess
from collections import Counter, defaultdict
from pathlib import Path
from time import perf_counter

import numpy as np
import shapely as s

HERE = Path(__file__).resolve().parent
DOC = HERE.parents[1] / 'docs'
OUT = DOC / 'maine'
OUT.mkdir(exist_ok=True)
T0 = perf_counter()


def progress(*a):
    print(round(perf_counter()-T0, 1), *a, flush=True)


def assets(kind):
    with subprocess.Popen(['node', HERE / 'extrait.mjs', kind], stdout=subprocess.PIPE) as p:
        for line in p.stdout:
            yield json.loads(line)
        if p.wait():
            raise RuntimeError(f'Lecture de {kind} impossible')


def repaired(polys):
    ps = np.asarray(polys)
    bad = ~s.is_valid(ps)
    ps[bad] = s.buffer(ps[bad], 0)
    return ps


def supports(rows):
    # Le profil rapide est échantillonné dans le moteur puis refermé à ses deux extrémités.
    # Pour un ouvrage, contrôler au contraire la largeur nominale du profil indépendant.
    pieces = defaultdict(list)
    for r in assets('profils'):
        g = (s.Polygon(r['contour']).buffer(0) if 'contour' in r else
             s.LineString(r['xy']).buffer(r['w']/2, quad_segs=8, cap_style='flat'))
        pieces[r['kind'], r['id']].append(g)
    profiles = {}
    kinds = []
    for i, r in enumerate(rows):
        if r['kind'] in ('bridge', 'tunnel', 'covered'):
            mode = 'ouvrage'
        elif r['k'] >= 7 and r.get('one') and not r.get('round'):
            mode = 'profil'
        else:
            mode = 'sol'
        if mode != 'sol':
            profiles[i] = s.union_all(pieces[r['kind'], r['id']])
        kinds.append(mode)
    progress('Supports', Counter(kinds), 'sans profil associé', sum(g.is_empty for g in profiles.values()))
    return profiles, np.array(kinds)


def mask(points, polys, tree):
    x, y = points.T
    hits = np.zeros(len(x), bool)
    for p in np.array_split(np.arange(len(x)), 5):
        i, k = tree.query(s.points(points[p]))
        j = i + p[0] if len(p) else i
        hits[j[s.intersects_xy(polys[k], x[j], y[j])]] = True
    return hits


def sample(rows, profiles, surfaces):
    tree = s.STRtree(surfaces)
    s.prepare(surfaces)
    stats = np.zeros((len(rows), 7), dtype=np.int64)
    misses = []
    worst = 0.
    for batch in np.array_split(np.arange(len(rows)), 54):
        # Subdivision linéaire de chaque arête, sans couper les angles ni ignorer les segments courts.
        edges = [np.asarray(rows[i]['xy'], dtype=float) for i in batch]
        start = np.concatenate([p[:-1] for p in edges])
        delta = np.concatenate([np.diff(p, axis=0) for p in edges])
        owner = np.repeat(batch, [len(p)-1 for p in edges])
        dist = np.hypot(*delta.T)
        valid = dist > 0
        stats[batch, 6] = np.bincount(owner[~valid]-batch[0], minlength=len(batch))
        delta, start, dist, owner = delta[valid], start[valid], dist[valid], owner[valid]
        counts = np.ceil(dist / .98).astype(int)
        idx = np.repeat(np.arange(len(dist)), counts)
        step = dist / counts
        worst = max(worst, step.max())
        a = (np.arange(len(idx)) - (counts.cumsum()-counts)[idx] + .5)/counts[idx]
        pts = start[idx]+delta[idx]*a[:, None]
        ids = owner[idx]
        width = np.array([rows[i]['w'] for i in batch])[ids-batch[0]]
        side = delta[idx, ::-1]*[-1, 1]*(width*.25/dist[idx])[:, None]
        traces = np.stack((pts, pts-side, pts+side), axis=1)
        assert np.isfinite(traces).all() and (width > 0).all()
        found = mask(traces.reshape(-1, 2), surfaces, tree).reshape(-1, 3)
        stats[batch, 0] = np.bincount(ids-batch[0], minlength=len(batch))
        for i in batch:
            if i not in profiles:
                continue
            j, k = ids.searchsorted([i, i+1])
            block = traces[j:k].reshape(-1, 2)
            found[j:k] = s.intersects_xy(profiles[i], *block.T).reshape(-1, 3)
        for t in range(3):
            stats[batch, t+1] = np.bincount(ids[~found[:, t]]-batch[0], minlength=len(batch))
        for t in (0, 1):
            fail = ~found[:, 0] if t == 0 else ~found.all(axis=1)
            stats[batch, 4+t] = np.rint(1000*np.bincount(
                ids[fail]-batch[0], weights=step[idx[fail]], minlength=len(batch)))
        j, k = np.nonzero(~found)
        misses.append(np.column_stack((ids[j], k, traces[j, k], step[idx[j]])))
    progress('Pas maxi', worst, 'sommes', stats.sum(axis=0))
    return stats, np.vstack(misses)


def obstacle(rows, rest, misses, modes):
    candidates = misses[:, 2:4]
    labels = np.zeros(len(candidates), np.int8)
    pts = s.points(candidates)

    def test(geoms, n):
        if len(geoms):
            indices = s.STRtree(geoms).query(pts, predicate='dwithin', distance=.15)[0]
            labels[indices] = n

    test(repaired([s.Polygon(p) for p in assets('bati')]), 1)
    islands = []
    for o in rest['island']:
        if o.get('d') or o.get('underground') or o.get('bridge'):
            continue
        if o.get('contours'):
            islands.extend(s.Polygon(h['xy'], h.get('holes')) for h in o['contours'])
        elif o.get('area'):
            islands.append(s.Polygon(o['xy'], o.get('holes')))
        else:
            islands.append(s.LineString(o['xy']).buffer(o['w']/2))
    test(islands, 2)
    test([s.Point(o['center']).buffer(o['radius']) for o in rest['terrePlein']], 3)
    test([s.Polygon(o['xy'], o.get('holes')) for o in rest['plaza'] if len(o['xy']) >= 3], 4)
    test([s.LineString(rows[i]['xy']).buffer(rows[i]['w']/2+.25)
          for i in np.flatnonzero(modes != 'sol')], 5)
    labels[modes[misses[:, 0].astype(int)] != 'sol'] = 6
    progress('Causes', Counter(labels.tolist()), 'au centre', Counter(labels[misses[:, 1] == 0].tolist()))
    return labels


def run():
    data = defaultdict(list)
    for o in assets('sols'):
        data['routes' if o.get('motor') else o['kind']].append(o)
    rows = data.pop('routes')
    progress('Sources', len(rows), {n: len(v) for n, v in data.items()})
    profiles, modes = supports(rows)
    surfaces = repaired([s.Polygon(o['xy'], o.get('holes')) for o in data.pop('asphalte')])
    stats, misses = sample(rows, profiles, surfaces)
    labels = obstacle(rows, data, misses, modes)
    report(rows, modes, stats, misses, labels)


def graph(rows):
    # Sur les trois ou quatre branches d'un même nœud, un seul comptage communal,
    # attribué à l'axe de plus petit UID pour qu'une frontière ne double pas le total.
    locations = []
    links = defaultdict(list)
    duplicates = Counter()
    seen = {}
    lengths = []
    for i, road in enumerate(rows):
        xy = list(map(tuple, road['xy']))
        for j, p in enumerate(xy):
            links[p].append((i, (j > 0) + (j < len(xy)-1)))
        lengths.append(s.LineString(xy).length)
        for a, b in zip(xy, xy[1:]):
            if a == b:
                continue
            key = (min(a, b), max(a, b), road['d'], road['kind'])
            if key in seen:
                duplicates[i] += 1
                locations.append(('arête répétée', i, seen[key], a, b))
            else:
                seen[key] = i
    del seen
    graph_stats = np.zeros((len(rows), 7), dtype=int)
    ends = {}
    for pt, arms in links.items():
        degree = sum(n for i, n in arms)
        if degree == 1:
            ends[pt] = arms[0][0]
        participants = {i for i, _ in arms}
        if len(participants) < 2:
            continue
        index = min(participants, key=lambda i: rows[i]['uid'])
        widths = [rows[i]['w'] for i in participants]
        flags = (1, degree >= 3, max(widths)-min(widths) > .5,
                 len({rows[i]['kind'] for i in participants}) > 1)
        graph_stats[index, :4] += flags
    # Signalement uniquement. Ne pas fermer arbitrairement un accès privé ou un cul-de-sac.
    pts = s.points(list(ends))
    ix, jx = s.STRtree(pts).query(pts, predicate='dwithin', distance=1.5)
    ii = list(ends.values())
    pos = list(ends)
    for i in ii:
        graph_stats[i, 4] += 1
    for i, j in zip(ix, jx):
        u, v = ii[i], ii[j]
        if i < j and u != v and rows[u]['d'] == rows[v]['d']:
            graph_stats[min(u, v), 5] += 1
            locations.append(('bouts proches', u, v, pos[i], pos[j]))
    for i, n in duplicates.items():
        graph_stats[i, 6] = n
    progress('Graphe', graph_stats.sum(axis=0))
    return np.array(lengths), graph_stats, locations


def save(name, cols, records):
    text = io.StringIO(newline='')
    writer = csv.writer(text, delimiter=';', lineterminator='\n')
    writer.writerow(cols.split())
    writer.writerows(records)
    body = text.getvalue().encode('utf-8-sig')
    if name.endswith('.gz'):
        body = gzip.compress(body, compresslevel=6, mtime=0)
    (OUT / ('audit-'+name)).write_bytes(body)


def report(rows, modes, stats, misses, labels):
    with gzip.open(DOC / 'rocade/axes.csv.gz', 'rt', encoding='utf-8-sig') as f:
        cn = {int(r['uid']): r['commune_milieu'] for r in csv.DictReader(f, delimiter=';')}
    assert len(cn) == len(rows) and set(cn) == {o['uid'] for o in rows}
    assert len(set(cn.values())) == 29
    # La coupe montre quelques parkings en sous-sol sans masque d'asphalte de surface.
    hidden = [i for i, r in enumerate(rows) if modes[i] == 'sol' and
              r.get('underground') not in (None, '', 'building_passage')]
    modes = modes.astype('U16')
    modes[hidden] = 'souterrain'
    ids, traces = misses[:, :2].astype(int).T
    labels[modes[ids] == 'souterrain'] = 7
    causes = ['à examiner', 'bâti ou cour', 'îlot', 'terre-plein', 'place',
              'profil voisin', 'hors profil', 'sous-sol']
    for mode in sorted(set(modes)):
        progress(mode, int((modes == mode).sum()), stats[modes == mode].sum(axis=0))
    lengths, details, locations = graph(rows)
    assert (stats[:, 0] > 0).all() and (lengths > 0).all()
    towns = defaultdict(list)
    alerts = (labels == 0) | (labels == 6)
    count = np.bincount(ids[alerts], minlength=len(rows))
    count_axis = np.bincount(ids[alerts & (traces == 0)], minlength=len(rows))
    groups = []
    per_axis = []
    for i, r in enumerate(rows):
        name = cn[r['uid']]
        towns[name].append(i)
        per_axis.append([r['uid'], r['id'], name, r.get('name') or '', r['kind'], modes[i],
                         r['k'], int(r.get('link') or 0), int(r.get('round') or 0), r['w'],
                         round(lengths[i], 3), *stats[i], *details[i], count[i], count_axis[i]])
    progress('Longueur', lengths.sum(), 'alertes', count.sum(), count_axis.sum())
    cols = ('stations hors_axe hors_moins hors_plus hors_axe_mm hors_un_trace_mm segments_nuls '
            'jonctions carrefours variations_largeur changements_support bouts bouts_proches '
            'segments_identiques alertes alertes_axe')
    save('axes.csv.gz', 'uid osm commune nom support mode classe bretelle giratoire largeur_m longueur_m '+cols,
         per_axis)
    for name in sorted(towns):
        indices = towns[name]
        groups.append([name, len(indices), round(lengths[indices].sum()/1000, 4),
                       *[sum(int(rows[i].get(k) or 0) for i in indices) for k in ('link', 'round')],
                       *[int((modes[indices] == m).sum()) for m in ['sol', 'profil', 'ouvrage', 'souterrain']],
                       *stats[indices].sum(axis=0), *details[indices].sum(axis=0),
                       count[indices].sum(), count_axis[indices].sum()])
    save('communes.csv', 'commune axes km bretelles giratoires sol profil ouvrage souterrain '+cols, groups)
    # Repères de réinspection des écarts. Longitude et latitude dans WGS 84.
    radius = 6378137*np.cos(np.deg2rad(47.47))
    lon = np.rad2deg(misses[:, 2]/radius)-.555
    lat = np.rad2deg(np.arctan(np.sinh(np.arcsinh(np.tan(np.deg2rad(47.47)))-misses[:, 3]/radius)))
    for j in np.flatnonzero(alerts):
        pt = tuple(misses[j, 2:4])
        locations.append((causes[labels[j]], ids[j], None, pt, pt))
    refs = []
    for reason, i, other, a, b in locations:
        r = rows[i]
        x, y = (np.array(a)+b)/2
        lng = np.rad2deg(x/radius)-.555
        latitude = np.rad2deg(np.arctan(np.sinh(np.arcsinh(np.tan(np.deg2rad(47.47)))-y/radius)))
        refs.append([reason, r['uid'], '' if other is None else rows[other]['uid'], cn[r['uid']],
                     r['highway'], r.get('name') or r.get('ref'), r['w'], round(lng, 7), round(latitude, 7),
                     round(x, 2), round(y, 2), round(np.linalg.norm(np.array(a)-b), 3),
                     f"https://www.openstreetmap.org/way/{r['id']}"])
    save('reperes.csv', 'motif uid autre_uid commune type nom largeur_m lon lat x y longueur_m lien_osm', refs)
    save('ecarts.csv.gz', 'uid trace longitude latitude pas_m voisinage',
         ([rows[i]['uid'], traces[j], round(lon[j], 7), round(lat[j], 7),
           round(misses[j, 4], 4), causes[labels[j]]] for j, i in enumerate(ids)))


if __name__ == '__main__':
    run()
