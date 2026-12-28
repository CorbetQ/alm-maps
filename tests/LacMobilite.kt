package fr.angersloire.carte

import java.io.File
import kotlin.math.*

fun main(){
    val main=File("app/src/main/assets/routes.bin")
    val extra=File("app/src/main/assets/mobilite.bin")
    val routes=Routes(main.inputStream(),extra.inputStream())
    val gare=Geo(47.46445,-.55685)
    val towns=File("tests/RoutesCentres.tsv").readLines().map{
        val (_,lat,lon)=it.split('\t')
        Geo(lat.toDouble(),lon.toDouble())
    }
    val city=towns.first()
    val walking=routes.route(gare,city,Mode.WALK)!!
    check(routes.route(gare,city,Mode.WALK,RouteProfile(TravelStyle.CYCLE))==null)
    val profiles=listOf(Mode.WALK,Mode.BIKE,Mode.CAR).flatMap{m->
        TravelStyle.entries.map{RouteProfile(it)}.filter{it.supports(m)}.map{m to it}
    }+listOf(Mode.CAR to RouteProfile(avoidTolls=true,avoidFast=true),Mode.WALK to RouteProfile(avoidSteps=true))
    var lanes=0;var signs=0;var numbers=0;var changed=0;var successes=0
    val defaults=mutableMapOf<Pair<Mode,Geo>,Journey>()
    val missing=mutableListOf<String>()
    for((mode,profile) in profiles){
        var success=0;var other=0
        for((i,to) in towns.withIndex()){
            val j=routes.route(gare,to,mode,profile)?:run{missing.add("$mode ${profile.style} $i");null}?:continue
            val key=mode to to
            if(profile==RouteProfile())defaults[key]=j
            else if(defaults[key]?.points!=j.points){other++;changed++}
            check(j.steps.zipWithNext().all{it.first.at<it.second.at})
            check(j.steps.all{it.at in j.points.indices})
            check(j.meters>0 && j.seconds>0)
            if(profile.noSteps)check("Présence d’escaliers" !in j.note && j.steps.none{"escaliers" in it.instruction})
            if(profile.avoidTolls)check("Péage sur" !in j.note)
            if(profile.avoidFast)check(j.steps.none{it.exitNumber.isNotBlank()})
            if(profile.style==TravelStyle.CHAIR)check(distance(to,j.points.last())<31)
            for(step in j.steps){
                if(step.lanes.isNotBlank())lanes++
                if(step.sign.isNotBlank())signs++
                if(step.exitNumber.isNotBlank())numbers++
            }
            success++
        }
        println("$mode $profile, $success/29 ; $other tracés distincts du mode habituel")
        if(profile==RouteProfile())check(success==29)
        check(success>0)
        successes+=success
    }
    println("Tests $successes/${profiles.size*29} ; $changed tracés modifiés ; $lanes voies, $signs directions, $numbers sorties numérotées")
    println("Sans solution $missing")
    check(changed>0 && lanes>0 && signs>0 && numbers>0)
    val passage=defaults.getValue(Mode.CAR to towns.last())
    val cut=passage.points[passage.points.size/2]
    val detour=routes.route(gare,towns.last(),Mode.CAR,closures=listOf(cut))
    check(detour!=null && detour.points.none{distance(it,cut)<9.8})
    check(walking==routes.route(gare,city,Mode.WALK,closures=walking.points))
    check(routes.route(gare,towns.last(),Mode.CAR,closures=listOf(Geo(0.0,0.0)))?.points==passage.points)
    check(routes.route(gare,towns.last(),Mode.CAR)==passage)
    val step=Step(1,"Tournez à droite","left|through|slight_right","right","Centre")
    check(laneIndexes(step)==listOf(2))
    check(laneAdvice(step)=="Voie de droite")
    check(laneAdvice(step.copy(maneuver="through"))=="Voie du milieu")
    check(laneAdvice(step.copy(lanes="none|none")).isEmpty())
    val nav=Guidance(walking)
    val fix=Fix(walking.points.first(),5.0,null,100L)
    val progress=nav.locate(fix)
    val now=navigationPayload(fix,progress,progress,walking,Mode.WALK,true,true,110L)
    check(now[2] is Double && now[6]!=null)
    val stale=navigationPayload(fix,progress,progress,walking,Mode.WALK,true,true,16_000L)
    check(stale[2]==null && stale[4]==false && stale[6]==null)
    check(spokenPrompt(step,progress.copy(nextMeters=97.0)).contains("Voie de droite"))
    check(closureOrDistance(cut,fix))
    println("Accès, travaux, messages, arrivées, orientation et perte GPS contrôlés")
}

private fun closureOrDistance(cut:Geo,fix:Fix)=
    "proximité" in arrivalMessage(fix,fix.point) && "réseau" in arrivalMessage(fix,cut)
