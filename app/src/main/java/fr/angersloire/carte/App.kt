package fr.angersloire.carte

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.selection.*
import androidx.compose.foundation.shape.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.*
import androidx.compose.ui.draw.*
import androidx.compose.ui.graphics.*
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalAccessibilityManager
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.*
import androidx.compose.ui.unit.*
import kotlinx.coroutines.delay
import kotlin.math.roundToInt

data class Tab(val page:Page,val name:String,val icon:Int)
val tabs=listOf(Tab(Page.MAP,"Carte",R.drawable.i_map),Tab(Page.EXPLORE,"Explorer",R.drawable.i_compass),
    Tab(Page.ROUTE,"Trajet",R.drawable.i_route),Tab(Page.SAVED,"Favoris",R.drawable.i_bookmark))
@Composable fun App(m:CarteModel,background:(@Composable ()->Unit)?=null){
    val downloadReport=rememberReportDownload(m)
    if(background==null && m.bancId==null){ObserveHydro(m);ObserveIrigo(m)}
    val density=LocalDensity.current
    val night=when(m.appearance){
        Appearance.SYSTEM->isSystemInDarkTheme()
        Appearance.LIGHT->false
        Appearance.DARK->true
    }
    val view=androidx.compose.ui.platform.LocalView.current
    LaunchedEffect(view,night){
        (view.context as? android.app.Activity)?.let{activity->
            androidx.core.view.WindowCompat.getInsetsController(activity.window,view).apply{
                isAppearanceLightStatusBars=!night
                isAppearanceLightNavigationBars=!night
            }
        }
        m.dark=night
    }
    LaunchedEffect(m.dark,m.mapReady,m.mapVersion){
        if(m.mapReady&&!m.basic){m.send("settings",listOf(m.quiet,m.high,m.layers,m.dark));m.world.ambiance()}
    }
    val palette=if(night){if(m.high)midnightStrong else midnight}else if(m.high)strong else regular
    CompositionLocalProvider(LocalPalette provides palette,
        LocalDensity provides Density(density.density,density.fontScale*(if(m.big)1.22f else 1f))){
        val scheme=if(night)darkColorScheme() else lightColorScheme()
        MaterialTheme(colorScheme=scheme.copy(primary=emerald,onPrimary=onAccent,background=paper,surface=panel,
            surfaceContainer=panel,surfaceContainerHigh=panel,surfaceContainerLow=panel,surfaceContainerHighest=soft,
            surfaceContainerLowest=paper,surfaceTint=emerald,secondary=emerald,onSecondary=onAccent,
            secondaryContainer=mist,onSecondaryContainer=ink,outline=dim,outlineVariant=soft,
            onBackground=ink,onSurface=ink,onSurfaceVariant=dim,surfaceVariant=soft,primaryContainer=mist,onPrimaryContainer=ink,error=rust)){
            if(m.bancId!=null){
                BancGraphique(m,m.bancId!!)
                return@MaterialTheme
            }
            BackHandler(!BuildConfig.CAPTURES && m.retour()!=ApplicationNative.NONE){m.back()}
            var focus by remember(m.page,m.pin,m.journey,m.picking,m.mapVersion){mutableStateOf(false)}
            BackHandler(focus){focus=false}
            val panels=m.panneaux(focus)
            Box(Modifier.fillMaxSize().background(paper).windowInsetsPadding(WindowInsets.safeDrawing).imePadding()){
                Column(Modifier.fillMaxSize()) {
                    if(panels and ApplicationNative.BANDEAU!=0)Row(Modifier.fillMaxWidth().padding(5.dp),verticalAlignment=Alignment.CenterVertically){
                        Tool(R.drawable.i_arrow_left,"Quitter le mode complet"){m.back()}
                        Label("Atlas complet",18,B,mod=Modifier.padding(start=10.dp))
                    }
                    val main=m.page==Page.MAP
                    if(main){WaterBar(m);BusBar(m)}
                    Box(Modifier.weight(1f).fillMaxWidth()){
                        if(background!=null)background()
                        else if(m.page!=Page.EPOQUES) AtlasView(m,Modifier.fillMaxSize().then(if(main)Modifier else Modifier.alpha(0f).clearAndSetSemantics{}))
                        if(main){
                            if(panels and ApplicationNative.OUTILS!=0) MapTools(m,focus){focus=!focus}
                        }else Box(Modifier.fillMaxSize().background(paper),contentAlignment=Alignment.TopCenter){
                            Box(Modifier.then(if(m.page==Page.EPOQUES)Modifier else Modifier.widthIn(max=760.dp)).fillMaxSize()){
                            when(m.page){
                                Page.FIND -> Find(m)
                                Page.EXPLORE -> Explore(m)
                                Page.BUILDINGS -> Buildings(m)
                                Page.PLACE -> Detail(m)
                                Page.SAVED -> Saved(m)
                                Page.ROUTE -> Planner(m)
                                Page.STEPS -> Steps(m)
                                Page.LAYERS -> Layers(m)
                                Page.HYDRO -> HydroBoard(m)
                                Page.SETTINGS -> Settings(m)
                                Page.DATA -> Data(m)
                                Page.TRAMWAY -> Mobilites(m)
                                Page.ANJOU -> Anjou(m)
                                Page.AGENDA -> Agenda(m)
                                Page.EPOQUES -> Epoques(m)
                                Page.INTERIEUR -> Interieurs(m)
                                Page.PACKS -> PackScreen(m)
                                Page.REPORTS -> Reports(m,downloadReport)
                                else -> Unit
                            }
                            }
                        }
                    }
                    if(panels and ApplicationNative.ETAPES!=0)m.journey?.let{path->
                        Box(Modifier.fillMaxWidth().heightIn(max=(androidx.compose.ui.platform.LocalConfiguration.current.screenHeightDp*.42f).dp),contentAlignment=Alignment.Center){
                            Box(Modifier.widthIn(max=670.dp)){TripPanel(m,path)}
                        }
                    }
                    if(panels and ApplicationNative.ONGLETS!=0)
                        BottomBar(m,panels and ApplicationNative.MODES!=0)
                }
                m.notice?.let{message->
                    val timeout=LocalAccessibilityManager.current?.calculateRecommendedTimeoutMillis(
                        5400L,containsIcons=true,containsText=true,containsControls=true)?:5400L
                    LaunchedEffect(message){delay(timeout);if(message==m.notice)m.notice=null}
                    Row(Modifier.align(if(m.journey!=null)Alignment.TopCenter else Alignment.BottomCenter).padding(14.dp).widthIn(max=530.dp)
                        .clip(medium).background(ink).padding(start=15.dp,end=6.dp,top=6.dp,bottom=6.dp)
                        .semantics{liveRegion=LiveRegionMode.Polite},verticalAlignment=Alignment.CenterVertically){
                        Label(message,16,S,panel,Modifier.weight(1f))
                        Tool(R.drawable.i_x,"Fermer le message"){m.notice=null}
                    }
                }
            }
        }
    }
}
/** Les raccourcis restent au pouce et ne recouvrent jamais les attributions. */
@Composable private fun BottomBar(m:CarteModel,search:Boolean){
    fun select(page:Page){
        if(page==Page.ROUTE&&m.origin==null)m.origin=m.fix?.let{Stopover("Ma position",it.point)}
        m.page=page
    }
    val shape=RoundedCornerShape(topStart=20.dp,topEnd=20.dp)
    BoxWithConstraints(Modifier.fillMaxWidth().background(paper)
        .shadow(8.dp,shape).background(panel,shape),contentAlignment=Alignment.Center){
        val layout=ApplicationNative.disposition(maxWidth.value,maxHeight.value,
            androidx.compose.ui.platform.LocalConfiguration.current.screenHeightDp,LocalDensity.current.fontScale,0)
        val short=layout and ApplicationNative.COURT!=0
        val columns=if(layout and ApplicationNative.DEUX_COLONNES!=0)2 else 4
        val iconsOnly=layout and ApplicationNative.ICONES_SEULES!=0
        val icons=layout and ApplicationNative.ICONES!=0
        Column(Modifier.widthIn(max=710.dp).fillMaxWidth().padding(horizontal=8.dp,vertical=if(short)2.dp else 6.dp)){
            if(search&&!short){
                Box(Modifier.fillMaxWidth().padding(bottom=6.dp),contentAlignment=Alignment.Center){MapModes(m)}
                HorizontalDivider(color=soft)
                Spacer(Modifier.height(4.dp))
            }
            for(line in tabs.chunked(columns)){
                Row(Modifier.fillMaxWidth().selectableGroup(),horizontalArrangement=Arrangement.spacedBy(3.dp)){
                    for(tab in line){
                        val selected=m.page==tab.page
                        Column(Modifier.weight(1f).heightIn(min=48.dp).clip(medium)
                            .background(if(selected&&!icons)mist else panel)
                            .selectable(selected,role=Role.Tab){select(tab.page)}.padding(vertical=if(icons)3.dp else 2.dp),
                            horizontalAlignment=Alignment.CenterHorizontally,verticalArrangement=Arrangement.Center){
                            if(icons||iconsOnly)Box(Modifier.size(58.dp,30.dp).clip(CircleShape)
                                .background(if(selected)mist else panel),contentAlignment=Alignment.Center){
                                Pic(tab.icon,22,if(selected)emerald else dim,if(iconsOnly)tab.name else null)
                            }
                            if(!iconsOnly)Label(tab.name,14,if(selected)B else S,if(selected)emerald else dim)
                        }
                    }
                }
            }
        }
    }
}

/** L'atlas garde la même vue et le même point de vue lors du changement de commandes. */
fun openAtlas(m:CarteModel)=m.fullAtlas()

@Composable private fun MapTools(m:CarteModel,focus:Boolean,toggleFocus:()->Unit){
    if(!m.mapReady){
        LoadingMap(m)
        return
    }
    if(focus){
        Box(Modifier.padding(12.dp)){
            Tool(R.drawable.i_x,"Quitter le plein écran",shadow=true,click=toggleFocus)
        }
        return
    }
    var communes by remember{mutableStateOf(false)}
    if(communes)CommunePicker(m){communes=false}
    BoxWithConstraints(Modifier.fillMaxSize(),contentAlignment=Alignment.TopCenter){
        val pin=m.pin
        val picking=m.picking
        val regular=m.journey==null&&picking==null&&pin==null
        val height=maxHeight
        val city=m.city.ifBlank{"Communes"}
        val layout=ApplicationNative.disposition(maxWidth.value,height.value,
            androidx.compose.ui.platform.LocalConfiguration.current.screenHeightDp,LocalDensity.current.fontScale,city.length)
        val short=layout and ApplicationNative.COURT!=0
        val landscape=layout and ApplicationNative.PAYSAGE!=0
        val availableCityWidth=(maxWidth-180.dp).coerceAtLeast(48.dp)
        Column(Modifier.widthIn(max=860.dp).fillMaxSize().padding(top=if(landscape)4.dp else 12.dp,bottom=22.dp),
            horizontalAlignment=Alignment.CenterHorizontally){
            if(regular&&m.world.selected!=null)Tracking(m,m.world.selected!!)
            else if(regular){
                if(!short)Box(Modifier.widthIn(max=620.dp).padding(horizontal=12.dp).padding(bottom=8.dp)){SearchPill(m,true)}
                Row(Modifier.fillMaxWidth().padding(horizontal=12.dp),Arrangement.spacedBy(7.dp),Alignment.CenterVertically){
                    val label=when{
                        layout and ApplicationNative.VILLE_MASQUEE!=0 -> ""
                        layout and ApplicationNative.VILLE_COURTE!=0 -> "Communes"
                        else -> city
                    }
                    MapChip(label,"Choisir une commune · $city",R.drawable.i_map_pin,
                        Modifier.widthIn(max=availableCityWidth),chevron=label.isNotEmpty()){communes=true}
                    val weather=m.world.weather?.takeIf{it.city==m.world.city&&m.world.weatherOn}
                    if(short)Box(Modifier.weight(1f)){SearchPill(m,true)}
                    else{
                        if(!m.basic&&weather!=null&&layout and ApplicationNative.METEO!=0)
                            MapChip("${weather.temperature.roundToInt()}°","Météo à ${weather.city} · ${weather.label}, ${weather.temperature.roundToInt()} degrés",0){m.page=Page.LAYERS}
                        Spacer(Modifier.weight(1f))
                    }
                    Rotation(m)
                }
            }else if((picking!=null||pin!=null)&&height>=290.dp)ViewControls(m,null)
            if(regular){
                BoxWithConstraints(Modifier.weight(1f).fillMaxWidth().padding(horizontal=12.dp,vertical=8.dp)){
                    val columnHeight=maxHeight
                    val horizontal=columnHeight<164.dp
                    val tools:@Composable ()->Unit={
                        Tool(R.drawable.i_layers,"Couches et commandes"){m.page=Page.LAYERS}
                        if(columnHeight>=305.dp&&maxWidth>=306.dp){
                            HorizontalDivider(Modifier.width(32.dp),color=soft)
                            Tool(R.drawable.i_plus,"Zoom avant"){m.send("zoom",1.72)}
                            Tool(R.drawable.i_minus,"Zoom arrière"){m.send("zoom",.58)}
                            HorizontalDivider(Modifier.width(32.dp),color=soft)
                        }
                        Perspective(m)
                        if(horizontal||columnHeight<214.dp)Position(m,false)
                    }
                    if(horizontal){
                        Row(Modifier.align(Alignment.BottomEnd).clip(medium).background(panel)){tools()}
                    }else Column(Modifier.align(Alignment.BottomEnd),verticalArrangement=Arrangement.spacedBy(10.dp)){
                        Column(Modifier.shadow(4.dp,round).clip(round).background(panel),
                            horizontalAlignment=Alignment.CenterHorizontally){tools()}
                        if(columnHeight>=214.dp)Position(m,true)
                    }
                    Box(Modifier.align(Alignment.BottomStart)){
                        Tool(R.drawable.i_scan_line,"Plein écran",shadow=true,click=toggleFocus)
                    }
                }
                if(short||m.world.selected!=null)MapModes(m)
            }else{
                Spacer(Modifier.weight(1f))
                when{
                    picking!=null->PickCard(m,picking,height*.63f)
                    pin!=null&&m.journey==null->PinCard(m,pin,height*.56f)
                    else->ViewControls(m,null)
                }
            }
        }
    }
}

@Composable private fun MapChip(text:String,description:String,icon:Int,mod:Modifier=Modifier,
    filled:Boolean=false,chevron:Boolean=false,docked:Boolean=false,click:()->Unit){
    val fg=if(filled)onAccent else ink
    val hasText=text.isNotEmpty()
    val gap=if(!hasText)0.dp else if(docked)5.dp else 10.dp
    Row(mod.sizeIn(minWidth=48.dp,minHeight=48.dp).then(if(docked)Modifier else Modifier.shadow(4.dp,CircleShape)).clip(CircleShape)
        .background(if(filled)emerald else if(docked)soft else panel).clickable(role=Role.Button,onClick=click)
        .clearAndSetSemantics{role=Role.Button;contentDescription=description;onClick{click();true}}
        .padding(horizontal=gap,vertical=4.dp),verticalAlignment=Alignment.CenterVertically,
        horizontalArrangement=Arrangement.Center){
        if(icon!=0)Pic(icon,21,if(filled)onAccent else emerald)
        if(hasText){
            if(icon!=0)Spacer(Modifier.width(6.dp))
            Label(text,15,B,fg,Modifier.weight(1f,fill=false))
        }
        if(chevron)Pic(R.drawable.i_chevron_down,17,fg)
    }
}

@Composable private fun MapModes(m:CarteModel){
    BoxWithConstraints(Modifier.widthIn(max=510.dp).fillMaxWidth().padding(horizontal=3.dp)){
        val ratio=maxWidth.value/LocalDensity.current.fontScale
        if(m.basic){
            MapChip(if(ratio<143)"Relancer" else "Carte détaillée","Relancer la carte détaillée",
                R.drawable.i_refresh_cw,Modifier.fillMaxWidth()){m.reload()}
        }else{
            val iconsOnly=ratio<224f
            val wide=ratio>=323f
            Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.spacedBy(7.dp)){
                MapChip(if(iconsOnly)"" else if(ratio>=397)"Promenade" else "Balade","Promenade",
                    if(wide||iconsOnly)R.drawable.i_footprints else 0,Modifier.weight(1.25f),filled=true,docked=true){m.openWalk(null)}
                MapChip(if(iconsOnly)"" else "Atlas","Atlas complet",if(wide||iconsOnly)R.drawable.i_box else 0,
                    Modifier.weight(1f),docked=true){openAtlas(m)}
                MapChip(if(iconsOnly)"" else "Irigo","Irigo",if(wide||iconsOnly)R.drawable.i_train_front else 0,
                    Modifier.weight(1f),docked=true){m.world.showCars()}
            }
        }
    }
}
@Composable private fun Rotation(m:CarteModel){
    Row(Modifier.shadow(4.dp,round).clip(round).background(panel),verticalAlignment=Alignment.CenterVertically){
        Tool(R.drawable.i_rotate_ccw,"Tourner à gauche de 30 degrés"){m.follow=false;m.turn(-30.0)}
        Compass(m)
        Box(Modifier.graphicsLayer{scaleX=-1f}){
            Tool(R.drawable.i_rotate_ccw,"Tourner à droite de 30 degrés"){m.follow=false;m.turn(30.0)}
        }
    }
}
@Composable private fun Position(m:CarteModel,shadow:Boolean){
    Tool(R.drawable.i_locate_fixed,if(m.follow)"Suspendre le centrage" else "Ma position",m.follow,shadow){
        if(m.follow)m.follow=false else m.locate()
    }
}
@Composable private fun Perspective(m:CarteModel){
    val perspective=if(m.tilt)"2D" else "3D"
    Box(Modifier.size(48.dp).clip(medium).background(panel)
        .clickable(role=Role.Button){m.send("tilt",!m.tilt)}.clearAndSetSemantics{
            role=Role.Button;contentDescription="Passer en $perspective"
            onClick{m.send("tilt",!m.tilt);true}
        },contentAlignment=Alignment.Center){
        Label(perspective,if(LocalDensity.current.fontScale>1.75f)12 else 17,B,emerald)
    }
}
@Composable private fun ViewControls(m:CarteModel,toggleFocus:(()->Unit)?){
    Row(Modifier.fillMaxWidth().padding(horizontal=10.dp),verticalAlignment=Alignment.CenterVertically,
        horizontalArrangement=Arrangement.spacedBy(6.dp)){
        Rotation(m)
        Spacer(Modifier.weight(1f))
        if(toggleFocus!=null)Tool(R.drawable.i_scan_line,"Plein écran",shadow=true,click=toggleFocus)
        Perspective(m)
        Position(m,true)
    }
}

@Composable private fun Compass(m:CarteModel){
    val degrees=Math.toDegrees(m.angle).toFloat()
    val north=rust
    val south=ink
    val rim=soft
    Box(Modifier.size(48.dp).clip(CircleShape).clickable(role=Role.Button){m.follow=false;m.send("north")}
        .semantics{contentDescription="Orienter au nord";stateDescription="Nord à ${degrees.roundToInt().mod(360)} degrés"},
        contentAlignment=Alignment.Center){
        Canvas(Modifier.size(33.dp).rotate(degrees)){
            drawCircle(rim)
            val w=size.width
            fun needle(tip:Float)=Path().apply{
                moveTo(w/2,tip);lineTo(w*.68f,w/2);lineTo(w*.32f,w/2);close()
            }
            drawPath(needle(w*.04f),north)
            drawPath(needle(w*.96f),south)
            drawCircle(Color.White,w*.061f)
        }
    }
}

@Composable private fun LoadingMap(m:CarteModel){
    Box(Modifier.fillMaxSize().background(paper),contentAlignment=Alignment.Center){
        Column(Modifier.widthIn(max=455.dp).padding(15.dp).clip(round).background(panel)
            .verticalScroll(rememberScrollState()).padding(18.dp),horizontalAlignment=Alignment.CenterHorizontally,
            verticalArrangement=Arrangement.spacedBy(12.dp)){
            Image(painterResource(R.drawable.logo),null,Modifier.size(58.dp))
            Heading("Angers Loire Carte")
            if(m.mapFailed){
                Label("Vérifiez qu’Android System WebView ou Chrome est à jour et activé.",15)
                Action("Recharger la carte",R.drawable.i_refresh_cw,Modifier.fillMaxWidth()){m.reload()}
            }else{
                CircularProgressIndicator(Modifier.size(26.dp))
                Label(if(m.basic)"Ouverture de la carte allégée…" else "Ouverture de l’atlas…",15,c=dim,
                    mod=Modifier.semantics{liveRegion=LiveRegionMode.Polite})
            }
            if(!m.basic)Action("Carte allégée",R.drawable.i_map,Modifier.fillMaxWidth(),false){m.basicMode()}
            if(m.mapFailed)Action("Réglages",R.drawable.i_settings_2,Modifier.fillMaxWidth(),false){m.page=Page.SETTINGS}
        }
    }
}

@Composable private fun PickCard(m:CarteModel,kind:Target,height:Dp){
    Column(Modifier.widthIn(max=510.dp).padding(horizontal=12.dp).shadow(6.dp,round).background(panel,round)
        .heightIn(max=height).verticalScroll(rememberScrollState()).padding(12.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
        Row(verticalAlignment=Alignment.CenterVertically){
            Label(if(kind==Target.ORIGIN)"Touchez le point de départ" else "Touchez la destination",17,B,mod=Modifier.weight(1f))
            Tool(R.drawable.i_x,"Annuler"){m.back()}
        }
        Action("Utiliser le centre",R.drawable.i_crosshair,Modifier.fillMaxWidth()){
            m.station(Stopover(coordinates(m.center),m.center),kind)}
    }
}

@Composable private fun PinCard(m:CarteModel,p:Place,height:Dp){
    Column(Modifier.widthIn(max=550.dp).padding(horizontal=12.dp).heightIn(max=height)
        .shadow(8.dp,round).background(panel,round).verticalScroll(rememberScrollState()).padding(12.dp),
        verticalArrangement=Arrangement.spacedBy(9.dp)){
        Row(verticalAlignment=Alignment.CenterVertically){
            Row(Modifier.weight(1f).heightIn(min=52.dp).clickable(role=Role.Button){m.details(p)},
                Arrangement.spacedBy(10.dp),Alignment.CenterVertically){
                if(LocalDensity.current.fontScale<1.4f)Photo(p,Modifier.size(52.dp))
                Column(Modifier.weight(1f)){Label(p.name,18,B);Label(p.address.ifEmpty{p.category},14,c=dim)}
            }
            Tool(R.drawable.i_x,"Fermer le lieu"){m.clearPin()}
        }
        ActionPair({mod->Action("Fiche",R.drawable.i_info,mod,false){m.details(p)}},
            {mod->Action("Trajet",R.drawable.i_route,mod){m.plan(p)}})
    }
}
