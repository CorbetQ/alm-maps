package fr.angersloire.carte

import android.content.Context
import android.content.Intent
import android.content.pm.PackageInfo
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.content.FileProvider
import org.json.JSONException
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.IOException
import java.io.InputStream
import java.io.OutputStream
import java.net.URI
import java.net.SocketTimeoutException
import java.nio.file.Files
import java.nio.file.StandardCopyOption
import java.security.MessageDigest
import javax.net.ssl.HttpsURLConnection

data class ReleaseInfo(
    val version: String,
    val bytes: Long,
    val url: String,
    val sha256: String?
)

/** GitHub Releases public. Appeler check et download hors de l'interface. */
object Updater {
    private const val MAX_BYTES = 1024L * 1024 * 1024
    private val semver = Regex("""(0|[1-9][0-9]{0,8})[.](0|[1-9][0-9]{0,8})[.](0|[1-9][0-9]{0,8})""")
    private val fileName = Regex("""(?:Angers-Loire-Carte|AngersLoireCarte)[A-Za-z0-9._-]{0,120}[.]apk""")
    private val hosts = setOf("release-assets.githubusercontent.com", "objects.githubusercontent.com", "github-releases.githubusercontent.com")
    private class Fault(text: String) : IOException(text)
    private data class Receipt(val path: String, val size: Long, val modified: Long)
    @Volatile private var receipt: Receipt? = null

    private fun repository(): String {
        val repo = BuildConfig.GITHUB_REPO
        if (!Regex("""[A-Za-z0-9][A-Za-z0-9-]*/[A-Za-z0-9][A-Za-z0-9._-]*""").matches(repo)) {
            throw Fault("Dépôt GitHub non configuré pour cette édition.")
        }
        return repo
    }

    private fun parts(version: String): List<Int> {
        val groups = semver.matchEntire(version)?.groupValues ?: throw Fault("Version GitHub incompatible. Format attendu v1.2.3.")
        return groups.drop(1).map { it.toInt() }
    }

    private fun newer(version: String, current: String): Boolean {
        val a = parts(version)
        val b = parts(current)
        for (i in 0..2) if (a[i] != b[i]) return a[i] > b[i]
        return false
    }

    private fun assetName(name: String): Boolean =
        fileName.matches(name) && !name.contains("debug", true) && !name.contains("unsigned", true)

    private fun validate(r: ReleaseInfo, repo: String) {
        val name = r.url.substringAfterLast('/')
        val expected = "https://github.com/$repo/releases/download/v${r.version}/$name"
        if (!semver.matches(r.version) || !(assetName(name)||name=="ALC-Legere-${r.version}.apk") || r.url != expected) {
            throw Fault("Adresse de téléchargement inattendue.")
        }
        if (r.bytes !in 1..MAX_BYTES) throw Fault("Taille de la mise à jour non prise en charge.")
        if (r.sha256 != null && !Regex("[0-9a-f]{64}").matches(r.sha256)) {
            throw Fault("Empreinte SHA-256 de la publication invalide.")
        }
    }

    /** N'accepte qu'une publication stable et un APK universel non ambigu. */
    internal fun parse(json: JSONObject, repo: String, current: String, light:Boolean=false): ReleaseInfo? {
        if (json.getBoolean("draft") || json.getBoolean("prerelease")) return null
        val tag = json.getString("tag_name")
        if (!tag.startsWith("v")) throw Fault("Version GitHub attendue au format v1.2.3.")
        val version = tag.drop(1)
        if (!newer(version, current)) return null
        val assets = json.getJSONArray("assets")
        var result: ReleaseInfo? = null
        for (i in 0 until assets.length()) {
            val obj = assets.getJSONObject(i)
            val name = obj.getString("name")
            val wanted=if(light) name=="ALC-Legere-$version.apk" else assetName(name)
            if (!wanted || obj.optString("state") != "uploaded") continue
            val url = obj.getString("browser_download_url")
            if (name != url.substringAfterLast('/')) throw Fault("Nom de l’APK inattendu.")
            val digest = if (obj.isNull("digest")) null else {
                val value = obj.getString("digest").lowercase()
                if (!value.startsWith("sha256:")) throw Fault("Empreinte GitHub non prise en charge.")
                value.removePrefix("sha256:")
            }
            if (result != null) throw Fault("Plusieurs APK proposés. Version universelle impossible à identifier.")
            result = ReleaseInfo(version, obj.getLong("size"), url, digest)
            validate(result, repo)
        }
        return result ?: throw Fault("Aucun APK Angers Loire Carte dans la dernière publication.")
    }

    internal fun trustedRedirect(uri: URI): Boolean =
        uri.scheme == "https" && uri.host in hosts && uri.port in listOf(-1, 443) &&
            uri.rawUserInfo == null && uri.rawFragment == null

    private fun <T> request(url: String, api: Boolean, read: (HttpsURLConnection) -> T): T {
        var uri = URI.create(url)
        try {
            for (redirect in 0..4) {
                val connection = uri.toURL().openConnection() as HttpsURLConnection
                try {
                    connection.instanceFollowRedirects = false
                    connection.connectTimeout = 15_000
                    connection.readTimeout = 45_000
                    connection.useCaches = false
                    connection.setRequestProperty("User-Agent", "Angers-Loire-Carte/" + BuildConfig.VERSION_NAME)
                    connection.setRequestProperty("Accept-Encoding", "identity")
                    connection.setRequestProperty("Accept", if (api) "application/vnd.github+json" else "application/octet-stream")
                    when (val code = connection.responseCode) {
                        200 -> return read(connection)
                        301, 302, 303, 307, 308 -> {
                            val location = connection.getHeaderField("Location") ?: throw Fault("Redirection GitHub incomplète.")
                            val to = uri.resolve(location)
                            if (api || !trustedRedirect(to)) throw Fault("Redirection de téléchargement refusée.")
                            uri = to
                        }
                        404 -> throw Fault(if (api) "Aucune publication publique trouvée sur GitHub. Vérifiez le dépôt."
                            else "Cet APK n’est plus disponible. Relancez la vérification.")
                        403, 429 -> throw Fault("GitHub limite ou refuse cet accès. Réessayez plus tard.")
                        else -> throw Fault("GitHub indisponible (HTTP $code).")
                    }
                } finally {
                    connection.disconnect()
                }
            }
            throw Fault("Trop de redirections GitHub.")
        } catch (e: Fault) {
            throw e
        } catch (_: SocketTimeoutException) {
            throw Fault("GitHub n’a pas répondu à temps. Réessayez plus tard.")
        } catch (_: IOException) {
            throw Fault("Transfert interrompu. Vérifiez la connexion et l’espace disponible.")
        } catch (_: IllegalArgumentException) {
            throw Fault("La réponse de GitHub est invalide.")
        } catch (_: JSONException) {
            throw Fault("Publication GitHub illisible.")
        }
    }

    fun check(light:Boolean=false): ReleaseInfo? {
        val repo = repository()
        return request("https://api.github.com/repos/$repo/releases/latest", true) { c ->
            val output = ByteArrayOutputStream()
            c.inputStream.use { input ->
                val buffer = ByteArray(16384)
                while (true) {
                    val n = input.read(buffer)
                    if (n < 0) break
                    if (output.size() + n > 2_000_000) throw Fault("Réponse GitHub trop volumineuse.")
                    output.write(buffer, 0, n)
                }
            }
            parse(JSONObject(output.toString("UTF-8")), repo, BuildConfig.VERSION_NAME,light)
        }
    }

    @Suppress("DEPRECATION")
    private fun verifyPackage(context: Context, file: File, release: ReleaseInfo) {
        val pm = context.packageManager
        val modern = Build.VERSION.SDK_INT >= Build.VERSION_CODES.P
        val flags = if (modern) PackageManager.GET_SIGNING_CERTIFICATES else PackageManager.GET_SIGNATURES
        fun signatures(info: PackageInfo) =
            (if (Build.VERSION.SDK_INT >= 28) info.signingInfo?.apkContentsSigners else info.signatures)
                ?.toSet().orEmpty()
        fun code(info: PackageInfo) =
            if (Build.VERSION.SDK_INT >= 28) info.longVersionCode else info.versionCode.toLong()
        val local = pm.getPackageInfo(context.packageName, flags)
        val remote = pm.getPackageArchiveInfo(file.absolutePath, flags)
            ?: throw Fault("L’APK téléchargé est illisible ou incompatible.")
        if (remote.packageName != context.packageName) throw Fault("Cette mise à jour concerne une autre application.")
        if (remote.versionName != release.version || code(remote) <= code(local)) {
            throw Fault("La version Android de cet APK ne correspond pas à une mise à jour.")
        }
        val expected = signatures(local)
        if (expected.isEmpty() || signatures(remote) != expected) {
            throw Fault("Signature différente de celle de l’application installée. Mise à jour refusée.")
        }
    }

    private fun directory(context: Context) = File(context.cacheDir, "updates")

    internal fun transfer(input: InputStream, output: OutputStream, release: ReleaseInfo, progress: (Int) -> Unit) {
        val sha = MessageDigest.getInstance("SHA-256")
        var bytes = 0L
        var percent = -1
        val buffer = ByteArray(128 * 1024)
        while (true) {
            if (Thread.currentThread().isInterrupted) throw Fault("Téléchargement interrompu.")
            val n = input.read(buffer)
            if (n < 0) break
            bytes += n
            if (bytes > release.bytes) throw Fault("L’APK dépasse la taille annoncée.")
            sha.update(buffer, 0, n)
            output.write(buffer, 0, n)
            val next = (bytes * 99 / release.bytes).toInt()
            if (next != percent) {
                percent = next
                progress(percent)
            }
        }
        if (bytes != release.bytes) throw Fault("Téléchargement incomplet. Relancez la mise à jour.")
        if (release.sha256 != null) {
            val expected = release.sha256.chunked(2).map { it.toInt(16).toByte() }.toByteArray()
            if (!MessageDigest.isEqual(expected, sha.digest())) throw Fault("L’empreinte de l’APK diffère de celle publiée.")
        }
    }

    @Synchronized
    fun download(context: Context, release: ReleaseInfo, progress: (Int) -> Unit): File {
        validate(release, repository())
        if (!newer(release.version, BuildConfig.VERSION_NAME)) throw Fault("Cette version est déjà installée ou dépassée.")
        val dir = directory(context)
        if (!dir.isDirectory && !dir.mkdirs()) throw Fault("Impossible de préparer le stockage de la mise à jour.")
        dir.listFiles()?.forEach { old ->
            if (old.isFile && (old.name.startsWith("alc-part-") ||
                    fileName.matches(old.name) && old.name != "Angers-Loire-Carte-${release.version}.apk")) old.delete()
        }
        if (dir.usableSpace < release.bytes + 32L * 1024 * 1024) throw Fault("Espace insuffisant pour télécharger l’APK.")
        val temp = try {
            File.createTempFile("alc-part-", ".apk", dir)
        } catch (_: IOException) {
            throw Fault("Impossible de créer le fichier de mise à jour.")
        }
        try {
            request(release.url, false) { c ->
                if (c.contentLengthLong >= 0 && c.contentLengthLong != release.bytes) {
                    throw Fault("Taille de la réponse différente de la publication.")
                }
                c.inputStream.use { input ->
                    temp.outputStream().use { output ->
                        transfer(input, output, release, progress)
                    }
                }
            }
            if (temp.length() != release.bytes) throw Fault("L’APK enregistré est incomplet.")
            verifyPackage(context, temp, release)
            val apk = File(dir, "Angers-Loire-Carte-${release.version}.apk")
            try {
                Files.move(temp.toPath(), apk.toPath(), StandardCopyOption.ATOMIC_MOVE, StandardCopyOption.REPLACE_EXISTING)
            } catch (_: IOException) {
                throw Fault("Impossible de conserver l’APK vérifié.")
            }
            receipt = Receipt(apk.absolutePath, apk.length(), apk.lastModified())
            progress(100)
            return apk
        } finally {
            temp.delete()
        }
    }

    /** L'installation proprement dite reste entre les mains d'Android et de l'utilisateur. */
    @Suppress("DEPRECATION")
    fun install(context: Context, apk: File) {
        val verified = receipt
        if (!apk.isFile || apk.parentFile != directory(context) ||
            verified != Receipt(apk.absolutePath, apk.length(), apk.lastModified())) {
            throw Fault("Le fichier vérifié n’est plus disponible. Relancez le téléchargement.")
        }
        if (!context.packageManager.canRequestPackageInstalls()) {
            throw Fault("Autorisez l’installation depuis Angers Loire Carte dans les réglages Android.")
        }
        val uri = FileProvider.getUriForFile(context, context.packageName + ".updates", apk)
        val intent = Intent(Intent.ACTION_INSTALL_PACKAGE, uri).addFlags(
            Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK
        )
        try {
            context.startActivity(intent)
        } catch (_: android.content.ActivityNotFoundException) {
            throw Fault("Installateur Android introuvable.")
        } catch (_: SecurityException) {
            throw Fault("Installation refusée par Android.")
        }
    }
}
