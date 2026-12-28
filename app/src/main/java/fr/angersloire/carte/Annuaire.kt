package fr.angersloire.carte

import android.content.Intent
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.*
import androidx.compose.foundation.text.*
import androidx.compose.foundation.text.selection.SelectionContainer
import android.net.Uri
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.*
import androidx.compose.ui.draw.*
import androidx.compose.ui.focus.*
import androidx.compose.ui.graphics.*
import androidx.compose.ui.platform.*
import androidx.compose.ui.semantics.*
import androidx.compose.ui.text.input.*
import androidx.compose.ui.unit.*
import kotlinx.coroutines.*
import java.text.Collator
import java.text.Normalizer
import java.util.Locale
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import kotlin.math.roundToInt

/** Ne relance la requête de proximité que si la position a changé de zone (~25–37 m). */
@Composable fun nearbyPoint(m:CarteModel):Geo{
    val pt=m.around
    return remember((pt.lat*3000).roundToInt(),(pt.lon*3000).roundToInt(),m.fix!=null){pt}
}

private val apart=Regex("[^a-z0-9]+")
private fun communeName(value:String)=Normalizer.normalize(value.lowercase(Locale.ROOT),Normalizer.Form.NFD)
    .replace(apart," ").trim().replace("saint ","st ").replace("sainte ","ste ").replace(" ","")

@Composable fun CommunePicker(m:CarteModel,dismiss:()->Unit)=PlacePicker(m,null,dismiss)

@Composable private fun PlacePicker(m:CarteModel,featured:List<Place>?,dismiss:()->Unit){
    val index=m.directory
    val choices=remember(index,featured){
        val collator=Collator.getInstance(Locale.FRANCE)
        (featured?:index?.all.orEmpty().filter{it.id.startsWith("c:")}).sortedWith{a,b->collator.compare(a.name,b.name)}
    }
    var query by remember{mutableStateOf("")}
    val shown=remember(choices,query){
        val key=communeName(query)
        choices.filter{communeName(it.name).contains(key)}
    }
    Dialog(onDismissRequest=dismiss,properties=DialogProperties(usePlatformDefaultWidth=false)){
        Column(Modifier.widthIn(max=530.dp).fillMaxWidth().windowInsetsPadding(WindowInsets.safeDrawing).imePadding()
            .padding(10.dp).clip(round).background(paper).padding(10.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
            Row(verticalAlignment=Alignment.CenterVertically){
                Heading(if(featured==null)"Communes" else "Lieux",Modifier.weight(1f).padding(start=8.dp))
                Tool(R.drawable.i_x,"Fermer la liste",click=dismiss)
            }
            val keyboard=LocalSoftwareKeyboardController.current
            OutlinedTextField(query,{query=it.take(60)},Modifier.fillMaxWidth(),singleLine=true,
                keyboardOptions=KeyboardOptions(imeAction=ImeAction.Done),
                keyboardActions=KeyboardActions(onDone={keyboard?.hide()}),
                label={Text("Filtrer")},leadingIcon={Pic(R.drawable.i_search)},shape=medium,
                trailingIcon={if(query.isNotBlank())Tool(R.drawable.i_x,"Effacer le filtre"){query=""}})
            if(index==null)LoadingIndex(m)
            else if(shown.isEmpty())Label(if(featured==null)"Aucune commune trouvée" else "Aucun lieu trouvé",c=dim,mod=Modifier.semantics{liveRegion=LiveRegionMode.Polite})
            else key(query){
                LazyColumn(Modifier.weight(1f,fill=false),verticalArrangement=Arrangement.spacedBy(5.dp)){
                    items(shown,key={it.id}){p->
                        if(featured!=null)PlaceRow(p,m){dismiss();m.details(p)} else{
                        val here=p.name==m.city
                        Item(if(here)R.drawable.i_check else R.drawable.i_map_pin,p.name,
                            mod=Modifier.semantics{selected=here}){
                            m.follow=false;m.clearPin()
                            m.send("view",listOf(p.point.pair(),.26,m.angle,if(m.tilt).85 else 0,m.quiet))
                            dismiss();m.page=Page.MAP
                        }
                        }
                    }
                }
            }
        }
    }
}

@Composable fun NearLabel(m:CarteModel){
    val t=if(m.fix!=null)"Autour de moi" else "Autour du centre de la carte"
    Label(t,18,B,mod=Modifier.semantics{heading()})
    Label("Distances à vol d’oiseau"+if(m.fix==null&&m.city.isNotBlank())" · "+m.city else "",14,c=dim)
}
@Composable fun Saved(m:CarteModel){
    val places=remember(m.directory,m.saved){m.savedPlaces()}
    Column {
        Header("Favoris"){
            Tool(R.drawable.i_search,"Rechercher un lieu"){m.search()}
        }
        LazyColumn(contentPadding=PaddingValues(16.dp),verticalArrangement=Arrangement.spacedBy(10.dp)){
            if(m.directory==null)item{LoadingIndex(m)}
            else if(places.isEmpty())item{
                Frame{
                    Box(Modifier.size(64.dp).clip(round).background(mist),contentAlignment=Alignment.Center){
                        Pic(R.drawable.i_bookmark,30,emerald)
                    }
                    Heading("Vos lieux à portée de main")
                    Label("Sur une fiche, touchez le marque-page. Vos favoris restent sur cet appareil.",c=dim)
                    Action("Explorer les lieux",R.drawable.i_compass){m.page=Page.EXPLORE}
                }
            }
            if(places.isNotEmpty())item{
                Label(if(places.size==1)"1 lieu enregistré" else "${places.size} lieux enregistrés",16,S,dim)
            }
            items(places.sortedBy{distance(m.around,it.point)},key={it.id}){p->PlaceRow(p,m){m.details(p)}}
        }
    }
}
@OptIn(ExperimentalLayoutApi::class)
@Composable fun Explore(m:CarteModel){
    val index=m.directory
    val around=nearbyPoint(m)
    val featured=remember(index){
        index?.all.orEmpty().filter{it.photo.startsWith("images/")||it.visit.isNotBlank()}.sortedBy{if(it.name=="Château d’Angers")0 else 1}
    }
    var showList by remember{mutableStateOf(false)}
    if(showList)PlacePicker(m,featured){showList=false}
    val near by produceState<List<Place>>(emptyList(),index,around){
        value=withContext(Dispatchers.Default){index?.search("",around,null,25).orEmpty()}
    }
    LazyColumn(Modifier.fillMaxSize(),contentPadding=PaddingValues(bottom=32.dp)){
        item{Header("Explorer"){Tool(R.drawable.i_settings_2,"Réglages"){m.page=Page.SETTINGS}}}
        item{SearchPill(m);Spacer(Modifier.height(9.dp));Groups(null,true){m.search(cat=it)}}
        item{
            Row(Modifier.fillMaxWidth().padding(16.dp,6.dp).clip(round).background(androidx.compose.ui.graphics.Brush.linearGradient(listOf(banner,androidx.compose.ui.graphics.Color(0xFF07564E))))
                .clickable(role=Role.Button){m.page=Page.BUILDINGS}.padding(16.dp),
                horizontalArrangement=Arrangement.spacedBy(14.dp),verticalAlignment=Alignment.CenterVertically){
                Pic(R.drawable.i_building_2,28,gold)
                Column(Modifier.weight(1f)){
                    Label("Architecture en 3D",19,B,androidx.compose.ui.graphics.Color.White)
                    Label("IceParc, Arborescence et deux autres sites",14,c=androidx.compose.ui.graphics.Color(0xFFC6F8EB))
                }
                Pic(R.drawable.i_arrow_right,22,androidx.compose.ui.graphics.Color.White)
            }
        }
        item{Box(Modifier.padding(16.dp,4.dp)){
            Item(R.drawable.i_accessibility,"Lieux avec accès renseigné","Entrée, rampe, sanitaires…"){m.search();m.query="accessibilité"}
        }}
        item{Column(Modifier.padding(16.dp,4.dp),verticalArrangement=Arrangement.spacedBy(8.dp)){
            Item(R.drawable.i_sparkles,"Demander à Anjou","Idées de balade, bonnes adresses et trajets"){m.page=Page.ANJOU}
            FlowRow(horizontalArrangement=Arrangement.spacedBy(6.dp),verticalArrangement=Arrangement.spacedBy(5.dp)){
                Token("Agenda et travaux",R.drawable.i_calendar_days){m.page=Page.AGENDA}
                Token("Au fil du temps",R.drawable.i_rotate_ccw){m.page=Page.EPOQUES}
                Token("Visites 3D",R.drawable.i_box){m.page=Page.INTERIEUR}
            }
        }}
        item{Heading("Les incontournables",Modifier.padding(18.dp,14.dp,18.dp,10.dp))}
        if(featured.isNotEmpty())item{
            LazyRow(contentPadding=PaddingValues(horizontal=16.dp),horizontalArrangement=Arrangement.spacedBy(12.dp)){
                items(featured,key={it.id}){p->
                    Column(Modifier.width(262.dp).clip(round).background(panel).clickable(role=Role.Button){m.details(p)}){
                        Photo(p,Modifier.fillMaxWidth().height(143.dp))
                        Column(Modifier.padding(14.dp),Arrangement.spacedBy(4.dp)){
                            Label(p.category+"  ·  "+metres(distance(around,p.point)),14,B,emerald)
                            Label(p.name,19,B)
                        }
                    }
                }
            }
        }
        item{Column(Modifier.padding(18.dp,15.dp,18.dp,9.dp),verticalArrangement=Arrangement.spacedBy(10.dp)){
            if(featured.isNotEmpty())Item(R.drawable.i_book_open,"Voir les ${featured.size} fiches de l’atlas"){showList=true}
            Item(R.drawable.i_train_front,"Horaires Irigo","Bus et tram autour de vous"){
                if(m.mode!=Mode.TRANSIT){m.clearJourney();m.mode=Mode.TRANSIT}
                m.page=Page.ROUTE
            }
            NearLabel(m)
        }}
        if(index==null)item{LoadingIndex(m)}
        items(near,key={it.id}){p->Box(Modifier.padding(16.dp,4.dp)){PlaceRow(p,m){m.details(p)}}}
        item{Box(Modifier.padding(16.dp)){Action("Toutes les catégories",R.drawable.i_search,Modifier.fillMaxWidth(),false){m.search()}}}
    }
}
@Composable fun LoadingIndex(m:CarteModel){
    Label(if(m.directoryError)"L’annuaire local ne peut pas être ouvert." else "Lecture des lieux…",
        c=dim,mod=Modifier.padding(18.dp).semantics{liveRegion=LiveRegionMode.Polite})
}
@Composable fun Find(m:CarteModel){
    val index=m.directory
    val near=nearbyPoint(m)
    val cat=m.category
    val q=m.query
    var limit by remember(cat,q){mutableIntStateOf(40)}
    var loading by remember(cat,q){mutableStateOf(true)}
    val rows by key(q,cat){produceState<List<Place>>(emptyList(),index,near,limit){
        loading=true
        delay(130)
        value=withContext(Dispatchers.Default){index?.search(q,near,cat,limit+1).orEmpty()}
        loading=false
    }}
    val focus=remember{FocusRequester()}
    val keyboard=LocalSoftwareKeyboardController.current
    LaunchedEffect(Unit){if(m.category==null&&q.isBlank())focus.requestFocus()}
    val title=when(m.target){Target.DETAIL->"Rechercher";Target.ORIGIN->"Départ";Target.DESTINATION->"Destination"}
    Column(Modifier.fillMaxSize()){
        Row(Modifier.fillMaxWidth().padding(10.dp,10.dp,12.dp,0.dp),Arrangement.spacedBy(8.dp),Alignment.CenterVertically){
            Tool(R.drawable.i_arrow_left,"Retour"){m.back()}
            OutlinedTextField(m.query,{m.query=it.take(150)},Modifier.weight(1f).focusRequester(focus),
                singleLine=true,label={Text(title)},shape=round,
                leadingIcon={Pic(R.drawable.i_search,22,emerald)},
                colors=OutlinedTextFieldDefaults.colors(focusedContainerColor=panel,unfocusedContainerColor=panel,
                    unfocusedBorderColor=soft,focusedBorderColor=emerald),
                keyboardOptions=KeyboardOptions(imeAction=ImeAction.Search),
                keyboardActions=KeyboardActions(onSearch={keyboard?.hide()}),
                trailingIcon={if(q.isNotEmpty())Tool(R.drawable.i_x,"Effacer la recherche"){m.query=""}})
        }
        val state=rememberLazyListState()
        LaunchedEffect(q,cat){state.scrollToItem(0)}
        LazyColumn(Modifier.fillMaxSize(),state,contentPadding=PaddingValues(bottom=20.dp)){
            item{
                Row(Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()).padding(14.dp,10.dp),Arrangement.spacedBy(8.dp)){
                    Token("Tout",R.drawable.i_compass,cat==null){m.category=null}
                    (listOfNotNull(cat)+categories).distinct().forEach{c->Token(c,categoryIcon(c),c==cat,tint=hue(c)){m.category=if(c==cat)null else c}}
                }
            }
            if(m.target!=Target.DETAIL&&q.isBlank())item{
                Column(Modifier.padding(horizontal=16.dp),Arrangement.spacedBy(8.dp)){
                    Item(R.drawable.i_locate_fixed,"Ma position",if(m.fix==null)"Accéder au GPS" else "Utiliser la position actuelle"){
                        m.fix?.let{m.station(Stopover("Ma position",it.point),m.target)}?:m.locate()
                    }
                    Item(R.drawable.i_map_pin,"Choisir sur la carte"){
                        m.clearJourney();m.clearPin();m.picking=m.target;m.page=Page.MAP;m.follow=false
                    }
                    if(m.saved.isNotEmpty()){
                        Heading("Favoris")
                        remember(index,m.saved){m.savedPlaces()}.take(4).forEach{p->
                            Item(R.drawable.i_bookmark,p.name){m.selectedResult(p)}
                        }
                    }
                }
            }
            item{
                Column(Modifier.padding(17.dp,10.dp).semantics{liveRegion=LiveRegionMode.Polite}){
                    if(q.isBlank())NearLabel(m)
                    when{
                        index==null->LoadingIndex(m)
                        loading->Label("Recherche…",15,S,dim)
                        rows.isEmpty()->Label("Aucun lieu trouvé. Essayez le nom de la rue ou retirez le filtre.",c=dim)
                        rows.size>limit->Label("Les $limit premiers résultats",15,S,dim)
                        else->Label("${rows.size} résultat"+if(rows.size==1)"" else "s",15,S,dim)
                    }
                }
            }
            // Conserver les lignes lors de la pagination, sans afficher celles d’une ancienne requête.
            if(!loading||limit>40)items(rows.take(limit),key={it.id}){p->
                Box(Modifier.padding(16.dp,4.dp)){PlaceRow(p,m){m.selectedResult(p)}}
            }
            if(rows.size>limit)item{Box(Modifier.padding(16.dp)){
                Action("Voir plus de lieux",R.drawable.i_chevron_down,Modifier.fillMaxWidth(),false,enabled=!loading){limit+=40}
            }}
        }
    }
}
@Composable fun Detail(m:CarteModel){
    val p=m.selected?:return
    val ctx=LocalContext.current
    val saved=p.id in m.saved
    Column {
        val compact=LocalDensity.current.fontScale>1.3f || LocalConfiguration.current.screenWidthDp<350
        Header("Lieu",{m.back()}){
            Row(horizontalArrangement=Arrangement.spacedBy(6.dp)){
                Tool(R.drawable.i_share_2,"Partager le lieu"){
                    val uri="https://www.openstreetmap.org/?mlat=${p.point.lat}&mlon=${p.point.lon}#map=18/${p.point.lat}/${p.point.lon}"
                    val intent=Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT,p.name+"\n"+p.address+"\n"+uri)
                    runCatching{ctx.startActivity(Intent.createChooser(intent,"Partager le lieu"))}
                        .onFailure{m.notice="Aucune application de partage disponible"}
                }
                Tool(R.drawable.i_bookmark,if(saved)"Retirer des favoris" else "Ajouter aux favoris",saved){m.save(p)}
            }
        }
        Column(Modifier.fillMaxSize().verticalScroll(rememberScrollState()).padding(16.dp),Arrangement.spacedBy(14.dp)){
            if(p.photo.isNotEmpty())Photo(p,Modifier.fillMaxWidth().height(if(compact)132.dp else 184.dp))
            Row(Modifier.clip(medium).background(mist).padding(horizontal=10.dp,vertical=5.dp),
                verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(6.dp)){
                Pic(categoryIcon(p.category),17,emerald)
                Label(p.category,14,S,emerald)
            }
            Label(p.name,if(compact)22 else 26,B,mod=Modifier.semantics{heading()})
            if(p.address.isNotBlank())SelectionContainer{Label(p.address,16,S,dim)}
            Label(metres(distance(m.around,p.point))+" à vol d’oiseau "+(if(m.fix==null)"du centre de la carte" else "de ma position"),14,c=dim)
            ActionPair({mod->Action("Carte",R.drawable.i_map,mod,false){m.mark(p)}},
                {mod->Action("Trajet",R.drawable.i_route,mod){m.plan(p)}})
            architecture.find{it.id==p.id}?.let{SeeSite(m,it)}
            if(!m.basic&&p.visit.isNotBlank()&&architecture.none{it.id==p.id})Item(R.drawable.i_footprints,"Visiter en 3D","Vue à hauteur de piéton"){m.openWalk(p)}
            if(p.info.isNotBlank())SelectionContainer{Label(p.info,16,c=ink)}
            if(p.category !in setOf("Adresses","Repère")){
                Frame{
                    Heading("Informations pratiques")
                    InfoLine(R.drawable.i_clock,"Horaires",p.hours.ifBlank{"Horaires non communiqués"})
                    InfoLine(R.drawable.i_ticket,"Tarifs",p.price.ifBlank{"Tarifs non communiqués"})
                    Label("Les informations locales peuvent évoluer. Vérifiez les conditions auprès du lieu.",14,c=dim)
                }
                if(p.website.isNotBlank())Item(R.drawable.i_external_link,"Page de référence",Uri.parse(p.website).host.orEmpty()){openLink(ctx,p.website)}
                if(p.phone.isNotBlank())Item(R.drawable.i_phone,"Téléphone",p.phone){openLink(ctx,"tel:"+Uri.encode(p.phone.substringBefore(';')))}
            }
            Departures(m,p.point)
            if(p.source.isNotBlank())SelectionContainer{Label(p.source,14,c=dim)}
            SelectionContainer{Label(coordinates(p.point),14,c=dim)}
            Spacer(Modifier.height(15.dp))
        }
    }
}
@Composable fun InfoLine(id:Int,label:String,value:String){
    Row(Modifier.fillMaxWidth(),Arrangement.spacedBy(12.dp)){
        Pic(id,22,emerald);Column(Modifier.weight(1f),Arrangement.spacedBy(3.dp)){
            Label(label,16,B);SelectionContainer{Label(value,15,c=dim)}
        }
    }
}
