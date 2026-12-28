package fr.angersloire.carte

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.os.Looper
import android.view.*
import android.graphics.Canvas
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.ui.Modifier
import androidx.compose.runtime.*
import androidx.compose.foundation.layout.*
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.Density
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.TextLayoutResult
import org.json.JSONObject
import org.json.JSONArray
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.node.RootForTest
import androidx.compose.ui.semantics.*
import java.io.File
import java.time.Duration
import org.junit.*
import org.junit.runner.RunWith
import org.robolectric.*
import org.robolectric.annotation.*

@RunWith(RobolectricTestRunner::class)
@Config(sdk=[35], qualifiers="fr-w390dp-h844dp-port-mdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class Captures {
    val directory=File(System.getenv("ALC_CAPTURES")?:"../verification").apply { mkdirs() }
    private fun waitUi(ms:Long=450){
        Shadows.shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(ms))
    }
    private fun find(view:View):RootForTest? {
        if(view is RootForTest)return view
        if(view is ViewGroup)for(i in 0 until view.childCount)find(view.getChildAt(i))?.let{return it}
        return null
    }
    @Test fun ecran(){
        val controller=Robolectric.buildActivity(ComponentActivity::class.java).setup()
        val host=controller.get()
        val m=CarteModel(host.application)
        val root=host.window.decorView
        val image=BitmapFactory.decodeFile(File("../verification/accueil-390.png").path).asImageBitmap()
        m.mapReady=true
        var narrow by mutableStateOf(false)
        var zoom by mutableStateOf(1f)
        host.setContent {
            CompositionLocalProvider(LocalDensity provides Density(1f,zoom)){
                Box(if(narrow)Modifier.size(320.dp,620.dp) else Modifier.fillMaxSize()){
                    App(m){Image(image,null,Modifier.fillMaxSize(),contentScale=ContentScale.Crop)}
                }
            }
        }
        waitUi()
        repeat(30){if(m.directory==null){Thread.sleep(65);waitUi(100)}}
        require(m.directory!=null)
        val owner=find(root)!!.semanticsOwner
        fun tree(n:SemanticsNode):List<SemanticsNode> = listOf(n)+n.children.flatMap(::tree)
        fun press(key:String,afterClick:()->Unit={}){
            root.draw(Canvas(Bitmap.createBitmap(root.width,root.height,Bitmap.Config.ARGB_8888)));waitUi(220)
            val node=tree(owner.rootSemanticsNode).firstOrNull{n->
                n.config.contains(SemanticsActions.OnClick) && (n.config.getOrNull(SemanticsProperties.Text)?.any{it.text==key}==true ||
                n.config.getOrNull(SemanticsProperties.ContentDescription)?.contains(key)==true)
            } ?: error("Commande introuvable sur ${m.page} : $key")
            check(node.config[SemanticsActions.OnClick].action!!.invoke())
            afterClick()
            waitUi()
        }
        fun settle(){repeat(6){waitUi(220);Thread.sleep(160)}}
        fun screen(name:String){
            waitUi()
            val out=Bitmap.createBitmap(if(narrow)320 else root.width,if(narrow)620 else root.height,Bitmap.Config.ARGB_8888)
            repeat(3){root.draw(Canvas(out));waitUi(250);Thread.sleep(150)}
            root.draw(Canvas(out))
            File(directory,"compose-$name.png").outputStream().use{out.compress(Bitmap.CompressFormat.PNG,100,it)}
            val nodes=tree(owner.rootSemanticsNode)
            val rows=JSONArray()
            for(n in nodes){
                val c=n.config
                val layout=mutableListOf<TextLayoutResult>()
                c.getOrNull(SemanticsActions.GetTextLayoutResult)?.action?.invoke(layout)
                rows.put(JSONObject().apply{
                    put("name",(c.getOrNull(SemanticsProperties.ContentDescription).orEmpty()+c.getOrNull(SemanticsProperties.Text).orEmpty().map{it.text}).joinToString(" | "))
                    put("x",n.boundsInRoot.left.toDouble());put("y",n.boundsInRoot.top.toDouble())
                    put("w",n.size.width);put("h",n.size.height)
                    put("visible", n.boundsInRoot.width>0 && n.boundsInRoot.height>0)
                    put("role",c.getOrNull(SemanticsProperties.Role)?.toString()?:"")
                    put("press",c.contains(SemanticsActions.OnClick))
                    put("heading",c.contains(SemanticsProperties.Heading))
                    put("disabled",c.contains(SemanticsProperties.Disabled))
                    put("selected",c.getOrNull(SemanticsProperties.Selected)==true)
                    put("switch",c.getOrNull(SemanticsProperties.ToggleableState)?.toString()?:"")
                    put("edit",c.contains(SemanticsActions.SetText))
                    put("live",c.contains(SemanticsProperties.LiveRegion))
                    put("scroll",c.contains(SemanticsProperties.VerticalScrollAxisRange))
                    put("measures",layout.joinToString { "W${it.size.width}/${it.multiParagraph.width},H${it.size.height}/${it.multiParagraph.height},lines=${it.lineCount},excess=${it.multiParagraph.didExceedMaxLines},ell=${(0 until it.lineCount).any{l->it.isLineEllipsized(l)}}" })
                    put("paragraphFlag",layout.any{it.hasVisualOverflow})
                    put("overflow",layout.any{l->l.multiParagraph.didExceedMaxLines || l.didOverflowHeight ||
                        (0 until l.lineCount).any{i->l.isLineEllipsized(i)||l.getLineLeft(i)<0||l.getLineRight(i)>l.size.width}})
                    put("lines",layout.joinToString {l->(0 until l.lineCount).map {i->"${l.getLineLeft(i)}..${l.getLineRight(i)}"}.toString()})
                    put("sp",(layout.firstOrNull()?.layoutInput?.style?.fontSize?.value?:0f).toDouble())
                })
            }
            File(directory,"ui-$name.json").writeText(rows.toString(1))
        }
        screen("carte")
        press("Réglages");settle();screen("options-clair");press("Sombre");settle();check(m.dark&&m.prefs.getString("appearance",null)=="DARK")
        screen("sombre-options");press("Retour");screen("sombre-carte")
        press("Explorer");screen("sombre-explorer");press("Trajet");screen("sombre-trajet")
        press("Favoris");screen("sombre-favoris");press("Carte");settle();press("Réglages");settle();screen("theme-retour")
        press("Clair");settle();check(!m.dark);press("Système");settle();check(m.appearance==Appearance.SYSTEM)
        press("Retour")
        press("Explorer");settle();screen("explorer")
        press("Architecture en 3D");settle();screen("architecture")
        press("Voir le bâtiment en 3D");settle();check(m.page==Page.MAP);screen("retour-architecture")
        press("Explorer");settle();screen("retour-explorer")
        press("Château d’Angers");settle();screen("lieu")
        press("Ajouter aux favoris");screen("enregistre")
        press("Trajet");screen("incomplet")
        m.origin=Stopover("Gare d’Angers Saint-Laud",Geo(47.46445,-.55685));settle();screen("trajet")
        press("Inverser le trajet");check(m.origin!!.name=="Château d’Angers")
        press("Irigo");settle();screen("irigo")
        press("À pied");press("Calculer le trajet");settle()
        repeat(32){if(m.pending){Thread.sleep(150);waitUi(150)}};require(m.journey!=null){m.error?:"Pas de calcul"}
        val route=m.journey!!
        File(directory,"itineraire.json").writeText(JSONArray(route.points.map{it.pair()}).toString())
        screen("navigation")
        press("Étapes");screen("etapes");m.clearJourney()
        m.page=Page.SAVED;settle();screen("favoris")
        m.search();m.query="chateau angres";settle();screen("recherche")
        m.page=Page.LAYERS;screen("calques")
        press("Nuit");check(m.world.light=="night");press("Auto")
        press("Suivre une rame")
        m.world.snapshot(JSONObject("""{"date":"2027-01-12","simulated":true,"trains":[{"id":"1001","line":"A","destination":"Verneau","model":"Citadis 302","nextStop":"Centre de Congrès","speed":23,"limit":25,"status":"service"}]}"""))
        screen("flotte")
        press("B");screen("ligne-vide")
        check(tree(owner.rootSemanticsNode).any{n->n.config.getOrNull(SemanticsProperties.Text)?.any{
            it.text.startsWith("Ligne B · Aucune rame simulée")
        }==true})
        press("Toutes")
        press("Ligne A · 1001 → Verneau")
        screen("suivi")
        press("Arrêter le suivi du tramway");check(m.world.selected==null)
        m.page=Page.SETTINGS;screen("options")
        press("Rapports de version");settle();screen("rapports")
        press("Atlas");settle();screen("archives")
        press("Application");press("Retour");check(m.page==Page.SETTINGS)
        press("Fort contraste");press("Agrandir le texte");press("Réduire les animations");screen("lecture")
        m.big=false;narrow=true;zoom=1.5f
        m.page=Page.MAP;screen("compact")
        m.page=Page.ROUTE;screen("compact-trajet")
        m.page=Page.SETTINGS;screen("compact-options")
        zoom=2f;screen("double")
        press("Rapports de version");settle();screen("rapports-double")
        press("Atlas");settle();screen("archives-double")
        press("Retour");check(m.page==Page.SETTINGS)
        m.page=Page.LAYERS;screen("calques-double")
        press("Suivre une rame");screen("flotte-double")
        m.page=Page.MAP;screen("double-carte")
        m.page=Page.ROUTE;screen("double-trajet")
        // Le fond est fixe. On teste les commandes Compose et l'état du modèle.
        m.page=Page.MAP;zoom=1f;narrow=false;waitUi()
        screen("retour-carte")
        press("Plein écran");screen("plein-ecran")
        press("Quitter le plein écran")
        m.basicMode(automatic=true);m.notice=null;m.mapReady=true
        screen("allegee")
        press("Orienter au nord");check(m.angle==0.0)
        press("Tourner à gauche de 30 degrés")
        check(kotlin.math.abs(Math.toDegrees(m.angle)+30.0)<1e-6)
        press("Tourner à droite de 30 degrés")
        check(kotlin.math.abs(m.angle)<1e-6)
        press("Tourner à droite de 30 degrés")
        check(kotlin.math.abs(Math.toDegrees(m.angle)-30.0)<1e-6)
        press("Orienter au nord");check(m.angle==0.0)
        press("Relancer la carte détaillée"){
            check(!m.basic&&!m.mapReady)
            // Le fond fixe ne possède aucun moteur WebView pour signaler le chargement.
            m.ready()
        }
        controller.pause().stop().destroy()
    }
}
