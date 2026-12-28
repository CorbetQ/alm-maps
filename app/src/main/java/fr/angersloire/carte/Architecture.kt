package fr.angersloire.carte

import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.*
import androidx.compose.runtime.*
import androidx.compose.ui.*
import androidx.compose.ui.draw.*
import androidx.compose.ui.semantics.*
import androidx.compose.ui.unit.*

/** La cible de la caméra est indépendante du point d’accès utilisé par le GPS. */
data class PerspectiveSite(val id:String,val center:Geo,val scale:Double,val tilt:Double,val angle:Double,
    val image:String,val district:String,val detail:String)

val architecture=listOf(
    PerspectiveSite("v:iceparc",Geo(47.4800871,-.548887),2.6,.86,-.76,"ice","Saint-Serge",
        "Suivez le ruban blanc de la patinoire au-dessus du parvis vitré."),
    PerspectiveSite("v:eco-arborescence",Geo(47.4768178,-.5532724),4.6,.95,-2.61,"arbo","Quai Gambetta",
        "Les balcons dessinent des vagues autour de la pointe de la tour."),
    PerspectiveSite("arch:meta",Geo(47.4792878,-.5478239),2.75,.87,-2.11,"meta2","Saint-Serge",
        "Repérez les volumes vitrés, les terrasses en gradins et les passages entre les ailes."),
    PerspectiveSite("arch:kalo",Geo(47.4871999,-.5196508),1.52,.87,.46,"kalo","Monplaisir",
        "Les neuf immeubles de la résidence se reconnaissent à leurs formes arrondies.")
)
private fun visit(m:CarteModel,site:PerspectiveSite,scale:Double){
    if(!m.mapReady){m.notice="La carte est en préparation. Réessayez dans quelques instants.";return}
    m.follow=false
    m.clearPin()
    m.page=Page.MAP
    if(!m.basic){
        val layers=m.layers+mapOf("buildings" to true,"roofs" to true,"photo" to false,"cutaway" to false)
        if(m.layers!=layers){m.layers=layers;m.settings();m.notice="Vue 3D activée. Retrouvez les couches dans Affichage."}
    }
    m.center=site.center
    m.send("view",listOf(site.center.pair(),scale,site.angle,if(m.basic)0.0 else site.tilt,m.quiet))
}
@Composable fun SeeSite(m:CarteModel,site:PerspectiveSite){
    val scale=site.scale*(androidx.compose.ui.platform.LocalConfiguration.current.screenWidthDp/390.0).coerceIn(.75,1.55)
    Action(if(m.basic)"Situer sur le plan" else "Voir le bâtiment en 3D",R.drawable.i_box,Modifier.fillMaxWidth()){
        visit(m,site,scale)
    }
    if(!m.basic)Action("Voir depuis la rue",R.drawable.i_footprints,Modifier.fillMaxWidth(),false){
        if(!m.mapReady){m.notice="La carte est en préparation. Réessayez dans quelques instants."}
        else {
            m.follow=false
            m.clearPin()
            m.page=Page.MAP
            m.send("walk","aubin-"+site.image)
        }
    }
}
@Composable fun Buildings(m:CarteModel){
    val index=m.directory
    Column{
        Header("Architecture",{m.back()})
        LazyColumn(contentPadding=PaddingValues(16.dp),verticalArrangement=Arrangement.spacedBy(16.dp)){
            if(index==null)item{LoadingIndex(m)}
            else items(architecture,key={it.id}){site->
                val p=index.byId(site.id)?:return@items
                Column(Modifier.fillMaxWidth().clip(round).background(panel)){
                    Photo(p.copy(photo="apercus/aubin-${site.image}.webp"),Modifier.fillMaxWidth().aspectRatio(1.7f))
                    Column(Modifier.padding(16.dp),Arrangement.spacedBy(9.dp)){
                        Label(site.district,14,B,emerald)
                        Heading(p.name)
                        Label(site.detail,16,c=dim)
                        SeeSite(m,site)
                        ActionPair({mod->Action("Fiche",R.drawable.i_info,mod,false){m.details(p)}},
                            {mod->Action("Trajet",R.drawable.i_route,mod,false){m.plan(p)}})
                    }
                }
            }
        }
    }
}
