package fr.angersloire.carte

import android.graphics.BitmapFactory
import androidx.compose.foundation.*
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.layout.*
import androidx.compose.material3.Slider
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.*
import androidx.compose.ui.graphics.drawscope.clipRect
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.semantics.*
import androidx.compose.ui.unit.*
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.*
import kotlin.math.*

internal data class Epoque(val nom:String,val id:String,val pm:String,val archive:Boolean=false){
    fun lien(z:Int,x:Int,y:Int):String{
        val style=if(archive)"BDORTHOHISTORIQUE" else "normal"
        val format=if(archive)"png" else "jpeg"
        return "https://data.geopf.fr/wmts?SERVICE=WMTS&VERSION=1.0.0&REQUEST=GetTile&LAYER=$id&STYLE=$style&FORMAT=image/$format&TILEMATRIXSET=PM_$pm&TILEMATRIX=$z&TILEROW=$y&TILECOL=$x"
    }
}
private const val ORTHO="ORTHOIMAGERY.ORTHOPHOTOS"
internal val series=listOf(
    Epoque("État-major · XIXᵉ","GEOGRAPHICALGRIDSYSTEMS.ETATMAJOR40","6_15"),
    Epoque("1950–1965","$ORTHO.1950-1965","0_18",true),
    Epoque("1965–1980","$ORTHO.1965-1980","3_18",true),
    Epoque("1980–1995","$ORTHO.1980-1995","3_18",true),
    Epoque("2000–2005","${ORTHO}2000-2005","6_18"),
    Epoque("Récent",ORTHO,"0_19")
)
private data class Vue(val x:Double,val y:Double){
    fun geo()=Geo(Math.toDegrees(atan(sinh(PI*(1-2*y)))),360*x-180)
}
private fun Geo.vue()=Vue((lon+180)/360,(1-asinh(tan(Math.toRadians(lat)))/PI)*.5)
private data class Case(val url:String,val x:Int,val y:Int,val ancien:Boolean)
@Composable internal fun Epoques(m:CarteModel){
    var focus by remember{mutableStateOf(m.center.vue())}
    var index by remember{mutableIntStateOf(1)}
    var zoom by remember{mutableIntStateOf(15)}
    var taille by remember{mutableStateOf(IntSize.Zero)}
    var part by remember{mutableFloatStateOf(.5f)}
    var drag by remember{mutableStateOf(Offset.Zero)}
    var reload by remember{mutableIntStateOf(0)}
    val cache=remember{android.util.LruCache<String,ImageBitmap>(60)}
    val images=remember{mutableStateMapOf<String,ImageBitmap>()}
    val pas=max(taille.width,taille.height).coerceAtLeast(540)/3
    val largeur=pas.toDouble()*(1 shl zoom)
    val ax=focus.x*largeur-taille.width/2
    val ay=focus.y*largeur-taille.height/2
    val cases=remember(focus,index,zoom,taille){
        buildList {
            for(y in floor(ay/pas).toInt()..floor((ay+taille.height)/pas).toInt())
                for(x in floor(ax/pas).toInt()..floor((ax+taille.width)/pas).toInt())
                    for(i in listOf(index,series.lastIndex))add(Case(series[i].lien(zoom,x,y),x*pas,y*pas,i==index))
        }
    }
    var etat by remember{mutableStateOf("")}
    LaunchedEffect(cases,reload){
        if(taille.width==0)return@LaunchedEffect
        etat="Lecture des archives IGN…"
        images.clear()
        val permits=Semaphore(4)
        delay(120)
        cases.map{c->launch{
            val bmp=cache.get(c.url)?:permits.withPermit{
                withContext(Dispatchers.IO){runCatching{
                    val data=donnees(c.url,900000)
                    BitmapFactory.decodeByteArray(data,0,data.size)?.asImageBitmap()
                }.getOrNull()}
            }
            if(bmp!=null){images[c.url]=bmp;cache.put(c.url,bmp)}
        }}.joinAll()
        etat=if(images.size<cases.size)"${cases.size-images.size} tuiles indisponibles. Changez de période ou réessayez." else "Faites glisser la carte pour déplacer les deux vues."
    }
    Section("Au fil du temps",m){
        Label("Comparez un même lieu · ${m.city}",18,B)
        Row(Modifier.horizontalScroll(rememberScrollState()),horizontalArrangement=Arrangement.spacedBy(6.dp)){
            series.dropLast(1).forEachIndexed{i,d->
                Token(d.nom,R.drawable.i_rotate_ccw,index==i){index=i;if(i==0)zoom=min(zoom,15)}
            }
        }
        Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.SpaceBetween){
            Label(series[index].nom,15,B);Label("Vue récente",15,B)
        }
        val trait=emerald
        Canvas(Modifier.fillMaxWidth().height(315.dp).background(soft).onSizeChanged{taille=it}
            .semantics{contentDescription="Photographies et plans IGN. À gauche, ${series[index].nom}. À droite, photographie récente."}
            .pointerInput(focus,largeur){
                detectDragGestures(onDragEnd={
                    val point=Vue(focus.x-drag.x/largeur,focus.y-drag.y/largeur)
                    if(point.geo().inRegion())focus=point
                    drag=Offset.Zero
                },onDragCancel={drag=Offset.Zero}){change,movement->change.consume();drag+=movement}
            }){
            val split=size.width*part
            for(c in cases){
                val bmp=images[c.url]?:continue
                clipRect(left=if(c.ancien)0f else split,right=if(c.ancien)split else size.width){
                    drawImage(bmp,dstOffset=IntOffset((c.x-ax+drag.x).roundToInt(),(c.y-ay+drag.y).roundToInt()),dstSize=IntSize(pas,pas))
                }
            }
            drawLine(Color.White,Offset(split,0f),Offset(split,size.height),4.dp.toPx())
            drawLine(trait,Offset(split,0f),Offset(split,size.height),2.dp.toPx())
        }
        Slider(part,{part=it},Modifier.semantics{contentDescription="Part de la vue ancienne"})
        Row(Modifier.horizontalScroll(rememberScrollState()),horizontalArrangement=Arrangement.spacedBy(6.dp)){
            Token("Zoom −",R.drawable.i_map){zoom=max(12,zoom-1)}
            Token("Zoom +",R.drawable.i_map){zoom=min(if(index==0)15 else 18,zoom+1)}
            Token("Recentrer",R.drawable.i_map_pinned){focus=m.center.vue()}
            Token("Recharger",R.drawable.i_rotate_ccw){reload++}
        }
        Label(etat,14,c=dim)
        Action("Voir ici sur la carte",R.drawable.i_map_pin){m.mark(m.dropped(focus.geo()))}
        Label("© IGN · Géoplateforme. Les fourchettes indiquent la période de prise de vue, variable selon le secteur. La vue récente est la dernière orthophoto publiée. Les tuiles du secteur affiché sont demandées en ligne.",14,c=dim)
    }
}
