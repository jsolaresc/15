package com.ronavideogames.quinze;

import com.android.billingclient.api.AcknowledgePurchaseParams;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClient.BillingResponseCode;
import com.android.billingclient.api.BillingClient.ProductType;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.Collections;
import java.util.List;

/**
 * Compra única del premium con Google Play. Lo usa src/premium.js con Capacitor.nativePromise('Compras', ...).
 * Sale recién en la 1.1.0: en las 1.0.x (BuildConfig.PREMIUM en false) no se conecta con Google ni ofrece nada.
 */
@CapacitorPlugin(name = "Compras")
public class Compras extends Plugin {

    // ID del producto en Play Console (Productos únicos). No se puede cambiar después de crearlo.
    private static final String PRODUCTO = "premium";

    private BillingClient play;
    private ProductDetails producto;
    private PluginCall compra; // la compra en curso, hasta que Google avisa cómo terminó

    private interface Listo { void con(BillingResult r); }

    @Override
    public void load() {
        if (!BuildConfig.PREMIUM) return;
        play = BillingClient.newBuilder(getContext())
            .setListener(this::termino)
            .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
            .enableAutoServiceReconnection()
            .build();
    }

    @Override
    protected void handleOnDestroy() {
        if (play != null) play.endConnection();
    }

    private void conectar(Listo listo) {
        if (play.isReady()) { listo.con(BillingResult.newBuilder().setResponseCode(BillingResponseCode.OK).build()); return; }
        play.startConnection(new BillingClientStateListener() {
            private boolean avisado = false;
            @Override public void onBillingSetupFinished(BillingResult r) {
                if (avisado) return;
                avisado = true; listo.con(r);
            }
            @Override public void onBillingServiceDisconnected() { }
        });
    }

    private static boolean ok(BillingResult r) { return r.getResponseCode() == BillingResponseCode.OK; }

    private static void fallar(PluginCall call, BillingResult r) {
        call.reject(r.getResponseCode() + " " + r.getDebugMessage());
    }

    // "si" = pagada, "pendiente" = falta que se acredite el pago, "no" = no la tiene.
    // Google devuelve la plata a los 3 días si la app no confirma la compra: se confirma acá, cada vez que haga falta.
    private String revisar(List<Purchase> compras) {
        String tiene = "no";
        if (compras == null) return tiene;
        for (Purchase c : compras) {
            if (!c.getProducts().contains(PRODUCTO)) continue;
            if (c.getPurchaseState() == Purchase.PurchaseState.PURCHASED) {
                if (!c.isAcknowledged()) {
                    play.acknowledgePurchase(
                        AcknowledgePurchaseParams.newBuilder().setPurchaseToken(c.getPurchaseToken()).build(), r -> { });
                }
                return "si";
            }
            if (c.getPurchaseState() == Purchase.PurchaseState.PENDING) tiene = "pendiente";
        }
        return tiene;
    }

    // ¿Esta versión ofrece el premium? ¿Ya lo compró? ¿Cuánto sale? (precio en la moneda de la persona)
    @PluginMethod
    public void estado(PluginCall call) {
        if (play == null) { call.resolve(new JSObject().put("activo", false)); return; }
        conectar(c -> {
            if (!ok(c)) { fallar(call, c); return; }
            play.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(ProductType.INAPP).build(), (r, compras) -> {
                if (!ok(r)) { fallar(call, r); return; }
                JSObject res = new JSObject().put("activo", true).put("tiene", revisar(compras));
                QueryProductDetailsParams pedido = QueryProductDetailsParams.newBuilder().setProductList(Collections.singletonList(
                    QueryProductDetailsParams.Product.newBuilder().setProductId(PRODUCTO).setProductType(ProductType.INAPP).build())).build();
                play.queryProductDetailsAsync(pedido, (rp, lista) -> {
                    List<ProductDetails> hallados = lista.getProductDetailsList();
                    producto = ok(rp) && !hallados.isEmpty() ? hallados.get(0) : null;
                    ProductDetails.OneTimePurchaseOfferDetails oferta = oferta();
                    call.resolve(res.put("precio", oferta == null ? "" : oferta.getFormattedPrice()));
                });
            });
        });
    }

    private ProductDetails.OneTimePurchaseOfferDetails oferta() {
        if (producto == null) return null;
        List<ProductDetails.OneTimePurchaseOfferDetails> ofertas = producto.getOneTimePurchaseOfferDetailsList();
        return ofertas == null || ofertas.isEmpty() ? null : ofertas.get(0);
    }

    // Abre la pantalla de pago de Google. Responde con "si", "pendiente" o "no" (la cerró).
    @PluginMethod
    public void comprar(PluginCall call) {
        ProductDetails.OneTimePurchaseOfferDetails oferta = oferta();
        if (play == null || oferta == null || compra != null) { call.reject("La compra no está disponible"); return; }
        BillingFlowParams.ProductDetailsParams.Builder p = BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(producto);
        if (oferta.getOfferToken() != null) p.setOfferToken(oferta.getOfferToken());
        BillingFlowParams flujo = BillingFlowParams.newBuilder().setProductDetailsParamsList(Collections.singletonList(p.build())).build();
        getActivity().runOnUiThread(() -> {
            compra = call;
            BillingResult r = play.launchBillingFlow(getActivity(), flujo);
            if (!ok(r)) termino(r, null);
        });
    }

    // Google avisa cómo terminó. También llega solo cuando se acredita un pago pendiente
    // o se canjea un código fuera del juego: ahí nadie espera la respuesta y se le avisa a src/premium.js.
    private void termino(BillingResult r, List<Purchase> compras) {
        PluginCall call = compra; compra = null;
        int codigo = r.getResponseCode();
        String tiene = ok(r) ? revisar(compras) : "no";
        if (call == null) { if (ok(r)) getBridge().triggerWindowJSEvent("compraNueva"); return; }
        if (ok(r)) call.resolve(new JSObject().put("tiene", tiene));
        else if (codigo == BillingResponseCode.USER_CANCELED) call.resolve(new JSObject().put("tiene", "no"));
        else if (codigo == BillingResponseCode.ITEM_ALREADY_OWNED) {
            play.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(ProductType.INAPP).build(), (q, suyas) -> {
                if (ok(q)) call.resolve(new JSObject().put("tiene", revisar(suyas))); else fallar(call, q);
            });
        } else fallar(call, r);
    }
}
