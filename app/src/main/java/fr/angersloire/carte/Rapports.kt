package fr.angersloire.carte

import android.app.Application
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.*
import androidx.compose.ui.unit.dp
import androidx.core.content.FileProvider
import kotlinx.coroutines.*
import org.json.JSONArray
import java.io.File
import java.io.InputStream
import java.io.OutputStream
import java.util.Locale

internal data class Report(
    val version:String, val title:String, val path:String, val pages:Int, val summary:String,
    val bytes:Long
) {
    val archive get()=path.startsWith("atlas/")
    val filename get()=if(archive)"Atlas-$version.pdf" else "$version-${title.replace(' ','-').replace('’','-')}.pdf"
    val description get()=buildString {
        append("PDF · $pages ")
        append(if(pages==1)"page" else "pages")
        append(" · ")
        append(if(bytes<1_000_000) "${(bytes+999)/1000} ko" else String.format(Locale.FRANCE,"%.1f Mo",bytes/1e6))
    }
}

internal fun reportIndex(json:String,length:(String)->Long):List<Report> {
    val rows=JSONArray(json)
    val reports=List(rows.length()){i->
        val r=rows.getJSONObject(i)
        val path=r.getString("fichier")
        require(path.matches(Regex("""(?:(?:atlas|versions)/)?[A-Za-z0-9._-]+[.]pdf""")))
        Report(r.getString("version"),r.getString("nom"),path,r.getInt("pages"),r.getString("resume"),length(path))
    }
    require(reports.isNotEmpty()&&reports.distinctBy{it.path}.size==reports.size)
    require(reports.all{it.pages>0&&it.bytes>0&&it.title.isNotBlank()})
    require(reports.all{it.version.matches(Regex("""(?:V[1-9][0-9]*|[0-9]+[.][0-9]+[.][0-9]+(?:-alpha[0-9]+)?)"""))})
    require(reports.all{r->r.filename.none{it=='/' || it=='\\' || it.isISOControl()}})
    require(reports.distinctBy{it.filename}.size==reports.size)
    return reports
}

internal fun copyReport(input:InputStream,output:OutputStream,size:Long){
    val written=input.copyTo(output)
    check(written==size){"Copie incomplète du rapport"}
}

class ReportLibrary(
    private val app:Application,
    private val scope:CoroutineScope,
    private val notify:(String)->Unit
) {
    var busy by mutableStateOf(false)
        private set
    private val catalog by lazy {
        val json=app.assets.open("rapports.json").bufferedReader().use{it.readText()}
        reportIndex(json){path->app.assets.open(path).use{it.available().toLong()}}
    }
    internal suspend fun list()=withContext(Dispatchers.IO){catalog}

    // Le chemin fourni par la WebView doit correspondre à un rapport du catalogue.
    fun open(path:String)=transfer(path,null)
    fun save(path:String,destination:Uri)=transfer(path,destination)
    private fun transfer(path:String,destination:Uri?){
        if(busy)return
        busy=true
        scope.launch {
            try {
                val file=withContext(Dispatchers.IO){
                    val r=catalog.single{it.path==path}
                    app.assets.open(r.path).use { input->
                        if(destination!=null){
                            check(destination.scheme=="content")
                            val output=checkNotNull(app.contentResolver.openOutputStream(destination,"w"))
                            output.use{copyReport(input,it,r.bytes)}
                            null
                        }else{
                            val dir=File(app.cacheDir,"rapports").apply{mkdirs()}
                            val target=File(dir,r.filename)
                            target.outputStream().use{copyReport(input,it,r.bytes)}
                            target
                        }
                    }
                }
                if(file==null) notify("Rapport enregistré dans le dossier choisi.")
                else {
                    val uri=FileProvider.getUriForFile(app,app.packageName+".updates",file)
                    app.startActivity(Intent(Intent.ACTION_VIEW).setDataAndType(uri,"application/pdf")
                        .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK))
                }
            }catch(e:CancellationException){throw e}
            catch(_:ActivityNotFoundException){notify("Aucun lecteur PDF disponible. Vous pouvez télécharger le rapport.")}
            catch(_:Exception){
                notify(if(destination==null)"Ouverture impossible. Réessayez depuis les rapports de version."
                    else "Enregistrement impossible. Vérifiez le dossier et l’espace disponible.")
            }finally{busy=false}
        }
    }
}

// Le sélecteur peut recréer l’activité. Conserver l’identifiant du PDF et
// enregistrer le lanceur même si le panneau des rapports n’est plus visible.
@Composable internal fun rememberReportDownload(m:CarteModel):(Report)->Unit {
    var pending by rememberSaveable{mutableStateOf<String?>(null)}
    val launcher=rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("application/pdf")){uri->
        val path=pending
        pending=null
        if(uri!=null&&path!=null)m.reports.save(path,uri)
    }
    return {report->
        if(pending==null&&!m.reports.busy){
            pending=report.path
            try{launcher.launch(report.filename)}
            catch(_:ActivityNotFoundException){
                pending=null
                m.notice="Le sélecteur de fichiers Android est indisponible."
            }
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable internal fun Reports(m:CarteModel,download:(Report)->Unit){
    var archives by rememberSaveable{mutableStateOf(false)}
    val rows by produceState<List<Report>?>(null,m.reports){
        value=try{m.reports.list()}catch(e:CancellationException){throw e}catch(_:Exception){emptyList()}
    }
    key(archives){
        Section("Rapports de version",m){
            FlowRow(Modifier.fillMaxWidth(),horizontalArrangement=Arrangement.spacedBy(8.dp),
                verticalArrangement=Arrangement.spacedBy(8.dp)){
                Token("Application",R.drawable.i_book_open,!archives){archives=false}
                Token("Atlas",R.drawable.i_layers,archives){archives=true}
            }
            Label(if(archives)"Les éditions de la carte ont leur propre numérotation."
                else "Les PDF sont disponibles hors ligne. Choisissez où les enregistrer.",15,c=dim)
            val reports=rows
            if(reports==null){Label("Ouverture des rapports…");return@Section}
            if(reports.isEmpty()){Label("Catalogue des rapports indisponible.",c=rust);return@Section}
            for(report in reports.filter{it.archive==archives}){
                Frame{
                    val current=!report.archive&&report.version==BuildConfig.VERSION_NAME
                    Label(when {
                        current -> "Version installée · ${report.version}"
                        archives -> "Atlas · ${report.version}"
                        else -> "Version ${report.version}"
                    },14,B,emerald)
                    Heading(report.title)
                    Label(report.summary,15)
                    Label(report.description,14,S,dim)
                    val enabled=!m.reports.busy
                    val name=report.title
                    ActionPair({mod->
                        Action("Télécharger",R.drawable.i_download,
                            mod.semantics{contentDescription="Télécharger le rapport $name"},enabled=enabled){download(report)}
                    },{mod->
                        Action("Ouvrir",R.drawable.i_external_link,
                            mod.semantics{contentDescription="Ouvrir le rapport $name"},false,enabled){m.reports.open(report.path)}
                    })
                }
            }
        }
    }
}
