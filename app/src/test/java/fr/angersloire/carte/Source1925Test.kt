package fr.angersloire.carte

import java.io.File
import org.json.JSONArray
import org.junit.Assert.*
import org.junit.Test

class Source1925Test {
    private val dossier = File("src/main/assets/chrono")
    private val catalogue = JSONArray(File(dossier, "pva1925.json").readText())

    private fun negatif(lat: Double, lon: Double): String? {
        val rang = source1925(File(dossier, "sources1925.bin").inputStream(), Geo(lat, lon))
        return rang?.let { catalogue.getJSONObject(it).getString("id") }
    }

    @Test fun photographieAuCentre() {
        assertEquals("IGNF_PVA_1-0__1923-08__C1522-0411_1923_NP11_0083",
            negatif(47.4510182365, -0.5614185333))
        assertEquals("IGNF_PVA_1-0__1926-06-23__C1522-0391_1926_NP2_P_0003",
            negatif(47.4173440014, -0.4390239716))
        assertNull(negatif(47.5251955, -0.74531545))
        assertNull(negatif(0.0, 0.0))
    }
}
