package com.ronavideogames.quinze;

import android.app.Activity;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.play.core.appupdate.AppUpdateManager;
import com.google.android.play.core.appupdate.AppUpdateManagerFactory;
import com.google.android.play.core.appupdate.AppUpdateOptions;
import com.google.android.play.core.install.InstallStateUpdatedListener;
import com.google.android.play.core.install.model.AppUpdateType;
import com.google.android.play.core.install.model.InstallStatus;
import com.google.android.play.core.install.model.UpdateAvailability;

/**
 * Actualización dentro de la app (Google Play, tipo flexible). Lo usa src/actualizar.js con
 * Capacitor.nativePromise('Actualizar', ...). Solo funciona si la app se instaló desde Google Play.
 */
@CapacitorPlugin(name = "Actualizar")
public class Actualizar extends Plugin {

    private AppUpdateManager play;
    private volatile int estado = InstallStatus.UNKNOWN;
    private volatile long bajado = 0, total = 0;

    private final InstallStateUpdatedListener oyente = s -> {
        estado = s.installStatus();
        bajado = s.bytesDownloaded();
        total = s.totalBytesToDownload();
    };

    @Override
    public void load() {
        play = AppUpdateManagerFactory.create(getContext());
        play.registerListener(oyente);
    }

    @Override
    protected void handleOnDestroy() {
        play.unregisterListener(oyente);
    }

    private static String nombre(int e) {
        switch (e) {
            case InstallStatus.PENDING:
            case InstallStatus.DOWNLOADING: return "bajando";
            case InstallStatus.DOWNLOADED: return "lista";
            case InstallStatus.INSTALLING:
            case InstallStatus.INSTALLED: return "instalando";
            case InstallStatus.FAILED:
            case InstallStatus.CANCELED: return "error";
            default: return "nada";
        }
    }

    // Pregunta a Play si hay una versión nueva y si alguna ya se está bajando o quedó bajada.
    @PluginMethod
    public void estado(PluginCall call) {
        play.getAppUpdateInfo()
            .addOnSuccessListener(i -> call.resolve(new JSObject()
                .put("hay", i.updateAvailability() == UpdateAvailability.UPDATE_AVAILABLE
                    && i.isUpdateTypeAllowed(AppUpdateOptions.newBuilder(AppUpdateType.FLEXIBLE).build()))
                .put("estado", nombre(i.installStatus()))))
            .addOnFailureListener(e -> call.reject(String.valueOf(e.getMessage())));
    }

    // Abre la media pantalla de Google. Cada AppUpdateInfo sirve una sola vez, por eso se pide de nuevo.
    @PluginMethod
    public void pedir(PluginCall call) {
        estado = InstallStatus.UNKNOWN; bajado = 0; total = 0;
        play.getAppUpdateInfo()
            .addOnSuccessListener(i -> play.startUpdateFlow(i, getActivity(), AppUpdateOptions.newBuilder(AppUpdateType.FLEXIBLE).build())
                .addOnSuccessListener(r -> call.resolve(new JSObject().put("respuesta",
                    r == Activity.RESULT_OK ? "si" : r == Activity.RESULT_CANCELED ? "no" : "error")))
                .addOnFailureListener(e -> call.reject(String.valueOf(e.getMessage()))))
            .addOnFailureListener(e -> call.reject(String.valueOf(e.getMessage())));
    }

    // Avance de la descarga (lo último que avisó Play).
    @PluginMethod
    public void avance(PluginCall call) {
        call.resolve(new JSObject().put("estado", nombre(estado)).put("parte", total > 0 ? (double) bajado / total : 0));
    }

    // Instala lo bajado: Google muestra su pantalla y vuelve a abrir el juego.
    @PluginMethod
    public void instalar(PluginCall call) {
        play.completeUpdate()
            .addOnSuccessListener(v -> call.resolve())
            .addOnFailureListener(e -> call.reject(String.valueOf(e.getMessage())));
    }
}
