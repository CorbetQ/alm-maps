package fr.angersloire.carte

import java.io.File

fun main() {
    val dossier = File("app/src/main/assets/atlas/crues")
    val fichiers = dossier.listFiles().orEmpty().filter { it.extension == "bin" }
    check(fichiers.isNotEmpty())
    val points = List(25 * 25) { Geo(47.32 + (it % 25) * .012, -.78 + (it / 25) * .019) }
    var rencontres = 0
    var intersections = 0
    var essais = 0
    fun verifier(zones: List<ZoneCrue>, route: List<Geo>, favoris: List<Geo>) {
        val kotlin = expositionCrue(zones, route, favoris, false)
        val cpp = expositionCrue(zones, route, favoris)
        check(kotlin.contentEquals(cpp))
        if (cpp[0]) intersections++
        rencontres += cpp.drop(1).count { it }
        essais++
    }
    for (f in fichiers) {
        val zones = f.inputStream().use(::lireZones)
        verifier(zones, emptyList(), points)
        verifier(zones, listOf(Geo(47.4701, -.56307)), emptyList())
        for (i in 0 until 25) verifier(zones, points.subList(i*25, (i+1)*25), emptyList())
    }
    fun carre(m: Double) = doubleArrayOf(-m,-m, m,-m, m,m, -m,m)
    val ilot = listOf(ZoneCrue(listOf(carre(200.0),carre(100.0))))
    val sec = Geo(47.47, -.555)
    val eau = Geo(47.47, -.553)
    val rive = Geo(47.47, -.55)
    verifier(ilot, listOf(sec), listOf(sec,eau,rive))
    verifier(ilot, listOf(sec, rive), emptyList())
    check(essais == CruesNatives.zones.get() && rencontres > 0 && intersections > 0)
    val last=1798483508000L
    val serie=sortedMapOf(last to 1800,last-80*MINUTE to 1730,last-40*MINUTE to 1750,last-141*MINUTE to 1660)
    fun verifierCourbe(hub:Boolean) {
        val kotlin=makeLevel(serie,hub,false)
        val cpp=makeLevel(serie,hub)
        check(kotlin==cpp)
    }
    verifierCourbe(true)
    check(makeLevel(serie,true,false)?.hour==70) // égalité à 20 minutes, mesure la plus ancienne
    for (k in 1..96) {
        serie[last-k*16*MINUTE]=1800-k*30
        verifierCourbe(k%2==0)
    }
    check(CruesNatives.courbes.get()==97)
    println("Crues · ${fichiers.size} scénarios, $essais comparaisons exactes, 97 courbes identiques")
}
