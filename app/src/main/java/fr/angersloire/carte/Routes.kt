package fr.angersloire.carte

import java.io.DataInputStream
import java.io.InputStream
import java.util.PriorityQueue
import kotlin.math.*

/**
 * Graphe local orienté. Les arcs 2*i et 2*i+1 suivent le même tracé en sens
 * opposés. Les niveaux distincts d'un pont ne sont jamais soudés en XY.
 * Appeler hors du thread d'affichage, y compris pour le chargement.
 */
class Routes(input: InputStream) {
    private val source: IntArray
    private val shape: IntArray
    private val x: FloatArray
    private val y: FloatArray
    private val label: CharArray
    private val names: Array<String>
    private val lengths: FloatArray
    private val flags: ByteArray
    private val access: ByteArray
    private val speed: ByteArray
    private val weight: ByteArray
    private val signals: ByteArray
    private val outgoing: IntArray
    private val offsets: IntArray
    private val minCol: Int
    private val minRow: Int
    private val cols: Int
    private val rows: Int
    private val cells: IntArray
    private val cellLinks: IntArray

    private class Ban(val mask: Int, val chain: IntArray)
    private val bans = HashMap<Int, MutableList<Ban>>()
    // Espace de travail réutilisé pour les différentes marches d'un trajet Irigo.
    private val best: DoubleArray
    private val prev: IntArray
    private val touched: IntArray
    private var used = 0

    init {
        DataInputStream(input.buffered(64 * 1024)).use { data ->
            require(data.readInt() == 0x414c4331) { "Format du graphe inconnu" }
            val vertices = data.readInt()
            val links = data.readInt()
            val points = data.readInt()
            val nameCount = data.readInt()
            val ruleCount = data.readInt()
            minCol = data.readInt()
            minRow = data.readInt()
            cols = data.readInt()
            rows = data.readInt()
            cellLinks = IntArray(data.readInt())
            names = Array(nameCount) {
                val b = ByteArray(data.readUnsignedShort())
                data.readFully(b)
                String(b, Charsets.UTF_8)
            }
            signals = ByteArray(vertices)
            data.readFully(signals)
            source = IntArray(links * 2)
            shape = IntArray(links + 1)
            label = CharArray(links)
            lengths = FloatArray(links)
            flags = ByteArray(links)
            access = ByteArray(links)
            speed = ByteArray(links * 3)
            weight = ByteArray(links * 3)
            offsets = IntArray(vertices + 1)
            for (i in 0 until links) {
                source[i * 2] = data.readInt()
                source[i * 2 + 1] = data.readInt()
                shape[i + 1] = shape[i] + data.readUnsignedShort()
                label[i] = data.readChar()
                data.readFully(speed, i * 3, 3)
                flags[i] = data.readByte()
                access[i] = data.readByte()
                data.readFully(weight, i * 3, 3)
                lengths[i] = data.readFloat()
            }
            check(shape.last() == points)
            x = FloatArray(points)
            y = FloatArray(points)
            for (i in x.indices) {
                x[i] = data.readFloat()
                y[i] = data.readFloat()
            }
            repeat(ruleCount) {
                val bits = data.readUnsignedByte()
                val chain = IntArray(data.readUnsignedByte()) { data.readInt() }
                bans.getOrPut(chain.last()) { mutableListOf() }.add(Ban(bits, chain))
            }
            cells = IntArray(rows * cols + 1)
            for (i in 0 until rows * cols) {
                cells[i + 1] = cells[i] + data.readUnsignedShort()
                for (j in cells[i] until cells[i + 1]) cellLinks[j] = data.readInt()
            }
            require(cells.last() == cellLinks.size && data.read() < 0)
            for (i in source.indices) if (mask(i) != 0) offsets[source[i] + 1]++
            for (i in 1 until offsets.size) offsets[i] += offsets[i - 1]
            outgoing = IntArray(offsets.last())
            val next = offsets.copyOf()
            for (i in source.indices) if (mask(i) != 0) outgoing[next[source[i]]++] = i
            best = DoubleArray(source.size) { Double.POSITIVE_INFINITY }
            prev = IntArray(source.size)
            touched = IntArray(source.size)
        }
    }

    private fun mask(arc: Int) = (access[arc / 2].toInt() ushr ((arc and 1) * 3)) and 7
    private fun has(arc: Int, flag: Int) = flags[arc / 2].toInt() and flag != 0
    private fun name(arc: Int) = names[label[arc / 2].code]
    private val sy = Math.PI * 6371008.8 / 180.0
    private val sx = sy * cos(Math.toRadians(47.47))
    private fun geo(px: Double, py: Double) = Geo(47.47 + py / sy, -.555 + px / sx)
    private fun point(i: Int) = geo(x[i].toDouble(), y[i].toDouble())

    private class Snap(
        val link: Int, val index: Int, val x: Double, val y: Double,
        val offset: Double, val gap: Double
    )

    /** Projection sur un segment orienté autorisé, pas sur le nœud le plus proche. */
    private fun nearest(g: Geo, mode: Int): Snap? {
        val px = (g.lon + .555) * sx
        val py = (g.lat - 47.47) * sy
        if (!px.isFinite() || !py.isFinite() || abs(px) > 50000 || abs(py) > 50000) return null
        val col = floor(px / 320).toInt() - minCol
        val row = floor(py / 320).toInt() - minRow
        val limit = if (mode == 2) 400.0 else 250.0
        val span = if (mode == 2) 2 else 1
        val bit = 1 shl mode
        var result: Snap? = null
        var minimum = Double.POSITIVE_INFINITY
        for (r in max(0, row - span)..min(rows - 1, row + span)) {
            for (c in max(0, col - span)..min(cols - 1, col + span)) {
                val cell = r * cols + c
                for (a in cells[cell] until cells[cell + 1]) {
                    val link = cellLinks[a]
                    val arc = link * 2
                    if ((mask(arc) or mask(arc + 1)) and bit == 0) continue
                    // Une voie rapide ne doit pas attirer un lieu situé sur une desserte.
                    val penalty = if (has(arc, 8)) 16.0 else if (has(arc, 2)) 4.0 else 0.0
                    var along = 0.0
                    for (i in shape[link] until shape[link + 1] - 1) {
                        val ax = x[i].toDouble()
                        val ay = y[i].toDouble()
                        val dx = x[i + 1] - ax
                        val dy = y[i + 1] - ay
                        val sq = dx * dx + dy * dy
                        if (sq < 1e-10) continue
                        val t = (((px - ax) * dx + (py - ay) * dy) / sq).coerceIn(0.0, 1.0)
                        val qx = ax + t * dx
                        val qy = ay + t * dy
                        val d = sqrt((px - qx) * (px - qx) + (py - qy) * (py - qy))
                        val length = sqrt(sq)
                        if (d <= limit && d + penalty < minimum) {
                            minimum = d + penalty
                            result = Snap(link, i, qx, qy, min(along + t * length, lengths[link].toDouble()), d)
                        }
                        along += length
                    }
                }
            }
        }
        return result
    }

    private fun banned(arc: Int, previous: Int, bit: Int): Boolean {
        if (bit == 1) return false
        if (arc == (previous xor 1)) return true
        val list = bans[arc] ?: return false
        for (ban in list) {
            if (ban.mask and bit == 0) continue
            var k = ban.chain.size - 2
            var incoming = previous
            while (k >= 0 && incoming >= 0 && ban.chain[k] == incoming) {
                incoming = prev[incoming]
                k--
            }
            if (k < 0) return true
        }
        return false
    }

    private class State(val arc: Int, val cost: Double, val priority: Double): Comparable<State> {
        override fun compareTo(other: State) = priority.compareTo(other.priority)
    }

    private fun seconds(arc: Int, mode: Int, meters: Double, weighted: Boolean): Double {
        val k = arc / 2 * 3 + mode
        val unit = when (mode) { 0 -> 36.0; 1 -> 7.2; else -> 3.6 }
        val rate = if (weighted) (weight[k].toInt() and 255) * .01 else 1.0
        return meters * unit * rate / speed[k]
    }

    private fun delay(arc: Int, next: Int, mode: Int): Double {
        val wait = when (signals[source[next]].toInt()) {
            1 -> if (mode == 0) 7.0 else 12.0
            2 -> if (mode == 2) 4.0 else 0.0
            3 -> if (mode == 2) 1.5 else 0.0
            else -> 0.0
        }
        val turn = when {
            mode == 0 -> 0.0
            has(next, 2) && !has(arc, 2) -> 3.0
            has(next, 2) || has(arc, 2) -> 0.0
            label[arc / 2] != label[next / 2] -> if (mode == 2) 3.0 else 1.0
            else -> 0.0
        }
        return wait + turn
    }

    private fun heuristic(arc: Int, goal: Snap, mode: Int): Double {
        val i = if (arc and 1 == 0) shape[arc / 2 + 1] - 1 else shape[arc / 2]
        val dx = x[i] - goal.x
        val dy = y[i] - goal.y
        return sqrt(dx * dx + dy * dy) * when (mode) {
            0 -> 3.6 / 4.71
            1 -> 3.6 / 16.51
            else -> 3.6 / 110
        }
    }

    /** Le verrou protège les tableaux de recherche, sans conserver de coordonnées de l'utilisateur. */
    @Synchronized
    fun route(start: Geo, end: Geo, mode: Mode): Journey? {
        val m = when (mode) { Mode.WALK -> 0; Mode.BIKE -> 1; Mode.CAR -> 2; else -> return null }
        val bit = 1 shl m
        val origin = nearest(start, m) ?: return null
        val goal = nearest(end, m) ?: return null
        for (i in 0 until used) best[touched[i]] = Double.POSITIVE_INFINITY
        used = 0
        val queue = PriorityQueue<State>()
        var winner = Double.POSITIVE_INFINITY
        var finalArc = -1
        var beforeGoal = -1

        fun visit(arc: Int, previous: Int, price: Double, from: Double) {
            if (mask(arc) and bit == 0) return
            val signed = if (arc and 1 == 0) 1 else -1
            if (arc / 2 == goal.link) {
                val meters = (goal.offset - from) * signed
                if (meters >= -.001) {
                    val score = price + seconds(arc, m, max(0.0, meters), true)
                    if (score < winner) {
                        winner = score
                        finalArc = arc
                        beforeGoal = previous
                    }
                }
            }
            val meters = if (signed > 0) lengths[arc / 2] - from else from
            val priceAtEnd = price + seconds(arc, m, meters, true)
            if (priceAtEnd >= best[arc]) return
            val priority = priceAtEnd + heuristic(arc, goal, m)
            if (priority >= winner) return
            if (best[arc].isInfinite()) touched[used++] = arc
            best[arc] = priceAtEnd
            prev[arc] = previous
            queue.add(State(arc, priceAtEnd, priority))
        }

        for (a in origin.link * 2..origin.link * 2 + 1) visit(a, -1, 0.0, origin.offset)
        while (queue.isNotEmpty()) {
            val state = queue.remove()
            if (state.priority >= winner) break
            val arc = state.arc
            if (state.cost != best[arc]) continue
            val node = source[arc xor 1]
            for (j in offsets[node] until offsets[node+1]) {
                val next = outgoing[j]
                if (mask(next) and bit == 0) continue
                val from = if (next and 1 == 0) 0.0 else lengths[next / 2].toDouble()
                val atEnd = next / 2 == goal.link && abs(from - goal.offset) < .01
                val atStart = state.cost < .01
                if (!atEnd && !atStart && banned(next, arc, bit)) continue
                val price = state.cost + if (atEnd || atStart) 0.0 else delay(arc, next, m)
                visit(next, arc, price, from)
            }
        }
        if (finalArc < 0) return null
        val path = mutableListOf(finalArc)
        var a = beforeGoal
        while (a >= 0) {
            path.add(a)
            a = prev[a]
        }
        path.reverse()
        return describe(path, origin, goal, m)
    }

    private fun choices(arc: Int, mode: Int): Int {
        val v = source[arc xor 1]
        var n = 0
        for (i in offsets[v] until offsets[v + 1]) {
            val item = outgoing[i]
            if ((item xor 1) != arc && mask(item) and (1 shl mode) != 0) n++
        }
        return n
    }

    private fun describe(path: List<Int>, origin: Snap, goal: Snap, mode: Int): Journey {
        val points = mutableListOf(geo(origin.x, origin.y))
        val starts = mutableListOf<Int>()
        val arcs = mutableListOf<Int>()
        var elapsed = 0.0
        fun append(p: Geo) {
            if (distance(points.last(), p) > .005) points.add(p)
        }
        for ((i,arc) in path.withIndex()) {
            val e = arc / 2
            val positive = arc and 1 == 0
            val initial = i == 0
            val final = i == path.lastIndex
            val first = if (initial) origin.index + (if (positive) 1 else 0)
                        else if (positive) shape[e] + 1 else shape[e + 1] - 2
            val last = if (final) goal.index + (if (positive) 0 else 1)
                       else if (positive) shape[e + 1] - 1 else shape[e]
            val index = points.lastIndex
            if (positive) for (j in first..last) append(point(j))
            else for (j in first downTo last) append(point(j))
            if (final) append(geo(goal.x, goal.y))
            if (index == points.lastIndex) continue
            val a = if (initial) origin.offset else if (positive) 0.0 else lengths[e].toDouble()
            val b = if (final) goal.offset else if (positive) lengths[e].toDouble() else 0.0
            if (arcs.isNotEmpty()) elapsed += delay(arcs.last(), arc, mode)
            elapsed += seconds(arc, mode, abs(b - a), false)
            starts.add(index)
            arcs.add(arc)
        }
        if (points.size == 1) points.add(geo(goal.x,goal.y))
        val total = (1 until points.size).sumOf { distance(points[it - 1], points[it]) }
        val steps = mutableListOf<Step>()
        val notes = mutableListOf<String>()
        if (origin.gap > 20) notes.add("Début de l’itinéraire à ${origin.gap.roundToInt()} m du point choisi.")
        if (goal.gap > 20) notes.add("Dernier accès à ${goal.gap.roundToInt()} m de la destination.")
        if (arcs.any { has(it, 4) }) notes.add("Péage sur le trajet.")
        if (arcs.any { has(it, 1) }) notes.add("Présence d’escaliers.")
        fun road(arc: Int) = name(arc).takeIf { it.isNotBlank() }?.let { " · $it" } ?: ""
        fun action(i: Int, text: String) {
            steps.add(Step(starts[i], text + road(arcs[i])))
        }
        fun isExit(arc: Int): Boolean {
            val v = source[arc xor 1]
            return (offsets[v] until offsets[v+1]).any {
                val out = outgoing[it]
                !has(out, 2) && mask(out) and (1 shl mode) != 0
            }
        }
        fun startText(arc: Int) = when {
            has(arc, 1) -> "Prenez les escaliers"
            has(arc, 32) -> "Passage " + (if (mode == 0) "piéton" else "cyclable")
            else -> "Partez"
        }
        if (arcs.isNotEmpty()) action(0, startText(arcs.first()))
        for (i in 1 until arcs.size) {
            val a = arcs[i - 1]
            val b = arcs[i]
            val angle = bend(points, starts[i])
            val at = starts[i]
            val previousGap = distance(points[steps.last().at], points[at])
            val dir = if (angle > 0) "à droite" else "à gauche"
            when {
                mode != 0 && has(b, 2) && !has(a, 2) -> {
                    var j = i
                    var exits = 0
                    while (j < arcs.size && has(arcs[j],2)) {
                        if (isExit(arcs[j])) exits++
                        j++
                    }
                    val exit = if (exits == 1) "1ʳᵉ" else "${exits}ᵉ"
                    if (j < arcs.size && exits > 0) {
                        steps.add(Step(starts[i], "Au rond-point, prenez la $exit sortie" + road(arcs[j])))
                    } else action(i, "Entrez sur le rond-point")
                }
                mode != 0 && has(b, 2) -> continue
                mode != 0 && has(a, 2) -> action(i, "Quittez le rond-point")
                has(b,1) && !has(a,1) -> action(i, "Prenez les escaliers")
                has(b,32) && !has(a,32) -> {
                    val what = if (mode == 0) "Passage piéton" else "Traversée cyclable"
                    // Un refuge coupe souvent une traversée en deux tronçons.
                    val same = steps.last().instruction.startsWith(what) &&
                        steps.last().instruction.endsWith(road(b))
                    if (same && previousGap < 40 && abs(angle) < 40) continue
                    if (previousGap >= 7 || abs(angle) > 40 || name(b).isNotBlank())
                        action(i, if (abs(angle) > 40) "$what $dir" else what)
                }
                has(b,32) -> continue
                has(b,64) && !has(a,64) -> action(i, "Empruntez le pont")
                has(b,128) && !has(a,128) -> action(i, "Empruntez le passage couvert")
                mode == 1 && has(b,16) && !has(a,16) && abs(angle) < 30 && previousGap >= 30 ->
                    action(i,"Suivez l’aménagement cyclable")
                choices(a, mode) < 2 -> continue
                mode == 0 && previousGap < 7 && abs(angle)<60 -> continue
                abs(angle) >= 154 -> action(i,"Faites demi-tour")
                abs(angle) >= 43 || (abs(angle) >= 24 && name(b) != name(a)) ->
                    action(i, if (abs(angle) >= 43) "Tournez $dir" else "Obliquez $dir")
                mode == 2 && name(b).isNotBlank() && name(b) != name(a) -> action(i, "Continuez")
            }
        }
        steps.add(Step(points.lastIndex, if (goal.gap > 20) "Fin du trajet sur le réseau" else "Vous êtes arrivé"))
        return Journey(points, total, ceil(elapsed).toInt(), steps, notes.joinToString(" "))
    }

    /** Angle du cap en degrés, positif vers la droite. Lisse les très courts segments. */
    private fun bend(points: List<Geo>, at: Int): Double {
        val p = points[at]
        var a = at - 1
        var b = at + 1
        while (a > 0 && distance(p, points[a]) < 4) a--
        while (b < points.lastIndex && distance(p, points[b]) < 4) b++
        fun heading(from: Geo, to: Geo) = atan2((to.lon - from.lon)*sx, (to.lat - from.lat)*sy)
        return (Math.toDegrees(heading(p, points[b]) - heading(points[a], p)) + 540.0) % 360.0 - 180.0
    }
}
