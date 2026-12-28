package fr.angersloire.carte

import java.io.DataInputStream
import java.io.File
import java.lang.management.ManagementFactory
import java.security.MessageDigest
import java.util.concurrent.Executors
import java.util.concurrent.Callable

private data class Demande(val query: String, val near: Geo = centre, val category: String? = null, val limit: Int = 30)
private fun Places.resultat(r: Demande) = search(r.query,r.near,r.category,r.limit)

fun main(args: Array<String>) {
    val source=File("app/src/main/assets/lieux.bin")
    val natif=args.single()=="natif"
    val horloge=ManagementFactory.getThreadMXBean()
    fun cpu()=horloge.currentThreadCpuTime
    val depart=cpu()
    val db=Places(source.inputStream())
    check(db.moteurNatif==natif) { "Bibliothèque native chargée de façon inattendue ou indisponible" }
    val ouverture=(cpu()-depart)/1e6
    val hash=MessageDigest.getInstance("SHA-256")
    fun ajouter(s: String) {
        hash.update(s.toByteArray())
        hash.update(0)
    }
    for (p in db.all) {
        check(db.byId(p.id)==p)
        ajouter(p.toString())
    }
    // Vérifier chaque identifiant de numéro dans le vrai fichier, y compris les suffixes.
    var addresses=0
    DataInputStream(source.inputStream().buffered()).use { f->
        check(f.readInt()==0x414c4333)
        val dict=f.readInt()
        val n=f.readInt()
        val first=f.readInt()
        val count=f.readInt()
        check(f.readInt()==db.addressCount)
        val terms=Array(dict) {
            val b=ByteArray(f.readUnsignedShort())
            f.readFully(b)
            String(b, Charsets.UTF_8)
        }
        check(f.skipBytes(n*68)==n*68)
        repeat(count) { i->
            val street=db.all[first+i]
            repeat(f.readInt()) {
                val number=f.readInt().toString().padStart(5,'0')
                val suffix=terms[f.readInt()]
                val p=Geo(f.readInt()/1e7,f.readInt()/1e7)
                val label=terms[f.readInt()]
                val id="a:"+street.id.substring(2)+"_"+number+(if(suffix.isEmpty())"" else "_$suffix")
                val item=checkNotNull(db.byId(id)) { id }
                check(item.id==id && item.point==p && item.address==label) { id }
                ajouter(item.name)
                addresses++
            }
        }
        check(addresses==db.addressCount)
    }
    for (s in listOf("a:bad", "a:49007_6630_10", "a:49007_6630_00010_", "a:49007_6630_00010_bis_",
        "a:49007_6630_9999999999", "a:49007_6630_000010", "a:49007_6630_00010_xxx"))
        check(db.byId(s)==null)
    val cities=db.all.filter { it.id.startsWith("c:") }
    val categories=db.all.map { it.category }.toSet()
    val nearby=cities.flatMap { c->(categories+setOf<String?>(null)).map{Demande("",c.point,it)} }
    val queries=listOf("Château d’Angers","10 pl du Ralliement","107bis rue maréchal juin angers",
        "107 b rue maréchal juin angers","107 bis rue maréchal juin angers","107 rue maréchal juin",
        "sanitaires adaptés","rampe","accessibilité","fauteuil","plain-pied","balise sonore","pmr",
        "restaurant pmr","restaurants","cafés","parcs","à proximité","près de moi","hôtel de ville",
        "jradin plantes","Metamorphose","kalougine","icepark","musées","boulangerie Avrillé","pharmacie",
        "gare st laud","lavalerie","tram belle beille campus","5","tram","pl", "la", "CŒUR", "🌍",
        "DE LA", "de", "av du général patton", "10000 rue", "10place ralliement", "04 place",
        "é".repeat(220), "1234qui rue", "1234 b rue", "zzzqxyvv", "Trélazé", "Angers", "coiffure")
    val sample=queries.mapIndexed { i,q->Demande(q,cities[i%cities.size].point,null,4) }
    val complet=nearby+sample+cities.map {Demande(it.name,it.point)}+
        queries.mapIndexed {i,q->Demande(q,centre,if (i%2==0) null else "Services", (i%7)+1)}+
        listOf(Demande("parc",limit=0),Demande("parcs",category="   "),Demande("rue",limit=500))
    for (r in complet) {
        val hits=db.resultat(r)
        check(hits.size<=r.limit)
        ajouter(hits.joinToString { it.id })
        for (p in hits) check(db.byId(p.id)==p)
    }
    val touchers=48
    repeat(touchers) { i->
        val p=db.all[(i*773)%db.all.size]
        val pos=if (i%2==0) p.point else Geo(p.point.lat+.00012,p.point.lon-.00016)
        val title=when (i%4) { 0,1 -> null; 2 -> p.name; else -> if (i%8==3) p.name else "Sans résultat" }
        val hit=db.at(pos,title,listOf(.06,.8,4.0,12.0,40.0)[i%5])
        ajouter(hit?.id ?: "aucun")
        if (hit!=null) check(db.byId(hit.id)==hit)
    }
    val demandes=sample+nearby.filterIndexed { i,_->i%13==0 }
    val references=demandes.map { db.resultat(it) }
    val pool=Executors.newFixedThreadPool(3)
    try {
        pool.invokeAll(demandes.mapIndexed { i,r-> Callable { check(db.resultat(r)==references[i]) } }).forEach { it.get() }
    } finally { pool.shutdown() }
    val cpuMs=mutableListOf<Double>()
    val wallMs=mutableListOf<Double>()
    repeat(5) {
        demandes.forEachIndexed { i,r->
            val start=cpu()
            val time=System.nanoTime()
            val hits=db.resultat(r)
            wallMs.add((System.nanoTime()-time)/1e6)
            cpuMs.add((cpu()-start)/1e6)
            check(hits==references[i])
        }
    }
    fun List<Double>.quantile(f: Double)=sorted()[((size-1)*f).toInt()]
    println("Moteur ${args.single()}, ouverture CPU ${ouverture} ms. ${db.all.size} fiches, $addresses numéros, ${complet.size} recherches et $touchers touchers.")
    println("Mesures ${cpuMs.size} requêtes à chaud, ms. CPU médiane ${cpuMs.quantile(.5)}, p95 ${cpuMs.quantile(.95)}, moyenne ${cpuMs.average()}. Temps écoulé médian ${wallMs.quantile(.5)}, p95 ${wallMs.quantile(.95)}")
    println(hash.digest().joinToString("") { "%02x".format(it) })
}
