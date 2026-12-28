package fr.angersloire.carte

import org.junit.Assert.*
import org.junit.Assume.assumeTrue
import org.junit.Before
import org.junit.Test
import kotlin.math.*
import kotlin.random.Random

class NavigationNativeTest {
    @Before fun init(){assumeTrue(java.lang.Boolean.getBoolean("alm.services"))}
    private fun Navigation.open(page:Page)=next(IntentCarte.OUVRIR,page.ordinal)
    private fun Navigation.back()=next(IntentCarte.RETOUR,back(false,false,false,false))

    @Test fun historiqueParFenetre(){
        assertEquals(19,Page.entries.size)
        for(p in Page.entries){
            val a=Navigation().open(p)
            for(child in listOf(Page.PLACE,Page.FIND,Page.HYDRO,Page.TRAMWAY)){
                if(child!=p)assertEquals(p,a.open(child).back().page)
            }
            assertEquals(p,a.page)
        }
        val a=Navigation().open(Page.ROUTE)
        val find=a.next(IntentCarte.RECHERCHE,Target.ORIGIN.ordinal)
        val full=find.open(Page.PLACE).open(Page.TRAMWAY).open(Page.HYDRO)
        val restored=full.back().back().back()
        assertEquals(Page.FIND,restored.page)
        assertEquals(Target.ORIGIN,restored.target)
        assertEquals(Page.ROUTE,restored.back().page)
        val pick=restored.next(IntentCarte.POINTER)
        assertEquals(Target.ORIGIN,pick.picking)
        assertEquals(Page.MAP,pick.page)
        assertEquals(Page.ROUTE,pick.back().page)
        assertNull(pick.back().picking)
        assertNull(pick.next(IntentCarte.ETAPE).picking)
        assertTrue(pick.next(IntentCarte.TRAJET,true).follow)
        assertFalse(pick.next(IntentCarte.SUIVRE,true).next(IntentCarte.MARQUER).follow)
        val classic=full.next(IntentCarte.ATLAS)
        assertTrue(classic.classic)
        assertFalse(classic.back().classic)
        val street=classic.next(IntentCarte.RUE,true)
        assertEquals(ApplicationNative.TRACK,street.back(true,false,false,false))
        assertEquals(ApplicationNative.WALK,street.back(false,true,true,true))
        val reload=street.next(IntentCarte.RECHARGER)
        assertFalse(reload.walk || reload.classic)
    }

    @Test fun commandesEtToucher(){
        for(op in listOf("gps","view","walk","classic","route","north","turn","settings","followTram","saison"))
        for(tracking in listOf(false,true))for(follow in listOf(false,true)){
            val stop=tracking&&(op in listOf("view","walk","classic","route")||op=="gps"&&follow)
            val gps=op=="turn"||op=="north"
            assertEquals((if(stop)1 else 0)+(if(gps)2 else 0),ApplicationNative.commande(op,tracking,follow))
        }
        val start=Navigation()
        val picking=start.next(IntentCarte.RECHERCHE,2).next(IntentCarte.POINTER)
        for(s in listOf(start,picking,start.next(IntentCarte.ATLAS))){
            for(bits in 0..3)for(lat in listOf(47.15,47.8,46.8,Double.NaN)){
                val actual=ApplicationNative.toucher(s.bits,bits and 1!=0,bits and 2!=0,lat,-.52)
                assertEquals(when{
                    bits!=0||s.classic||lat !in 47.15..47.8 -> 0
                    s.picking!=null -> 1
                    else -> 2
                },actual)
            }
        }
        for(i in -360..360){
            val turn=Math.toRadians(i.toDouble())
            assertEquals(atan2(sin(turn+.16),cos(turn+.16)),ApplicationNative.rotation(.16,turn),1e-12)
        }
        for(s in listOf(.01,.58,1.72,2.2,100.0)){
            assertEquals(log2(s),ApplicationNative.zoom(s,false),1e-12)
            assertEquals(log2(s*27088000/512).coerceIn(10.3,18.55),ApplicationNative.zoom(s,true),1e-12)
        }
        for(i in 0..15){
            val expected=when{ i and 1!=0->1; i and 2!=0->2; i and 12!=0->3;else->4 }
            assertEquals(expected,ApplicationNative.problemeTrajet(i and 1!=0,i and 2!=0,i and 4!=0,i and 8!=0))
        }
    }

    @Test fun visibiliteEtAccessibilite(){
        for(page in Page.entries)for(i in 0..511){
            fun has(mask:Int)=i and mask!=0
            val walk=has(1);val classic=has(2);val pick=has(4)
            val basic=has(8);val ready=has(16);val focus=has(32)
            val journey=has(64);val pin=has(128);val tracking=has(256)
            var a=Navigation()
            if(pick)a=a.next(IntentCarte.POINTER)
            a=a.next(IntentCarte.RUE,walk).next(IntentCarte.COMPLET,classic).open(page)
            val main=page==Page.MAP
            val tabs=!focus&&!walk&&!classic&&page in listOf(Page.MAP,Page.EXPLORE,Page.ROUTE,Page.SAVED)&&
                (!main||!journey&&!pick)
            val actual=ApplicationNative.panneaux(a.bits,basic,ready,focus,journey,pin,tracking)
            assertEquals(classic&&!walk&&!basic,actual and 1!=0)
            assertEquals(main&&(basic||!walk&&!classic),actual and 2!=0)
            assertEquals(main&&!walk&&!classic&&journey,actual and 4!=0)
            assertEquals(tabs,actual and 8!=0)
            assertEquals(tabs&&main&&ready&&!pin&&!tracking,actual and 16!=0)
        }
        for(w in listOf(244f,245f,262f,263f,330f,332f,410f,411f,524f,525f,720f))
        for(h in listOf(364,365,479,480,800))for(font in listOf(.85f,1f,1.22f,2f))for(len in listOf(7,8,9,10,12,13)){
            val actual=ApplicationNative.disposition(w,h.toFloat(),h,font,len)
            val ratio=w/font
            val short=h<480
            assertEquals(short,actual and 1!=0)
            assertEquals(!short&&ratio<245,actual and 2!=0)
            assertEquals(short&&ratio<245,actual and 4!=0)
            assertEquals(!short&&ratio>=245,actual and 8!=0)
            assertEquals(h<365&&w>=525,actual and 16!=0)
            assertEquals(short||ratio<263,actual and 32!=0)
            val label=if(len>12||ratio<332&&len>7)8 else len
            assertEquals(!short&&ratio>=411&&label<=9,actual and 128!=0)
        }
    }

    @Test fun gestesEtZoom(){
        val random=Random(35)
        fun x(lon:Double)=(lon+180)/360
        fun y(lat:Double)=(1-asinh(tan(Math.toRadians(lat)))/PI)/2
        fun geo(px:Double,py:Double)=doubleArrayOf(Math.toDegrees(atan(sinh(PI*(1-2*py)))).coerceIn(47.306,47.664),
            (px*360-180).coerceIn(-.84,-.205))
        repeat(1500){i->
            val v=doubleArrayOf(47.47,-.55,random.nextDouble(10.3,18.55),random.nextFloat()*360.0-180)
            val expected=v.copyOf()
            val tilt=if(i%2==0).79f else 1f
            val x1=random.nextFloat()*1080;val y1=random.nextFloat()*1920
            val x2=random.nextFloat()*1080;val y2=random.nextFloat()*1920
            val pinch=i%3==0;val doubleTap=i%3==1
            val span=if(pinch)random.nextFloat()*900 else 0f
            val span2=if(pinch)random.nextFloat()*900 else 0f
            val turn=random.nextFloat()*360-180
            fun at(x:Float,y:Float):DoubleArray{
                val a=Math.toRadians(expected[3])
                val dx=x-540.0;val dy=y-960.0
                val unit=512.0*2*2.0.pow(expected[2])
                return geo(x(v[1])+(dx*cos(a)+dy*sin(a))/unit,y(v[0])+(-dx*sin(a)+dy*cos(a))/unit/tilt)
            }
            val valid=!pinch||min(span,span2)>24
            if(valid){
                val fixed=at(x1,y1)
                val center=if(pinch||doubleTap){
                    if(pinch)expected[3]=wrapDegrees(v[3].toFloat()+turn).toDouble()
                    expected[2]=(v[2]+if(pinch)log2(span2.toDouble()/span)else 1.0).coerceIn(10.3,18.55)
                    val shifted=at(x2,y2)
                    geo(x(v[1])+x(fixed[1])-x(shifted[1]),y(v[0])+y(fixed[0])-y(shifted[0]))
                }else fixed
                expected[0]=center[0];expected[1]=center[1]
            }
            assertEquals(valid,ApplicationNative.geste(v,1080,1920,2f,tilt,x1,y1,x2,y2,span,span2,turn,doubleTap))
            assertArrayEquals(expected,v,1e-9)
        }
    }

    @Test fun projectionEtCadrage(){
        val random=Random(350)
        val p=DoubleArray(3402){if(it%2==0)random.nextDouble(47.40,47.52) else random.nextDouble(-.57,-.52)}
        val expected=DoubleArray(p.size){if(it%2==0)(p[it+1]+180)/360 else (1-asinh(tan(Math.toRadians(p[it-1])))/PI)/2}
        val b=DoubleArray(4)
        ApplicationNative.projeter(p,b)
        assertArrayEquals(expected,p,1e-13)
        val xs=p.filterIndexed{i,_->i%2==0};val ys=p.filterIndexed{i,_->i%2!=0}
        assertArrayEquals(doubleArrayOf(xs.min(),ys.min(),xs.max(),ys.max()),b,0.0)
        val v=doubleArrayOf(47.47,-.55,16.0,12.0)
        val nan=Double.NaN
        ApplicationNative.cadrage(v,1080,1920,2f,b,nan,nan,nan,0.0,nan,nan,nan,nan)
        val z=min(log2(452/(512*(b[2]-b[0]))),log2(640/(512*(b[3]-b[1])))).coerceIn(10.3,17.0)
        val cy=(b[1]+b[3])/2+80/(1024*2.0.pow(z))
        val lat=Math.toDegrees(atan(sinh(PI*(1-2*cy))))
        assertArrayEquals(doubleArrayOf(lat,(b[0]+b[2])*180-180,z,0.0),v,1e-10)
        ApplicationNative.cadrage(v,1080,1920,2f,b,47.48,-.56,17.0,2.0,PI/2,nan,nan,nan)
        assertArrayEquals(doubleArrayOf(47.48,-.56,18.55,90.0),v,1e-10)
        ApplicationNative.cadrage(v,1080,1920,2f,b,47.48,-.56,14.0,0.0,PI/2,47.49,-.50,123.0)
        assertArrayEquals(doubleArrayOf(47.49,-.50,16.6,-123.0),v,1e-10)
    }
}
