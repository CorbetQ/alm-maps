package fr.angersloire.carte

import org.json.JSONArray
import kotlin.math.*

/** Les désignations servent à la sélection dans la carte, sans présumer des girouettes de 1900. */
internal data class Desserte(val id:String,val nom:String,val via:String,val points:List<PlanAncien>,
    val aiguilles:List<List<PlanAncien>> = emptyList()){
    val banlieue=id=="T"||id=="É"
    private val distances=DoubleArray(points.size).apply{
        for(i in 1 until size){
            val a=points[i-1];val b=points[i]
            this[i]=this[i-1]+hypot(b.x-a.x,b.y-a.y)
        }
    }
    init { require(points.size>=2 && distances.last()>0) }
    // Va-et-vient illustratif à vitesse constante sur le plan, sans grille horaire historique.
    fun voiture(secondes:Double):Pair<PlanAncien,Double>{
        val total=distances.last()
        val s=(secondes*9.0)% (total*2)
        val retour=s>total
        val z=if(retour)2*total-s else s
        fun position(sur:Double):PlanAncien {
            val k=distances.binarySearch(sur).let{if(it<0)-it-1 else it}.coerceIn(1,points.lastIndex)
            val a=points[k-1];val b=points[k]
            val f=(sur-distances[k-1])/(distances[k]-distances[k-1]).coerceAtLeast(.0001)
            return PlanAncien(a.x+(b.x-a.x)*f,a.y+(b.y-a.y)*f)
        }
        // Même direction que la caisse 3D, à partir de deux points espacés de 2 m.
        val unite=16777216.0/(40075016.6856*cos(Math.toRadians(47.47)))
        val a=position(max(0.0,z-unite))
        val b=position(min(total,z+unite))
        return position(z) to (atan2(b.y-a.y,b.x-a.x)+if(retour)PI else 0.0)
    }
}
internal fun lireTram1900(texte:String):List<Desserte>{
    val lignes=JSONArray(texte)
    return List(lignes.length()){n->
        val r=lignes.getJSONObject(n);val coords=r.getJSONArray("points")
        val annexes=r.optJSONArray("aiguilles")
        val branches=if(annexes==null)emptyList() else List(annexes.length()){j->
            val v=annexes.getJSONArray(j)
            List(v.length()){i->
                val p=v.getJSONArray(i)
                Geo(p.getDouble(1),p.getDouble(0)).also{require(it.inRegion())}.projeterAncien()
            }
        }
        Desserte(r.getString("id"),r.getString("nom"),r.getString("via"),
            List(coords.length()){i->
                val p=coords.getJSONArray(i)
                Geo(p.getDouble(1),p.getDouble(0)).also{require(it.inRegion())}.projeterAncien()
            }.filterIndexed{i,_->i==0||coords.getJSONArray(i).toString()!=coords.getJSONArray(i-1).toString()},branches)
    }
}

internal fun cadrer1900(choix:List<Desserte>,largeur:Double,hauteur:Double):Chambre{
    val pts=choix.flatMap{it.points}
    val x=pts.minOf{it.x};val y=pts.minOf{it.y};val u=pts.maxOf{it.x};val v=pts.maxOf{it.y}
    val s=min(max(100.0,largeur-144)/(u-x).coerceAtLeast(1.0),max(100.0,hauteur-180)/(v-y).coerceAtLeast(1.0))
    val zoom=(16+log2(s)).coerceIn(11.0,17.0)
    // Décaler le cadre pour garder le terminus oriental hors des commandes de zoom.
    return Chambre(PlanAncien((x+u)*.5+19.0/2.0.pow(zoom-16),(y+v)*.5).geo(),zoom)
}
