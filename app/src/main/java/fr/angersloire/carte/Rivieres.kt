package fr.angersloire.carte

import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.material3.HorizontalDivider
import androidx.compose.runtime.*
import androidx.compose.ui.*
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.*
import androidx.compose.ui.unit.dp
import java.util.Locale
import kotlin.math.*

private val groups=linkedMapOf("maine" to "Maine","loireAmont" to "Loire amont","loireAval" to "Loire aval")
private fun trend(v:Level)=when(val d=v.hour){
    null->""
    0->"Stable sur 1 h"
    else->String.format(Locale.FRANCE,"%+.1f cm en 1 h",d/10.0)
}
@Composable private fun Curve(v:Level){
    val col=emerald
    val values=v.curve.filterNotNull()
    if(values.size<3)return
    val min=values.minOrNull()!!
    val range=max(values.maxOrNull()!!-min,30)
    Canvas(Modifier.width(90.dp).height(36.dp).semantics{contentDescription="Sur 24 heures, entre "+metres(min)+" et "+metres(values.maxOrNull()!!)}){
        var prev:Offset?=null
        for((i,mm)in v.curve.withIndex()){
            val xy=mm?.let{Offset(i*size.width/24f,size.height*(.91f-.82f*(it-min)/range))}
            if(xy!=null&&prev!=null)drawLine(col,prev,xy,2.dp.toPx(),StrokeCap.Round)
            if(xy!=null&&i==24)drawCircle(col,3.dp.toPx(),xy)
            prev=xy
        }
    }
}

@Composable internal fun WaterBar(m:CarteModel){
    val h=m.hydro
    val demo=h.preview
    val gauge=h.focus
    val current=h.live
    if(m.basic||demo==null&&gauge==null&&current.isEmpty())return
    val caption=when{
        h.error->"Zone indisponible"
        demo!=null->"Simulation · "+groups[demo.group]
        gauge!=null->gauge.name
        else->"Crue potentielle · "+current.joinToString{groups[it.group].orEmpty()}
    }
    val desc=when{
        h.error->"Ouvrir pour réessayer"
        h.pending->"Chargement des zones…"
        demo!=null->"Scénario "+demo.id+" · hors direct"
        gauge!=null->h.levels[gauge.id]?.let{
            (if(!it.recent(h.now))"Ancien · " else "")+metres(it.mm)+" · "+waterTime(it.stamp)
        }?:"Mesure indisponible"
        else->"Scénarios indicatifs · © VIGICRUES"
    }
    val bg=if(demo!=null||h.error)rust else emerald
    val fg=if(demo!=null||h.error)paper else onAccent
    Row(Modifier.fillMaxWidth().background(bg).padding(horizontal=10.dp),verticalAlignment=Alignment.CenterVertically){
        Row(Modifier.weight(1f).heightIn(min=50.dp).clickable(onClickLabel="Ouvrir Rivières et crues"){h.open()}
            .padding(vertical=4.dp),Arrangement.spacedBy(10.dp),Alignment.CenterVertically){
            Pic(R.drawable.i_waves,22,fg)
            Column{Label(caption,15,B,fg);Label(desc,13,S,fg)}
        }
        Box(Modifier.clip(medium).background(panel)){Tool(R.drawable.i_x,
            if(demo!=null)"Quitter la simulation" else if(gauge!=null)"Fermer la station" else "Masquer les zones potentielles"){
            if(demo!=null||gauge!=null)h.clear()else h.enable(false)
        }}
    }
}

@Composable private fun GaugeCard(s:Station,h:Hydro){
    val ctx=LocalContext.current
    val value=h.levels[s.id]
    Frame{
        Label(s.river+" · "+s.name,17,B)
        if(value!=null){
            val fresh=value.recent(h.now)
            Row(Modifier.fillMaxWidth(),Arrangement.spacedBy(8.dp),Alignment.CenterVertically){
                Column(Modifier.weight(1f)){
                    Label(metres(value.mm),25,B,if(fresh)emerald else rust)
                    if(trend(value).isNotBlank())Label(trend(value),14,S)
                }
                Curve(value)
            }
            Label((if(fresh)"Relevé du " else "Mesure ancienne · ")+waterTime(value.stamp),14,c=if(fresh)dim else rust)
            if(value.hub)Label("Hub’Eau · historique partiel",14,S,dim)
            s.zero?.let{Label("Altitude de l’eau au repère · "+metres(it+value.mm)+" IGN 69",14,c=dim)}
        }else Label(if(h.reading)"Consultation…" else "Mesure indisponible",15,c=dim)
        Row(Modifier.fillMaxWidth(),Arrangement.spacedBy(8.dp),Alignment.CenterVertically){
            if(s.at!=null)Action("Sur la carte",R.drawable.i_map_pin,Modifier.weight(1f),false){h.show(s)}
            else Label("Hors agglomération",14,S,dim,Modifier.weight(1f))
            Tool(R.drawable.i_external_link,"Fiche Vigicrues de "+s.name){openLink(ctx,"https://www.vigicrues.gouv.fr/station/"+s.id)}
        }
    }
}
@OptIn(ExperimentalLayoutApi::class)
@Composable private fun Scenarios(h:Hydro){
    if(h.unavailable){Label("Fichiers des zones indisponibles.",16,c=rust);return}
    if(h.scenarios.isEmpty())return
    var g by remember{mutableStateOf(h.preview?.group?:"maine")}
    val list=h.scenarios.filter{it.group==g}
    var index by remember(g){mutableIntStateOf(list.indexOf(h.preview).coerceAtLeast(0))}
    val stage=list.getOrNull(index)?:return
    Frame{
        Heading("Zones inondables")
        Label("Selon le secteur, deux stations déterminent le palier affiché. Une mesure absente ou ancienne suspend le calcul.",15,c=dim)
        FlowRow(horizontalArrangement=Arrangement.spacedBy(6.dp),verticalArrangement=Arrangement.spacedBy(6.dp)){
            for((k,v)in groups)Token(v,R.drawable.i_waves,g==k){g=k}
        }
        val flooded=h.live.firstOrNull{it.group==g}
        if(h.active){
            Label(when{
                !synchronised(stage,h.levels,h.now)->"En attente de deux relevés récents et concordants en heure."
                flooded==null->"Premier palier non atteint aux deux stations."
                else->"Palier indicatif actuel · scénario "+flooded.id
            },15,B,if(flooded==null)dim else emerald)
            for(k in stage.limits.keys){
                val level=h.levels[k]
                Label(stations.getValue(k).name+" · "+(level?.let{
                    metres(it.mm)+" · "+waterTime(it.stamp)+(if(!it.recent(h.now))" · ancien" else "")
                }?:"indisponible"),14,c=dim)
            }
        }
        HorizontalDivider(color=soft)
        Label("Simuler une crue",17,B)
        Row(Modifier.fillMaxWidth(),Arrangement.SpaceBetween,Alignment.CenterVertically){
            if(index>0)Tool(R.drawable.i_minus,"Palier inférieur"){index--} else Spacer(Modifier.size(48.dp))
            Label("Palier "+(index+1)+" sur "+list.size,17,B)
            if(index<list.lastIndex)Tool(R.drawable.i_plus,"Palier supérieur"){index++} else Spacer(Modifier.size(48.dp))
        }
        for((k,mm)in stage.limits)Label(stations.getValue(k).name+" · "+metres(mm),15,S)
        Action("Voir la simulation",R.drawable.i_eye,Modifier.fillMaxWidth()){h.show(test=stage)}
        if(h.preview!=null)Action("Quitter la simulation",R.drawable.i_x,Modifier.fillMaxWidth(),false){h.clear()}
        Label("© VIGICRUES · Maine 02/10/2025 · Loire 15/06/2023 et 12/02/2025. Les 23 scénarios sont utilisables hors connexion.",13,c=dim)
    }
}
@Composable internal fun HydroBoard(m:CarteModel){
    val ctx=LocalContext.current
    val h=m.hydro
    var zones by remember{mutableStateOf(h.focus==null)}
    Section("Rivières et crues",m){
        Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.spacedBy(8.dp)){
            Action("Crues",R.drawable.i_waves,Modifier.weight(1f),zones||!h.active){zones=true}
            Action("Stations",R.drawable.i_map_pin,Modifier.weight(1f),!zones&&h.active,h.active){zones=false}
        }
        Frame{
            Toggle("Mesures Vigicrues","Consultation toutes les 5 minutes au premier plan. Secours par Hub’Eau. Aucune position GPS transmise.",h.active){h.enable(it)}
            if(h.active){
                val n=h.levels.values.count{it.recent(h.now)}
                Label(when{
                    h.reading->"Consultation de Vigicrues…"
                    h.checked==0L->"En attente du premier relevé"
                    h.count==0->"Service indisponible · dernières mesures conservées"
                    else->"Consulté le "+waterTime(h.checked)+" · "+n+(if(n==1)" station récente sur " else " stations récentes sur ")+stations.size
                },15,S,dim)
                if(h.levels.any{it.value.hub})Label("Hub’Eau complète les stations indisponibles.",14,c=dim)
                Action("Actualiser",R.drawable.i_refresh_cw,Modifier.fillMaxWidth(),false,!h.reading){h.refresh++}
            }
            Label("Les surfaces colorées indiquent une inondation possible. Elles ne décrivent ni les routes praticables ni un danger en temps réel.",15,B)
            Action("Vigilance officielle",R.drawable.i_external_link,Modifier.fillMaxWidth(),false){openLink(ctx,"https://www.vigicrues.gouv.fr/")}
        }
        if(h.error)Action("Recharger la zone",R.drawable.i_refresh_cw,Modifier.fillMaxWidth()){h.sync(true)}
        if(zones||!h.active)Scenarios(h)
        else{
            Heading("Hauteurs aux stations")
            Label("Chaque hauteur se lit par rapport au zéro de sa station. Une valeur négative est possible. Courbes sur 24 h, heure de Paris. © VIGICRUES",15,c=dim)
            for(s in stations.values.sortedBy{it!=h.focus}){
                if(s.id=="M073061010")Heading("Stations voisines")
                GaugeCard(s,h)
            }
        }
        Label("Les couleurs des lits suivent le tracé des rives et la fréquence de présence d’eau observée par satellite de 1984 à 2021. Elles n’indiquent pas la profondeur. Source: EC JRC/Google · © OpenStreetMap.",14,c=dim)
    }
}
