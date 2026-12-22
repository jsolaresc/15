/* ---------- Logros ----------
   Logros propios del juego. Se calculan con los datos guardados (stats, Colección y dificultades), así que valen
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
  // Dibujos hechos por código: abanico de cartas (el mismo de las mejoras) y estrellas de dificultad.
  const cartas = n => `<svg viewBox="0 0 100 100">${IconosClasicos.abanico(Array.from({ length: n }, () => ({ dorso: true })), { cy: 52, s: { 2: 1.15, 3: 1.05, 4: .95, 5: .88, 7: .87 }[n], abre: n > 5 ? 9.5 : undefined })}</svg>`;
  const ESTRELLAS = { 3: [[50, 32, 2.1], [28, 66, 2.1], [72, 66, 2.1]], 5: [[50, 24, 1.65], [22, 45, 1.65], [78, 45, 1.65], [32, 77, 1.65], [68, 77, 1.65]] };
  const estrellasD = n => `<svg viewBox="0 0 100 100">${ESTRELLAS[n].map(([x, y, k]) => `<path transform="translate(${x} ${y}) scale(${k}) translate(-12 -11.5)" d="M12 3l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.3 6.8 19.1l1-5.8-4.3-4.1 5.9-.8z" fill="#ffc83d" stroke="#4a2513" stroke-width="1.5" stroke-linejoin="round"/>`).join('')}</svg>`;
  // Cifras con relieve para los puntos: cada una más espectacular que la anterior
  // (1: cobre liso, 2: oro con rayos, 3: arco dorado sobre un estallido, 4: oro sobre una galaxia, 5: diamante sobre un arcoíris).
  // Son funciones porque el separador de miles cambia con el idioma y cada copia necesita sus propios ids de degradé.
  let copias = 0;
  const rayos = (n, color, r = 75) => Array.from({ length: n }, (_, i) => { const p = a => `${(50 + r * Math.cos(a)).toFixed(1)} ${(50 + r * Math.sin(a)).toFixed(1)}`, a = 2 * Math.PI * i / n; return `<path d="M50 50L${p(a)}L${p(a + Math.PI / n)}z" fill="${color}"/>`; }).join('');
  const destello = (x, y, r) => `<path d="M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}z" fill="#fffdf0"/>`;
  const CIFRAS = {
    1: { letra: 31, alto: 1.3, fondo: 3.5, cara: ['#fff0dc', '#f0b98c', '#d98450', '#f3bd90'], canto: '#7a3512', borde: '#3a1a0c', y: 63 },
    2: { letra: 25.5, alto: 1.6, fondo: 5.5, cara: ['#fffbe0', '#ffd95e', '#eda21f', '#ffe07a'], canto: '#96560f', borde: '#3a1a0c', y: 64, giro: -7,
      atras: () => rayos(12, '#ffffff8c'), adelante: () => destello(20, 27, 8) + destello(80, 79, 9) + destello(74, 21, 5) },
    3: { letra: 21.5, alto: 2.15, fondo: 8, cara: ['#fffef0', '#ffe373', '#f6a81c', '#fff0a0'], canto: '#8a3d08', borde: '#2c0f08', y: 69, giro: -5, arco: 1,
      atras: id => `<radialGradient id="${id}f"><stop stop-color="#ffb03a"/><stop offset=".55" stop-color="#d8351f"/><stop offset="1" stop-color="#7d1010"/></radialGradient><radialGradient id="${id}h"><stop stop-color="#fff6c0"/><stop offset="1" stop-color="#ffd84a" stop-opacity="0"/></radialGradient><rect width="100" height="100" fill="url(#${id}f)"/>${rayos(16, '#ffd24a8c')}<circle cx="50" cy="50" r="40" fill="url(#${id}h)"/>`,
      adelante: () => destello(27, 19, 8) + destello(52, 13, 10) + destello(80, 22, 11) + destello(24, 84, 9) + destello(50, 90, 7) + destello(77, 80, 9) },
    4: { letra: 17.7, alto: 2.75, fondo: 8, trazo: 3.7, cara: ['#fffef0', '#ffe884', '#ffae1f', '#fff3b0'], canto: '#8c2f6b', borde: '#1c0836', y: 70, giro: -5, arco: 1,
      atras: id => `<radialGradient id="${id}f"><stop stop-color="#e05cff"/><stop offset=".5" stop-color="#6a1fd0"/><stop offset="1" stop-color="#160a4a"/></radialGradient><radialGradient id="${id}h"><stop stop-color="#ffe9ff"/><stop offset=".45" stop-color="#ff8af0" stop-opacity=".75"/><stop offset="1" stop-color="#c04cff" stop-opacity="0"/></radialGradient><rect width="100" height="100" fill="url(#${id}f)"/>${rayos(20, '#ff9df05c')}<g fill="none" stroke-linecap="round" transform="rotate(-24 50 50)"><ellipse cx="50" cy="50" rx="47" ry="17" stroke="#7de8ff" stroke-width="2.4" opacity=".75"/><ellipse cx="50" cy="50" rx="40" ry="28" stroke="#ffd1fb" stroke-width="1.4" opacity=".6"/></g><circle cx="50" cy="50" r="38" fill="url(#${id}h)"/>`,
      adelante: () => destello(30, 16, 9) + destello(52, 9, 8) + destello(75, 18, 12) + destello(22, 82, 11) + destello(49, 91, 8) + destello(76, 83, 10) },
    5: { letra: 15.3, alto: 3.25, fondo: 8, trazo: 3, cara: ['#ffffff', '#c9f6ff', '#6fcdf5', '#f2fdff'], canto: '#2b5fb8', borde: '#0a1440', y: 71, giro: -5, arco: 1,
      atras: id => `<radialGradient id="${id}h"><stop stop-color="#fff"/><stop offset=".5" stop-color="#fff" stop-opacity=".7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><rect width="100" height="100" fill="#fff"/>${['#ff3d5a', '#ff8a1f', '#ffd21f', '#3ecf5a', '#22b8f0', '#4a5cf0', '#b04af0', '#ff4ab8'].map((c, i) => `<g transform="rotate(${i * 45} 50 50)"><path d="M50 50L125 50L103.1 103.1z" fill="${c}"/></g>`).join('')}${rayos(24, '#ffffff5c')}<circle cx="50" cy="50" r="43" fill="url(#${id}h)"/>`,
      adelante: () => destello(28, 15, 10) + destello(51, 8, 9) + destello(75, 14, 12) + destello(22, 85, 11) + destello(48, 92, 9) + destello(76, 86, 12) },
  };
  const cifra = (n, k) => () => {
    const c = CIFRAS[k], id = 'cf' + ++copias, letras = [...n.toLocaleString(I18N.locale, { useGrouping: 'always' })], ancho = l => /\d/.test(l) ? .64 : .3;
    const total = letras.reduce((t, l) => t + ancho(l), 0); let x = -total / 2;
    const sitios = letras.map(l => { const w = ancho(l), cx = x + w / 2, u = cx / (total / 2); x += w; return { l, x: cx * c.letra, s: c.arco ? 1.18 - .3 * u * u : 1, y: c.arco ? 5 * u * u - 2.5 : 0 }; });
    const capa = (dy, extra) => `<g transform="translate(0 ${dy})" ${extra}>${sitios.map(p => `<text transform="translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) scale(1 ${(c.alto * p.s).toFixed(3)})">${p.l}</text>`).join('')}</g>`;
    const pasos = Math.ceil(c.fondo / .8);
    return `<svg viewBox="0 0 100 100"><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${c.cara.map((col, i) => `<stop offset="${[.2, .5, .52, .85][i]}" stop-color="${col}"/>`).join('')}</linearGradient>${c.atras ? c.atras(id) : ''}
      <g transform="translate(50 ${c.y - c.fondo / 2}) rotate(${c.giro || 0})" text-anchor="middle" font-size="${c.letra}" font-weight="900" stroke-linejoin="round" style="font-family:var(--num)">
      ${capa(c.fondo, `fill="${c.borde}" stroke="${c.borde}" stroke-width="${c.trazo || 4.4}"`)}${capa(0, `fill="${c.borde}" stroke="${c.borde}" stroke-width="${c.trazo || 4.4}"`)}
      ${Array.from({ length: pasos }, (_, i) => capa((c.fondo * (1 - i / pasos)).toFixed(2), `fill="${c.canto}" stroke="${c.canto}" stroke-width="1.2"`)).join('')}
      ${capa(0, `fill="url(#${id})" stroke="${c.cara[0]}" stroke-width=".7"`)}</g>${c.adelante ? c.adelante() : ''}</svg>`;
  };
  // fig: imagen de figuras/ · dib: dibujo por código · llena: la imagen ya viene compuesta para todo el círculo · vuelta: patas para arriba.
  const LISTA = [
    // Los de "todos" crecen cuando se suman Monos, Maldiciones o mazos: en Play van sin barra, porque los pasos quedan fijos al publicar.
    // Puntos en una sola mano
    { id: 'puntos4', nombre: 'Cuatro cifras', desc: 'Hacé 1.000 puntos en una sola mano', dib: cifra(1000, 1), pts: 10, meta: 1000, val: () => stats.mejorMano },
    { id: 'puntos5', nombre: 'Cinco cifras', desc: 'Hacé 10.000 puntos en una sola mano', dib: cifra(10000, 2), pts: 25, meta: 10000, val: () => stats.mejorMano },
    { id: 'puntos6', nombre: 'Seis cifras', desc: 'Hacé 100.000 puntos en una sola mano', dib: cifra(100000, 3), pts: 75, meta: 100000, val: () => stats.mejorMano },
    { id: 'puntos7', nombre: 'Siete cifras', desc: 'Hacé 1.000.000 puntos en una sola mano', dib: cifra(1000000, 4), pts: 75, meta: 1000000, val: () => stats.mejorMano },
    { id: 'puntos8', nombre: 'Ocho cifras', desc: 'Hacé 10.000.000 puntos en una sola mano', dib: cifra(10000000, 5), pts: 75, meta: 10000000, val: () => stats.mejorMano },
    // Manos jugadas
    { id: 'manos500', nombre: 'Mano limpia', desc: 'Jugá 500 manos', fig: 'logro-manolimpia', llena: true, pts: 15, meta: 500, pasos: true, val: () => stats.manos },
    { id: 'manos5000', nombre: 'Mano pesada', desc: 'Jugá 5.000 manos', fig: 'logro-manopesada', llena: true, pts: 75, meta: 5000, pasos: true, val: () => stats.manos },
    // Tipos de mano
    { id: 'parejas500', nombre: 'Pareja estable', desc: 'Jugá 500 Parejas', dib: cartas(2), pts: 25, meta: 500, pasos: true, val: () => jug('pareja') },
    { id: 'ternas500', nombre: 'No hay dos sin tres', desc: 'Jugá 500 Ternas', dib: cartas(3), pts: 25, meta: 500, pasos: true, val: () => jug('terna') },
    { id: 'cuaternas500', nombre: 'Cuarteto afinado', desc: 'Jugá 500 Cuaternas', dib: cartas(4), pts: 25, meta: 500, pasos: true, val: () => jug('cuaterna') },
    { id: 'escobas100', nombre: 'Escoba nueva', desc: 'Jugá 100 Escobas', dib: cartas(5), pts: 25, meta: 100, pasos: true, val: () => jug('escoba') },
    { id: 'escobas1000', nombre: 'Escoba de oro', desc: 'Jugá 1.000 Escobas', dib: cartas(5), pts: 75, meta: 1000, pasos: true, val: () => jug('escoba') },
    { id: 'escoba7', nombre: 'Escoba de siete', desc: 'Hacé una Escoba de 7 cartas', dib: cartas(7), pts: 30, meta: 1, val: () => +!!stats.escoba7 },
    // Monedas
    { id: 'monedas', nombre: 'Chanchito', desc: 'Ganá 500 monedas entre todas tus partidas', fig: 'logro-chanchito', llena: true, pts: 15, meta: 500, pasos: true, val: () => stats.monedas },
    { id: 'monedas1000', nombre: 'Bajo el colchón', desc: 'Ganá 1.000 monedas entre todas tus partidas', fig: 'logro-colchon', llena: true, pts: 25, meta: 1000, pasos: true, val: () => stats.monedas },
    { id: 'monedas10000', nombre: 'Caja fuerte', desc: 'Ganá 10.000 monedas entre todas tus partidas', fig: 'logro-caja', llena: true, pts: 75, meta: 10000, pasos: true, val: () => stats.monedas },
    // Monos
    { id: 'monos20', nombre: 'Junta de Monos', desc: 'Conseguí 20 Monos distintos', fig: 'logro-junta', llena: true, pts: 25, meta: 20, pasos: true, val: () => col.monos.length },
    { id: 'monosTodos', nombre: 'Rey de los Monos', desc: 'Conseguí todos los Monos', fig: 'gen-monorey', pts: 75, meta: Core.MONOS.length, val: () => col.monos.length },
    { id: 'mismo50', nombre: 'Amor de Mono', desc: 'Comprá 50 veces el mismo Mono', fig: 'logro-amor', llena: true, pts: 75, meta: 50, pasos: true, val: () => Math.max(0, ...Object.values(stats.monos || {})) },
    { id: 'compra1000', nombre: 'Granja de Monos', desc: 'Comprá 1.000 Monos', fig: 'gen-mono', pts: 75, meta: 1000, pasos: true, val: () => Object.values(stats.monos || {}).reduce((a, b) => a + b, 0) },
    // Jefes
    { id: 'jefes100', nombre: 'Cazajefes', desc: 'Vencé a 100 Jefes', fig: 'logro-cazajefes', llena: true, pts: 25, meta: 100, pasos: true, val: () => stats.jefes },
    { id: 'jefes1000', nombre: 'Terror de los Jefes', desc: 'Vencé a 1.000 Jefes', fig: 'logro-terror', llena: true, pts: 75, meta: 1000, pasos: true, val: () => stats.jefes },
    // Maldiciones
    { id: 'limpia10', nombre: 'Limpieza general', desc: 'Quitá 10 Maldiciones', fig: 'obj-limpieza', pts: 15, meta: 10, pasos: true, val: () => stats.limpiadas },
    { id: 'limpia100', nombre: 'Rompemaldiciones', desc: 'Quitá 100 Maldiciones', fig: 'logro-jeferoto', llena: true, pts: 75, meta: 100, pasos: true, val: () => stats.limpiadas },
    { id: 'maldiciones', nombre: 'Todas atrapadas', desc: 'Encontrá todas las Maldiciones', fig: 'logro-trampa', llena: true, pts: 50, meta: Core.MALDICIONES.length, val: () => col.maldiciones.length },
    // Partidas
    { id: 'gana1', nombre: 'Primera victoria', desc: 'Ganá una partida', fig: 'mono-rey', pts: 40, meta: 1, val: () => stats.ganadas },
    { id: 'gana10', nombre: 'De taquito', desc: 'Ganá 10 partidas', fig: 'logro-taquito', llena: true, pts: 50, meta: 10, pasos: true, val: () => stats.ganadas },
    { id: 'racha3', nombre: 'En racha', desc: 'Ganá 3 partidas seguidas', fig: 'logro-pasos', llena: true, pts: 50, meta: 3, val: () => stats.mejorRacha },
    { id: 'nivel10', nombre: 'Más allá', desc: 'Llegá al Nivel 10 en el Modo Infinito', fig: 'logro-ouija', llena: true, pts: 75, meta: 10, val: () => stats.plazaMax },
    // Dificultad
    { id: 'dif3', nombre: 'Tres estrellas', desc: 'Ganá una partida con 3 estrellas de dificultad', dib: estrellasD(3), pts: 50, meta: 3, val: mejorDif },
    { id: 'dif5', nombre: 'Cinco estrellas', desc: 'Ganá una partida con 5 estrellas de dificultad', dib: estrellasD(5), pts: 75, meta: 5, val: mejorDif },
    // Mazos
    { id: 'mazos', nombre: 'Todos los mazos', desc: 'Ganá una partida con todos los mazos', fig: 'logro-cascada', llena: true, pts: 75, meta: Core.MAZOS.length, val: () => Core.MAZOS.filter(m => difGanada(m.id) > 0).length },
    { id: 'unPalo', nombre: 'De tal palo', desc: 'Tené todas las cartas del mazo del mismo palo', fig: 'logro-palo', llena: true, pts: 75, meta: 1, val: () => +!!stats.unPalo },
    { id: 'negro', nombre: 'Al revés', desc: 'Ganá una partida con el Mazo negro', fig: 'logro-q', llena: true, vuelta: true, secreto: true, pts: 40, meta: 1, val: () => +(difGanada('negro') > 0) },
    { id: 'quinze', nombre: 'Quinze', desc: 'Ganá una partida con el Mazo Quinze', fig: 'logro-q', llena: true, secreto: true, pts: 75, meta: 1, val: () => +(difGanada('quinze') > 0) },
    // Todo
    { id: 'platino', nombre: 'Platino', desc: 'Conseguí todos los demás logros', fig: 'logro-platino', llena: true, secreto: true, pts: 150, meta: 0, val: () => LISTA.filter(l => l.id !== 'platino' && (tiene(l) || cumplido(l))).length },
  ];
  LISTA.at(-1).meta = LISTA.length - 1; // Platino: todos los demás
  // IDs que da Play Console al cargar los logros (id nuestro -> id de Play). Vacío = la app no usa Play Juegos.
  const PLAY = {
    puntos4: 'CgkIkpje4r8HEAIQIQ', // Four Figures
    puntos5: 'CgkIkpje4r8HEAIQBA', // Five Figures
    puntos6: 'CgkIkpje4r8HEAIQDA', // Six Figures
    puntos7: 'CgkIkpje4r8HEAIQJg', // Seven Figures
    puntos8: 'CgkIkpje4r8HEAIQJQ', // Eight Figures
    manos500: 'CgkIkpje4r8HEAIQDw', // Clean Hands
    manos5000: 'CgkIkpje4r8HEAIQCw', // Heavy Hand
    parejas500: 'CgkIkpje4r8HEAIQGg', // Going Steady
    ternas500: 'CgkIkpje4r8HEAIQIw', // Third Time's the Charm
    cuaternas500: 'CgkIkpje4r8HEAIQGQ', // Fab Four
    escobas100: 'CgkIkpje4r8HEAIQDQ', // New Broom
    escobas1000: 'CgkIkpje4r8HEAIQIg', // Golden Broom
    escoba7: 'CgkIkpje4r8HEAIQGw', // Sweep of Seven
    monedas: 'CgkIkpje4r8HEAIQAw', // Piggy Bank
    monedas1000: 'CgkIkpje4r8HEAIQHA', // Under the Mattress
    monedas10000: 'CgkIkpje4r8HEAIQJA', // Vault
    monos20: 'CgkIkpje4r8HEAIQBQ', // Mono Gathering
    monosTodos: 'CgkIkpje4r8HEAIQCg', // King of the Monos
    mismo50: 'CgkIkpje4r8HEAIQIA', // Mono Love
    compra1000: 'CgkIkpje4r8HEAIQEw', // Mono Farm
    jefes100: 'CgkIkpje4r8HEAIQFQ', // Boss Hunter
    jefes1000: 'CgkIkpje4r8HEAIQFg', // Terror of the Bosses
    limpia10: 'CgkIkpje4r8HEAIQEA', // Spring Cleaning
    limpia100: 'CgkIkpje4r8HEAIQBw', // Curse Breaker
    maldiciones: 'CgkIkpje4r8HEAIQHQ', // All Trapped
    gana1: 'CgkIkpje4r8HEAIQFw', // First Win
    gana10: 'CgkIkpje4r8HEAIQHg', // Piece of Cake
    racha3: 'CgkIkpje4r8HEAIQGA', // On a Roll
    nivel10: 'CgkIkpje4r8HEAIQCA', // Beyond
    dif3: 'CgkIkpje4r8HEAIQHw', // Three Stars
    dif5: 'CgkIkpje4r8HEAIQEQ', // Five Stars
    mazos: 'CgkIkpje4r8HEAIQEg', // Every Deck
    unPalo: 'CgkIkpje4r8HEAIQFA', // Well Suited
    negro: 'CgkIkpje4r8HEAIQBg', // Upside Down
    quinze: 'CgkIkpje4r8HEAIQCQ', // Quinze
    platino: 'CgkIkpje4r8HEAIQDg', // Platinum
  };

  const lleva = l => Math.min(l.meta, l.val() || 0);
  const cumplido = l => lleva(l) >= l.meta;
  let ganados = cargar('logros', null), nuevosL = cargar('logrosNuevos', []), avisoLibre = 0;
  const fechas = cargar('logrosFechas', {}); // id -> cuándo se consiguió
  const tiene = l => PRUEBA || (ganados || []).includes(l.id);
  const nivel = l => l.id === 'platino' ? 'platino' : l.pts >= 75 ? 'oro' : l.pts >= 25 ? 'plata' : 'bronce';
  const medalla = l => `<span class="medalla m-${nivel(l)}${l.llena || l.dib ? ' llena' : ''}${l.vuelta ? ' vuelta' : ''}" aria-hidden="true">${(typeof l.dib === 'function' ? l.dib() : l.dib) || `<img src="${FIGURAS[l.fig]}" alt="" draggable="false">`}</span>`;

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
      if (!primera) { recien.forEach(l => { fechas[l.id] = Date.now(); }); guardar('logrosFechas', fechas); }
      // La primera vez se reconocen todos los de antes sin llenar la pantalla de avisos (queda el punto dorado).
      if (!primera) {
        const ahora = Date.now(); avisoLibre = Math.max(avisoLibre, ahora + (espera ? espera * 1800 : $('toast').classList.contains('ver') ? 1800 : 0));
        recien.forEach(l => { setTimeout(() => { Sonido.fx.brillo(); toast(medalla(l) + `<span class="t-logro"><small>Logro</small><b>${esc(l.nombre)}</b></span>`); }, avisoLibre - ahora); avisoLibre += 2000; });
      }
    }
    // Los que se ganaron antes de que el juego guardara la fecha (solo los probadores de diciembre de 2026) llevan el día en que se
    // sumaron los logros. A un jugador nuevo no le pasa: arranca sin logros y cada uno guarda su fecha al conseguirlo.
    const sinFecha = ganados.filter(id => !fechas[id]);
    if (sinFecha.length) { sinFecha.forEach(id => { fechas[id] = +new Date(2026, 11, 21, 12); }); guardar('logrosFechas', fechas); }
    mandar();
  }
  const vistos = () => { nuevosL = []; guardar('logrosNuevos', nuevosL); marcarNuevos(); };
  function borrar() { ganados = []; guardar('logros', ganados); for (const id in fechas) delete fechas[id]; guardar('logrosFechas', fechas); vistos(); }

  // "22 dic 2026", sin los "de" ni los puntos que agregan algunos idiomas.
  const fecha = t => new Date(t).toLocaleDateString(I18N.locale, { day: 'numeric', month: 'short', year: 'numeric' }).replace(/ de /g, ' ').replace(/\./g, '');
  // Debajo de la descripción de los conseguidos (donde los demás llevan la barra): fecha, con un punto si todavía no se había visto.
  // "Conseguido" solo aparece en ?prueba, donde están todos desbloqueados sin haberlos ganado.
  const cuando = (l, nuevo) => `<div class="cuando">${nuevo ? '<i class="nuevo-dot" role="img" aria-label="Nuevo"></i>' : ''}${fechas[l.id] ? `<time translate="no">${fecha(fechas[l.id])}</time>` : 'Conseguido'}</div>`;

  // Avance junto a la barra: desde un millón, abreviado y sin redondear para arriba (9,9 M / 10 M), para que quede lugar para la barra.
  const corto = n => numG(n < 1e6 ? n : Math.floor(n / 1e5) * 1e5, 1e6);

  // Pestaña de Colección.
  function html() {
    const recientes = new Set(nuevosL);
    return `<div class="logros">${Play ? `<button class="btn" id="verPlay">${ico('trofeo')}Ver en Google Play</button>` : ''}<p class="aviso-logros">Los logros solo están disponibles en partidas sin Continuar.</p>${LISTA.map(l => {
      const ok = tiene(l), v = lleva(l);
      if (l.secreto && !ok) return `<div class="logro" aria-label="Logro secreto">${TAPADA}<div><b>???</b><span>Logro secreto</span></div></div>`;
      return `<div class="logro${ok ? ' ok' : ''}">${medalla(l)}<div><b>${esc(l.nombre)}</b><span>${esc(l.desc)}</span>
        ${!ok && l.meta > 1 ? `<div class="avance"><i><u style="width:${100 * v / l.meta}%"></u></i><small translate="no">${corto(v)} / ${corto(l.meta)}</small></div>` : ''}${ok ? cuando(l, recientes.has(l.id)) : ''}</div>${ok ? '<svg class="i tilde" viewBox="0 0 24 24" aria-label="Conseguido"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' : ''}</div>`;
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
