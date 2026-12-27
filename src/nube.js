/* ---------- Progreso guardado en Google Play Juegos (solo en la app de Android) ----------
   Pedido de Joaquín (25 dic): que al cambiar de celular no se pierda el progreso.
   - Hay un solo guardado por jugador, con mazos, dificultades, Colección, logros, estadísticas y la partida en curso.
     No viajan los ajustes de sonido, el idioma, el premium (lo sabe Google Play) ni los datos de prueba.
   - Siempre se lee lo que hay en Google, se une con lo del celular y se guarda el resultado, así ningún celular pisa a otro:
     los desbloqueos se suman, de cada número queda el más alto y sigue la partida más reciente.
   - "Borrar progreso" también lo borra en Google y en los otros celulares ya sincronizados.
   - Sin internet, Google deja el guardado en el celular y lo sube después.
   Lo nativo está en Nube.java. En la web no hace nada. */
const Nube = (() => {
  const VERSION = 1, CADA = 60e3, LIMITE = 60e3, INTENTOS = 5;
  const CLAVES = ['mazos', 'coleccion', 'stats', 'dificultades', 'logros', 'historial', 'partida', 'partidaFin'];
  const TUTORIAL = ['tutorial', 'tutoTienda', 'tutoSaltar'];
  const cap = window.Capacitor;
  const Play = cap?.isNativePlatform?.() && typeof cap.nativePromise === 'function'
    ? (plugin, metodo, opciones = {}) => {
      const r = cap.nativePromise(plugin, metodo, opciones);
      // Entrar espera a que la persona elija la cuenta: sin límite de tiempo.
      return metodo === 'entrar' ? r : Promise.race([r, new Promise((_, no) => setTimeout(() => no(new Error(`sin respuesta (${metodo})`)), LIMITE))]);
    } : null;
  let conectado = false, estado = '', ocupado = false, otra = false, pendiente = false, ultima = 0, reloj = null, desde = Date.now(), fallo = '';

  /* Unir dos progresos */
  const juntar = (a = [], b = []) => [...new Set([...(a || []), ...(b || [])])];
  const porClave = (a, b, f) => { const r = { ...a }; for (const k in b || {}) r[k] = k in r ? f(r[k], b[k]) : b[k]; return r; };
  const mayor = (x, y) => typeof x === 'number' && typeof y === 'number' ? Math.max(x, y)
    : x && y && typeof x === 'object' && typeof y === 'object' ? porClave(x, y, mayor) : x || y;
  function unirStats(a, b) {
    const r = porClave(a, b, mayor);
    r.racha = ((b.t || 0) > (a.t || 0) ? b : a).racha || 0; // la racha también baja: vale la última
    const x = a.sinFin, y = b.sinFin; // récord del Modo Infinito: nivel y puntos van juntos
    if (x && y) r.sinFin = y.nivel > x.nivel || (y.nivel === x.nivel && y.puntos > x.puntos) ? y : x;
    return r;
  }
  const cuandoPartida = d => Math.max(d.partida?.ts || 0, d.partidaFin || 0);
  function unir(a, b) {
    const p = cuandoPartida(b) > cuandoPartida(a) ? b : a;
    const comun = { partida: p.partida || null, partidaFin: p.partidaFin || 0, tiempo: Math.max(a.tiempo || 0, b.tiempo || 0) };
    if ((a.borrado || 0) !== (b.borrado || 0)) return { ...((a.borrado || 0) > (b.borrado || 0) ? a : b), ...comun };
    const mazos = juntar(a.mazos, b.mazos), orden = Core.MAZOS.map(m => m.id);
    return {
      ...a, ...comun,
      mazos: mazos.sort((x, y) => orden.indexOf(x) - orden.indexOf(y)),
      coleccion: { monos: juntar(a.coleccion.monos, b.coleccion.monos), maldiciones: juntar(a.coleccion.maldiciones, b.coleccion.maldiciones) },
      stats: unirStats(a.stats, b.stats),
      dificultades: porClave(a.dificultades, b.dificultades, Math.max),
      logros: juntar(a.logros, b.logros), logrosFechas: porClave(a.logrosFechas, b.logrosFechas, Math.min),
      historial: Historial.unir(a.historial, b.historial),
      libres: juntar(a.libres, b.libres), tutorial: juntar(a.tutorial, b.tutorial),
    };
  }

  /* Lo de este celular */
  const leer = () => ({
    v: VERSION, borrado: cargar('borrado', 0), mazos: cargar('mazos', []), coleccion: { monos: [], maldiciones: [], ...cargar('coleccion', {}) },
    stats: cargar('stats', {}), dificultades: cargar('dificultades', {}), logros: cargar('logros', null) || [], logrosFechas: cargar('logrosFechas', {}),
    historial: cargar('historial', []), libres: cargar('libres', []), tutorial: TUTORIAL.filter(k => aj[k]),
    partida: cargar('partida', null), partidaFin: cargar('partidaFin', 0), tiempo: cargar('tiempo', 0),
  });
  function escribir(nuevo, antes) {
    const primera = !cargar('nube', 0);
    const cambio = k => JSON.stringify(nuevo[k]) !== JSON.stringify(antes[k]);
    let recargar = false;
    for (const k of ['borrado', 'mazos', 'coleccion', 'stats', 'dificultades', 'logros', 'logrosFechas', 'historial', 'libres']) if (cambio(k) && nuevo[k] !== undefined) { guardar(k, nuevo[k], true); recargar = true; }
    if (cambio('tiempo')) guardar('tiempo', nuevo.tiempo, true);
    // Con una partida abierta manda la de este celular.
    if (!run && (cambio('partida') || cambio('partidaFin'))) { guardar('partida', nuevo.partida, true); guardar('partidaFin', nuevo.partidaFin, true); }
    // El tutorial visto se trae solo la primera vez, para no deshacer "Repetir".
    if (primera && nuevo.tutorial.length > antes.tutorial.length && !run) { nuevo.tutorial.forEach(k => { aj[k] = true; }); guardarAj(); }
    if (!recargar) return;
    recargarProgreso();
    if (primera && !nuevo.borrado && nuevo.coleccion.monos.length > antes.coleccion.monos.length) toastEnFila('<span>Progreso recuperado</span>');
  }
  // Texto vacío = todavía no hay nada guardado. Si no se entiende o es de una versión más nueva del juego, no se toca.
  function abrirTexto(t) {
    if (!t) return null;
    const d = JSON.parse(t);
    if (!d || !(d.v <= VERSION)) throw new Error('guardado de otra versión');
    return d;
  }

  function contarTiempo() {
    const ahora = Date.now(); if (!document.hidden || desde) guardar('tiempo', cargar('tiempo', 0) + (desde ? ahora - desde : 0), true);
    desde = document.hidden ? 0 : ahora;
  }
  const pintar = e => { estado = e; const f = $('nubeEstado'); if (f && pantalla === 'ajustes') f.innerHTML = valor(); conectarBoton(); };

  async function sincronizar() {
    if (!Play) return;
    if (ocupado) { otra = true; return; }
    ocupado = true; clearTimeout(reloj); reloj = null;
    try {
      if (!conectado) conectado = !!(await Play('JuegosPlay', 'estado')).conectado;
      if (!conectado) { pintar(''); return; }
      pintar('Guardando');
      contarTiempo();
      let { datos } = await Play('Nube', 'abrir', { nuevo: !cargar('nube', 0) }), listo = false;
      for (let i = 0; i < INTENTOS && !listo; i++) {
        const nubes = datos.map(abrirTexto).filter(Boolean);
        const antes = leer();
        // Un celular que nunca se sincronizó trae progreso que Google no conocía: un borrado anterior no se lo lleva.
        const mio = cargar('nube', 0) ? antes : { ...antes, borrado: Math.max(0, ...nubes.map(n => n.borrado || 0)) };
        const nuevo = [...nubes, mio].reduce(unir);
        pendiente = false;
        escribir(nuevo, antes);
        // Una sola copia y sin nada nuevo de este celular (el tiempo jugado solo no cuenta): no hace falta guardar.
        const igual = datos.length === 1 && nubes.length === 1 && JSON.stringify({ ...nuevo, tiempo: 0 }) === JSON.stringify({ ...nubes[0], tiempo: 0 });
        if (igual) { await Play('Nube', 'soltar'); listo = true; break; }
        const nivel = nuevo.partida?.run?.plaza || nuevo.stats.plazaMax;
        const r = await Play('Nube', 'guardar', { datos: JSON.stringify(nuevo), descripcion: nivel ? T(`Nivel ${nivel}`) : 'Quinze', tiempo: Math.round(nuevo.tiempo) });
        listo = r.listo; datos = r.datos || [];
      }
      if (!listo) throw new Error('conflicto');
      ultima = Date.now(); guardar('nube', ultima, true); fallo = '';
      pintar(navigator.onLine === false ? 'Sin internet' : 'Guardado');
    } catch (e) { pendiente = true; fallo = String(e?.message || e); pintar('Sin guardar'); }
    finally {
      ocupado = false;
      if (otra) { otra = false; sincronizar(); } else if (pendiente) programar();
    }
  }
  function programar() { if (!reloj && !document.hidden) reloj = setTimeout(sincronizar, CADA); }
  // Lo llama guardar() con cada cambio: se junta y se sube como mucho una vez por minuto, y al salir del juego.
  function cambio(k) { if (!Play || !CLAVES.includes(k)) return; pendiente = true; programar(); }

  // Si este celular nunca se sincronizó, borra solo lo suyo: no puede llevarse un progreso que todavía no bajó.
  function borrar() { if (!cargar('nube', 0)) return; guardar('borrado', Date.now(), true); pendiente = true; sincronizar(); }
  async function conectar() {
    try {
      if (!conectado) conectado = !!(await Play('JuegosPlay', 'entrar')).conectado;
      if (!conectado) throw new Error('Google no conectó la cuenta');
      Logros.iniciar(); await sincronizar();
    } catch (e) { fallo = String(e?.message || e); pintar('Sin guardar'); toast('<span>No se pudo conectar</span>'); }
  }

  // Fila de Configuración: dice si el progreso ya está en Google Play, en gris y sin nada para tocar (Joaquín, 25 dic).
  // Google no deja desvincular la cuenta desde el juego: se hace en los ajustes de Play Juegos. Si falla, se reintenta solo.
  const valor = () => conectado ? `<span class="nube-si">${estado || 'Guardando'}</span>` : '<button class="btn" id="nubeB">Conectar</button>';
  const fila = () => Play ? `<div class="fila"><span>Google Play <small>Guarda tu progreso</small></span><span id="nubeEstado">${valor()}</span></div>` : '';
  function conectarBoton() { const b = $('nubeB'); if (b) b.onclick = () => { Sonido.fx.tocar(); b.disabled = true; conectar().finally(() => { b.disabled = false; }); }; }

  function iniciar() {
    if (!Play) return;
    alGuardar = cambio;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) { if (pendiente) sincronizar(); else contarTiempo(); clearTimeout(reloj); reloj = null; }
      else { if (!desde) desde = Date.now(); if (pendiente || !conectado || Date.now() - ultima > CADA) sincronizar(); }
    });
    addEventListener('online', sincronizar);
    sincronizar();
  }
  // Diagnóstico oculto (7 toques al logo): qué cuenta usa este celular y por qué falló.
  async function diagnostico() {
    if (!Play) return 'Google Play: no (web)';
    let perfil; try { perfil = (await Play('JuegosPlay', 'perfil')).nombre; } catch (e) { perfil = `error: ${e?.message || e}`; }
    const t = cargar('nube', 0);
    return `Google Play: ${conectado ? 'conectado' : 'sin conectar'} · Perfil: ${perfil}\nEstado: ${estado || '—'} · Último guardado: ${t ? new Date(t).toLocaleString('es-AR') : 'nunca'}\nError: ${fallo || 'ninguno'}`;
  }
  return { diagnostico, iniciar, sincronizar, borrar, fila, conectarBoton, unir };
})();
