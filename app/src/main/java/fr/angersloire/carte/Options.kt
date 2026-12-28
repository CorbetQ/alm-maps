package fr.angersloire.carte

import android.content.*
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.selection.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.*
import androidx.compose.ui.draw.*
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.*
import androidx.compose.ui.unit.*

@Composable fun Toggle(label:String,desc:String,on:Boolean,change:(Boolean)->Unit){
    Row(Modifier.fillMaxWidth().clip(medium).background(panel).heightIn(min=58.dp)
        .toggleable(value=on,role=Role.Switch,onValueChange=change).padding(14.dp),
        Arrangement.spacedBy(10.dp),Alignment.CenterVertically){
        Column(Modifier.weight(1f),Arrangement.spacedBy(4.dp)){
            Label(label,16,B)
            if(desc.isNotBlank())Label(desc,14,c=dim)
        }
        Switch(on,null,colors=SwitchDefaults.colors(checkedTrackColor=emerald,checkedThumbColor=onAccent,
            uncheckedBorderColor=dim,uncheckedThumbColor=dim,uncheckedTrackColor=soft))
    }
}
@Composable fun Section(title:String,m:CarteModel,content:@Composable ColumnScope.()->Unit){
    Column(Modifier.fillMaxSize()){
        Header(title,{m.back()})
        Column(Modifier.fillMaxWidth().verticalScroll(rememberScrollState()).padding(start=16.dp,end=16.dp,top=6.dp,bottom=28.dp),
            verticalArrangement=Arrangement.spacedBy(10.dp),content=content)
    }
}
@Composable fun Layers(m:CarteModel){
    var showCities by remember{mutableStateOf(false)}
    if(showCities)CommunePicker(m){showCities=false}
    Section("Affichage",m){
        Frame{
            Heading(m.city.ifEmpty{"Centre de la carte"})
            Label(coordinates(m.center),15,c=dim)
            Row(Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()),horizontalArrangement=Arrangement.spacedBy(10.dp)){
                Tool(R.drawable.i_minus,"Zoom arrière",true){m.send("zoom",.58);m.back()}
                Tool(R.drawable.i_plus,"Zoom avant",true){m.send("zoom",1.72);m.back()}
                if(!m.basic)Tool(R.drawable.i_waves,"Ouvrir les rivières et crues"){m.hydro.open()}
                Token("Nord",R.drawable.i_navigation){m.follow=false;m.send("north");m.back()}
            }
            Action("Choisir une commune",R.drawable.i_map_pin,Modifier.fillMaxWidth(),false){showCities=true}
            Action("Sélectionner le centre",R.drawable.i_crosshair,Modifier.fillMaxWidth(),false){
                m.back();m.tapped(m.center,null)
            }
        }
        Item(R.drawable.i_map_pinned,"Revenir à Angers"){
            m.follow=false;m.clearPin();m.send("view",listOf(centre.pair(),1.0,0.0,if(m.tilt).85 else 0,m.quiet));m.back()
        }
        if(m.basic){
            Heading("Carte allégée")
            Label("Le fond de carte simplifié conserve la recherche, les itinéraires et le GPS.",15,c=dim)
            Action("Relancer la carte détaillée",R.drawable.i_refresh_cw,Modifier.fillMaxWidth()){m.reload();m.page=Page.MAP}
            Action("Afficher la carte",R.drawable.i_map,Modifier.fillMaxWidth(),false){m.back()}
            return@Section
        }
        TramItem(m)
        Atmosphere(m)
        Item(R.drawable.i_waves,"Rivières et crues","Hauteurs Vigicrues · 23 scénarios sur la Maine et la Loire"){m.hydro.open()}
        Item(R.drawable.i_box,"Atlas complet","Ouvrages, sols, tramway, façades et inspection du bâti"){openAtlas(m)}
        Item(R.drawable.i_footprints,"Promenade","Explorer la rue depuis le centre de la carte"){m.openWalk(null)}
        Item(R.drawable.i_rotate_ccw,"Au fil du temps","Angers depuis 1900, tramway historique et comparaison"){m.page=Page.EPOQUES}
        Heading("Saisons")
        Row(Modifier.horizontalScroll(rememberScrollState()),horizontalArrangement=Arrangement.spacedBy(6.dp)){
            for((id,title) in mapOf("auto" to "Automatique","printemps" to "Printemps","ete" to "Été","automne" to "Automne","hiver" to "Hiver")){
                Token(title,R.drawable.i_trees,m.season==id){
                    m.season=id;m.prefs.edit().putString("season",id).apply();m.send("saison",id)
                }
            }
        }
        Heading("Couches")
        for((key,name) in layerNames){
            Toggle(name,when(key){
                "photo"->"Couverture locale partielle"
                "bikes"->"Aménagements cyclables connus d’ALM"
                "trams"->"Lignes et rames Irigo"
                "contact"->"Poteaux, consoles et fils de contact"
                "furniture"->"Lampadaires, feux et mobilier"
                "pins"->"Repères de l’atlas sur la carte"
                else->""
            },m.layers[key]==true){on->
                m.layers=m.layers+(key to on)
                if(!on&&key=="trams")m.world.track(null)
                if(on&&key=="roofs")m.layers=m.layers+("buildings" to true)
                if(!on&&key=="buildings")m.layers=m.layers+("roofs" to false)
                m.settings()
            }
        }
        Action("Afficher la carte",R.drawable.i_map,Modifier.fillMaxWidth()){m.back()}
    }
}
@Composable private fun AppearancePicker(m:CarteModel){
    Column(Modifier.fillMaxWidth().clip(round).background(panel).padding(12.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
        Label("Apparence",18,B,mod=Modifier.semantics{heading()})
        BoxWithConstraints(Modifier.fillMaxWidth()){
            val space=maxWidth.value/androidx.compose.ui.platform.LocalDensity.current.fontScale
            val stack=space<246f
            Column(Modifier.fillMaxWidth().selectableGroup(),verticalArrangement=Arrangement.spacedBy(5.dp)){
                Appearance.entries.chunked(if(stack)1 else 3).forEach{modes->
                    Row(horizontalArrangement=Arrangement.spacedBy(4.dp)){
                        for(mode in modes){
                            val active=mode==m.appearance
                            val fg=if(active)onAccent else ink
                            Row(Modifier.weight(1f).heightIn(min=50.dp).clip(medium).background(if(active)emerald else soft)
                                .selectable(active,role=Role.RadioButton){m.chooseAppearance(mode)}.padding(4.dp),
                                verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.Center){
                                if(active&&(stack||space>=308)){
                                    Pic(R.drawable.i_check,16,fg)
                                    Spacer(Modifier.width(3.dp))
                                }
                                Label(mode.title,15,if(active)B else S,fg)
                            }
                        }
                    }
                }
            }
        }
    }
}
@Composable fun Settings(m:CarteModel){
    val ctx=LocalContext.current
    Section("Réglages",m){
        Row(Modifier.padding(6.dp),Arrangement.spacedBy(14.dp),Alignment.CenterVertically){
            Image(androidx.compose.ui.res.painterResource(R.drawable.logo),null,Modifier.size(54.dp))
            Column{Label("Angers Loire Carte",20,B);Label(BuildConfig.VERSION_TITLE+" · "+BuildConfig.VERSION_NAME,14,c=dim)}
        }
        AppearancePicker(m)
        Item(R.drawable.i_book_open,"Rapports de version","Consulter ou télécharger les PDF hors ligne"){m.page=Page.REPORTS}
        Item(R.drawable.i_download,"Cartes hors ligne","Détails et stockage par commune"){m.page=Page.PACKS}
        Heading("Lecture et guidage")
        Toggle("Fort contraste",if(m.basic)"Renforcer les textes" else "Renforcer les textes et la carte",m.high){m.high=it;m.settings()}
        Toggle("Agrandir le texte","En complément des réglages Android",m.big){m.big=it;m.settings()}
        Toggle("Réduire les animations","Déplacements instantanés sur la carte",m.quiet){m.quiet=it;m.settings()}
        Toggle("Instructions vocales","Voix française du téléphone pendant le guidage",m.speech){m.speech=it;m.settings()}
        Heading("Localisation")
        Toggle("Suivi GPS","Activé uniquement avec l’application au premier plan",m.locationOn){
            if(it)m.askLocation() else m.setLocation(false)
        }
        m.fix?.let{fix->Label("Précision estimée du GPS ± ${fix.accuracy.toInt()} m",15,S,emerald)}
        Label("La carte, la recherche et les itinéraires fonctionnent hors ligne. Aucun historique de déplacements n’est enregistré. Vos favoris sont conservés sur ce téléphone.",15,c=dim)
        Heading("Affichage de la carte")
        if(m.laboDisponible){
            Item(R.drawable.i_layers,"Comparer WebGL et Vulkan","IceParc et Ralliement · chronométrage et fidélité des images"){m.lancerBanc()}
        }
        if(m.basic){
            Label("Carte allégée active. La recherche et les itinéraires restent disponibles.",15,c=dim)
            Action("Relancer la carte détaillée",R.drawable.i_refresh_cw,Modifier.fillMaxWidth()){m.reload();m.page=Page.MAP}
        }else{
            Item(R.drawable.i_layers,"Couches et commandes","Relief, bâtiments, rues et transports"){m.page=Page.LAYERS}
            Toggle("Accélération Vulkan","Plan, survol et promenade. En cas de problème graphique, désactivez cette option pour revenir au rendu compatible. La carte sera rechargée.",m.vulkan){
                m.choisirVulkan(it)
            }
            if(m.vulkan && m.gpuStatus.isNotBlank())Label(m.gpuStatus,15,c=dim)
            Item(R.drawable.i_map,"Carte allégée","À privilégier en cas de lenteur. Le choix reste enregistré sur cet appareil."){
                m.basicMode();m.page=Page.MAP
            }
        }
        Frame{
            Heading("Mises à jour")
            Label("Source GitHub · "+BuildConfig.GITHUB_REPO,15,S,dim)
            Label("Android demandera votre accord avant toute installation. Seule une version plus récente avec la même signature sera acceptée.",15,c=dim)
            if(m.updating){
                if(m.updatePercent>0)LinearProgressIndicator(progress={m.updatePercent/100f},modifier=Modifier.fillMaxWidth())
                else LinearProgressIndicator(Modifier.fillMaxWidth())
            }
            if(m.updateInfo.isNotBlank())Label(m.updateInfo,15,S,ink,Modifier.semantics{liveRegion=LiveRegionMode.Polite})
            val file=m.downloaded
            when{
                file!=null->Action("Installer la mise à jour",R.drawable.i_shield_check,Modifier.fillMaxWidth()){
                    if(!ctx.packageManager.canRequestPackageInstalls()){
                        m.updateInfo="Autorisez cette source, puis revenez ici pour installer."
                        openLink(ctx,"package:"+ctx.packageName)
                    }else runCatching{Updater.install(ctx,file)}.onFailure{
                        m.updateInfo=it.message?:"Installation impossible";m.downloaded=null
                    }
                }
                m.release!=null->Action("Télécharger l’APK",R.drawable.i_download,Modifier.fillMaxWidth(),enabled=!m.updating){m.update(true)}
                else->Action("Vérifier sur GitHub",R.drawable.i_refresh_cw,Modifier.fillMaxWidth(),enabled=!m.updating){m.update(false)}
            }
        }
        Item(R.drawable.i_book_open,"Sources et limites","Cartographie, licences, circulation"){m.page=Page.DATA}
    }
}
@Composable fun Data(m:CarteModel){
    val ctx=LocalContext.current
    Section("Sources et limites",m){
        Heading("Fond de carte")
        Label("Atlas illustré V13 d’Angers Loire Métropole. © contributeurs OpenStreetMap · ODbL 1.0. IGN · BD TOPO®, BD ORTHO®, RGE ALTI® et LiDAR HD. Données ouvertes de la métropole et de ses communes. Les volumes, pentes, façades et équipements peuvent être reconstitués.")
        Heading("Déplacements")
        Label("Réseau routier OpenStreetMap du 25 décembre 2026. Hors trafic, fermetures temporaires et aléas. Le tracé se termine sur une voie accessible du modèle, qui peut être éloignée de l’entrée réelle. Le guidage est une aide expérimentale. Le GPS et les itinéraires ne garantissent pas la sécurité ou l’accessibilité d’un passage.")
        Label("Irigo et Angers Loire Métropole · GTFS statique du 10 décembre 2026 · ODbL 1.0. Le suivi utilise les positions publiées par Irigo sur Ara ou la simulation régulée. Météo par Open-Meteo sous CC BY 4.0. Correspondances et temps de marche estimés. Les horaires hors période sont des exemples.")
        Heading("Cours d’eau et crues")
        Label("Source: EC JRC/Google · Global Surface Water 1984–2021. Les couleurs indiquent une présence historique d’eau et la proximité des rives. Elles ne mesurent pas la profondeur. © VIGICRUES, VIGInond et Hub’Eau Hydrométrie, Licence Ouverte 2.0. Les hauteurs aux stations peuvent être retardées. Les zones potentielles ne tiennent pas compte des coupures de routes.")
        Item(R.drawable.i_external_link,"Vigilance et hauteurs officielles","Vigicrues"){openLink(ctx,"https://www.vigicrues.gouv.fr/")}
        Heading("Lieux")
        Label("Base Adresse Nationale, Acceslibre · Licence Ouverte 2.0. Les adresses peuvent être interpolées. Les équipements d’accessibilité ne sont renseignés que lorsqu’ils sont documentés. Les photos et conditions d’accès sont créditées sur les fiches.")
        Label("Pictogrammes Lucide · licences ISC et MIT. Crédits détaillés de la carte dans l’atlas complet.")
        Item(R.drawable.i_external_link,"Licences du fond cartographique","OpenStreetMap"){openLink(ctx,"https://www.openstreetmap.org/copyright")}
        Item(R.drawable.i_external_link,"Météo locale","Données Open-Meteo"){openLink(ctx,"https://open-meteo.com/")}
        Item(R.drawable.i_external_link,"Horaires et perturbations","Irigo"){openLink(ctx,"https://www.irigo.fr/")}
        Item(R.drawable.i_external_link,"Code et versions","GitHub"){openLink(ctx,"https://github.com/"+BuildConfig.GITHUB_REPO)}
    }
}
