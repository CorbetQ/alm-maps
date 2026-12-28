package fr.angersloire.carte;

import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;

/** Simule le propriétaire Kotlin dans une JVM locale qui charge le vrai pont JNI. */
public class GpuAtlas {
    private native long create();
    private native byte[] receive(long handle, byte[] bytes);
    private native void dispose(long handle);
    private int ticket;
    private static ByteBuffer packet(int n) {
        return ByteBuffer.allocate(n).order(ByteOrder.LITTLE_ENDIAN);
    }
    private byte[] send(long handle, int op, byte[] payload) {
        ++ticket;
        for (int off = 0; off < payload.length;) {
            int n = Math.min(1 << 20, payload.length - off);
            var piece = packet(n + 16).putInt(op).putInt(ticket).putInt(payload.length).putInt(off);
            byte[] answer = receive(handle, piece.put(payload, off, n).array());
            if (answer == null) throw new AssertionError("Échec du calcul " + op);
            off += n;
            if (off == payload.length) {
                System.out.printf("Calcul %d · %d octets reçus%n", op, answer.length);
                return answer;
            }
            if (answer.length != 0) throw new AssertionError("Réponse anticipée");
        }
        throw new AssertionError("Entrée vide");
    }
    private static void same(byte[] a, byte[] b) {
        int pos = Arrays.mismatch(a,b);
        if (pos != -1) throw new AssertionError("Premier écart à l’octet " + pos);
    }
    private void run(String[] args) throws Exception {
        long h = create();
        if (h == 0) throw new AssertionError();
        try {
            if (receive(h,new byte[16]) != null) throw new AssertionError();
            // Premier fragment sans suite, puis nouvelle requête complète.
            same(receive(h,packet(20).putInt(4).putInt(1).putInt(64).array()),new byte[0]);
            int w = 517, height = 672;
            var input = packet(64+w*height*4).putInt(w).putInt(height).putInt(w).putInt(height);
            input.putFloat(1).position(36).putFloat(1).position(64);
            for (int i=0; i<w*height; ++i) input.putInt(i|0xff000000);
            byte[] pixels = Arrays.copyOfRange(input.array(),64,input.capacity());
            same(pixels,send(h,4,input.array()));
            same(pixels,send(h,4,Arrays.copyOf(input.array(),64)));
            if (args.length > 1) {
                byte[] result=send(h,3,Files.readAllBytes(Path.of(args[1])));
                same(result,Files.readAllBytes(Path.of(args[2])));
                if(args.length>5) same(send(h,7,Files.readAllBytes(Path.of(args[1]))),
                        Files.readAllBytes(Path.of(args[5])));
                Path root=Path.of(args[3]);
                same(send(h,1,Files.readAllBytes(root.resolve("scene.bin"))),packet(4).putInt(4).array());
                byte[] image=send(h,2,Files.readAllBytes(root.resolve("frame00.bin")));
                same(image,Files.readAllBytes(Path.of(args[4])));
                same(send(h,5,new byte[4]),new byte[4]);
            }
        } finally {
            dispose(h);
        }
        System.out.println("Résultats JNI identiques aux tampons de référence");
    }
    public static void main(String[] args) throws Exception {
        System.load(Path.of(args[0]).toAbsolutePath().toString());
        new GpuAtlas().run(args);
    }
}
