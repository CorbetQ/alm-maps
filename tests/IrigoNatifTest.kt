package fr.angersloire.carte

import java.io.File
import java.time.ZonedDateTime

// Exécuter avec libservices.so dans java.library.path et les assets du dépôt.
fun main() {
    fun input(n: String) = File("app/src/main/assets/$n.bin").inputStream()
    val kotlin = input("irigo").use { Irigo(it, false) }
    val cpp = input("irigo").use(::Irigo)
    val graph = input("routes").use { Routes(it, natif = false) }
    val matin = ZonedDateTime.parse("2027-01-12T08:00:00+01:00[Europe/Paris]")
    val a = Geo(47.511525, -.596008)
    val b = Geo(47.443867, -.554028)
    val gare = Geo(47.464465, -.555465)
    val campus = Geo(47.477985, -.603422)
    val expo = Geo(47.496987, -.493407)
    val centre = Geo(47.471129, -.551664)
    val quat = Geo(47.458759, -.474445)
    val lorraine = Geo(47.47019, -.5476)
    var essais = 0
    fun verifier(x: Geo, y: Geo, t: ZonedDateTime = matin, tram: Boolean = false): Journey? {
        val n = cpp.choixNatifs
        val attendu = kotlin.route(x, y, t, graph, tram)
        val resultat = cpp.route(x, y, t, graph, tram)
        check(cpp.choixNatifs > n) { "Aucun choix JNI pour $x vers $y à $t" }
        check(attendu == resultat) { "Trajets différents à $t pour $x vers $y" }
        essais++
        return resultat
    }
    check(verifier(a, b)?.seconds == 2840)
    check(verifier(campus, expo)?.note?.contains(" puis ") == true)
    check(verifier(quat, lorraine)?.note?.contains("Bus 1") == true)
    verifier(centre, gare, tram = true)
    verifier(quat, lorraine, tram = true)
    verifier(gare, centre, matin.plusYears(3))
    verifier(a, b, matin.withHour(23).withMinute(59))
    verifier(campus, b, matin.plusDays(5))
    verifier(Geo(47.541165, -.60963), quat)
    check(kotlin.choixNatifs == 0)
    println("Irigo · $essais comparaisons exactes, ${cpp.choixNatifs} recherches natives")
}
