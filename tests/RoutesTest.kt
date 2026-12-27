package fr.angersloire.carte

import java.io.File
import kotlin.math.*

/** Contrôles JVM sur le même binaire que l'APK. */
fun main(args: Array<String>) {
    val begin = System.nanoTime()
    val routes = Routes(File(args.firstOrNull() ?: "app/src/main/assets/routes.bin").inputStream())
    println("Chargement ${(System.nanoTime() - begin)/1e6} ms")
    val gare = Geo(47.46445, -.55685)
    val chateau = Geo(47.469986, -.559805)
    val ralliement = Geo(47.47135,-.55213)
    val ardenne = Geo(47.51164,-.59613)
    val beaucouze = Geo(47.4763,-.63668)
    val trelaze = Geo(47.44603,-.46524)
    val cityPairs = listOf(gare to chateau, chateau to ralliement, ralliement to gare,
        ralliement to ardenne, beaucouze to trelaze, ardenne to chateau)
    check(routes.route(gare, chateau, Mode.TRANSIT) == null)
    // Rue Boisnet, voie 5412386. Sens unique voiture et double sens cyclable.
    val west = Geo(47.47423, -.55319)
    val east = Geo(47.47433, -.55268)
    val carForward = checkNotNull(routes.route(east,west,Mode.CAR))
    val carReverse = checkNotNull(routes.route(west,east,Mode.CAR))
    val bikeReverse = checkNotNull(routes.route(west,east,Mode.BIKE))
    println("Rue Boisnet, voiture aller ${carForward.meters}, retour ${carReverse.meters}, vélo ${bikeReverse.meters}")
    check(carForward.meters in 35.0..46.0 && carReverse.meters>200 && bikeReverse.meters in 35.0..46.0)
    // Relation 2603326, virage à gauche interdit de Saint-Jacques vers Ambroise-Paré.
    val detour = checkNotNull(routes.route(Geo(47.473837,-.57567),Geo(47.47386,-.575472),Mode.CAR))
    println("Virage interdit, détour ${detour.meters}")
    check(detour.meters > 100)
    for (mode in listOf(Mode.WALK, Mode.BIKE, Mode.CAR)) {
        check(routes.route(gare,Geo(48.85,2.35),mode)==null)
        check(routes.route(Geo(Double.NaN,0.0),gare,mode)==null)
        check(checkNotNull(routes.route(gare,gare,mode)).meters < 0.1)
        for ((i,pair) in cityPairs.withIndex()) {
            val t = System.nanoTime()
            val (from,to)=pair
            val result = checkNotNull(routes.route(from,to,mode)) { "$mode trajet $i" }
            val runMs = ((System.nanoTime() - t) / 1e6).roundToInt()
            println("$mode $i  ${result.meters.roundToInt()} m, ${result.seconds} s, ${result.steps.size} étapes, $runMs ms. ${result.note}")
            if (i==0) println(result.steps.joinToString(" / ") { it.instruction })
            check(result.meters in (distance(from,to)*.65)..(distance(from,to)*4 + 500))
            check(result.seconds > 0)
            check(result.steps.zipWithNext().all { it.first.at < it.second.at })
            check(result.steps.first().at==0)
            check(result.steps.last().at==result.points.lastIndex)
            check(result.points.all { it.lat in 47.2..47.8 && it.lon in -1.0..0.0 })
            check(result.points.zipWithNext().all { distance(it.first,it.second) in .004..600.0 })
            val threshold = if(mode==Mode.CAR) 400.0 else 250.0
            check(distance(from,result.points.first())<=threshold && distance(to,result.points.last())<=threshold)
        }
    }

    val towns = File("tests/RoutesCentres.tsv").readLines().map { it.split('\t') }
    check(towns.size == 29)
    for (mode in listOf(Mode.WALK, Mode.BIKE, Mode.CAR)) {
        var count = 0
        var maxGap = 0.0
        for ((name,lat,lon) in towns) {
            val to=Geo(lat.toDouble(), lon.toDouble())
            val j=routes.route(gare,to,mode)
            if (j == null) {
                println("$mode introuvable gare → $name")
                continue
            }
            maxGap=maxOf(maxGap, distance(j.points.last(), to))
            check(j.steps.zipWithNext().all { it.first.at < it.second.at })
            check(j.points.zipWithNext().all { distance(it.first,it.second) in .004..950.0 })
            check(j.meters in 100.0..55000.0)
            count++
        }
        println("$mode gare vers centres communaux $count/29, projection maximale à ${maxGap.roundToInt()} m")
        check(count==29)
    }
}
