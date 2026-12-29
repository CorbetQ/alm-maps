"""Atténuer les terrassements des aménagements récents de l'aérodrome d'Avrillé."""
from relief import interpolation, ecrire, R, NORD
from pathlib import Path
import math
import sys
import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as ndi

def champ():
    # Même référentiel que les chemins de 1925 dans aviation-temps.js.
    pas=2*math.pi*R/16777216
    x=(32661*360/65536-180+.555)*R*math.pi/180
    y=R*(NORD-math.pi*(1-2*22915/65536))
    # Ne pas toucher les bas-côtés du chemin de fer, la route, l'ancien
    # hangar ni l'emprise du chantier de l'A11, traitée séparément.
    bord=[(197,374),(326,191),(630,376),(786,445),(836,570),(777,757),
          (671,866),(562,868),(457,791),(298,494),(338,432),(296,392),(249,416)]
    ox,oy=math.floor(x+110*pas),math.floor(y+100*pas)
    mur=Image.new('L',(1390,1440))
    ImageDraw.Draw(mur).polygon([(x+a*pas-ox,y+b*pas-oy)for a,b in bord],fill=1)
    dedans=np.array(mur,dtype=bool)
    d=ndi.distance_transform_edt(dedans)
    poids=np.sin(np.clip(d/56,0,1)*math.pi/2).astype('float32')**2
    j,i=np.mgrid[:1440,:1390].astype('float32')
    z=interpolation('deniveles/angers',ox+i,oy+j)
    assert np.min(z)>0
    # Conserver la pente générale, rejeter les buttes et les petites fosses.
    fond=ndi.gaussian_filter(z,32)
    for _ in range(2):
        fond=ndi.gaussian_filter(np.clip(z,fond-6,fond+6),28)
    return ('prairie',1980,(ox,oy,ox+1389,oy+1439),poids,fond,~dedans,1)

if __name__=='__main__':
    ecrire([champ()],Path(sys.argv[1]),'prairie.bin','prairie.csv')
