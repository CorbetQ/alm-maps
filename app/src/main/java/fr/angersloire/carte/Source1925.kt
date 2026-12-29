package fr.angersloire.carte

import java.io.DataInputStream
import java.io.InputStream
import kotlin.math.*

// Pixel de la mosaïque de détail (zoom 15), avant réduction et compression WebP.
// Le rang est celui de pva1925.json. Zéro est réservé au repli de juin 1949.
internal fun source1925(input: InputStream, point: Geo): Int? =
    DataInputStream(input.buffered()).use { flux ->
        val x0 = flux.readInt()
        val y0 = flux.readInt()
        val largeur = flux.readInt()
        val hauteur = flux.readInt()
        val x = floor((point.lon + 180) * 8388608 / 360).toInt() - x0
        val y = floor((1 - asinh(tan(Math.toRadians(point.lat))) / PI) * 4194304).toInt() - y0
        if (x !in 0 until largeur || y !in 0 until hauteur) return null
        // Une ligne commence par son nombre de transitions puis des couples (x, rang).
        repeat(y) {
            var n = flux.readUnsignedShort() * 4
            while (n > 0) {
                val saut = flux.skipBytes(n)
                if (saut == 0) return null
                n -= saut
            }
        }
        var rang = 0
        repeat(flux.readUnsignedShort()) {
            if (flux.readUnsignedShort() > x) return (rang - 1).takeIf { it >= 0 }
            rang = flux.readUnsignedShort()
        }
        (rang - 1).takeIf { it >= 0 }
    }
