package fr.angersloire.carte

import java.io.DataInputStream
import java.io.InputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.text.Normalizer
import java.util.Locale
import java.util.PriorityQueue

data class Place(
    val id: String, val name: String, val point: Geo, val category: String,
    val address: String = "", val hours: String = "", val price: String = "",
    val info: String = "", val website: String = "", val phone: String = "",
    val photo: String = "", val visit: String = "", val source: String = ""
)

/**
 * Catalogue immuable partagé entre la carte, le formulaire de trajet et les favoris.
 * Lecture sur un dispatcher de travail, flux refermé. Aucun appel réseau.
 * Les adresses numérotées sont instanciées à la demande via search et byId.
 */
class Places(input: InputStream) {
    private val index: Catalogue = if (AnnuaireNatif.disponible) {
        val bytes = input.use { it.readBytes() }
        try { AnnuaireNatif(bytes) } catch (_: UnsatisfiedLinkError) {
            // Un ancien paquet de bibliothèques peut ne pas contenir l’annuaire.
            CatalogueJvm(bytes.inputStream())
        }
    } else CatalogueJvm(input)

    internal val moteurNatif get() = index is AnnuaireNatif
    val all get() = index.all
    val addressCount get() = index.addressCount
    fun byId(id: String) = index.byId(id)
    fun at(point:Geo,title:String?,scale:Double):Place? {
        if(index is AnnuaireNatif)return index.at(point,title,scale)
        return all.asSequence().filter{if(title!=null)it.name==title else it.category!="Adresses"}
            .minByOrNull{distance(point,it.point)}
            ?.takeIf{distance(it.point,point)<if(title!=null)460.0 else (22/scale).coerceIn(8.0,45.0)}
    }
    fun search(query: String, near: Geo, category: String? = null, limit: Int = 30): List<Place> {
        if (limit <= 0) return emptyList()
        // La normalisation Unicode du système est identique sur les deux moteurs.
        return index.search(CatalogueJvm.normalize(query.take(180)), near,
            category?.takeIf { it.isNotBlank() }, limit)
    }
}

private interface Catalogue {
    val all: List<Place>
    val addressCount: Int
    fun byId(id: String): Place?
    fun search(raw: String, near: Geo, category: String?, limit: Int): List<Place>
}

/**
 * Le C++ construit et consulte un index immuable. Le tampon direct appartient
 * à la JVM, sans pointeur natif persistant, verrou global ni libération manuelle.
 * Seules les fiches visibles par Compose sont matérialisées en objets Kotlin.
 */
private class AnnuaireNatif(bytes: ByteArray) : Catalogue {
    private external fun ouvrir(bytes: ByteArray): ByteBuffer
    private external fun pointer(index:ByteBuffer,lat:Double,lon:Double,title:String?,scale:Double):Int
    fun at(point:Geo,title:String?,scale:Double):Place? =
        all.getOrNull(pointer(index,point.lat,point.lon,title,scale))
    private external fun identifier(index: ByteBuffer, id: String): Int
    private external fun chercher(index: ByteBuffer, mots: String, lat: Double, lon: Double,
                                 categorie: String?, limite: Int): IntArray

    private val index = ouvrir(bytes).asReadOnlyBuffer().order(ByteOrder.nativeOrder())
    private val count = index.getInt(8)
    override val addressCount = index.getInt(20)
    private val dictionary: Array<String>
    override val all: List<Place>

    init {
        // Le contrat binaire natif est décrit par Header, Row et House dans places.cpp.
        val entries = index.getInt(4)
        val start = index.getInt(28)
        // Lectures groupées. Les buffers temporaires ne sont pas conservés
        // par les fiches et ne sont jamais modifiés par une recherche.
        val base = start + entries * 8
        val offsets = IntArray(entries * 2)
        index.position(start)
        index.asIntBuffer().get(offsets)
        val utf8 = ByteArray(index.capacity()-base)
        index.position(base)
        index.get(utf8)
        dictionary = Array(entries) { i ->
            String(utf8,offsets[i*2]-base,offsets[i*2+1],Charsets.UTF_8)
        }
        val fields = IntArray(count * 17)
        index.position(32)
        index.asIntBuffer().get(fields)
        index.position(0)
        all = List(count) { i ->
            val startRow = i * 17
            fun text(k:Int) = dictionary[fields[startRow+k]]
            Place(text(0),text(3),Geo(fields[startRow+1]/1e7,fields[startRow+2]/1e7),
                text(4),text(5),text(6),text(7),text(8),text(9),text(10),text(11),text(12),text(13))
        }
    }

    private fun place(hit: Int): Place {
        if (hit >= 0) return all[hit]
        val pos = 32 + count * 68 + hit.inv() * 24
        val number = index.getInt(pos)
        val tag = dictionary[index.getInt(pos + 4)]
        val street = all[index.getInt(pos + 20)]
        val full = street.id.substring(2) + "_" + number.toString().padStart(5, '0') +
            if (tag.isEmpty()) "" else "_$tag"
        val unit = if (tag.isEmpty()) "$number" else "$number $tag"
        return Place("a:$full", unit + " " + street.name,
            Geo(index.getInt(pos + 8) / 1e7, index.getInt(pos + 12) / 1e7), "Adresses",
            address = dictionary[index.getInt(pos + 16)],
            info = "Repère sur la voie. L’entrée du bâtiment peut être décalée.",
            source = "Base Adresse Nationale · Licence Ouverte 2.0 · 25/12/2026")
    }

    override fun byId(id: String): Place? =
        identifier(index, id).takeUnless { it == Int.MIN_VALUE }?.let(::place)

    override fun search(raw: String, near: Geo, category: String?, limit: Int) =
        chercher(index, raw, near.lat, near.lon, category, limit).map(::place)

    companion object {
        val disponible = try {
            System.loadLibrary("services")
            true
        } catch (_: LinkageError) { false } catch (_: SecurityException) { false }
    }
}

/** Repli pour une ABI sans bibliothèque et référence des essais de parité. */
private class CatalogueJvm(input: InputStream) : Catalogue {
    override val all: List<Place>
    private val nameKeys: Array<String>
    private val areas: Array<String>
    private val aliases: Array<String>
    private val byKey: Map<String, Int>
    private val cityCenters: Map<String, Place>
    private val firstRoad: Int
    private val starts: IntArray
    private val houses: IntArray
    private val strings: Array<String>
    override val addressCount: Int get() = houses.size / 5

    init {
        DataInputStream(input.buffered(64 * 1024)).use { data ->
            require(data.readInt() == 0x414c4333) { "Version de l’annuaire incompatible" }
            val dictionarySize = data.readInt()
            val n = data.readInt()
            firstRoad = data.readInt()
            val roads = data.readInt()
            val numbers = data.readInt()
            require(dictionarySize in 1..500_000 && n in 1..150_000 && firstRoad in 0..n)
            require(roads in 0..(n - firstRoad) && numbers in 0..600_000)
            val bytes = ByteArray(65_535)
            strings = Array(dictionarySize) {
                val len = data.readUnsignedShort()
                data.readFully(bytes, 0, len)
                String(bytes, 0, len, Charsets.UTF_8)
            }
            val dictionary = strings
            fun text() = dictionary[data.readInt()]
            val additions = listOf(
                Place("arch:meta","Métamorphose",Geo(47.4792878,-.5478239),"Patrimoine","Saint-Serge, Angers",
                    info="À côté de la patinoire, plusieurs ailes entourent un passage et des terrasses plantées.",
                    website="https://hamonic-masson.com/projet/metamorphose/",photo="apercus/aubin-meta2.webp",
                    source="Hamonic + Masson · IGN BD TOPO · Vue illustrée"),
                Place("arch:kalo","Les Kalouguine",Geo(47.4871999,-.5196508),"Patrimoine","Monplaisir, Angers",
                    info="Résidence de neuf immeubles aux façades sculptées. Les vues de la carte se découvrent depuis l’espace public.",
                    website="https://pop.culture.gouv.fr/notice/merimee/IA49006319",photo="apercus/aubin-kalo.webp",
                    source="Inventaire général, IA49006319 · IGN BD TOPO · Vue illustrée")
            ).filter { _ -> dictionary.contains("v:iceparc") }
            val total = n + additions.size
            nameKeys = Array(total) { "" }
            areas = Array(total) { "" }
            aliases = Array(total) { "" }
            val keys = HashMap<String, Int>(n * 4 / 3)
            val records = ArrayList<Place>(n)
            repeat(n) { row ->
                val key = text()
                require(keys.put(key, row) == null)
                val point = Geo(data.readInt() / 1e7, data.readInt() / 1e7)
                records.add(Place(key, text(), point, text(), text(), text(), text(), text(),
                    text(), text(), text(), text(), text()))
                nameKeys[row] = text()
                areas[row] = text()
                aliases[row] = text()
            }
            // Ajouter après les rues pour ne décaler aucun index BAN.
            for (p in additions) {
                val row = records.size
                require(keys.put(p.id,row) == null)
                records.add(p)
                nameKeys[row] = normalize(p.name)
                areas[row] = normalize(p.address)
                aliases[row] = if (p.id == "arch:kalo") "kalougine kamougine kalouguine residence" else "metamorphose"
            }
            keys["v:iceparc"]?.let { aliases[it] += " icepark ice parc patinoire" }
            all = records
            byKey = keys
            cityCenters = records.filter { it.id.startsWith("c:") }.associateBy { nameKeys[keys.getValue(it.id)] }
            starts = IntArray(roads + 1)
            houses = IntArray(numbers * 5)
            var cursor = 0
            repeat(roads) { i ->
                starts[i] = cursor
                val count = data.readInt()
                require(count in 0..(houses.size - cursor) / 5)
                repeat(count * 5) { houses[cursor++] = data.readInt() }
            }
            starts[roads] = cursor
            require(cursor == houses.size && data.read() == -1) { "Index d’adresses incomplet" }
        }
    }

    /** Identifiants BAN conservés pour retrouver une destination après un redémarrage. */
    override fun byId(id: String): Place? {
        byKey[id]?.let { return all[it] }
        if (!id.startsWith("a:")) return null
        val parts = id.substring(2).split('_')
        if (parts.size !in 3..4) return null
        val row = byKey["s:" + parts[0] + "_" + parts[1]] ?: return null
        val key = parts[2].toIntOrNull() ?: return null
        return house(row, key, parts.getOrNull(3).orEmpty(), strict = true)?.takeIf { it.id == id }
    }

    private fun house(row: Int, number: Int, suffix: String, strict: Boolean): Place? {
        val road = row - firstRoad
        if (road < 0 || road + 1 >= starts.size) return null
        var position = -1
        for (i in starts[road] until starts[road + 1] step 5) {
            if (houses[i] < number) continue
            if (houses[i] > number) break
            val sub = strings[houses[i + 1]]
            if (suffix == sub) { position = i; break }
            if (!strict && position < 0 && suffix == "b" && sub == "bis") position = i
        }
        if (position < 0) return null
        val street = all[row]
        val tag = strings[houses[position + 1]]
        val full = street.id.substring(2) + "_" + number.toString().padStart(5, '0') +
            if (tag.isEmpty()) "" else "_$tag"
        val unit = if (tag.isEmpty()) "$number" else "$number $tag"
        return Place("a:$full", unit + " " + street.name,
            Geo(houses[position + 2] / 1e7, houses[position + 3] / 1e7), "Adresses",
            address = strings[houses[position + 4]],
            info = "Repère sur la voie. L’entrée du bâtiment peut être décalée.",
            source = "Base Adresse Nationale · Licence Ouverte 2.0 · 25/12/2026")
    }

    private data class Hit(val place: Place, val penalty: Int, val meters: Double)
    private val ordering = compareBy<Hit>({it.penalty}, {it.meters}, {it.place.id})

    /** Recherche française. Priorité au libellé et au numéro, puis au voisinage à vol d’oiseau. */
    override fun search(raw: String, near: Geo, category: String?, limit: Int): List<Place> {
        val words = if (raw in setOf("pres de moi", "autour de moi", "a proximite")) "" else raw
        val selected = category?.takeIf { it.isNotBlank() } ?: intent[words]
        val candidates = PriorityQueue<Hit>(minOf(limit, 40), ordering.reversed())
        val address = numberPattern.matchEntire(words)
        val number = address?.groupValues?.get(1)?.toIntOrNull()
        val suffix = address?.groupValues?.get(2).orEmpty()
        val phrase = address?.groupValues?.get(3) ?: words
        val significant = phrase.split(' ').filter { it.isNotEmpty() && it !in ignoredWords }
        val tokens = if (significant.isEmpty() && phrase.isNotBlank()) listOf(phrase) else significant
        val required = tokens.filter { it in accessibility }
        val typed = tokens.firstOrNull { it in amenities }
        val categoryOnly = intent[words] == selected && selected != null
        val accessOnly = words == "accessibilite" || words == "acceslibre"
        val cityMatch = cityCenters[words]
        val numberPrefix = if (number == null) "" else "$number "
        val phrasePrefix = "$phrase "
        fun add(place: Place, score: Int) {
            val meters = distance(near, place.point)
            if (candidates.size < limit) candidates.add(Hit(place, score, meters))
            else {
                val last = candidates.peek() ?: return
                if (score > last.penalty || (score == last.penalty && meters > last.meters)) return
                val hit = Hit(place, score, meters)
                if (ordering.compare(hit, last) < 0) { candidates.poll(); candidates.add(hit) }
            }
        }
        fun scan(fuzzy: Boolean) {
            for (row in all.indices) {
                val place = all[row]
                if (selected != null && place.category != selected) continue
                if (accessOnly) {
                    if ("Acceslibre" in place.source) add(place, 0)
                    continue
                }
                if (words.isEmpty() || categoryOnly) {
                    if (selected != null || place.category != "Adresses") add(place, 0)
                    continue
                }
                if (required.any { !hasPrefix(aliases[row], it) }) continue
                if (cityMatch != null && place.category == "Adresses" && place.id.startsWith("o:") &&
                    nameKeys[row] == words && distance(cityMatch.point, place.point) < 1500) continue
                val name = nameKeys[row]
                val numbered = number != null && row in firstRoad until (firstRoad + starts.size - 1)
                if (number != null && !numbered && name != words && !name.startsWith(numberPrefix)) continue
                var score = 0
                var typo = false
                var rejected = false
                for (word in tokens) {
                    score += when {
                        name == word -> 0
                        hasPrefix(name, word) -> 1
                        hasPrefix(aliases[row], word) -> 4
                        hasPrefix(areas[row], word) -> 6
                        word.length > 3 && word in name -> 8
                        fuzzy && word.length >= 4 &&
                            (similar(name, word) || similar(aliases[row], word) || similar(areas[row], word)) -> {
                            typo = true
                            16
                        }
                        else -> { rejected = true; break }
                    }
                }
                if (rejected || fuzzy != typo) continue
                if (name == phrase) score = -2
                else if (name.startsWith(phrasePrefix)) score--
                if (place.visit.isNotBlank() && score > 0 && name.contains(phrase) && phrase.length > 3) score--
                if (typed != null && !typo) {
                    if (hasPrefix(aliases[row], typed) && place.category != "Adresses") {
                        score = if (tokens.size == 1) -4 else score - 5
                    } else score += 4
                }
                if (numbered) {
                    val match = house(row, number!!, suffix, strict = false) ?: continue
                    add(match, score - 5)
                } else add(place, score)
            }
        }
        scan(false)
        if (!categoryOnly && !accessOnly && words.isNotBlank() && candidates.size < minOf(limit, 4) && tokens.any { it.length >= 4 }) scan(true)
        return candidates.sortedWith(ordering).map { it.place }
    }

    companion object {
        val intent = mapOf("restaurants" to "Restaurants", "resto" to "Restaurants", "restaurant" to "Restaurants",
            "loisirs" to "Loisirs", "cafes" to "Cafés", "parcs" to "Parcs", "parc" to "Parcs",
            "services" to "Services", "sante" to "Santé", "culture" to "Culture", "patrimoine" to "Patrimoine",
            "hebergement" to "Hébergement", "commerces" to "Commerces", "transports" to "Transports")
        val amenities = setOf("boulangerie","hotel","musee","pharmacie","parking","cinema","poste",
            "toilettes","supermarche","epicerie","wc","veterinaire","opticien","coiffeur","restaurant",
            "cafe","banque","bar","ecole","librairie","fleuriste","marche","pizza","gare","tram","bus")
        val accessibility = setOf("pmr","fauteuil","rampe","adaptes","sanitaires","plain","malentendant","balise","sonore")
        val ignoredWords = setOf("de","du","des","la","le","les","l","d","a","un","une","au","aux",
            "et","en","pres","proximite","autour","moi")
        val shorthand = mapOf("st" to "saint", "ste" to "sainte", "bd" to "boulevard",
            "bld" to "boulevard", "av" to "avenue", "pl" to "place", "rte" to "route",
            "musees" to "musee", "boulangeries" to "boulangerie", "pharmacies" to "pharmacie",
            "hotels" to "hotel", "restaurants" to "restaurant", "pizzerias" to "pizza",
            "supermarches" to "supermarche", "parkings" to "parking", "gares" to "gare")
        val numberPattern = Regex("""^([0-9]{1,4})(?: ?(bis|ter|qua|qui|[a-z]))? (.+)$""")
        val accents = Regex("\\p{M}+")
        val separators = Regex("[^a-z0-9]+")
        fun normalize(query: String): String {
            val text = query.lowercase(Locale.ROOT).replace("œ","oe").replace("æ","ae")
            val ascii = Normalizer.normalize(text, Normalizer.Form.NFKD).replace(accents, "")
            return ascii.replace(separators, " ").trim().split(' ').joinToString(" ") { shorthand[it] ?: it }
        }
        fun hasPrefix(text: String, term: String): Boolean {
            var start = text.indexOf(term)
            while (start >= 0) {
                if (start == 0 || text[start - 1] == ' ') return true
                start = text.indexOf(term, start + 1)
            }
            return false
        }

        /** Une omission, addition, substitution ou paire voisine inversée. Sans matrice par mot. */
        fun similar(text: String, term: String): Boolean {
            var start = 0
            while (start < text.length) {
                val end = text.indexOf(' ', start).let { if (it < 0) text.length else it }
                val size = end - start
                val n = term.length
                if (size in (n - 1)..(n + 1)) {
                    var i = 0
                    while (i < size && i < n && text[start + i] == term[i]) i++
                    if (i == n || i == size) return true
                    if (size == n && i + 1 < n && term[i] == text[start + i + 1] &&
                        term[i + 1] == text[start + i] &&
                        term.regionMatches(i + 2, text, start + i + 2, n - i - 2)) return true
                    val m = if (n >= size) i + 1 else i
                    val s = if (size >= n) i + 1 else i
                    if (term.regionMatches(m, text, start + s, n - m)) return true
                }
                start = end + 1
            }
            return false
        }
    }
}
