package fr.angersloire.carte

import org.json.JSONObject

/** Reprise hors ligne des identifiants de Ralliement absents du nouvel annuaire. */
class AnciensFavoris(json:String, catalogue:Places) {
    private val secours=buildMap {
        val records=JSONObject(json)
        for(id in records.keys()) {
            val a=records.getJSONArray(id)
            val linked=a.getString(3).takeIf{it.isNotBlank()}?.let{catalogue.byId(it)}
            put(id,linked ?: Place(id,a.getString(0),Geo(a.getDouble(1),a.getDouble(2)),
                a.getString(4),a.getString(5),info="Repère conservé depuis Ralliement. Vérifiez le lieu avant de vous déplacer.",
                source="© contributeurs OpenStreetMap · ODbL 1.0"))
        }
    }
    fun get(id:String)=secours[id]
    fun migrate(keys:Set<String>)=keys.mapTo(linkedSetOf()){secours[it]?.id?:it}
}
