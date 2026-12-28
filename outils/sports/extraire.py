"""Extraire les objets sportifs du PBF de la région Pays de la Loire."""
from contexte import *
import osmium as o,sys
def collect(source):
    data=[]
    fp=o.FileProcessor(source).with_locations().with_filter(o.filter.KeyFilter(
        'leisure','sport','building','amenity','golf','man_made','tower:type','highway'))
    for el in fp:
        if el.is_relation():continue
        if el.is_way():
            if len(el.nodes)<2:continue
            loc=el.nodes[0].location
        else:loc=el.location
        if not loc.valid()or not (-.82<loc.lon<-.24 and 47.31<loc.lat<47.66):continue
        t=dict(el.tags)
        if not ('sport'in t or t.get('leisure')in ('pitch','track','swimming_pool','stadium','sports_centre','sports_hall','ice_rink','golf_course','miniature_golf','fitness_station','fitness_centre','horse_riding','water_park','bowling_alley','skate_park','dance','marina') or t.get('building')in ('stadium','grandstand','sports_hall','sports_centre','riding_hall')or 'golf'in t or t.get('tower:type')=='lighting'):continue
        if el.is_way():pts=[(p.lon,p.lat)for p in el.nodes if p.location.valid()]
        else:pts=[(loc.lon,loc.lat)]
        if not pts:continue
        x,y=np.mean(pts,axis=0)
        code=city(x,y)
        if not code:continue
        coords=np.array(xy(*np.array(pts).T)).round(2).T.tolist()
        data.append(dict(id=('w'if el.is_way()else'n')+str(el.id),city=code,t=t,p=coords))
    print(fp.header.get('osmosis_replication_timestamp'),len(data),Counter(x['t'].get('leisure')for x in data))
    (cache/'osm.json').write_text(json.dumps(data,ensure_ascii=False))
if __name__=='__main__':collect(sys.argv[1])
