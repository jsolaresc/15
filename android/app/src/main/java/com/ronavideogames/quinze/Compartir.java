package com.ronavideogames.quinze;

import android.content.ClipData;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import androidx.core.content.FileProvider;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;

/**
 * Menú de compartir de Android con la imagen del resultado. Lo usa src/compartir.js con
 * Capacitor.nativePromise('Compartir', 'imagen', { datos: JPG en base64, texto }).
 * La imagen queda en la caché de la app y se presta a la app elegida: no hace falta ningún permiso.
 */
@CapacitorPlugin(name = "Compartir")
public class Compartir extends Plugin {

    @PluginMethod
    public void imagen(PluginCall call) {
        String datos = call.getString("datos");
        if (datos == null || datos.isEmpty()) { call.reject("Falta la imagen"); return; }
        try {
            File archivo = new File(getContext().getCacheDir(), "quinze.jpg");
            try (FileOutputStream salida = new FileOutputStream(archivo)) {
                salida.write(Base64.decode(datos, Base64.DEFAULT));
            }
            Uri uri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", archivo);
            Intent enviar = new Intent(Intent.ACTION_SEND)
                .setType("image/jpeg")
                .putExtra(Intent.EXTRA_STREAM, uri)
                .putExtra(Intent.EXTRA_TEXT, call.getString("texto", ""))
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            enviar.setClipData(ClipData.newRawUri("", uri)); // para que el menú muestre la imagen
            getActivity().startActivity(Intent.createChooser(enviar, null));
            call.resolve();
        } catch (Exception e) {
            call.reject(String.valueOf(e));
        }
    }
}
