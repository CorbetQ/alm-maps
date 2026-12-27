package fr.angersloire.carte

import android.content.Intent
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.Close
import androidx.compose.material.icons.outlined.Contrast
import androidx.compose.material.icons.outlined.Map
import androidx.compose.material.icons.outlined.SystemUpdate
import androidx.compose.material.icons.outlined.TextFields
import androidx.compose.material.icons.outlined.VolumeUp
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import java.io.File
import java.util.Locale
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.currentCoroutineContext
import kotlinx.coroutines.ensureActive
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

@Composable
fun Settings(
    contrast: Boolean, large: Boolean, voice: Boolean, webgl: Boolean, onWebgl: (Boolean) -> Unit,
    onContrast: (Boolean) -> Unit, onLarge: (Boolean) -> Unit,
    onVoice: (Boolean) -> Unit, onClose: () -> Unit
) {
    val host = LocalContext.current
    Dialog(
        onDismissRequest = onClose,
        properties = DialogProperties(
            usePlatformDefaultWidth = false,
            dismissOnClickOutside = false,
            decorFitsSystemWindows = false
        )
    ) {
        val colors = MaterialTheme.colorScheme
        Surface(Modifier.fillMaxSize(), color = colors.surface) {
            Column(
                Modifier.fillMaxSize().windowInsetsPadding(WindowInsets.safeDrawing),
                horizontalAlignment = Alignment.CenterHorizontally
            ) {
                Row(
                    Modifier.widthIn(max = 680.dp).fillMaxWidth()
                        .padding(start = 20.dp, end = 12.dp, top = 8.dp, bottom = 8.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text("Réglages", Modifier.weight(1f).semantics { heading() },
                        style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                    IconButton(onClick = onClose, modifier = Modifier.size(48.dp)) {
                        Icon(Icons.Outlined.Close, contentDescription = "Fermer les réglages")
                    }
                }
                HorizontalDivider()
                Column(
                    Modifier.widthIn(max = 680.dp).fillMaxWidth().weight(1f)
                        .verticalScroll(rememberScrollState()).padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(18.dp)
                ) {
                    Surface(
                        color = colors.primaryContainer, contentColor = colors.onPrimaryContainer,
                        shape = RoundedCornerShape(22.dp)
                    ) {
                        Row(
                            Modifier.fillMaxWidth().padding(20.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(14.dp)
                        ) {
                            Icon(Icons.Outlined.Map, null, Modifier.size(32.dp))
                            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                Text("Angers Loire Carte", style = MaterialTheme.typography.titleLarge,
                                    fontWeight = FontWeight.Bold)
                                Text("Version ${BuildConfig.VERSION_NAME} · Ralliement",
                                    style = MaterialTheme.typography.bodyMedium)
                            }
                        }
                    }
                    PreferencesTitle("Lecture et guidage")
                    Surface(color = colors.surfaceContainerLow, shape = RoundedCornerShape(22.dp)) {
                        Column {
                            PreferenceSwitch(Icons.Outlined.Contrast, "Contraste renforcé",
                                "Accentuer la différence entre le texte et son fond.", contrast, onContrast)
                            HorizontalDivider(Modifier.padding(horizontal = 16.dp))
                            PreferenceSwitch(Icons.Outlined.TextFields, "Texte agrandi",
                                "Agrandir les textes de l’interface.", large, onLarge)
                            HorizontalDivider(Modifier.padding(horizontal = 16.dp))
                            PreferenceSwitch(Icons.Outlined.VolumeUp, "Guidage vocal",
                                "Faire lire les indications par la voix française d’Android.", voice, onVoice)
                            PreferenceSwitch(Icons.Outlined.Map,"Perspective WebGL","Mode expérimental pour cette session. Désactivez-le en cas de carte vide.",webgl,onWebgl)
                        }
                    }
                    PreferencesTitle("Mises à jour")
                    if(BuildConfig.APPLICATION_ID.endsWith(".essai")) {
                        Text("Édition d’essai indépendante. Installez l’édition stable depuis GitHub pour recevoir les mises à jour.")
                        TextButton(onClick={ host.startActivity(Intent(Intent.ACTION_VIEW,Uri.parse("https://github.com/CorbetQ/alm-maps/releases"))) }){
                            Text("Voir les publications")
                        }
                    } else ReleasePanel()
                    PreferencesTitle("Sources de la carte")
                    Surface(color = colors.surfaceContainerLow, shape = RoundedCornerShape(22.dp)) {
                        Column(Modifier.fillMaxWidth().padding(18.dp),
                            verticalArrangement = Arrangement.spacedBy(12.dp)) {
                            SourceLine("Plan et réseau routier",
                                "© contributeurs OpenStreetMap · ODbL 1.0 · openstreetmap.org/copyright. Les volumes 3D sont reconstruits à partir des données OSM. Les hauteurs manquantes sont estimées.")
                            SourceLine("Adresses",
                                "Base Adresse Nationale (BAN) · Licence Ouverte 2.0.")
                            SourceLine("Bus et tramways",
                                "© Irigo et Angers Loire Métropole · GTFS, ODbL 1.0. Les horaires sont théoriques. Vérifiez les perturbations auprès d’Irigo.")
                            SourceLine("Pendant un trajet",
                                "Les temps de trajet sont estimés. Suivez les panneaux et les consignes sur place.")
                        }
                    }
                    Spacer(Modifier.height(8.dp))
                }
            }
        }
    }
}

@Composable
private fun PreferencesTitle(text: String) {
    Text(text, Modifier.semantics { heading() }, color = MaterialTheme.colorScheme.primary,
        style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold)
}

@Composable
private fun SourceLine(label: String, description: String) {
    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
        Text(label, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.Bold)
        Text(description, style = MaterialTheme.typography.bodyMedium)
    }
}

@Composable
private fun PreferenceSwitch(
    icon: ImageVector, label: String, description: String,
    enabled: Boolean, change: (Boolean) -> Unit
) {
    Row(
        Modifier.fillMaxWidth().heightIn(min = 64.dp)
            .toggleable(value = enabled, role = Role.Switch, onValueChange = change)
            .padding(horizontal = 14.dp, vertical = 16.dp),
        horizontalArrangement = Arrangement.spacedBy(12.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Icon(icon, null, tint = MaterialTheme.colorScheme.primary)
        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Text(label, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
            Text(description, style = MaterialTheme.typography.bodyMedium)
        }
        Switch(checked = enabled, onCheckedChange = null)
    }
}

@Composable
private fun ReleasePanel() {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val colors = MaterialTheme.colorScheme
    var release by remember { mutableStateOf<ReleaseInfo?>(null) }
    var file by remember { mutableStateOf<File?>(null) }
    var busy by remember { mutableStateOf(false) }
    var percent by remember { mutableIntStateOf(0) }
    var error by remember { mutableStateOf(false) }
    var status by remember { mutableStateOf("Recherchez une version stable publiée sur GitHub.") }
    fun canInstall() = runCatching { context.packageManager.canRequestPackageInstalls() }.getOrDefault(false)
    var allowed by remember { mutableStateOf(canInstall()) }
    val permission = rememberLauncherForActivityResult(ActivityResultContracts.StartActivityForResult()) {
        allowed = canInstall()
        error = !allowed
        status = if (allowed) "Autorisation accordée. Vous pouvez lancer l’installation."
            else "Installation non autorisée. Vous pouvez modifier ce choix dans les réglages Android."
    }

    fun fail(e: Exception) {
        if (e is CancellationException) throw e
        error = true
        status = if (e is java.io.IOException) e.message ?: "Opération impossible."
            else "Impossible de poursuivre. Vérifiez la connexion et les réglages Android."
    }
    fun checkNow() {
        if (busy) return
        busy = true
        error = false
        file = null
        release = null
        status = "Vérification sur GitHub…"
        scope.launch {
            try {
                val latest = withContext(Dispatchers.IO) { Updater.check() }
                release = latest
                status = if (latest == null) "Cette version est à jour." else {
                    val size = String.format(Locale.FRANCE, "%.1f", latest.bytes / 1048576.0)
                    "Version ${latest.version} disponible · $size Mio"
                }
            } catch (e: Exception) {
                fail(e)
            } finally {
                busy = false
            }
        }
    }
    fun download(info: ReleaseInfo) {
        if (busy) return
        busy = true
        percent = 0
        error = false
        status = "Téléchargement de la version ${info.version}…"
        scope.launch {
            try {
                val apk = withContext(Dispatchers.IO) {
                    val job = currentCoroutineContext()
                    Updater.download(context.applicationContext, info) { value ->
                        job.ensureActive()
                        scope.launch { percent = value }
                    }
                }
                file = apk
                allowed = canInstall()
                status = "Version ${info.version} téléchargée. Paquet et signature vérifiés."
            } catch (e: Exception) {
                fail(e)
            } finally {
                busy = false
            }
        }
    }
    fun install(apk: File) {
        error = false
        try {
            allowed = canInstall()
            if (!allowed) {
                val intent = Intent(android.provider.Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                    Uri.fromParts("package", context.packageName, null))
                permission.launch(intent)
            } else {
                Updater.install(context, apk)
                status = "Confirmez l’installation dans Android."
            }
        } catch (e: Exception) {
            fail(e)
            if (!apk.isFile) file = null
        }
    }

    Surface(color = colors.surfaceContainerLow, shape = RoundedCornerShape(22.dp)) {
        Column(Modifier.fillMaxWidth().padding(18.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                Icon(Icons.Outlined.SystemUpdate, null, tint = colors.primary)
                Text(status, Modifier.weight(1f).semantics { liveRegion = LiveRegionMode.Polite },
                    color = if (error) colors.error else colors.onSurface,
                    style = MaterialTheme.typography.bodyLarge, fontWeight = FontWeight.SemiBold)
            }
            val info = release
            val apk = file
            if (busy) {
                if (info == null) LinearProgressIndicator(Modifier.fillMaxWidth()) else {
                    LinearProgressIndicator(progress = { percent / 100f }, modifier = Modifier.fillMaxWidth())
                    Text(if (percent == 99) "Vérification de l’APK…" else "$percent %",
                        style = MaterialTheme.typography.bodyMedium)
                }
                Text("Gardez les réglages ouverts jusqu’à la fin de l’opération.",
                    style = MaterialTheme.typography.bodyMedium)
            } else {
                if (apk != null && !allowed) {
                    Text("Android demande d’autoriser cette application à installer un APK. Vous pourrez retirer cette autorisation après la mise à jour.",
                        style = MaterialTheme.typography.bodyMedium)
                }
                Button(
                    onClick = {
                        when {
                            apk != null -> install(apk)
                            info != null -> download(info)
                            else -> checkNow()
                        }
                    },
                    modifier = Modifier.fillMaxWidth().heightIn(min = 50.dp)
                ) {
                    Text(when {
                        apk != null && !allowed -> "Ouvrir les autorisations"
                        apk != null -> "Installer la version ${info?.version.orEmpty()}"
                        info != null -> "Télécharger la mise à jour"
                        else -> "Vérifier sur GitHub"
                    }, textAlign = TextAlign.Center)
                }
                if (info != null) {
                    TextButton(onClick = { checkNow() },
                        modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp)) {
                        Text("Relancer la vérification", textAlign = TextAlign.Center)
                    }
                }
            }
            Text("La vérification et le téléchargement utilisent une connexion Internet. Android vous demande de confirmer l’installation.",
                style = MaterialTheme.typography.bodyMedium)
        }
    }
}
