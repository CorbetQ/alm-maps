package fr.angersloire.carte

import java.io.File
import java.time.*

fun main(){
    val t=ZonedDateTime.of(2027,1,11,12,10,0,0,ZoneId.of("Europe/Paris"))
    check(comprendre("Quel TRAM vers l’IceParc ?")==Demande(IntentAnjou.TRAM,"iceparc"))
    check(comprendre("Restaurant ouvert à 10 min à pied")==Demande(IntentAnjou.RESTAURANT,"",10,true))
    check(comprendre("Circuit patrimoine de 2h30").minutes==150)
    check(comprendre("Parking près de la gare").lieu=="gare")
    check(comprendre("Voir la crue").type==IntentAnjou.CRUES)
    check(comprendre("Angers en 1975").type==IntentAnjou.EPOQUES)
    check(comprendre("Travaux près de moi").type==IntentAnjou.AGENDA)
    check(horaireConnu("lun.-ven. 08:00-14:00,18:00-22:00",t))
    check(!horaireConnu("lun.-ven. 08:00-12:10",t))
    check(!horaireConnu("lun.-ven. 08:00-18:00\njours fériés fermé",t))
    check(!horaireConnu("Tous les jours, 24 h sur 24",t.withDayOfMonth(1)))
    check(!horaireConnu("lun. 08:00-24:16",t))
    check(horaireConnu("dim. 19:00-02:00",t.withHour(1)))
    fun input(n:String)=File("app/src/main/assets/$n.bin").inputStream()
    val db=Places(input("lieux"))
    val irigo=Irigo(input("irigo"))
    val roads=Routes(input("routes"),input("mobilite"))
    val gare=db.byId("v:gare")!!.point
    fun ask(q:String):ReponseAnjou{
        val x=repondreAnjou(comprendre(q),db,gare,t,{roads},{irigo})
        println(x.titre+" · "+x.message+" · "+x.choix.joinToString{it.place.name+" · "+it.detail})
        return x
    }
    val food=ask("Restaurant ouvert à 10 min à pied")
    check(food.choix.isNotEmpty() && food.choix.all{horaireConnu(it.place.hours,t)})
    val tram=ask("Quel tram vers l’IceParc ?")
    check(tram.trajet?.note?.contains("Tram ")==true)
    check(ask("Parking près de la gare").choix.isNotEmpty())
    val circuit=ask("Circuit patrimoine de 2h").trajet!!
    check(circuit.seconds in 1..7200 && distance(circuit.points.first(),circuit.points.last())<2)
    check(circuit.steps.zipWithNext().all{it.first.at<it.second.at})
    check(circuit.steps.last().at==circuit.points.lastIndex)
    check(ask("Où est le château d’Angers ?").choix.isNotEmpty())
    println("Anjou · demandes, horaires prudents, réseau et boucle vérifiés")
}
