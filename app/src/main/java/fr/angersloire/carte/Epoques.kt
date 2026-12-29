package fr.angersloire.carte

import android.graphics.Paint
import androidx.compose.foundation.*
import androidx.compose.foundation.gestures.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.*
import androidx.compose.ui.draw.*
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.drawIntoCanvas
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.*
import androidx.compose.ui.unit.*
import kotlinx.coroutines.*
import kotlin.math.*

private enum class FenetreTemps { LIEUX, ARCHIVES, COMMUNES, RESEAUX, SOURCES, DATES, TRAM, FICHE }

@Composable internal fun Epoques(m:CarteModel){
    val appContext=LocalContext.current
    val app=appContext.applicationContext
    val d=LocalDensity.current.density.toDouble()
    val fonds=remember{FondsTemps(app)}
    val origine=remember{if(m.app.packageName.endsWith(".temps")||m.center==centre)Geo(47.471181,-.551815) else m.center}
    var cam by remember{mutableStateOf(Chambre(origine,18.3,-.24,true))}
    var documents by remember{mutableStateOf(false)}
    var rue by remember{mutableStateOf(false)}
    var statut by remember{mutableStateOf("Chargement 3D…")}
    androidx.activity.compose.BackHandler(rue){rue=false}
    var dates by remember{mutableStateOf(PaireTemps(gauche=1925))}
    var part by rememberSaveable{mutableFloatStateOf(.5f)}
    var droite by rememberSaveable{mutableStateOf(false)}
    var fiche by remember{mutableStateOf<Reperage?>(null)}
    var panneau by remember{mutableStateOf<FenetreTemps?>(null)}
    var marqueurs by rememberSaveable{mutableStateOf(false)}
    var plan by rememberSaveable{mutableStateOf(true)}
    var recharge by remember{mutableIntStateOf(0)}
    var taille by remember{mutableStateOf(IntSize.Zero)}
    var historique by remember{mutableStateOf<PlanBaedeker?>(null)}
    val archives by produceState<List<Reperage>>(emptyList()){
        value=withContext(Dispatchers.IO){lireReperes(app)}
    }
    val visites by produceState<List<VisiteTemps>>(emptyList()){
        value=withContext(Dispatchers.IO){
            app.assets.open("chrono/visites-temps.json").bufferedReader().use{lireVisites(it.readText())}
        }
    }
    val reseaux by produceState<Map<Int,List<Desserte>>>(emptyMap()){
        value=withContext(Dispatchers.IO){
            listOf(1900,1925).associateWith{an->
                app.assets.open("chrono/tram$an.json").bufferedReader().use{lireTram1900(it.readText())}
            }
        }
    }
    val anneesTram=listOf(dates.gauche,dates.droite).filter{(it==1900||it==1925)&&dates.visible(it)}
    var menuTram by rememberSaveable{mutableIntStateOf(1900)}
    val tram=reseaux[menuTram].orEmpty()
    var montrerTram by rememberSaveable{mutableStateOf(true)}
    var animerTram by rememberSaveable{mutableStateOf(!m.quiet)}
    var selection by rememberSaveable{mutableStateOf<Map<Int,String>>(emptyMap())}
    val rails=remember{Traits1900()}
    val traces=remember(reseaux,selection,montrerTram){
        reseaux.mapValues{(an,lignes)->
            lignes.filter{montrerTram&&(selection[an]==null||it.id==selection[an])}
        }
    }
    val g=series.first{it.an==dates.gauche}
    val r=series.first{it.an==dates.droite}
    val bornes=remember(cam,dates,archives){archives.filter{it.couvre(g.an)||dates.comparer&&it.couvre(r.an)}
        .sortedBy{distance(cam.cible,it.point)}}
    val listeG=remember(documents,g,cam,taille,d){if(documents)cam.tuiles(g,taille.width,taille.height,d) else emptyList()}
    val listeD=remember(documents,r,cam,taille,dates.comparer,d){if(documents&&dates.comparer)cam.tuiles(r,taille.width,taille.height,d) else emptyList()}
    LaunchedEffect(documents,listeG,listeD,recharge){
        if(!documents)return@LaunchedEffect
        // Entrelacer les côtés pour que le second ne reste pas vide.
        fonds.charger(buildList{
            repeat(max(listeG.size,listeD.size)){
                listeG.getOrNull(it)?.let(::add);listeD.getOrNull(it)?.let(::add)
            }
        })
    }
    LaunchedEffect(documents,dates.visible(1900),plan){
        historique=if(documents&&dates.visible(1900)&&plan)withContext(Dispatchers.IO){
            runCatching{PlanBaedeker(app)}.getOrNull()
        }else null
    }
    fun ici(p:Geo,niveau:Double=17.6){cam=cam.copy(cible=p,niveau=niveau);panneau=null}
    fun bouger(x:Double=0.0,y:Double=0.0,z:Double=1.0,rot:Double=0.0){
        cam=cam.geste(0.0,0.0,x,y,z,rot,d)
    }
    fun deplacer(est:Double,nord:Double){
        val pas=min(taille.width,taille.height)*.25
        bouger(pas*(-est*cos(cam.angle)-nord*sin(cam.angle)),
            pas*cam.pente*(-est*sin(cam.angle)+nord*cos(cam.angle)))
    }
    fun visiter(site:VisiteTemps){
        dates=site.dates()
        documents=false
        rue=false
        part=.5f
        if(site.an==1900||site.an==1925){
            montrerTram=true
            selection=if(site.tram.isEmpty())selection-site.an else selection+(site.an to site.tram)
        }
        cam=Chambre(site.point,site.zoom,site.angle,true)
        panneau=null
    }
    fun maquette(site:Edifice){
        dates=site.visite(dates)
        documents=false
        cam=Chambre(site.centre,site.zoom,site.angle,true)
        panneau=null
    }
    fun voir(repere:Reperage){
        if(!repere.couvre(g.an)&&!(dates.comparer&&repere.couvre(r.an))){
            val an=series.firstOrNull{repere.couvre(it.an)}?.an
            if(an!=null)dates=dates.changer(an,false)
        }
        ici(repere.point,17.0);fiche=repere;panneau=FenetreTemps.FICHE
    }
    fun boucle(){
        dates=PaireTemps(1900,1925,true)
        cam=Chambre(Geo(47.471181,-.551815),18.6,.82,true)
        documents=false
        rue=false
        part=.5f
        panneau=null
        montrerTram=true
        selection=emptyMap()
    }
    val loupe=remember{Paint(Paint.ANTI_ALIAS_FLAG)}
    val urbain=plan&&dates.visible(1900)&&(historique?.contient(cam.cible)==true || historique!=null&&distance(cam.cible,Geo(47.471181,-.551815))<1080)&&cam.niveau>=13
    BoxWithConstraints(Modifier.fillMaxSize()){
        val compact=maxHeight<430.dp||LocalDensity.current.fontScale>1.45f
        Column(Modifier.fillMaxSize()){
            if(!rue)Row(Modifier.fillMaxWidth().background(panel).padding(horizontal=5.dp),
                verticalAlignment=Alignment.CenterVertically){
                Tool(R.drawable.i_arrow_left,"Retour"){m.back()}
                Label(if(compact)"Époques" else "Voyage dans le temps",18,B,mod=Modifier.weight(1f).semantics{heading()},lines=2)
                Tool(R.drawable.i_search,"Chercher un lieu ou une commune"){panneau=FenetreTemps.LIEUX}
                Tool(R.drawable.i_book_open,"Archives"){panneau=FenetreTemps.ARCHIVES}
                Tool(R.drawable.i_info,"Sources et mode d’emploi"){panneau=FenetreTemps.SOURCES}
            }
            Box(Modifier.fillMaxWidth().weight(1f).background(Color(0xffded8c9)).clipToBounds()
                .onSizeChanged{taille=it}){
                if(!documents)key(recharge){
                    AtlasTemps(m,cam,dates,part,montrerTram,selection,animerTram&&!m.quiet,rue,{statut=it}){centre->
                        if(centre!=null)cam=cam.copy(cible=centre)
                        rue=false
                    }
                }
                if(!rue){
                val presentation=if(dates.comparer)"${g.nom} à gauche, ${r.nom} à droite" else g.nom
                Canvas(Modifier.fillMaxSize().semantics{
                    contentDescription="Carte historique, $presentation"
                    stateDescription="Zoom ${cam.niveau.roundToInt()}. ${if(cam.volumes)"Volumes" else "Plan"}."
                    customActions=listOf(
                        CustomAccessibilityAction("Vers le nord"){deplacer(.0,1.0);true},
                        CustomAccessibilityAction("Vers le sud"){deplacer(.0,-1.0);true},
                        CustomAccessibilityAction("Vers l’est"){deplacer(1.0,.0);true},
                        CustomAccessibilityAction("Vers l’ouest"){deplacer(-1.0,.0);true},
                        CustomAccessibilityAction("Pivoter de 30 degrés"){bouger(rot=PI/6);true})
                }.pointerInput(d){
                    detectTransformGestures{pt,pan,zoom,rotation->
                        cam=cam.geste(pt.x-size.width*.5,pt.y-size.height*.5,pan.x.toDouble(),pan.y.toDouble(),
                            zoom.toDouble(),Math.toRadians(rotation.toDouble()),d)
                    }
                }.pointerInput(d,dates,archives,marqueurs){
                    detectTapGestures(onDoubleTap={pt->
                        cam=cam.geste(pt.x-size.width*.5,pt.y-size.height*.5,0.0,0.0,2.0,0.0,d)
                    },onTap={pt->
                        if(marqueurs&&cam.niveau>=14.5){
                            val an=if(dates.comparer&&pt.x>=part*size.width)dates.droite else dates.gauche
                            val rep=archives.asSequence().filter{it.couvre(an)}.map{
                                val q=cam.versEcran(it.point.projeterAncien(),d)
                                it to hypot(q.x+size.width*.5-pt.x,q.y+size.height*.5-pt.y)
                            }.minByOrNull{it.second}
                            if(rep!=null&&rep.second<24*d)voir(rep.first)
                        }
                    })
                }){
                    drawIntoCanvas{surface->
                        val c=surface.nativeCanvas
                        val coupe=if(dates.comparer)size.width*part else size.width
                        fun cote(an:Int,debut:Float,fin:Float,cases:List<CleAncienne>){
                            c.save();c.clipRect(debut,0f,fin,size.height)
                            if(documents){
                                fonds.dessiner(c,taille,cam,d,cases)
                                if(an==1900&&plan&&cam.niveau>=13)historique?.dessiner(c,taille,cam,d)
                                traces[an]?.takeIf{it.isNotEmpty()}?.let{rails.dessiner(c,taille,cam,d,it)}
                            }
                            if(marqueurs&&cam.niveau>=14.5)for(rep in bornes){
                                if(!rep.couvre(an))continue

                                val pt=cam.versEcran(rep.point.projeterAncien(),d)
                                val x=pt.x.toFloat()+size.width*.5f
                                val y=pt.y.toFloat()+size.height*.5f
                                if(x<debut||x>fin||y<0||y>size.height)continue
                                loupe.color=0xffffffff.toInt();c.drawCircle(x,y,10.dp.toPx(),loupe)
                                loupe.color=0xff843515.toInt();c.drawCircle(x,y,8.dp.toPx(),loupe)
                                loupe.color=0xffffdc99.toInt();c.drawCircle(x,y,3.dp.toPx(),loupe)
                            }
                            c.restore()
                        }
                        cote(g.an,0f,coupe,listeG)
                        if(dates.comparer)cote(r.an,coupe,size.width,listeD)
                    }
                }
                if(documents&&animerTram&&!m.quiet&&cam.niveau>=14&&montrerTram&&anneesTram.isNotEmpty()&&panneau==null&&
                    distance(cam.cible,Geo(47.449,-.535))<13500){
                    for(an in anneesTram)traces[an]?.takeIf{it.isNotEmpty()}?.let{MotricesTemps(an,cam,d,it,dates,part)}
                }
                if(dates.comparer)SeparateurTemps(part,taille.width){part=it}
                Row(Modifier.fillMaxWidth().padding(8.dp),verticalAlignment=Alignment.CenterVertically,
                    horizontalArrangement=Arrangement.spacedBy(4.dp)){
                    fun legende(an:Int)=when{
                        documents -> if(urbain&&an==1900)"1899 · État-major" else null
                        an==0 -> "Carte actuelle"
                        else -> "Reconstitution"
                    }
                    EtiquetteTemps(g,legende(g.an),compact,dates.comparer,Modifier.weight(1f)){
                        droite=false;panneau=FenetreTemps.DATES
                    }
                    if(dates.comparer){
                        Tool(R.drawable.i_arrow_right_left,"Inverser les époques",shadow=true){dates=dates.inverser()}
                        EtiquetteTemps(r,legende(r.an),compact,true,Modifier.weight(1f)){
                            droite=true;panneau=FenetreTemps.DATES
                        }
                    }
                }
                if(!compact)Column(Modifier.align(Alignment.CenterEnd).padding(end=8.dp).shadow(3.dp,round).background(panel,round)){
                    Tool(R.drawable.i_plus,"Zoom avant"){bouger(z=2.0)}
                    Tool(R.drawable.i_minus,"Zoom arrière"){bouger(z=.5)}
                    Box(Modifier.rotate(Math.toDegrees(cam.angle).toFloat())){
                        Tool(R.drawable.i_compass,"Orienter au nord"){cam=cam.copy(angle=0.0)}
                    }
                }
                Row(Modifier.align(Alignment.BottomStart).fillMaxWidth().padding(8.dp),
                    horizontalArrangement=Arrangement.spacedBy(6.dp),verticalAlignment=Alignment.CenterVertically){
                    val etat=fonds.etat
                    val bilan=when{
                        !documents -> statut.ifEmpty{if(cam.niveau<15.5)"Zoomer pour le bâti" else "IGN · OSM · BDNB"}
                        etat.termine&&etat.charge<etat.total -> "Aperçu · Réessayer"
                        else -> "© IGN"
                    }
                    Column(Modifier.weight(1f).wrapContentWidth(Alignment.Start).clip(medium).background(panel.copy(alpha=.96f))
                        .clickable{if(!documents&&statut=="Réessayer"){statut="Chargement 3D…";recharge++}else if(documents&&etat.charge<etat.total)recharge++ else panneau=FenetreTemps.SOURCES}
                        .padding(horizontal=10.dp,vertical=6.dp)){
                        Label(bilan,13,B,lines=1)
                        if(if(documents)!etat.termine else statut.startsWith("Chargement"))LinearProgressIndicator(Modifier.width(90.dp),color=emerald,trackColor=soft)
                    }
                    if(compact){
                        Tool(R.drawable.i_plus,"Zoom avant",shadow=true){bouger(z=2.0)}
                        Tool(R.drawable.i_minus,"Zoom arrière",shadow=true){bouger(z=.5)}
                    }
                    Tool(R.drawable.i_crosshair,"Recentrer sur la carte de départ",shadow=true){cam=cam.copy(cible=origine,niveau=18.3)}
                    if(!documents)Box(Modifier.shadow(4.dp,CircleShape).background(panel,CircleShape).size(48.dp)
                        .clickable(role=Role.Button){
                            cam=cam.copy(volumes=!cam.volumes)
                        }.semantics{contentDescription=if(cam.volumes)"Passer en 2D" else "Passer en 3D"},
                        contentAlignment=Alignment.Center){Label(if(cam.volumes)"2D" else "3D",17,B,emerald)}
                }
            }
            }
            if(!rue)Column(Modifier.fillMaxWidth().background(panel).padding(vertical=4.dp)){
                if(!compact&&!dates.comparer){
                    val liste=rememberScrollState()
                    LaunchedEffect(g.an){liste.scrollTo((series.indexOf(g)*70*d-100*d).toInt().coerceAtLeast(0))}
                    Row(Modifier.horizontalScroll(liste).padding(horizontal=8.dp),horizontalArrangement=Arrangement.spacedBy(5.dp)){
                        for(e in series){
                            val actuel=e.an==g.an
                            Box(Modifier.heightIn(min=48.dp).clip(CircleShape).background(if(actuel)emerald else soft)
                                .clickable(role=Role.Button){dates=dates.changer(e.an,false)}.semantics{selected=actuel}
                                .padding(horizontal=15.dp,vertical=9.dp),contentAlignment=Alignment.Center){
                                Label(e.nom,16,B,if(actuel)onAccent else ink)
                            }
                        }
                    }
                }
                Row(Modifier.horizontalScroll(rememberScrollState()).padding(horizontal=8.dp,vertical=3.dp),
                    horizontalArrangement=Arrangement.spacedBy(6.dp)){
                    Token(if(dates.comparer)"Vue simple" else "Comparer",R.drawable.i_arrow_right_left,dates.comparer){
                        dates=dates.copy(comparer=!dates.comparer)
                    }
                    if(!documents)Token(if(dates.comparer)"Balade · ${g.nom}" else "Balade",R.drawable.i_footprints){
                        if(statut.isEmpty())rue=true else if(statut=="Réessayer"){statut="Chargement 3D…";recharge++}
                    }
                    for(an in anneesTram)Token(if(montrerTram&&selection[an]!=null)"$an · ${selection[an]}" else "Tram $an",
                        R.drawable.i_train_front,montrerTram){menuTram=an;panneau=FenetreTemps.TRAM}
                    Token(if(documents)"Ville 3D" else "Plans IGN",R.drawable.i_map,documents){
                        documents=!documents
                        cam=cam.copy(volumes=!documents)
                        if(!documents)statut="Chargement 3D…"
                    }
                    Tool(R.drawable.i_map_pin,"Localiser ce point sur la carte actuelle"){m.mark(m.dropped(cam.cible))}
                    if(compact)Tool(R.drawable.i_compass,"Orienter au nord"){cam=cam.copy(angle=0.0)}
                    Tool(R.drawable.i_refresh_cw,"Recharger la carte"){recharge++}
                }
            }
        }
        if(panneau!=null)PanneauTemps(when(panneau){
            FenetreTemps.TRAM -> "Tramway de $menuTram"
            FenetreTemps.COMMUNES -> "Les 29 communes"
            FenetreTemps.RESEAUX -> "Trains et tramways"
            FenetreTemps.ARCHIVES -> "Archives et visites"
            FenetreTemps.SOURCES -> "Sources et gestes"
            FenetreTemps.LIEUX -> "Où aller ?"
            FenetreTemps.DATES -> if(!dates.comparer)"Choisir une époque" else if(droite)"Époque de droite" else "Époque de gauche"
            else -> "Mémoire du lieu"
        },{panneau=null}){
            when(panneau){
                FenetreTemps.DATES -> series.forEach{e->
                    val selection=e.an==if(droite)r.an else g.an
                    Item(if(selection)R.drawable.i_check else R.drawable.i_calendar_days,
                        if(e.an==0)"Vue récente" else e.nom,if(documents)e.periode else if(e.an==0)"Atlas actuel" else "Reconstitution · "+e.periode){
                        dates=dates.changer(e.an,droite);panneau=null
                    }
                }
                FenetreTemps.TRAM -> if(tram.isNotEmpty()){
                    Item(R.drawable.i_arrow_right_left,"La boucle du Ralliement","Comparer les voies de 1900 et de 1925"){boucle()}
                    MenuTramTemps(menuTram,tram,montrerTram,selection[menuTram],animerTram,m.quiet,{montrerTram=it},{animerTram=it}){id->
                        montrerTram=true
                        val ligne=id?.takeUnless{it=="centre"}
                        selection=if(ligne==null)selection-menuTram else selection+(menuTram to ligne)
                        val choix=tram.filter{ligne==null||it.id==ligne}
                        cam=if(id=="centre")Chambre(Geo(47.471181,-.551815),18.3,-.24,!documents)
                            else cadrer1900(choix,taille.width/d,taille.height/d).copy(volumes=!documents)
                        panneau=null
                    }
                } else Label("Chargement du réseau…")
                FenetreTemps.LIEUX -> LieuxTemps(m,cam.cible){ici(it)}
                FenetreTemps.SOURCES -> SourcesTemps(cam.cible,dates,plan,{plan=it},marqueurs,{marqueurs=it})
                FenetreTemps.COMMUNES -> VisitesCommunes(visites,::visiter)
                FenetreTemps.RESEAUX -> VisitesReseaux(visites,dates.gauche,::visiter)
                FenetreTemps.ARCHIVES -> {
                    Item(R.drawable.i_arrow_right_left,"La boucle du Ralliement","Comparer les deux villes en 1900 et 1925"){boucle()}
                    Item(R.drawable.i_box,"Les 29 communes","Comparer le bâti, les routes et le relief"){panneau=FenetreTemps.COMMUNES}
                    Item(R.drawable.i_train_front,"Trains et tramways","Explorer les lignes de 1900 à 2010"){panneau=FenetreTemps.RESEAUX}
                    Heading("Sites historiques en 3D")
                    Label("Touchez un lieu pour le visiter. Les dates indiquent la période de restitution. Les hauteurs et les matériaux sont en partie estimés.",15,c=dim)
                    for(site in Edifice.entries){
                        when(site){
                            Edifice.HALLES -> Heading("Angers · centre et faubourgs")
                            Edifice.A11_EST -> Heading("Relief · avant et après les travaux")
                            Edifice.AVRILLE -> Heading("Avrillé · aviation")
                            Edifice.FRESNAIS25 -> Heading("Trélazé · ardoisières")
                            else -> Unit
                        }
                        val an=site.epoque(dates)
                        val action=site.apres?.let{"Comparer $an et $it"}?:"Ouvrir en $an · ${site.debut}–${site.fin}"
                        Item(R.drawable.i_box,site.lieu,action){
                            maquette(site)
                        }
                    }
                    Heading("Notices des archives")
                    Label("Les pastilles brunes apparaissent en zoomant. Choisir un autre lieu peut changer l’époque.",15,c=dim)
                    val tous=bornes+archives.filterNot{it in bornes}.sortedBy{distance(it.point,cam.cible)}
                    if(tous.isEmpty())Label("Aucune notice disponible.")
                    for(rep in tous)Item(R.drawable.i_landmark,rep.nom,
                        "${rep.periode} · ${metres(distance(rep.point,cam.cible))}"){voir(rep)}
                }
                FenetreTemps.FICHE -> fiche?.let{rep->
                    Heading(rep.nom)
                    Label("${rep.periode}",16,B,emerald)
                    Label(rep.texte)
                    Label(rep.source,14,c=dim)
                    Edifice.entries.find{it.lieu==rep.nom}?.let{site->
                        Action("Voir la maquette 3D",R.drawable.i_box,Modifier.fillMaxWidth()){
                            maquette(site)
                        }
                    }
                    Action("Consulter la source",R.drawable.i_external_link,Modifier.fillMaxWidth()){openLink(appContext,rep.url)}
                    Action("Comparer ici",R.drawable.i_arrow_right_left,Modifier.fillMaxWidth(),false){
                        dates=dates.copy(comparer=true);panneau=null
                    }
                }
                else -> Unit
            }
        }
    }
}

@Composable private fun EtiquetteTemps(epoque:Epoque,precision:String?,compact:Boolean,duo:Boolean,
                                      mod:Modifier,choisir:()->Unit){
    Row(mod.shadow(4.dp,medium).background(panel,medium).clip(medium).heightIn(min=48.dp)
        .clickable(role=Role.Button,onClick=choisir).padding(horizontal=9.dp,vertical=6.dp),
        verticalAlignment=Alignment.CenterVertically){
        Column(Modifier.weight(1f)){
            Label(if(epoque.an==0)"Vue récente" else epoque.nom,if(duo)16 else 18,B,emerald,lines=2)
            if(!compact)Label(precision?:epoque.periode,13,S,dim,lines=2)
        }
        Pic(R.drawable.i_chevron_down,17)
    }
}

@Composable private fun BoxScope.SeparateurTemps(part:Float,largeur:Int,placer:(Float)->Unit){
    val densite=LocalDensity.current
    val centre=(largeur*part).roundToInt()
    val centreActuel=rememberUpdatedState(part)
    Box(Modifier.offset{IntOffset(centre-with(densite){24.dp.roundToPx()},0)}.width(48.dp).fillMaxHeight()
        .semantics{
            contentDescription="Part de la vue de gauche"
            progressBarRangeInfo=ProgressBarRangeInfo(part,.08f.. .92f)
            setProgress{placer(it.coerceIn(.08f,.92f));true}
        }.pointerInput(largeur){
            var valeur=0f
            detectDragGestures(onDragStart={valeur=centreActuel.value}){change,move->
                change.consume()
                valeur=(valeur+move.x/largeur.coerceAtLeast(1)).coerceIn(.08f,.92f)
                if(largeur>0)placer(valeur)
            }
        },contentAlignment=Alignment.Center){
        Box(Modifier.fillMaxHeight().width(4.dp).background(Color.White))
        Box(Modifier.fillMaxHeight().width(2.dp).background(emerald))
        Box(Modifier.size(44.dp).shadow(4.dp,CircleShape).background(emerald,CircleShape)
            .border(2.dp,Color.White,CircleShape),contentAlignment=Alignment.Center){Pic(R.drawable.i_arrow_right_left,22,onAccent)}
    }
}
