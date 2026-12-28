package fr.angersloire.carte
import java.io.File

fun main() {
    val source=File("app/src/main/assets/lieux.bin")
    val start=System.nanoTime()
    val catalog=Places(source.inputStream())
    println("Chargement, ms "+(System.nanoTime()-start)/1e6)
    val all=catalog.all
    println("Fiches "+all.size+" · numéros "+catalog.addressCount)
    for (q in listOf("Chateau d'Angers","chateau angers","jradin plantes","MUSEE des BEAUX ARTS","cathdrale","Ralliement","rue de Rennes","10 place du Ralliement","107bis rue maréchal juin angers","gare st laud","wc","parking","resto pizza","av du général patton","tram bellE beille campus","pharmacie","hôtel","Cafés","parcs","Restaurants","terra botanica","tram avrille","Angers","boulangerie Avrillé","marché","PMR","pain","musées","49","7 rue des arènes Angers","hotel de ville","sanitaires adaptés","balise sonore","accessibilite","rampe","près de moi","stationnement PMR","plain-pied","boulangerie","beaUcouzé")) {
        val t=System.nanoTime()
        val r=catalog.search(q,centre,null,4)
        println(q+" "+(System.nanoTime()-t)/1e6+" → "+r.joinToString { it.name + " (" + it.id + ")" })
    }
    check(all.all { it.id.isNotBlank() && it.name.isNotBlank() && it.point.inRegion() && it.source.isNotBlank() })
    check(all.all { catalog.byId(it.id)==it })
    val atlas = all.any { it.visit.isNotBlank() }
    if (atlas) {
    check(all.count { it.photo.isNotEmpty() && File("app/src/main/assets/atlas",it.photo).isFile }==262)
    for((q,id) in mapOf("icepark" to "v:iceparc","arborescence" to "v:eco-arborescence","metamorphose" to "arch:meta","kalougine" to "arch:kalo","les kalouguine" to "arch:kalo")){
        val found=catalog.search(q,centre,null,1).firstOrNull()
        check(found?.id==id && catalog.byId(id)==found){"$q → $found"}
    }
    check(all.count { it.visit.startsWith("visite-") }==260)
    check(catalog.addressCount==93432)
    } else {
        check(all.size > 2000 && catalog.addressCount > 1000)
        check(all.count { it.name.contains("Angers") } > 0)
    }
    check(all.count { it.id.startsWith("c:") }==29)
    check(all.count { it.website.isNotBlank() && !it.website.matches(Regex("https?://.+")) }==0)
    check(catalog.byId("a:bad") == null)
    check(catalog.search("",centre,null,0).isEmpty())
    check(runCatching { Places(source.readBytes().copyOf(100).inputStream()) }.isFailure)
    check(runCatching { Places(byteArrayOf(1,2,3,4).inputStream()) }.isFailure)
    fun hit(query: String) = catalog.search(query,centre,null,1).firstOrNull()
    if (atlas) {
    val samples = listOf("Chateau d'Angers" to "v:chateau-angers",
        "jradin plantes" to "v:jardin-plantes", "MUSEE des BEAUX ARTS" to "v:beaux-arts",
        "cathdrale" to "v:cathedrale", "tram bellE beille campus" to "v:tram-belle-beille-campus",
        "gare st laud" to "v:gare", "av du général patton" to "s:49007_3500",
        "Angers" to "c:49007", "Trélazé" to "c:49353", "terra botanica" to "v:terra-botanica",
        "10 pl du Ralliement" to "a:49007_6630_00010","107bis rue maréchal juin angers" to "a:49007_5235_00107_bis")
    for ((q,id) in samples) {
        val record = hit(q)
        check(record?.id==id && catalog.byId(id)==record) { "$q → $record au lieu de $id" }
    }
    check(hit("9999 place du Ralliement")==null)
    check(hit("chateau angers")!!.price.contains("14 €"))
    check(hit("jardin des plantes")!!.hours.contains("7 h 30"))
    check(hit("musée des beaux arts")!!.price.contains("6 €"))
    check(hit("terra botanica")!!.price.contains("2027"))
    check(hit("blablaxzvzj")==null)
    check(hit("accessibilité")!!.source.contains("Acceslibre"))
    check(hit("rampe")!!.info.contains("rampe"))
    check(hit("balise sonore")!!.info.contains("balise sonore"))
    check(hit("sanitaires adaptés")!!.info.contains("sanitaires adaptés"))
    check(hit("plain-pied")!!.info.contains("plain-pied"))
    check(hit("pharmacie")!!.category=="Santé")
    check(hit("parcs")!!.category=="Parcs")
    check(hit("restaurant")!!.category=="Restaurants")
    check(hit("resto pizza")!!.category=="Restaurants")
    check(hit("parking")!!.category=="Transports")
    check(hit("hôtel de ville")!!.id=="v:hotel-ville")
    } else {
        check(hit("Angers")?.id == "c:49007")
        check(hit("restaurant")?.category == "Restaurants")
        check(hit("parcs")?.category == "Parcs")
        check(hit("pharmacie") != null)
        check(hit("jradin plantes") != null)
        val example = catalog.byId("a:49007_6630_00010")
        if (example != null) check(hit("10 pl du Ralliement")?.id == example.id)
    }
    val categories = all.map { it.category }.toSet()
    check(categories.size == 12)
    for (city in all.filter { it.id.startsWith("c:") }) {
        for (c in categories + setOf<String?>(null)) {
            val result=catalog.search("",city.point,c,30)
            check(result.size==30)
            check(result.map { it.id }.distinct().size==30)
            check(result.all { if(c==null) it.category!="Adresses" else it.category==c })
            check(result.zipWithNext().all { (a,b) -> distance(city.point,a.point) <= distance(city.point,b.point) })
        }
    }
    println("OK · 29 communes × 13 filtres de proximité, adresses et recherche de lieux.")
}

