/* ---------- Análisis de juego (planilla de Google) ----------
   Registra cómo se juega para mejorar el juego: rondas, manos, compras, tutorial, abandonos y propuestas.
   Los eventos se juntan en una cola y se mandan en tandas a un Apps Script que los anota en la planilla
   "Quinze · Datos de prueba" (herramientas/planilla.gs). Datos anónimos: un id al azar por navegador.
   Se apaga en Configuración ("Datos de juego") y no corre con #debug ni sin URL.
   Links para probadores: ?quien=Ana etiqueta las partidas de esa persona; ?yo marca este navegador como interno. */
const ANALITICA = { url: 'https://script.google.com/macros/s/AKfycbxiJ97x2I0l5rM-T-_mbsXFP6hSIi3cSTp3Cdfb_pP8iXusoia9096N9AN1w4EqZLW1/exec', version: 'VERSION_BUILD' };
const Datos = (() => {
  const activa = /^https:\/\/script\.google\.com\//.test(ANALITICA.url) && !/debug/.test(location.hash);
  const params = new URLSearchParams(location.search);
  if (params.get('quien')) guardar('quien', params.get('quien').slice(0, 40));
  if (params.has('yo')) guardar('quien', 'Joaquín (interno)');
  const al = () => Math.random().toString(36).slice(2, 10);
  let jugador = cargar('jugador', null); if (!jugador) { jugador = al(); guardar('jugador', jugador); }
  const sesion = al();
  let cola = cargar('cola', []), enviando = false;
  const comun = () => ({ quien: cargar('quien', null) || 'anónimo', jugador, sesion, version: ANALITICA.version });

  // Estado común a todos los eventos: en qué parte de la partida está.
  function estado() {
    if (!run) return { pantalla };
    const r = run.r;
    return {
      pantalla, mazo: run.mazo, plaza: run.plaza, ronda: run.ronda, monedas: run.plata, monos: run.monos.map(m => m.id).join(' '),
      ...(r ? { puntos: r.puntos, objetivo: r.objetivo, manos: r.capturas, descartes: r.descartes } : {}),
    };
  }
  function ev(evento, props = {}, ya = false) {
    if (!activa || aj.datos === false) return;
    cola.push({ t: Date.now(), evento, ...estado(), ...props });
    if (cola.length > 400) cola = cola.slice(-400);
    guardar('cola', cola);
    if (ya || cola.length >= 25) enviar();
  }
  function enviar(beacon = false) {
    if (!activa || !cola.length || (enviando && !beacon)) return;
    const lote = cola.slice(0, 100), body = JSON.stringify({ ...comun(), e: lote });
    const sacar = () => { cola = cola.slice(lote.length); guardar('cola', cola); };
    if (beacon && navigator.sendBeacon) { if (navigator.sendBeacon(ANALITICA.url, body)) sacar(); return; }
    enviando = true;
    fetch(ANALITICA.url, { method: 'POST', mode: 'no-cors', body, keepalive: body.length < 60000 })
      .then(() => { sacar(); enviando = false; if (cola.length) enviar(); })
      .catch(() => { enviando = false; });
  }
  if (activa) {
    setInterval(enviar, 20000); setTimeout(enviar, 3000);
    addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') enviar(true); });
  }
  function apagar(si) { if (!si) { cola = []; guardar('cola', []); } }
  return { activa, ev, enviar, apagar };
})();

(() => {
  if (!Datos.activa) return;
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
    Datos.ev('ronda_fin', { resultado: r.estado, motivo: r.motivo || null, segundos: dur, jugadas, descartes_usados: descartesUsados, avance: Math.round(100 * Math.min(1, r.puntos / r.objetivo)), maldiciones: run.maldiciones.join(' ') }, true);
    if (r.estado === 'perdida') Datos.ev('partida_fin', { resultado: 'perdida', motivo: r.motivo, segundos: Math.round((ahora() - tPartida) / 1000) }, true);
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
      total: p.total || 0, fichas: p.fichas || 0, mult: p.mult || 0, extras: (p.detalle || []).join(' + '),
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
    if (run.plaza === Core.BASES.length && run.ronda === 2) Datos.ev('partida_fin', { resultado: 'ganada', segundos: Math.round((ahora() - tPartida) / 1000) }, true);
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
  addEventListener('pagehide', () => { if (run) { Datos.ev('cierre_en_partida', { segundos: Math.round((ahora() - tPartida) / 1000) }); Datos.enviar(true); } });

  // Propuestas: un campo opcional en la pausa y al terminar la partida.
  const hojaAntes = hoja;
  hoja = (html, etiqueta) => {
    hojaAntes(html, etiqueta);
    const donde = $('pSalir') ? 'pausa' : $('otra') ? 'fin' : null;
    if (!donde) return;
    const caja = document.createElement('div');
    caja.className = 'propuesta';
    caja.innerHTML = '<button class="btn" type="button" style="width:100%;min-height:40px;font-size:16px">Proponer una idea</button>';
    $('papel').appendChild(caja);
    caja.firstChild.onclick = () => {
      // En la pausa la tabla de jugadas deja lugar al campo, para que todo entre sin scroll.
      $$('#papel .jugadas').forEach(j => { j.style.display = 'none'; });
      caja.innerHTML = `<textarea maxlength="1000" rows="3" placeholder="¿Qué cambiarías o agregarías?" aria-label="Tu propuesta"
        style="width:100%;box-sizing:border-box;margin-top:10px;padding:10px;border-radius:12px;border:1.5px solid #22180f55;background:#fffaf0;color:inherit;font:16px/1.3 var(--ui);resize:none"></textarea>
        <button class="btn enviar" type="button" style="width:100%;margin-top:8px">Enviar</button>`;
      const t = caja.querySelector('textarea'); t.focus();
      caja.querySelector(".enviar").onclick = () => {
        const texto = t.value.trim(); if (!texto) { t.focus(); return; }
        Datos.ev('propuesta', { donde, texto }, true);
        caja.innerHTML = '<p class="sub" style="text-transform:none;margin-top:10px">¡Gracias! Llegó tu propuesta.</p>';
      };
    };
  };
})();

// Aviso de privacidad: una sola vez, al abrir el juego.
if (Datos.activa && !cargar('avisoDatos', false)) {
  setTimeout(() => {
    hoja(`<h2>Quinze está en prueba</h2>
      <p class="sub" style="text-transform:none;line-height:1.4">Se guarda cómo jugás, sin datos personales, para mejorar el juego. Se apaga en Configuración.</p>
      <div class="botones"><button class="btn main" id="avisoOk">Dale</button></div>`, 'Aviso de datos de juego');
    $('avisoOk').onclick = () => { guardar('avisoDatos', true); cerrarHoja(); };
  }, 400);
}
