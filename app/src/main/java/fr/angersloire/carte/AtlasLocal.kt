package fr.angersloire.carte

import android.content.Context
import android.database.sqlite.SQLiteDatabase
import org.json.JSONObject
import java.io.File
import java.nio.file.Files
import java.nio.file.StandardCopyOption

class Camera(val point:Geo?=null, val zoom:Double=16.0, val delta:Double=0.0, val heading:Double?=null)
class Atlas(private val app:Context) {
    val cities=app.assets.open("atlas/data/territoire.json").bufferedReader().use {
        val c=JSONObject(it.readText()).getJSONArray("cities")
        List(c.length()) { i->
            val o=c.getJSONObject(i)
            val a=o.getJSONArray("center")
            Place("commune:"+o.getString("code"),o.getString("name"),Geo(a.getDouble(1),a.getDouble(0)),"Commune")
        }.sortedBy{it.name}
    }
    private val db:SQLiteDatabase
    init {
        val dir=app.noBackupFilesDir
        val path=File(dir,"angers-"+BuildConfig.VERSION_CODE+".mbtiles")
        if(!path.exists()){
            val tmp=File(dir,"angers.tmp")
            app.assets.open("carte/angers.mbtiles").use { src->tmp.outputStream().use { src.copyTo(it) } }
            Files.move(tmp.toPath(),path.toPath(),StandardCopyOption.REPLACE_EXISTING)
            dir.listFiles()?.filter{it!=path && it.name.endsWith(".mbtiles")}?.forEach{it.delete()}
        }
        db=SQLiteDatabase.openDatabase(path.path,null,SQLiteDatabase.OPEN_READONLY or SQLiteDatabase.NO_LOCALIZED_COLLATORS)
    }
    fun getTile(z:Int,x:Int,y:Int):ByteArray {
        if(z !in 10..16) return byteArrayOf()
        val args=arrayOf(z.toString(),x.toString(),((1 shl z)-y-1).toString())
        return db.rawQuery("SELECT tile_data FROM tiles WHERE zoom_level=? AND tile_column=? AND tile_row=?", args).use {
            if(it.moveToFirst())it.getBlob(0) else byteArrayOf()
        }
    }
}

object LocalData {
    @Volatile private var instance:Atlas?=null
    @Synchronized fun open(context:Context):Atlas = instance?:Atlas(context.applicationContext).also{ instance=it }
}

