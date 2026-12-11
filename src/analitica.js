/* ---------- Análisis de juego (PostHog) ----------
   Registra cómo se juega para mejorar el juego: rondas, manos, compras, tutorial y abandonos.
   Datos anónimos: un id al azar por navegador, sin nombre ni datos personales.
   Se apaga en Configuración ("Datos de juego") y no corre con #debug ni sin clave.
   Links para probadores: ?quien=Ana etiqueta las partidas de esa persona; ?yo marca este navegador como interno. */
const ANALITICA = { clave: 'POSTHOG_CLAVE', host: 'https://eu.i.posthog.com', version: 'VERSION_BUILD' };
const Datos = (() => {
  const activa = /^ph[cx]_/.test(ANALITICA.clave) && !/debug/.test(location.hash);
  let cargada = false;
  const params = new URLSearchParams(location.search);
  if (params.get('quien')) guardar('quien', params.get('quien').slice(0, 40));
  if (params.has('yo')) guardar('interno', true);

  function cargar_() {
    if (cargada || !activa || aj.datos === false) return;
    cargada = true;
    // Fragmento oficial de PostHog: deja una cola mientras baja la librería.
    !function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="capture identify alias people.set people.set_once set_config register register_once unregister opt_out_capturing has_opted_out_capturing opt_in_capturing reset".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);
    posthog.init(ANALITICA.clave, {
      api_host: ANALITICA.host, person_profiles: 'always', persistence: 'localStorage',
      autocapture: false, capture_pageview: true, capture_pageleave: true,
      disable_session_recording: false, session_recording: { maskAllInputs: true },
    });
    posthog.register({ version: ANALITICA.version, quien: cargar('quien', null) || 'anónimo', interno: !!cargar('interno', false),
      tactil: TACTIL.matches, ancho: innerWidth, alto: innerHeight, app: matchMedia('(display-mode: standalone)').matches });
  }

  // Estado común a todos los eventos: en qué parte de la partida está.
  function estado() {
    if (!run) return { pantalla };
    const r = run.r;
    return {
      pantalla, mazo: run.mazo, plaza: run.plaza, ronda: run.ronda, monedas: run.plata,
      monos: run.monos.map(m => m.id), maldiciones: [...run.maldiciones], n_monos: run.monos.length,
      ...(r ? { puntos: r.puntos, objetivo: r.objetivo, manos: r.capturas, descartes: r.descartes } : {}),
    };
  }
  function ev(nombre, props = {}, opts) {
    if (!cargada || aj.datos === false) return;
    try { posthog.capture(nombre, { ...estado(), ...props }, opts); } catch (e) {}
  }
  function apagar(si) {
    if (!activa) return;
    if (!si) { if (cargada) posthog.opt_out_capturing(); return; }
    if (!cargada) cargar_(); else posthog.opt_in_capturing();
  }
  return { activa, cargar: cargar_, ev, apagar };
})();

(() => {
  if (!Datos.activa) return;
  Datos.cargar();
  const ahora = () => Date.now();
  const cartaTxt = c => `${c.valor}${c.palo[0]}${c.mejora ? '*' : ''}`;
  let tPartida = 0, tRonda = 0, jugadas = 0, descartesUsados = 0;

  // Envuelve una función de Core y avisa después de que corre.
  const envolver = (nombre, despues) => {
    const f = Core[nombre];
    Core[nombre] = function (...a) {
      const antes = a[0] && a[0].r ? a[0].r.estado : null;
      const res = f.apply(this, a);
      try { despues(res, a, antes); } catch (e) {}
      return res;
    };
  };
  function finDeRonda(r, antes) {
    if (antes !== 'jugando' || r.estado === 'jugando') return;
    const dur = Math.round((ahora() - tRonda) / 1000);
    Datos.ev('ronda_fin', { resultado: r.estado, motivo: r.motivo || null, segundos: dur, jugadas, descartes_usados: descartesUsados, avance: Math.min(1, r.puntos / r.objetivo) });
    if (r.estado === 'perdida') Datos.ev('partida_fin', { resultado: 'perdida', motivo: r.motivo, segundos: Math.round((ahora() - tPartida) / 1000) });
  }

  envolver('nuevaPartida', (res, [, mazo]) => {
    tPartida = ahora();
    setTimeout(() => Datos.ev('partida_nueva', { mazo }), 0);
  });
  envolver('restaurar', res => { if (res) { tPartida = ahora(); setTimeout(() => Datos.ev('partida_continuada'), 0); } });
  envolver('empezarRonda', () => { tRonda = ahora(); jugadas = 0; descartesUsados = 0; Datos.ev('ronda_inicio'); });
  const mano = ciega => (res, [, r, cartas], antes) => {
    if (res.error) return;
    jugadas++;
    const p = res.p || {};
    Datos.ev('mano_jugada', {
      tipo: p.tipo || 'ciega_fallida', n_cartas: cartas.length, cartas: cartas.map(cartaTxt).join(' '),
      total: p.total || 0, fichas: p.fichas || 0, mult: p.mult || 0, extras: p.detalle || [],
      mismo_palo: new Set(cartas.map(c => c.palo)).size === 1, figuras: cartas.filter(c => c.valor >= 8).length,
      a_ciegas: ciega, numero: jugadas,
    });
    finDeRonda(r, antes);
  };
  envolver('capturar', mano(false));
  envolver('jugarCiega', mano(true));
  envolver('descartar', (res, [, r, cartas], antes) => {
    if (res.error) return;
    descartesUsados++;
    Datos.ev('descarte', { n_cartas: cartas.length, cartas: cartas.map(cartaTxt).join(' ') });
    finDeRonda(r, antes);
  });
  envolver('cobrar', res => {
    Datos.ev('cobro', { premio: res.premio });
    if (run.plaza === Core.BASES.length && run.ronda === 2) Datos.ev('partida_fin', { resultado: 'ganada', segundos: Math.round((ahora() - tPartida) / 1000) });
  });
  envolver('cumplirPromesa', (res, [, p]) => Datos.ev('ronda_saltada', { premio: p.id, premio_nombre: p.nombre }));
  envolver('comprar', (res, [, o]) => { if (!res.error) Datos.ev('compra', { tipo: o.tipo, item: o.item.id, precio: o.precio }); });
  envolver('vender', (res, [, id]) => { if (!res.error) Datos.ev('venta', { item: id, precio: res.plata }); });
  envolver('limpiar', (res, [, id]) => { if (!res.error) Datos.ev('limpieza', { item: id }); });
  envolver('entrarTienda', res => Datos.ev('tienda', { ofertas: res.map(o => o.item.id) }));
  $('renovar').addEventListener('click', () => Datos.ev('renovar'), true);
  $('seguir').addEventListener('click', () => Datos.ev('tienda_salir'), true);

  // Tutorial: cada paso, si lo completa o lo saltea.
  const gPaso = guiaPaso, gTerminar = guiaTerminar;
  guiaPaso = p => { Datos.ev('tutorial_paso', { paso: p }); gPaso(p); };
  guiaTerminar = () => { if (guia) Datos.ev('tutorial_fin', { parte: guia.tienda ? 'tienda' : 'juego', paso: guia.paso }); gTerminar(); };
  $('guiaSaltar').addEventListener('click', () => Datos.ev('tutorial_saltado', { paso: guia && guia.paso }), true);

  // Navegación, detalles que se leen y abandonos.
  const irAntes = ir;
  ir = (id, o) => { const de = pantalla; irAntes(id, o); if (de !== id) Datos.ev('pantalla', { de }); };
  const tipAntes = abrirTip;
  abrirTip = el => { tipAntes(el); if (el && el.dataset && el.dataset.tip) Datos.ev('detalle', { que: el.dataset.tip }); };
  document.addEventListener('click', e => {
    const b = e.target.closest('#pSalir, #pReiniciar');
    if (b && b.classList.contains('peligro') || (b && b.id === 'pSalir')) Datos.ev(b.id === 'pSalir' ? 'partida_salir' : 'partida_reiniciar');
  }, true);
  addEventListener('pagehide', () => { if (run) Datos.ev('cierre_en_partida', { segundos: Math.round((ahora() - tPartida) / 1000) }, { transport: 'sendBeacon' }); });
})();

// Aviso de privacidad: una sola vez, al abrir el juego.
if (Datos.activa && !cargar('avisoDatos', false)) {
  setTimeout(() => {
    hoja(`<h2>Quinze está en prueba</h2>
      <p class="sub" style="text-transform:none;line-height:1.4">Guardamos datos anónimos de cómo jugás (manos, compras, rondas) para mejorar el juego. Nada personal. Podés apagarlo en Configuración.</p>
      <div class="botones"><button class="btn main" id="avisoOk">Dale</button></div>`, 'Aviso de datos de juego');
    $('avisoOk').onclick = () => { guardar('avisoDatos', true); cerrarHoja(); };
  }, 400);
}
