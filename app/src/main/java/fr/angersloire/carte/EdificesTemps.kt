package fr.angersloire.carte

/** Le début et la fin délimitent la restitution proposée dans la visite.
 * La date de départ sert si aucune des deux époques affichées ne convient. */
internal enum class Edifice(
    val lieu:String, val centre:Geo, val debut:Int, val fin:Int,
    val zoom:Double, val annee:Int=1900, val angle:Double=0.0, val apres:Int?=null
){
    HALLES("Halles de la République",Geo(47.47260,-.55553),1870,1970,18.4),
    CIRQUE("Cirque-théâtre · place Molière",Geo(47.47411,-.55531),1866,1961,19.0),
    LAUD("Ancienne gare Saint-Laud",Geo(47.464512,-.556748),1853,1955,17.65),
    SERGE("Ancienne gare Saint-Serge",Geo(47.477040,-.550684),1878,1943,18.0),
    MAIL("Kiosque du Mail",Geo(47.470234,-0.54566),1877,2010,19.5,1900,-0.77),
    FILATURE("Filatures Bessonneau · Le Mail",Geo(47.4696111,-0.537549),1840,1965,16.9,1900,-0.42),
    MOLL("Premier abattoir · pré d’Alloyau",Geo(47.4713923,-0.56555448),1847,1909,18.1,1900,0.65),
    BLITZ("Abattoirs du Front de Maine",Geo(47.4715605,-0.56636238),1910,1990,17.45,1965,-0.24),
    AVRILLE("Aérodrome d’Angers-Avrillé",Geo(47.4986334,-0.5809021),1950,2000,17.0,1980,-0.24),
    PISTE("Piste d’Avrillé",Geo(47.49772,-0.575),1950,2000,15.4,2000,0.59),
    FRESNAIS25("Les Fresnais · puits 25",Geo(47.4516023,-0.4966915),1965,2010,19.2,1965,-0.37),
    FRESNAIS26("Les Fresnais · puits 26",Geo(47.4517582,-0.4948461),1965,2010,19.2,1980,-0.37),
    MONTHIBERT3("Monthibert · puits 3",Geo(47.4435813,-0.4739302),1950,2010,19.2,1950,-0.37),
    MONTHIBERT7("Monthibert · puits 7",Geo(47.4424421,-0.4719239),1976,2010,19.2,1980,-0.37),
    CHAMP("Champ-Robert",Geo(47.4593609,-0.5032039),1965,2010,19.2,1965,-0.37),
    GRAND("Grand-Maison",Geo(47.4470314,-0.4705399),1965,2010,19.2,1965,-0.37),
    HERMITAGE6("L’Hermitage · puits 6",Geo(47.4486204,-0.4793805),1950,2010,19.2,1950,-0.37),
    HERMITAGE8("L’Hermitage · puits 8 bis",Geo(47.4454533,-0.4806894),1950,2010,19.2,1950,-0.37),
    A11_EST("Avrillé · entrée est du tunnel",Geo(47.49394,-0.57024),1900,2000,17.4,2000,0.12,2010),
    A11_OUEST("Avrillé · entrée ouest du tunnel",Geo(47.49062,-0.59118),1900,2000,17.35,2000,-0.36,2010),
    LIGNY("Angers · quai de Ligny",Geo(47.4711768,-0.5605017),1900,1965,18.0,1900,-0.2,1980),
    HAUTE("Angers · pont de la Haute-Chaîne",Geo(47.4773477,-0.5535515),1900,1965,17.65,1965,-0.2,1980),
    AUBANCE("Mûrs-Érigné · vallée de l’Aubance",Geo(47.3909837,-0.5448544),1900,2000,17.0,2000,-0.37,2010);

    fun visite(p:PaireTemps):PaireTemps {
        val an=epoque(p)
        return if(apres!=null)PaireTemps(an,apres,true)
            else p.changer(an,false).copy(comparer=false)
    }
    fun existe(an:Int)=an in debut..fin
    fun epoque(p:PaireTemps)=when {
        existe(p.gauche) -> p.gauche
        p.comparer && existe(p.droite) -> p.droite
        else -> annee
    }
}
