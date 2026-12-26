package com.ronavideogames.quinze;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.games.GamesClientStatusCodes;
import com.google.android.gms.games.PlayGames;
import com.google.android.gms.games.SnapshotsClient;
import com.google.android.gms.games.SnapshotsClient.DataOrConflict;
import com.google.android.gms.games.SnapshotsClient.SnapshotConflict;
import com.google.android.gms.games.snapshot.Snapshot;
import com.google.android.gms.games.snapshot.SnapshotMetadataChange;
import java.io.IOException;
import java.nio.charset.StandardCharsets;

/**
 * Progreso en las Partidas guardadas de Google Play Juegos. Lo usa src/nube.js con Capacitor.nativePromise('Nube', ...):
 * abrir (devuelve lo guardado) y después guardar o soltar. Hay un solo guardado por jugador.
 * Si dos celulares guardaron a la vez, Google entrega las dos copias y el juego manda de vuelta la unión.
 */
@CapacitorPlugin(name = "Nube")
public class Nube extends Plugin {

    private static final String NOMBRE = "progreso";

    // Lo que quedó abierto entre abrir y guardar: el guardado o, si hubo choque, las dos copias. Solo se toca en el hilo principal.
    private Snapshot abierto;
    private SnapshotConflict choque;

    private SnapshotsClient play() {
        return PlayGames.getSnapshotsClient(getActivity());
    }

    private void enPrincipal(PluginCall call, Runnable r) {
        if (!QuinzeApp.juegosActivos) { call.reject("Play Juegos sin configurar"); return; }
        getActivity().runOnUiThread(() -> {
            try { r.run(); } catch (Exception e) { fallar(call, e); }
        });
    }

    private void fallar(PluginCall call, Exception e) {
        cerrar();
        call.reject(motivo(e));
    }

    // Para el diagnóstico: el código de Google dice mucho más que "falló".
    private static String motivo(Exception e) {
        if (!(e instanceof ApiException)) return String.valueOf(e);
        int codigo = ((ApiException) e).getStatusCode();
        return codigo + " " + GamesClientStatusCodes.getStatusCodeString(codigo) + " · " + e.getMessage();
    }

    private void cerrar() {
        if (abierto != null) play().discardAndClose(abierto);
        abierto = null;
        choque = null;
    }

    private static String texto(Snapshot s) throws IOException {
        return new String(s.getSnapshotContents().readFully(), StandardCharsets.UTF_8);
    }

    // Deja abierto lo que respondió Google y devuelve los textos guardados (dos si hubo choque).
    private JSArray recibir(DataOrConflict<Snapshot> r) throws IOException {
        JSArray datos = new JSArray();
        if (r.isConflict()) {
            choque = r.getConflict();
            datos.put(texto(choque.getSnapshot()));
            datos.put(texto(choque.getConflictingSnapshot()));
        } else {
            abierto = r.getData();
            datos.put(texto(abierto));
        }
        return datos;
    }

    @PluginMethod
    public void abrir(PluginCall call) {
        enPrincipal(call, () -> {
            cerrar();
            // Primero se trae la lista de Google: en un celular recién conectado, abrir directo puede crear un guardado vacío
            // que después choca con el del celular viejo. Si no se puede traer, un celular nuevo espera; los demás siguen.
            play().load(true).addOnCompleteListener(t -> {
                if (t.isSuccessful()) {
                    if (t.getResult().get() != null) t.getResult().get().release();
                } else if (call.getBoolean("nuevo", false)) {
                    fallar(call, t.getException());
                    return;
                }
                abrirCon(call, SnapshotsClient.RESOLUTION_POLICY_MANUAL, null);
            });
        });
    }

    // Si hay choque y alguna copia no se puede leer, se vuelve a abrir quedándose con la de Google. No se pierde nada:
    // la otra copia es de este mismo celular, y el juego vuelve a sumar lo suyo antes de guardar.
    private void abrirCon(PluginCall call, int regla, String antes) {
        play().open(NOMBRE, true, regla).addOnCompleteListener(t -> {
            try {
                if (!t.isSuccessful()) throw t.getException();
                call.resolve(new JSObject().put("datos", recibir(t.getResult())));
            } catch (Exception e) {
                if (antes == null) {
                    cerrar();
                    abrirCon(call, SnapshotsClient.RESOLUTION_POLICY_LAST_KNOWN_GOOD, motivo(e));
                    return;
                }
                cerrar();
                call.reject(antes + " | " + motivo(e));
            }
        });
    }

    // Responde listo=true, o listo=false con las copias que todavía chocan para unirlas y volver a guardar.
    @PluginMethod
    public void guardar(PluginCall call) {
        String datos = call.getString("datos");
        if (datos == null || datos.isEmpty()) { call.reject("Faltan datos"); return; }
        byte[] bytes = datos.getBytes(StandardCharsets.UTF_8);
        enPrincipal(call, () -> {
            Bitmap portada = BitmapFactory.decodeResource(getContext().getResources(), R.drawable.portada_guardado);
            SnapshotMetadataChange detalle = new SnapshotMetadataChange.Builder()
                .setDescription(call.getString("descripcion", "Quinze"))
                .setPlayedTimeMillis(call.getData().optLong("tiempo", 0))
                .setCoverImage(portada)
                .build();
            if (choque != null) {
                SnapshotConflict c = choque;
                choque = null;
                if (!c.getResolutionSnapshotContents().writeBytes(bytes)) throw new IllegalStateException("No se pudo escribir");
                play().resolveConflict(c.getConflictId(), c.getSnapshot().getMetadata().getSnapshotId(), detalle, c.getResolutionSnapshotContents())
                    .addOnSuccessListener(r -> {
                        try {
                            JSArray quedan = recibir(r);
                            if (choque != null) { call.resolve(new JSObject().put("listo", false).put("datos", quedan)); return; }
                            cerrar();
                            call.resolve(new JSObject().put("listo", true));
                        } catch (Exception e) { fallar(call, e); }
                    })
                    .addOnFailureListener(e -> fallar(call, e));
                return;
            }
            if (abierto == null) throw new IllegalStateException("Nada abierto");
            Snapshot s = abierto;
            if (!s.getSnapshotContents().writeBytes(bytes)) throw new IllegalStateException("No se pudo escribir");
            abierto = null; // commitAndClose lo cierra
            play().commitAndClose(s, detalle)
                .addOnSuccessListener(m -> call.resolve(new JSObject().put("listo", true)))
                .addOnFailureListener(e -> fallar(call, e));
        });
    }

    @PluginMethod
    public void soltar(PluginCall call) {
        enPrincipal(call, () -> { cerrar(); call.resolve(); });
    }
}
