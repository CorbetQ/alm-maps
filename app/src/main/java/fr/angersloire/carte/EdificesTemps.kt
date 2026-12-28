package fr.angersloire.carte

import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Path
import androidx.compose.ui.unit.IntSize
import kotlin.math.*

/** Maquettes locales en mètres. Relevés sur images de 1923 et 1949, voir versions/controles/Epoques.
 * L'azimut est mesuré depuis le nord géographique. Les détails de couleur sont interprétés. */
internal enum class Edifice(val lieu:String,val centre:Geo,val debut:Int,val fin:Int,val azimut:Double){
    HALLES("Halles de la République",Geo(47.47260,-.55553),1870,1970,149.0),
    CIRQUE("Cirque-théâtre · place Molière",Geo(47.47411,-.55531),1866,1961,60.0),
    LAUD("Ancienne gare Saint-Laud",Geo(47.464512,-.556748),1853,1955,81.0),
    SERGE("Ancienne gare Saint-Serge",Geo(47.477040,-.550684),1878,1943,120.0);
    val zoom get()=when(this){ CIRQUE -> 19.0; HALLES -> 18.4; LAUD -> 17.65; SERGE -> 18.0 }
    fun existe(an:Int)=an in debut..fin
}

internal class EdificesTemps {
    private val chemin=Path()
    private val peinture=Paint(Paint.ANTI_ALIAS_FLAG)
    private var origineX=0.0;private var origineY=0.0
    private var a=0.0;private var b=0.0
    private var haut=0.0;private var pente=1.0;private var trait=1f
    private val ardoise=0xff45566e.toInt()
    private val zinc=0xff8fabae.toInt()
    private val fer=0xff29444a.toInt()
    private val brique=0xffac5340.toInt()
    private val pierre=0xfff0d7ac.toInt()
    private val vitre=0xff668890.toInt()
    private val or=0xffe6aa45.toInt()

    private class Sommet(val x:Double,val y:Double,val z:Double)
    private fun x(p:Sommet)=origineX+a*p.x-b*p.y
    private fun y(p:Sommet)=origineY+(b*p.x+a*p.y)*pente-haut*p.z
    private fun face(c:Canvas,couleur:Int,vararg pts:Sommet):Boolean {
        val x0=x(pts[0]);val y0=y(pts[0])
        val dx=x(pts[1])-x0;val dy=y(pts[1])-y0
        if(dx*(y(pts[2])-y0)-dy*(x(pts[2])-x0)<=0)return false
        chemin.rewind();chemin.moveTo(x0.toFloat(),y0.toFloat())
        for(i in 1 until pts.size)chemin.lineTo(x(pts[i]).toFloat(),y(pts[i]).toFloat())
        chemin.close()
        peinture.style=Paint.Style.FILL;peinture.color=couleur
        c.drawPath(chemin,peinture)
        peinture.style=Paint.Style.STROKE;peinture.strokeWidth=trait
        peinture.color=0x9b222f38.toInt();c.drawPath(chemin,peinture)
        return true
    }
    private fun pan(c:Canvas,u:Sommet,v:Sommet,segments:Int,decor:Boolean){
        if(haut<1.6)return
        fun p(t:Double,z:Double)=Sommet(u.x+t*(v.x-u.x),u.y+t*(v.y-u.y),z)
        repeat(segments){i->
            val g=i.toDouble()/segments;val d=(i+1.0)/segments;val m=(d+g)*.5
            if(decor){
                for(j in 0..1){
                    val z=2.6+2.35*j
                    face(c,pierre,p(g,z),p(m,z-1.09),p(d,z),p(m,z+1.09))
                    face(c,brique,p(g+.12,z),p(m,z-.65),p(d-.12,z),p(m,z+.65))
                }
            }else{
                face(c,vitre,p(g,3.8),p(d,3.8),p(d,7.8),p(g,7.8))
                face(c,fer,p(g,0.0),p(g+.14/segments,0.0),p(g+.14/segments,8.0),p(g,8.0))
                if(i==segments/2){
                    face(c,fer,p(g,.0),p(d,.0),p(d,5.6),p(m,6.6),p(g,5.6))
                }
            }
        }
    }
    private fun bande(c:Canvas,bas:List<Sommet>,sommet:List<Sommet>,ton:Int,decoration:Int=0){
        for(i in bas.indices){
            val j=(i+1)%bas.size
            val v=bas[i];val w=bas[j]
            val visible=face(c,ton,v,w,sommet[j],sommet[i])
            if(!visible)continue
            if(decoration==1)pan(c,v,w,if(i%2==0)19 else 6,false)
            if(decoration==2)pan(c,v,w,1,true)
        }
    }
    private fun rectangle(l:Double,r:Double,z:Double,dx:Double=0.0)=listOf(
        Sommet(dx-l,-r,z),Sommet(dx+l,-r,z),Sommet(dx+l,r,z),Sommet(dx-l,r,z))
    private fun cercle(nb:Int,r:Double,z:Double)=List(nb){
        val angle=2*PI*(it+.5)/nb
        Sommet(r*cos(angle),r*sin(angle),z)
    }
    private fun halles(c:Canvas){
        bande(c,rectangle(33.0,10.0,0.0),rectangle(33.0,10.0,8.0),brique,1)
        bande(c,rectangle(33.4,10.5,8.0),rectangle(27.5,4.0,11.8),zinc)
        bande(c,rectangle(27.5,4.0,11.8),rectangle(27.5,4.0,13.3),fer)
        bande(c,rectangle(28.0,4.5,13.3),rectangle(24.0,.07,15.7),ardoise)
    }
    private fun aile(c:Canvas,signe:Int){
        val dx=21.5*signe
        bande(c,rectangle(6.6,5.8,0.0,dx),rectangle(6.6,5.8,7.7,dx),pierre)
        bande(c,rectangle(6.8,6.1,7.7,dx),rectangle(6.8,.01,10.6,dx),ardoise)
        if(signe<0 && b<0){
            fun porte(y:Double,z:Double)=Sommet(-28.13,y,z)
            face(c,pierre,porte(5.8,7.7),porte(-5.8,7.7),porte(0.0,10.6))
            face(c,or,porte(3.2,.3),porte(-3.2,.3),porte(-3.2,6.5),porte(.0,7.8),porte(3.2,6.5))
            for(i in -2..2)face(c,fer,porte(i+.26,3.0),porte(i-.26,3.0),porte(i-.26,6.2),porte(i+.26,6.2))
        }
    }
    private fun cirque(c:Canvas){
        val proche=if(b>=0)1 else -1
        aile(c,-proche)
        bande(c,cercle(28,18.5,.0),cercle(28,18.5,7.4),brique,2)
        bande(c,cercle(28,18.8,7.4),cercle(28,11.4,10.5),ardoise)
        bande(c,cercle(10,11.4,10.5),cercle(10,11.4,12.6),fer)
        bande(c,cercle(10,11.8,12.6),cercle(10,3.3,16.0),ardoise)
        bande(c,cercle(8,3.3,16.0),cercle(8,3.3,17.8),pierre)
        bande(c,cercle(8,3.6,17.8),cercle(8,.19,19.5),zinc)
        bande(c,cercle(6,.26,19.5),cercle(6,.01,21.0),or)
        aile(c,proche)
    }
    // Pavillons de gare. Repère local x le long de la façade, y vers les quais de Saint-Laud.
    private class Pavillon(val x:Double,val y:Double,val l:Double,val r:Double,val corniche:Double,
        val faitage:Double,val travers:Boolean=false,val verriere:Boolean=false,val horloge:Boolean=false)
    private fun gare(c:Canvas,site:Edifice,an:Int){
        val pavillons=buildList{
            if(site==Edifice.LAUD){
                add(Pavillon(-40.5,.0,27.5,5.0,5.0,7.3))
                add(Pavillon(39.0,.0,29.0,5.0,5.0,7.3))
                add(Pavillon(-2.0,.0,13.0,7.5,8.0,11.0))
                if(an<1944){
                    add(Pavillon(-62.0,-25.5,26.0,8.0,8.0,11.4,travers=true,horloge=true))
                    add(Pavillon(61.0,-22.0,22.5,12.5,5.8,9.3,travers=true))
                    add(Pavillon(.0,11.25,68.0,6.25,6.0,8.6,verriere=true))
                    add(Pavillon(.0,23.75,68.0,6.25,6.0,8.6,verriere=true))
                }
            }else{
                for(i in listOf(-1,1))add(Pavillon(20.75*i,.0,9.75,7.0,5.3,7.0))
                add(Pavillon(-41.0,.0,9.5,4.0,4.8,6.6))
                add(Pavillon(32.0,-14.5,14.5,5.5,5.2,7.5,travers=true))
                add(Pavillon(.0,.0,11.0,7.3,8.5,11.8,horloge=true))
            }
        }
        for(v in pavillons.sortedBy{b*it.x+a*it.y}){
            fun coin(x:Double,y:Double,z:Double)=if(v.travers)Sommet(v.x-y,v.y+x,z) else Sommet(v.x+x,v.y+y,z)
            fun boite(l:Double,r:Double,z:Double)=listOf(coin(-l,-r,z),coin(l,-r,z),coin(l,r,z),coin(-l,r,z))
            val bas=boite(v.l,v.r,0.0);val hautMur=boite(v.l,v.r,v.corniche)
            for(i in 0..3){
                val j=(i+1)%4;val u=bas[i];val w=bas[j]
                if(!face(c,if(v.verriere)vitre else pierre,u,w,hautMur[j],hautMur[i]))continue
                if(haut>1.3&&!v.verriere){
                    val k=max(2,(hypot(w.y-u.y,w.x-u.x)/4).roundToInt())
                    fun p(f:Double,z:Double)=Sommet(u.x+(w.x-u.x)*f,u.y+(w.y-u.y)*f,z)
                    for(t in 0 until k){
                        val g=(t+.22)/k;val d=(t+.78)/k
                        face(c,fer,p(g,.2),p(d,.2),p(d,3.8),p((t+.5)/k,4.4),p(g,3.8))
                        if(v.corniche>=8)face(c,vitre,p(g,5.3),p(d,5.3),p(d,7.3),p(g,7.3))
                    }
                }
            }
            val retrait=if(v.verriere)0.0 else v.r*.62
            bande(c,boite(v.l+.35,v.r+.35,v.corniche),boite(v.l-retrait,.06,v.faitage),
                if(v.verriere)zinc else ardoise)
            if(v.horloge){
                bande(c,boite(2.0,1.8,v.faitage-.6),boite(2.0,1.8,v.faitage+2.7),pierre)
                bande(c,boite(2.3,2.1,v.faitage+2.7),boite(.2,.2,v.faitage+5.0),ardoise)
                val p=coin(.0,.0,v.faitage+1.6)
                peinture.style=Paint.Style.FILL;peinture.color=fer
                c.drawCircle(x(p).toFloat(),y(p).toFloat(),haut.toFloat()*1.25f,peinture)
                peinture.color=pierre
                c.drawCircle(x(p).toFloat(),y(p).toFloat(),haut.toFloat()*.85f,peinture)
            }
        }
    }
    fun dessiner(c:Canvas,zone:IntSize,cam:Chambre,d:Double,an:Int){
        if(!cam.volumes||cam.niveau<15.5||an !in 1853..1970)return
        haut=cam.hauteur(d);pente=cam.pente;trait=(d*.53).toFloat()
        for(site in Edifice.entries){
            if(!site.existe(an))continue
            val u=cam.versEcran(site.centre.projeterAncien(),d)
            origineX=zone.width*.5+u.x;origineY=zone.height*.5+u.y
            val pixel=haut/sqrt(1-pente*pente)
            if(abs(u.x)>zone.width*.5+pixel*105||abs(u.y)>zone.height*.5+pixel*110)continue
            val angle=cam.angle+Math.toRadians(site.azimut-90.0)
            a=pixel*cos(angle);b=pixel*sin(angle)
            when(site){
                Edifice.HALLES -> halles(c)
                Edifice.CIRQUE -> cirque(c)
                Edifice.LAUD,Edifice.SERGE -> gare(c,site,an)
            }
        }
    }
}
