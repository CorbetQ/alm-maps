package fr.angersloire.carte

import android.content.*
import android.graphics.BitmapFactory
import android.net.Uri
import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.*
import androidx.compose.ui.draw.*
import androidx.compose.ui.graphics.*
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.semantics.*
import androidx.compose.ui.text.*
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.*
import androidx.compose.ui.unit.*
import kotlinx.coroutines.*

data class Palette(val ink:Long,val dim:Long,val main:Long,val paper:Long,val accent:Long,val chip:Long,val warn:Long,val surface:Long=0xFFFFFFFF,val night:Boolean=false)
enum class Appearance(val title:String){SYSTEM("Système"),LIGHT("Clair"),DARK("Sombre")}
val regular=Palette(0xFF112D41,0xFF485F72,0xFF006658,0xFFF0F4F7,0xFFD4F5EB,0xFFE5EDF2,0xFFA53419)
val midnight=Palette(0xFFF2F7FC,0xFFB4C7D7,0xFF70E1C5,0xFF091520,0xFF123F40,0xFF243C4D,0xFFFFAB8A,0xFF122635,true)
val midnightStrong=Palette(0xFFFFFFFF,0xFFE7F3FF,0xFF92FFDD,0xFF000000,0xFF0B3434,0xFF1E3441,0xFFFFCAAD,0xFF08131C,true)
val strong=Palette(0xFF000000,0xFF152024,0xFF003B34,0xFFFFFFFF,0xFFC0F8DC,0xFFE4EFEA,0xFF701B07)
val LocalPalette=staticCompositionLocalOf{regular}
val ink:Color @Composable get()=Color(LocalPalette.current.ink)
val dim:Color @Composable get()=Color(LocalPalette.current.dim)
val emerald:Color @Composable get()=Color(LocalPalette.current.main)
val paper:Color @Composable get()=Color(LocalPalette.current.paper)
val mist:Color @Composable get()=Color(LocalPalette.current.accent)
val soft:Color @Composable get()=Color(LocalPalette.current.chip)
val rust:Color @Composable get()=Color(LocalPalette.current.warn)
val panel:Color @Composable get()=Color(LocalPalette.current.surface)
val onAccent:Color @Composable get()=if(LocalPalette.current.night)Color(0xFF052522) else Color.White
val banner=Color(0xFF103448)
val gold=Color(0xFFFFCF78)
val round=RoundedCornerShape(22.dp)
val medium=RoundedCornerShape(15.dp)
val B=FontWeight.Bold
val S=FontWeight.SemiBold
fun categoryIcon(c:String)=when(c){
    "Restaurants"->R.drawable.i_utensils
    "Parcs"->R.drawable.i_trees
    "Commerces"->R.drawable.i_shopping_bag
    "Cafés"->R.drawable.i_coffee
    "Patrimoine"->R.drawable.i_castle
    "Culture"->R.drawable.i_landmark
    "Transports"->R.drawable.i_bus
    "Santé"->R.drawable.i_heart_pulse
    "Hébergement"->R.drawable.i_hotel
    "Loisirs"->R.drawable.i_star
    "Services"->R.drawable.i_building_2
    "Adresses"->R.drawable.i_map_pin_house
    else->R.drawable.i_map_pin
}
@Composable fun hue(c:String)=Color(if(LocalPalette.current.night)when(c){
    "Restaurants","Patrimoine"->0xFFFFB68B
    "Cafés","Culture"->0xFFDDACFF
    "Commerces","Transports"->0xFFA5CDFF
    else->0xFF83E6CB
} else when(c){
    "Restaurants","Patrimoine"->0xFFA94119
    "Cafés","Culture"->0xFF713991
    "Commerces","Transports"->0xFF18509C
    else->0xFF006457
})
fun modeIcon(k:Mode)=when(k){
    Mode.CAR->R.drawable.i_car
    Mode.TRANSIT->R.drawable.i_train_front
    Mode.WALK->R.drawable.i_footprints
    Mode.BIKE->R.drawable.i_bike
}
@Composable fun Pic(id:Int,size:Int=22,color:Color=ink,label:String?=null){
    Icon(painterResource(id),label,Modifier.size(size.dp),tint=color)
}
@Composable fun Label(t:String,sz:Int=16,w:FontWeight=FontWeight.Normal,c:Color=ink,mod:Modifier=Modifier,lines:Int=Int.MAX_VALUE){
    Text(t,mod,color=c,fontSize=sz.sp,fontWeight=w,lineHeight=(sz*1.32).sp,maxLines=lines,overflow=if(lines==Int.MAX_VALUE) TextOverflow.Clip else TextOverflow.Ellipsis,letterSpacing=0.sp)
}
@Composable fun Heading(text:String,modifier:Modifier=Modifier){
    Label(text,21,B,ink,modifier.semantics{heading()})
}
@Composable fun Tool(id:Int,label:String,active:Boolean=false,shadow:Boolean=false,click:()->Unit){
    val shape=CircleShape
    Box(Modifier.sizeIn(minWidth=48.dp,minHeight=48.dp).then(if(shadow)Modifier.shadow(5.dp,shape) else Modifier)
        .clip(shape).background(if(active)emerald else panel).clickable(role=Role.Button,onClick=click)
        .semantics{contentDescription=label},contentAlignment=Alignment.Center){
        Pic(id,23,if(active)onAccent else ink)
    }
}
@Composable fun Action(label:String,icon:Int,mod:Modifier=Modifier,primary:Boolean=true,enabled:Boolean=true,click:()->Unit){
    val fg=if(!enabled) dim else if(primary)onAccent else emerald
    val bg=if(!enabled) soft else if(primary) emerald else mist
    Row(mod.defaultMinSize(minHeight=52.dp,minWidth=52.dp).clip(round).background(bg)
        .clickable(enabled=enabled,role=Role.Button,onClick=click).padding(horizontal=14.dp,vertical=12.dp),
        verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.Center){
        Pic(icon,21,fg);Spacer(Modifier.width(9.dp));Label(label,16,B,fg,Modifier.weight(1f,fill=false))
    }
}
@Composable fun Token(name:String,icon:Int,on:Boolean=false,raised:Boolean=false,tint:Color=emerald,click:()->Unit){
    Row(Modifier.heightIn(min=48.dp).then(if(raised)Modifier.shadow(3.dp,CircleShape) else Modifier)
        .clip(CircleShape).background(if(on)emerald else panel)
        .then(if(!on)Modifier.border(1.dp,soft,CircleShape) else Modifier)
        .clickable(role=Role.Button,onClick=click).semantics{selected=on}.padding(horizontal=if(raised)12.dp else 15.dp,vertical=9.dp),
        verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(8.dp)){
        Pic(icon,19,if(on)onAccent else tint);Label(name,15,S,if(on)onAccent else ink)
    }
}
@Composable fun Groups(active:String?,floating:Boolean=false,choose:(String?)->Unit){
    Row(Modifier.fillMaxWidth().horizontalScroll(rememberScrollState()).padding(horizontal=16.dp,vertical=6.dp),
        horizontalArrangement=Arrangement.spacedBy(8.dp)){
        if(!floating)Token("Tout",R.drawable.i_compass,active==null){choose(null)}
        categories.forEach{c->Token(c,categoryIcon(c),active==c,floating,hue(c)){choose(if(c==active)null else c)}}
    }
}
/** Deux actions de même importance, empilées quand leur libellé risquerait de se couper. */
@Composable fun ActionPair(one:@Composable (Modifier)->Unit,two:@Composable (Modifier)->Unit){
    BoxWithConstraints(Modifier.fillMaxWidth()){
        if(maxWidth.value/LocalDensity.current.fontScale<265f){
            Column(verticalArrangement=Arrangement.spacedBy(8.dp)){
                one(Modifier.fillMaxWidth())
                two(Modifier.fillMaxWidth())
            }
        }else Row(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.spacedBy(8.dp)){
            one(Modifier.weight(1f))
            two(Modifier.weight(1f))
        }
    }
}

@Composable fun Frame(mod:Modifier=Modifier,inner:@Composable ColumnScope.()->Unit){
    Column(mod.fillMaxWidth().clip(round).background(panel).padding(16.dp),verticalArrangement=Arrangement.spacedBy(12.dp),content=inner)
}
@Composable fun Item(icon:Int,title:String,sub:String="",mod:Modifier=Modifier,click:()->Unit){
    val narrow=LocalDensity.current.fontScale>1.45f
    Row(mod.fillMaxWidth().heightIn(min=52.dp).clip(medium).background(panel).clickable(role=Role.Button,onClick=click)
        .padding(14.dp),Arrangement.spacedBy(13.dp),Alignment.CenterVertically){
        Box(Modifier.size(40.dp).clip(medium).background(mist),contentAlignment=Alignment.Center){
            Pic(icon,20,emerald)
        }
        Column(Modifier.weight(1f)){Label(title,16,S);if(sub.isNotEmpty())Label(sub,14,c=dim)}
        if(!narrow)Pic(R.drawable.i_chevron_right,18,dim)
    }
}
@Composable fun Header(title:String,back:(()->Unit)?=null,action:@Composable (() -> Unit)?=null){
    val compact=LocalConfiguration.current.screenHeightDp<480 || LocalDensity.current.fontScale>1.35f
    Row(Modifier.fillMaxWidth().padding(horizontal=if(back==null)18.dp else 8.dp,vertical=if(compact)2.dp else 8.dp),
        verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(10.dp)){
        if(back!=null)Tool(R.drawable.i_arrow_left,"Retour"){back()}
        Column(Modifier.weight(1f)){
            if(!compact&&back==null)Row(verticalAlignment=Alignment.CenterVertically,horizontalArrangement=Arrangement.spacedBy(6.dp)){
                Box(Modifier.size(16.dp,4.dp).clip(CircleShape).background(emerald))
                Label("Angers Loire Carte",13,S,emerald)
            }
            Label(title,if(compact)19 else if(back==null)31 else 24,B,ink,Modifier.semantics{heading()})
        }
        action?.invoke()
    }
}
private val covers=object:android.util.LruCache<String,ImageBitmap>(12*1024*1024){
    override fun sizeOf(key:String,value:ImageBitmap)=value.width*value.height*4
}
internal fun loadPhoto(ctx:Context,path:String):ImageBitmap?{
    if(path.isBlank())return null
    covers.get(path)?.let{return it}
    return runCatching{
        val probe=BitmapFactory.Options().apply{inJustDecodeBounds=true}
        ctx.assets.open("atlas/"+path).use { BitmapFactory.decodeStream(it,null,probe) }
        val decode=BitmapFactory.Options().apply{
            // La valeur implicite 0 est admise par le décodeur Android, pas comme diviseur.
            inSampleSize=1
            while(maxOf(probe.outWidth,probe.outHeight)/inSampleSize>1280)inSampleSize*=2
        }
        ctx.assets.open("atlas/"+path).use{BitmapFactory.decodeStream(it,null,decode)?.asImageBitmap()}
            ?.also{covers.put(path,it)}
    }.getOrNull()
}
@Composable fun Photo(place:Place,mod:Modifier){
    val ctx=LocalContext.current
    val img by key(place.photo){produceState<ImageBitmap?>(covers.get(place.photo)){
        if(value==null&&place.photo.isNotEmpty()) value=withContext(Dispatchers.IO){loadPhoto(ctx,place.photo)}
    }}
    Box(mod.clip(medium).background(hue(place.category).copy(alpha=.1f)),contentAlignment=Alignment.Center){
        if(img!=null)Image(img!!,null,Modifier.fillMaxSize(),contentScale=ContentScale.Crop)
        else Pic(categoryIcon(place.category),26,hue(place.category))
    }
}
@Composable fun PlaceRow(p:Place,m:CarteModel,click:()->Unit){
    val compact=LocalDensity.current.fontScale>1.3f || LocalConfiguration.current.screenWidthDp<350
    Row(Modifier.fillMaxWidth().heightIn(min=56.dp).clip(medium).background(panel).clickable(role=Role.Button,onClick=click)
        .padding(12.dp),Arrangement.spacedBy(13.dp),Alignment.CenterVertically){
        if(!compact)Photo(p,Modifier.size(58.dp))
        Column(Modifier.weight(1f),Arrangement.spacedBy(3.dp)){
            Label(p.name,17,B)
            Label(p.category+"  ·  "+metres(distance(m.around,p.point)),14,S,hue(p.category))
            if(p.address.isNotBlank()&&p.address!=p.name)Label(p.address,14,c=dim)
        }
        Pic(R.drawable.i_chevron_right,19,dim)
    }
}
@Composable fun SearchPill(m:CarteModel,settings:Boolean=false){
    BoxWithConstraints(Modifier.fillMaxWidth().padding(horizontal=if(settings)0.dp else 16.dp)){
        val ratio=maxWidth.value/LocalDensity.current.fontScale
        Row(Modifier.fillMaxWidth().then(if(settings)Modifier.shadow(6.dp,CircleShape) else Modifier)
            .clip(CircleShape).background(panel).padding(end=6.dp),verticalAlignment=Alignment.CenterVertically){
            Row(Modifier.weight(1f).heightIn(min=56.dp).clip(CircleShape)
                .clickable(role=Role.Button){m.search()}
                .clearAndSetSemantics{
                    role=Role.Button;contentDescription="Rechercher un lieu"
                    onClick{m.search();true}
                }.padding(horizontal=14.dp,vertical=5.dp),
                horizontalArrangement=Arrangement.spacedBy(10.dp),verticalAlignment=Alignment.CenterVertically){
                Pic(R.drawable.i_search,24,emerald)
                if(ratio>=122)Label(when{ratio<184->"Lieu";ratio<271->"Chercher";settings->"Rechercher un lieu";else->"Nom, adresse, activité…"},
                    16,S,ink,Modifier.weight(1f))
                if(!settings&&ratio>275)Pic(R.drawable.i_arrow_right,22,emerald)
            }
            if(settings){
                VerticalDivider(Modifier.height(24.dp),color=soft,thickness=2.dp)
                Tool(R.drawable.i_settings_2,"Réglages"){m.page=Page.SETTINGS}
            }
        }
    }
}
fun openLink(ctx:Context,url:String){
    val uri=Uri.parse(url)
    val action=when(uri.scheme){
        "https","http"->Intent.ACTION_VIEW
        "tel"->Intent.ACTION_DIAL
        "package"->if(uri.schemeSpecificPart==ctx.packageName)android.provider.Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES else return
        else->return
    }
    runCatching{ctx.startActivity(Intent(action,uri))}.onFailure{
        android.widget.Toast.makeText(ctx,"Aucune application compatible",android.widget.Toast.LENGTH_LONG).show()
    }
}
