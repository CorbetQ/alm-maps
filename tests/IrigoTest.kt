package fr.angersloire.carte

import java.io.File
import java.time.ZonedDateTime
import java.time.ZoneId
import kotlin.math.abs

private fun paris(day:String, time:String) =
    ZonedDateTime.parse(day+"T"+time+":00+01:00[Europe/Paris]")

fun main() {
    val root = File("app/src/main/assets")
    val irigo = File(root,"irigo.bin").inputStream().use(::Irigo)
    val graph = File(root,"routes.bin").inputStream().use(::Routes)
    val t = paris("2027-01-12","08:00")
    val ardenne = Geo(47.511525,-0.596008)
    val gares = Geo(47.464465,-0.555465)
    val roseraie = Geo(47.443902,-0.554032)
    val quantiniere = Geo(47.458759,-0.474445)
    val lorraine = Geo(47.47019,-0.5476)
    val bene = Geo(47.541165,-0.60963)
    val campus = Geo(47.477985,-0.603422)
    val ralliement = Geo(47.471129,-0.551664)
    val monplaisir = Geo(47.489118,-0.526866)
    val expo = Geo(47.496987,-0.493407)
    val outside = Geo(48.859,-2.262)
    check(irigo.validFrom.toString()=="2026-12-10")
    check(irigo.validUntil.toString()=="2027-02-21")
    val first = irigo.nextDepartures(ardenne,t)
    check(first.size == 6 && first.first().startsWith("08 h 06 · Tram A vers Roseraie"))
    check(irigo.nextDepartures(ardenne,t.withZoneSameInstant(ZoneId.of("UTC"))) == first)
    check(irigo.nextDepartures(ardenne,t,0).isEmpty())
    check(irigo.nextDepartures(ardenne,t.withHour(0),1).single().startsWith("00 h 14 · Tram A"))
    check(irigo.nextDepartures(ardenne,t.withHour(23).withMinute(59),1).single().startsWith("00 h 14 (lendemain)"))
    check(irigo.nextDepartures(ardenne,t.plusYears(3)).all { it.startsWith("Exemple du 09/01/2027") })
    check(irigo.nextDepartures(ardenne,paris("2026-12-25","08:00")) != first)
    check(irigo.nextDepartures(ardenne,paris("2026-12-10","08:00")).none { it.contains("Exemple") })
    check(irigo.nextDepartures(ardenne,paris("2027-02-22","08:00")).all { it.contains("Exemple") })
    fun test(a:Geo,b:Geo,date:ZonedDateTime=t): Journey {
        val time=System.nanoTime()
        val journey=checkNotNull(irigo.route(a,b,date,graph)) { "Itinéraire absent $a $b $date" }
        println(journey.note+" · "+journey.meters.toInt()+" m · "+journey.seconds+" s · calcul "+ (System.nanoTime()-time)/1e6+" ms")
        println(journey.steps.joinToString(" / ") { it.instruction })
        check(journey.points.first()==a && journey.points.last()==b)
        check(journey.steps.first().at==0)
        check(journey.steps.zipWithNext().all { (u,v)->u.at<v.at })
        check(journey.steps.last().at==journey.points.lastIndex)
        check(journey.seconds>0 && journey.meters>distance(a,b)*.98)
        check(abs(journey.points.zipWithNext().sumOf { (x,y) -> distance(x,y) }-journey.meters)<.01)
        return journey
    }
    // Course 6905097 de l'archive, exactement 24 arrêts entre 1AARD et 1ANRO.
    val tram = test(ardenne, Geo(47.443867,-0.554028))
    check(tram.seconds == 2840 && tram.steps.first().instruction.contains("24 arrêts"))
    check(tram.steps.last().instruction.contains("08 h 47 min 20 s"))
    check(test(quantiniere,lorraine).note.contains("Bus 1 ·"))
    test(bene,quantiniere)
    check(test(campus,monplaisir).note.contains("Tram B"))
    test(campus,roseraie)
    check(test(campus,expo).note.contains(" puis "))
    check(test(ralliement, gares).note.contains("Tram C"))
    check(test(gares,ralliement, t.plusYears(3)).note.contains("Exemple hors période"))
    check(test(ardenne,roseraie, t.withHour(23).withMinute(59)).note.contains("lendemain"))
    check(irigo.route(outside,roseraie,t,graph)==null)
    check(irigo.nextDepartures(outside,t).isEmpty())
    println("Irigo • 9 trajets, contrôles géométriques et horaires OK")
}
