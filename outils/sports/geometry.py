"""Croisement OSM, BD TOPO et Data ES. Le nord correspond à y décroissant."""
from sources import *
def rect(poly):
    bb=poly.minimum_rotated_rectangle
    q=np.array(bb.exterior.coords)
    sides=np.linalg.norm(np.diff(q,axis=0),axis=1)
    j=np.argmax(sides)
    v=q[j+1]-q[j]
    return np.array(bb.centroid.coords[0]),float(sides.max()),float(sides.min()),math.atan2(*v[::-1])%math.pi
def national_map():
    p=cache/'ign.geojson'
    if not p.exists():
        url='https://data.geopf.fr/wfs/ows?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=BDTOPO_V3:terrain_de_sport&BBOX=-0.82,47.31,-0.24,47.66,CRS:84&SRSNAME=CRS:84&OUTPUTFORMAT=application/json&COUNT=5000'
        r=requests.get(url,timeout=40)
        r.raise_for_status()
        p.write_bytes(r.content)
    for o in json.loads(p.read_text())['features']:
        tags=o['properties']
        if tags['etat_de_l_objet']!='En service':continue
        for coords in o['geometry']['coordinates']:
            pts=np.array(coords[0])[:,:2]
            code=city(*pts.mean(0))
            if not code:continue
            yield dict(id=tags['cleabs'],city=code,t=tags,p=np.column_stack(xy(*pts.T)).round(2).tolist())
