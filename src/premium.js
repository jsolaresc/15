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
  let activo = DEMO, precio = DEMO ? 'US$ 1,90' : '', tiene = 'no', ocupado = false, revisando = null, prueba = false;

  const comprado = () => { if (DEMO) return tiene === 'si'; try { return localStorage.getItem(CLAVE) === '1'; } catch (e) { return false; } };
  function anotar(t) {
    tiene = t; if (DEMO) return;
    try { if (t === 'si') localStorage.setItem(CLAVE, '1'); else localStorage.removeItem(CLAVE); } catch (e) {}
  }
  function repintar() {
    pintarInicio();
    if (pantalla === 'ajustes') pintarAjustes();
    const b = $('premiumR'); if (!b) return;
    b.outerHTML = enlace(); conectarEnlace();
    if (comprado()) document.querySelector('#seguirR [data-anuncio]')?.remove();
  }

  // Pregunta a Google si está comprado (también en otro celular o al reinstalar) y cuánto sale. Sin respuesta, queda lo guardado.
  function revisar() {
    if (!Play || ocupado) return Promise.resolve();
    return revisando = revisando || Play('estado').then(e => {
      activo = !!e.activo; prueba = e.activo === false; if (!activo) return;
      const antes = tiene + precio + comprado();
      precio = e.precio || ''; anotar(e.tiene);
      if (!antes.endsWith('true') && comprado()) toast('<span>¡Gracias! Ya no hay anuncios</span>'); // código canjeado, pago acreditado o reinstalación
      if (antes !== tiene + precio + comprado()) repintar();
    }).catch(() => {}).finally(() => { revisando = null; });
  }
  // Solo con ?premium en la web: imita la pantalla de Google, que es donde se ve el precio.
  const pantallaDemo = () => new Promise(ok => {
    const d = document.createElement('div'); d.className = 'play-demo';
    d.innerHTML = `<div><small>Google Play (simulado)</small><p><b>Sin anuncios</b><b translate="no">${esc(precio)}</b></p><button>Comprar</button><button>Cancelar</button></div>`;
    d.onclick = e => { if (e.target.tagName !== 'BUTTON' && e.target !== d) return; d.remove(); ok({ tiene: e.target === d.querySelector('button') ? 'si' : 'no' }); };
    document.body.append(d);
  });
  async function comprar() {
    if (ocupado || !seOfrece()) return;
    ocupado = true;
    try {
      const r = DEMO ? await pantallaDemo() : await Play('comprar');
      if (r.tiene !== 'no') anotar(r.tiene);
      if (r.tiene === 'si') { Sonido.fx.brillo(); toast('<span>¡Gracias! Ya no hay anuncios</span>'); }
      if (r.tiene === 'pendiente') toast('<span>Pago pendiente</span>');
    } catch (e) { toast('<span>No se pudo comprar</span>'); }
    finally { ocupado = false; repintar(); }
  }

  const seOfrece = () => activo && !!precio && !comprado() && tiene !== 'pendiente';
  // Sin precio en el botón (Joaquín, 24 dic): se ve al tocar, en la pantalla de Google, que también muestra las ofertas.
  const texto = () => `${ico('carrito')}<span>Sin anuncios</span>`;
  // Se ofrece en la portada (pedido de Joaquín, 24 dic: a la vista, no en Configuración). Sin producto o en las 1.0.x, no aparece.
  function pintarInicio() { const b = $('premiumI'); b.classList.toggle('hide', !seOfrece()); b.innerHTML = seOfrece() ? texto() : ''; }
  $('premiumI').onclick = () => { Sonido.fx.tocar(); comprar(); };
  // En Configuración queda solo el estado, cuando ya lo compró.
  const fila = () => {
    const estado = !activo ? '' : comprado() ? 'Activo' : tiene === 'pendiente' ? 'Pago pendiente' : '';
    return estado && `<div class="fila"><span>Premium <small>Sin anuncios y Continuar gratis</small></span><span class="premium-si">${estado}</span></div>`;
  };
  // Botón a la izquierda de Continuar, al perder.
  const enlace = () => seOfrece() ? `<button class="btn premium" id="premiumR">${texto()}</button>` : '';
  const conectarEnlace = () => { const b = $('premiumR'); if (b) b.onclick = () => { Sonido.fx.tocar(); comprar(); }; };

  // Al abrir: espera a Google un momento, así quien ya lo compró no ve el aviso de anuncios al reinstalar.
  const iniciar = () => { pintarInicio(); return Play ? Promise.race([revisar(), new Promise(ok => setTimeout(ok, ESPERA))]) : Promise.resolve(); };
  // Al volver al juego y cuando Google avisa solo: así entran los códigos canjeados en Play Store y los pagos que se acreditan después.
  if (Play) { document.addEventListener('visibilitychange', () => { if (!document.hidden) revisar(); }); addEventListener('compraNueva', revisar); }
  // Versión de prueba 1.0.x de Android (la 1.1.0 y la web no lo son; si no se sabe, tampoco).
  return { esPrueba: () => prueba, iniciar, comprado, demo: DEMO, fila, enlace, conectarEnlace };
})();
