"""Essai de la version de laboratoire sur émulateur CI, sans connexion à un compte."""
from pathlib import Path
import subprocess as sp
from time import sleep, monotonic
from PIL import Image
import xml.etree.ElementTree as ET
import re,sys,json
reference='--webgl' in sys.argv
out=Path('verification')
out.mkdir(exist_ok=True)
pkg='fr.angersloire.carte.vulkan'
def adb(*args):return sp.check_output(['adb',*map(str,args)],timeout=30)
def shell(*args):return adb('shell',*args).decode().strip()
def logs():
    return (out/'journal.txt').read_text(errors='replace')
def app_focused():
    win=next((x for x in shell('dumpsys','window').splitlines() if 'mCurrentFocus=' in x),'')
    print(win,flush=True)
    if 'ANR' in win and 'com.android.launcher3' in win and shell('getprop','ro.kernel.qemu')=='1':
        # Le lanceur du système a parfois démarré trop lentement. Ne jamais
        # effacer un diagnostic de non-réponse de la carte.
        print('Incident du lanceur Android',flush=True)
        shell('am','force-stop','com.android.launcher3')
        sleep(3)
        win=next((x for x in shell('dumpsys','window').splitlines() if 'mCurrentFocus=' in x),'')
        print(win,flush=True)
    if 'ANR' in win or 'Application Not Responding' in win:
        raise RuntimeError(win)
    assert pkg in win, 'Fenêtre extérieure à la carte'
def snap(name):
    app_focused()
    data=adb('exec-out','screencap','-p')
    (out/(name+'.png')).write_bytes(data)
    image=Image.open(out/(name+'.png')).convert('RGB')
    w,h=image.size
    thumb=image.crop((w*.1,h*.28,w*.78,h*.56)).resize((100,100))
    hist=sorted(thumb.getcolors(10001),reverse=True)
    print(name,len(hist),'couleurs',hist[0],flush=True)
    assert len(hist)>50 and hist[0][0]<9500
    if shell('getprop','ro.kernel.qemu')=='1' or shell('getprop','ro.boot.qemu')=='1':
        # Mesures indicatives par étape, jamais de données de localisation.
        mem=shell('dumpsys','meminfo',pkg)
        number=re.search(r'TOTAL PSS:\s*(\d+)',mem)
        if number:
            with (out/'memoire.jsonl').open('a') as f:
                print(json.dumps({'etape':name,'pss_kio':int(number[1])}),file=f)
    return w,h
def wait_for(text,seconds):
    start=monotonic()
    while monotonic()-start<seconds:
        if any(mark in logs() for mark in ([text] if isinstance(text,str) else text)):return True
        if monitor.poll() is not None:raise RuntimeError('Émulateur arrêté')
        sleep(2)
    return False
def button(name):
    shell('uiautomator','dump','/data/local/tmp/carte.xml')
    tree=ET.fromstring(adb('exec-out','cat','/data/local/tmp/carte.xml'))
    for el in tree.iter('node'):
        if name in [el.get('text'),el.get('content-desc')]:
            l,t,r,b=map(int,re.findall('[0-9]+',el.get('bounds')))
            shell('input','tap',(l+r)//2,(t+b)//2)
            return True
    return False
if reference:
    assert shell('getprop','ro.kernel.qemu')=='1' or shell('getprop','ro.boot.qemu')=='1'
    shell("echo '_ --ignore-gpu-blocklist --enable-webgl' > /data/local/tmp/webview-command-line")
adb('logcat','-c')
stream=(out/'journal.txt').open('wb')
monitor=sp.Popen(['adb','logcat','-v','time','-s','AtlasVulkan:I','AtlasRender:I','AndroidRuntime:E','libc:F','vulkan:W','Vulkan:W','lowmemorykiller:I','lmkd:I','ActivityManager:W'],stdout=stream)
try:
    print([x for x in shell('pm','list','features').splitlines() if 'vulkan' in x])
    shell('am','start','-W','-n',pkg+'/fr.angersloire.carte.MainActivity','--ez','reference_webgl','true' if reference else 'false')
    assert wait_for('Image de carte disponible',100), logs()
    sleep(18)
    w,h=snap('depart')
    shell('input','swipe',w//2,h//2,int(w*.36),int(h*.43),1800)
    sleep(9)
    snap('deplacement')
    for attempt in range(2):
        assert button('Promenade') or button('Balade'), 'Commande Promenade introuvable'
        if wait_for('Commande walk',8):break
        app_focused()
    assert 'Commande walk' in logs(), 'Appui non reçu'
    assert wait_for('Rue ouverte',35),logs()[-800:]
    if 'Canal binaire installé' in logs():
        assert wait_for(('Image directe présentée','Calcul 2 ·','Promenade · Secours'),100), logs()[-1100:]
    else:
        assert reference and wait_for('Promenade · WebGL',90), logs()[-1100:]
    sleep(6)
    snap('promenade')
    if reference or 'Canal binaire installé' in logs():
        # Action publique et accessible dans le dialogue de promenade.
        # La touche Retour physique est un scénario de test distinct.
        assert button('Revenir à la carte') or button('Carte'), 'Commande Carte introuvable'
        assert wait_for('Rue fermée',35),logs()[-800:]
        sleep(5)
        assert button('Passer en 2D')
        assert wait_for('Caméra 2D',25), logs()[-1100:]
        sleep(7)
        assert button('Zoom avant')
        sleep(5)
        shell('input','swipe',w//3,int(h*.33),int(w*.61),int(h*.38),1900)
        sleep(8)
        snap('plan')
        assert button('Passer en 3D')
        assert wait_for('Caméra 3D',25), logs()[-1100:]
        sleep(9)
        assert button('Zoom avant')
        sleep(9)
        assert button('Zoom avant')
        sleep(12)
        snap('survol')
        print([i for i in (2,3,4,6,7,8) if 'Calcul %d ·'%i in logs()], 'calculs Android vérifiés')
    # Compteurs du même parcours avant le scénario indépendant de la touche Retour.
    stats=shell('dumpsys','gfxinfo',pkg,'framestats')
    if reference or 'Canal binaire installé' in logs():
        assert button('Promenade') or button('Balade')
        for _ in range(38):
            if logs().count('Rue ouverte')>=2:break
            sleep(1)
        assert logs().count('Rue ouverte')>=2, logs()[-1100:]
        sleep(15)
        shell('input','keyevent','BACK')
        for _ in range(35):
            if logs().count('Rue fermée')>=2:break
            sleep(1)
        assert logs().count('Rue fermée')>=2,logs()[-1100:]
        sleep(3)
        snap('retour')
        print('Retour matériel et bouton Carte vérifiés')
    print(logs()[-2400:])
    assert shell('pidof',pkg)
    assert 'FATAL EXCEPTION' not in logs() and ('ANR in '+pkg) not in logs()
    if not reference and 'AtlasVulkan' not in logs():
        raise RuntimeError("Aucun calcul sur la passerelle binaire")
    (out/'trames.txt').write_text(stats)
    if reference:
        assert 'Promenade · WebGL' in logs() and 'Canal binaire installé' not in logs()
    else:
        assert 'Promenade · Secours' not in logs(), 'La promenade a basculé sur le moteur de secours'
        assert 'Image directe présentée' in logs() or 'Calcul 2 ·' in logs(), 'Rendu de promenade non confirmé'
finally:
    if monitor.poll() is None and not (out/'trames.txt').is_file():
        try:
            (out/'trames-incompletes.txt').write_text(shell('dumpsys','gfxinfo',pkg,'framestats'))
            if any('mCurrentFocus=' in l and pkg+'/' in l for l in shell('dumpsys','window').splitlines()):
                (out/'interruption.png').write_bytes(adb('exec-out','screencap','-p'))
        except Exception as e: print('Diagnostic indisponible',e)
    if monitor.poll() is None: monitor.terminate()
    stream.close()
    print(logs()[-3300:])
