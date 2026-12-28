"""Associe les contours actuels de l'atlas aux dates BDNB documentées dans bati.py.

Prérequis de génération : Node.js >= 22.12, Python >= 3.11, Shapely >= 2.1, NumPy.
Ni analyse géométrique ni table associative volumineuse sur le téléphone.
"""
from pathlib import Path
import json
import math
import struct
import subprocess
import numpy as np
import shapely as sg

ROOT = Path(__file__).resolve().parents[2]
ATLAS = ROOT / "app/src/main/assets/atlas"
BDNB = ATLAS.parent / "chrono/bati.bin"
OUT = ATLAS / "millesimes.bin"
R = 6378137 * math.cos(math.radians(47.47))
X0 = R * math.radians(-.555)
Y0 = -R * math.asinh(math.tan(math.radians(47.47)))

# Utiliser exactement le même lecteur MVT et les mêmes identifiants qu'Atlas.
TILES = r"""
import fs from 'node:fs'
import {gunzipSync} from 'node:zlib'
const {mvt}=await import('./vendor/mvt.js')
const {modeles}=await import('./variantes-blender.js')
const root='./data/bati/'
for(const x of fs.readdirSync(root).sort()){
 if(!/^\d+$/.test(x))continue
 for(const file of fs.readdirSync(root+x).sort()){
  if(!file.endsWith('.bin'))continue
  const y=Number(file.slice(0,-4))
  const layer=mvt(gunzipSync(fs.readFileSync(root+x+'/'+file))).batiments
  const result=[]
  for(let i=0;i<layer.length;i++){
   const f=layer.feature(i)
   const rings=f.loadGeometry().map(r=>r.map(p=>[p.x,p.y]))
   result.push([f.id||i,rings])
  }
  console.log(JSON.stringify([+x,y,layer.extent,result]))
 }
}
console.log(JSON.stringify([null,null,null,modeles.filter(o=>o.osm).map(o=>[o.id,[o.ring]])]))
"""


def current():
    ids, polygons = [], []
    size = 2 * math.pi * R / 2**14
    with subprocess.Popen(["node", "--input-type=module", "-e", TILES],
                          cwd=ATLAS, stdout=subprocess.PIPE) as process:
        for line in process.stdout:
            x, y, extent, features = json.loads(line)
            if x is not None:
                left = x*size - math.pi*R - X0
                top = y*size - math.pi*R - Y0
                step = size / extent
            for fid, rings in features:
                if x is not None:
                    rings = [[(left + a*step, top + b*step) for a,b in ring] for ring in rings]
                poly = sg.Polygon(rings[0], rings[1:])
                ids.append(fid)
                polygons.append(poly)
        if process.wait():
            raise ValueError("Échec du décodage MVT")
    if len(set(ids)) != len(ids):
        raise ValueError("Les identifiants ne sont plus uniques")
    return np.array(ids), repair(np.array(polygons))


def project(xy):
    lon, lat = np.radians(xy).T
    return np.column_stack((R*lon-X0, -R*np.arcsinh(np.tan(lat))-Y0))


def repair(polys):
    bad = ~sg.is_valid(polys)
    polys[bad] = sg.make_valid(polys[bad], method="structure", keep_collapsed=False)
    return polys


def read_bdnb():
    b = BDNB.read_bytes()
    signature,n = struct.unpack_from("<4sI",b)
    if signature != b'ALM1':
        raise ValueError("Source ALM1 illisible")
    years = np.empty(n, dtype=np.uint16)
    polys = []
    pos = 8
    for i in range(n):
        _,years[i],_,nr = struct.unpack_from("<4H",b,pos)
        pos += 8
        rings = []
        for _ in range(nr):
            nv, = struct.unpack_from("<H",b,pos)
            pos += 2
            rings.append(np.frombuffer(b,dtype="<i4",offset=pos,count=nv*2).reshape(-1,2))
            pos += 8*nv
        polys.append(sg.Polygon(rings[0],rings[1:]))
    if pos != len(b):
        raise ValueError("Taille ALM1 incorrecte")
    return years, repair(sg.transform(np.array(polys), lambda xy: project(xy/1e7)))


def match(polys, ref):
    tree = sg.STRtree(ref)
    areas = sg.area(polys)
    if np.any(areas <= 0):
        raise ValueError("Empreinte de l’atlas sans surface")
    # La boîte englobante est un préfiltre. Seule la surface réellement commune compte.
    p, q = tree.query(polys)
    overlap = np.zeros(len(p))
    for k in range(0,len(p),25000):
        sl = slice(k,k+25000)
        overlap[sl] = sg.area(sg.intersection(polys[p[sl]],ref[q[sl]]))
    return p, q, overlap, areas


def choose(polys, ref, dates):
    """Privilégier la portion dominante. Reporter les dates des découpages multiples
    seulement si les surfaces datées couvrent la majorité de l'empreinte.
    """
    i, j, overlap, areas = match(polys, ref)
    share = overlap / areas[i]
    # Les appuis ponctuels et les recouvrements de bord inférieurs à 3 % sont ignorés.
    ok = (share >= .03) & (dates[j] > 0)
    coverage = np.bincount(i[ok], weights=share[ok], minlength=len(areas))
    # Pour les contours découpés, ne jamais compter deux fois une zone commune.
    largest = np.zeros_like(coverage)
    np.maximum.at(largest, i[ok], share[ok])
    multi = (coverage >= .70) & (largest < .70)
    pieces = {}
    for p, q in zip(i[multi[i] & ok], j[multi[i] & ok]):
        pieces.setdefault(p, []).append(ref[q])
    for p, volumes in pieces.items():
        coverage[p] = polys[p].intersection(sg.union_all(volumes)).area / areas[p]
    result = np.zeros(len(areas), dtype="<u2")
    # Quand plusieurs volumes sont fusionnés, conserver la borne la plus tardive.
    np.maximum.at(result, i[ok], dates[j[ok]])
    result[coverage < .70] = 0
    return result


def pack(ids, years, path):
    keep = np.flatnonzero(years)
    keep = keep[np.argsort(ids[keep])]
    keys = ids[keep]
    if not len(keys) or keys.min()<1 or keys.max()>0xffffffff or np.any(np.diff(keys)<=0):
        raise ValueError("Identifiants invalides")
    if np.any((years[keep]<1100) | (years[keep]>2026)):
        raise ValueError("Années non valides")
    path.write_bytes(struct.pack("<4sI",b"MIL1",len(keys)) +
                     keys.astype("<u4").tobytes() + years[keep].astype("<u2").tobytes())
    print(len(keys), "dates,", len(years)-len(keys), "sans date")
    print({t:int(np.sum((years>0)&(years<=t))) for t in (1900,1950,1965,1980,2000,2010)})


# Dernier siècle documenté (année plafond), achèvement ou protection antérieure.
# Notices POP Mérimée du ministère de la Culture, extraites le 28/12/2026.
# Les identifiants supplémentaires représentent des volumes du même ensemble.
MERIMEE = {
    "PA49000048": (1900, 44604988, 21319457),  # La Thibaudière
    "PA00108984": (1800, 44180092, 44180094),  # Narcé
    "PA00109096": (1600, 44934133),
    "PA00108869": (1700, 44278296),  # Ursulines
    "PA00108892": (1600, 44277444),  # Pincé, borne étendue au XVIe
    "PA00108953": (1800, 44958427),
    "PA00108862": (1800, 44262160),
    "PA00108864": (1700, 44277764),  # Toussaint
    "PA00108909": (1500, 44277779),  # Logis Barrault
    "PA00108867": (1700, 44260958),
    "PA00108896": (1865, 44298065),  # Sainte-Marie, cf. almanach municipal
    "PA00108866": (1800, 21066505),  # Saint-Maurice
    "PA00108863": (1800, 44279845),  # Saint-Serge
    "PA00108873": (1200, 44276671),
    "PA00108860": (1738, 44274104, 44274103, 44274105),  # Ronceray
    "PA00108879": (1200, 44274111),
    "PA00108927": (1500, 44276554),
    "PA00109255": (1800, 44648224),
    "PA00109228": (1700, 44592132, 44592131),
    "PA00109281": (1600, 44613301),
    "PA00109231": (1600, 44142525, 44142561, 44142238),  # Plessis-Macé
    "PA00109445": (1700, 44295189),
    "PA00109361": (1800, 44241878),
    "PA00109446": (1820, 44262136),
    "PA00132703": (1200, 44277613),
    "PA49000008": (1855, 21320910),  # Pré-Pigeon
    "PA49000015": (1589, 44278964),
    "PA49000016": (1927, 44276868),  # Maison bleue
    "PA49000033": (1700, 44279795, 44279788, 44279790),  # Charnières-Louet
    "PA49000043": (1960, 44276568),
    "PA49000076": (1838, 3652611),
    "PA49000059": (1904, 44279456),
    "PA49000064": (1862, 44273953),  # Sainte-Thérèse, cf. almanach
    "PA00108857": (1700, 44182078),
    "PA00108935": (1900, 44277768),
    "PA00108939": (1875, 44287195),  # Palais de justice
    "PA00108919": (1900, 44276213),
    "PA00108904": (1700, 44274142),
    "PA00108978": (1844, 44610418),
    "PA00109097": (1500, 44927550),
    "PA00109062": (1800, 44184931),
    "PA00108955": (1700, 44958789),
    "PA00108902": (1900, 44278265),
    "PA00108942": (1500, 44278623),  # Tour de la Haute-Chaîne
    "PA00108989": (1800, 44385887),
    "PA00108878": (1700, 44289085),
    "PA00108880": (1900, 44278302, 44278301),  # Palais du Tau
    "PA00108941": (1878, 37542923),
    "PA00108934": (1500, 44274612),
    "PA00108874": (1700, 44274609),
    "PA00108985": (1300, 44180341),
    "PA00109368": (1700, 44387691),
    "PA00109229": (1400, 44589495),
    "PA00109237": (1900, 44408192),
    "PA00109431": (1846, 44611992),
    "PA00109367": (1500, 44383483),
    "PA00109346": (1840, 44192768),  # Protection à Savennières
    "PA00108891": (1902, 44274626),  # Protection de l'hôtel des Pénitents
}

AUTRES = {
    # Notices de lieux de l’atlas.
    44651248: 1800, 44395273: 1500,  # Pignerolle et Plessis-Bourré
    # Almanach des Archives municipales, chroniques sur les monuments.
    44276833: 1871,  # Grand Théâtre
    44276920: 1862,  # Protection de la tour Saint-Aubin
    # Plan Baedeker de 1899, date de présence et non de construction.
    44278626: 1899, 44278275: 1899, 44279844: 1899,  # Greniers, St-Joseph, séminaire
    44278312: 1899,  # Ancien hôtel de ville
    # Almanach des Archives municipales, contrôles complémentaires sur IGN.
    44278310: 1980, 44278314: 1980, 44278311: 1980,  # Nouvel hôtel de ville
    44278307: 1982, 44278308: 1982,  # Patinoire du Haras
    44279837: 1983, 19764288: 1983,  # Centre de congrès
    44930534: 1985,  # Parc des expositions
    3324679: 2001, 44275655: 2001, 44275654: 2001,  # Gare actuelle
    3786220: 2014, 17961197: 2019,  # AquaVita et IceParc
    40024154: 2012, 40024155: 2012, 40024156: 2012, 40024153: 2012,  # Atoll
    1256844568: 2012, 1256844569: 2012, 1256844572: 2012, 1256844573: 2012,
}


def corrections(ids, years):
    index = {x: i for i, x in enumerate(ids)}
    fixes = AUTRES.copy()
    for year, *volumes in MERIMEE.values():
        for fid in volumes:
            if fid in fixes:
                raise ValueError(f"Double correction {fid}")
            fixes[fid] = year
    print(len(fixes), "volumes contrôlés dont", len(MERIMEE), "notices Mérimée")
    for fid, year in fixes.items():
        years[index[fid]] = year


def main():
    ids, polys = current()
    dates, ref = read_bdnb()
    years = choose(polys, ref, dates)
    corrections(ids, years)
    pack(ids, years, OUT)


if __name__ == "__main__":
    main()
