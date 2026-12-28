package fr.angersloire.carte

import java.io.DataInputStream
import java.io.InputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.util.concurrent.atomic.AtomicInteger
import java.time.LocalDate
import java.time.ZoneId
import java.time.ZonedDateTime
import java.time.format.DateTimeFormatter
import java.time.temporal.TemporalAdjusters
import java.util.Locale
import kotlin.math.ceil
import kotlin.math.roundToInt

private object IrigoNatif {
    val charge by lazy { runCatching { System.loadLibrary("services") }.isSuccess }
    external fun choisir(horaires: ByteBuffer): IntArray?
}

/**
 * Horaires théoriques GTFS. Index immuable, utilisable sur un thread de calcul.
 * Les recherches gardent leurs propres étiquettes et leurs parcours piétons.
 */
class Irigo internal constructor(input: InputStream, private val natif: Boolean) {
    constructor(input: InputStream) : this(input, true)
    private val compteur = AtomicInteger()
    internal val choixNatifs get() = compteur.get()
    private class Stop(val name: String, val point: Geo, val transfers: IntArray)
    private class Line(
        val name: String, val direction: String, val schematic: Boolean,
        val stop: IntArray, val access: IntArray, val at: IntArray, val path: IntArray
    )
    private class Trip(
        val calendar: ByteArray, val line: Line, val arr: IntArray, val dep: IntArray
    )
    private class Run(val trip: Trip, val shift: Int)
    private class Window(
        val date: LocalDate, val sample: Boolean, val now: Int, val runs: List<Run>
    ) {
        fun notice() = (if (sample) "Exemple hors période du " else "Horaires théoriques du ") +
            date.format(DateTimeFormatter.ofPattern("EEEE d MMMM uuuu", Locale.FRANCE))
    }

    val validFrom: LocalDate
    val validUntil: LocalDate
    private val stops: Array<Stop>
    private val trips: Array<Trip>
    private val zone = ZoneId.of("Europe/Paris")

    init {
        val src = DataInputStream(input.buffered(65536))
        fun small() = src.readUnsignedShort()
        fun text() = String(ByteArray(small()).also { src.readFully(it) }, Charsets.UTF_8)
        check(src.readInt() == 0x49524732) { "Index des horaires Irigo incompatible" }
        validFrom = LocalDate.ofEpochDay(src.readInt().toLong())
        val days = small()
        validUntil = validFrom.plusDays(days - 1L)
        stops = Array(small()) {
            val name = text()
            val geo = Geo(src.readInt() / 1e6, src.readInt() / 1e6)
            Stop(name, geo, IntArray(small() * 2) { small() })
        }
        val calendars = Array(small()) { ByteArray(days).also { src.readFully(it) } }
        val lines = Array(small()) {
            val label = text()
            val headsign = text()
            val schematic = src.readBoolean()
            val count = small()
            val codes = IntArray(count)
            val access = IntArray(count)
            val indices = IntArray(count)
            repeat(count) { i ->
                codes[i] = small()
                access[i] = src.readUnsignedByte()
                indices[i] = small()
            }
            Line(label, headsign, schematic, codes, access, indices, IntArray(small() * 2) { src.readInt() })
        }
        trips = Array(src.readInt()) {
            val first = src.readInt()
            val cal = calendars[small()]
            val line = lines[small()]
            val arr = IntArray(line.stop.size)
            val dep = IntArray(line.stop.size)
            repeat(line.stop.size) { i ->
                arr[i] = first + small()
                dep[i] = first + small()
            }
            Trip(cal, line, arr, dep)
        }
        check(src.read() == -1) { "Index des horaires Irigo invalide" }
    }

    private fun window(time: ZonedDateTime): Window {
        val local = time.withZoneSameInstant(zone)
        val requested = local.toLocalDate()
        // Milieu du calendrier, même jour de semaine. L'exemple reste daté à l'écran.
        val sample = requested < validFrom || requested > validUntil
        val day = if (sample) {
            val middle = LocalDate.ofEpochDay((validFrom.toEpochDay() + validUntil.toEpochDay()) / 2)
            middle.with(TemporalAdjusters.previousOrSame(requested.dayOfWeek))
        } else requested
        val now = local.toLocalTime().toSecondOfDay()
        val runs = ArrayList<Run>()
        for (delta in -1..1) {
            val idx = (day.toEpochDay() - validFrom.toEpochDay()).toInt() + delta
            val shift = delta * DAY
            for (trip in trips) {
                if (trip.arr[0] + shift > now + HORIZON) break
                if (trip.arr.last() + shift < now) continue
                if (idx in trip.calendar.indices && trip.calendar[idx].toInt() == 1) {
                    runs.add(Run(trip, shift))
                }
            }
        }
        return Window(day, sample, now, runs)
    }

    private fun clock(value: Int): String {
        val t = value % DAY
        val text = String.format(Locale.FRANCE, "%02d h %02d", t / 3600, t / 60 % 60)
        return text + (if (t % 60 == 0) "" else " min " + (t % 60).toString().padStart(2, '0') + " s") +
            (if (value >= DAY) " (lendemain)" else "")
    }

    /** Départs de proximité, non filtrés par temps de marche. */
    fun nextDepartures(position: Geo, departure: ZonedDateTime, limit: Int = 6): List<String> =
        departures(position, departure, limit, null)

    /** Après la marge de correspondance, contrôler la marche sur les huit quais les plus proches. */
    fun correspondances(position: Geo, ready: ZonedDateTime, routes: Routes): List<String> {
        if (window(ready).sample) return emptyList()
        val walks = IntArray(stops.size) { BLOCKED }
        val candidates = stops.indices.map { it to distance(position, stops[it].point) }
            .filter { it.second <= 350 }.sortedBy { it.second }.take(8)
        for ((i, d) in candidates) {
            if (d <= 12) {
                walks[i] = ceil(d / WALK_SPEED).toInt()
                continue
            }
            val end = stops[i].point
            val path = routes.route(position, end, Mode.WALK) ?: continue
            if (path.points.isEmpty() || path.meters > 550) continue
            val a = distance(position, path.points.first())
            val b = distance(end, path.points.last())
            if (maxOf(a, b) > 65) continue
            walks[i] = ceil((a + b) / WALK_SPEED).toInt() +
                maxOf(path.seconds, ceil(path.meters / WALK_SPEED).toInt())
        }
        return departures(position, ready, 4, walks)
    }

    private fun departures(position: Geo, departure: ZonedDateTime, limit: Int, walks: IntArray?): List<String> {
        if (limit <= 0) return emptyList()
        val w = window(departure)
        val meters = stops.map { distance(position, it.point).roundToInt() }
        val radius = maxOf(380, (meters.minOrNull() ?: return emptyList()) + 150).coerceAtMost(1000)
        data class Passing(val time: Int, val code: Int, val line: Line)
        val list = ArrayList<Passing>()
        for (run in w.runs) {
            val t = run.trip
            var best = -1
            for (i in 0 until t.line.stop.lastIndex) {
                val id = t.line.stop[i]
                val sec = t.dep[i] + run.shift
                if (sec < w.now || sec > w.now + HORIZON || t.line.access[i] and 1 != 0) continue
                if (walks != null && sec < w.now + walks[id]) continue
                if (meters[id] <= radius && (best < 0 || meters[id] < meters[t.line.stop[best]])) best = i
            }
            if (best >= 0) list.add(Passing(t.dep[best] + run.shift, t.line.stop[best], t.line))
        }
        return list.sortedWith(compareBy<Passing> { it.time }.thenBy { meters[it.code] })
            .take(limit.coerceAtMost(50)).map { p ->
                val date = if (w.sample) "Exemple du " + w.date.format(DateTimeFormatter.ofPattern("dd/MM/uuuu")) + " · " else ""
                date + clock(p.time) + " · " + p.line.name + " vers " + p.line.direction +
                    " · " + stops[p.code].name + if (walks == null) " à " + meters[p.code] + " m"
                    else if (walks[p.code] <= 10) " · sur place" else " · " + ceil(walks[p.code] / 60.0).toInt() + " min à pied"
            }
    }

    private class Ride(val previous: Ride?, val run: Run, val from: Int, val to: Int) {
        val line = run.trip.line
        val start = line.stop[from]
        val end = line.stop[to]
        val board = run.trip.dep[from] + run.shift
        val alight = run.trip.arr[to] + run.shift
    }
    private class Label(val at: Int, val walk: Int, val ride: Ride?)
    private class Option(val ride: Ride, val cost: Int)
    private class Walk(val seconds: Int, val points: List<Geo>, val steps: List<Step>)

    /**
     * Trois prises au maximum. Les marches d'une solution sont toujours
     * contrôlées sur le réseau piéton avant restitution, sauf les accès ≤ 12 m.
     */
    fun route(start: Geo, end: Geo, departure: ZonedDateTime, routes: Routes, tramOnly:Boolean=false): Journey? {
        val raw = window(departure)
        val w=if(tramOnly)Window(raw.date,raw.sample,raw.now,
            raw.runs.filter{it.trip.line.name.startsWith("Tram ")}) else raw
        if (w.runs.isEmpty()) return null
        val n = stops.size
        val approach = IntArray(n) { ceil(distance(start, stops[it].point)).toInt() }
        val exit = IntArray(n) { ceil(distance(end, stops[it].point)).toInt() }
        if (approach.none { it <= RADIUS } || exit.none { it <= RADIUS }) return null
        val known = HashMap<Int, Walk>()
        fun key(a: Int, b: Int) = (a + 1) * (n + 1) + b + 1
        fun estimate(a: Int, b: Int, meters: Int): Int =
            known[key(a,b)]?.seconds ?: ceil(meters * 1.28 / WALK_SPEED).toInt()

        fun choisirKotlin(): Ride? {
            // Les correspondances se propagent au tour suivant, jamais dans le même tour.
            var ready = arrayOfNulls<Label>(n)
            for (i in 0 until n) if (approach[i] <= RADIUS) {
                val s = estimate(-1, i, approach[i])
                if (s < BLOCKED) ready[i] = Label(w.now + s + BOARD, s, null)
            }
            var best: Option? = null
            for (round in 0..2) {
                val reached = arrayOfNulls<Label>(n)
                for (run in w.runs) {
                    val trip = run.trip
                    val line = trip.line
                    var boarded: Label? = null
                    var from = 0
                    for (i in line.stop.indices) {
                        val stop = line.stop[i]
                        val arr = trip.arr[i] + run.shift
                        if (arr > w.now + HORIZON || arr > (best?.cost ?: Int.MAX_VALUE)) break
                        val onBoard = boarded
                        if (onBoard != null && line.access[i] and 2 == 0) {
                            val prior = reached[stop]
                            if (prior == null || arr < prior.at || arr == prior.at && onBoard.walk < prior.walk) {
                                reached[stop] = Label(arr, onBoard.walk, Ride(onBoard.ride, run, from, i))
                            }
                        }
                        val can = ready[stop] ?: continue
                        if (can.at <= trip.dep[i] + run.shift && line.access[i] and 1 == 0 &&
                            can.ride?.run !== run && (onBoard == null || can.walk < onBoard.walk)) {
                            boarded = can
                            from = i
                        }
                    }
                }
                ready = arrayOfNulls(n)
                for (i in 0 until n) {
                    val arrived = reached[i] ?: continue
                    if (exit[i] <= RADIUS) {
                        val s = estimate(i, -1, exit[i])
                        val cost = arrived.at + s + (arrived.walk + s) / 2 + round * 120
                        if (s < BLOCKED && cost < (best?.cost ?: Int.MAX_VALUE)) {
                            best = Option(checkNotNull(arrived.ride), cost)
                        }
                    }
                    if (round == 2) continue
                    val near = stops[i].transfers
                    for (k in -1 until near.size / 2) {
                        val j = if (k < 0) i else near[k*2]
                        val seconds = if (k < 0) 0 else estimate(i, j, near[k*2+1])
                        val at = arrived.at + TRANSFER + seconds
                        if (seconds >= BLOCKED || at >= (best?.cost ?: Int.MAX_VALUE)) continue
                        val prior = ready[j]
                        val walk = arrived.walk + seconds
                        if (prior == null || at < prior.at || at == prior.at && walk < prior.walk) {
                            ready[j] = Label(at, walk, arrived.ride)
                        }
                    }
                }
            }
            return best?.ride
        }


        // Une seule copie contiguë de la fenêtre par itinéraire. Seuls les
        // temps de marche peuvent changer après contrôle sur la voirie.
        val motsMarche = stops.sumOf { 3 + it.transfers.size }
        var index = if (natif && IrigoNatif.charge) {
            val taille = 7L + motsMarche + w.runs.sumOf { 1L + it.trip.arr.size * 4L }
            if (taille > 8_000_000L) null else try {
                ByteBuffer.allocateDirect(taille.toInt() * 4).order(ByteOrder.nativeOrder()).also { buffer ->
                    val p = buffer.asIntBuffer()
                    p.put(n).put(w.runs.size).put(w.now).put(BOARD).put(TRANSFER).put(HORIZON).put(BLOCKED)
                    p.position(7 + motsMarche)
                    for (run in w.runs) {
                        val t = run.trip
                        p.put(t.arr.size)
                        for (i in t.arr.indices) {
                            p.put(t.line.stop[i]).put(t.line.access[i])
                            p.put(t.arr[i] + run.shift).put(t.dep[i] + run.shift)
                        }
                    }
                }
            } catch (_: OutOfMemoryError) { null }
        } else null

        fun choose(): Ride? {
            val buffer = index ?: return choisirKotlin()
            val p = buffer.asIntBuffer()
            p.position(7)
            for (i in stops.indices) {
                val near = stops[i].transfers
                p.put(if (approach[i] <= RADIUS) estimate(-1, i, approach[i]) else BLOCKED)
                p.put(if (exit[i] <= RADIUS) estimate(i, -1, exit[i]) else BLOCKED)
                p.put(near.size / 2)
                for (k in near.indices step 2) {
                    val j = near[k]
                    p.put(j).put(estimate(i, j, near[k+1]))
                }
            }
            // Un tableau vide signifie qu'aucune course ne convient.
            // null signale un moteur absent ou un paquet incompatible.
            val result = try { IrigoNatif.choisir(buffer) } catch (_: LinkageError) { null }
            if (result == null || result.size > 9 || result.size % 3 != 0) {
                index = null
                return choisirKotlin()
            }
            var ride: Ride? = null
            for (i in result.indices step 3) {
                val run = w.runs.getOrNull(result[i]) ?: return choisirKotlin()
                val from = result[i+1]
                val to = result[i+2]
                if (from < 0 || from >= to || to >= run.trip.arr.size) return choisirKotlin()
                ride = Ride(ride, run, from, to)
            }
            compteur.incrementAndGet()
            return ride
        }

        fun checkWalk(a: Int, b: Int): Walk {
            val origin = if (a == -1) start else stops[a].point
            val destination = if (b == -1) end else stops[b].point
            val gap = distance(origin, destination)
            if (gap <= 12) return Walk(ceil(gap / WALK_SPEED).toInt(), listOf(origin, destination), emptyList())
            val j = routes.route(origin, destination, Mode.WALK)
            if (j == null || j.points.isEmpty()) return Walk(BLOCKED, emptyList(), emptyList())
            val inGap = distance(origin, j.points.first())
            val outGap = distance(destination, j.points.last())
            if (maxOf(inGap, outGap) > 65 || j.meters > (if (a < 0 || b < 0) 2000 else 550)) {
                return Walk(BLOCKED, emptyList(), emptyList())
            }
            val sec = ceil((inGap + outGap) / WALK_SPEED).toInt() +
                maxOf(j.seconds, ceil(j.meters / WALK_SPEED).toInt())
            return Walk(sec, j.points, j.steps)
        }

        // La première passe utilise des estimations. Un détour, une rive
        // infranchissable ou un départ manqué provoque une nouvelle recherche.
        for (pass in 0 until 12) {
            val last = choose() ?: return null
            val rides = generateSequence(last) { it.previous }.toList().asReversed()
            var from = -1
            var at = w.now
            var feasible = true
            val walks = ArrayList<Walk>()
            for (ride in rides) {
                val walk = known.getOrPut(key(from, ride.start)) { checkWalk(from, ride.start) }
                walks.add(walk)
                val margin = if (from < 0) BOARD else TRANSFER
                if (at + walk.seconds + margin > ride.board) feasible = false
                at = ride.alight
                from = ride.end
            }
            val final = known.getOrPut(key(from, -1)) { checkWalk(from, -1) }
            if (!feasible || final.seconds >= BLOCKED) continue
            walks.add(final)
            return render(start, end, w, rides, walks, last.alight + final.seconds)
        }
        return null
    }

    private fun render(
        start: Geo, end: Geo, window: Window, rides: List<Ride>, walks: List<Walk>, arrive: Int
    ): Journey {
        val path = arrayListOf(start)
        val steps = ArrayList<Step>()
        var meters = 0.0
        fun add(point: Geo) {
            val gap = distance(path.last(), point)
            if (gap > 0.01) {
                meters += gap
                path.add(point)
            }
        }
        fun prompt(text: String) {
            if (steps.isNotEmpty() && steps.last().at == path.lastIndex) {
                steps[steps.lastIndex] = Step(path.lastIndex, steps.last().instruction + ". " + text)
            } else steps.add(Step(path.lastIndex, text))
        }
        fun walk(w: Walk, destination: Geo, label: String) {
            if (w.seconds > 0) {
                val duration = if (w.seconds < 60) w.seconds.toString() + " s" else ceil(w.seconds / 60.0).toInt().toString() + " min"
                prompt("Marcher $label · $duration")
                var step = 0
                for ((i, p) in w.points.withIndex()) {
                    add(p)
                    while (step < w.steps.size && w.steps[step].at <= i) {
                        val s = w.steps[step++]
                        if (s.at > 0 && s.at < w.points.lastIndex) prompt(s.instruction)
                    }
                }
            }
            add(destination)
        }

        for ((i, ride) in rides.withIndex()) {
            val line = ride.line
            val from = stops[ride.start]
            val to = stops[ride.end]
            walk(walks[i], from.point, "vers ${from.name}")
            val count = ride.to - ride.from
            val leg = if (count == 1) "1 arrêt" else "$count arrêts"
            prompt("${clock(ride.board)} · ${from.name} · ${line.name} vers ${line.direction} · $leg jusqu’à ${to.name}")
            for (k in line.at[ride.from]..line.at[ride.to]) {
                add(Geo(line.path[2*k] / 1e6, line.path[2*k+1] / 1e6))
            }
            add(to.point)
            prompt("${clock(ride.alight)} · Descendre à ${to.name}")
        }
        walk(walks.last(), end, "jusqu’à destination")
        prompt("Arrivée à ${clock(arrive)}")
        val note = window.notice() + " · Irigo · " + rides.joinToString(" puis ") { it.line.name } +
            " · arrivée à " + clock(arrive) +
            if (rides.any { it.line.schematic }) " · tracé partiellement schématique" else ""
        return Journey(path, meters, arrive - window.now, steps, note)
    }

    /** Lignes desservant le quai de tram le plus proche, indépendamment de l'heure. */
    fun tramAccess(point:Geo):Pair<String,Geo>? {
        val lines=trips.asSequence().map{it.line}.distinct().filter{it.name.startsWith("Tram ")}.toList()
        val nearby=lines.flatMap{it.stop.toList()}.distinct().minByOrNull{distance(point,stops[it].point)}?:return null
        val stop=stops[nearby]
        if(distance(point,stop.point)>1000)return null
        val services=lines.filter{line->line.stop.any{stops[it].name==stop.name && distance(stops[it].point,stop.point)<120}}
            .map{it.name}.distinct().sorted().joinToString(" · ")
        return (stop.name+" · "+services) to stop.point
    }

    private companion object {
        const val DAY = 86400
        const val HORIZON = 9 * 3600
        const val WALK_SPEED = 1.2
        const val RADIUS = 1400
        const val BOARD = 45
        const val TRANSFER = 90
        const val BLOCKED = 1_000_000
    }
}
