package fr.angersloire.carte

/** Adaptateur Android. L'ordre des pages et les décisions sont contrôlés par ApplicationNativeTest. */
internal object ApplicationNative {
    init { System.loadLibrary("services") }
    const val TRACK=-1
    const val WALK=-2
    const val CLASSIC=-3
    const val PICK=-4
    const val STOP=-5
    const val CLEAR=-6
    const val PIN=-7
    const val NONE=-8
    const val REJECT=0
    const val OUTSIDE=1
    const val ACCEPT=2
    const val START=3
    const val KEEP=0
    const val ARRIVAL=1
    const val REPLAN=2
    const val SAY=3
    const val SAY_NEAR=4
    external fun retour(page:Int,detail:Int,search:Int,tram:Int,hydro:Int,flags:Int):Int
    external fun position(now:Long,time:Long,lat:Double,lon:Double,accuracy:Double,
                          previous:Long,priorAccuracy:Double,waiting:Boolean):Int
    external fun guidage(accuracy:Double,remaining:Double,gap:Double,next:Double,car:Boolean,
                         recalc:Boolean,pending:Boolean,delay:Long,speech:Boolean):Int
    external fun reception(age:Long,accuracy:Double,gap:Double,guiding:Boolean,transit:Boolean):Int

    external fun transition(state:Long,event:Int,value:Int):Long
    external fun action(state:Long,tracking:Boolean,guiding:Boolean,journey:Boolean,pin:Boolean):Int
    const val BANDEAU=1
    const val OUTILS=2
    const val ETAPES=4
    const val ONGLETS=8
    const val MODES=16
    external fun panneaux(state:Long,basic:Boolean,ready:Boolean,focus:Boolean,
                          journey:Boolean,pin:Boolean,tracking:Boolean):Int
    const val COURT=1
    const val DEUX_COLONNES=2
    const val ICONES_SEULES=4
    const val ICONES=8
    const val PAYSAGE=16
    const val VILLE_MASQUEE=32
    const val VILLE_COURTE=64
    const val METEO=128
    external fun disposition(width:Float,height:Float,screenHeight:Int,font:Float,cityLength:Int):Int
    const val IGNORER=0
    const val CHOISIR=1
    const val REPERE=2
    external fun toucher(state:Long,guiding:Boolean,journey:Boolean,lat:Double,lon:Double):Int
    const val ARRET_TRAM=1
    const val ARRET_GPS=2
    external fun commande(op:String,tracking:Boolean,following:Boolean):Int
    external fun rotation(angle:Double,delta:Double):Double
    external fun zoom(factor:Double,absolute:Boolean):Double
    external fun problemeTrajet(failed:Boolean,transit:Boolean,restricted:Boolean,closures:Boolean):Int

    // Plan autonome. La caméra est [latitude, longitude, zoom, nord en degrés].
    external fun geste(view:DoubleArray,width:Int,height:Int,density:Float,tilt:Float,
                       x:Float,y:Float,nextX:Float,nextY:Float,span:Float,nextSpan:Float,
                       turn:Float,doubleTap:Boolean):Boolean
    external fun cadrage(view:DoubleArray,width:Int,height:Int,density:Float,bounds:DoubleArray?,
                         lat:Double,lon:Double,zoom:Double,delta:Double,heading:Double,
                         fixLat:Double,fixLon:Double,bearing:Double)
    external fun projeter(points:DoubleArray,bounds:DoubleArray)
}

enum class Page { MAP, EXPLORE, ROUTE, SAVED, SETTINGS, FIND, PLACE, STEPS, LAYERS, DATA, REPORTS, TRAMWAY, BUILDINGS, HYDRO, ANJOU, AGENDA, EPOQUES, INTERIEUR, PACKS }
enum class Target { DETAIL, ORIGIN, DESTINATION }

/** Un instantané par ViewModel, sans pointeur JNI ni état commun entre fenêtres.
 * Le réducteur natif écrit un seul mot que Compose peut observer atomiquement. */
internal enum class IntentCarte {
    OUVRIR, RETOUR, RECHERCHE, POINTER, ETAPE, MARQUER, PROMENADE, ATLAS, TRAJET,
    SUIVRE, RUE, COMPLET, RECHARGER
}
@JvmInline
internal value class Navigation(val bits:Long = 8L shl 20) {
    val page get()=Page.entries[bits.toInt() and 31]
    val target get()=Target.entries[(bits shr 25).toInt() and 3]
    val picking get()=Target.entries.getOrNull(((bits shr 27).toInt() and 3)-1)
    val follow get()=bits and (1L shl 29)!=0L
    val walk get()=bits and (1L shl 30)!=0L
    val classic get()=bits and (1L shl 31)!=0L
    fun next(intent:IntentCarte,arg:Int=0)=Navigation(ApplicationNative.transition(bits,intent.ordinal,arg))
    fun next(intent:IntentCarte,on:Boolean)=next(intent,if(on)1 else 0)
    fun back(tracking:Boolean,guiding:Boolean,journey:Boolean,pin:Boolean)=
        ApplicationNative.action(bits,tracking,guiding,journey,pin)
}
