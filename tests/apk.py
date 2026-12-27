from pathlib import Path
import sys,zipfile,hashlib,subprocess
root=Path(__file__).resolve().parents[1]
apk=Path(sys.argv[1])
print('APK',apk.name,apk.stat().st_size,'octets')
summary=subprocess.check_output(['aapt2','dump','badging',str(apk)]).decode()
for item in ['fr.angersloire.carte','Angers Loire Carte','fr.angersloire.carte.MainActivity','REQUEST_INSTALL_PACKAGES','ACCESS_FINE_LOCATION','ACCESS_COARSE_LOCATION','INTERNET']:
 assert item in summary,item
assert 'ACCESS_BACKGROUND_LOCATION' not in summary
assert 'application-debuggable' not in summary
print('\n'.join(l for l in summary.splitlines() if l.startswith(('package:','minSdkVersion','targetSdkVersion','launchable-activity','native-code'))))
report=subprocess.check_output(['apksigner','verify','--verbose','--print-certs',str(apk)]).decode()
print('\n'.join(l for l in report.splitlines() if 'v2 scheme' in l or 'SHA-256' in l))
assets=root/'app/src/main/assets'
with zipfile.ZipFile(apk,metadata_encoding="utf-8") as ar:
 assert ar.testzip() is None
 assert not [f for f in ar.namelist() if f.endswith(('.p12','.jks','.keystore'))]
 different=[]
 allfiles=[f for f in assets.rglob('*') if f.is_file()]
 for f in allfiles:
  k='assets/'+f.relative_to(assets).as_posix()
  if k not in ar.NameToInfo or f.read_bytes()!=ar.read(k):different.append(k)
 print(len(allfiles),'ressources sources,',len(different),'différences dans le paquet',different[:15])
 assert not different
with open(apk,'rb') as f:print(hashlib.file_digest(f,'sha256').hexdigest(),apk.name)
