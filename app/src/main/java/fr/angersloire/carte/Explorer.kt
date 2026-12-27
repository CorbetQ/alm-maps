package fr.angersloire.carte

import android.content.Intent
import android.graphics.BitmapFactory
import android.net.Uri
import android.widget.Toast
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.semantics.*
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.withContext
import java.util.Locale
import kotlin.math.roundToInt

private val placeSections = listOf("Restaurants", "Parcs", "Cafés", "Commerces", "Culture",
    "Patrimoine", "Loisirs", "Transports", "Santé", "Services", "Hébergement", "Adresses")

private fun placeSymbol(section: String): ImageVector = when (section) {
    "Restaurants" -> Icons.Outlined.Restaurant
    "Parcs" -> Icons.Outlined.Park
    "Cafés" -> Icons.Outlined.LocalCafe
    "Commerces" -> Icons.Outlined.ShoppingBag
    "Culture" -> Icons.Outlined.Museum
    "Patrimoine" -> Icons.Outlined.Castle
    "Loisirs" -> Icons.Outlined.SportsSoccer
    "Transports" -> Icons.Outlined.DirectionsBus
    "Santé" -> Icons.Outlined.LocalHospital
    "Services" -> Icons.Outlined.AccountBalance
    "Hébergement" -> Icons.Outlined.Hotel
    else -> Icons.Outlined.Place
}

private fun placeRange(origin: Geo, point: Geo): String {
    val d = distance(origin,point)
    return if (d < 999.5) d.roundToInt().toString()+" m"
    else String.format(Locale.FRANCE, "%.1f km", d / 1000)
}

@Composable
private fun PlaceBadge(place: Place, large: Boolean = false) {
    val tone = MaterialTheme.colorScheme
    val accent = place.category in setOf("Cafés", "Restaurants", "Culture", "Patrimoine")
    Box(Modifier.size(if (large) 64.dp else 44.dp)
        .background(if (accent) tone.tertiaryContainer else tone.primaryContainer, CircleShape),
        contentAlignment = Alignment.Center) {
        Icon(placeSymbol(place.category), null, Modifier.size(if (large) 32.dp else 24.dp),
            tint = if (accent) tone.onTertiaryContainer else tone.onPrimaryContainer)
    }
}

@Composable
private fun PlaceFavorite(place: Place, active: Boolean, toggle: (String) -> Unit) {
    val label = (if (active) "Retirer des favoris, " else "Ajouter aux favoris, ") + place.name
    IconButton(onClick = { toggle(place.id) }, modifier = Modifier.size(48.dp)) {
        Icon(if (active) Icons.Outlined.Bookmark else Icons.Outlined.BookmarkBorder, label,
            tint = MaterialTheme.colorScheme.primary)
    }
}

/** Écran plein format. Le composant parent conserve les favoris et le contexte cartographique. */
@Composable
fun Explorer(
    places: Places,
    origin: Geo,
    initial: Place?,
    favorites: Set<String>,
    onFavorite: (String) -> Unit,
    onLocate: (Place) -> Unit,
    onRoute: (Place) -> Unit,
    onClose: () -> Unit
) {
    val tone = MaterialTheme.colorScheme
    val focus = LocalFocusManager.current
    var query by rememberSaveable { mutableStateOf("") }
    var group by rememberSaveable { mutableStateOf<String?>(null) }
    var bookmarks by rememberSaveable { mutableStateOf(false) }
    var selected by rememberSaveable(initial?.id) { mutableStateOf(initial?.id) }
    val current = selected?.let { key -> initial?.takeIf { it.id == key } ?: places.byId(key) }
    val entries = rememberLazyListState()
    fun back() {
        focus.clearFocus()
        if (current != null && initial == null) selected = null else onClose()
    }
    BackHandler { back() }
    val ref = remember((origin.lat*3000).roundToInt(),(origin.lon*3000).roundToInt()) { origin }
    var results by remember { mutableStateOf<List<Place>>(emptyList()) }
    var busy by remember { mutableStateOf(true) }
    var limit by remember(query, group, bookmarks) { mutableIntStateOf(40) }
    var more by remember { mutableStateOf(false) }
    val anchor = if (bookmarks) favorites.toSet() else emptySet()
    LaunchedEffect(query, group, bookmarks) { entries.scrollToItem(0) }
    LaunchedEffect(places, query, group, bookmarks, anchor, ref, limit) {
        val text = query.trim()
        val category = group
        val onlySaved = bookmarks
        val pageSize = limit
        busy = true
        if (text.isNotBlank()) delay(120)
        val items = withContext(Dispatchers.Default) {
            when {
                !onlySaved -> places.search(text,ref,category,pageSize+1)
                text.isBlank() -> anchor.mapNotNull { places.byId(it) }
                    .filter { category == null || it.category == category }
                    .sortedBy { distance(ref,it.point) }
                else -> places.search(text,ref,category,places.all.size).filter { it.id in anchor }
            }
        }
        more = items.size > pageSize
        results = items.take(pageSize)
        busy = false
    }
    Surface(Modifier.fillMaxSize(), color = tone.surface) {
        Column(Modifier.fillMaxSize().statusBarsPadding().navigationBarsPadding().imePadding()) {
            Row(Modifier.fillMaxWidth().padding(horizontal = 8.dp, vertical = 4.dp),
                verticalAlignment = Alignment.CenterVertically) {
                val close = current == null || initial != null
                IconButton(onClick = { back() }, modifier = Modifier.size(48.dp)) {
                    Icon(if (close) Icons.Outlined.Close else Icons.AutoMirrored.Outlined.ArrowBack,
                        if (close) "Fermer" else "Retour aux lieux")
                }
                Text(current?.category ?: "Explorer", Modifier.weight(1f).padding(horizontal = 8.dp)
                    .semantics { heading() }, style = MaterialTheme.typography.titleLarge,
                    fontWeight = FontWeight.Bold)
                if (current != null) PlaceFavorite(current, current.id in favorites, onFavorite)
            }
            if (current != null) {
                PlaceDetail(current,origin,onLocate,onRoute)
            } else {
                LazyColumn(Modifier.fillMaxSize(), state = entries,
                    contentPadding = PaddingValues(bottom = 24.dp)) {
                    item {
                        OutlinedTextField(
                            value = query,
                            onValueChange = { query = it.take(180) },
                            label = { Text("Lieu ou adresse") },
                            placeholder = { Text("Château, boulangerie…") },
                            singleLine = true,
                            shape = RoundedCornerShape(20.dp),
                            modifier = Modifier.fillMaxWidth().padding(horizontal = 16.dp),
                            leadingIcon = { Icon(Icons.Outlined.Search,null) },
                            trailingIcon = {
                                if (query.isNotEmpty()) IconButton(onClick = { query = "" }) {
                                    Icon(Icons.Outlined.Clear,"Effacer la recherche")
                                }
                            },
                            keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
                            keyboardActions = KeyboardActions(onSearch = { focus.clearFocus() })
                        )
                        LazyRow(contentPadding = PaddingValues(horizontal = 16.dp, vertical = 6.dp),
                            horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            item {
                                FilterChip(selected = bookmarks, onClick = { bookmarks = !bookmarks },
                                    label = { Text("Favoris") }, modifier = Modifier.heightIn(min = 48.dp),
                                    leadingIcon = { Icon(Icons.Outlined.Bookmark,null,Modifier.size(18.dp)) })
                            }
                            item {
                                FilterChip(selected = group == null, onClick = { group = null },
                                    label = { Text("Tous") }, modifier = Modifier.heightIn(min = 48.dp))
                            }
                            items(placeSections) { cat ->
                                FilterChip(selected = group == cat, onClick = {
                                    group = if (group == cat) null else cat
                                }, label = { Text(cat) }, modifier = Modifier.heightIn(min = 48.dp),
                                    leadingIcon = { Icon(placeSymbol(cat),null,Modifier.size(18.dp)) })
                            }
                        }
                    }
                    item {
                        val count = results.size
                        val title = when {
                            busy -> "Recherche en cours…"
                            bookmarks -> "Mes favoris"
                            query.isBlank() -> "À proximité"
                            more -> "Les $count premiers résultats"
                            count == 1 -> "1 résultat"
                            else -> "$count résultats"
                        }
                        Column(Modifier.fillMaxWidth().padding(horizontal = 18.dp, vertical = 8.dp)) {
                            Text(title,Modifier.semantics { heading(); liveRegion = LiveRegionMode.Polite },
                                style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
                            Text("Distances à vol d’oiseau",style = MaterialTheme.typography.bodyMedium,
                                color = tone.onSurfaceVariant)
                        }
                    }
                    if (!busy && results.isEmpty()) item {
                        Column(Modifier.fillMaxWidth().padding(20.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Text(if (bookmarks && favorites.isEmpty()) "Aucun favori pour le moment"
                                else "Aucun lieu trouvé", style = MaterialTheme.typography.titleMedium)
                            Text(if (bookmarks && favorites.isEmpty()) "Utilisez le marque-page sur une fiche pour l’enregistrer."
                                else "Essayez une rue, une commune ou un type de lieu, par exemple « pharmacie ».")
                            OutlinedButton(onClick = { bookmarks = false; group = null; query = "" },
                                modifier = Modifier.heightIn(min = 48.dp)) { Text("Voir les lieux proches") }
                        }
                    }
                    if (!busy) items(results,key = { it.id }) { place ->
                        Row(Modifier.fillMaxWidth().padding(horizontal = 12.dp),
                            verticalAlignment = Alignment.CenterVertically) {
                            Row(Modifier.weight(1f).clip(RoundedCornerShape(18.dp)).clickable(
                                role = Role.Button, onClickLabel = "Voir la fiche") {
                                focus.clearFocus()
                                selected = place.id
                            }.padding(horizontal = 4.dp, vertical = 14.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                                PlaceBadge(place)
                                Column(Modifier.weight(1f),verticalArrangement = Arrangement.spacedBy(3.dp)) {
                                    Text(place.name, style = MaterialTheme.typography.titleMedium,
                                        fontWeight = FontWeight.SemiBold)
                                    if (place.address.isNotBlank()) Text(place.address, color = tone.onSurfaceVariant,
                                        style = MaterialTheme.typography.bodyMedium)
                                    Text(placeRange(origin,place.point)+"  ·  "+place.category,
                                        color = tone.primary, style = MaterialTheme.typography.labelLarge)
                                }
                            }
                            PlaceFavorite(place,place.id in favorites,onFavorite)
                        }
                        HorizontalDivider(Modifier.padding(horizontal = 18.dp), color = tone.outlineVariant)
                    }
                    if (more && !busy) item {
                        OutlinedButton(onClick = { limit += 40 },
                            modifier = Modifier.fillMaxWidth().padding(16.dp).heightIn(min = 48.dp)) {
                            Text("Afficher plus de lieux")
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun PlaceDetail(place: Place, origin: Geo, onLocate: (Place) -> Unit, onRoute: (Place) -> Unit) {
    val ctx = LocalContext.current
    val tone = MaterialTheme.colorScheme
    val clipboard = LocalClipboardManager.current
    val coords = String.format(Locale.US,"%.6f, %.6f",place.point.lat,place.point.lon)
    val image by produceState<android.graphics.Bitmap?>(null,place.photo) {
        if (place.photo.startsWith("images/") || place.photo.startsWith("apercus/")) {
            value = withContext(Dispatchers.IO) {
                runCatching { ctx.assets.open("atlas/"+place.photo).use { BitmapFactory.decodeStream(it) } }.getOrNull()
            }
        }
    }
    fun open(intent: Intent) {
        runCatching { ctx.startActivity(intent) }.onFailure {
            Toast.makeText(ctx,"Aucune application disponible pour cette action.",Toast.LENGTH_LONG).show()
        }
    }
    LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(18.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)) {
        item {
            image?.let { bitmap ->
                Image(bitmap.asImageBitmap(),null, Modifier.fillMaxWidth().height(192.dp).clip(RoundedCornerShape(24.dp)),
                    contentScale = ContentScale.Crop)
            } ?: PlaceBadge(place,true)
            Spacer(Modifier.height(12.dp))
            Text(place.name, Modifier.semantics { heading() }, style = MaterialTheme.typography.headlineSmall,
                fontWeight = FontWeight.Bold)
            if (place.address.isNotBlank()) {
                Spacer(Modifier.height(4.dp))
                SelectionContainer { Text(place.address,color = tone.onSurfaceVariant) }
            }
            Text(placeRange(origin,place.point)+" à vol d’oiseau",color = tone.primary,
                style = MaterialTheme.typography.labelLarge)
        }
        item {
            val scale = LocalDensity.current.fontScale
            BoxWithConstraints(Modifier.fillMaxWidth()) {
                if (maxWidth < 320.dp || scale > 1.25f) {
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(onClick = { onRoute(place) }, modifier = Modifier.fillMaxWidth().heightIn(min = 52.dp)) {
                            Text("Itinéraire")
                        }
                        OutlinedButton(onClick = { onLocate(place) }, modifier = Modifier.fillMaxWidth().heightIn(min = 52.dp)) {
                            Text("Voir sur la carte")
                        }
                    }
                } else {
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        Button(onClick = { onRoute(place) },modifier = Modifier.weight(1f).heightIn(min = 52.dp)) {
                            Icon(Icons.Outlined.Directions,null,Modifier.size(20.dp))
                            Spacer(Modifier.width(6.dp))
                            Text("Itinéraire")
                        }
                        OutlinedButton(onClick = { onLocate(place) },modifier = Modifier.weight(1f).heightIn(min = 52.dp)) {
                            Icon(Icons.Outlined.Map,null,Modifier.size(20.dp))
                            Spacer(Modifier.width(6.dp))
                            Text("Carte")
                        }
                    }
                }
            }
        }
        if (place.info.isNotBlank()) item { SelectionContainer { Text(place.info) } }
        if (place.category !in setOf("Adresses","Repère")) item {
            Surface(shape = RoundedCornerShape(22.dp),color = tone.surfaceContainer) {
                Column(Modifier.fillMaxWidth().padding(18.dp),verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text("Horaires",Modifier.semantics { heading() }, fontWeight = FontWeight.Bold)
                    Text(place.hours.ifBlank { "Horaires non communiqués" })
                    HorizontalDivider(Modifier.padding(vertical = 4.dp))
                    Text("Tarifs",Modifier.semantics { heading() }, fontWeight = FontWeight.Bold)
                    Text(place.price.ifBlank { "Tarifs non communiqués" })
                    Text("Vérifiez les conditions auprès de l’établissement avant de vous déplacer.",
                        style = MaterialTheme.typography.bodyMedium,color = tone.onSurfaceVariant)
                }
            }
        }
        val link = Uri.parse(place.website)
        if (link.scheme in listOf("http","https") && !link.host.isNullOrBlank()) item {
            OutlinedButton(onClick = { open(Intent(Intent.ACTION_VIEW,link)) },
                modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp)) {
                Text("En savoir plus · "+link.host)
            }
        }
        if (place.phone.isNotBlank()) item {
            OutlinedButton(onClick = { open(Intent(Intent.ACTION_DIAL, Uri.fromParts("tel",place.phone,null))) },
                modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp)) { Text("Appeler · "+place.phone) }
        }
        item {
            Text("Coordonnées",Modifier.semantics { heading() },fontWeight = FontWeight.Bold)
            Row(Modifier.fillMaxWidth(),verticalAlignment = Alignment.CenterVertically) {
                Text(coords,Modifier.weight(1f))
                IconButton(onClick = {
                    clipboard.setText(AnnotatedString(coords))
                    Toast.makeText(ctx,"Coordonnées copiées",Toast.LENGTH_SHORT).show()
                }, modifier = Modifier.size(48.dp)) { Icon(Icons.Outlined.ContentCopy,"Copier les coordonnées") }
            }
            if (place.source.isNotBlank()) SelectionContainer {
                Text(place.source,style = MaterialTheme.typography.bodyMedium,color = tone.onSurfaceVariant)
            }
        }
    }
}
