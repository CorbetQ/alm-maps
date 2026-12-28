package fr.angersloire.carte

import java.io.DataInputStream
import java.io.InputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.util.PriorityQueue
import kotlin.math.*
import java.util.zip.CheckedInputStream
import java.util.zip.CRC32

/** Préférences locales. Le calcul du coût n'altère jamais les autorisations du graphe. */
enum class TravelStyle(val title:String, val details:String, val pace:Double=1.0) {
    NORMAL("Habituel","Trajet équilibré selon la durée et les types de voies."),
    CHAIR("Fauteuil roulant","Exclut les escaliers et obstacles connus. Priorité aux sols réguliers. Bordures, pentes et accès incomplets. Vérifiez le parcours.",1.32),
    SENIOR("Marche tranquille · seniors","Sans escaliers, avec une allure de 3,6 km/h sur sol courant. Les bancs et les pentes restent à vérifier.",1.3),
    CHILD("Avec un enfant","Privilégie les chemins piétons et les rues calmes. Aucune garantie de traversée protégée.",1.2),
    STROLL("Promenade","Favorise les cheminements piétons et les abords arborés.",1.17),
    SHADE("Été · arbres","Favorise les sections proches d’arbres recensés. L’ombre réelle dépend de l’heure et de la saison."),
    LIGHT("Nuit · éclairage","Privilégie les voies déclarées éclairées, puis la proximité de lampadaires. Allumage et couverture non garantis."),
    CYCLE("Vélo · aménagements","Favorise les voies cyclables déclarées et limite les grands axes. Les bandes ne sont pas toutes séparées.")
}
data class RouteProfile(
    val style: TravelStyle = TravelStyle.NORMAL,
    val avoidSteps: Boolean=false, val avoidTolls: Boolean=false, val avoidFast: Boolean=false
) {
    val noSteps get()=avoidSteps || style==TravelStyle.CHAIR || style==TravelStyle.SENIOR
    val restricted get()=noSteps || avoidTolls || avoidFast
    fun supports(mode:Mode)=when(style){
        TravelStyle.NORMAL -> true
        TravelStyle.CYCLE -> mode==Mode.BIKE
        TravelStyle.LIGHT -> mode==Mode.BIKE || mode==Mode.WALK
        else -> mode==Mode.WALK
    }
}

private object RoutageNatif {
    val charge by lazy { runCatching { System.loadLibrary("services") }.isSuccess }
    external fun chercher(graphe:ByteBuffer, travail:ByteBuffer, mode:Int, style:Int, options:Int,
                          depart:Int, arrivee:Int, allure:Double, debut:Double, fin:Double,
                          x:Double, y:Double, travaux:BooleanArray?):IntArray?
}

private data class RoadSign(val lanes:String,val destination:String,val number:String)
private class Supplement(data:InputStream,count:Int,crc:Long) {
    val attributes=ShortArray(count)
    val signs=HashMap<Int,RoadSign>()
    init {
        DataInputStream(data.buffered()).use { stream ->
            require(stream.readInt()==0x4d4f4231 && stream.readInt()==count && stream.readInt()==crc.toInt()) {
                "Complément de voirie incompatible"
            }
            val n=stream.readInt()
            require(n in 0..2*count)
            for(i in attributes.indices)attributes[i]=stream.readShort()
            fun text():String {
                val b=ByteArray(stream.readUnsignedShort())
                stream.readFully(b)
                return String(b,Charsets.UTF_8)
            }
            repeat(n){
                val id=stream.readInt()
                require(id in 0 until 2*count)
                signs[id]=RoadSign(text(),text(),text())
            }
            require(stream.read()<0)
        }
    }
}



/**
 * Graphe local orienté. Les arcs 2*i et 2*i+1 suivent le même tracé en sens
 * opposés. Les niveaux distincts d'un pont ne sont jamais soudés en XY.
 * Appeler hors du thread d'affichage, y compris pour le chargement.
 */
class Routes(input: InputStream, extra:InputStream?=null, private val natif:Boolean=true) {
    private val supplement:Supplement?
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
    private lateinit var best: DoubleArray
    private lateinit var prev: IntArray
    private lateinit var touched: IntArray
    private var moteur:Pair<ByteBuffer,ByteBuffer>?=null
    internal var recherchesNatives=0
        private set
    private var used = 0

    init {
        val crc=CRC32()
        val sourceStream=if(extra==null)input else CheckedInputStream(input,crc)
        DataInputStream(sourceStream.buffered(64 * 1024)).use { data ->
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
        }
        supplement=extra?.let{Supplement(it,lengths.size,crc.value)}
        if(natif&&RoutageNatif.charge){
            moteur=try { preparerMoteur() } catch(_:OutOfMemoryError){null}
        }
    }

    /** Format RTE1 identique aux enregistrements Link du moteur C++.
     * Une seule copie compacte. Les polylignes et les noms restent côté JVM.
     * Seules les coordonnées d'extrémité servent au minorant de l'A*. */
    private fun preparerMoteur():Pair<ByteBuffer,ByteBuffer>? {
        val n=lengths.size
        val nr=1+bans.size+bans.values.sumOf { list->list.sumOf{it.chain.size+1} }
        if(n !in 1..1_000_000||signals.size !in 1..2_000_000||nr !in 1..4_000_000)return null
        val heads=IntArray(source.size)
        val rules=IntArray(nr)
        var k=1
        for((arc,list) in bans){
            heads[arc]=k
            rules[k++]=list.size
            for(ban in list){
                rules[k++]=ban.mask
                rules[k++]=ban.chain.size-1
                for(j in ban.chain.lastIndex-1 downTo 0)rules[k++]=ban.chain[j]
            }
        }
        val words=5+12*n+offsets.size+signals.size+outgoing.size+nr
        val graph=ByteBuffer.allocateDirect(4*words).order(ByteOrder.nativeOrder())
        val out=graph.asIntBuffer()
        out.put(intArrayOf(0x52544531,n,signals.size,outgoing.size,nr))
        // Lots de 1 024 pour limiter les appels aux écritures directes d'ART.
        val temp=IntArray(12*1024)
        fun packed(data:ByteArray,j:Int,flags:Byte):Int =
            (data[j].toInt() and 255) or ((data[j+1].toInt() and 255) shl 8) or
                ((data[j+2].toInt() and 255) shl 16) or (flags.toInt() shl 24)
        k=0
        for(i in 0 until n){
            val a=shape[i]
            val b=shape[i+1]-1
            if(b<=a)return null
            temp[k++]=source[2*i];temp[k++]=source[2*i+1]
            temp[k++]=x[a].toRawBits();temp[k++]=y[a].toRawBits()
            temp[k++]=x[b].toRawBits();temp[k++]=y[b].toRawBits()
            temp[k++]=lengths[i].toRawBits()
            temp[k++]=packed(speed,3*i,access[i])
            temp[k++]=packed(weight,3*i,flags[i])
            temp[k++]=label[i].code or (details(2*i) shl 16)
            temp[k++]=heads[2*i];temp[k++]=heads[2*i+1]
            if(k==temp.size){out.put(temp);k=0}
        }
        out.put(temp,0,k)
        out.put(offsets)
        k=0
        for(signal in signals){
            temp[k++]=signal.toInt()
            if(k==temp.size){out.put(temp);k=0}
        }
        out.put(temp,0,k)
        out.put(outgoing)
        out.put(rules)
        check(!out.hasRemaining())
        return graph to ByteBuffer.allocateDirect(8+16*source.size)
    }

    private fun mask(arc: Int) = (access[arc / 2].toInt() ushr ((arc and 1) * 3)) and 7
    private fun has(arc: Int, flag: Int) = flags[arc / 2].toInt() and flag != 0
    private fun name(arc: Int) = names[label[arc / 2].code]
    private val sy = Math.PI * 6371008.8 / 180.0
    private val sx = sy * cos(Math.toRadians(47.47))
    private fun geo(px: Double, py: Double) = Geo(47.47 + py / sy, -.555 + px / sx)
    private fun point(i: Int) = geo(x[i].toDouble(), y[i].toDouble())

    private fun details(arc:Int)=supplement?.attributes?.get(arc/2)?.toInt()?:0
    private fun allows(arc:Int,m:Int,p:RouteProfile,closed:BooleanArray?):Boolean {
        if(closed?.get(arc/2)==true)return false
        return when(m){
            0 -> !(p.noSteps && has(arc,1) || p.style==TravelStyle.CHAIR && details(arc) and 1!=0)
            2 -> !(p.avoidFast && has(arc,8) || p.avoidTolls && has(arc,4))
            else -> true
        }
    }

    /** Un point de travaux indique une zone incertaine. Ne jamais fermer un
     * tronçon à partir de la seule proximité de son rectangle englobant. */
    private fun exclusions(points:List<Geo>):BooleanArray? {
        if(points.isEmpty())return null
        val blocked=BooleanArray(lengths.size)
        for(p in points) {
            if(!p.inRegion())continue
            val px=(p.lon+.555)*sx
            val py=(p.lat-47.47)*sy
            for(r in floor((py-10)/320).toInt()-minRow..floor((py+10)/320).toInt()-minRow){
                if(r !in 0 until rows)continue
                for(c in floor((px-10)/320).toInt()-minCol..floor((px+10)/320).toInt()-minCol){
                    if(c !in 0 until cols)continue
                    val cell=r*cols+c
                    for(k in cells[cell] until cells[cell+1]){
                        val e=cellLinks[k]
                        if(blocked[e])continue
                        for(i in shape[e] until shape[e+1]-1){
                            val dx=x[i+1].toDouble()-x[i]
                            val dy=y[i+1].toDouble()-y[i]
                            val a=px-x[i]
                            val b=py-y[i]
                            val t=((a*dx+b*dy)/max(1e-10,dx*dx+dy*dy)).coerceIn(0.0,1.0)
                            if((a-t*dx)*(a-t*dx)+(b-t*dy)*(b-t*dy)<=100.0){blocked[e]=true;break}
                        }
                    }
                }
            }
        }
        return blocked
    }

    // Tous les facteurs sont ≥ 1. Les minorants de temps du graphe restent valables.
    private fun bias(arc:Int,style:TravelStyle):Double {
        if(style==TravelStyle.NORMAL)return 1.0
        val v=details(arc)
        fun marked(flag:Int)=v and flag!=0
        val slow=marked(128)
        val rough=marked(1024)
        val arterial=(weight[arc/2*3].toInt() and 255)>=160
        return when(style) {
            TravelStyle.CHAIR -> when {
                marked(2048) || rough -> 3.2
                marked(256) -> 2.4
                marked(2) -> 1.0
                marked(4) -> 1.12
                else -> 1.4
            }
            TravelStyle.SENIOR -> if(rough)2.2 else if(arterial)1.9 else if(slow)1.0 else 1.18
            TravelStyle.CHILD -> when { arterial -> 3.0; slow -> 1.0; has(arc,32) -> 1.05; else -> 1.65 }
            TravelStyle.STROLL -> (if(slow)1.0 else 1.6)*(if(marked(64))1.0 else 1.18)
            TravelStyle.SHADE -> if(marked(64))1.0 else 1.7
            TravelStyle.LIGHT -> when {marked(8)->1.0;marked(16)->3.2;marked(32)->1.18;else->1.9}
            TravelStyle.CYCLE -> when { has(arc,16)->1.0; arterial->2.6; rough->2.2; else->1.58 }
            else -> 1.0
        }
    }

    private class Snap(
        val link: Int, val index: Int, val x: Double, val y: Double,
        val offset: Double, val gap: Double
    )

    /** Projection sur un segment orienté autorisé, pas sur le nœud le plus proche. */
    private fun nearest(g: Geo, mode: Int,p:RouteProfile,closed:BooleanArray?): Snap? {
        val px = (g.lon + .555) * sx
        val py = (g.lat - 47.47) * sy
        if (!px.isFinite() || !py.isFinite() || abs(px) > 50000 || abs(py) > 50000) return null
        val col = floor(px / 320).toInt() - minCol
        val row = floor(py / 320).toInt() - minRow
        val limit = when { p.style==TravelStyle.CHAIR -> 30.0; mode==2 -> 400.0; else -> 250.0 }
        var excluded=Double.POSITIVE_INFINITY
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
                    val permitted=allows(arc,mode,p,closed)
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
                        if (!permitted)excluded=min(excluded,d)
                        else if (d <= limit && d + penalty < minimum) {
                            minimum = d + penalty
                            result = Snap(link, i, qx, qy, min(along + t * length, lengths[link].toDouble()), d)
                        }
                        along += length
                    }
                }
            }
        }
        // Ne pas rattacher la destination à une rue lointaine pour contourner une exclusion.
        return result?.takeIf{it.gap<=excluded+35}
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
    fun route(start: Geo, end: Geo, mode: Mode, profile:RouteProfile=RouteProfile(), closures:List<Geo> = emptyList()): Journey? {
        val m = when (mode) { Mode.WALK -> 0; Mode.BIKE -> 1; Mode.CAR -> 2; else -> return null }
        val bit = 1 shl m
        if(!profile.supports(mode) || (profile.style!=TravelStyle.NORMAL && supplement==null))return null
        val closed=if(m==0)null else exclusions(closures)
        val origin = nearest(start, m,profile,closed) ?: return null
        val goal = nearest(end, m,profile,closed) ?: return null
        moteur?.let { (graph,work) ->
            val options=(if(profile.noSteps)1 else 0) or (if(profile.avoidTolls)2 else 0) or
                (if(profile.avoidFast)4 else 0)
            val path=try {
                RoutageNatif.chercher(graph,work,m,profile.style.ordinal,options,
                    origin.link,goal.link,profile.style.pace,origin.offset,goal.offset,goal.x,goal.y,closed)
            }catch(_:LinkageError){null}
            // Un tableau vide signifie qu'aucun chemin n'est autorisé.
            // Seul null désigne une indisponibilité technique du moteur.
            if(path!=null){
                recherchesNatives++
                return if(path.isEmpty())null else describe(path.asList(),origin,goal,m,profile,closed!=null)
            }
            moteur=null
        }
        if(!::best.isInitialized){
            best=DoubleArray(source.size){Double.POSITIVE_INFINITY}
            prev=IntArray(source.size)
            touched=IntArray(source.size)
        }
        for (i in 0 until used) best[touched[i]] = Double.POSITIVE_INFINITY
        used = 0
        val queue = PriorityQueue<State>()
        var winner = Double.POSITIVE_INFINITY
        var finalArc = -1
        var beforeGoal = -1

        fun visit(arc: Int, previous: Int, price: Double, from: Double) {
            if (mask(arc) and bit == 0 || !allows(arc,m,profile,closed)) return
            val rate=profile.style.pace*bias(arc,profile.style)
            val signed = if (arc and 1 == 0) 1 else -1
            if (arc / 2 == goal.link) {
                val meters = (goal.offset - from) * signed
                if (meters >= -.001) {
                    val score = price + seconds(arc, m, max(0.0, meters), true)*rate
                    if (score < winner) {
                        winner = score
                        finalArc = arc
                        beforeGoal = previous
                    }
                }
            }
            val meters = if (signed > 0) lengths[arc / 2] - from else from
            val priceAtEnd = price + seconds(arc, m, meters, true)*rate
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
        return describe(path, origin, goal, m,profile,closed!=null)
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

    private fun describe(path: List<Int>, origin: Snap, goal: Snap, mode: Int, profile:RouteProfile, avoidsWorks:Boolean): Journey {
        val points = mutableListOf(geo(origin.x, origin.y))
        val starts = mutableListOf<Int>()
        val arcs = mutableListOf<Int>()
        var elapsed = 0.0
        var known = 0.0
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
            elapsed += seconds(arc, mode, abs(b - a), false)*profile.style.pace
            val evidence=when(profile.style) {
                TravelStyle.CHAIR -> details(arc) and 2!=0
                TravelStyle.SHADE -> details(arc) and 64!=0
                TravelStyle.LIGHT -> details(arc) and (8 or 32)!=0
                TravelStyle.CYCLE -> has(arc,16)
                else -> false
            }
            if(evidence)known+=abs(b-a)
            starts.add(index)
            arcs.add(arc)
        }
        if (points.size == 1) points.add(geo(goal.x,goal.y))
        val total = (1 until points.size).sumOf { distance(points[it - 1], points[it]) }
        val steps = mutableListOf<Step>()
        val notes = mutableListOf<String>()
        val pct=if(total>.01)(known*100/total).roundToInt().coerceIn(0,100) else 0
        val style=profile.style
        if(style!=TravelStyle.NORMAL)notes.add(when(style){
            TravelStyle.CHAIR -> "Sans escaliers. Accès fauteuil explicitement indiqué sur $pct % du trajet. Vérifiez les pentes et les bordures."
            TravelStyle.SHADE -> "Arbres recensés à proximité sur $pct % du trajet. Ombre non garantie."
            TravelStyle.LIGHT -> "Éclairage indiqué ou lampadaires proches sur $pct % du trajet. Allumage inconnu."
            TravelStyle.CYCLE -> "Aménagements cyclables déclarés sur $pct % du trajet."
            else -> style.title+" · "+style.details
        })
        if(profile.avoidTolls && mode==2)notes.add("Péages signalés exclus.")
        if(profile.avoidFast && mode==2)notes.add("Voies rapides signalées exclues.")
        if(profile.avoidSteps && mode==0 && style!=TravelStyle.CHAIR && style!=TravelStyle.SENIOR)notes.add("Escaliers signalés exclus.")
        if(avoidsWorks)notes.add("Tronçons à 10 m ou moins des travaux sélectionnés exclus.")
        if (origin.gap > 20) notes.add("Début de l’itinéraire à ${origin.gap.roundToInt()} m du point choisi.")
        if (goal.gap > 20) notes.add("Dernier accès à ${goal.gap.roundToInt()} m de la destination.")
        if (arcs.any { has(it, 4) }) notes.add("Péage sur le trajet.")
        if (arcs.any { has(it, 1) }) notes.add("Présence d’escaliers.")
        fun road(arc: Int) = name(arc).takeIf { it.isNotBlank() }?.let { " · $it" } ?: ""
        fun action(i: Int, text: String) {
            val at=starts[i]
            val previous=arcs.getOrNull(i-1)
            val arc=arcs[i]
            val sign=if(mode==2)supplement?.signs?.get(arc) else null
            val lanes=if(mode==2 && previous!=null && choices(previous,mode)>=2)
                supplement?.signs?.get(previous)?.lanes.orEmpty() else ""
            val angle=if(i==0)0.0 else bend(points,at)
            val exit=sign?.number.orEmpty().takeIf{i>0}.orEmpty()
            val ramp=details(arc) and 512!=0
            val maneuver=when {
                i==0 -> ""
                abs(angle)>=154 -> "reverse"
                abs(angle)>=43 -> if(angle>0)"right" else "left"
                abs(angle)>=24 || ramp && abs(angle)>8 -> if(angle>0)"slight_right" else "slight_left"
                else -> "through"
            }
            // Une direction ne peut être extrapolée au-delà du tronçon renseigné.
            val signText=sign?.destination.orEmpty().takeIf{i>0}.orEmpty()
            val textWithRoad=if(exit.isNotEmpty())"Prenez la sortie $exit"+road(arc) else text+road(arc)
            steps.add(Step(at,textWithRoad,lanes,maneuver,signText,exit))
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
                mode==2 && details(b) and 512!=0 && details(a) and 512==0 ->
                    action(i,if(has(a,8))"Prenez la sortie" else "Empruntez la bretelle")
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
                mode == 2 && !supplement?.signs?.get(a)?.lanes.isNullOrBlank() -> action(i,"Continuez")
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

// Les positions OSM sont ordonnées de gauche à droite dans le sens de circulation.
fun laneIndexes(step:Step):List<Int> {
    if(step.lanes.isBlank() || step.maneuver.isBlank())return emptyList()
    val ways=step.lanes.split('|').map{it.split(';')}
    val indicated=ways.indices.filter{step.maneuver in ways[it]}
    if(indicated.isNotEmpty())return indicated
    if(step.maneuver !in listOf("left","right","slight_left","slight_right"))return emptyList()
    val side=step.maneuver.substringAfterLast('_')
    return ways.indices.filter { side in ways[it] || "slight_$side" in ways[it] }
}

fun laneAdvice(step:Step):String {
    val target=laneIndexes(step)
    val n=step.lanes.count{it=='|'}+1
    if(target.isEmpty() || target.size==n)return ""
    return when {
        target.size==1 && target.first()==0 -> "Voie de gauche"
        target.size==1 && target.first()==n-1 -> "Voie de droite"
        target.size==1 && n==3 -> "Voie du milieu"
        else -> (if(target.size==1)"Voie " else "Voies ")+target.joinToString(" ou "){(it+1).toString()}+" depuis la gauche"
    }
}

fun spokenPrompt(step:Step,g:Progress):String {
    val distance=if(g.nextMeters<2)"" else "Dans ${metres(g.nextMeters)}, "
    val lanes=laneAdvice(step)
    val panel=step.sign.takeIf{it.isNotBlank()}?.let{", direction $it"}.orEmpty()
    val instruction=if(g.nextMeters>=2 && step.instruction=="Vous êtes arrivé")"arrivée" else step.instruction
    return (if(lanes.isEmpty() || g.nextMeters<10)"" else "$lanes. ")+distance+instruction+panel
}

fun arrivalMessage(f:Fix,destination:Geo?):String {
    if(destination==null)return "Fin de l’itinéraire sur le réseau"
    val gap=distance(f.point,destination)
    return if(gap<=20 && f.accuracy<=20)"Vous êtes à proximité de la destination"
        else "Fin du trajet sur le réseau. Destination à environ ${metres(gap)} à vol d’oiseau."
}

/** Les six premiers champs gardent le format du pont Android historique.
 * Une vue immersive ne doit pas suivre un saut GPS ou un ancien cap. */
fun navigationPayload(f:Fix,snap:Progress?,progress:Progress?,journey:Journey?,mode:Mode,
                      follow:Boolean,guiding:Boolean,now:Long):List<Any?> {
    val valid=now-f.timeMs in 0L..15_000L && f.accuracy in 0.01..40.0
    val current=progress?.takeIf{valid && guiding && it.gap<=max(30.0,f.accuracy*1.6)}
    val anchor=snap?.takeIf{it===current}
    val point=anchor?.snapped?:f.point
    val step=current?.let{journey?.steps?.getOrNull(it.step)}
    val here=step?.takeIf{it.at in (journey?.points?.indices?:IntRange.EMPTY)}
    val sensor=f.bearing?.takeIf{valid && it.isFinite() && it in 0.0..360.0}
    val cap=if(sensor!=null || anchor==null || journey==null)sensor else {
        // À pied à faible vitesse, Android omet souvent le cap. Regarder
        // la portion suivante du trajet si la position a été bien rattachée.
        var i=anchor.index+1
        val p=journey.points
        while(i<p.lastIndex && distance(p[i],point)<6)i++
        p.getOrNull(i)?.takeIf{distance(it,point)>=2}?.let{
            val dx=(it.lon-point.lon)*cos(Math.toRadians(point.lat))
            (Math.toDegrees(atan2(dx,it.lat-point.lat))+360)%360
        }
    }
    val info=if(current==null || here==null || mode==Mode.TRANSIT)null else {
        val remaining=current.nextMeters.coerceAtLeast(0.0)
        val destination=here.at==journey?.points?.lastIndex
        val what=when {
            destination -> "Arrivée"
            here.exitNumber.isNotBlank() -> "Sortie "+here.exitNumber
            here.sign.isNotBlank() -> here.sign
            else -> here.instruction.substringBefore(" · ")
        }
        listOf(mode.name,remaining,here.at,what,here.maneuver,destination,anchor!=null)
    }
    return listOf(point.pair(),f.accuracy,cap,current?.index?:0,follow&&(!guiding||valid),guiding,info)
}
