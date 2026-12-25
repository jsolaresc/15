package com.ronavideogames.quinze;

import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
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
        call.reject(String.valueOf(e.getMessage()));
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
            play().open(NOMBRE, true, SnapshotsClient.RESOLUTION_POLICY_MANUAL)
                .addOnSuccessListener(r -> {
                    try { call.resolve(new JSObject().put("datos", recibir(r))); } catch (Exception e) { fallar(call, e); }
                })
                .addOnFailureListener(e -> fallar(call, e));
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

    // Pantalla de Google con la copia guardada (solo para mirar: el juego la une solo al abrirse).
    @PluginMethod
    public void ver(PluginCall call) {
        enPrincipal(call, () -> play().getSelectSnapshotIntent("Quinze", false, false, 1)
            .addOnSuccessListener(i -> { getActivity().startActivityForResult(i, 9004); call.resolve(); })
            .addOnFailureListener(e -> call.reject(String.valueOf(e.getMessage()))));
    }

    @PluginMethod
    public void soltar(PluginCall call) {
        enPrincipal(call, () -> { cerrar(); call.resolve(); });
    }
}
