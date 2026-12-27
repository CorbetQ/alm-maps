package fr.angersloire.carte

import android.annotation.SuppressLint
import android.content.Context
import android.location.*
import android.os.Bundle
import android.os.Looper
import android.os.SystemClock
import android.speech.tts.TextToSpeech
import androidx.compose.runtime.*
import androidx.compose.ui.platform.LocalContext
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.compose.LocalLifecycleOwner
import java.util.Locale

@Composable
@SuppressLint("MissingPermission")
fun Tracking(enabled:Boolean,onLocation:(Fix)->Unit,onProblem:(String)->Unit) {
    val context=LocalContext.current
    val owner=LocalLifecycleOwner.current
    val receive by rememberUpdatedState(onLocation)
    val problem by rememberUpdatedState(onProblem)
    DisposableEffect(enabled,owner) {
        val manager=context.getSystemService(Context.LOCATION_SERVICE) as LocationManager
        var latest:Location?=null
        val listener=object: LocationListener {
            override fun onLocationChanged(p:Location) {
                val last=latest
                if(!p.hasAccuracy()||p.accuracy>2000||SystemClock.elapsedRealtimeNanos()-p.elapsedRealtimeNanos>20_000_000_000)return
                if(last!=null&&(p.elapsedRealtimeNanos<=last.elapsedRealtimeNanos||
                        p.elapsedRealtimeNanos-last.elapsedRealtimeNanos<8_000_000_000&&p.accuracy>last.accuracy*1.6))return
                latest=p
                receive(Fix(Geo(p.latitude,p.longitude),p.accuracy.toDouble(),
                    p.bearing.toDouble().takeIf{p.hasBearing()&&p.speed>1.3f},p.elapsedRealtimeNanos/1000000))
            }
            override fun onProviderDisabled(provider:String){}
            override fun onProviderEnabled(provider:String){}
            @Deprecated("Anciennes versions Android") override fun onStatusChanged(provider:String?,status:Int,extras:Bundle?){}
        }
        fun start(){
            if(!enabled)return
            var count=0
            for(prov in listOf(LocationManager.GPS_PROVIDER,LocationManager.NETWORK_PROVIDER)){
                try {
                    if(manager.isProviderEnabled(prov)){
                        manager.requestLocationUpdates(prov,1100L,1f,listener,Looper.getMainLooper())
                        count++
                    }
                }catch(_:SecurityException){}catch(_:IllegalArgumentException){}
            }
            if(count==0)problem("Activez la localisation du téléphone et autorisez son utilisation.")
        }
        val observer=LifecycleEventObserver{_,ev->
            when(ev){
                Lifecycle.Event.ON_START->start()
                Lifecycle.Event.ON_STOP->manager.removeUpdates(listener)
                else -> Unit
            }
        }
        owner.lifecycle.addObserver(observer)
        onDispose {owner.lifecycle.removeObserver(observer);manager.removeUpdates(listener)}
    }
}

@Composable
fun Voice(enabled:Boolean, text:String?) {
    val ctx=LocalContext.current.applicationContext
    var voice by remember { mutableStateOf<TextToSpeech?>(null) }
    DisposableEffect(enabled) {
        var active=enabled
        var engine:TextToSpeech?=null
        if(enabled)engine=TextToSpeech(ctx){code->
            if(active && code==TextToSpeech.SUCCESS) {
                engine?.language=Locale.FRANCE
                voice=engine
            }
        }
        onDispose {active=false;voice=null;engine?.shutdown()}
    }
    LaunchedEffect(text,voice){
        if(text!=null)voice?.speak(text,TextToSpeech.QUEUE_FLUSH,null,"etape") else voice?.stop()
    }
}
