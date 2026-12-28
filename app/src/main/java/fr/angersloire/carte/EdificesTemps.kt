package fr.angersloire.carte

/** Maquettes locales en mètres. Relevés sur images de 1923 et 1949, voir versions/controles/Epoques.
 * L'azimut est mesuré depuis le nord géographique. Les détails de couleur sont interprétés. */
internal enum class Edifice(val lieu:String,val centre:Geo,val debut:Int,val fin:Int,val azimut:Double){
    HALLES("Halles de la République",Geo(47.47260,-.55553),1870,1970,149.0),
    CIRQUE("Cirque-théâtre · place Molière",Geo(47.47411,-.55531),1866,1961,60.0),
    LAUD("Ancienne gare Saint-Laud",Geo(47.464512,-.556748),1853,1955,81.0),
    SERGE("Ancienne gare Saint-Serge",Geo(47.477040,-.550684),1878,1943,120.0);
    val zoom get()=when(this){ CIRQUE -> 19.0; HALLES -> 18.4; LAUD -> 17.65; SERGE -> 18.0 }
    fun existe(an:Int)=an in debut..fin
}
