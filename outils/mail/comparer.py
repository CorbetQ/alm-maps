"""Construit un comparateur hors ligne des sorties de promenade.py et des deux vues du Lavoir.
Python 3.11+, ImageMagick 7 avec WebP. Même résolution et qualité des deux côtés.
python outils/mail/comparer.py /chemin/vers/les/captures [--partiel]
"""
import argparse
import base64
import csv
import hashlib
import json
from pathlib import Path
import struct
import re
import subprocess

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
ASSETS = ROOT/'app/src/main/assets/atlas'
NOM = 'Angers-Loire-Carte-2.9.0-Comparateur.html'
MAX = 17_000_000
def encode(b):
    return base64.b64encode(b).decode('ascii')

def webp(path, quality, cache):
    src = path.read_bytes()
    if path.suffix=='.png' and (src[:8]!=b'\x89PNG\r\n\x1a\n' or struct.unpack('>II',src[16:24])!=(1053,650)):
        raise ValueError(f'Cadrage inattendu pour {path}')
    key = hashlib.sha256(src).hexdigest()+f'-{quality}.webp'
    if cache and (cache/key).is_file():
        return encode((cache/key).read_bytes())
    data = subprocess.run(['magick','-','-strip','-quality',str(quality),
                           '-define','webp:method=4','webp:-'],
                           input=src,stdout=subprocess.PIPE,check=True).stdout
    assert data[:4]==b'RIFF' and data[8:12]==b'WEBP'
    if cache:
        (cache/key).write_bytes(data)
    return encode(data)

def assemble(base, partial, cache):
    if cache:
        cache.mkdir(parents=True,exist_ok=True)
    views = json.loads((HERE.parent/'ardoisieres/cadrages.json').read_text())
    with (ROOT/'docs/ardoisieres/communes.csv').open(encoding='utf-8-sig') as f:
        communes = {c['insee']:c for c in csv.DictReader(f,delimiter=';')}
    with (ROOT/'docs/mail/communes.csv').open(encoding='utf-8-sig') as f:
        for c in csv.DictReader(f,delimiter=';'):
            communes[c['code']].update(c)
    for c in communes.values():
        c['photos']=[]
    mail=(ROOT/'docs/mail/travees.md').read_text()
    for i,ident in enumerate(re.findall(r'/api/pictures/([0-9a-f-]+)/sd.jpg',mail),1):
        communes['49007']['photos'].append(['Rue du Mail, vue '+str(i),'mw014 · 08/05/2026 · Licence Ouverte 2.0','https://panoramax.ign.fr/#pic='+ident])
    assert len(communes['49007']['photos'])==10
    with (ROOT/'docs/mail/prises.csv').open(encoding='utf-8-sig') as f:
        for r in csv.DictReader(f,delimiter=';'):
            if r['statut']!='retenue': continue
            assert r['lien'].startswith('https://')
            credit=' · '.join([r['auteur'],r['date'],r['licence']])
            communes[r['insee']]['photos'].append([r['repère'],credit,r['lien']])
    assert all(c['photos'] for c in communes.values())
    assert len(views)==36 and len(communes)==29 and set(list(views)[:29])==communes.keys()
    font = encode((ASSETS/'fonts/sans.woff2').read_bytes())
    licence = '\n'.join(line.rstrip() for line in (ASSETS/'fonts/OFL.txt').read_text().split('\n'))
    logo = (ASSETS/'logo.svg').read_text()
    source = (HERE/'comparer.html.in').read_text()
    source = source.replace('@@FONT@@',font).replace('@@LICENCE@@',licence).replace('@@LOGO@@',logo)
    pairs=[]
    for key in list(communes)+['place','clocher']:
        rue=key in communes
        paths = [base/group/(key+('-jour.jpg' if rue else '.png')) for group in ('avant','apres')]
        if partial and not all(p.is_file() for p in paths):
            continue
        city = communes[key] if rue else next(c for c in communes.values() if 'Linières' in c['commune'])
        mode = 'Promenade' if rue else 'Survol 3D'
        label = views[key]['rue'] if rue else ('Rue du Lavoir' if key=='place' else 'Rue des Rochettes')
        hint = 'Examinez les ouvertures, les encadrements et les reflets des vitrages.' if rue else 'Suivez les noms de rues le long des toitures de l’église.'
        if key=='49007': hint='Observez les portes, les encadrements et les vitrines de la rue du Mail.'
        pairs.append((dict(key=key,city=city,mode=mode,label=label,group=0 if rue else 1,hint=hint),paths))
    if not pairs:
        raise ValueError('Aucune paire de captures')
    for quality in [94,90,87,84,81]:
        data = [dict(info,images=[webp(path,quality,cache) for path in paths]) for info,paths in pairs]
        payload = json.dumps(data,separators=(',',':'),ensure_ascii=False).replace('<',r'\u003c')
        page = source.replace('@@DATA@@',payload).replace('@@QUALITY@@',str(quality)).encode('utf-8')
        print(len(pairs),'paires, WebP',quality,',',len(page),'octets',flush=True)
        if len(page)<MAX:
            return page
    raise ValueError('Le comparateur dépasse 17 Mo')

if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('dossier',type=Path)
    parser.add_argument('--sortie',type=Path)
    parser.add_argument('--partiel',action='store_true',help='contrôle provisoire sur les paires disponibles')
    parser.add_argument('--cache',type=Path,help='cache local des encodages')
    args=parser.parse_args()
    output=args.sortie or args.dossier/('essai-comparateur.html' if args.partiel else NOM)
    output.write_bytes(assemble(args.dossier,args.partiel,args.cache))
    print(output.name,hashlib.sha256(output.read_bytes()).hexdigest())
