package fr.angersloire.carte

import java.text.Normalizer
import java.time.*
import java.time.format.DateTimeFormatter
import java.util.Locale
import kotlin.math.ceil

internal enum class IntentAnjou { TRAM, CIRCUIT, STATIONNEMENT, RESTAURANT, EPOQUES, AGENDA, CRUES, LIEUX }
internal data class Demande(
    val type:IntentAnjou,val lieu:String="",val minutes:Int?=null,
    val ouvert:Boolean=false,val horaireInconnu:Boolean=false
)
internal data class Proposition(val place:Place,val detail:String,val depart:Geo?=null)
internal data class ReponseAnjou(
    val titre:String,val message:String,val choix:List<Proposition> = emptyList(),
    val trajet:Journey?=null,val bouton:IntentAnjou?=null
)
private fun normaliser(q:String):String=Normalizer.normalize(q.lowercase(Locale.ROOT).replace("œ","oe"),
    Normalizer.Form.NFKD).replace(Regex("\\p{M}+"),"").replace(Regex("[^a-z0-9]+")," ").trim()

internal fun comprendre(question:String):Demande {
    val q=normaliser(question.take(180))
    val words=q.split(' ').toSet()
    fun has(vararg choices:String)=choices.any{it in words}
    val duration=Regex("""\b(\d{1,3})\s*(heures?|h|minutes?|min|mn)\s*(\d{1,2})?\b""").find(q)
    val time=duration?.let{
        val n=it.groupValues[1].toInt()
        if(it.groupValues[2].startsWith('h'))n*60+(it.groupValues[3].toIntOrNull()?:0) else n
    }
    val suffix=Regex("""\b(?:pres de|proche de|autour de|a cote de|vers|pour aller a|jusqu a|pour|a destination de)\s+(.+)$""")
        .find(q)?.groupValues?.get(1)?.replace(Regex("""^(la|le|l|les|du|des) """),"")?.trim().orEmpty()
    val open=has("ouvert","ouverte","ouverts","ouvertes","ouverte","maintenant","ouverture")
    return when{
        has("crue","crues","vigilance","inondation","inondations","vigicrues","vigicrue") || "niveau de l eau" in q -> Demande(IntentAnjou.CRUES)
        has("agenda","chantier","chantiers","travaux","sorties","evenements","evenement","concert","festival") -> Demande(IntentAnjou.AGENDA)
        has("autrefois","epoque","epoques","archives","jadis","anciennes","historique","histoire") && !has("circuit","balade","parcours")
            || words.any{it.toIntOrNull() in 1800..2010} -> Demande(IntentAnjou.EPOQUES)
        has("circuit","patrimoine","balade","promenade","parcours","randonnee") -> Demande(IntentAnjou.CIRCUIT,minutes=time?:120)
        has("parking","parkings","garer","stationnement") -> Demande(IntentAnjou.STATIONNEMENT,suffix)
        has("tram","tramway","trams","tramways","irigo") -> Demande(IntentAnjou.TRAM,
            suffix.ifBlank{if(has("iceparc","icepark","patinoire"))"iceparc" else ""})
        has("restaurant","restaurants","resto","restos","manger","dejeuner","diner") -> Demande(IntentAnjou.RESTAURANT,suffix,
            time,open,has("demain","soir","lundi","mardi","mercredi","jeudi","vendredi","samedi","dimanche") ||
                duration?.groupValues?.get(2)=="h" && !has("pied","marche"))
        else -> Demande(IntentAnjou.LIEUX,q.replace(Regex("""^(ou est|trouve moi|trouve|cherche|montre moi|ou se trouve) """),""))
    }
}

private val parisZone=ZoneId.of("Europe/Paris")
private val jours=listOf("lun.","mar.","mer.","jeu.","ven.","sam.","dim.")
private val plage=Regex("""(\d\d?):(\d\d)-(\d\d?):(\d\d)""")
private val jourActif=Regex("""([a-z]{3}\.)(?:-([a-z]{3}\.))?""")

// Fêtes légales métropolitaines. Les horaires généraux ne prédisent pas
// les dérogations ni les annonces exceptionnelles.
private fun ferie(date:LocalDate):Boolean {
    if(date.monthValue*100+date.dayOfMonth in setOf(101,501,508,714,815,1101,1111,1225))return true
    val y=date.year
    val a=y%19;val b=y/100;val c=y%100
    val h=(19*a+b-b/4-(b-(b+8)/25+1)/3+15)%30
    val l=(32+2*(b%4)+2*(c/4)-h-c%4)%7
    val x=h+l-7*((a+11*h+22*l)/451)+114
    val easter=LocalDate.of(y,x/31,x%31+1)
    return date.toEpochDay()-easter.toEpochDay() in setOf(1L,39L,50L)
}

internal fun horaireConnu(hours:String,whenAt:ZonedDateTime):Boolean {
    val now=whenAt.withZoneSameInstant(parisZone)
    if(ferie(now.toLocalDate()))return false
    if(hours=="Tous les jours, 24 h sur 24" || hours=="24/7")return true
    val t=now.hour*60+now.minute
    val day=now.dayOfWeek.value-1
    val seen=mutableSetOf<Int>()
    var open=false
    for(line in hours.trim().lines()){
        val days=mutableSetOf<Int>()
        val ranges=if(line.firstOrNull()?.isDigit()==true){
            days.addAll(0..6);line
        }else{
            for(part in line.substringBefore(" ").split(',')){
                val m=jourActif.matchEntire(part)?:return false
                val a=jours.indexOf(m.groupValues[1])
                val b=jours.indexOf(m.groupValues[2].ifBlank{m.groupValues[1]})
                if(a<0||b<0)return false
                for(i in 0..((b-a+7)%7))days.add((a+i)%7)
            }
            line.substringAfter(" ","")
        }
        if(days.any{!seen.add(it)})return false
        if(ranges=="fermé")continue
        for(period in ranges.split(',')){
            val fields=plage.matchEntire(period.trim())?.groupValues?.drop(1)?.map{it.toInt()}?:return false
            val (ah,am,bh,bm)=fields
            if(ah>23 || am>59 || bh>24 || bm>59 || bh==24 && bm>0)return false
            val start=60*ah+am;val end=60*bh+bm
            if(start==end)return false
            if(day in days && t>=start && (end>t || end<start))open=true
            if(end<start && (day+6)%7 in days && t<end && !ferie(now.minusDays(1).toLocalDate()))open=true
        }
    }
    return open
}

private fun pause(point:Geo,place:Place,roads:Routes,profile:RouteProfile):Pair<Journey,Int>?{
    val j=roads.route(point,place.point,Mode.WALK,profile)?:return null
    val inGap=distance(point,j.points.first())
    val outGap=distance(place.point,j.points.last())
    if(maxOf(inGap,outGap)>60)return null
    val seconds=j.seconds+ceil((inGap+outGap)*profile.style.pace/1.1).toInt()
    return j to seconds
}

private fun boucle(index:Places,roads:Routes,home:Geo,minutes:Int,profile:RouteProfile):ReponseAnjou{
    if(minutes !in 15..360)return ReponseAnjou("Durée à préciser","Indiquez une durée entre 15 minutes et 6 heures.")
    val budget=minutes*60
    val stops=mutableListOf<Proposition>()
    val legs=mutableListOf<Journey>()
    val first=Place("","Point de départ",home,"")
    var current=first
    var access=0
    var walking=0
    var back:Pair<Journey,Int>?=null
    val candidates=index.all.filter{it.category=="Patrimoine" && distance(home,it.point)<minutes*35}
        .sortedBy{distance(home,it.point)+(if(it.id.startsWith("v:"))0 else 300)}.take(30).toMutableList()
    val visit=if(minutes<45)300 else 600
    val tried=HashSet<String>()
    while(stops.size<8 && walking+access+visit*(stops.size+1)<budget){
        val next=candidates.asSequence().filter{p->p.id !in tried && distance(current.point,p.point)>50 &&
            stops.none{distance(p.point,it.place.point)<75}}.minByOrNull{
                distance(current.point,it.point)+(if(it.id.startsWith("v:"))0 else 300)
            }?:break
        tried.add(next.id)
        val out=pause(current.point,next,roads,profile)?:continue
        val ret=pause(next.point,first,roads,profile)?:continue
        if(walking+access+out.second+ret.second+(stops.size+1)*visit>budget)continue
        legs+=out.first
        walking+=out.first.seconds
        access+=out.second-out.first.seconds
        back=ret
        stops+=Proposition(next,duration(out.second)+" à pied · "+duration(visit)+" sur place",current.point)
        current=next
    }
    val ret=back?:return ReponseAnjou("Aucune boucle dans ce délai","Essayez une durée plus longue ou déplacez la carte vers un centre historique.")
    legs+=ret.first
    walking+=ret.first.seconds
    access+=ret.second-ret.first.seconds
    val points=mutableListOf<Geo>()
    val steps=mutableListOf<Step>()
    for((i,leg) in legs.withIndex()){
        val offset=if(points.isEmpty())0 else points.lastIndex
        if(points.isEmpty())points.addAll(leg.points) else points.addAll(leg.points.drop(1))
        if(i>0)steps+=Step(offset,"Étape $i · "+stops[i-1].place.name)
        steps.addAll(leg.steps.filter{it.at<leg.points.lastIndex && (it.at>0 || i==0)}.map{it.copy(at=offset+it.at)})
    }
    steps+=Step(points.lastIndex,"Retour au départ")
    val total=walking+access+visit*stops.size
    val note="Circuit patrimoine · "+duration(walking+access)+" de marche et d’accès estimés · "+duration(visit*stops.size)+" de pauses. Retour inclus. Visites extérieures depuis l’espace public."
    val circuit=Journey(points,legs.sumOf{it.meters},total,steps,note)
    return ReponseAnjou("${stops.size} étapes · ${duration(total)}",note+" Budget de "+duration(budget)+
        ". Dernier retour à pied en ${duration(ret.second)}. Le tracé se limite aux accès du réseau.",stops,circuit)
}

internal fun repondreAnjou(d:Demande,index:Places,home:Geo,now:ZonedDateTime,roads:()->Routes,transit:()->Irigo,
                            profile:RouteProfile=RouteProfile()):ReponseAnjou {
    fun place(q:String):Place?=when(q){
        "gare","gare saint laud","gare d angers"->index.byId("v:gare")
        "iceparc","ice parc","icepark","patinoire"->index.byId("v:iceparc")
        else->index.search(q,home,limit=1).firstOrNull()
    }
    fun link(title:String,detail:String)=ReponseAnjou(title,detail,bouton=d.type)
    when(d.type){
        IntentAnjou.CRUES -> return link("Rivières et crues","Consultez les stations, les mesures disponibles et leur heure de mise à jour.")
        IntentAnjou.AGENDA -> return link("Agenda et travaux","Consultez les sorties et les chantiers répertoriés, avec leurs dates.")
        IntentAnjou.EPOQUES -> return link("Au fil du temps","Comparez les vues disponibles pour différentes périodes.")
        IntentAnjou.CIRCUIT -> return boucle(index,roads(),home,d.minutes?:120,profile)
        IntentAnjou.TRAM -> {
            if(d.lieu.isBlank())return link("Réseau Irigo","Indiquez une destination après « vers », ou ouvrez le suivi Irigo.")
            val dest=place(d.lieu)?:return link("Destination inconnue","Précisez le nom du lieu ou de l’arrêt.")
            val irigo=transit()
            val stop=irigo.tramAccess(dest.point)
            val access=stop?.let{pause(it.second,dest,roads(),profile)}
            val j=irigo.route(home,dest.point,now,roads(),tramOnly=true)
            val line=j?.steps?.filter{" · Tram " in it.instruction}?.joinToString("\n"){it.instruction}
            val text=listOfNotNull(stop?.let{"Station proche · "+it.first+if(access!=null)" · "+duration(access.second)+" à pied" else ""},
                j?.note,line?.takeIf{it.isNotBlank()},if(j==null)"Aucun trajet en tram trouvé à cette heure depuis ce point." else null).joinToString("\n")
            return ReponseAnjou("Tram vers "+dest.name,text,listOf(Proposition(dest,dest.address)),j,d.type)
        }
        IntentAnjou.RESTAURANT,IntentAnjou.STATIONNEMENT -> {
            val food=d.type==IntentAnjou.RESTAURANT
            if(d.horaireInconnu)return ReponseAnjou("Horaires à confirmer","Je peux comparer les horaires annoncés pour maintenant et l’arrivée à pied.")
            val centre=if(d.lieu.isBlank()||d.lieu=="moi")null else place(d.lieu)
                ?:return ReponseAnjou("Point de départ introuvable","Précisez le nom du lieu.")
            val ref=centre?.point?:home
            val radius=d.minutes?.times(90.0)?:2500.0
            val choices=index.all.asSequence().filter{p->
                if(food)p.category=="Restaurants" else p.category=="Transports" && "parking" in p.name.lowercase(Locale.ROOT)
            }.filter{distance(it.point,ref)<=radius && (!d.ouvert || horaireConnu(it.hours,now))}
                .sortedBy{distance(it.point,ref)}.take(22).mapNotNull{p->
                    val (path,secs)=if(food)pause(ref,p,roads(),profile)?:return@mapNotNull null
                        else pause(p.point,centre?:Place("","Point de départ",ref,""),roads(),profile)?:return@mapNotNull null
                    if(d.minutes!=null && secs>d.minutes*60)return@mapNotNull null
                    if(d.ouvert && !horaireConnu(p.hours,now.plusSeconds(secs.toLong())))return@mapNotNull null
                    secs to Proposition(p,duration(secs)+" à pied · "+metres(path.meters)+" sur le réseau"+
                        (if(d.ouvert)" · ouvert selon les horaires" else ""),if(food)ref else null)
                }.sortedBy{it.first}.take(5).map{it.second}.toList()
            val anchor=centre?.name?:"votre point de départ"
            val msg=if(food)"Depuis $anchor"+(d.minutes?.let{" · $it min maximum"}?:"")+
                 (if(d.ouvert)" · horaires annoncés à l’heure actuelle et à l’arrivée. Confirmez auprès du restaurant." else "")
                else "Temps de marche du parking vers $anchor. Places libres et conditions d’accès inconnues."
            return ReponseAnjou(if(choices.isEmpty())"Aucun résultat confirmé" else if(food)"Restaurants à pied" else "Parkings à proximité",
                msg+"\nSélection parmi les fiches proches disposant d’un chemin calculé.",choices)
        }
        IntentAnjou.LIEUX -> {
            val places=index.search(d.lieu,home,limit=5)
            return ReponseAnjou(if(places.isEmpty())"Aucun lieu identifié" else "Lieux trouvés",
                "Distances à vol d’oiseau. Précisez le nom ou la commune pour affiner.",
                places.map{Proposition(it,metres(distance(home,it.point))+" · "+it.address)})
        }
    }
}
