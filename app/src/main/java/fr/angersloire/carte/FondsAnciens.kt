package fr.angersloire.carte

/**
 * L'année sert à choisir une étape du voyage. La période décrit le document affiché.
 * Les millésimes des mosaïques varient dans l'espace. Pour les vérifications ponctuelles
 * aux centres des 29 communes, consulter versions/controles/Epoques/IGN.md.
 */
internal data class Epoque(
    val an: Int,
    val nom: String,
    val periode: String,
    val id: String,
    val minZoom: Int,
    val maxZoom: Int,
    val source: String,
    private val historique: Boolean = false
) {
    fun lien(z: Int, x: Int, y: Int): String {
        require(z in minZoom..maxZoom)
        val monde = 1 shl z
        require(x in 0 until monde && y in 0 until monde)
        val style = if (historique) "BDORTHOHISTORIQUE" else "normal"
        val format = if (historique) "png" else "jpeg"
        return "https://data.geopf.fr/wmts?SERVICE=WMTS&VERSION=1.0.0&REQUEST=GetTile" +
            "&LAYER=$id&STYLE=$style&FORMAT=image/$format&TILEMATRIXSET=PM_${minZoom}_$maxZoom" +
            "&TILEMATRIX=$z&TILEROW=$y&TILECOL=$x"
    }
}

private const val ORTHO = "ORTHOIMAGERY.ORTHOPHOTOS"

internal val series = listOf(
    Epoque(
        1900, "1900", "État-major · 1820–1866",
        "GEOGRAPHICALGRIDSYSTEMS.ETATMAJOR40", 6, 15,
        "Le fond IGN est antérieur à 1900. La carte d’état-major montre le territoire au XIXᵉ siècle."
    ),
    Epoque(
        1925, "1925", "Sépia 1923–26 · gris 1949",
        "$ORTHO.1950-1965", 0, 18,
        "Le modèle 3D restitue 1925. Sur le plan, les zones sépia utilisent les vols de 1923 et 1926. Les zones grises proviennent de juin 1949. Le calage des négatifs est approximatif.", true
    ),
    Epoque(
        1950, "1950", "Photos · juin 1949",
        "$ORTHO.1950-1965", 0, 18,
        "Les vols des 29 centres datent de juin 1949 dans la série IGN 1950–1965.", true
    ),
    Epoque(
        1965, "1965", "Série IGN · 1965–1980",
        "$ORTHO.1965-1980", 3, 18,
        "Aux 29 centres, l’IGN indique le millésime 1971 et des vols en septembre 1979. La date exacte reste incertaine.", true
    ),
    Epoque(
        1980, "1980", "Photos · mai 1992",
        "$ORTHO.1980-1995", 3, 18,
        "Les vols des 29 centres datent de mai 1992 dans la série IGN 1980–1995.", true
    ),
    Epoque(
        2000, "2000", "Photos · 2002",
        "${ORTHO}2000-2005", 6, 18,
        "L’IGN indique le millésime 2002 aux 29 centres dans la série 2000–2005."
    ),
    Epoque(
        2010, "2010", "Photos · septembre 2008",
        "${ORTHO}2006-2010", 6, 18,
        "Les vols des 29 centres datent de septembre 2008 dans la série IGN 2006–2010."
    ),
    Epoque(
        0, "Récent", "Dernière orthophoto IGN",
        ORTHO, 0, 19,
        "L’IGN actualise ces photographies par secteur. Les dates de vol peuvent varier."
    )
)
