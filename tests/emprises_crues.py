"""Contrôle hors ligne des fichiers VIGInond et de l'inventaire associé."""
import csv
import gzip
import json
from collections import Counter
from pathlib import Path

PROJET = Path(__file__).resolve().parents[1]
DOSSIER = PROJET / 'app/src/main/assets/atlas/crues'
STATIONS = {
    'maine': ('M410191050', 'M073061010'),
    'loireAmont': ('L800001020', 'L870001010'),
    'loireAval': ('M530001010', 'M612001010')
}


def verifier():
    index = json.loads((DOSSIER / 'index.json').read_bytes())
    with (PROJET / 'docs/loire/emprises.csv').open(encoding='utf-8-sig') as f:
        inventaire = list(csv.DictReader(f, delimiter=';'))
    assert len(index) == len(inventaire) == 23
    assert Counter(e['group'] for e in index) == dict(maine=9, loireAmont=6, loireAval=8)
    assert len({e['id'] for e in index}) == len(index)
    precedents = {}
    erreur_max = 0
    for e, fiche in zip(index, inventaire):
        code = e['id']
        assert code == int(fiche['idzip']) and e['type'] == fiche['couche']
        (s, h), (s2, h2) = e['stations']
        groupe = e['group']
        assert (s, s2) == STATIONS[groupe] == (fiche['station'], fiche['station_2'])
        assert (h, h2) == (int(fiche['seuil_mm']), int(fiche['seuil_2_mm']))
        avant, avant2, aire_avant = precedents.get(groupe, (0, 0, 0))
        assert avant < h < 10000 and avant2 < h2 < 10000
        brut = (DOSSIER / f'{code}.bin').read_bytes()
        assert len(brut) == int(fiche['octets'])
        polygones = json.loads(gzip.decompress(brut))
        assert len(polygones) == int(fiche['polygones'])
        aire = sommets = 0
        for p in polygones:
            forme = 0
            x, y = [], []
            for i, r in enumerate(p['rings']):
                assert len(r) >= 8 and len(r) % 2 == 0 and r[:2] == r[-2:]
                assert all(-50000 < v < 50000 for v in r)
                sommets += len(r) // 2
                x.extend(r[::2])
                y.extend(r[1::2])
                surface = abs(sum(r[j] * r[j+3] - r[j+1] * r[j+2]
                                  for j in range(0, len(r)-2, 2))) / 2
                assert surface > 0
                forme += surface if not i else -surface
            assert forme > 0
            assert p['bounds'] == [min(x), min(y), max(x), max(y)]
            aire += forme
        assert sommets == int(fiche['sommets'])
        assert e['bounds'] == [fn(p['bounds'][i] for p in polygones)
                               for i, fn in enumerate([min, min, max, max])]
        assert abs(aire - int(fiche['modele_m2'])) <= .51
        assert aire > aire_avant
        precedents[groupe] = (h, h2, aire)
        erreur_max = max(erreur_max, abs(aire / int(fiche['emprise_m2']) - 1))
    assert erreur_max < .001
    print(f'{len(index)} scénarios valides, écart maximal de superficie {erreur_max:.4%}')


if __name__ == '__main__':
    verifier()
