/* ---------- Anuncios (solo en la app de Android, con AdMob) ----------
   Reglas de Joaquín (18 dic):
   - Intersticial al ganar un Jefe, solo si pasaron 10 minutos de juego desde el último anuncio.
   - Nada en los primeros 15 minutos de juego desde que se instala.
   - Continuar se paga con un anuncio bonificado, que también reinicia el contador.
   - Premium: sin anuncios y Continuar gratis.
   El tiempo de juego cuenta solo con la app a la vista y una partida en curso. En la web no hay anuncios. */
const Anuncios = (() => {
  const APP = 'ca-app-pub-3827483607873337~2405673922';
  // Bloques de anuncios de AdMob: "Tras Jefe" (intersticial) y "Continuar" (recompensado). Vacíos = anuncios de prueba de Google.
  const BLOQUES = { intersticial: 'ca-app-pub-3827483607873337/7095727977', bonificado: 'ca-app-pub-3827483607873337/2287767195' };
  const PRUEBA = { intersticial: 'ca-app-pub-3940256099942544/1033173712', bonificado: 'ca-app-pub-3940256099942544/5224354917' };
  const CADA = 10 * 60e3, GRACIA = 15 * 60e3, CLAVE = 'quinze_anuncios';
  // Sin @capacitor/core empaquetado no existe Capacitor.registerPlugin: se llama al plugin nativo
  // con nativePromise, que el puente de Capacitor siempre trae dentro de la app.
  const cap = window.Capacitor;
  const AdMob = cap?.isNativePlatform?.() && typeof cap.nativePromise === 'function'
    ? new Proxy({}, { get: (_, metodo) => (opciones = {}) => cap.nativePromise('AdMob', metodo, opciones) }) : null;
  let t = {}; try { t = JSON.parse(localStorage.getItem(CLAVE)) || {}; } catch (e) {}
  t.total = t.total || 0; t.desde = t.desde || 0;
  const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(t)); } catch (e) {} };
  const premium = () => { try { return localStorage.getItem('quinze_premium') === '1'; } catch (e) { return false; } };
  const id = tipo => BLOQUES[tipo] || PRUEBA[tipo];
  const prueba = tipo => !BLOQUES[tipo];
  // Diagnóstico: lo último que pasó con los anuncios (7 toques al logo de la portada lo muestra).
  const log = [];
  const anotar = txt => { log.push(new Date().toTimeString().slice(0, 8) + ' ' + txt); if (log.length > 30) log.shift(); };
  const err = e => (e && (e.code !== undefined ? e.code + ' ' : '') + (e.message || e.errorMessage || JSON.stringify(e))) || '?';
  let listo = false, cargado = { intersticial: false, bonificado: false }, enPartida = () => false;

  // Reloj de juego: suma de a 5 segundos mientras la app está a la vista y hay partida.
  setInterval(() => {
    if (document.visibilityState !== 'visible' || !enPartida()) return;
    t.total += 5e3; t.desde += 5e3; if (t.total % 60e3 === 0) guardar();
  }, 5e3);
  document.addEventListener('visibilitychange', guardar);

  const cargar = async tipo => {
    if (!listo || cargado[tipo]) return;
    try {
      if (tipo === 'intersticial') await AdMob.prepareInterstitial({ adId: id(tipo), isTesting: prueba(tipo) });
      else await AdMob.prepareRewardVideoAd({ adId: id(tipo), isTesting: prueba(tipo) });
      cargado[tipo] = true; anotar(tipo + ': cargado');
    } catch (e) { cargado[tipo] = false; anotar(tipo + ': no cargó (' + err(e) + ')'); }
  };
  const toca = () => !premium() && t.total >= GRACIA && t.desde >= CADA;

  async function iniciar(opciones) {
    if (opciones?.enPartida) enPartida = opciones.enPartida;
    if (!AdMob) { anotar('sin AdMob (no es la app)'); return; }
    if (premium()) { anotar('premium: sin anuncios'); return; }
    try {
      await AdMob.initialize(); anotar('AdMob iniciado');
      // Aviso de consentimiento (Europa y donde lo pida la ley); AdMob decide si hace falta.
      const info = await AdMob.requestConsentInfo().catch(e => { anotar('consentimiento: error ' + err(e)); return null; });
      if (info) anotar('consentimiento: ' + info.status);
      if (info && info.status === 'REQUIRED' && info.isConsentFormAvailable) await AdMob.showConsentForm().catch(() => {});
      listo = true; cargar('bonificado'); if (toca()) cargar('intersticial');
    } catch (e) { listo = false; anotar('no se pudo iniciar (' + err(e) + ')'); }
  }
  const contar = tipo => { t.desde = 0; guardar(); if (typeof Datos !== 'undefined' && Datos.ev) Datos.ev('anuncio', { tipo }); };

  // Tras ganar un Jefe: muestra el intersticial si corresponde y después sigue.
  async function trasJefe(seguir) {
    if (listo && toca()) {
      if (!cargado.intersticial) await cargar('intersticial');
      if (cargado.intersticial) {
        cargado.intersticial = false;
        try { await AdMob.showInterstitial(); contar('intersticial'); anotar('intersticial: mostrado'); } catch (e) { anotar('intersticial: no se mostró (' + err(e) + ')'); }
      }
    }
    seguir();
    // Deja el próximo listo un rato antes de que vuelva a tocar.
    setTimeout(() => { if (listo && !premium()) cargar('intersticial'); }, CADA - 60e3);
  }

  // Continuar: true si se puede seguir. Si el anuncio no carga (por ejemplo, sin internet), deja seguir igual.
  async function paraContinuar() {
    if (!listo || premium()) { anotar('continuar sin anuncio (' + (premium() ? 'premium' : 'AdMob no listo') + ')'); return true; }
    if (!cargado.bonificado) await cargar('bonificado');
    if (!cargado.bonificado) { anotar('continuar sin anuncio (no cargó)'); return true; }
    cargado.bonificado = false;
    let premio = null;
    try { premio = await AdMob.showRewardVideoAd(); anotar('recompensado: mostrado, premio ' + (premio ? 'sí' : 'no')); } catch (e) { anotar('recompensado: no se mostró (' + err(e) + ')'); }
    cargar('bonificado');
    if (premio) { contar('bonificado'); return true; }
    return false;
  }

  const diagnostico = () => ({ app: !!AdMob, listo, premium: premium(), cargado: { ...cargado }, juegoMin: Math.round(t.total / 60e3), desdeUltimoMin: Math.round(t.desde / 60e3), bloques: { intersticial: id('intersticial'), recompensado: id('bonificado') }, log: log.slice() });
  return { diagnostico, iniciar, trasJefe, paraContinuar, conAnuncio: () => !!AdMob && !premium(), _t: t };
})();
