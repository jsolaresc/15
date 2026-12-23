package com.ronavideogames.quinze.auto;

import android.app.Activity;
import android.graphics.Color;
import android.media.AudioManager;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import android.webkit.WebSettings;
import android.webkit.WebView;

/** Quinze para la pantalla del auto: el juego (assets/www) a pantalla completa y apaisado. Funciona sin internet. */
public class MainActivity extends Activity {

    // Atrás: cierra la hoja de pausa, vuelve del menú o pausa la partida. En la portada manda la app al fondo.
    private static final String ATRAS =
        "(function(){function v(s){var e=document.querySelector(s);return e&&e.offsetWidth?e:null}"
        + "var e=v('#pSeguir')||v('#bCerrar');if(!e&&v('#papel'))return true;"
        + "e=e||v('.pantalla:not(.hide) [data-volver]')||v('#pausa')||v('#tPausa');if(e){e.click();return true}return false})()";

    private WebView web;

    @Override
    protected void onCreate(Bundle estado) {
        super.onCreate(estado);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        setVolumeControlStream(AudioManager.STREAM_MUSIC);
        web = new WebView(this);
        web.setBackgroundColor(Color.rgb(10, 10, 10));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        web.setOnLongClickListener(v -> true);
        web.setHapticFeedbackEnabled(false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true); // partida guardada, colección y ajustes
        s.setAllowFileAccess(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        // El ancho lo fija el juego (src/auto/compat.js) y se escala a la pantalla.
        s.setUseWideViewPort(true);
        s.setLoadWithOverviewMode(true);
        setContentView(web);
        pantallaCompleta();
        web.loadUrl("file:///android_asset/www/index.html");
    }

    private void pantallaCompleta() {
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
            | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    @Override
    public void onWindowFocusChanged(boolean tiene) {
        super.onWindowFocusChanged(tiene);
        if (tiene) pantallaCompleta();
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript(ATRAS, r -> { if (!"true".equals(r)) moveTaskToBack(true); });
    }

    @Override
    protected void onPause() {
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }
}
