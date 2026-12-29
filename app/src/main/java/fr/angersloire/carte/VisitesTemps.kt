package fr.angersloire.carte

import androidx.compose.runtime.*
import android.graphics.BitmapFactory
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.*
import androidx.compose.ui.unit.dp
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.platform.LocalContext
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray

internal data class VisiteTemps(
    val commune:String, val titre:String, val point:Geo, val an:Int,
    val zoom:Double, val angle:Double, val tram:String, val temoin:String=""
){
    fun dates()=PaireTemps(an,0,commune.isNotEmpty())
}

internal fun lireVisites(texte:String):List<VisiteTemps>{
    val lignes=JSONArray(texte)
    return List(lignes.length()){i->
        val v=lignes.getJSONArray(i)
        val xy=v.getJSONArray(2)
        VisiteTemps(v.getString(0),v.getString(1),Geo(xy.getDouble(1),xy.getDouble(0)),
            v.getInt(3),v.getDouble(4),v.getDouble(5),v.getString(6),v.optString(7,""))
    }
}

@Composable private fun PhotoBourg(site:VisiteTemps){
    val ctx=LocalContext.current
    val code=site.temoin
    val notice by produceState<Pair<org.json.JSONObject,android.graphics.Bitmap>?>(null,code){
        value=withContext(Dispatchers.IO){
            val base="chrono/bourgs1925"
            val liste=ctx.assets.open("$base/index.json").bufferedReader().use{JSONArray(it.readText())}
            val texte=(0 until liste.length()).map{liste.getJSONObject(it)}.first{it.getString("code")==code}
            val parts=ctx.assets.open("chrono/couverture1925.json").bufferedReader().use{org.json.JSONObject(it.readText())}
            texte.put("couverture",parts.getString(code))
            val vue=ctx.assets.open("$base/$code.webp").use{BitmapFactory.decodeStream(it)}
            if(vue!=null)texte to vue else null
        }
    }
    notice?.let{(texte,vue)->
        val date=texte.getString("date")
        val mission=texte.getString("mission")
        val numero=texte.getString("numero")
        val source=if(numero.isBlank())mission else "$mission · n° $numero"
        Heading("Sources de la commune")
        val part=texte.getString("couverture")
        Label(if(part=="0,00")"Aucun cliché de 1923 ou 1926 recalé sur cette commune. La vue de 1949 est un repère postérieur."
              else "Les photographies de 1923 et 1926 couvrent environ $part % du territoire communal actuel. La photo ci-dessous porte sa propre date.")
        Heading("Photographie IGN · $date")
        Image(vue.asImageBitmap(),"Vue aérienne de ${site.titre} en $date",Modifier.fillMaxWidth())
        Label(texte.getString("legende"),15,c=dim)
        Item(R.drawable.i_external_link,"Consulter la source IGN",source){openLink(ctx,texte.getString("url"))}
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable internal fun VisitesCommunes(liste:List<VisiteTemps>,ouvrir:(VisiteTemps)->Unit){
    var choix by remember{mutableStateOf("")}
    val lieux=remember(liste){liste.filter{it.commune.isNotEmpty()}.groupBy{it.commune}}
    key(choix){
        if(choix.isEmpty()){
            Label("Choisissez une commune pour comparer le paysage ancien à la carte actuelle.",15,c=dim)
            for((nom,sites) in lieux)Item(R.drawable.i_box,nom,"${sites.size} points de comparaison"){choix=nom}
        }else{
            Item(R.drawable.i_search,choix,"Changer de commune"){choix=""}
            val sites=lieux[choix].orEmpty()
            val temoin=sites.firstOrNull{it.temoin.isNotEmpty()}
            if(temoin!=null){
                Heading(temoin.titre)
                Label("Choisissez une année pour la comparer à aujourd’hui, au même endroit.",15,c=dim)
                FlowRow(horizontalArrangement=Arrangement.spacedBy(6.dp),verticalArrangement=Arrangement.spacedBy(6.dp)){
                    for(e in series)if(e.an!=0)Token(e.nom,R.drawable.i_calendar_days){ouvrir(temoin.copy(an=e.an))}
                }
            }
            Heading("Autres points de vue")
            for(site in sites)if(site.temoin.isEmpty())Item(R.drawable.i_box,site.titre,"Comparer ${site.an} et aujourd’hui"){ouvrir(site)}
            if(temoin!=null)key(temoin.temoin){PhotoBourg(temoin)}
            Label("Les hauteurs, les matériaux et le relief sont estimés. Certains noms de rues actuels servent de repères.",15,c=dim)
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable internal fun VisitesReseaux(liste:List<VisiteTemps>,debut:Int,ouvrir:(VisiteTemps)->Unit){
    var an by remember{mutableIntStateOf(debut)}
    val lignes=remember(liste){liste.filter{it.commune.isEmpty()}.groupBy{it.an}}
    if(an==0){
        for(date in lignes.keys)Item(R.drawable.i_calendar_days,date.toString(),when(date){
            1925 -> "Boucle du Ralliement, gares et Petit Anjou"
            1900 -> "Ancien tramway et chemins de fer"
            2010 -> "Ligne A en travaux et chemins de fer"
            else -> "Chemins de fer · sans tramway en service"
        }){an=date}
    }else{
        Item(R.drawable.i_calendar_days,an.toString(),"Changer d’époque"){an=0}
        Label(when(an){
            1925 -> "Cinq dessertes de tramway, réseau ferroviaire et gares. Les tracés et volumes sont reconstitués."
            1900 -> "Parcours du tramway à la fin de 1900. Tracés et terminus reconstitués."
            2010 -> "Ligne A en travaux et en essais. Ouverture au public le 25 juin 2011."
            else -> "Le tramway a cessé de circuler le 30 avril 1949. Les trains restent visibles."
        },15,c=dim)
        val groupes=remember(lignes,an){lignes[an].orEmpty().groupBy{it.titre.substringBefore(" · ")}}
        var filtre by remember(an){mutableStateOf("")}
        FlowRow(horizontalArrangement=Arrangement.spacedBy(6.dp),verticalArrangement=Arrangement.spacedBy(6.dp)){
            for((type,nom) in listOf("Tramway" to "Tram", "Train" to "Trains", "Gare" to "Gares")){
                val n=groupes[type]?.size?:continue
                Token("$nom ($n)",R.drawable.i_train_front,filtre==type){filtre=if(filtre==type)"" else type}
            }
        }
        val selection=groupes[filtre]?:lignes[an].orEmpty().sortedByDescending{it.titre.startsWith("Tramway")}
        for(v in selection)
            Item(R.drawable.i_train_front,v.titre.substringAfter(" · ").substringAfter(" · "),
                v.titre.substringBefore(" · ")+" · "+v.titre.substringAfter(" · ").substringBefore(" · ")){ouvrir(v)}
    }
}
