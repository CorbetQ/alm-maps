package fr.angersloire.carte

import android.annotation.SuppressLint
import android.content.Context
import android.graphics.*
import android.view.*
import android.util.LruCache
import java.util.concurrent.Executors
import kotlin.math.*

/** Plan autonome, sans dépendance au processus de rendu de WebView. */
@SuppressLint("ViewConstructor")
class Plan(context:Context, private val atlas:Atlas, private val pick:(Geo)->Unit,
    private val move:(Geo,Double,Double)->Unit, private val detach:()->Unit):View(context) {
    private val density=resources.displayMetrics.density
    private var center=Geo(47.47135,-.55115)
    private var zoom=16.35
    private var tilted=true
    private var north=0f
    private var selected:Geo?=null
    private var fix:Fix?=null
    private var route:Journey?=null
    private var following=false
    private var command:Camera?=null
    private val io=Executors.newSingleThreadExecutor()
    var dark=false
        set(value){if(value!=field){field=value;invalidate()}}
    private data class Key(val level:Int,val x:Int,val y:Int,val tilt:Boolean,val night:Boolean)
    private val cache=object:LruCache<Key,Bitmap>(40*1024){override fun sizeOf(key:Key,value:Bitmap)=value.byteCount/1024}
    private val pending=mutableSetOf<Key>()
    @Volatile private var wanted=emptySet<Key>()
    private val bitmapPaint=Paint(Paint.FILTER_BITMAP_FLAG)
    private val brush=Paint(Paint.ANTI_ALIAS_FLAG).apply {strokeJoin=Paint.Join.ROUND;strokeCap=Paint.Cap.ROUND}
    private val tiltFactor get()=if(tilted).79f else 1f
    private val unit get()=512.0*density*2.0.pow(zoom)
    private fun x(p:Geo)=(p.lon+180)/360
    private fun y(p:Geo)=(1-asinh(tan(Math.toRadians(p.lat)))/PI)/2
    private val camera=DoubleArray(4)
    private fun readCamera(){
        camera[0]=center.lat;camera[1]=center.lon;camera[2]=zoom;camera[3]=north.toDouble()
    }
    private fun applyCamera(){
        center=Geo(camera[0],camera[1]);zoom=camera[2];north=camera[3].toFloat()
    }
    private fun report(){
        move(center,unit/27088000.0,Math.toRadians(north.toDouble()))
    }
    private fun gesture(x:Float,y:Float,nextX:Float=x,nextY:Float=y,span:Float=0f,
                        nextSpan:Float=0f,turn:Float=0f,doubleTap:Boolean=false,select:Boolean=false){
        readCamera()
        if(!ApplicationNative.geste(camera,width,height,density,tiltFactor,
            x,y,nextX,nextY,span,nextSpan,turn,doubleTap))return
        if(select){pick(Geo(camera[0],camera[1]));return}
        applyCamera();report();invalidate()
    }

    // Le Path et ses coordonnées locales sont conservés jusqu'au prochain
    // changement de trajet. Aucun calcul Mercator par sommet pendant un geste.
    private val bounds=DoubleArray(4)
    private val routePath=Path()
    private val screenPath=Path()
    private val transform=Matrix()
    private val routeUnit=16777216.0
    private fun prepareRoute(line:Journey){
        val p=DoubleArray(line.points.size*2)
        line.points.forEachIndexed{i,pt->p[2*i]=pt.lat;p[2*i+1]=pt.lon}
        ApplicationNative.projeter(p,bounds)
        for(i in p.indices step 2){
            val x=((p[i]-bounds[0])*routeUnit).toFloat()
            val y=((p[i+1]-bounds[1])*routeUnit).toFloat()
            if(i==0)routePath.moveTo(x,y) else routePath.lineTo(x,y)
        }
    }
    private var fingers:PairGesture?=null
    private var multiTouch=false
    private fun pair(e:MotionEvent)=PairGesture(e.getX(0),e.getY(0),e.getX(1),e.getY(1))
    private val gestures=GestureDetector(context,object:GestureDetector.SimpleOnGestureListener(){
        override fun onDown(e:MotionEvent)=true
        override fun onDoubleTap(e:MotionEvent):Boolean{
            detach();gesture(e.x,e.y,doubleTap=true);return true
        }
        override fun onSingleTapConfirmed(e:MotionEvent):Boolean{
            performClick();gesture(e.x,e.y,select=true);return true
        }
        override fun onScroll(e1:MotionEvent?,e2:MotionEvent,dx:Float,dy:Float):Boolean{
            if(!multiTouch&&e2.pointerCount==1){
                detach();gesture(width/2f+dx,height/2f+dy)
            }
            return true
        }
    })
    init {isClickable=true;contentDescription="Carte hors ligne. Touchez un point, pincez pour zoomer ou tournez avec deux doigts."}
    override fun performClick():Boolean{super.performClick();return true}
    override fun onTouchEvent(event:MotionEvent):Boolean{
        when(event.actionMasked){
            MotionEvent.ACTION_DOWN->{multiTouch=false;fingers=null}
            MotionEvent.ACTION_POINTER_DOWN->{
                if(!multiTouch){
                    val cancel=MotionEvent.obtain(event)
                    cancel.action=MotionEvent.ACTION_CANCEL
                    gestures.onTouchEvent(cancel)
                    cancel.recycle()
                }
                multiTouch=true;detach()
                fingers=if(event.pointerCount==2)pair(event) else null
            }
            MotionEvent.ACTION_POINTER_UP,MotionEvent.ACTION_CANCEL->fingers=null
            MotionEvent.ACTION_MOVE->if(event.pointerCount==2){
                val next=pair(event)
                fingers?.let{ prev->
                    if(prev.span>0f&&next.span>0f)gesture(prev.x,prev.y,next.x,next.y,
                        prev.span,next.span,prev.turnTo(next))
                }
                fingers=next
            }
        }
        if(!multiTouch)gestures.onTouchEvent(event)
        return true
    }
    fun close(){io.shutdownNow();cache.evictAll()}
    fun sync(dest:Geo?,f:Fix?,line:Journey?,tilt:Boolean,follow:Boolean,cmd:Camera?){
        val changed=route!==line
        tilted=tilt;selected=dest;route=line
        if(changed){
            routePath.rewind();screenPath.rewind()
            if(line!=null&&line.points.isNotEmpty())prepareRoute(line)
        }
        val fit=changed&&line!=null&&line.points.isNotEmpty()
        val request=cmd?.takeIf{it!==command}
        val gps=f?.takeIf{follow&&(fix!=it||!following)}
        if(fit||request!=null||gps!=null){
            readCamera()
            ApplicationNative.cadrage(camera,width,height,density,if(fit)bounds else null,
                request?.point?.lat?:Double.NaN,request?.point?.lon?:Double.NaN,
                request?.zoom?:Double.NaN,request?.delta?:0.0,request?.heading?:Double.NaN,
                gps?.point?.lat?:Double.NaN,gps?.point?.lon?:Double.NaN,
                gps?.bearing?.takeIf{tilt&&line!=null}?:Double.NaN)
            applyCamera()
        }
        command=cmd;following=follow;fix=f
        post{report()}
        invalidate()
    }
    override fun onDraw(canvas:Canvas){
        canvas.drawColor(if(dark)0xFF14262B.toInt() else 0xFFE6EEDB.toInt())
        val level=zoom.toInt().coerceIn(10,16)
        val n=1 shl level
        val size=(unit/n).toFloat()
        val cx=x(center)*n;val cy=y(center)*n
        val rotated=north!=0f
        val radius=hypot(width.toDouble(),height.toDouble())/2
        val rx=(if(rotated)radius else width*.5)/size
        val ry=(if(rotated)radius else height*.5)/(size*tiltFactor)
        val keys=mutableSetOf<Key>()
        canvas.save()
        canvas.translate(width*.5f,height*.5f)
        canvas.rotate(north)
        canvas.scale(1f,tiltFactor)
        for(i in floor(cx-rx).toInt()..floor(cx+rx).toInt())for(j in floor(cy-ry).toInt()..floor(cy+ry).toInt()){
            val k=Key(level,i,j,tilted,dark)
            keys.add(k)
            val left=((i-cx)*size).toFloat()
            val top=((j-cy)*size).toFloat()
            val tile=cache.get(k)
            if(tile!=null)canvas.drawBitmap(tile,null,RectF(left-.4f,top-.4f,left+size+.4f,top+size+.4f),bitmapPaint)
            else if(pending.add(k)&&!io.isShutdown)io.execute{
                try{
                    val objects=decodeTile(atlas.getTile(k.level,k.x,k.y))
                    val img=cartography(k,objects)
                    post{if(!io.isShutdown){cache.put(k,img);pending.remove(k);if(k in wanted)invalidate()}}
                }catch(e:Exception){android.util.Log.e("Angers","Lecture de la tuile $k",e);post{pending.remove(k)}}
            }
        }
        wanted=keys
        fun xp(p:Geo)=((x(p)-x(center))*unit).toFloat()
        fun yp(p:Geo)=((y(p)-y(center))*unit).toFloat()
        if(!routePath.isEmpty){
            val scale=(unit/routeUnit).toFloat()
            transform.setScale(scale,scale)
            transform.postTranslate(((bounds[0]-x(center))*unit).toFloat(),((bounds[1]-y(center))*unit).toFloat())
            routePath.transform(transform,screenPath)
            brush.style=Paint.Style.STROKE
            brush.color=Color.WHITE;brush.strokeWidth=9*density;canvas.drawPath(screenPath,brush)
            brush.color=0xFF096DCD.toInt();brush.strokeWidth=5*density;canvas.drawPath(screenPath,brush)
        }
        fun marker(p:Geo,color:Int){
            brush.style=Paint.Style.FILL
            brush.color=Color.WHITE;canvas.drawCircle(xp(p),yp(p),12*density,brush)
            brush.color=color;canvas.drawCircle(xp(p),yp(p),9*density,brush)
        }
        selected?.let{marker(it,0xFFCD4A20.toInt())}
        fix?.point?.takeIf{it.inRegion()}?.let{marker(it,0xFF1369D8.toInt())}
        canvas.restore()
    }
    private fun cartography(k:Key,objects:List<Objet>):Bitmap{
        val size=768
        val b=Bitmap.createBitmap(size,size,Bitmap.Config.ARGB_8888)
        val c=Canvas(b)
        c.drawColor(if(k.night)0xFF14262B.toInt() else 0xFFE6EEDB.toInt())
        c.scale(size/512f,size/512f)
        val p=Paint(Paint.ANTI_ALIAS_FLAG).apply{strokeCap=Paint.Cap.ROUND;strokeJoin=Paint.Join.ROUND}
        val path=Path()
        val z=k.level
        val factor=2f.pow(z-15)
        fun tracer(o:Objet) {
            path.rewind();path.fillType=Path.FillType.EVEN_ODD
            for(a in o.parts) {
                if(a.size<2)continue
                path.moveTo(a[0]*512,a[1]*512)
                var i=2
                while(i+1<a.size){path.lineTo(a[i]*512,a[i+1]*512);i+=2}
            }
        }
        fun paint(color:Int,w:Float=0f) {
            p.color=(if(!k.night)color else when(color){
                0x9CC988->0x143B34
                0xBCE5A1->0x1B483E
                0x82CBDF->0x104362
                0xF5E7D1->0x394857
                0xF0EBC8->0x253936
                0xEFEDE5->0x192A38
                0xD6DBD9->0x344452
                0x858E8B,0xC6C9C0->0x172734
                0x9D64A8->0xD8A5E7
                0x677985->0x90AABC
                0x47AB94->0x61C5A3
                0xE2B78F->0x7B7069
                0xFFDA91->0xD7AC6D
                0xFFFFFF->0x637D94
                0xE9BC7D->0x967B60
                0xB4C9CA->0x415D71
                0xEDDAC5->0x4C5865
                else->0x354353
            }) or -0x1000000
            p.style=if(w>0)Paint.Style.STROKE else Paint.Style.FILL
            p.strokeWidth=w
            c.drawPath(path,p)
        }
        for(layer in listOf("terre","eau"))for(o in objects)if(o.layer==layer){
            tracer(o)
            paint(when(o.kind){"bois"->0x9CC988;"parc"->0xBCE5A1;"eau"->0x82CBDF;"place"->0xF5E7D1;"champ"->0xF0EBC8;else->0xEFEDE5})
        }
        val roads=objects.filter{it.layer=="voies"}
        val major=setOf("primary","secondary","tertiary","motorway","trunk")
        val small=setOf("track","cycleway","footway","bridleway","steps","path")
        val track=setOf("rail","tram","light_rail")
        for(level in -1..1)for(edge in listOf(true,false))for(o in roads) {
            if(o.bridge-o.tunnel!=level)continue
            val main=o.kind in major
            val minor=o.kind in small
            val rail=o.kind in track
            if(z<13&&!main&&!rail&&o.kind!="riviere")continue
            if(z<15&&minor)continue
            val w=when{
                rail->1.9f
                main->6f
                minor->1.5f
                o.kind=="service"->2.3f
                o.kind=="riviere"->4f
                else->4f
            }
            val color=when{
                level<0->0xD6DBD9
                o.kind=="riviere"->0x82CBDF
                edge->if(level>0)0x858E8B else 0xC6C9C0
                rail->if(o.kind=="tram")0x9D64A8 else 0x677985
                minor->if(o.kind=="cycleway")0x47AB94 else 0xE2B78F
                main->0xFFDA91
                else->0xFFFFFF
            }
            if(edge&&(minor||rail)&&level==0)continue
            tracer(o)
            paint(color,max(if(main)1.2f else .65f,w*factor)+(if(edge)if(level>0)2.2f else 1.15f else 0f))
        }
        for(o in objects)if(o.layer=="batiments"){
            tracer(o)
            val h=if(k.tilt)(o.height*factor*.32f).coerceIn(.5f,28f)else 0f
            if(h>0f){
                c.save()
                c.translate(h*.42f,h*.39f)
                paint(0xBEBFB6)
                c.restore()
                paint(0xAD9783)
                for(i in 1 until ceil(h).toInt() step 2){
                    c.save();c.translate(0f,-i.toFloat());paint(0xCEB095);c.restore()
                }
            }
            c.save()
            c.translate(0f,-h)
            paint(when(o.kind){"cathedral","church","castle","museum"->0xE9BC7D;"industrial","office","retail"->0xB4C9CA;else->0xEDDAC5})
            paint(0xBDA790,.68f)
            c.restore()
        }
        p.style=Paint.Style.FILL
        for(o in objects)if(o.layer=="arbres")for(a in o.parts){
            if(a.size<2)continue
            p.color=if(k.night)0xFF1E5747.toInt() else 0xFF62A466.toInt();c.drawCircle(a[0]*512,a[1]*512,4.2f,p)
            p.color=if(k.night)0xFF347661.toInt() else 0xFF96D286.toInt();c.drawCircle(a[0]*512-.7f,a[1]*512-1,3.55f,p)
        }
        val occupied=mutableListOf<RectF>()
        val used=hashSetOf<String>()
        p.textAlign=Paint.Align.CENTER
        fun label(name:String,x:Float,y:Float,angle:Float,weight:Float,color:Int){
            if(name.isBlank()||name in used)return
            p.textSize=weight
            val half=p.measureText(name)*.5f
            if(half>148)return
            val radians=Math.toRadians(angle.toDouble())
            val dx=abs(cos(radians)).toFloat()*half+7
            val dy=abs(sin(radians)).toFloat()*half+10
            val r=RectF(x-dx,y-dy,x+dx,y+dy)
            if(r.left<0||r.right>512||r.top<0||r.bottom>512||occupied.any{RectF.intersects(r,it)})return
            used.add(name);occupied.add(r)
            c.save();c.translate(x,y);c.rotate(angle)
            p.strokeWidth=3.4f;p.style=Paint.Style.STROKE;p.color=if(k.night)0xFF0C1925.toInt() else Color.WHITE
            c.drawText(name,0f,4f,p)
            p.style=Paint.Style.FILL;p.color=if(k.night)0xFFF2F7FC.toInt() else (color or -0x1000000)
            c.drawText(name,0f,4f,p)
            c.restore()
        }
        for(o in objects)if(o.layer=="points"&&(z>=15||o.kind=="ville")){
            val a=o.parts.firstOrNull()?:continue
            if(a.size>=2)label(o.name,a[0]*512,a[1]*512,0f,if(o.kind=="ville")17f else 13f,0x19583F)
        }
        if(z>=14)for(o in roads.sortedByDescending{it.kind in major})if(o.name.isNotBlank()){
            for(a in o.parts){
                if(a.size<4)continue
                val dx=a[a.size-2]-a[0];val dy=a.last()-a[1]
                if(hypot(dx,dy)*512<min(o.name.length*3f,56f))continue
                val angle=Math.toDegrees(atan2(dy,dx).toDouble()).toFloat()
                label(o.name,(a[0]+a[a.size-2])*256,(a[1]+a.last())*256,
                    if(angle>90)angle-180 else if(angle< -90)angle+180 else angle,12f,0x33474D)
            }
        }
        return b
    }
}
