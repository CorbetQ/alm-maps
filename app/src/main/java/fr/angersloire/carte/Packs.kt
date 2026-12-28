package fr.angersloire.carte

import android.app.Application
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.*
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.*
import kotlinx.coroutines.sync.Semaphore
import kotlinx.coroutines.sync.withPermit
import org.json.JSONObject
import java.io.File
import java.io.InputStream
import java.security.MessageDigest
import java.util.Locale

internal data class DetailFile(val path:String,val sha:String,val size:Int,val ids:Set<Int>)
internal class PackStore(val app:Application){
    private val dir=File(app.noBackupFilesDir,"cartes")
    private val prefs=app.getSharedPreferences("editions",0)
    private val catalogue by lazy {
        val raw=app.assets.open("packs.json").bufferedReader().use{JSONObject(it.readText())}
        val places=raw.getJSONArray("names")
        val rows=raw.getJSONArray("tiles")
        (0 until places.length()).map{places.getString(it)} to (0 until rows.length()).map{i->
            val row=rows.getJSONArray(i)
            val ids=row.getJSONArray(3)
            DetailFile(row.getString(0),row.getString(1),row.getInt(2),(0 until ids.length()).map{ids.getInt(it)}.toSet())
        }.associateBy{it.path}
    }
    val names get()=catalogue.first
    val files get()=catalogue.second.values
    val light by lazy {runCatching{app.assets.open("edition-legere").close()}.isSuccess}
    fun choice():Set<Int> =prefs.getStringSet("choix",emptySet()).orEmpty().mapNotNull{it.toIntOrNull()}.toSet()
    private fun file(t:DetailFile)=File(dir,t.sha)
    fun cached()=dir.listFiles().orEmpty().associate{it.name to it.length()}
    private fun save(ids:Set<Int>){
        check(prefs.edit().putStringSet("choix",ids.map{it.toString()}.toSet()).commit())
    }
    private fun verify(bytes:ByteArray,t:DetailFile):Boolean{
        if(bytes.size!=t.size)return false
        val hex=MessageDigest.getInstance("SHA-256").digest(bytes).joinToString(""){(it.toInt() and 255).toString(16).padStart(2,'0')}
        return hex==t.sha
    }
    fun open(path:String):InputStream?{
        if(!light)return null
        val t=catalogue.second[path]?:return null
        val f=file(t)
        if(f.length()!=t.size.toLong())return null
        return runCatching{f.inputStream()}.getOrNull()
    }
    suspend fun install(id:Int,step:suspend ()->Unit)=withContext(Dispatchers.IO){
        dir.mkdirs()
        save(choice()+id)
        val permits=Semaphore(4)
        val url="https://raw.githubusercontent.com/CorbetQ/alm-maps/7988aa7dd039f175f9462d51afd377fd4be89894/app/src/main/assets/atlas/"
        files.filter{id in it.ids}.map{t->async{permits.withPermit{
            val f=file(t)
            if(!f.isFile||!verify(f.readBytes(),t)){
                if(f.exists())f.delete()
                val data=donnees(url+t.path,t.size)
                check(verify(data,t))
                val tmp=File.createTempFile("carte",".part",dir)
                try{tmp.writeBytes(data);check(tmp.renameTo(f))}finally{tmp.delete()}
            }
            withContext(Dispatchers.Main){step()}
        }}}.awaitAll()
        Unit
    }
    suspend fun remove(id:Int)=withContext(Dispatchers.IO){
        val keep=choice()-id
        save(keep)
        val used=files.filter{it.ids.any(keep::contains)}.map{it.sha}.toSet()
        dir.listFiles()?.filter{it.name !in used}?.forEach{check(it.delete())}
        Unit
    }
}
private fun taille(n:Long)=String.format(Locale.FRANCE,"%.1f Mio",n/1048576.0)
@Composable internal fun PackScreen(m:CarteModel){
    val p=m.packs
    val scope=rememberCoroutineScope()
    var job by remember{mutableStateOf<Job?>(null)}
    var status by remember{mutableStateOf("")}
    var amount by remember{mutableIntStateOf(0)}
    var round by remember{mutableIntStateOf(0)}
    var cache by remember{mutableStateOf<Map<String,Long>?>(null)}
    LaunchedEffect(round){cache=withContext(Dispatchers.IO){p.names;p.cached()}}
    fun change(id:Int,delete:Boolean){
        if(job!=null)return
        amount=0
        job=scope.launch{
            try{
                if(delete)p.remove(id) else p.install(id){amount++}
                status=p.names[id]+if(delete)" · données non partagées supprimées" else " · pack vérifié"
            }catch(_:Exception){status="Transfert interrompu. Les tuiles vérifiées restent disponibles. Reprenez le téléchargement."}
            finally{job=null;round++;if(!m.basic)m.reload()}
        }
    }
    Column(Modifier.fillMaxSize()){
        Header("Cartes hors ligne",{m.back()})
        val stored=cache?:return@Column
        val ids=p.choice()
        val light=p.light
        if(job!=null){
            LinearProgressIndicator(Modifier.fillMaxWidth())
            Item(R.drawable.i_download,"Interrompre","$amount fichiers vérifiés"){job?.cancel()}
        }
        LazyColumn(contentPadding=PaddingValues(16.dp),verticalArrangement=Arrangement.spacedBy(12.dp)){
            item{
                Label(if(light)"Édition légère · "+taille(stored.values.sum())+" sur le téléphone" else "Édition complète · 29 communes",19,B)
                Label(if(light)"Les détails des sols, des surfaces LiDAR et les photos disponibles se téléchargent depuis GitHub. Les tuiles communes restent partagées. Gardez cette page ouverte." else
                    "Les détails disponibles sont inclus dans l’APK. Pour gérer ces packs séparément, installez l’édition légère de la même version.",15,c=dim)
                if(status.isNotBlank())Label(status,15,B)
            }
            items(p.names.indices.sortedBy{if(p.names[it]==m.city)"" else p.names[it]}){i->
                val rows=p.files.filter{i in it.ids}
                val missing=rows.filter{stored[it.sha]!=it.size.toLong()}
                Frame{
                    Label(p.names[i],17,B)
                    Label(if(!light)"Inclus · "+taille(rows.sumOf{it.size.toLong()}) else
                        "${rows.size-missing.size}/${rows.size} fichiers · "+taille(missing.sumOf{it.size.toLong()})+" à recevoir",14,c=dim)
                    if(light)Action(if(missing.isEmpty()&&i in ids)"Vérifier" else if(i in ids)"Reprendre" else "Installer",R.drawable.i_download,enabled=job==null){change(i,false)}
                    if(i in ids)Action("Retirer du stockage",R.drawable.i_layers,primary=false,enabled=job==null){change(i,true)}
                }
            }
        }
    }
}
