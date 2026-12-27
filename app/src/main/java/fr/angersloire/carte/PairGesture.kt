package fr.angersloire.carte

import kotlin.math.atan2
import kotlin.math.hypot

fun wrapDegrees(angle: Float): Float = ((angle + 180f) % 360f + 360f) % 360f - 180f

/** Le centre entre les doigts sert de pivot pour zoomer et tourner ensemble. */
class PairGesture(x1: Float, y1: Float, x2: Float, y2: Float) {
    val x = (x1 + x2) / 2f
    val y = (y1 + y2) / 2f
    val span = hypot(x2 - x1, y2 - y1)
    private val direction = atan2(y2 - y1, x2 - x1)
    fun turnTo(next: PairGesture) = wrapDegrees(Math.toDegrees((next.direction - direction).toDouble()).toFloat())
}
