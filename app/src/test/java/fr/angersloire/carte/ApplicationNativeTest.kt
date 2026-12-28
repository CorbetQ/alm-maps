package fr.angersloire.carte

import org.junit.Assert.*
import org.junit.Assume.assumeTrue
import org.junit.Before
import org.junit.Test

class ApplicationNativeTest {
    @Before fun init(){assumeTrue(java.lang.Boolean.getBoolean("alm.services"))}

    @Test fun ecrans(){
        for(page in Page.entries) for(bits in 0..127){
            val expected=when(page){
                Page.PLACE->Page.SAVED
                Page.ANJOU,Page.AGENDA,Page.EPOQUES,Page.INTERIEUR,Page.BUILDINGS->Page.EXPLORE
                Page.DATA,Page.REPORTS,Page.PACKS->Page.SETTINGS
                Page.FIND->Page.ROUTE
                Page.TRAMWAY->Page.FIND
                Page.HYDRO->Page.LAYERS
                Page.MAP->null
                else->Page.MAP
            }
            val result=ApplicationNative.retour(page.ordinal,Page.SAVED.ordinal,Page.ROUTE.ordinal,
                Page.FIND.ordinal,Page.LAYERS.ordinal,bits)
            val action=if(bits==0) -8 else -1-Integer.numberOfTrailingZeros(bits)
            assertEquals(page.name,expected?.ordinal?:action,result)
        }
    }

    @Test fun position(){
        fun check(age:Long=0,accuracy:Double=4.0,previous:Long=0,lat:Double=47.45)=
            ApplicationNative.position(50000,50000-age,lat,-.55,accuracy,previous,8.0,true)
        assertEquals(3,check(15000,40.0))
        assertEquals(2,check(3000,42.0))
        assertEquals(1,check(lat=46.0))
        assertEquals(0,check(20001))
        assertEquals(0,check(lat=Double.NaN))
        assertEquals(0,check(accuracy=Double.NaN))
        assertEquals(0,check(accuracy=26.0,previous=49000))
        assertEquals(0,check(1000,previous=49000))
        assertEquals(3,ApplicationNative.reception(15000,15.0,15.0,true,false))
        assertEquals(1,ApplicationNative.reception(0,15.0,10.0,true,true))
        assertEquals(0,ApplicationNative.reception(15001,40.0,15.0,true,false))
    }

    @Test fun guidage(){
        for(acc in listOf(4.0,25.0,42.0)) for(gap in listOf(0.0,17.0,35.0,70.0))
        for(end in listOf(14.0,15.0,150.0)) for(next in listOf(31.0,32.0,99.0,100.0))
        for(mask in 0..31){
            val car=mask and 1!=0
            val pending=mask and 2!=0
            val recalc=mask and 4!=0
            val speech=mask and 8!=0
            val delay=if(mask and 16!=0)18001L else 18000L
            val expected=when{
                acc>40->0
                end<15 && gap<17 && acc<25->1
                !pending && recalc && delay>18000->2
                !speech || gap>=35->0
                next<(if(car)100 else 32)->4
                else->3
            }
            assertEquals(expected,ApplicationNative.guidage(acc,end,gap,next,car,recalc,pending,delay,speech))
        }
    }
}
