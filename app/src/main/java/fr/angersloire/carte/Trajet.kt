package fr.angersloire.carte

import android.app.DatePickerDialog
import android.app.TimePickerDialog
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.itemsIndexed
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.semantics.*
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.unit.dp
import java.time.LocalDate
import java.time.LocalTime
import java.time.ZoneId
import java.time.ZonedDateTime
import java.time.format.DateTimeFormatter
import java.util.Locale
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.withContext

private val routeZone = ZoneId.of("Europe/Paris")
private val routeDay = DateTimeFormatter.ofPattern("EEE d MMM yyyy", Locale.FRANCE)
private val routeHour = DateTimeFormatter.ofPattern("HH 'h' mm", Locale.FRANCE)
private enum class RouteField { FROM, TO }
private data class RouteRequest(
    val start: Geo, val end: Place, val profile: Mode, val time: ZonedDateTime
)

private fun routeLabel(mode: Mode): String = when (mode) {
    Mode.WALK -> "À pied"
    Mode.BIKE -> "Vélo"
    Mode.CAR -> "Voiture"
    Mode.TRANSIT -> "Irigo"
}

private fun routeIcon(mode: Mode): ImageVector = when (mode) {
    Mode.WALK -> Icons.Outlined.DirectionsWalk
    Mode.BIKE -> Icons.Outlined.DirectionsBike
    Mode.CAR -> Icons.Outlined.DirectionsCar
    Mode.TRANSIT -> Icons.Outlined.DirectionsTransit
}

@Composable
private fun RouteStop(title: String, name: String, icon: ImageVector, choose: () -> Unit) {
    val colors = MaterialTheme.colorScheme
    Row(
        Modifier.fillMaxWidth().heightIn(min = 60.dp)
            .clickable(onClickLabel = "Changer le point", onClick = choose)
            .padding(horizontal = 12.dp, vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Icon(icon, contentDescription = null, tint = colors.primary)
        Column(Modifier.weight(1f)) {
            Text(title, color = colors.onSurfaceVariant, style = MaterialTheme.typography.labelLarge)
            Text(name, fontWeight = FontWeight.SemiBold, style = MaterialTheme.typography.bodyLarge)
        }
    }
}

@Composable
private fun RouteModes(mode: Mode, update: (Mode) -> Unit) {
    val colors = MaterialTheme.colorScheme
    val scale = LocalDensity.current.fontScale
    BoxWithConstraints(Modifier.fillMaxWidth()) {
        val n = if (maxWidth / scale < 280.dp) 1 else if (maxWidth / scale < 540.dp) 2 else 4
        Column(Modifier.selectableGroup(), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            val modes = listOf(Mode.WALK, Mode.BIKE, Mode.CAR, Mode.TRANSIT)
            for (group in modes.chunked(n)) {
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    for (candidate in group) {
                        val active = candidate == mode
                        Surface(
                            modifier = Modifier.weight(1f),
                            shape = RoundedCornerShape(18.dp),
                            color = if (active) colors.primary else colors.surfaceVariant,
                            contentColor = if (active) colors.onPrimary else colors.onSurfaceVariant
                        ) {
                            Row(
                                Modifier.fillMaxWidth().heightIn(min = 52.dp)
                                    .selectable(active, role = Role.RadioButton) { update(candidate) }
                                    .padding(horizontal = 12.dp, vertical = 9.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(9.dp, Alignment.CenterHorizontally)
                            ) {
                                Icon(routeIcon(candidate), contentDescription = null)
                                Text(routeLabel(candidate), style = MaterialTheme.typography.titleSmall)
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun RouteTime(whenToGo: ZonedDateTime?, irigo: Irigo, update: (ZonedDateTime?) -> Unit) {
    val context = LocalContext.current
    val shown = whenToGo ?: ZonedDateTime.now(routeZone)
    val today = shown.toLocalDate()
    val colors = MaterialTheme.colorScheme
    Column(Modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Text(
            if (whenToGo == null) "Départ maintenant" else "Départ prévu, heure de Paris",
            style = MaterialTheme.typography.titleMedium
        )
        OutlinedButton(
            modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp),
            onClick = {
                DatePickerDialog(context, { _, y, m, d ->
                    update(ZonedDateTime.of(LocalDate.of(y,m+1,d), shown.toLocalTime().withSecond(0).withNano(0), routeZone))
                }, today.year, today.monthValue - 1, today.dayOfMonth).show()
            }
        ) {
            Icon(Icons.Outlined.CalendarToday, contentDescription = null)
            Spacer(Modifier.width(10.dp))
            Text("Date du " + today.format(routeDay))
        }
        OutlinedButton(
            modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp),
            onClick = {
                TimePickerDialog(context, { _, h, minute ->
                    update(ZonedDateTime.of(today, LocalTime.of(h,minute), routeZone))
                }, shown.hour, shown.minute, true).show()
            }
        ) {
            Icon(Icons.Outlined.AccessTime, contentDescription = null)
            Spacer(Modifier.width(10.dp))
            Text("Départ à " + shown.format(routeHour))
        }
        if (whenToGo != null) {
            TextButton(onClick = { update(null) }, modifier = Modifier.heightIn(min = 48.dp)) {
                Text("Revenir à maintenant")
            }
        }
        if (today < irigo.validFrom || today > irigo.validUntil) {
            Text(
                "Date hors période. Les horaires disponibles vont du " +
                    irigo.validFrom.format(routeDay) + " au " + irigo.validUntil.format(routeDay) + ".",
                style = MaterialTheme.typography.bodyMedium, color = colors.error
            )
            TextButton(onClick = {
                update(ZonedDateTime.of(irigo.validFrom, LocalTime.of(8,0), routeZone))
            }, modifier = Modifier.heightIn(min = 48.dp)) {
                Text("Choisir le premier jour disponible")
            }
        } else {
            Text(
                "Horaires théoriques Irigo. Vérifiez les perturbations avant de partir.",
                style = MaterialTheme.typography.bodyMedium, color = colors.onSurfaceVariant
            )
        }
    }
}

@Composable
private fun RouteLookup(
    places: Places,
    near: Geo,
    field: RouteField,
    here: Place,
    onPick: (Place) -> Unit
) {
    var query by remember { mutableStateOf("") }
    var matches by remember { mutableStateOf<List<Place>?>(null) }
    var failed by remember { mutableStateOf(false) }
    val focus = remember { FocusRequester() }
    val manager = LocalFocusManager.current
    val colors = MaterialTheme.colorScheme
    val list = rememberLazyListState()
    val anchor = remember { near }
    LaunchedEffect(Unit) { focus.requestFocus() }
    LaunchedEffect(query) {
        matches = null
        failed = false
        if (query.isNotBlank()) delay(160)
        val q = query
        try {
            matches = withContext(Dispatchers.Default) { places.search(q, anchor, null, 24) }
            list.scrollToItem(0)
        } catch (e: CancellationException) {
            throw e
        } catch (_: Exception) {
            failed = true
        }
    }
    fun choose(p: Place) {
        manager.clearFocus()
        onPick(p)
    }
    Column(
        Modifier.fillMaxSize().padding(horizontal = 16.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        OutlinedTextField(
            value = query, onValueChange = { query = it.take(160) },
            label = { Text(if (field == RouteField.FROM) "Point de départ" else "Destination") },
            placeholder = { Text("Rue, lieu, commerce…") },
            leadingIcon = { Icon(Icons.Outlined.Search, contentDescription = null) },
            singleLine = true,
            keyboardOptions = KeyboardOptions(imeAction = ImeAction.Search),
            keyboardActions = KeyboardActions(onSearch = { manager.clearFocus() }),
            shape = RoundedCornerShape(18.dp),
            modifier = Modifier.fillMaxWidth().focusRequester(focus)
        )
        LazyColumn(Modifier.weight(1f), state = list, contentPadding = PaddingValues(bottom = 16.dp)) {
            item {
                TextButton(onClick = { choose(here) }, modifier = Modifier.fillMaxWidth().heightIn(min = 52.dp)) {
                    Icon(Icons.Outlined.MyLocation, contentDescription = null)
                    Spacer(Modifier.width(10.dp))
                    Text("Utiliser " + here.name.lowercase(Locale.FRANCE))
                }
            }
            item {
                when {
                    failed -> Text("Recherche indisponible.", color = colors.error)
                    matches == null -> LinearProgressIndicator(Modifier.fillMaxWidth())
                    matches?.isEmpty() == true -> Text("Aucun résultat. Essayez le nom de la rue ou de la commune.")
                    query.isBlank() -> Text("À proximité", style = MaterialTheme.typography.titleMedium)
                }
            }
            itemsIndexed(matches.orEmpty()) { _, p ->
                Column(
                    Modifier.fillMaxWidth().heightIn(min = 60.dp)
                        .clickable(onClickLabel = "Choisir ce lieu") { choose(p) }
                        .padding(vertical = 12.dp, horizontal = 4.dp)
                ) {
                    Text(p.name, style = MaterialTheme.typography.titleMedium)
                    Text(
                        p.address.ifBlank { p.category } + " · " + metres(distance(anchor,p.point)),
                        style = MaterialTheme.typography.bodyMedium, color = colors.onSurfaceVariant
                    )
                }
                HorizontalDivider()
            }
        }
    }
}

@Composable
fun Trajet(
    places: Places, origin: Geo, hasFix: Boolean, destination: Place?,
    routes: Routes, irigo: Irigo,
    onStart: (Journey, Mode, Place) -> Unit, onClose: () -> Unit
) {
    val colors = MaterialTheme.colorScheme
    val here = Place("@${origin.lat},${origin.lon}",
        if (hasFix) "Ma position" else "Le centre de la carte", origin, "Repère")
    var fixedStart by remember { mutableStateOf<Place?>(null) }
    var goal by remember(destination?.id) { mutableStateOf(destination) }
    var mode by remember { mutableStateOf(Mode.WALK) }
    var date by remember { mutableStateOf<ZonedDateTime?>(null) }
    var editing by remember { mutableStateOf<RouteField?>(null) }
    var request by remember { mutableStateOf<RouteRequest?>(null) }
    var result by remember { mutableStateOf<Journey?>(null) }
    var issue by remember { mutableStateOf<String?>(null) }
    val list = rememberLazyListState()
    val from = fixedStart ?: here
    val target = goal
    val trip = result
    val field = editing

    fun reset() {
        request = null
        result = null
        issue = null
    }
    fun closeOrBack() {
        if (editing != null) editing = null else onClose()
    }
    BackHandler { closeOrBack() }
    LaunchedEffect(request) {
        val r = request ?: return@LaunchedEffect
        val path = try {
            withContext(Dispatchers.Default) {
                if (r.profile == Mode.TRANSIT) irigo.route(r.start, r.end.point, r.time, routes)
                else routes.route(r.start, r.end.point, r.profile)
            }
        } catch (e: CancellationException) {
            throw e
        } catch (_: Exception) {
            issue = "Impossible de lire les données du réseau."
            null
        }
        if (request != r) return@LaunchedEffect
        if (path == null || path.points.size < 2 || path.meters <= 0.0) {
            if (issue == null) issue = if (r.profile == Mode.TRANSIT)
                "Aucune liaison trouvée. Essayez une autre heure ou un arrêt proche."
            else "Aucun trajet trouvé. Rapprochez le départ ou l’arrivée du réseau accessible."
        } else {
            result = path
        }
        request = null
    }
    LaunchedEffect(result, issue) {
        if (result != null || issue != null) list.scrollToItem(2)
    }
    Surface(Modifier.fillMaxSize(), color = colors.background) {
        Column(
            Modifier.fillMaxSize().windowInsetsPadding(WindowInsets.safeDrawing).imePadding()
        ) {
            Row(
                Modifier.fillMaxWidth().padding(horizontal = 8.dp, vertical = 6.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                IconButton(onClick = { closeOrBack() }) {
                    if (field == null) Icon(Icons.Outlined.Close, contentDescription = "Fermer l’itinéraire")
                    else Icon(Icons.Outlined.ArrowBack, contentDescription = "Retour à l’itinéraire")
                }
                Text(
                    when (field) {
                        null -> "Itinéraire"
                        RouteField.FROM -> "Choisir le départ"
                        RouteField.TO -> "Choisir l’arrivée"
                    },
                    style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold,
                    modifier = Modifier.weight(1f).semantics { heading() }
                )
            }
            if (field != null) {
                RouteLookup(places, origin, field, here) { p ->
                    reset()
                    if (field == RouteField.FROM) fixedStart = if (p === here) null else p
                    else goal = p
                    editing = null
                }
            } else {
                LazyColumn(
                    modifier = Modifier.fillMaxWidth().weight(1f),
                    state = list,
                    contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 6.dp, bottom = 28.dp),
                    verticalArrangement = Arrangement.spacedBy(16.dp)
                ) {
                    item {
                        Surface(shape = RoundedCornerShape(22.dp),color = colors.surfaceContainer) {
                            Row(
                                Modifier.fillMaxWidth().padding(end = 4.dp, top = 4.dp, bottom = 4.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Column(Modifier.weight(1f)) {
                                    RouteStop("Départ", from.name, Icons.Outlined.TripOrigin) {
                                        editing = RouteField.FROM
                                    }
                                    HorizontalDivider(Modifier.padding(start = 46.dp, end = 10.dp))
                                    RouteStop("Arrivée", target?.name ?: "Choisir une destination", Icons.Outlined.Place) {
                                        editing = RouteField.TO
                                    }
                                }
                                IconButton(
                                    enabled = target != null,
                                    onClick = {
                                        reset()
                                        fixedStart = target
                                        goal = from
                                    }
                                ) {
                                    Icon(Icons.Outlined.SwapVert, "Inverser le départ et l’arrivée")
                                }
                            }
                        }
                    }
                    item {
                        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            RouteModes(mode) { next ->
                                if (mode != next) {
                                    reset()
                                    mode = next
                                }
                            }
                            if (mode == Mode.TRANSIT) {
                                RouteTime(date,irigo) { next ->
                                    reset()
                                    date = next
                                }
                            }
                        }
                    }
                    item {
                        if (trip != null && target != null) {
                            Surface(
                                shape = RoundedCornerShape(22.dp), color = colors.primaryContainer,
                                modifier = Modifier.fillMaxWidth()
                            ) {
                                Column(
                                    Modifier.padding(18.dp).semantics { liveRegion = LiveRegionMode.Polite },
                                    verticalArrangement = Arrangement.spacedBy(10.dp)
                                ) {
                                    Text(
                                        routeLabel(mode) + " · " + metres(trip.meters),
                                        style = MaterialTheme.typography.titleMedium
                                    )
                                    Text(duration(trip.seconds), style = MaterialTheme.typography.headlineMedium,
                                        fontWeight = FontWeight.Bold)
                                    if (trip.note.isNotBlank()) Text(trip.note, style = MaterialTheme.typography.bodyMedium)
                                    Button(
                                        onClick = { onStart(trip,mode,target) },
                                        modifier = Modifier.fillMaxWidth().heightIn(min = 52.dp)
                                    ) {
                                        Icon(Icons.Outlined.Navigation, contentDescription = null)
                                        Spacer(Modifier.width(8.dp))
                                        Text(if (fixedStart == null && hasFix && (mode != Mode.TRANSIT || date == null))
                                            "Démarrer" else "Voir le trajet sur la carte")
                                    }
                                    TextButton(
                                        onClick = { reset() },
                                        modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp)
                                    ) { Text("Modifier le trajet") }
                                }
                            }
                        } else {
                            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                                issue?.let { message ->
                                    Text(message, color = colors.error,
                                        modifier = Modifier.semantics { liveRegion = LiveRegionMode.Polite })
                                }
                                Button(
                                    enabled = request == null,
                                    modifier = Modifier.fillMaxWidth().heightIn(min = 54.dp),
                                    onClick = {
                                        reset()
                                        when {
                                            target == null -> editing = RouteField.TO
                                            distance(from.point,target.point) < 5 -> issue = "Choisissez deux points distincts."
                                            else -> request = RouteRequest(from.point,target,mode,date ?: ZonedDateTime.now(routeZone))
                                        }
                                    }
                                ) {
                                    if (request != null) {
                                        CircularProgressIndicator(Modifier.size(20.dp), color = colors.onPrimary, strokeWidth = 2.dp)
                                        Spacer(Modifier.width(10.dp))
                                        Text("Calcul du trajet…")
                                    } else Text(if (target == null) "Choisir une destination" else "Calculer l’itinéraire")
                                }
                                if (fixedStart == null && !hasFix) {
                                    Text(
                                        "Le départ correspond au centre de la carte. Touchez Départ pour choisir un autre lieu.",
                                        style = MaterialTheme.typography.bodyMedium, color = colors.onSurfaceVariant
                                    )
                                }
                            }
                        }
                    }
                    if (trip != null) {
                        item {
                            Text(
                                "Étapes", style = MaterialTheme.typography.titleLarge,
                                modifier = Modifier.semantics { heading() }
                            )
                        }
                        itemsIndexed(trip.steps) { index, step ->
                            Row(
                                Modifier.fillMaxWidth().semantics(mergeDescendants = true) {},
                                horizontalArrangement = Arrangement.spacedBy(12.dp),
                                verticalAlignment = Alignment.CenterVertically
                            ) {
                                Surface(shape = CircleShape, color = colors.secondaryContainer) {
                                    Box(Modifier.sizeIn(minWidth = 36.dp, minHeight = 36.dp), contentAlignment = Alignment.Center) {
                                        Text((index + 1).toString(), Modifier.padding(6.dp), style = MaterialTheme.typography.labelLarge)
                                    }
                                }
                                Text(step.instruction, style = MaterialTheme.typography.bodyLarge, modifier = Modifier.weight(1f))
                            }
                        }
                    }
                }
            }
        }
    }
}
