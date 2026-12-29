package fr.angersloire.carte

import android.graphics.Canvas as Toile
import android.graphics.Paint
import android.graphics.Path
import android.graphics.Typeface
import android.os.SystemClock
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.nativeCanvas
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.IntSize
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.repeatOnLifecycle
import kotlinx.coroutines.delay
import kotlin.math.*

internal const val ARCHIVES_TRAM="https://archives.angers.fr/chroniques-historiques/les-chroniques-par-annees/1996-2000/les-joies-du-tramway-de-genie-a-place-ney/index.html"
private const val CREME=0xfffff6dc.toInt()
private const val CARMIN=0xff971e38.toInt()
private const val PETROLE=0xff00566b.toInt()

internal class Traits1900 {
    private val trait=Paint(Paint.ANTI_ALIAS_FLAG).apply{
        style=Paint.Style.STROKE;strokeJoin=Paint.Join.ROUND;strokeCap=Paint.Cap.ROUND
    }
    private val point=Paint(Paint.ANTI_ALIAS_FLAG)
    private val texte=Paint(Paint.ANTI_ALIAS_FLAG).apply{typeface=Typeface.DEFAULT_BOLD}
    private val trace=Path()
    fun dessiner(c:Toile,zone:IntSize,cam:Chambre,d:Double,lignes:List<Desserte>){
        val m=d.toFloat()
        val x0=zone.width*.5f;val y0=zone.height*.5f
        val epaisseur=if(lignes.size==1)3.8f else if(cam.niveau>=15)2.9f else 2f
        // Une seule sous-couche pour conserver les intersections et les troncs partagés.
        for(fond in listOf(true,false))for(l in lignes){
            trace.rewind()
            for((i,pt) in l.points.withIndex()){
                val xy=cam.versEcran(pt,d)
                val x=x0+xy.x.toFloat();val y=y0+xy.y.toFloat()
                if(i==0)trace.moveTo(x,y) else trace.lineTo(x,y)
            }
            for(voie in l.aiguilles)for((i,pt) in voie.withIndex()){
                val xy=cam.versEcran(pt,d)
                if(i==0)trace.moveTo(x0+xy.x.toFloat(),y0+xy.y.toFloat())
                else trace.lineTo(x0+xy.x.toFloat(),y0+xy.y.toFloat())
            }
            trait.color=if(fond)CREME else if(l.banlieue)PETROLE else CARMIN
            trait.strokeWidth=m*(epaisseur+if(fond)2.6f else 0f)
            c.drawPath(trace,trait)
        }
        val vus=mutableSetOf<PlanAncien>()
        texte.textSize=12f*m
        for(l in lignes)for(i in 0..1){
            val pt=if(i==0)l.points.first() else l.points.last()
            if(!vus.add(pt))continue
            val xy=cam.versEcran(pt,d)
            val x=x0+xy.x.toFloat();val y=y0+xy.y.toFloat()
            val couleur=if(l.banlieue)PETROLE else CARMIN
            point.color=couleur;c.drawCircle(x,y,5.5f*m,point)
            point.color=CREME;c.drawCircle(x,y,3.4f*m,point)
            val ensemble=lignes.size>1&&cam.niveau<14.5
            val capitale=ensemble && l.id=="IV" && i==0
            if((lignes.size==1 || capitale || ensemble&&l.banlieue&&i==1) && x in 0f..zone.width.toFloat() && y in 0f..zone.height.toFloat()){
                val nom=if(capitale)"Angers" else if(i==0)l.nom.substringBefore(" – ") else l.nom.substringAfterLast(" – ")
                val w=texte.measureText(nom)+14*m
                val left=(x-w*(if(ensemble&&l.id=="T").88f else .5f)).coerceIn(3*m,max(3*m,zone.width-w-3*m))
                val top=if(capitale)y-75*m else if(y<100*m||ensemble&&l.id=="É")y+11*m else y-34*m
                point.color=couleur
                c.drawRoundRect(left,top,left+w,top+22*m,7*m,7*m,point)
                texte.color=CREME
                c.drawText(nom,left+7*m,top+15*m,texte)
            }
        }
    }
}

/** Couche indépendante. L'animation ne reprojette ni le bâti ni les images d'archives. */
@Composable internal fun MotricesTemps(an:Int,cam:Chambre,d:Double,lignes:List<Desserte>,dates:PaireTemps,part:Float){
    val owner=LocalLifecycleOwner.current
    val tick=remember{mutableLongStateOf(SystemClock.uptimeMillis())}
    val p=remember{Paint(Paint.ANTI_ALIAS_FLAG)}
    LaunchedEffect(owner){
        owner.lifecycle.repeatOnLifecycle(Lifecycle.State.STARTED){
            while(true){delay(80);tick.longValue=SystemClock.uptimeMillis()}
        }
    }
    Canvas(Modifier.fillMaxSize()){
        val c=drawContext.canvas.nativeCanvas
        val t=tick.longValue/1000.0
        c.save()
        if(dates.comparer){
            val limite=part*size.width
            if(dates.gauche==an)c.clipRect(0f,0f,limite,size.height)
            else c.clipRect(limite,0f,size.width,size.height)
        }
        for(l in lignes){
            val (pt,direction)=l.voiture(t+(l.id.hashCode() and 255)*.97)
            val xy=cam.versEcran(pt,d)
            val x=size.width*.5f+xy.x.toFloat();val y=size.height*.5f+xy.y.toFloat()
            if(x< -20*d||x>size.width+20*d||y< -20*d||y>size.height+20*d)continue
            val a=direction+cam.angle
            c.save();c.translate(x,y)
            c.rotate(Math.toDegrees(atan2(cam.pente*sin(a),cos(a))).toFloat())
            c.scale(d.toFloat(),d.toFloat())
            p.color=0xff2b2626.toInt();c.drawRoundRect(-11f,-5.7f,11f,5.7f,4f,4f,p)
            p.color=if(l.banlieue)PETROLE else CARMIN;c.drawRoundRect(-10f,-4.8f,10f,4.8f,3.5f,3.5f,p)
            p.color=CREME;c.drawRoundRect(-7.3f,-3.4f,7.3f,3.4f,1.8f,1.8f,p)
            p.color=0xffbda986.toInt();c.drawRoundRect(-4.5f,-1.7f,4.5f,1.7f,1f,1f,p)
            p.color=0xffffdb6b.toInt();c.drawCircle(9.4f,0f,1.3f,p)
            c.restore()
        }
        c.restore()
    }
}

@Composable internal fun MenuTramTemps(an:Int,lignes:List<Desserte>,active:Boolean,selection:String?,anime:Boolean,calme:Boolean,
    afficher:(Boolean)->Unit,animer:(Boolean)->Unit,choisir:(String?)->Unit){
    val ctx=LocalContext.current
    Label(if(an==1925)"Après la réorganisation de 1923, cinq dessertes passent par le Ralliement. Les codes sont des repères de lecture." else "Fin 1900 · six lignes urbaines et deux suburbaines. La ligne I se divise vers la place Ney et la gare Saint-Serge.",16)
    Toggle("Afficher le réseau","Rouge pour Angers, bleu pour la banlieue. Les cercles marquent les terminus.",active,afficher)
    if(calme)Label("Motrices immobiles car la réduction des animations est activée dans les réglages.",15,c=dim)
    else Toggle("Animer les motrices","En balade 3D et sur les plans. Positions fixes en survol, sans horaires d’époque.",anime,animer)
    Item(R.drawable.i_map_pin,"Tout le réseau","Cadrer les ${lignes.size} lignes"){choisir(null)}
    Item(R.drawable.i_landmark,"Place du Ralliement","Revenir au cœur du réseau"){choisir("centre")}
    for(l in lignes){
        val code=if(l.banlieue)"Banlieue" else if(l.id=="I bis")"I" else l.id
        Item(if(selection==l.id)R.drawable.i_check else R.drawable.i_train_front,"$code · ${l.nom}",l.via){choisir(l.id)}
    }
    Label("Les parcours suivent les rues documentées. Les courbes, les aiguillages et la position précise des rails sont estimés. Les teintes et les symboles sont des conventions de lecture.",15,c=dim)
    Label("© contributeurs OpenStreetMap · ODbL. Géométrie indicative sur les axes actuels.",14,c=dim)
    Item(R.drawable.i_external_link,"Archives municipales d’Angers","Sylvain Bertoldi, Les joies du tramway, novembre 2000"){
        openLink(ctx,ARCHIVES_TRAM)
    }
}
