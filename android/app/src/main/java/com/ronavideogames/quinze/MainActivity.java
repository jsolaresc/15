package com.ronavideogames.quinze;

import android.os.Bundle;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(JuegosPlay.class);
        registerPlugin(Actualizar.class);
        registerPlugin(Compras.class);
        registerPlugin(Nube.class);
        registerPlugin(Compartir.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        pantallaCompleta();
        botonAtras();
    }

    // Atrás lo resuelve el juego (atrasAndroid en src/ui.html). Si no tiene nada que cerrar, la app pasa a segundo plano.
    private void botonAtras() {
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                getBridge().getWebView().evaluateJavascript("!!(window.atrasAndroid && window.atrasAndroid())", hizo -> {
                    if (!"true".equals(hizo)) moveTaskToBack(true);
                });
            }
        });
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) pantallaCompleta();
    }

    // Siempre en pantalla completa (pedido de Joaquín): sin barra de estado ni de navegación.
    // Deslizando desde el borde aparecen un momento y se vuelven a esconder.
    private void pantallaCompleta() {
        WindowInsetsControllerCompat c = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        c.hide(WindowInsetsCompat.Type.systemBars());
    }
}
