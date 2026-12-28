package fr.angersloire.carte

import android.Manifest
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.content.pm.PackageManager
import android.os.Build
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.*
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.repeatOnLifecycle
import kotlinx.coroutines.*
import java.time.Instant
import java.time.ZoneId

@Composable internal fun demanderNotifications(m:CarteModel):()->Unit{
    val launcher=rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()){
        if(!it)m.notice="Notifications refusées. Les rappels restent visibles dans l’application."
    }
    return {
        if(Build.VERSION.SDK_INT>=33&&m.app.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED)
            launcher.launch(Manifest.permission.POST_NOTIFICATIONS)
    }
}

internal fun avertir(m:CarteModel,titre:String,message:String,eau:Boolean=false){
    m.notice="$titre · $message"
    if(m.speech)m.say("$titre. $message")
    val service=m.app.getSystemService(NotificationManager::class.java)?:return
    if(!service.areNotificationsEnabled())return
    if(Build.VERSION.SDK_INT>=33&&m.app.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=PackageManager.PERMISSION_GRANTED)return
    val canal=if(eau)"stations" else "irigo"
    runCatching{
        service.createNotificationChannel(NotificationChannel(canal,if(eau)"Repères de crue" else "Rappels Irigo",NotificationManager.IMPORTANCE_HIGH))
        service.notify(if(eau)420 else 410,Notification.Builder(m.app,canal)
            .setSmallIcon(if(eau)R.drawable.i_waves else R.drawable.i_bus)
            .setContentTitle(titre).setContentText(message).setStyle(Notification.BigTextStyle().bigText(message))
            .setCategory(Notification.CATEGORY_REMINDER).setTimeoutAfter(120000L)
            .setVisibility(Notification.VISIBILITY_PRIVATE).setAutoCancel(true).build())
    }
}
internal data class Rappel(val code:String,val ordre:Int,val descente:Boolean){
    fun retrouve(list:List<Passage>)=list.firstOrNull{it.code==code&&it.ordre==ordre}
}
internal class AssistantIrigo(private val m:CarteModel){
    var repertoire by mutableStateOf<RepertoireIrigo?>(null)
    var erreur by mutableStateOf(false)
    var maintenant by mutableLongStateOf(System.currentTimeMillis()/1000)
    var liste by mutableStateOf(emptyList<Vehicule>())
    var horaires by mutableStateOf(Arrivees(0,emptyMap()))
    var suivi by mutableStateOf<Vehicule?>(null)
    var rappel by mutableStateOf<Rappel?>(null)
    var centre by mutableStateOf(false)
    var rame3d by mutableStateOf(false)
    var choix by mutableStateOf("")
    var filtre by mutableStateOf("")
    var controle by mutableLongStateOf(0L)
    private var dernierPoint:Geo?=null
    private var donneesManquantes=false
    val actuel get()=suivi?.takeIf{fraisIrigo(it.heure,maintenant)}
    fun prochains(c:Course):List<Passage>{
        if(!fraisIrigo(horaires.edition,maintenant))return emptyList()
        return horaires.courses[c].orEmpty().filter{it.prevu>=maintenant-12}
    }
    fun nom(code:String)=repertoire?.arrets?.get(code)?.nom?:code
    fun recevoir(points:List<Vehicule>){
        maintenant=System.currentTimeMillis()/1000
        if(!m.world.live||m.layers["trams"]!=true)return
        controle=maintenant
        val rows=liste.filter{fraisIrigo(it.heure,maintenant)}.associateBy{it.numero}.toMutableMap()
        for(v in points)if(v.heure>=(rows[v.numero]?.heure?:0))rows[v.numero]=v
        liste=rows.values.toList()
        val old=suivi?:return
        val last=rows[old.numero]?:return
        if(old.course!=last.course){
            stop()
            m.notice="Ce véhicule a changé de course. Suivi et rappel arrêtés."
        }else suivi=last
    }
    fun suivre(v:Vehicule){
        if(!fraisIrigo(v.heure,System.currentTimeMillis()/1000))return
        if(m.world.selected!=null)m.world.track(null)
        if(v.course!=suivi?.course||v.numero!=suivi?.numero)rappel=null
        suivi=v
    }
    fun voir(){
        if(m.guiding||m.walk||m.classic){m.notice="Quittez le guidage ou la promenade pour centrer le véhicule.";return}
        if(actuel==null)return
        m.follow=false
        m.page=Page.MAP
        centre=true
        dernierPoint=null
        dessiner()
    }
    fun stop(){
        suivi=null;rappel=null;centre=false
        dessiner()
    }
    private fun dessiner(){
        val v=actuel.takeIf{m.mapReady&&!m.basic}
        val point=v?.point
        if(dernierPoint==point)return
        dernierPoint=point
        m.send("vehicule",v?.let{listOf(it.point.pair(),it.course.numero)})
        if(centre&&point!=null&&m.page==Page.MAP&&!m.guiding&&!m.follow&&!m.walk&&!m.classic&&m.journey==null)
            m.send("view",listOf(point.pair(),1.72,m.angle,if(m.tilt).67 else 0,m.quiet))
    }
    fun suite(p:Passage){
        val q=repertoire?.arrets?.get(p.code)?:return
        if(m.guiding){m.notice="Arrêtez le guidage avant de changer de trajet.";return}
        centre=false
        m.mode=Mode.TRANSIT
        m.station(Stopover(q.nom,q.point),Target.ORIGIN)
        m.depart=Instant.ofEpochSecond(maxOf(maintenant,p.prevu)+90L).atZone(ZoneId.of("Europe/Paris"))
        if(m.destination!=null)m.calculate() else m.notice="Choisissez la destination après la correspondance."
    }
    fun verifier(){
        maintenant=System.currentTimeMillis()/1000
        if(!m.world.live||m.layers["trams"]!=true||m.basic){
            if(suivi!=null)stop()
            liste=emptyList();horaires=Arrivees(0,emptyMap());controle=0
            return
        }
        if(m.follow||m.guiding||m.journey!=null||m.walk||m.classic)centre=false
        dessiner()
        val v=suivi?:return
        if(maintenant-v.heure>180||v.heure-maintenant>30){
            stop();m.notice="Suivi Irigo interrompu. Aucun relevé récent pour cette course."
            return
        }
        val alerte=rappel?:return
        val p=alerte.retrouve(prochains(v.course))
        if(p==null||actuel==null){
            if(!donneesManquantes){
                donneesManquantes=true
                m.notice="Prévision Irigo absente. Rappel en attente, vérifiez l’affichage à bord."
            }
            return
        }
        donneesManquantes=false
        if(p.prevu-maintenant<=if(alerte.descente)90 else 120){
            rappel=null
            avertir(m,if(alerte.descente)"Préparez votre descente" else "Votre véhicule approche",
                v.titre+" · "+nom(p.code)+" · estimation "+localHour(p.prevu))
        }
    }
}

@Composable internal fun ObserveIrigo(m:CarteModel){
    val a=m.assistant
    val owner=LocalLifecycleOwner.current
    val ouverte=m.page==Page.TRAMWAY&&!a.rame3d||a.suivi!=null
    val autorise=m.world.live&&m.layers["trams"]==true&&!m.basic
    LaunchedEffect(owner,ouverte,autorise,m.mapVersion){
        a.verifier()
        if(!ouverte||!autorise)return@LaunchedEffect
        owner.lifecycle.repeatOnLifecycle(Lifecycle.State.STARTED){
            launch{
                if(a.repertoire==null){
                    a.repertoire=withContext(Dispatchers.IO){
                        runCatching{m.app.assets.open("irigo-direct.bin").use{RepertoireIrigo(it)}}.getOrNull()
                    }
                    a.erreur=a.repertoire==null
                }
            }
            while(isActive){a.verifier();delay(1000)}
        }
    }
    LaunchedEffect(owner,ouverte,autorise,m.world.carsRefresh){
        if(ouverte&&autorise)owner.lifecycle.repeatOnLifecycle(Lifecycle.State.STARTED){
            while(isActive){
                val data=withContext(Dispatchers.IO){
                    runCatching{
                        val bytes=request("https://ara-api.enroute.mobi/irigo/gtfs/trip-updates",1_048_576)
                        DirectIrigo.passages(bytes,System.currentTimeMillis()/1000)
                    }.getOrNull()
                }
                if(data!=null&&data.edition>=a.horaires.edition)a.horaires=data
                delay(15_000)
            }
        }
    }
}
