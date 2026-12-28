"""Visites pédagogiques. Coordonnées locales schématiques, pas des plans d'évacuation."""
from math import cos,sin,pi,hypot,atan2
from pathlib import Path
import gzip,json
scenes={}
def begin(name):
    global objects
    objects=scenes[name]=[]
def box(x,y,z,w,d,h,color,angle=0):
    objects.extend(round(a,5) for a in (x,y,z,w,d,h,*[int(color[i:i+2],16)/255 for i in (0,2,4)],angle))
def wall(a,b,z,d,h,c):
    x,y=a;u,v=b
    box((x+u)/2,(y+v)/2,z,hypot(u-x,v-y),d,h,c,atan2(v-y,u-x))
ivory='f6ecda'; blue='477ea5'; wood='c88753'; gold='ffc357';red='ca434c';teal='209d93'
def ring(x,y,r,width,z,c):
    for i in range(48):
        angle=i*pi/24
        box(x+cos(angle)*r,y+sin(angle)*r,z,width,r*.134,.026,c,angle)
def rink(name,length,depth):
    begin(name)
    box(0,0,-1,length+18,depth+21,1.9,'718e9a')
    box(0,0,.01,length,depth,.08,'d9f4f9')
    w=length/2;d=depth/2
    for side in (-1,1):
        for i in range(5 if length==60 else 2):
            box(0,side*(d+2.6+i*1.58),.6+i*.8,length+4,1.65,1.2+i*.05,'506d85')
            for j in range(-23,24):
                if j%9==0:continue
                x=j*(w-.5)/24;y=side*(d+2.6+i*1.58)
                c='29779a' if ((j+25)//6+i)%4 else '399cb9'
                box(x,y,1.45+i*.83,1,.95,.48,c)
                box(x,y+.39*side,2.1+i*.83,1,.18,1.3,c)
        box(0,d*side,.55,length,.25,1.1,ivory)
        box(0,d*side,1.15,length,.32,.13,red)
        box(w*side,0,.55,.25,depth,1.1,ivory)
        box(w*side,0,1.15,.32,depth,.13,red)
        box((w-4)*side,0,.075,.09,depth,.022,red)
        box((w-4)*side,0,.79,.17,3.8,.18,red)
        for a in (1,-1):
            box((w-4)*side,a*1.8,.45,.17,.18,.88,red)
            ring((w-10)*side,a*6.8,4.35,.105,.087,red)
            box((w-10)*side,a*6.8,.1,.54,.54,.025,red)
        box(8*side,0,.075,.32,depth,.025,blue)
    box(0,0,.075,.31,depth,.026,red)
    ring(0,0,4.4,.15,.1,blue)
    ring(0,0,2,.8,.1,teal)
rink('arena',60,30)
rink('loisirs',56,26)
def castle(high):
    begin('remparts' if high else 'cour')
    shape=[(-37,-28),(26,-31),(41,-15),(38,24),(12,32),(-29,28),(-42,10)]
    box(-1,1,-1,76,53,2,'a0bd81')
    box(6,7,.1,56,29,.28,'ddc8a9')
    for i,a in enumerate(shape):
        b=shape[(i+1)%len(shape)]
        n=[4,1,2,2,4,2,2][i]
        wall(a,b,3,2.6,6,'776961')
        if high:wall(a,b,6.32,2.9,.45,gold)
        for j in range(n):
            x=a[0]+(b[0]-a[0])*j/n;y=a[1]+(b[1]-a[1])*j/n
            for k in range(6):
                for ang in range(4):box(x,y,k*1.28+.64,6.9,2.94,1.28,'61585b' if k%2==0 else 'bea995',ang*pi/4)
    for i in range(4):
        for j in range(3):box(i*5-31,j*6-18,.59,4,5,1.25,'4b9656' if not high else teal)
    for x,y,w,d in [(18,-10,8,26),(6,-8,7,17),(-17,5,8,6),(4,21,45,7),(30,14,7,20)]:
        box(x,y,3,w,d,6,ivory)
        for f in range(5):box(x,y,6+f*.67,w+1-f*1.35,d+.8-f*.75,.7,'4b576a')
        for s in range(-1,2):box(x+w*.5,y+d*s/4,3.9,.15,1,2.7,'445568')
    for i in range(11):box(29-i*2.7,-19+i*3.1,.42,.8,2,.2,gold)
castle(False);castle(True)
for level,name in enumerate(['barrault','primitifs','siecles']):
    begin(name)
    box(0,0,-.8,79,44,1.55,'ad7756')
    for i in range(26):box(0,i*1.6-20,0,77,1.52,.08,'d8a678' if i%2 else 'dda879')
    box(0,21,6,79,1,12,ivory)
    for x in (-39,-14,14,39):
        box(x,7,6,1,28,12,ivory)
        box(x,-19,6,1,6,12,ivory)
    for i in range(9):
        x=i*8.6-34
        box(x,20.2,6,6,.45,6,gold)
        box(x,19.94,6,5.3,.24,5.4,[teal,blue,red][(i+level)%3])
        box(x,19.5,6,2.5,.4,3.3,'f3d09e',.16)
    for x in (-26,0,26):
        box(x,-13,1.3,10,3,2.6,'754337')
        box(x,-13,2.9,10.6,3.4,.75,'a94738')
        box(x,4,1.6,7,7,3.2,ivory)
        if level==0:
            for i in range(5):box(x,4,4+i*1.24,4.6-.3*i,4.6-.3*i,1.35,wood,i*.22)
        elif level==1:
            box(x,4,7,8,1,8,'8f5c46');box(x,3.4,7,6,.4,6,gold)
        else:
            for i in range(3):box(x+i*1.6-1.6,4,5+i,1.44,2,4+i*2,ivory)
out=Path('app/src/main/assets/visites.bin')
out.write_bytes(gzip.compress(json.dumps(scenes,separators=(',',':')).encode(),mtime=0))
print({k:len(v)//10 for k,v in scenes.items()})
