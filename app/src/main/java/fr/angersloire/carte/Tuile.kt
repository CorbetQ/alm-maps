package fr.angersloire.carte

import java.io.ByteArrayOutputStream
import java.util.zip.GZIPInputStream

data class Objet(
    val layer: String, val kind: String, val name: String, val height: Float,
    val bridge: Int, val tunnel: Int, val parts: List<FloatArray>
)

/** Lecteur Protobuf borné à un seul message. Les sous-messages partagent le tampon. */
private class MvtReader(
    val b: ByteArray, var pos: Int = 0, val end: Int = b.size
) {
    fun more() = pos < end
    fun copy() = MvtReader(b,pos,end)

    fun number(): Long {
        var value = 0L
        var shift = 0
        while (shift <= 63) {
            require(pos < end)
            val byte = b[pos++].toInt() and 255
            if (shift == 63) require(byte <= 1)
            value = value or ((byte and 127).toLong() shl shift)
            if (byte < 128) return value
            shift += 7
        }
        throw IllegalArgumentException("Entier Protobuf trop long")
    }

    fun field(): Int {
        val n = number()
        require(n in 8L..0xffffffffL)
        return n.toInt()
    }

    fun message(): MvtReader {
        val length = number()
        require(length >= 0L && length <= (end - pos).toLong())
        val start = pos
        pos += length.toInt()
        return MvtReader(b,start,pos)
    }

    fun string(): String {
        val text = message()
        return String(b,text.pos,text.end - text.pos,Charsets.UTF_8)
    }

    fun fixed(bytes: Int): Long {
        require(end - pos >= bytes)
        var v = 0L
        for (i in 0 until bytes) v = v or ((b[pos++].toLong() and 255L) shl (8*i))
        return v
    }

    fun skip(tag: Int) {
        when (tag and 7) {
            0 -> number()
            1 -> fixed(8)
            2 -> message()
            5 -> fixed(4)
            else -> throw IllegalArgumentException("Type Protobuf inconnu")
        }
    }

    fun value(): String {
        var text = ""
        while (more()) {
            when (val tag = field()) {
                10 -> text = string()
                21 -> text = Float.fromBits(fixed(4).toInt()).toString()
                25 -> text = Double.fromBits(fixed(8)).toString()
                32 -> text = number().toString()
                40 -> text = number().toULong().toString()
                48 -> text = zigzag(number()).toString()
                56 -> text = if (number() == 0L) "0" else "1"
                else -> skip(tag)
            }
        }
        return text
    }
}

private fun zigzag(n: Long) = (n ushr 1) xor -(n and 1L)

private class MvtInts {
    private var values = IntArray(16)
    var size = 0
        private set
    operator fun get(i: Int): Int {
        require(i in 0 until size)
        return values[i]
    }
    fun add(n: Long) {
        require(n in 0L..0xffffffffL && size < 2_000_000)
        if (size == values.size) values = values.copyOf(size * 2)
        values[size++] = n.toInt()
    }
    fun packed(block: MvtReader) {
        while (block.more()) add(block.number())
    }
}

private class MvtBudget {
    var features = 100_000
    var parts = 250_000
    var points = 4_000_000
}

/** Le curseur delta est commun aux anneaux et reste au dernier sommet après ClosePath. */
private fun mvtParts(data: MvtInts, type: Int, extent: Int, budget: MvtBudget): List<FloatArray> {
    require(type in 1..3)
    val result = ArrayList<FloatArray>()
    var index = 0
    var x = 0L
    var y = 0L
    val scale = 1.0 / extent
    var buffer = FloatArray(if (type == 1) 2 else 32)
    var used = 0
    fun append(px: Float, py: Float) {
        require(budget.points > 0)
        budget.points--
        if (used == buffer.size) buffer = buffer.copyOf(buffer.size * 2)
        buffer[used++] = px
        buffer[used++] = py
    }
    fun finish() {
        if (used == 0) return
        val minimum = when (type) { 1 -> 2; 2 -> 4; else -> 6 }
        if (used >= minimum) {
            require(budget.parts > 0)
            budget.parts--
            if (type == 3 && (buffer[0] != buffer[used-2] || buffer[1] != buffer[used-1])) {
                append(buffer[0],buffer[1])
            }
            result.add(buffer.copyOf(used))
        }
        used = 0
    }
    while (index < data.size) {
        val command = data[index++]
        val id = command and 7
        val count = command ushr 3
        require(count > 0)
        when (id) {
            1, 2 -> {
                require(count <= (data.size - index) / 2)
                if (id == 2) require(type != 1 && used > 0)
                repeat(count) {
                    if (id == 1) finish()
                    x += zigzag(data[index++].toLong() and 0xffffffffL)
                    y += zigzag(data[index++].toLong() and 0xffffffffL)
                    append((x * scale).toFloat(),(y * scale).toFloat())
                }
            }
            7 -> {
                require(type == 3 && count == 1)
                finish()
            }
            else -> throw IllegalArgumentException("Commande MVT inconnue")
        }
    }
    finish()
    return result
}

private fun mvtFlag(raw: String): Int = when (raw) {
    "true", "yes", "bridge", "tunnel" -> 1
    else -> raw.toDoubleOrNull()?.takeIf { it.isFinite() }?.toInt() ?: 0
}

private fun mvtFeature(
    message: MvtReader, layer: String, keys: List<String>, values: List<String>,
    extent: Int, budget: MvtBudget
): Objet? {
    val tags = MvtInts()
    val geo = MvtInts()
    var type = 0
    while (message.more()) {
        when (val field = message.field()) {
            16 -> tags.add(message.number())
            18 -> tags.packed(message.message())
            24 -> type = message.number().toInt()
            32 -> geo.add(message.number())
            34 -> geo.packed(message.message())
            else -> message.skip(field)
        }
    }
    val parts = mvtParts(geo,type,extent,budget)
    if (parts.isEmpty()) return null
    var k = ""
    var n = ""
    var h = 0f
    var p = 0
    var t = 0
    var j = 0
    while (j + 1 < tags.size) {
        val key = keys.getOrNull(tags[j++])
        val value = values.getOrNull(tags[j++]) ?: continue
        when (key) {
            "k" -> k = value
            "n" -> n = value
            "h" -> h = value.toFloatOrNull()?.takeIf { it.isFinite() } ?: 0f
            "p" -> p = mvtFlag(value)
            "t" -> t = mvtFlag(value)
        }
    }
    return Objet(layer,k,n,h,p,t,parts)
}

private fun mvtLayer(message: MvtReader, output: MutableList<Objet>, budget: MvtBudget) {
    val features = message.copy()
    var layer = ""
    var extent = 4096
    val keys = ArrayList<String>()
    val values = ArrayList<String>()
    // Dans le format MVT les dictionnaires peuvent suivre les objets.
    while (message.more()) {
        when (val field = message.field()) {
            10 -> layer = message.string()
            26 -> { require(keys.size < 100_000); keys.add(message.string()) }
            34 -> { require(values.size < 250_000); values.add(message.message().value()) }
            40 -> extent = message.number().toInt()
            else -> message.skip(field)
        }
    }
    require(extent > 0)
    while (features.more()) {
        val tag = features.field()
        if (tag != 18) { features.skip(tag); continue }
        val feature = features.message()
        require(budget.features > 0)
        budget.features--
        try {
            mvtFeature(feature,layer,keys,values,extent,budget)?.let { output.add(it) }
        } catch (_: IllegalArgumentException) {
            // Le sous-message est isolé, les objets voisins restent affichables.
        }
    }
}

/**
 * MVT brut ou gzip. Coordonnées locales en fraction de tuile, ordonnées vers
 * le bas. Les débords et le sens des anneaux sont conservés. Une partie par
 * point, ligne ou anneau, avec répétition du premier sommet pour les anneaux.
 */
fun decodeTile(bytes: ByteArray): List<Objet> {
    if (bytes.size !in 2..16*1024*1024) return emptyList()
    if (TuileNative.disponible) {
        try {
            return TuileNative.lire(bytes)
        } catch (_: UnsatisfiedLinkError) {
            TuileNative.disponible = false
        }
    }
    return decodeTileJvm(bytes)
}

/**
 * Un seul passage JNI par tuile. Le C++ décompresse le flux et restitue
 * dictionnaire, attributs et géométrie à plat. Les tableaux appartiennent
 * à la JVM et les objets de dessin conservent uniquement les données utiles.
 */
internal object TuileNative {
    @Volatile var disponible = try {
        System.loadLibrary("services")
        true
    } catch (_: LinkageError) { false } catch (_: SecurityException) { false }
    private external fun decoder(bytes: ByteArray): Array<Any>?

    fun lire(bytes: ByteArray): List<Objet> {
        val data = decoder(bytes) ?: return emptyList()
        val text = data[0] as ByteArray
        val index = data[1] as IntArray
        val coordinates = data[2] as FloatArray
        var i = 0
        var start = 0
        val words = Array(index[i++]) {
            when (val len = index[i++]) {
                // Noms encodés en nombres MVT. Garder la représentation
                // canonique Java même sur une ABI avec une autre libc.
                -1 -> Float.fromBits(index[i++]).toString()
                -2 -> {
                    val low = index[i++].toLong() and 0xffffffffL
                    Double.fromBits(low or (index[i++].toLong() shl 32)).toString()
                }
                else -> String(text, start, len, Charsets.UTF_8).also { start += len }
            }
        }
        var vertex = 0
        return List(index[i++]) {
            val layer = words[index[i++]]
            val kind = words[index[i++]]
            val name = words[index[i++]]
            val height = Float.fromBits(index[i++])
            val bridge = index[i++]
            val tunnel = index[i++]
            val parts = List(index[i++]) {
                val end = vertex + index[i++]
                coordinates.copyOfRange(vertex, end).also { vertex = end }
            }
            Objet(layer, kind, name, height, bridge, tunnel, parts)
        }
    }
}

/** Repli si l’ABI n’embarque pas la bibliothèque, référence pour les tests. */
internal fun decodeTileJvm(bytes: ByteArray): List<Objet> {
    val limit = 16 * 1024 * 1024
    if (bytes.size !in 2..limit) return emptyList()
    val output = ArrayList<Objet>()
    try {
        val raw = if (bytes[0] == 0x1f.toByte() && bytes[1] == 0x8b.toByte()) {
            GZIPInputStream(bytes.inputStream()).use { input ->
                val out = ByteArrayOutputStream()
                val block = ByteArray(16384)
                while (true) {
                    val count = input.read(block)
                    if (count < 0) break
                    if (out.size() + count > limit) return emptyList()
                    out.write(block,0,count)
                }
                out.toByteArray()
            }
        } else bytes
        val tile = MvtReader(raw)
        val budget = MvtBudget()
        var layers = 0
        while (tile.more()) {
            val tag = tile.field()
            if (tag != 26) { tile.skip(tag); continue }
            val layer = tile.message()
            if (++layers > 512) break
            try {
                mvtLayer(layer,output,budget)
            } catch (_: IllegalArgumentException) {
                // Ignorer seulement la couche corrompue.
            }
        }
    } catch (_: java.io.IOException) {
        return emptyList()
    } catch (_: IllegalArgumentException) {
        return emptyList()
    }
    return output
}
