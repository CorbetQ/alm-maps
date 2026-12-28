"""Conserver le volume quand le MNS ne permet pas de reconnaître le profil."""
import numpy as np

def ancrer(h,kind,v,z,pred,retenus):
    # Le centrage dépend de la géométrie des cellules couvertes et de la
    # référence BD TOPO, jamais de la cote des éventuels retours au sol.
    if len(pred)<4 or kind=='pavillon':return v,'référence'
    bottom=v.min()
    if len(pred)>=14 and np.count_nonzero(retenus)>=.68*len(pred):
        # Ajustement collectif et borné. Aucun déplacement de sommet isolé,
        # aucun changement de pente si les observations sont concordantes.
        delta=z[retenus]-pred[retenus]
        d=np.median(delta)
        if abs(d)<max(2,h*.33) and np.median(abs(delta-d))<.70 and d+bottom>=.75:
            return v+d,'médiane bornée'
    rise=max(.01,np.mean(pred)-bottom)
    scale=max(.16,min(1.,max(.2,h-.24 if kind=='tunnel' else h-.62)/rise))
    level=max(.28 if kind=='tunnel' else .50,h-rise*scale)
    return (v-bottom)*scale+level,'centrage' if scale==1. else 'centrage limité'

def modifier(row,encoded,stats,data=None):
    import base64,struct
    if stats['mode']!='typologie':return encoded,'profil MNS'
    if data is None:
        from controle import echantillonner
        z,pred,retenus=echantillonner(row,initial=True)
    else:z,pred,retenus=data
    body=bytearray(base64.b64decode(encoded))
    n=struct.unpack_from('<H',body,2)[0]
    v=np.ndarray((n,),dtype='<i2',buffer=body,offset=14,strides=(10,))
    znew,mode=ancrer(row[2]['h'],stats['forme'],v.astype(float)*.01,z,pred,retenus)
    v[:]=np.rint(znew*100).astype('<i2')
    assert v.min()>0 and v.max()>v.min(),row[0]
    stats['bas_m']=v.min()/100
    stats['haut_m']=v.max()/100
    return base64.b64encode(body).decode(),mode

if __name__=='__main__':
    from generer import batiments,atlas,docs
    from lecture_volumes import estimes
    import csv,gzip,io,json,sys
    from collections import Counter
    from pathlib import Path
    with gzip.open(docs/'volumes.csv.gz','rt') as source:
        rows={int(r['id_bdtopo']):r for r in csv.DictReader(source,delimiter=';')}
    assert len(rows)==len(estimes)==7714
    assert 'ancrage' not in rows[next(iter(rows))], 'Relancer generer.py avant de recalculer les ancrages.'
    for row in batiments(Path(sys.argv[1])):
        i=row[0]
        estimes[i],rows[i]['ancrage']=modifier(row,estimes[i],rows[i])
    print(Counter(r['ancrage'] for r in rows.values()))
    s=(atlas/'profils-estimes.js').read_text().split('export const profils=')[0]
    (atlas/'profils-estimes.js').write_text(s+'export const profils='+json.dumps(estimes,sort_keys=True,separators=(',\n',':'))+'\n')
    text=io.StringIO()
    w=csv.DictWriter(text,fieldnames=next(iter(rows.values())).keys(),delimiter=';')
    w.writeheader();w.writerows(rows.values())
    (docs/'volumes.csv.gz').write_bytes(gzip.compress(text.getvalue().encode(),mtime=0))
