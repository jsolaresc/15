/* ---------- Logros ----------
   35 logros propios del juego. Se calculan con los datos guardados (stats, Colección y dificultades), así que valen
   también para lo que ya se había jugado. Las partidas con Continuar no suman (stats no las cuenta).
   En la app de Android además se mandan a Google Play Juegos (plugin JuegosPlay.java). Para otra tienda (Game Center,
   Steam) alcanza con otro mapa de IDs: el juego no depende de ninguna.
   - val: cuánto lleva; meta: cuánto hace falta. pasos: en Play es un logro "incremental" (con barra).
   - pts: puntos en Play (múltiplos de 5; el total de todos no puede pasar de 2.000). Dan el color: bronce, plata u oro.
   - secreto: se ve como ??? hasta conseguirlo (en Play, estado inicial "Hidden").
   - Una vez publicados en Play no se pueden borrar ni cambiar de tipo. */
const Logros = (() => {
  const jug = k => (stats.jugadas || {})[k] || 0;
  const mejorDif = () => Math.max(0, ...Core.MAZOS.map(m => difGanada(m.id)));
  const LISTA = [
    { id: 'quince', nombre: '¡Quinze!', desc: 'Jugá tu primera mano', fig: 'obj-cartaextra', pts: 5, meta: 1, val: () => stats.manos },
    { id: 'ronda', nombre: 'Primera ronda', desc: 'Ganá una ronda', fig: 'mono-cuarteto', pts: 5, meta: 1, val: () => stats.rondas },
    { id: 'mono', nombre: 'Monada', desc: 'Conseguí tu primer Mono', fig: 'gen-mono', pts: 5, meta: 1, val: () => col.monos.length },
    { id: 'jefe', nombre: 'Chau al Jefe', desc: 'Vencé a un Jefe', fig: 'mal-alguacil', pts: 10, meta: 1, val: () => stats.jefes },
    { id: 'escoba', nombre: 'A barrer', desc: 'Jugá una Escoba', fig: 'mono-barrendero', pts: 10, meta: 1, val: () => jug('escoba') },
    { id: 'nivel3', nombre: 'Entrando en calor', desc: 'Llegá al Nivel 3', fig: 'mono-caballerizo', pts: 10, meta: 3, val: () => stats.plazaMax },
    { id: 'puntos4', nombre: 'Cuatro cifras', desc: 'Hacé 1.000 puntos en una sola mano', fig: 'mono-contable', pts: 10, meta: 1000, val: () => stats.mejorMano },
    { id: 'manos100', nombre: 'Buena mano', desc: 'Jugá 100 manos', fig: 'mono-manollena', pts: 15, meta: 100, pasos: true, val: () => stats.manos },
    { id: 'monedas', nombre: 'Chanchito', desc: 'Ganá 500 monedas entre todas tus partidas', fig: 'obj-bolsa', pts: 25, meta: 500, pasos: true, val: () => stats.monedas },
    { id: 'jefes25', nombre: 'Cazajefes', desc: 'Vencé a 25 Jefes', fig: 'mono-cuatrero', pts: 25, meta: 25, pasos: true, val: () => stats.jefes },
    { id: 'escobas25', nombre: 'Escoba nueva', desc: 'Jugá 25 Escobas', fig: 'mono-escobero', pts: 25, meta: 25, pasos: true, val: () => jug('escoba') },
    { id: 'parejas', nombre: 'Pareja estable', desc: 'Jugá 100 Parejas', fig: 'mono-novios', pts: 25, meta: 100, pasos: true, val: () => jug('pareja') },
    { id: 'ternas', nombre: 'No hay dos sin tres', desc: 'Jugá 100 Ternas', fig: 'mono-milonga', pts: 25, meta: 100, pasos: true, val: () => jug('terna') },
    { id: 'monos20', nombre: 'Junta de Monos', desc: 'Conseguí 20 Monos distintos', fig: 'mono-murga', pts: 25, meta: 20, pasos: true, val: () => col.monos.length },
    { id: 'limpia10', nombre: 'Limpieza general', desc: 'Quitá 10 Maldiciones', fig: 'obj-limpieza', pts: 25, meta: 10, pasos: true, val: () => stats.limpiadas },
    { id: 'puntos5', nombre: 'Cinco cifras', desc: 'Hacé 10.000 puntos en una sola mano', fig: 'mono-cajero', pts: 25, meta: 10000, val: () => stats.mejorMano },
    { id: 'escoba7', nombre: 'Escoba de siete', desc: 'Hacé una Escoba de 7 cartas', fig: 'mono-sietebello', pts: 30, meta: 1, val: () => +!!stats.escoba7 },
    { id: 'gana1', nombre: 'Primera victoria', desc: 'Ganá una partida', fig: 'mono-rey', pts: 40, meta: 1, val: () => stats.ganadas },
    { id: 'negro', nombre: 'Al revés', desc: 'Ganá una partida con el Mazo negro', fig: 'mono-equilibrista', pts: 40, meta: 1, val: () => +(difGanada('negro') > 0) },
    { id: 'cuaternas', nombre: 'Cuarteto afinado', desc: 'Jugá 50 Cuaternas', fig: 'mono-payador', pts: 50, meta: 50, pasos: true, val: () => jug('cuaterna') },
    { id: 'mismomono', nombre: 'Amor de Mono', desc: 'Comprá 10 veces el mismo Mono', fig: 'mono-tendera', pts: 50, meta: 10, pasos: true, val: () => Math.max(0, ...Object.values(stats.monos || {})) },
    { id: 'puntos50', nombre: 'Mano pesada', desc: 'Hacé 50.000 puntos en una sola mano', fig: 'mono-usurero', pts: 50, meta: 50000, val: () => stats.mejorMano },
    { id: 'maldiciones', nombre: 'Mala suerte', desc: 'Encontrá las 17 Maldiciones', fig: 'mal-malojo', pts: 50, meta: 17, pasos: true, val: () => col.maldiciones.length },
    { id: 'manos1000', nombre: 'Mano maestra', desc: 'Jugá 1.000 manos', fig: 'mono-tahur', pts: 50, meta: 1000, pasos: true, val: () => stats.manos },
    { id: 'gana10', nombre: 'De taquito', desc: 'Ganá 10 partidas', fig: 'mono-patron', pts: 75, meta: 10, pasos: true, val: () => stats.ganadas },
    { id: 'racha3', nombre: 'En racha', desc: 'Ganá 3 partidas seguidas', fig: 'obj-quemar', pts: 75, meta: 3, val: () => stats.mejorRacha },
    { id: 'quinze', nombre: 'Con quince alcanza', desc: 'Ganá una partida con el Mazo Quinze', fig: 'mono-mezquino', pts: 75, meta: 1, val: () => +(difGanada('quinze') > 0) },
    { id: 'dif3', nombre: 'Tres estrellas', desc: 'Ganá una partida con 3 estrellas de dificultad', fig: 'mono-guapo', pts: 75, meta: 3, val: mejorDif },
    { id: 'nivel8', nombre: 'Más allá', desc: 'Llegá al Nivel 8 en el Modo Infinito', fig: 'mono-bombardino', pts: 75, meta: 8, val: () => stats.plazaMax },
    { id: 'puntos6', nombre: 'Seis cifras', desc: 'Hacé 100.000 puntos en una sola mano', fig: 'mono-banquero', secreto: true, pts: 75, meta: 100000, val: () => stats.mejorMano },
    { id: 'jefe10', nombre: 'El décimo Jefe', desc: 'Llegá al Jefe del Nivel 10', fig: 'mal-viuda', secreto: true, pts: 75, meta: 10, val: () => Math.max(stats.jefeMax || 0, (stats.plazaMax || 0) - 1) },
    { id: 'mazos', nombre: 'Todos los mazos', desc: 'Ganá una partida con cada uno de los 6 mazos', fig: 'mono-coleccionista', pts: 100, meta: 6, pasos: true, val: () => Core.MAZOS.filter(m => difGanada(m.id) > 0).length },
    { id: 'monos55', nombre: 'Rey de los Monos', desc: 'Conseguí los 55 Monos', fig: 'gen-monorey', pts: 100, meta: 55, pasos: true, val: () => col.monos.length },
    { id: 'dif5', nombre: 'Cinco estrellas', desc: 'Ganá una partida con 5 estrellas de dificultad', fig: 'oros-rey', pts: 100, meta: 5, val: mejorDif },
    { id: 'platino', nombre: 'Platino', desc: 'Conseguí todos los demás logros', fig: 'logro-q', secreto: true, pts: 200, meta: 34, val: () => LISTA.filter(l => l.id !== 'platino' && (tiene(l) || cumplido(l))).length },
  ];
  // IDs que da Play Console al cargar los logros (id nuestro -> id de Play). Vacío = la app no usa Play Juegos.
  const PLAY = {};

  const lleva = l => Math.min(l.meta, l.val() || 0);
  const cumplido = l => lleva(l) >= l.meta;
  let ganados = cargar('logros', null), nuevosL = cargar('logrosNuevos', []), avisoLibre = 0;
  const tiene = l => PRUEBA || (ganados || []).includes(l.id);
  const nivel = l => l.id === 'platino' ? 'platino' : l.pts >= 75 ? 'oro' : l.pts >= 25 ? 'plata' : 'bronce';
  const medalla = l => `<span class="medalla m-${nivel(l)}" aria-hidden="true"><img src="${FIGURAS[l.fig]}" alt="" draggable="false"></span>`;

  const TAPADA = '<span class="medalla m-tapada" aria-hidden="true">?</span>';

  /* Google Play Juegos */
  const cap = window.Capacitor;
  const Play = cap?.isNativePlatform?.() && typeof cap.nativePromise === 'function' && Object.keys(PLAY).length
    ? (metodo, opciones = {}) => cap.nativePromise('JuegosPlay', metodo, opciones) : null;
  let conectado = false; const mandados = {};
  // Manda lo que falte. Play guarda lo que no pudo subir sin internet; en cada arranque se repasa todo.
  function mandar() {
    if (!Play || !conectado || PRUEBA) return;
    LISTA.forEach(l => {
      if (!PLAY[l.id]) return;
      const n = tiene(l) ? l.meta : l.pasos ? Math.floor(lleva(l)) : 0;
      if (!n || mandados[l.id] >= n) return;
      mandados[l.id] = n;
      Play(l.pasos ? 'pasos' : 'desbloquear', { id: PLAY[l.id], pasos: n }).catch(() => { delete mandados[l.id]; });
    });
  }
  async function verEnPlay() {
    try {
      if (!conectado) conectado = !!(await Play('entrar')).conectado;
      if (!conectado) return;
      mandar(); await Play('mostrar');
    } catch (e) { /* sin Play Juegos en el celular: los logros siguen en el juego */ }
  }

  // Se llama cada vez que cambian los datos. espera: cuántos avisos de desbloqueo se están mostrando antes.
  function revisar(espera = 0) {
    if (PRUEBA) return;
    const primera = !ganados; ganados = ganados || [];
    const recien = LISTA.filter(l => !ganados.includes(l.id) && cumplido(l));
    if (primera || recien.length) {
      ganados.push(...recien.map(l => l.id)); guardar('logros', ganados);
      nuevosL = [...new Set([...nuevosL, ...recien.map(l => l.id)])]; guardar('logrosNuevos', nuevosL); marcarNuevos();
      // La primera vez se reconocen todos los de antes sin llenar la pantalla de avisos (queda el punto dorado).
      if (!primera) {
        const ahora = Date.now(); avisoLibre = Math.max(avisoLibre, ahora + (espera ? espera * 1800 : $('toast').classList.contains('ver') ? 1800 : 0));
        recien.forEach(l => { setTimeout(() => { Sonido.fx.brillo(); toast(medalla(l) + `<span class="t-logro"><small>Logro</small><b>${esc(l.nombre)}</b></span>`); }, avisoLibre - ahora); avisoLibre += 2000; });
      }
    }
    mandar();
  }
  const vistos = () => { nuevosL = []; guardar('logrosNuevos', nuevosL); marcarNuevos(); };
  function borrar() { ganados = []; guardar('logros', ganados); vistos(); }

  // Pestaña de Colección.
  function html() {
    const recientes = new Set(nuevosL);
    return `<div class="logros">${Play ? `<button class="btn" id="verPlay">${ico('trofeo')}Ver en Google Play</button>` : ''}${LISTA.map(l => {
      const ok = tiene(l), v = lleva(l);
      if (l.secreto && !ok) return `<div class="logro" aria-label="Logro secreto">${TAPADA}<div><b>???</b><span>Logro secreto</span></div></div>`;
      return `<div class="logro${ok ? ' ok' : ''}${recientes.has(l.id) ? ' recien' : ''}">${medalla(l)}<div><b>${esc(l.nombre)}</b><span>${esc(l.desc)}</span>
        ${!ok && l.meta > 1 ? `<div class="avance"><i><u style="width:${100 * v / l.meta}%"></u></i><small>${num(v)} / ${num(l.meta)}</small></div>` : ''}</div>${ok ? '<svg class="i tilde" viewBox="0 0 24 24" aria-label="Conseguido"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' : ''}</div>`;
    }).join('')}</div>`;
  }
  async function iniciar() {
    revisar();
    if (!Play) return;
    try { conectado = !!(await Play('estado')).conectado; } catch (e) { conectado = false; }
    mandar();
  }
  return { LISTA, PLAY, revisar, iniciar, borrar, vistos, html, verEnPlay, medalla, nivel, total: () => LISTA.filter(tiene).length, hayNuevos: () => nuevosL.length > 0 };
})();
