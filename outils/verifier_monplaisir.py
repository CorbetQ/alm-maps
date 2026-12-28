"""Contrôle du paquet et des mesures de Monplaisir 03. Python standard uniquement."""
import argparse
import hashlib
import json
from pathlib import Path
import re
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
SESSION = ROOT / 'versions/controles/Monplaisir-3'
ANDROID = SESSION / 'android'

def verifier(test, explication):
    if not test:
        raise ValueError(explication)

def empreinte(path):
    digest = hashlib.sha256()
    with path.open('rb') as fichier:
        for bloc in iter(lambda: fichier.read(1024 * 1024), b''):
            digest.update(bloc)
    return digest.hexdigest()

def paquet(path):
    attendu = (ANDROID / 'ALC-Vulkan-test.apk.sha256').read_text().split()[0]
    verification = json.loads((ANDROID / 'controle.json').read_text())
    verifier(path.stat().st_size == verification['apk'], 'Taille du paquet incorrecte')
    verifier(empreinte(path) == attendu, 'L’empreinte de l’APK de test ne correspond pas')
    with ZipFile(path) as apk:
        verifier(len(verification['abi']) == 4, 'Architecture manquante')
        for abi, symbols in verification['abi'].items():
            for library in ('carte', 'services'):
                code = apk.read(f'lib/{abi}/lib{library}.so')
                verifier(code.startswith(b'\x7fELF'), f'Bibliothèque invalide {library} {abi}')
            for symbol in symbols:
                verifier(('Java_fr_angersloire_carte_' + symbol).encode() in code, f'{abi} · {symbol}')
        for name, hexa in verification['wasm'].items():
            verifier(hashlib.sha256(apk.read(name)).hexdigest() == hexa, name)
    print('APK de référence, quatre architectures et modules embarqués vérifiés.')

def mesures():
    scenes = 0
    for systeme in ('15', '16'):
        data = json.loads((ANDROID / (systeme + '.json')).read_text())
        verifier(data['etat'] == 'termine' and data['appareil']['android'] == systeme, systeme)
        for scene in data['scenes']:
            scenes += 1
            gl, vk = scene['webgl'], scene['vulkan']
            verifier(gl['msaa'] == vk['msaa'] == 4, 'Anticrénelage non comparable')
            for canal in (gl, vk, vk['direct']):
                temps = sorted(canal['temps_ms'])
                verifier(len(temps) == 48 and temps[0] > 0, 'Série de temps incomplète')
                for i, quantile in ((23, 'p50_ms'), (45, 'p95_ms')):
                    verifier(temps[i] == canal[quantile], quantile)
            poses = vk['direct']['par_pose']
            verifier(len(poses) == 5 and all(v['ecart_max'] == 0 and v['alpha_distinct_pct'] == 0
                                              for v in poses), 'Différence de texture')
    verifier(scenes == 4, 'Il manque une scène de mesure')
    etat = json.loads((SESSION / 'calculs/identite.json').read_text())
    for nom, valeurs in etat.items():
        verifier(valeurs['alpha02'] == valeurs['alpha03'] == empreinte(SESSION / 'linux' / nom), nom)
    for nom, cle in [('atlas', 'plans'), ('survols', 'survols')]:
        session = json.loads((SESSION / 'calculs' / (nom + '.json')).read_text())
        verifier(len(session[cle]) == 29 and not session['errors'], nom)
        verifier(all(op['ok'] for op in session['operations']), nom)
    journal = (ANDROID / 'carte/journal.txt').read_text()
    verifier('Image directe présentée' in journal and 'Promenade · Secours' not in journal,
             'Présentation native non confirmée')
    print('Mesures Android, 20 textures directes, quatre vues Linux et deux parcours de 29 communes vérifiés.')
    for chemin in ('reference', 'carte'):
        fiche = ANDROID / chemin / 'trames.txt'
        if not fiche.exists():
            print(f'{chemin} · parcours incomplet')
            continue
        lignes = fiche.read_text()
        total, tard = [int(re.search(cle + r':\s+(\d+)', lignes)[1])
                       for cle in ('Total frames rendered', 'Janky frames')]
        verifier(0 <= tard <= total and total > 0, chemin)
        print(f'{chemin} · {tard}/{total} trames en retard selon Android')

if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('apk', type=Path, nargs='?', help='APK provenant du lot GitHub Actions de référence')
    args = cli.parse_args()
    mesures()
    if args.apk:
        paquet(args.apk)
