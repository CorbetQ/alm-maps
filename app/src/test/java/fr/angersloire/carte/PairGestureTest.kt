package fr.angersloire.carte

import org.junit.Assert.assertEquals
import org.junit.Test

class PairGestureTest {
    private val horizontal = PairGesture(-2f, 0f, 2f, 0f)
    @Test fun clockwise() {
        assertEquals(90f, horizontal.turnTo(PairGesture(0f,-2f,0f,2f)), .001f)
    }
    @Test fun anticlockwise() {
        assertEquals(-90f, horizontal.turnTo(PairGesture(0f,2f,0f,-2f)), .001f)
    }
    @Test fun pinchAndTranslate() {
        val after = PairGesture(3f,4f,11f,4f)
        assertEquals(7f,after.x,.001f)
        assertEquals(4f,after.y,.001f)
        assertEquals(2f,after.span/horizontal.span,.001f)
        assertEquals(0f,horizontal.turnTo(after),.001f)
    }
    @Test fun crossingSouthDoesNotSpin() {
        val left = PairGesture(0f,0f,-100f,1f)
        val right = PairGesture(0f,0f,-100f,-1f)
        assertEquals(1.146f,left.turnTo(right),.002f)
        assertEquals(-1.146f,right.turnTo(left),.002f)
    }
    @Test fun repeatedTurns() {
        assertEquals(0f,wrapDegrees(-720f),.001f)
        assertEquals(30f,wrapDegrees(750f),.001f)
    }
}
