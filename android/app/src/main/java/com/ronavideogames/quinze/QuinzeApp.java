package com.ronavideogames.quinze;

import android.app.Application;
import com.google.android.gms.games.PlayGamesSdk;

/** Arranca Google Play Juegos solo si ya está cargado el ID del proyecto (strings.xml, game_services_project_id). */
public class QuinzeApp extends Application {

    static boolean juegosActivos = false;

    @Override
    public void onCreate() {
        super.onCreate();
        if (getString(R.string.game_services_project_id).trim().isEmpty()) return;
        PlayGamesSdk.initialize(this);
        juegosActivos = true;
    }
}
