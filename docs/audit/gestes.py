"""Combine pincement, rotation à travers le sud et translation hors centre."""
import math
from visites import handle,origin,sync_playwright
W,H=390,748
R=6378137*math.cos(math.radians(47.47))
def point(state,screen,pitch):
    lon,lat,_,_,s,angle=state
    x=R*math.radians(lon)
    y=-R*math.asinh(math.tan(math.radians(lat)))
    dx=(screen[0]-W/2)/s
    dy=(screen[1]-H/2)/s/math.cos(pitch)
    return (x+dx*math.cos(angle)+dy*math.sin(angle),y-dx*math.sin(angle)+dy*math.cos(angle))
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--disable-gpu','--disable-webgl'])
    page=b.new_page(viewport=dict(width=W,height=H),has_touch=True,is_mobile=True,locale='fr-FR')
    page.route('**/*',handle)
    page.add_init_script('window.events=[];window.Angers={message:s=>events.push(JSON.parse(s))}')
    page.goto(origin+'/index.html')
    def until(expr):
        for step in range(250):
            if page.evaluate(expr):return
            page.wait_for_timeout(160)
        raise TimeoutError(expr)
    until('events.some(e=>e[0]=="ready")')
    page.evaluate("carte('settings',[true,false,{trams:false}])")
    state='events.filter(e=>e[0]=="center").at(-1)?.[1]'
    for pitch in [0,.83]:
        for direction in (1,-1):
            start=math.radians(165*direction)
            page.evaluate("v=>carte('view',v)",[[-.56,47.469],1.6,start,pitch,True])
            until(f'Math.abs({state}?.[5]-({start}))<0.001')
            a=page.evaluate(state)
            cdp=page.context.new_cdp_session(page)
            def coord(t):
                return (143+30*t,318+21*t)
            for i in range(11):
                t=i/10
                angle=math.radians(direction*(170+50*t))
                radius=50+25*t
                x,y=coord(t)
                points=[dict(x=x+n*radius*math.cos(angle),y=y+n*radius*math.sin(angle),id=j+1) for j,n in enumerate([-1,1])]
                cdp.send('Input.dispatchTouchEvent',dict(type='touchMove' if i else 'touchStart',touchPoints=points))
            cdp.send('Input.dispatchTouchEvent',dict(type='touchEnd',touchPoints=[]))
            cdp.detach()
            until(f'Math.abs({state}?.[4]-2.4)<.02')
            end=page.evaluate(state)
            drift=math.dist(point(a,coord(0),pitch),point(end,coord(1),pitch))
            print('3D' if pitch else '2D',round(math.degrees(start)),round(math.degrees(end[5]),2),round(end[4]/a[4],3),round(drift,4),'m')
            assert abs(math.degrees(end[5])+direction*145)<1 and drift<.5
    b.close()
