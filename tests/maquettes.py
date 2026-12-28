"""Tester en mémoire les sept scènes avec le moteur natif compatible."""
import json,ctypes as ct,gzip,os,subprocess,tempfile
from pathlib import Path
with tempfile.TemporaryDirectory() as tmp:
    so=Path(tmp)/'rendu.so'
    headers=Path(os.environ['JAVA_HOME'])/'include'
    subprocess.run(['g++','-std=c++17','-Wall','-Werror','-fPIC','-shared','-O3','-I'+str(headers),'-I'+str(headers/'linux'),
                    'app/src/main/cpp/compatible.cpp','-lm','-o',str(so)],check=True)
    lib=ct.CDLL(str(so))
    lib.renderScene.argtypes=[ct.POINTER(ct.c_float),ct.c_int,ct.c_float,ct.c_float,ct.c_float,ct.c_int,ct.c_int,ct.POINTER(ct.c_int)]
    lib.renderScene.restype=ct.c_bool
    scenes=json.load(gzip.open('app/src/main/assets/visites.bin'))
    for k,floats in scenes.items():
        a=(ct.c_float*len(floats))(*floats)
        for angle,pitch,zoom in [(-.5,.82,1.15),(-1.5,.18,2.4),(.05,1.56,1.2)]:
            w,h=960,760
            im=(ct.c_int*(w*h))()
            assert lib.renderScene(a,len(floats)//10,angle,pitch,zoom,w,h,im)
            assert len(set(im[::17]))>=6,k
            assert im[(h//2)*w+w//2] & 0xFFFFFF!=0x0F2533,k
    print(len(scenes)*3,'vues du moteur natif en C++ vérifiées.')
