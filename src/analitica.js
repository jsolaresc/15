/* ---------- Análisis de juego (planilla de Google) ----------
   Registra cómo se juega para mejorar el juego: rondas, manos, compras, tutorial, abandonos y propuestas.
   Los eventos se juntan en una cola y se mandan en tandas a un Apps Script que los anota en la planilla
   "Quinze · Datos de prueba" (herramientas/planilla.gs). Datos anónimos: un id al azar por navegador.
   Desde el 18 dic (salida del modo prueba) solo registra a quien entró alguna vez con un link de probador:
   ?quien=Ana etiqueta las partidas de esa persona; ?yo (o ?prueba) marca este navegador como interno.
   Quien juega sin link no manda nada. No corre con #debug ni sin URL. */
const ANALITICA = { url: 'https://script.google.com/macros/s/AKfycbxiJ97x2I0l5rM-T-_mbsXFP6hSIi3cSTp3Cdfb_pP8iXusoia9096N9AN1w4EqZLW1/exec', version: 'VERSION_BUILD' };
const Datos = (() => {
  const params = new URLSearchParams(location.search);
  if (params.get('quien')) guardar('quien', params.get('quien').slice(0, 40));
  if (params.has('yo') || params.has('prueba')) guardar('quien', 'Joaquín (interno)');
  const activa = /^https:\/\/script\.google\.com\//.test(ANALITICA.url) && !/debug/.test(location.hash) && !!cargar('quien', null);
  const al = () => Math.random().toString(36).slice(2, 10);
  let jugador = cargar('jugador', null); if (!jugador) { jugador = al(); guardar('jugador', jugador); }
  const sesion = al();
  let cola = cargar('cola', []), enviando = false, num = Date.now();
  const comun = () => ({ quien: cargar('quien', null) || 'anónimo', jugador, sesion, version: ANALITICA.version });

  // Estado común a todos los eventos: en qué parte de la partida está.
  function estado() {
    if (!run) return { pantalla };
    const r = run.r;
    return {
      pantalla, mazo: run.mazo, dificultad: run.dif || 1, continuada: !!run.marcada, plaza: run.plaza, ronda: run.ronda, monedas: run.plata, monos: run.monos.map(m => m.id).join(' '),
      ...(r ? { puntos: r.puntos, objetivo: r.objetivo, manos: r.capturas, descartes: r.descartes } : {}),
    };
  }
  function ev(evento, props = {}, ya = false) {
    if (!activa) return;
    cola.push({ t: Date.now(), n: ++num, evento, ...estado(), ...props });
    if (cola.length > 400) cola = cola.slice(-400);
    guardar('cola', cola);
    if (ya || cola.length >= 25) enviar();
  }
  // Cada evento lleva un número propio: al confirmarse un envío se sacan esos números,
  // así un envío por beacon y otro por fetch al mismo tiempo no borran eventos que no salieron.
  // Un fetch colgado se da por perdido a los 15 s para que la cola no se trabe.
  function enviar(beacon = false) {
    if (!activa || !cola.length || (enviando && !beacon)) return;
    const lote = cola.slice(0, 100), body = JSON.stringify({ ...comun(), e: lote });
    const ids = new Set(lote.map(x => x.n));
    const sacar = () => { cola = cola.filter(x => !ids.has(x.n)); guardar('cola', cola); };
    if (beacon && navigator.sendBeacon) { if (navigator.sendBeacon(ANALITICA.url, body)) sacar(); return; }
    enviando = true;
    const corte = setTimeout(() => { enviando = false; }, 15000);
    fetch(ANALITICA.url, { method: 'POST', mode: 'no-cors', body, keepalive: body.length < 60000 })
      .then(() => { clearTimeout(corte); sacar(); enviando = false; if (cola.length) setTimeout(enviar, 500); })
      .catch(() => { clearTimeout(corte); enviando = false; });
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

  envolver('nuevaPartida', (res, [, mazo, dif]) => {
    tPartida = ahora();
    setTimeout(() => Datos.ev('partida_nueva', { mazo, dificultad: dif || 1 }), 0);
  });
  envolver('restaurar', res => { if (res) { tPartida = ahora(); tRonda = ahora(); setTimeout(() => Datos.ev('partida_continuada'), 0); } });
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
    // Campo directo: "¿Tenés sugerencias?" en una línea con su botón Enviar.
    const caja = document.createElement('form');
    caja.className = 'propuesta';
    caja.style.cssText = 'display:flex;gap:8px;margin-top:12px';
    caja.innerHTML = `<input type="text" maxlength="1000" placeholder="¿Tenés sugerencias?" aria-label="¿Tenés sugerencias?" enterkeyhint="send"
      style="flex:1;min-width:0;min-height:44px;padding:0 12px;border-radius:12px;border:1.5px solid #22180f55;background:#fffaf0;color:inherit;font:16px var(--ui)">
      <button class="btn" type="submit" style="min-height:44px">Enviar</button>`;
    $('papel').appendChild(caja);
    const t = caja.querySelector('input');
    t.addEventListener('keydown', e => e.stopPropagation());
    caja.onsubmit = e => {
      e.preventDefault();
      const texto = t.value.trim(); if (!texto) { t.focus(); return; }
      Datos.ev('propuesta', { donde, texto }, true);
      caja.outerHTML = '<p class="sub" style="text-transform:none;margin-top:12px">¡Gracias! Llegó tu sugerencia.</p>';
    };
  };
})();

// Aviso de privacidad: una sola vez, al abrir el juego.
if (Datos.activa && !cargar('avisoDatos', false)) {
  setTimeout(() => {
    hoja(`<h2>Quinze está en prueba</h2>
      <p class="sub" style="text-transform:none;line-height:1.4">Gracias por probar: se guarda cómo jugás, sin datos personales, para mejorar el juego.</p>
      <div class="botones"><button class="btn main" id="avisoOk">Dale</button></div>`, 'Aviso de datos de juego');
    $('avisoOk').onclick = () => { guardar('avisoDatos', true); cerrarHoja(); };
  }, 400);
}
