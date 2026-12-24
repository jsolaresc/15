/* ---------- Premium (compra única con Google Play, solo en la app de Android) ----------
   Reglas de Joaquín: 1,90 USD, sin anuncios y Continuar gratis. Sale en la 1.1.0, la versión de la tienda (24 dic):
   en las 1.0.x de prueba no se muestra nada (lo decide Compras.java según el número de versión).
   Google es quien sabe si está comprado; quinze_premium guarda la última respuesta para jugar sin internet.
   El precio sale de Play Console, ya en la moneda de cada país.
   En la web no hay anuncios ni compra: ?premium muestra las pantallas con una compra de mentira que no se guarda. */
const Premium = (() => {
  const cap = window.Capacitor, CLAVE = 'quinze_premium', ESPERA = 3000;
  const DEMO = !cap?.isNativePlatform?.() && new URLSearchParams(location.search).has('premium');
  const Play = cap?.isNativePlatform?.() && typeof cap.nativePromise === 'function'
    ? metodo => cap.nativePromise('Compras', metodo, {}) : null;
  let activo = DEMO, precio = DEMO ? 'US$ 1,90' : '', tiene = 'no', ocupado = false, revisando = null;

  const comprado = () => { if (DEMO) return tiene === 'si'; try { return localStorage.getItem(CLAVE) === '1'; } catch (e) { return false; } };
  function anotar(t) {
    tiene = t; if (DEMO) return;
    try { if (t === 'si') localStorage.setItem(CLAVE, '1'); else localStorage.removeItem(CLAVE); } catch (e) {}
  }
  function repintar() {
    if (pantalla === 'ajustes') pintarAjustes();
    const b = $('premiumR'); if (!b) return;
    b.outerHTML = enlace(); conectarEnlace();
    if (comprado()) document.querySelector('#seguirR [data-anuncio]')?.remove();
  }

  // Pregunta a Google si está comprado (también en otro celular o al reinstalar) y cuánto sale. Sin respuesta, queda lo guardado.
  function revisar() {
    if (!Play || ocupado) return Promise.resolve();
    return revisando = revisando || Play('estado').then(e => {
      activo = !!e.activo; if (!activo) return;
      const antes = tiene + precio + comprado();
      precio = e.precio || ''; anotar(e.tiene);
      if (!antes.endsWith('true') && comprado()) toast('<span>¡Gracias! Ya no hay anuncios</span>'); // código canjeado, pago acreditado o reinstalación
      if (antes !== tiene + precio + comprado()) repintar();
    }).catch(() => {}).finally(() => { revisando = null; });
  }
  async function comprar() {
    if (ocupado || !seOfrece()) return;
    ocupado = true;
    try {
      const r = DEMO ? { tiene: 'si' } : await Play('comprar');
      if (r.tiene !== 'no') anotar(r.tiene);
      if (r.tiene === 'si') { Sonido.fx.brillo(); toast('<span>¡Gracias! Ya no hay anuncios</span>'); }
      if (r.tiene === 'pendiente') toast('<span>Pago pendiente</span>');
    } catch (e) { toast('<span>No se pudo comprar</span>'); }
    finally { ocupado = false; repintar(); }
  }

  const seOfrece = () => activo && !!precio && !comprado() && tiene !== 'pendiente';
  // Renglón de Configuración: precio para comprar, "Activo" o "Pago pendiente". Sin producto o en las 1.0.x, nada.
  const fila = () => {
    const estado = comprado() ? 'Activo' : tiene === 'pendiente' ? 'Pago pendiente' : '';
    if (!activo || (!estado && !seOfrece())) return '';
    return `<div class="fila"><span>Premium <small>Sin anuncios y Continuar gratis</small></span>${estado ? `<span class="premium-si">${estado}</span>` : `<button class="btn" id="premiumBtn" aria-label="Comprar Premium" translate="no">${esc(precio)}</button>`}</div>`;
  };
  const conectarFila = () => { const b = $('premiumBtn'); if (b) b.onclick = () => { Sonido.fx.tocar(); comprar(); }; };
  // Renglón chico bajo Continuar, al perder.
  const enlace = () => seOfrece() ? `<button class="premium-r" id="premiumR"><span>Continuar siempre sin anuncios</span> <b translate="no">${esc(precio)}</b></button>` : '';
  const conectarEnlace = () => { const b = $('premiumR'); if (b) b.onclick = () => { Sonido.fx.tocar(); comprar(); }; };

  // Al abrir: espera a Google un momento, así quien ya lo compró no ve el aviso de anuncios al reinstalar.
  const iniciar = () => Play ? Promise.race([revisar(), new Promise(ok => setTimeout(ok, ESPERA))]) : Promise.resolve();
  // Al volver al juego y cuando Google avisa solo: así entran los códigos canjeados en Play Store y los pagos que se acreditan después.
  if (Play) { document.addEventListener('visibilitychange', () => { if (!document.hidden) revisar(); }); addEventListener('compraNueva', revisar); }
  return { iniciar, comprado, demo: DEMO, fila, conectarFila, enlace, conectarEnlace };
})();
