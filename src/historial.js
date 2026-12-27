/* ---------- Historial de partidas ----------
   Pedido de Joaquín (27 dic): en Colección, todas las partidas jugadas como la lista de partidas de CS2: en verde las ganadas,
   en rojo las perdidas y en gris las abandonadas. Al tocar una, el resumen, la seed y Compartir.
   Cada partida es una sola fila (run.id): si después de perder se usa Continuar, o de ganar se sigue en Modo Infinito,
   la fila se actualiza al terminar. Las abandonadas sin jugar ninguna mano no se anotan. */
const Historial = (() => {
  const MAX = 300, TANDA = 20;
  const NOMBRE = { g: 'Ganada', p: 'Perdida', a: 'Abandonada' };
  const leer = () => cargar('historial', []);
  const recortar = l => l.sort((a, b) => b.f - a.f).slice(0, MAX);

  function entrada(run, e) {
    const z = run.resumen || {};
    return {
      id: run.id, f: Date.now(), e: run.plaza > Core.BASES.length ? 'g' : e, mz: run.mazo, dif: run.dif || 1, nv: run.plaza, rd: run.ronda,
      pts: z.puntos || 0, mejor: z.mejor || 0, manos: z.manos || 0, rondas: z.rondas, monedas: z.monedas, jug: z.jugadas || {}, rangos: { ...run.niveles },
      monos: run.monos.map(m => m.id), mals: [...run.maldiciones], cont: run.continuos || 0, seed: Core.seedDe(run), con: run.conSeed ? 1 : 0, reglas: Core.REGLAS,
    };
  }
  function anotar(run, e) {
    if (!run.id || (e === 'a' && !(run.resumen || {}).manos)) return;
    guardar('historial', recortar([entrada(run, e), ...leer().filter(h => h.id !== run.id)]));
  }
  // Dos celulares: se juntan las filas; si una partida está en los dos, vale la que terminó después.
  function unir(a = [], b = []) {
    const m = new Map();
    for (const h of [...(a || []), ...(b || [])]) if (!m.has(h.id) || m.get(h.id).f < h.f) m.set(h.id, h);
    return recortar([...m.values()]);
  }
  // Una partida perdida que se está siguiendo con Continuar no se muestra hasta que termine.
  const lista = () => { const s = partidaGuardada(), id = s && s.run.id; return leer().filter(h => h.e === 'g' || h.id !== id); };

  // Las anotadas con el código del 27 dic, sin mazo ni dificultad, lo muestran completo.
  const seedDe = h => { const s = h.seed && Core.leerSeed(h.seed); return s ? Core.codigoSeed(s.semilla, s.bloqueados, h.mz, h.dif) : h.seed || null; };
  const mazoDe = h => Core.MAZOS.find(m => m.id === h.mz) || Core.MAZOS[0];
  const monosDe = h => h.monos.map(id => Core.MONOS.find(m => m.id === id)).filter(Boolean);
  const malsDe = h => h.mals.map(MAL).filter(Boolean);
  const infinito = h => h.nv > Core.BASES.length;
  const donde = h => infinito(h) ? `Modo Infinito · Nivel ${h.nv}` : h.e === 'g' ? `Nivel ${h.nv}` : `Nivel ${h.nv} · ${Core.NOMBRE_RONDA[h.rd]}`;
  const fecha = (h, hora) => new Date(h.f).toLocaleString(I18N.locale, { day: 'numeric', month: 'short', ...(new Date(h.f).getFullYear() !== new Date().getFullYear() || hora ? { year: 'numeric' } : {}), ...(hora ? { hour: '2-digit', minute: '2-digit' } : {}) });
  const cartas = h => monosDe(h).map(m => mini('mono', m, { tag: 'span' })).join('') + malsDe(h).map(m => mini('mal', m, { tag: 'span' })).join('');

  const fila = h => `<button class="partida-h h-${h.e}" data-h="${esc(h.id)}">
      ${mini('mazo', mazoDe(h), { tag: 'span' })}
      <span class="h-datos">
        <span class="h-ren"><b class="h-res">${NOMBRE[h.e]}</b>${h.con ? '<i>Seed</i>' : ''}<b class="h-pts" translate="no">${numG(h.pts)}</b></span>
        <span class="h-ren"><span class="h-donde">${donde(h)}</span>${estrellas(h.dif)}<small translate="no">${fecha(h)}</small></span>
        ${h.monos.length + h.mals.length ? `<span class="h-cartas">${cartas(h)}</span>` : ''}</span>
      ${ico('der', 'h-ver')}
    </button>`;

  // De a 20, a medida que se baja: cada fila tiene dibujos y dibujar cientos juntas traba el celular.
  function pintar(vit) {
    const todas = lista(); let n = 0;
    if (!todas.length) { vit.innerHTML = `<div class="h-nada">${ico('cartas')}<p>Todavía no hay partidas</p></div>`; return; }
    vit.innerHTML = '<div class="historial"></div>';
    const caja = vit.firstChild;
    const mas = () => { caja.insertAdjacentHTML('beforeend', todas.slice(n, n + TANDA).map(fila).join('')); n += TANDA; };
    mas();
    vit.onscroll = () => { cerrarTip(); if (n < todas.length && vit.scrollTop + vit.clientHeight > vit.scrollHeight - 400) mas(); };
    caja.onclick = e => { const b = e.target.closest('[data-h]'), h = b && todas.find(x => x.id === b.dataset.h); if (h) { Sonido.fx.tocar(); detalle(h); } };
  }

  // La fila con la seed y el toque para copiarla: en el detalle, en Ganaste y en Perdiste (Joaquín, 27 dic).
  const filaSeed = seed => seed ? `<div><span>Seed</span><button class="seed-cod" id="hCopiar" aria-label="Copiar la seed"><b translate="no">${esc(seed)}</b>${ico('copiar-t')}</button></div>` : '<div><span>Seed</span><small>Empezó antes de que hubiera seeds</small></div>';
  const conectarSeed = seed => { if (seed) $('hCopiar').onclick = () => { Sonido.fx.tocar(); copiar(seed); }; };

  function detalle(h) {
    const fav = Object.entries(h.jug).sort((a, b) => b[1] - a[1])[0];
    const dato = (l, v) => `<div><span>${l}</span><b>${v}</b></div>`;
    hoja(`<button class="ico baja-x" id="gCerrar" aria-label="Cerrar"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
      <div class="par h-det"><div>${mini('mazo', mazoDe(h), { tag: 'span' })}</div>
        <div class="guardada"><b class="h-tit h-${h.e}">${NOMBRE[h.e]}</b><span>${donde(h)}</span><span class="dif-g">${estrellas(h.dif)}</span><small translate="no">${fecha(h, true)}</small></div></div>
      <div class="resumen">${dato('Puntos en la partida', numG(h.pts))}${dato('Mejor mano', numG(h.mejor))}${dato('Mano favorita', fav ? `${Core.JUGADAS[fav[0]].nombre} <small>×${fav[1]}</small>` : '—')}${dato('Manos jugadas', num(h.manos))}
        ${h.cont ? dato('Continuar usados', h.cont) : ''}
        ${h.monos.length ? `<div><span>Monos</span><b class="monos-g">${monosDe(h).map(m => mini('mono', m, { tag: 'span' })).join('')}</b></div>` : ''}
        ${h.mals.length ? `<div><span>Maldiciones</span><b class="monos-g">${malsDe(h).map(m => mini('mal', m, { tag: 'span' })).join('')}</b></div>` : ''}
        ${filaSeed(seedDe(h))}</div>
      <div class="botones"><button class="btn main" id="compartirR">${ico('compartir')}Compartir</button></div>`, 'Partida del historial');
    $('gCerrar').onclick = () => { Sonido.fx.tocar(); cerrarHoja(); };
    conectarSeed(seedDe(h)); Compartir.conectar(h);
  }
  async function copiar(t) {
    try { await navigator.clipboard.writeText(t); }
    catch (e) {
      const c = document.createElement('textarea'); c.value = t; c.style.cssText = 'position:fixed;opacity:0'; document.body.append(c); c.select();
      const ok = document.execCommand('copy'); c.remove(); if (!ok) return;
    }
    toast('<span>Seed copiada</span>');
  }
  return { anotar, entrada, unir, pintar, filaSeed, conectarSeed, seedDe };
})();
