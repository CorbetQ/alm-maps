package fr.angersloire.carte

import java.net.URI
import java.io.IOException
import org.json.JSONArray
import org.json.JSONObject

fun main() {
    val repo = "CorbetQ/alm-maps"
    val hash = "da".repeat(32)
    fun release(tag: String = "v1.0.1", name: String = "Angers-Loire-Carte-v1.0.1.apk"): JSONObject {
        val asset = JSONObject().put("name", name).put("size", 320000000L).put("state", "uploaded")
            .put("digest","sha256:$hash").put("browser_download_url","https://github.com/$repo/releases/download/$tag/$name")
        return JSONObject().put("prerelease",false).put("draft",false).put("tag_name",tag)
            .put("assets",JSONArray().put(asset))
    }
    fun JSONObject.apk(): JSONObject = getJSONArray("assets").getJSONObject(0)
    fun read(json: JSONObject, installed: String="1.0.0") = Updater.parse(json, repo, installed)
    fun reject(json: JSONObject) {
        check(runCatching { read(json) }.exceptionOrNull() is IOException)
    }
    val valid = checkNotNull(read(release()))
    check(valid.version=="1.0.1" && valid.bytes==320000000L && valid.sha256==hash)
    check(read(release("v1.10.0"),"1.9.9")!=null)
    check(read(release("v1.2.0"),"1.10.1")==null)
    check(read(release("v1.0.0"))==null)
    check(read(release().put("prerelease", true))==null)
    check(read(release().put("draft", true))==null)
    check(read(release(name="AngersLoireCarte.apk").apply{apk().put("digest",JSONObject.NULL)})!!.sha256==null)
    check(read(release().apply{apk().remove("digest")})!!.sha256==null)
    reject(release("v1.2.3-beta"))
    reject(release("1.2.3"))
    reject(release(name="AngersLoireCarte-unsigned.apk"))
    reject(release(name="Angers-Loire-Carte-debug.apk"))
    reject(release(name="autre.apk"))
    reject(release().apply{apk().put("digest","sha256:abc")})
    reject(release().apply{apk().put("digest","md5:"+hash)})
    reject(release().apply{apk().put("size",0)})
    reject(release().apply{apk().put("size",9_000_000_000L)})
    reject(release().apply{apk().put("state","starter")})
    reject(release().apply{apk().put("browser_download_url", valid.url.replace("github.com","github.com.invalid"))})
    reject(release().apply{apk().put("browser_download_url",valid.url.replace("/alm-maps/","/autre/"))})
    reject(release().apply{getJSONArray("assets").put(apk())})
    check(Updater.trustedRedirect(URI("https://release-assets.githubusercontent.com/abc?sig=example")))
    check(Updater.trustedRedirect(URI("https://objects.githubusercontent.com/abcdef")))
    for (url in listOf(
        "http://objects.githubusercontent.com/abc",
        "https://objects.githubusercontent.com.invalid/abc",
        "https://release-assets.githubusercontent.com@untrusted.invalid/test",
        "https://objects.githubusercontent.com:9555/",
        "https://user@objects.githubusercontent.com/",
        "https://127.0.0.1/"
    )) check(!Updater.trustedRedirect(URI(url)))

    val samples = listOf("abc".toByteArray(), ByteArray(310000) { (it % 256).toByte() })
    for (sample in samples) {
        val output = java.io.ByteArrayOutputStream()
        val progress = mutableListOf<Int>()
        val expected = java.security.MessageDigest.getInstance("SHA-256").digest(sample)
            .joinToString("") { "%02x".format(it) }
        val release = valid.copy(bytes=sample.size.toLong(),sha256=expected)
        Updater.transfer(sample.inputStream(),output,release){progress.add(it)}
        check(output.toByteArray().contentEquals(sample))
        check(progress.last()==99 && progress.zipWithNext().all { (u,v)->u<v })
        for (invalid in listOf(release.copy(sha256=hash), release.copy(bytes=sample.size+1L), release.copy(bytes=sample.size-1L))) {
            check(runCatching {
                Updater.transfer(sample.inputStream(),java.io.ByteArrayOutputStream(),invalid) {}
            }.exceptionOrNull() is IOException)
        }
    }
    println("GitHub • sélection, ordre sémantique, empreinte, flux de téléchargement, erreurs de taille et redirections vérifiés hors ligne")
}
