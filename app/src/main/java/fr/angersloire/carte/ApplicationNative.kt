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
}
