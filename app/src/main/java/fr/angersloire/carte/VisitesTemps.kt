package fr.angersloire.carte

import androidx.compose.runtime.*
import org.json.JSONArray

internal data class VisiteTemps(
    val commune:String, val titre:String, val point:Geo, val an:Int,
    val zoom:Double, val angle:Double, val tram:String
){
    fun dates()=PaireTemps(an,0,commune.isNotEmpty())
}

internal fun lireVisites(texte:String):List<VisiteTemps>{
    val lignes=JSONArray(texte)
    return List(lignes.length()){i->
        val v=lignes.getJSONArray(i)
        val xy=v.getJSONArray(2)
        VisiteTemps(v.getString(0),v.getString(1),Geo(xy.getDouble(1),xy.getDouble(0)),
            v.getInt(3),v.getDouble(4),v.getDouble(5),v.getString(6))
    }
}

@Composable internal fun VisitesCommunes(liste:List<VisiteTemps>,ouvrir:(VisiteTemps)->Unit){
    var choix by remember{mutableStateOf("")}
    val lieux=remember(liste){liste.filter{it.commune.isNotEmpty()}.groupBy{it.commune}}
    key(choix){
        if(choix.isEmpty()){
            Label("Choisissez une commune pour comparer le paysage ancien à la carte actuelle.",15,c=dim)
            for((nom,sites) in lieux)Item(R.drawable.i_box,nom,"${sites.size} points de comparaison"){choix=nom}
        }else{
            Item(R.drawable.i_search,choix,"Changer de commune"){choix=""}
            for(site in lieux[choix].orEmpty())Item(R.drawable.i_box,site.titre,"Comparer ${site.an} et aujourd’hui"){ouvrir(site)}
            Label("Les hauteurs, les matériaux et le relief sont estimés. Les voies portent leur nom actuel pour faciliter le repérage.",15,c=dim)
        }
    }
}

@Composable internal fun VisitesReseaux(liste:List<VisiteTemps>,debut:Int,ouvrir:(VisiteTemps)->Unit){
    var an by remember{mutableIntStateOf(debut)}
    val lignes=remember(liste){liste.filter{it.commune.isEmpty()}.groupBy{it.an}}
    if(an==0){
        for(date in lignes.keys)Item(R.drawable.i_calendar_days,date.toString(),when(date){
            1900 -> "Ancien tramway et chemins de fer"
            2010 -> "Ligne A en travaux et chemins de fer"
            else -> "Chemins de fer · sans tramway en service"
        }){an=date}
    }else{
        Item(R.drawable.i_calendar_days,an.toString(),"Changer d’époque"){an=0}
        Label(when(an){
            1900 -> "Parcours du tramway à la fin de 1900. Tracés et terminus reconstitués."
            2010 -> "Ligne A en travaux et en essais. Ouverture au public le 25 juin 2011."
            else -> "Le tramway a cessé de circuler le 30 avril 1949. Les trains restent visibles."
        },15,c=dim)
        for(v in lignes[an].orEmpty().sortedByDescending{it.titre.startsWith("Tramway")})
            Item(R.drawable.i_train_front,v.titre.substringAfter(" · ").substringAfter(" · "),
                v.titre.substringBefore(" · ")+" · "+v.titre.substringAfter(" · ").substringBefore(" · ")){ouvrir(v)}
    }
}
