package com.ronavideogames.quinze;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.games.PlayGames;

/**
 * Logros en Google Play Juegos. Lo usa src/logros.js con Capacitor.nativePromise('JuegosPlay', ...).
 * Si todavía no está el ID del proyecto (game_services_project_id), no hace nada.
 */
@CapacitorPlugin(name = "JuegosPlay")
public class JuegosPlay extends Plugin {

    private boolean listo(PluginCall call) {
        if (QuinzeApp.juegosActivos) return true;
        call.reject("Play Juegos sin configurar");
        return false;
    }

    private void responder(PluginCall call, boolean conectado) {
        call.resolve(new JSObject().put("conectado", conectado));
    }

    // Play Juegos entra solo al abrir la app; esto dice si lo logró.
    @PluginMethod
    public void estado(PluginCall call) {
        if (!listo(call)) return;
        PlayGames.getGamesSignInClient(getActivity()).isAuthenticated()
            .addOnCompleteListener(t -> responder(call, t.isSuccessful() && t.getResult().isAuthenticated()));
    }

    // Pide entrar a mano (botón "Ver en Google Play").
    @PluginMethod
    public void entrar(PluginCall call) {
        if (!listo(call)) return;
        PlayGames.getGamesSignInClient(getActivity()).signIn()
            .addOnCompleteListener(t -> responder(call, t.isSuccessful() && t.getResult().isAuthenticated()));
    }

    // Nombre del perfil de Play Juegos en uso, para comparar dos celulares en el diagnóstico.
    @PluginMethod
    public void perfil(PluginCall call) {
        if (!listo(call)) return;
        PlayGames.getPlayersClient(getActivity()).getCurrentPlayer()
            .addOnSuccessListener(p -> call.resolve(new JSObject().put("nombre", p.getDisplayName())))
            .addOnFailureListener(e -> call.reject(String.valueOf(e.getMessage())));
    }

    @PluginMethod
    public void desbloquear(PluginCall call) {
        if (!listo(call)) return;
        String id = call.getString("id");
        if (id == null) { call.reject("Falta el id"); return; }
        PlayGames.getAchievementsClient(getActivity()).unlock(id);
        call.resolve();
    }

    // Logros con barra: deja el avance en "pasos" (Play nunca lo baja) y se desbloquea solo al completarse.
    @PluginMethod
    public void pasos(PluginCall call) {
        if (!listo(call)) return;
        String id = call.getString("id");
        int pasos = call.getInt("pasos", 0);
        if (id == null || pasos < 1) { call.reject("Faltan datos"); return; }
        PlayGames.getAchievementsClient(getActivity()).setSteps(id, pasos);
        call.resolve();
    }

    @PluginMethod
    public void mostrar(PluginCall call) {
        if (!listo(call)) return;
        PlayGames.getAchievementsClient(getActivity()).getAchievementsIntent()
            .addOnSuccessListener(intent -> { getActivity().startActivityForResult(intent, 9003); call.resolve(); })
            .addOnFailureListener(e -> call.reject(String.valueOf(e.getMessage())));
    }
}
