package fr.angersloire.carte

import android.content.Context
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.material3.OutlinedTextField
import androidx.compose.runtime.*
import androidx.compose.ui.*
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import kotlinx.coroutines.*
import org.json.JSONArray
import java.text.Collator
import java.util.Locale

internal fun lireReperes(ctx:Context):List<Reperage>{
    val docs=ctx.assets.open("chrono/reperes.json").bufferedReader().use{JSONArray(it.readText())}
    return List(docs.length()){i->
        val r=docs.getJSONObject(i)
        Reperage(r.getString("nom"),Geo(r.getDouble("lat"),r.getDouble("lon")),
            r.getInt("debut"),r.getInt("fin"),r.getString("texte"),r.getString("source"),r.getString("url"))
    }
}
private const val IGN_TEMPS="https://remonterletemps.ign.fr/telecharger/"
private fun portail(pt:Geo,an:Int)="${IGN_TEMPS}?x=${pt.lon}&y=${pt.lat}&z=15&layer="+
    if(an==1900)"cartes_anciennes&collection=ETATMAJOR&rayon=3" else "pva&year=$an&rayon=3"

private data class Vol(val point:Geo,val date:String,val mission:String,val id:String,
                       val ir:Boolean,val couvre:Boolean,val utilise:Boolean){
    fun lien()=portail(point,date.take(4).toInt())+"&mission=$mission&image=$id"
}
private fun photoAncienne(ctx:Context,centre:Geo,an:Int):Vol?{
    val docs=ctx.assets.open("chrono/pva$an.json").bufferedReader().use{JSONArray(it.readText())}
    val rang=if(an==1925)source1925(ctx.assets.open("chrono/sources1925.bin"),centre) else null
    return List(docs.length()){i->
        val r=docs.getJSONObject(i)
        val a=r.getJSONArray("anneau")
        var interieur=false
        for(k in 1 until a.length()){
            val p=a.getJSONArray(k-1);val q=a.getJSONArray(k)
            val lat=p.getDouble(1);val autre=q.getDouble(1)
            if((lat>centre.lat)!=(autre>centre.lat)&&centre.lon<p.getDouble(0)+
                (centre.lat-lat)*(q.getDouble(0)-p.getDouble(0))/(autre-lat))interieur=!interieur
        }
        Vol(Geo(r.getDouble("lat"),r.getDouble("lon")),r.getString("date"),
            r.getString("mission"),r.getString("id"),r.getBoolean("ir"),interieur,i==rang)
    }.minByOrNull{if(it.utilise) -1.0 else (if(it.couvre)0 else 1000000)+(if(it.ir)300 else 0)+distance(it.point,centre)}
}
@Composable internal fun PanneauTemps(titre:String,fermer:()->Unit,contenu:@Composable ColumnScope.()->Unit){
    Dialog(onDismissRequest=fermer,properties=DialogProperties(usePlatformDefaultWidth=false)){
        Column(Modifier.widthIn(max=550.dp).fillMaxWidth().windowInsetsPadding(WindowInsets.safeDrawing)
            .imePadding().padding(horizontal=10.dp,vertical=22.dp).clip(round).background(paper).padding(10.dp)){
            Row(verticalAlignment=Alignment.CenterVertically){
                Heading(titre,Modifier.weight(1f).padding(start=8.dp))
                Tool(R.drawable.i_x,"Fermer",click=fermer)
            }
            Column(Modifier.fillMaxWidth().weight(1f,fill=false).verticalScroll(key(titre){rememberScrollState()}).padding(6.dp),
                verticalArrangement=Arrangement.spacedBy(8.dp),content=contenu)
        }
    }
}

@Composable internal fun LieuxTemps(m:CarteModel,centre:Geo,choisir:(Geo)->Unit){
    var texte by remember{mutableStateOf("")}
    val index=m.directory
    val communes=remember(index){val tri=Collator.getInstance(Locale.FRENCH)
        index?.all.orEmpty().filter{it.id.startsWith("c:")}.sortedWith{a,b->tri.compare(a.name,b.name)}}
    val resultats by produceState<List<Place>>(emptyList(),index,texte){
        value=emptyList()
        if(texte.isBlank())return@produceState
        delay(150)
        value=withContext(Dispatchers.Default){index?.search(texte,centre,limit=15).orEmpty()}
    }
    OutlinedTextField(texte,{texte=it.take(85)},Modifier.fillMaxWidth(),singleLine=true,
        label={Label("Lieu, rue ou commune",15)},leadingIcon={Pic(R.drawable.i_search)},shape=medium)
    Label("La recherche utilise les noms et adresses d’aujourd’hui.",14,c=dim)
    if(texte.isBlank()){
        m.fix?.point?.takeIf{it.inRegion()}?.let{fix->Item(R.drawable.i_locate_fixed,"Ma position"){choisir(fix)}}
        Heading("Communes")
        for(p in communes)Item(R.drawable.i_map_pin,p.name){choisir(p.point)}
    }else{
        if(resultats.isEmpty())Label("Aucun résultat pour cette recherche.",15)
        for(p in resultats)Item(categoryIcon(p.category),p.name,p.address.ifBlank{p.category}){choisir(p.point)}
    }
}

@Composable internal fun SourcesTemps(cible:Geo,dates:PaireTemps,plan:Boolean,
        montrerPlan:(Boolean)->Unit,marqueurs:Boolean,montrerMarqueurs:(Boolean)->Unit){
    val ctx=LocalContext.current
    Label("Glissez pour explorer. Pincez pour zoomer et tournez à deux doigts. Un double toucher agrandit le lieu visé.",16)
    Label("En comparaison, touchez chaque date au-dessus de la carte. Faites glisser la poignée pour déplacer la séparation. Les deux vues partagent la même caméra.",16)
    Label("Balade ouvre la rue au centre de la carte, à la date de gauche en comparaison. Faites défiler les commandes pour retrouver les Plans IGN, puis Ville 3D pour revenir au survol.",16)
    Toggle("Repères historiques","Les pastilles brunes ouvrent les fiches. À petite échelle, les notices sont regroupées dans Archives.",marqueurs,montrerMarqueurs)
    Toggle("Plan d’Angers de 1899","Dans Plans IGN, pour 1900, superposer les deux feuillets de Baedeker au centre-ville.",plan,montrerPlan)
    for(e in series.filter{dates.visible(it.an)}){
        Frame{
            Label("${e.nom} · ${e.periode}",17,B)
            Label(e.source)
            if(e.an==1900){
                Label("Feuilles IGN de 1838 et 1847. À Angers, le plan de 1899 est calé sur des repères communs. La bande manquante au pli conserve la carte d’état-major. Des décalages sont possibles.")
                Label("Le réseau des tramways est présenté à la fin de 1900. Tracé indicatif d’après les Archives municipales et les axes d’aujourd’hui. © contributeurs OpenStreetMap · ODbL 1.0.")
                Item(R.drawable.i_book_open,"Plan de Baedeker, 1899","Wagner & Debes · exemplaire de Toronto"){
                    openLink(ctx,"https://archive.org/details/northernfrance00karl/page/n358/mode/2up")
                }
            }
            if(e.an==1925){
                Label("Le point de vue et la date de chaque prise de vue sont ceux du catalogue de l’IGN. Les limites des clichés sont approximatives. Le tramway suit la réorganisation de 1923.")
                Item(R.drawable.i_external_link,"Archives municipales","Le tramway angevin du Génie à la place Ney"){
                    openLink(ctx,ARCHIVES_TRAM)
                }
            }
            if(e.an==1965||e.an==1925){
                val photo by produceState<Vol?>(null,cible,e.an){value=null; value=withContext(Dispatchers.IO){photoAncienne(ctx,cible,e.an)}}
                photo?.let{v->
                    val type=if(v.ir)" · infrarouge" else ""
                    val detail=if(v.utilise)"Négatif utilisé au centre du plan détaillé. N° "+v.id.substringAfterLast('_')+"."
                        else if(e.an==1925)"Fond de juin 1949 au centre. Cliché voisin du catalogue à "+metres(distance(cible,v.point))+"."
                        else if(v.couvre)"Le centre de la carte est couvert." else
                        "Hors emprise. Le centre de cette photo est à ${metres(distance(cible,v.point))}."
                    Item(R.drawable.i_camera,"Cliché IGN · ${v.date}$type",detail+" Mission "+v.mission){
                        openLink(ctx,v.lien())
                    }
                }
            }
            if(e.an!=0)Item(R.drawable.i_external_link,"Remonter le temps · IGN","Rechercher autour du centre affiché"){
                openLink(ctx,portail(cible,e.an))
            }
        }
    }
    Heading("Comment lire la 3D")
    Label("Le survol et la balade utilisent le relief, les toits et les façades de l’atlas. Une date de construction ou la fin d’une période permet de retenir les bâtiments. Sans date, le modèle estime l’occupation par carrés de 90 m et écarte certaines constructions lorsque les vues IGN suggèrent un terrain dégagé.")
    Label("Les formes actuelles, les textures et certaines rues restent approximatives pour les époques anciennes. Ouvrez Archives pour visiter les Halles, les filatures, les anciennes gares, les abattoirs, le kiosque du Mail, l’aérodrome et les puits de Trélazé.")
    Label("© contributeurs OpenStreetMap · ODbL. Angers Loire Métropole · Archives municipales d’Angers · IGN · ministère de la Culture.",14,c=dim)
    Label("© CSTB · BDNB 2026-02.b · IGN BD TOPO · Cerema / DGFiP · ADEME. Licence Ouverte 2.0.",14,c=dim)
    Label("© IGN · Géoplateforme · Licence Ouverte. Consulté le 28/12/2026. Les photographies peuvent être antérieures ou postérieures à l’année choisie. Les dates ont été vérifiées aux centres communaux.",14,c=dim)
    Label("Les aperçus et les volumes sont embarqués. Les images détaillées sont demandées à l’IGN pour la zone visible et conservées dans un cache local. Les liens externes nécessitent Internet.",14,c=dim)
}
