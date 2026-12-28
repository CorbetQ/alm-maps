package fr.angersloire.carte

import android.Manifest.permission.*
import android.content.pm.PackageManager
import android.location.*
import android.os.*
import android.speech.tts.TextToSpeech
import android.view.WindowManager
import android.view.KeyEvent
import androidx.activity.*
import androidx.activity.compose.setContent
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.runtime.*
import java.util.Locale

class MainActivity: ComponentActivity(),LocationListener {
    private val vm:CarteModel by viewModels()
    private val manager by lazy {getSystemService(LocationManager::class.java)}
    private var active=false
    private var speaker:TextToSpeech?=null
    private var speakingReady=false
    private val ask=registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()){
        if(permitted()){
            vm.setLocation(true);listen()
            if(!precise())vm.notice="Position approximative. La précision peut être modifiée dans Android."
        }else{
            vm.setLocation(false)
            vm.notice="Localisation refusée. Choisissez un point de départ sur la carte."
        }
    }
    private fun precise()=checkSelfPermission(ACCESS_FINE_LOCATION)==PackageManager.PERMISSION_GRANTED
    private fun permitted()=precise()||checkSelfPermission(ACCESS_COARSE_LOCATION)==PackageManager.PERMISSION_GRANTED
    // La touche Retour physique doit être acquittée sans attendre que la
    // WebView focalisée termine sa file de commandes de rendu.
    private var returning=false
    override fun dispatchKeyEvent(event:KeyEvent):Boolean{
        if(event.keyCode==KeyEvent.KEYCODE_BACK){
            if(event.action==KeyEvent.ACTION_DOWN && event.repeatCount==0){
                returning=vm.walk && vm.page==Page.MAP && vm.bancId==null
            }
            if(returning){
                if(event.action==KeyEvent.ACTION_UP){
                    returning=false
                    if(!event.isCanceled)window.decorView.post{
                        if(vm.walk && vm.page==Page.MAP)vm.back()
                    }
                }
                return true
            }
        }
        return super.dispatchKeyEvent(event)
    }
    override fun onCreate(state:Bundle?){
        super.onCreate(state)
        enableEdgeToEdge(statusBarStyle=SystemBarStyle.light(0,0),navigationBarStyle=SystemBarStyle.light(0,0))
        vm.askLocation={
            if(permitted()){vm.setLocation(true);listen()}
            else ask.launch(arrayOf(ACCESS_FINE_LOCATION,ACCESS_COARSE_LOCATION))
        }
        vm.say={text->if(speakingReady&&active) speaker?.speak(text,TextToSpeech.QUEUE_FLUSH,null,"guide")}
        // Départ à froid du scénario de référence. Ne modifie pas les préférences.
        if(state==null && vm.laboDisponible && intent.getBooleanExtra("reference_webgl",false)){
            vm.vulkan=false
        }
        if(state==null && vm.laboDisponible && intent.getBooleanExtra("banc_promenade",false)){
            vm.lancerBanc(intent.getStringExtra("banc_id"))
        }
        // Seule l'édition d'essai indépendante démarre dans la visionneuse.
        if(state==null && BuildConfig.APPLICATION_ID=="fr.angersloire.carte.temps"){
            vm.page=Page.EPOQUES
        }
        setContent{
            LaunchedEffect(vm.locationOn){if(!vm.locationOn)manager.removeUpdates(this@MainActivity)}
            LaunchedEffect(vm.guiding){
                if(vm.guiding)window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
                else {window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);speaker?.stop()}
            }
            LaunchedEffect(vm.speech){
                if(vm.speech && speaker==null){
                    speaker=TextToSpeech(this@MainActivity){status->
                        speakingReady=status==TextToSpeech.SUCCESS && (speaker?.setLanguage(Locale.FRANCE)?:-1)>=0
                        if(!speakingReady)vm.notice="Installez une voix française dans les réglages de synthèse vocale."
                    }
                } else if(!vm.speech)speaker?.stop()
            }
            App(vm)
        }
    }
    @Suppress("MissingPermission")
    private fun listen(){
        if(!active||!vm.locationOn)return
        if(!permitted()){vm.setLocation(false);return}
        manager.removeUpdates(this)
        val providers=listOf(LocationManager.GPS_PROVIDER,LocationManager.NETWORK_PROVIDER)
            .filter{ (it!=LocationManager.GPS_PROVIDER||precise())&&it in manager.allProviders }
        val listeners=providers.filter{provider->
            runCatching{manager.requestLocationUpdates(provider,1000L,0f,this,Looper.getMainLooper())}.isSuccess
        }
        if(listeners.none{manager.isProviderEnabled(it)})vm.notice="Activez la localisation dans les réglages Android."
    }
    override fun onLocationChanged(p:Location){
        if(!vm.locationOn||!active||!p.hasAccuracy())return
        vm.location(Fix(Geo(p.latitude,p.longitude),p.accuracy.toDouble(),
            if(p.hasBearing()&&p.speed>.9f)p.bearing.toDouble() else null,p.elapsedRealtimeNanos/1000000))
    }
    override fun onProviderEnabled(provider:String){listen()}
    override fun onProviderDisabled(provider:String){if(vm.locationOn)vm.notice="Signal de localisation indisponible ou réduit."}
    @Deprecated("Anciennes versions Android") override fun onStatusChanged(provider:String?,status:Int,extras:Bundle?){}
    override fun onStart(){super.onStart();active=true;listen()}
    override fun onStop(){active=false;manager.removeUpdates(this);speaker?.stop();super.onStop()}
    override fun onDestroy(){speaker?.shutdown();vm.sink=null;vm.askLocation={};vm.say={};super.onDestroy()}
}
