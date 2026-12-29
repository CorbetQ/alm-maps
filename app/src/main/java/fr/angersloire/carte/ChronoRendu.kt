package fr.angersloire.carte

import android.content.Context
import androidx.compose.ui.unit.IntSize
import android.graphics.*
import android.util.LruCache
import androidx.compose.runtime.*
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Semaphore
import kotlinx.coroutines.sync.withPermit
import java.io.File
import java.nio.ByteBuffer
import java.nio.ByteOrder
import kotlin.math.*

internal data class ChargeTemps(val charge:Int=0,val total:Int=0,val termine:Boolean=false)

/** Les deux moitiés utilisent le même cache. Une requête annulée ne change pas
 * l'état de la vue suivante. Les tuiles parentes permettent de bouger sans flash. */
internal class FondsTemps(private val app:Context){
    private val cache=object:LruCache<CleAncienne,Bitmap>(32*1024*1024){
        override fun sizeOf(key:CleAncienne,value:Bitmap)=value.allocationByteCount
    }
    private val detail=File(app.cacheDir,"chrono-1")
    private val lecteurs=Semaphore(4)
    private val connus=mutableSetOf<CleAncienne>()
    private val mat=Matrix()
    private val coefficients=FloatArray(9)
    private val encre=Paint(Paint.FILTER_BITMAP_FLAG)
    private val vide=Paint().apply{color=0xffded8c9.toInt()}
    var etat by mutableStateOf(ChargeTemps());private set
    private var revision by mutableIntStateOf(0)
    private fun local(k:CleAncienne)=File(detail,"${k.anFond}-${k.z}-${k.x}-${k.y}.img")
    private fun tuileLocale(chemin:String):Bitmap?=try{
        app.assets.open(chemin).use{BitmapFactory.decodeStream(it)}
    }catch(_:java.io.IOException){null}
    private fun embarque(k:CleAncienne):Bitmap?{
        if(k.an==1925)tuileLocale("chrono/vols1925/${k.z}-${k.x}-${k.y}.webp")?.let{return it}
        return tuileLocale(k.chemin)
    }
    private fun decode(bytes:ByteArray):Bitmap? {
        val opt=BitmapFactory.Options().apply{inJustDecodeBounds=true}
        BitmapFactory.decodeByteArray(bytes,0,bytes.size,opt)
        if(opt.outWidth!=256||opt.outHeight!=256)return null
        return BitmapFactory.decodeByteArray(bytes,0,bytes.size)
    }
    private fun lire(k:CleAncienne):Bitmap? {
        val f=local(k)
        if(f.isFile && (k.an!=0 || System.currentTimeMillis()-f.lastModified()<7*86400000L)){
            if(f.length() in 1..900000)decode(f.readBytes())?.let{return it}
        }
        val url=series.first{it.an==k.an}.lien(k.z,k.x,k.y)
        return try{
            val data=donnees(url,900000)
            val image=decode(data)?:return null
            runCatching{
                detail.mkdirs()
                val tmp=File.createTempFile("tuile-",".tmp",detail)
                try{tmp.writeBytes(data);tmp.renameTo(f)}finally{tmp.delete()}
            }
            image
        }catch(_:Exception){
            if(f.isFile && f.length() in 1..900000)decode(f.readBytes()) else null
        }
    }
    suspend fun charger(liste:List<CleAncienne>)=coroutineScope {
        if(liste.isEmpty())return@coroutineScope
        val inconnues=liste.filter{cache.get(it)==null}
        etat=ChargeTemps(liste.size-inconnues.size,liste.size,inconnues.isEmpty())
        if(inconnues.isEmpty())return@coroutineScope
        val parents=inconnues.flatMap{k->listOf(11,13,15).filter{it<=k.z}.map{k.parent(it)}}.distinct()
        // Lecture locale avant le délai anti-rebond du réseau.
        for(k in parents){
            if(cache.get(k)!=null||k in connus)continue
            val bmp=withContext(Dispatchers.IO){embarque(k)}
            if(bmp!=null){cache.put(k,bmp);revision++}else connus.add(k)
        }
        delay(150)
        inconnues.map{k->launch {
            lecteurs.withPermit {
                if(cache.get(k)==null){
                    val image=withContext(Dispatchers.IO){try{lire(k)}catch(_:Exception){null}}
                    ensureActive()
                    if(image!=null){cache.put(k,image);revision++}
                }
                if(cache.get(k)!=null)etat=etat.copy(charge=etat.charge+1)
            }
        }}.joinAll()
        etat=etat.copy(termine=true)
        withContext(Dispatchers.IO){
            val files=detail.listFiles()?.filter{it.extension=="img"}?:emptyList()
            var rest=files.sumOf{it.length()}
            if(rest>56L*1024*1024)for(f in files.sortedBy{it.lastModified()}){
                val n=f.length()
                if(f.delete())rest-=n
                if(rest<45L*1024*1024)break
            }
        }
    }

    fun dessiner(c:Canvas,zone:IntSize,cam:Chambre,densite:Double,tuiles:List<CleAncienne>){
        if(tuiles.isEmpty())return
        @Suppress("UNUSED_VARIABLE") val rafraichir=revision
        val pas=coteTuile(tuiles.first().z)
        val s=cam.echelle(densite)*pas/256
        val a=cos(cam.angle)*s;val b=sin(cam.angle)*s
        with(coefficients){
            this[0]=a.toFloat();this[1]=-b.toFloat();this[2]=zone.width*.5f
            this[3]=(b*cam.pente).toFloat();this[4]=(a*cam.pente).toFloat();this[5]=zone.height*.5f
            this[8]=1f
        }
        mat.setValues(coefficients)
        c.save();c.concat(mat)
        for(k in tuiles){
            val x=((k.x-cam.centre.x/pas)*256).toFloat()
            val y=((k.y-cam.centre.y/pas)*256).toFloat()
            var parent=k
            var image=cache.get(k)
            while(image==null&&parent.z>11){parent=parent.parent(parent.z-1);image=cache.get(parent)}
            if(image==null){c.drawRect(x,y,x+256,y+256,vide);continue}
            val mult=1 shl (k.z-parent.z)
            val cote=256/mult
            val ox=k.x%mult*cote;val oy=k.y%mult*cote
            val marge=(.45/s).toFloat()
            c.drawBitmap(image,Rect(ox,oy,ox+cote,oy+cote),RectF(x-marge,y-marge,x+256+marge,y+256+marge),encre)
        }
        c.restore()
    }
}

internal fun indexBati(ctx:Context):ByteBuffer? {
    val brut=ctx.assets.open("chrono/bati.bin").use{it.readBytes()}
    val source=ByteBuffer.allocateDirect(brut.size).put(brut)
    return ChronoNative.indexer(source)
}

internal class VolumesTemps(private val index:ByteBuffer) {
    private var sortie=ByteBuffer.allocateDirect(2*1024*1024).order(ByteOrder.nativeOrder())
    private var data=sortie.asFloatBuffer()
    private var precedent:Chambre?=null
    private var dates:PaireTemps?=null
    private var largeur=0;private var hauteur=0
    private var n=0
    private val contour=Path()
    private val faces=Path()
    private val p=Paint(Paint.ANTI_ALIAS_FLAG)
    private val trait=Paint(Paint.ANTI_ALIAS_FLAG).apply{style=Paint.Style.STROKE;strokeJoin=Paint.Join.ROUND}
    private val tons=intArrayOf(0xff9a7351.toInt(),0xffb3926c.toInt(),0xffceac82.toInt(),0xffe6cea9.toInt())
    private fun calcul(zone:IntSize,cam:Chambre,dates:PaireTemps,d:Double){
        if(precedent==cam&&this.dates==dates&&largeur==zone.width&&hauteur==zone.height)return
        precedent=cam;this.dates=dates;largeur=zone.width;hauteur=zone.height
        val s=cam.echelle(d)
        while(true){
            n=ChronoNative.projeter(index,sortie,cam.centre.x,cam.centre.y,
                s*cos(cam.angle),s*sin(cam.angle),cam.pente,cam.hauteur(d),zone.width,zone.height,
                dates.gauche,if(dates.comparer)dates.droite else dates.gauche)
            if(n!=-2 || sortie.capacity()>=16*1024*1024)break
            sortie=ByteBuffer.allocateDirect(sortie.capacity()*2).order(ByteOrder.nativeOrder())
            data=sortie.asFloatBuffer()
        }
    }
    fun dessiner(c:Canvas,zone:IntSize,cam:Chambre,dates:PaireTemps,an:Int,d:Double){
        if(!cam.volumes||cam.niveau<15.5)return
        calcul(zone,cam,dates,d)
        val hauteurPx=cam.hauteur(d).toFloat()
        trait.strokeWidth=(.56*d).toFloat()
        trait.color=0xc8324449.toInt()
        var i=0
        while(i<n){
            val suivant=i+data[i].toInt()
            val fin=data[i+2].toInt()
            if(an!=0&&(fin==0||fin>an)){i=suivant;continue}
            val h=hauteurPx*data[i+3]
            val rings=data[i+4].toInt()
            i+=5
            contour.rewind();contour.fillType=Path.FillType.EVEN_ODD
            repeat(rings) {
                val total=data[i++].toInt()
                val origine=i
                var ax=data[i];var ay=data[i+1]
                contour.moveTo(ax,ay-h)
                for(j in 1..total){
                    val k=if(j==total)origine else origine+2*j
                    val x=data[k];val y=data[k+1]
                    if(h>0f && abs(x-ax)>.3f){
                        faces.rewind();faces.moveTo(ax,ay);faces.lineTo(x,y)
                        faces.lineTo(x,y-h);faces.lineTo(ax,ay-h);faces.close()
                        val pente=(y-ay)/(x-ax)
                        p.color=tons[if(pente<-.85)0 else if(pente<0)1 else if(pente<.8)2 else 3]
                        c.drawPath(faces,p)
                    }
                    contour.lineTo(x,y-h);ax=x;ay=y
                }
                contour.close();i+=2*total
            }
            // Les emprises sans hauteur restent au sol. Les toits schématiques
            // ne prétendent pas reproduire les pans historiques.
            p.color=when{
                h==0f -> 0x905e756f.toInt()
                fin==0 -> 0xff929994.toInt()
                fin<=1900 -> 0xff516c7d.toInt()
                fin<=1965 -> 0xff637c88.toInt()
                else -> 0xff7c8e96.toInt()
            }.toInt()
            c.drawPath(contour,p);c.drawPath(contour,trait)
        }
    }
}
