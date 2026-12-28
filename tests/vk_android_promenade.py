#!/usr/bin/env python3
"""Mesure dans l’APK de laboratoire Android avec ADB.

Un appareil autorisé est sélectionné automatiquement. Pour plusieurs appareils,
répéter --appareil ou fournir --tous. L'émulateur exige --emulateur.
L'APK de débogage fr.angersloire.carte.vulkan doit déjà être installée.
"""
import argparse
import json
import math
from pathlib import Path
import secrets
import statistics
import subprocess
import sys
import time

PACKAGE='fr.angersloire.carte.vulkan'
COMPONENT=PACKAGE+'/fr.angersloire.carte.MainActivity'
RESULT='banc-promenade.json'


def run(args, timeout=25):
    p=subprocess.run(['adb',*args],capture_output=True,timeout=timeout)
    if p.returncode:
        raise RuntimeError("Échec ADB. Vérifiez l’autorisation et la présence de l’APK de laboratoire debug.")
    return p.stdout


def appareils(selection,tous):
    available=[line.split()[0] for line in run(['devices']).decode().splitlines()
               if len(line.split())>=2 and line.split()[1]=='device']
    if not available:
        raise RuntimeError("Aucun appareil ADB autorisé.")
    if selection:
        if not set(selection)<=set(available):
            raise RuntimeError("Un appareil sélectionné est absent ou non autorisé.")
        return list(dict.fromkeys(selection))
    if len(available)>1 and not tous:
        raise RuntimeError("Plusieurs appareils. Précisez --appareil ou --tous.")
    return available


def valide(data,identifiant):
    def require(ok,label):
        if not ok: raise ValueError('Contrôle invalide · '+label)
    require(data['schema']=='alm.promenade.v1' and data['id']==identifiant,'identifiant')
    if data['etat']!='termine':
        raise ValueError(data.get('erreur','Comparaison interrompue'))
    require((data['largeur'],data['hauteur'],data['poses'],data['prechauffage'])==(720,450,48,8),'dimensions')
    require([s['id'] for s in data['scenes']]==['iceparc','ralliement'],'scènes')
    for s in data['scenes']:
        require(s['triangles']>0 and s['octets']>0,'maillage')
        require(s['vulkan']['paquets_rendus']==57 and s['vulkan']['msaa']==4,'réponses Vulkan')
        require('WebGL' in s['webgl']['api'] and s['webgl']['rendu'],'contexte WebGL')
        require(s['comparable']==(s['webgl']['msaa']==s['vulkan']['msaa']),'anticrénelage')
        for moteur in ['webgl','vulkan']:
            m=s[moteur]
            t=sorted(m['temps_ms'])
            require(len(t)==48 and all(math.isfinite(x) and x>0 for x in t),'échantillons')
            require(t[23]==m['p50_ms'] and t[45]==m['p95_ms'],'centiles')
            require(abs(statistics.fmean(t)-m['moyenne_ms'])<=.001,'moyenne')
        d=s['vulkan'].get('direct',{})
        if d and 'erreur' not in d:
            t=sorted(d['temps_ms'])
            require(d['paquets']==57 and len(t)==48 and all(math.isfinite(x) and x>0 for x in t),'échantillons directs')
            require(t[23]==d['p50_ms'] and t[45]==d['p95_ms'],'centiles directs')
            require([q['pose'] for q in d['par_pose']]==[0,6,12,30,36],'poses Android')
            print(s['id'],'texture Android',d['p50_ms'],d['p95_ms'],'ms',flush=True)
        else:
            print(s['id'],'texture Android indisponible',flush=True)
        quality=s['qualite']
        require([p['pose'] for p in quality['par_pose']]==[0,6,12,30,36],'poses de contrôle')
        for q in [quality,*quality['par_pose']]:
            require(0<=q['mae_rgb']<=255 and 0<=q['identiques_pct']<=100 and
                    0<=q['ecart_sup_12_pct']<=100,'écarts RVB')


def essai(serial,dossier,delai,emulateur):
    def adb(*args,timeout=25):return run(['-s',serial,*args],timeout=timeout)
    def shell(*args):return adb('shell',*args).decode(errors='replace').strip()
    virtual=any(shell('getprop',k)=='1' for k in ('ro.kernel.qemu','ro.boot.qemu')) or serial.startswith('emulator-')
    if virtual and not emulateur:raise RuntimeError('Émulateur détecté. Relancez avec --emulateur.')
    if not shell('pm','path',PACKAGE).startswith('package:'):
        raise RuntimeError('APK de laboratoire absente.')
    adb('exec-out','run-as',PACKAGE,'pwd')
    identifiant=secrets.token_hex(12)
    dossier.mkdir(parents=True,exist_ok=True)
    label='Émulateur Android' if virtual else 'Android · émulation non détectée'
    print(label,shell('getprop','ro.build.version.release'),flush=True)
    start=time.monotonic()
    # -S vise exclusivement l’édition de laboratoire. L’application habituelle
    # reste intacte. Aucune suppression de données ou de journaux.
    status=adb('shell','am','start','-S','-W','-n',COMPONENT,'--ez','banc_promenade','true',
               '--es','banc_id',identifiant,timeout=90).decode(errors='replace')
    if 'Error:' in status or 'Exception' in status:
        raise RuntimeError('La vue de laboratoire n’a pas démarré.')
    next_log=20
    while time.monotonic()-start<delai:
        time.sleep(3)
        age=time.monotonic()-start
        if age>=next_log:
            print(f'Comparaison en cours · {age:.0f} s',flush=True)
            next_log=age+30
        if age>45:
            status=shell('if command -v pidof >/dev/null; then pidof '+PACKAGE+' || echo absent; fi')
            if status=='absent':
                raise RuntimeError('Processus de laboratoire arrêté avant la fin des deux scènes.')
        try:
            raw=adb('exec-out','run-as',PACKAGE,'cat','files/'+RESULT)
            if len(raw)>131072:raise ValueError('Rapport trop volumineux')
            data=json.loads(raw)
        except (json.JSONDecodeError,UnicodeDecodeError,RuntimeError):
            continue
        if not isinstance(data,dict) or data.get('id')!=identifiant:continue
        data['controle_adb']={'emulateur_detecte':virtual,'duree_secondes':round(age,2)}
        (dossier/RESULT).write_text(json.dumps(data,ensure_ascii=False,indent=2,allow_nan=False)+'\n')
        # Aucune capture sur téléphone. Sur l'émulateur de test, vérifier
        # que seule l’application de laboratoire est au premier plan.
        if virtual:
            time.sleep(.8)
            if any('mCurrentFocus=' in l and PACKAGE+'/' in l for l in shell('dumpsys','window').splitlines()):
                image=adb('exec-out','screencap','-p')
                if image.startswith(b'\x89PNG'):(dossier/'comparaison.png').write_bytes(image)
        valide(data,identifiant)
        print(dossier/RESULT,flush=True)
        for s in data['scenes']:
            print(s['nom'],*(f"{key} p50 {s[key]['p50_ms']} ms, p95 {s[key]['p95_ms']} ms"
                              for key in ('webgl','vulkan')),f"MAE {s['qualite']['mae_rgb']}/255",
                  '' if s['comparable'] else 'MSAA différent',flush=True)
        return
    raise TimeoutError('Rapport du nouvel essai absent après le délai demandé.')


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    groupe=parser.add_mutually_exclusive_group()
    groupe.add_argument('--appareil',action='append',metavar='SERIE')
    groupe.add_argument('--tous',action='store_true')
    parser.add_argument('--emulateur',action='store_true',help='Autoriser aussi un AVD et sa capture de contrôle')
    parser.add_argument('--sortie',type=Path,default=Path('verification/bench'))
    parser.add_argument('--delai',type=int,default=1200,help='Délai par appareil, en secondes')
    opts=parser.parse_args()
    devices=appareils(opts.appareil,opts.tous)
    erreurs=0
    for i,serial in enumerate(devices,1):
        sous_dossier=opts.sortie if len(devices)==1 else opts.sortie/f'appareil-{i:02d}'
        try:essai(serial,sous_dossier,opts.delai,opts.emulateur)
        except (RuntimeError,ValueError,TypeError,KeyError,TimeoutError,subprocess.TimeoutExpired) as e:
            erreurs+=1
            msg='Délai de commande ADB dépassé' if isinstance(e,subprocess.TimeoutExpired) else str(e)
            print(f'Essai {i} interrompu · {msg}',file=sys.stderr)
    return int(erreurs>0)


if __name__=='__main__':
    try:sys.exit(main())
    except (RuntimeError, FileNotFoundError) as e:sys.exit(str(e))
