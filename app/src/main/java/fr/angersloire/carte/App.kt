package fr.angersloire.carte

import androidx.activity.compose.BackHandler
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.shape.CircleShape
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
    val density=LocalDensity.current
    CompositionLocalProvider(LocalPalette provides if(m.high)strong else regular,
        LocalDensity provides Density(density.density,density.fontScale*(if(m.big)1.22f else 1f))){
        MaterialTheme(colorScheme=lightColorScheme(primary=emerald,onPrimary=white,background=paper,surface=white,
            onBackground=ink,onSurface=ink,onSurfaceVariant=dim,surfaceVariant=soft,primaryContainer=mist,onPrimaryContainer=ink,error=rust)){
            BackHandler(m.world.selected!=null||m.page!=Page.MAP||m.pin!=null||m.journey!=null||m.walk||m.classic||m.picking!=null){m.back()}
            var focus by remember(m.page,m.pin,m.journey,m.picking,m.mapVersion){mutableStateOf(false)}
            BackHandler(focus){focus=false}
            Box(Modifier.fillMaxSize().background(paper).windowInsetsPadding(WindowInsets.safeDrawing).imePadding()){
                Column(Modifier.fillMaxSize()) {
                    if(m.classic&&!m.walk&&!m.basic)Row(Modifier.fillMaxWidth().padding(5.dp),verticalAlignment=Alignment.CenterVertically){
                        Tool(R.drawable.i_arrow_left,"Quitter le mode complet"){m.back()}
                        Label("Atlas complet",18,B,mod=Modifier.padding(start=10.dp))
                    }
                    val main=m.page==Page.MAP
                    Box(Modifier.weight(1f).fillMaxWidth()){
                        if(background!=null)background()
                        else AtlasView(m,Modifier.fillMaxSize().then(if(main)Modifier else Modifier.alpha(0f).clearAndSetSemantics{}))
                        if(main){
                            if(m.basic||!m.walk&&!m.classic) MapTools(m,focus){focus=!focus}
                        }else Box(Modifier.fillMaxSize().background(paper),contentAlignment=Alignment.TopCenter){
                            Box(Modifier.widthIn(max=760.dp).fillMaxSize()){
                            when(m.page){
                                Page.FIND -> Find(m)
                                Page.EXPLORE -> Explore(m)
                                Page.PLACE -> Detail(m)
                                Page.SAVED -> Saved(m)
                                Page.ROUTE -> Planner(m)
                                Page.STEPS -> Steps(m)
                                Page.LAYERS -> Layers(m)
                                Page.SETTINGS -> Settings(m)
                                Page.DATA -> Data(m)
                                Page.TRAMWAY -> TramBoard(m)
                                Page.REPORTS -> Reports(m,downloadReport)
                                else -> Unit
                            }
                            }
                        }
                    }
                    if(main&&!m.walk&&!m.classic)m.journey?.let{path->
                        Box(Modifier.fillMaxWidth().heightIn(max=(androidx.compose.ui.platform.LocalConfiguration.current.screenHeightDp*.42f).dp),contentAlignment=Alignment.Center){
                            Box(Modifier.widthIn(max=670.dp)){TripPanel(m,path)}
                        }
                    }
                    if(!focus&&!m.walk&&!m.classic&&tabs.any{it.page==m.page}&&
                        (!main||m.journey==null&&m.picking==null))Tabs(m)
                }
                m.notice?.let{message->
                    val timeout=LocalAccessibilityManager.current?.calculateRecommendedTimeoutMillis(
                        5400L,containsIcons=true,containsText=true,containsControls=true)?:5400L
                    LaunchedEffect(message){delay(timeout);if(message==m.notice)m.notice=null}
                    Row(Modifier.align(if(m.journey!=null)Alignment.TopCenter else Alignment.BottomCenter).padding(14.dp).widthIn(max=530.dp)
                        .clip(medium).background(ink).padding(start=15.dp,end=6.dp,top=6.dp,bottom=6.dp)
                        .semantics{liveRegion=LiveRegionMode.Polite},verticalAlignment=Alignment.CenterVertically){
                        Label(message,16,S,white,Modifier.weight(1f))
                        Tool(R.drawable.i_x,"Fermer le message"){m.notice=null}
                    }
                }
            }
        }
    }
}
@Composable private fun Tabs(m:CarteModel){
    fun select(page:Page){
        if(page==Page.ROUTE&&m.origin==null)m.origin=m.fix?.let{Stopover("Ma position",it.point)}
        m.page=page
    }
    BoxWithConstraints(Modifier.fillMaxWidth().shadow(6.dp).background(white),contentAlignment=Alignment.Center){
        val short=maxHeight<430.dp
        val ratio=maxWidth.value/LocalDensity.current.fontScale
        val columns=if(ratio<245f&&!short)2 else 4
        val iconsOnly=short&&ratio<245f
        val icons=!short&&columns==4
        Column(Modifier.widthIn(max=710.dp).fillMaxWidth().padding(vertical=if(icons)5.dp else 0.dp)){
            for(line in tabs.chunked(columns)){
                Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.SpaceEvenly){
                    for(tab in line){
                        val selected=m.page==tab.page
                        Column(Modifier.weight(1f).heightIn(min=48.dp).clip(medium)
                            .background(if(selected&&!icons)mist else white)
                            .selectable(selected,role=Role.Tab){select(tab.page)}.padding(vertical=2.dp),
                            horizontalAlignment=Alignment.CenterHorizontally,verticalArrangement=Arrangement.Center){
                            if(icons||iconsOnly)Box(Modifier.width(58.dp).height(32.dp).clip(CircleShape)
                                .background(if(selected)mist else Color.Transparent),contentAlignment=Alignment.Center){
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
fun openAtlas(m:CarteModel){
    if(m.basic||!m.mapReady){m.notice="La carte détaillée n’est pas disponible";return}
    m.follow=false;m.clearPin();m.classic=true;m.page=Page.MAP;m.send("classic",true)
}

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
        val compact=maxHeight<365.dp
        val landscape=compact&&maxWidth>=525.dp
        val height=maxHeight
        val offerZoom=regular&&height>=575.dp&&maxWidth>=350.dp
        Column(Modifier.widthIn(max=780.dp).fillMaxSize()
            .padding(top=if(compact)4.dp else 10.dp,bottom=if(compact)6.dp else 26.dp),
            horizontalAlignment=Alignment.CenterHorizontally){
            if(regular && m.world.selected!=null){
                Tracking(m,m.world.selected!!)
            }else if(regular){
                if(landscape){
                    Row(Modifier.fillMaxWidth(),verticalAlignment=Alignment.CenterVertically){
                        Box(Modifier.weight(1f)){SearchPill(m,true)}
                        Box(Modifier.width(246.dp)){Shortcuts(m,true){communes=true}}
                    }
                }else{
                    SearchPill(m,true)
                    Spacer(Modifier.height(8.dp))
                    Shortcuts(m,false){communes=true}
                }
            }
            if(!regular&&(picking!=null||pin!=null)&&height>=290.dp){
                ViewControls(m,null)
            }
            Box(Modifier.weight(1f).fillMaxWidth().padding(end=12.dp),contentAlignment=Alignment.BottomEnd){
                if(offerZoom){
                    Column(Modifier.padding(bottom=10.dp).shadow(4.dp,medium).clip(medium).background(white)){
                        Tool(R.drawable.i_plus,"Zoom avant"){m.send("zoom",1.72)}
                        HorizontalDivider(Modifier.width(48.dp),color=soft)
                        Tool(R.drawable.i_minus,"Zoom arrière"){m.send("zoom",.58)}
                    }
                }
            }
            when{
                picking!=null->PickCard(m,picking,height*.55f)
                pin!=null&&m.journey==null->PinCard(m,pin,height*.5f)
                !regular->ViewControls(m,null)
                landscape->Row(Modifier.fillMaxWidth(),verticalAlignment=Alignment.CenterVertically){
                    Box(Modifier.weight(1f)){ViewControls(m,toggleFocus)}
                    Box(Modifier.width(202.dp)){MapModes(m)}
                }
                else->{
                    ViewControls(m,toggleFocus)
                    Spacer(Modifier.height(9.dp))
                    MapModes(m)
                }
            }
        }
    }
}

@Composable private fun Shortcuts(m:CarteModel,narrow:Boolean,chooseCity:()->Unit){
    BoxWithConstraints(Modifier.fillMaxWidth().padding(horizontal=12.dp)){
        val ratio=maxWidth.value/LocalDensity.current.fontScale
        val city=m.city.ifBlank{"Communes"}
        val short=narrow||ratio<270f||maxWidth<300.dp
        val caption=when{
            short->""
            city.length<=(if(ratio<310)9 else 13)->city
            else->"Communes"
        }
        val cityWidth=(maxWidth-170.dp).coerceAtLeast(48.dp)
        Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.spacedBy(7.dp),verticalAlignment=Alignment.CenterVertically){
            MapChip(caption,"Choisir une commune · $city",R.drawable.i_map_pin,Modifier.widthIn(max=cityWidth),chevron=!short,click=chooseCity)
            MapChip(if(ratio<137f)"" else "Irigo","Irigo",R.drawable.i_train_front){
                if(m.mode!=Mode.TRANSIT){m.clearJourney();m.mode=Mode.TRANSIT}
                if(m.origin==null)m.origin=m.fix?.let{Stopover("Ma position",it.point)}
                m.page=Page.ROUTE
            }
            Spacer(Modifier.weight(1f))
            val weather=m.world.weather?.takeIf{it.city==m.world.city&&m.world.weatherOn}
            if(!m.basic&&weather!=null&&ratio>=370f&&!narrow&&caption.length<=9){
                MapChip("${weather.temperature.roundToInt()}°","Météo à ${weather.city} · ${weather.label}, ${weather.temperature.roundToInt()} degrés",0){
                    m.page=Page.LAYERS
                }
            }
            Tool(R.drawable.i_layers,"Couches et commandes",shadow=true){m.page=Page.LAYERS}
        }
    }
}

@Composable private fun MapChip(text:String,description:String,icon:Int,mod:Modifier=Modifier,
    filled:Boolean=false,chevron:Boolean=false,click:()->Unit){
    val fg=if(filled)white else ink
    val hasText=text.isNotEmpty()
    val gap=if(hasText)10.dp else 0.dp
    Row(mod.sizeIn(minWidth=48.dp,minHeight=48.dp).shadow(4.dp,medium).clip(medium)
        .background(if(filled)emerald else white).clickable(role=Role.Button,onClick=click)
        .clearAndSetSemantics{role=Role.Button;contentDescription=description;onClick{click();true}}
        .padding(horizontal=gap,vertical=4.dp),verticalAlignment=Alignment.CenterVertically,
        horizontalArrangement=Arrangement.Center){
        if(icon!=0)Pic(icon,21,if(filled)white else emerald)
        if(hasText){
            if(icon!=0)Spacer(Modifier.width(6.dp))
            Label(text,15,B,fg,Modifier.weight(1f,fill=false))
        }
        if(chevron)Pic(R.drawable.i_chevron_down,17,fg)
    }
}

@Composable private fun MapModes(m:CarteModel){
    BoxWithConstraints(Modifier.widthIn(max=435.dp).fillMaxWidth().padding(horizontal=12.dp)){
        val ratio=maxWidth.value/LocalDensity.current.fontScale
        if(m.basic){
            MapChip(if(ratio<143)"Relancer" else "Carte détaillée","Relancer la carte détaillée",
                R.drawable.i_refresh_cw,Modifier.fillMaxWidth()){m.reload()}
        }else{
            val word=ratio>=305f
            val iconsOnly=ratio<118f
            val showIcon=ratio>=214f||iconsOnly
            Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.spacedBy(8.dp)){
                MapChip(if(iconsOnly)"" else if(word)"Promenade" else "Balade","Promenade",if(showIcon)R.drawable.i_footprints else 0,
                    Modifier.weight(1f),filled=true){m.openWalk(null)}
                MapChip(if(iconsOnly)"" else if(word)"Atlas complet" else "Atlas","Atlas complet",if(showIcon)R.drawable.i_box else 0,
                    Modifier.weight(1f)){openAtlas(m)}
            }
        }
    }
}

@Composable private fun ViewControls(m:CarteModel,toggleFocus:(()->Unit)?){
    BoxWithConstraints(Modifier.fillMaxWidth().padding(horizontal=10.dp)){
        val tight=maxWidth<324.dp
        val offerFocus=maxWidth>=300.dp
        Row(Modifier.fillMaxWidth(),verticalAlignment=Alignment.CenterVertically,
            horizontalArrangement=Arrangement.spacedBy(if(tight)3.dp else 8.dp)){
            Row(Modifier.shadow(4.dp,medium).clip(medium).background(white),verticalAlignment=Alignment.CenterVertically){
                Tool(R.drawable.i_rotate_ccw,"Tourner à gauche de 30 degrés"){m.follow=false;m.turn(-30.0)}
                Compass(m)
                Box(Modifier.graphicsLayer{scaleX=-1f}){
                    Tool(R.drawable.i_rotate_ccw,"Tourner à droite de 30 degrés"){m.follow=false;m.turn(30.0)}
                }
            }
            Spacer(Modifier.weight(1f))
            if(toggleFocus!=null&&offerFocus)Tool(R.drawable.i_scan_line,"Plein écran",shadow=true,click=toggleFocus)
            val perspective=if(m.tilt)"2D" else "3D"
            Box(Modifier.size(48.dp).shadow(4.dp,medium).clip(medium).background(white)
                .clickable(role=Role.Button){m.send("tilt",!m.tilt)}.clearAndSetSemantics{
                    role=Role.Button;contentDescription="Passer en $perspective"
                    onClick{m.send("tilt",!m.tilt);true}
                },contentAlignment=Alignment.Center){
                Label(perspective,if(LocalDensity.current.fontScale>1.75f)13 else 17,B,emerald)
            }
            Tool(R.drawable.i_locate_fixed,if(m.follow)"Suspendre le centrage" else "Ma position",m.follow,true){
                if(m.follow)m.follow=false else m.locate()
            }
        }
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
            drawCircle(white,w*.061f)
        }
    }
}

@Composable private fun LoadingMap(m:CarteModel){
    Box(Modifier.fillMaxSize().background(paper),contentAlignment=Alignment.Center){
        Column(Modifier.widthIn(max=455.dp).padding(15.dp).clip(round).background(white)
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
    Column(Modifier.widthIn(max=510.dp).padding(horizontal=12.dp).shadow(6.dp,round).background(white,round)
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
        .shadow(8.dp,round).background(white,round).verticalScroll(rememberScrollState()).padding(12.dp),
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
