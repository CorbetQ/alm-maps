"""Relecture locale des écarts. Lancer après audit.py."""
import csv
from collections import Counter
import numpy as np
import shapely as s

from audit import assets, OUT, repaired, save


def recheck():
    with (OUT / 'audit-reperes.csv').open(encoding='utf-8-sig') as f:
        rows = list(csv.DictReader(f, delimiter=';'))
    wanted = {int(r[k]) for r in rows for k in ('uid', 'autre_uid') if r[k]}
    surfaces, axes, centers = [], {}, []
    for r in assets('sols'):
        if r['kind'] == 'asphalte':
            surfaces.append(s.Polygon(r['xy'], r.get('holes')))
        if r['kind'] == 'terrePlein':
            centers.append(r)
        if r.get('motor') and r['uid'] in wanted:
            axes[r['uid']] = r
    asphalt = s.STRtree(repaired(surfaces))
    rads = np.array([r['radius'] for r in centers])
    xy = np.array([r['center'] for r in centers])
    fast = {r['id']: s.Polygon(r['contour']).buffer(0) for r in assets('profils') if 'contour' in r}
    records, checks = [], Counter()
    for r in rows:
        r.pop('controle', None)
        r.pop('ecart_m_ou_osm', None)
        a = axes[int(r['uid'])]
        x, y = float(r['x']), float(r['y'])
        point = s.Point(x, y)
        if r['motif'] == 'bouts proches':
            b = axes[int(r['autre_uid'])]
            get_end = lambda o: min((o['xy'][0], o['xy'][-1]), key=lambda p: point.distance(s.Point(p)))
            seg = s.LineString([get_end(a), get_end(b)])
            amount = seg.difference(s.union_all(asphalt.geometries[asphalt.query(seg)])).length
            label = 'enrobé continu' if amount < .001 else 'intervalle sans enrobé'
        elif r['motif'] == 'hors profil':
            near = [code for code, g in fast.items() if code != a['id'] and g.intersects(point)]
            label = 'autre profil' if near else 'aucun autre profil'
            amount = ','.join(map(str, near))
        elif r['motif'] == 'arête répétée':
            b = axes[int(r['autre_uid'])]
            label = 'axes identiques' if a['xy'] == b['xy'] else 'intersection partielle'
            amount = ''
        else:
            amount = point.distance(asphalt.geometries[asphalt.nearest(point)])
            ring = np.min(np.abs(np.hypot(*(xy-[x, y]).T)-rads))
            label = ('giratoire à moins de 1 m du terre-plein' if ring < 1 and a.get('round')
                     else 'giratoire' if a.get('round') else 'rive')
        checks[label] += 1
        records.append([*r.values(), label, amount if isinstance(amount, str) else round(amount, 3)])
    save('reperes.csv', ' '.join(rows[0])+' controle ecart_m_ou_osm', records)
    print(checks)


if __name__ == '__main__':
    recheck()
