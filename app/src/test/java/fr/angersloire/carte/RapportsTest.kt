package fr.angersloire.carte

import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test
import java.io.ByteArrayInputStream
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.IOException
import java.io.OutputStream

class RapportsTest {
    private fun row(path: String, version: String = "1.1.0", title: String = "La Doutre") =
        JSONObject().put("version", version).put("nom", title).put("fichier", path)
            .put("pages", 2).put("resume", "Carte et façades")

    private fun json(vararg rows: JSONObject) = JSONArray(rows.toList()).toString()

    @Test fun cheminsRelatifsEtNomsDeTelechargement() {
        val sizes = mapOf(
            "Audit-La-Doutre.pdf" to 3_173_027L,
            "versions/1.0.0-Ralliement.pdf" to 435_454L,
            "atlas/rapport-v9.pdf" to 2_500_000L
        )
        val reports = reportIndex(json(
            row("Audit-La-Doutre.pdf"),
            row("versions/1.0.0-Ralliement.pdf", "1.0.0", "Ralliement"),
            row("atlas/rapport-v9.pdf", "V9", "Angers dans le détail")
        )) { sizes.getValue(it) }
        assertEquals(sizes.keys.toList(), reports.map { it.path })
        assertEquals(sizes.values.toList(), reports.map { it.bytes })
        assertEquals("Carte et façades", reports.first().summary)
        assertEquals(2, reports.first().pages)
        assertEquals(listOf(false, false, true), reports.map { it.archive })
        assertEquals(listOf("1.1.0-La-Doutre.pdf", "1.0.0-Ralliement.pdf", "Atlas-V9.pdf"),
            reports.map { it.filename })
    }

    @Test fun cataloguePublieAvecDixHuitEditionsAndroidEtTreizeArchives() {
        // Le contrat du catalogue se vérifie indépendamment de la génération des PDF.
        val catalog = File("../docs/rapports.json").readText()
        val reports = reportIndex(catalog) { 1L }
        assertEquals(32, reports.size)
        assertEquals("4.0.0-Tapisserie-de-l-Apocalypse.pdf", reports.first().filename)
        assertEquals(setOf("1.0.0", "1.1.0", "1.2.0", "2.0.0", "2.1.0", "2.2.0", "2.3.0", "2.4.0", "2.5.0", "2.6.0", "2.7.0", "2.8.0", "2.9.0", "3.0.0", "3.0.1", "3.1.0-alpha02", "3.1.0-alpha03", "3.5.0", "4.0.0"),
            reports.filterNot { it.archive }.map { it.version }.toSet())
        assertEquals((1..13).map { "V$it" }.toSet(),
            reports.filter { it.archive }.map { it.version }.toSet())
        assertEquals(32, reports.map { it.path }.toSet().size)
        assertEquals(32, reports.map { it.filename }.toSet().size)
        assertTrue(reports.all { it.summary.isNotBlank() })
    }

    @Test fun rejetDesCheminsNonLocauxAvantAccesAuFichier() {
        for (path in listOf(
            "/tmp/a.pdf", "../a.pdf", "atlas/../a.pdf", "atlas//a.pdf", "atlas\\a.pdf",
            "versions/archives/a.pdf", "autre/a.pdf", "https://exemple.fr/a.pdf",
            "content://documents/a.pdf", "atlas/%2e%2e%2fa.pdf", "a.pdf?copie", "a.pdf.exe"
        )) {
            assertThrows(path, IllegalArgumentException::class.java) {
                reportIndex(json(row(path))) { error("Chemin transmis au lecteur : $it") }
            }
        }
    }

    @Test fun rejetDesVersionsEtNomsDeSortieDangereux() {
        for (version in listOf("../1.0.0", "1.2", "1x0x0", "1.2.3/4", "V0", "V01", "V2/..")) {
            assertThrows(version, IllegalArgumentException::class.java) {
                reportIndex(json(row("test.pdf", version))) { 1L }
            }
        }
        for (title in listOf("../x", "a\\b", "nom\u0000invalide", "a\nb")) {
            assertThrows(IllegalArgumentException::class.java) {
                reportIndex(json(row("test.pdf", title = title))) { 1L }
            }
        }
    }

    @Test fun rejetDesDoublonsDeSourceOuDeDestination() {
        assertThrows(IllegalArgumentException::class.java) {
            reportIndex(json(row("a.pdf"), row("a.pdf", "1.0.0", "Ralliement"))) { 1L }
        }
        assertThrows(IllegalArgumentException::class.java) {
            reportIndex(json(row("a.pdf"), row("versions/b.pdf", title = "La-Doutre"))) { 1L }
        }
        assertThrows(IllegalArgumentException::class.java) {
            reportIndex(json(row("atlas/a.pdf", "V2", "Relief"), row("atlas/b.pdf", "V2", "Sols"))) { 1L }
        }
    }

    @Test fun rejetDuCatalogueVideEtDesMetadonneesIncompletes() {
        for (catalog in listOf("[]", json(row("a.pdf").put("pages", 0)), json(row("a.pdf", title = " ")))) {
            assertThrows(IllegalArgumentException::class.java) { reportIndex(catalog) { 1L } }
        }
        assertThrows(IllegalArgumentException::class.java) { reportIndex(json(row("a.pdf"))) { 0L } }
    }

    @Test fun copieBinaireParBlocsMemeSiLesLecturesSontCourtes() {
        val bytes = ByteArray(256 * 1024 + 17) { (it * 31).toByte() }
        val output = ByteArrayOutputStream()
        val input = object : ByteArrayInputStream(bytes) {
            override fun read(b: ByteArray, off: Int, len: Int): Int {
                // La destination doit déjà recevoir des octets avant la fin de la source.
                if (pos >= count / 2) assertTrue(output.size() > 0)
                return super.read(b, off, minOf(len, 613))
            }
        }
        copyReport(input, output, bytes.size.toLong())
        assertArrayEquals(bytes, output.toByteArray())
    }

    @Test fun copieRefuseUneTailleDifferenteDeCelleAnnoncee() {
        val bytes = byteArrayOf(0, 1, 2, -1)
        for (size in listOf(3L, 5L)) {
            assertThrows(IllegalStateException::class.java) {
                copyReport(bytes.inputStream(), ByteArrayOutputStream(), size)
            }
        }
    }

    @Test fun erreurDecriturePartielleTransmiseALappelant() {
        val failure = IOException("Espace insuffisant")
        val output = object : OutputStream() {
            var written = 0
            override fun write(b: Int) {
                if (written == 3) throw failure
                written++
            }
        }
        val error = assertThrows(IOException::class.java) {
            copyReport(ByteArray(8).inputStream(), output, 8L)
        }
        assertSame(failure, error)
        assertEquals(3, output.written)
    }
}
