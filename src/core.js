// Núcleo de reglas de "15" v2 (sin mesa). Se usa en el navegador y en la simulación con Node.
(function (root) {
  const PALOS = ['oros', 'copas', 'espadas', 'bastos'];
  const FIGURA = { 8: 'Sota', 9: 'Caballo', 10: 'Rey' };
  const MANO = 7, CAPTURAS = 5, DESCARTES = 3, MAX_DESCARTE = 3;

  const JUGADAS = {
    pareja:   { nombre: 'Pareja',   cartas: '2',  fichas: 10, mult: 1, upF: 10, upM: 1 },
    terna:    { nombre: 'Terna',    cartas: '3',  fichas: 20, mult: 2, upF: 15, upM: 1 },
    cuaterna: { nombre: 'Cuaterna', cartas: '4',  fichas: 35, mult: 3, upF: 20, upM: 2 },
    escoba:   { nombre: 'Escoba',   cartas: '5+', fichas: 50, mult: 5, upF: 25, upM: 2 },
  };
  const BONO_PALO = { fichas: 10, mult: 1 };
  // Mazo negro: la tabla al revés, menos cartas paga más.
  const INVERTIDAS = {
    pareja:   { fichas: 20, mult: 3, upF: 20, upM: 2 },
    terna:    { fichas: 15, mult: 2, upF: 15, upM: 1 },
    cuaterna: { fichas: 10, mult: 1, upF: 10, upM: 1 },
    escoba:   { fichas: 5,  mult: 1, upF: 10, upM: 1 },
  };
  // Base de una jugada en esta partida, con sus niveles.
  function base(run, tipo) {
    const J = JUGADAS[tipo], B = run && run.invertido ? INVERTIDAS[tipo] : J, lvl = run ? run.niveles[tipo] - 1 : 0;
    return { fichas: B.fichas + B.upF * lvl, mult: B.mult + B.upM * lvl, upF: B.upF, upM: B.upM, lvl };
  }

  // Objetivo base de la ronda de Tanteo por plaza. Envite x1,5 y Jefe x2.
  const BASES = [300, 700, 1600, 3600, 8000, 18000];
  const MULT_RONDA = [1, 1.5, 2];
  const NOMBRE_RONDA = ['Tanteo', 'Envite', 'Jefe'];
  const PREMIO_RONDA = [3, 4, 5];

  const MONOS = [
    { id: 'barrendero', nombre: 'El Barrendero', rareza: 'Común', precio: 4, desc: '+4 mult en cada Escoba' },
    { id: 'contable', nombre: 'El Contable', rareza: 'Común', precio: 4, desc: '+3 fichas por cada carta jugada' },
    { id: 'monaguillo', nombre: 'El Monaguillo', rareza: 'Común', precio: 5, desc: 'Cada copa jugada da +2 mult' },
    { id: 'usurero', nombre: 'El Usurero', rareza: 'Común', precio: 4, desc: '+1 moneda por cada oro jugado' },
    { id: 'descartadora', nombre: 'La Descartadora', rareza: 'Poco común', precio: 6, desc: '+1 Descarte por ronda; cada Descarte da +10 fichas a la próxima mano' },
    { id: 'manollena', nombre: 'La Mano Llena', rareza: 'Poco común', precio: 6, desc: '+1 mult por cada carta que te quede en la mano al jugar' },
    { id: 'equilibrista', nombre: 'El Equilibrista', rareza: 'Poco común', precio: 7, desc: 'x3 mult si la mano jugada tiene una carta de cada palo' },
    { id: 'abuelo', nombre: 'El Abuelo', rareza: 'Poco común', precio: 6, desc: 'Cada punto de recuento vale +1 en vez de +0,5' },
    { id: 'patron', nombre: 'El Patrón', rareza: 'Común', precio: 4, desc: '+15 fichas por cada figura jugada (sota, caballo o rey)' },
    { id: 'caballerizo', nombre: 'El Caballerizo', rareza: 'Poco común', precio: 6, desc: '+4 mult por cada figura jugada' },
    { id: 'gloton', nombre: 'El Glotón', rareza: 'Raro', precio: 8, desc: '+1 mult permanente cada vez que hacés una Escoba', escala: true },
    { id: 'sietebello', nombre: 'El Siete Bello', rareza: 'Raro', precio: 8, desc: 'El 7 de oros da x2 mult y cuenta como dos sietes' },
    { id: 'dona', nombre: 'La Doña', rareza: 'Raro', precio: 8, desc: 'x3 mult si la mano es una Pareja' },
    { id: 'margen', nombre: 'El Del Margen', rareza: 'Legendario', precio: 10, desc: 'Las manos también valen si suman 14 o 16' },
  ];

  const MALDICIONES = [
    { id: 'cura', nombre: 'El Cura', desc: 'Los oros no dan fichas' },
    { id: 'suegra', nombre: 'La Suegra', desc: 'No se puede descartar' },
    { id: 'alguacil', nombre: 'El Alguacil', desc: 'Prohibidas las Escobas (manos de 5 o más cartas)' },
    { id: 'sacristan', nombre: 'El Sacristán', desc: 'Prohibidas las Parejas' },
    { id: 'prestamista', nombre: 'El Prestamista', desc: 'Cada mano jugada cuesta 1 moneda; sin plata no se juega' },
    { id: 'niebla', nombre: 'La Niebla', desc: 'Dos cartas de tu mano están boca abajo hasta que las uses' },
    { id: 'malojo', nombre: 'Mal de Ojo', desc: '-1 carta en la mano' },
    { id: 'mojada', nombre: 'Carta Mojada', desc: 'Los sietes no se pueden jugar' },
    { id: 'inflacion', nombre: 'La Inflación', desc: 'Las manos tienen que sumar 20 en vez de 15' },
  ];

  function rng(seed) { // mulberry32; estado() permite guardar la partida y seguirla igual
    let a = seed >>> 0;
    const f = function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    f.estado = () => a >>> 0;
    return f;
  }
  function shuffle(arr, rand) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  function barajaInicial() {
    const cartas = [];
    let id = 0;
    for (const palo of PALOS) for (let v = 1; v <= 10; v++) cartas.push({ id: id++, palo, valor: v, mejora: null });
    return cartas;
  }

  // Mazos iniciales: se desbloquean en orden ganando una partida con el anterior.
  const MAZOS = [
    { id: 'rojo', nombre: 'Mazo rojo', desc: 'El mazo normal, sin ventajas ni desventajas', color: '#9e2a22' },
    { id: 'azul', nombre: 'Mazo azul', desc: '+1 Descarte por ronda', color: '#1f4f8f', descartes: 1 },
    { id: 'verde', nombre: 'Mazo verde', desc: '+1 carta en la mano', color: '#2f6b35', mano: 1 },
    { id: 'amarillo', nombre: 'Mazo amarillo', desc: 'Ganás la mitad de monedas al cobrar cada ronda', color: '#c99a1c', mitad: true },
    { id: 'negro', nombre: 'Mazo negro', desc: 'Jugadas al revés: cuantas menos cartas, más puntos', color: '#1b1b1b', invertido: true },
  ];

  function nuevaPartida(seed, mazoId) {
    const mazo = MAZOS.find(m => m.id === mazoId) || MAZOS[0];
    const rand = rng(seed || Date.now());
    return {
      rand, plaza: 1, ronda: 0, plata: 4, baraja: barajaInicial(),
      monos: [], huecos: 5, maldiciones: [], niveles: { pareja: 1, terna: 1, cuaterna: 1, escoba: 1 },
      vales: { capturas: 0, descartes: mazo.descartes || 0, mano: mazo.mano || 0 }, glotonMult: 0, caciques: [],
      mazo: mazo.id, factor: mazo.factor || 1, mitad: !!mazo.mitad, invertido: !!mazo.invertido,
    };
  }

  function caciqueDePlaza(run, plaza) {
    while (run.caciques.length < plaza) run.caciques.push(MALDICIONES[Math.floor(run.rand() * MALDICIONES.length)].id);
    return run.caciques[plaza - 1];
  }

  function objetivo(plaza, ronda, factor = 1) {
    const base = plaza <= BASES.length ? BASES[plaza - 1] : BASES[BASES.length - 1] * Math.pow(2.5, plaza - BASES.length);
    return Math.round(base * MULT_RONDA[ronda] * factor / 10) * 10;
  }

  const tiene = (run, id) => run.monos.some(c => c.id === id);
  const maldito = (run, id) => run.maldiciones.includes(id);

  function empezarRonda(run) {
    if (run.ronda === 2) {
      const m = caciqueDePlaza(run, run.plaza);
      if (!run.maldiciones.includes(m)) run.maldiciones.push(m);
    }
    const r = {
      objetivo: objetivo(run.plaza, run.ronda, run.factor), puntos: 0,
      mazo: shuffle(run.baraja, run.rand), mano: [], capturadas: [],
      capturas: CAPTURAS + run.vales.capturas,
      descartes: maldito(run, 'suegra') ? 0 : DESCARTES + run.vales.descartes + (tiene(run, 'descartadora') ? 1 : 0),
      tamMano: MANO + run.vales.mano - (maldito(run, 'malojo') ? 1 : 0),
      escobas: 0, bonoDescarte: 0, ocultas: new Set(), log: [], estado: 'jugando',
    };
    reponer(r);
    if (maldito(run, 'niebla')) r.mano.slice(0, 2).forEach(c => r.ocultas.add(c.id));
    run.r = r;
    return r;
  }

  function reponer(r) {
    while (r.mano.length < r.tamMano && r.mazo.length) r.mano.push(r.mazo.shift());
  }

  function recuento(run, cartas, escobas) {
    const mojada = maldito(run, 'mojada');
    const sietes = cartas.filter(c => c.valor === 7).length + (tiene(run, 'sietebello') && cartas.some(c => c.valor === 7 && c.palo === 'oros') ? 1 : 0);
    const figuras = cartas.filter(c => c.valor >= 8).length;
    const puntos = { sietes: !mojada && sietes >= 3, cartas: cartas.length >= 15, escobas: escobas >= 1, figuras: figuras >= 3 };
    const n = Object.values(puntos).filter(Boolean).length;
    return { puntos, n, mult: 1 + n * (tiene(run, 'abuelo') ? 1 : 0.5) };
  }

  const tipoJugada = n => n <= 2 ? 'pareja' : n === 3 ? 'terna' : n === 4 ? 'cuaterna' : 'escoba';
  // Cuánto tiene que sumar una mano: 15, o 20 con La Inflación.
  const meta = run => maldito(run, 'inflacion') ? 20 : 15;
  const sumaValida = (run, s) => s === meta(run) || (tiene(run, 'margen') && Math.abs(s - meta(run)) === 1);
  const suma = cartas => cartas.reduce((a, c) => a + c.valor, 0);

  // Valida una captura de cartas de la mano. Devuelve motivo de error o null.
  function errorCaptura(run, r, cartas) {
    if (cartas.length < 2) return 'Elegí al menos dos cartas';
    if (r.capturas <= 0) return 'No te quedan manos';
    const s = suma(cartas);
    if (!sumaValida(run, s)) return `Suma ${s}, tiene que ser ${meta(run)}`;
    if (maldito(run, 'sacristan') && cartas.length === 2) return 'El Sacristán prohíbe las Parejas';
    if (maldito(run, 'alguacil') && cartas.length >= 5) return 'El Alguacil prohíbe las Escobas';
    if (maldito(run, 'mojada') && cartas.some(c => c.valor === 7)) return 'Carta Mojada: los sietes no se pueden jugar';
    if (maldito(run, 'prestamista') && run.plata < 1) return 'El Prestamista: no tenés plata para jugar';
    return null;
  }

  // Calcula el puntaje de una captura sin aplicarla. "pasos" detalla la cuenta para animarla.
  function puntuar(run, r, cartas) {
    const tipo = tipoJugada(cartas.length);
    const J = JUGADAS[tipo], b = base(run, tipo), lvl = b.lvl;
    let fichas = b.fichas, mult = b.mult;
    const detalle = [], pasos = [{ k: 'jugada', txt: `${J.nombre}${lvl ? ' nivel ' + (lvl + 1) : ''}`, f: fichas, m: mult }];
    const suma = (k, extra) => { pasos.push({ k, ...extra }); if (extra.f) fichas += extra.f; if (extra.m) mult += extra.m; if (extra.x) mult *= extra.x; };
    for (const c of cartas) {
      suma('carta', { id: c.id, f: (maldito(run, 'cura') && c.palo === 'oros') ? 0 : c.valor });
      if (c.mejora === 'bordada') suma('carta', { id: c.id, f: 30, txt: 'Bordada' });
      if (c.mejora === 'marcada') suma('carta', { id: c.id, m: 4, txt: 'Marcada' });
    }
    if (tiene(run, 'contable')) suma('mono', { id: 'contable', f: 3 * cartas.length });
    if (r.bonoDescarte) suma('mono', { id: 'descartadora', f: r.bonoDescarte });
    if (cartas.every(c => c.palo === cartas[0].palo)) { suma('bono', { txt: 'Mismo palo', f: BONO_PALO.fichas, m: BONO_PALO.mult }); detalle.push('Mismo palo'); }
    const figuras = cartas.filter(c => c.valor >= 8).length;
    if (figuras && tiene(run, 'patron')) suma('mono', { id: 'patron', f: 15 * figuras });
    if (figuras && tiene(run, 'caballerizo')) suma('mono', { id: 'caballerizo', m: 4 * figuras });
    if (tiene(run, 'monaguillo')) { const n = cartas.filter(c => c.palo === 'copas').length; if (n) suma('mono', { id: 'monaguillo', m: 2 * n }); }
    if (tiene(run, 'manollena')) { const n = r.mano.length - cartas.length; if (n) suma('mono', { id: 'manollena', m: n }); }
    if (tipo === 'escoba' && tiene(run, 'barrendero')) suma('mono', { id: 'barrendero', m: 4 });
    if (run.glotonMult) suma('mono', { id: 'gloton', m: run.glotonMult });
    if (tiene(run, 'equilibrista') && new Set(cartas.map(c => c.palo)).size === 4) suma('mono', { id: 'equilibrista', x: 3 });
    if (tiene(run, 'sietebello') && cartas.some(c => c.valor === 7 && c.palo === 'oros')) suma('mono', { id: 'sietebello', x: 2 });
    if (tipo === 'pareja' && tiene(run, 'dona')) suma('mono', { id: 'dona', x: 3 });
    const rec = recuento(run, r.capturadas.concat(cartas), r.escobas + (tipo === 'escoba' ? 1 : 0));
    const total = Math.round(fichas * mult * rec.mult);
    return { tipo, nombre: J.nombre, fichas, mult, recMult: rec.mult, total, detalle, pasos };
  }

  function capturar(run, r, cartas) {
    const err = errorCaptura(run, r, cartas);
    if (err) return { error: err };
    const p = puntuar(run, r, cartas);
    const ids = new Set(cartas.map(c => c.id));
    r.mano = r.mano.filter(c => !ids.has(c.id));
    cartas.forEach(c => r.ocultas.delete(c.id));
    r.capturadas.push(...cartas);
    r.capturas--; r.bonoDescarte = 0; r.puntos += p.total;
    if (p.tipo === 'escoba') r.escobas++;
    if (maldito(run, 'prestamista')) run.plata -= 1;
    if (tiene(run, 'usurero')) run.plata += cartas.filter(c => c.palo === 'oros').length;
    cartas.forEach(c => { if (c.mejora === 'dorada') run.plata += 2; });
    if (p.tipo === 'escoba' && tiene(run, 'gloton')) run.glotonMult += 1;
    r.log.unshift(`${p.nombre}${p.detalle.length ? ' + ' + p.detalle.join(' + ') : ''}: ${p.fichas} x ${p.mult}${p.recMult > 1 ? ' x ' + String(p.recMult).replace('.', ',') : ''} = ${p.total}`);
    reponer(r);
    evaluar(run, r);
    return { ok: true, p };
  }

  // Jugar con cartas boca abajo (La Niebla): si la mano vale, puntúa normal;
  // si no, las cartas se pierden como un descarte, sin puntos, y se gasta la Mano.
  function jugarCiega(run, r, cartas) {
    if (cartas.length < 2 || r.capturas <= 0) return { error: 'No se puede jugar' };
    if (!errorCaptura(run, r, cartas)) return capturar(run, r, cartas);
    const ids = new Set(cartas.map(c => c.id));
    r.mano = r.mano.filter(c => !ids.has(c.id));
    cartas.forEach(c => r.ocultas.delete(c.id));
    r.capturas--;
    r.log.unshift(`Mano a ciegas: suma ${suma(cartas)}, no vale`);
    reponer(r);
    evaluar(run, r);
    return { ok: true, fallida: true, suma: suma(cartas) };
  }

  function descartar(run, r, cartas) {
    if (r.descartes <= 0) return { error: 'No te quedan Descartes' };
    if (!cartas.length || cartas.length > MAX_DESCARTE) return { error: `Descartá de 1 a ${MAX_DESCARTE} cartas` };
    const ids = new Set(cartas.map(c => c.id));
    r.mano = r.mano.filter(c => !ids.has(c.id));
    cartas.forEach(c => r.ocultas.delete(c.id));
    r.descartes--;
    if (tiene(run, 'descartadora')) r.bonoDescarte += 10;
    r.log.unshift(`Descartaste ${cartas.length} carta${cartas.length > 1 ? 's' : ''}`);
    reponer(r);
    evaluar(run, r);
    return { ok: true };
  }

  // Todas las capturas posibles con la mano actual (para el bot y para detectar el fin de ronda).
  function opciones(run, r) {
    const res = [], n = r.mano.length;
    for (let mask = 1; mask < (1 << n); mask++) {
      const sel = [];
      for (let i = 0; i < n; i++) if (mask & (1 << i)) sel.push(r.mano[i]);
      if (sel.length >= 2 && !errorCaptura(run, r, sel)) res.push(sel);
    }
    return res;
  }

  function evaluar(run, r) {
    if (r.puntos >= r.objetivo) { r.estado = 'ganada'; return; }
    if (r.capturas <= 0) { r.estado = 'perdida'; r.motivo = 'Te quedaste sin manos'; return; }
    const puedeDescartar = r.descartes > 0 && r.mano.length > 0 && r.mazo.length > 0;
    if (!puedeDescartar && opciones(run, r).length === 0) { r.estado = 'perdida'; r.motivo = 'No hay manos posibles ni Descartes'; }
  }

  // Devuelve el detalle del cobro para mostrarlo paso a paso.
  function cobrar(run, r) {
    const partes = [
      { txt: `Premio de la ronda (${NOMBRE_RONDA[run.ronda]})`, n: PREMIO_RONDA[run.ronda] },
      { txt: `Manos sin jugar (${r.capturas} x 1)`, n: r.capturas },
      { txt: 'Interés: 1 por cada 5 ahorradas, hasta 5', n: Math.min(5, Math.floor(run.plata / 5)) },
    ];
    let premio = partes.reduce((a, p) => a + p.n, 0);
    if (run.mitad) { const m = Math.ceil(premio / 2); partes.push({ txt: 'Mazo amarillo: la mitad', n: m - premio }); premio = m; }
    run.plata += premio;
    return { premio, partes };
  }

  function avanzar(run) {
    run.ronda++;
    if (run.ronda > 2) { run.ronda = 0; run.plaza++; }
  }

  function nombreCarta(c) {
    return `${FIGURA[c.valor] ? FIGURA[c.valor] + ' (' + c.valor + ')' : c.valor} de ${c.palo}`;
  }

  // Promesa: el premio por saltar una ronda de Tanteo o Envite.
  function promesa(run) {
    const pool = [
      { id: 'bolsa', nombre: 'Bolsa de monedas', desc: 'Ganás 8 monedas' },
    ];
    const jug = shuffle(Object.keys(JUGADAS), run.rand)[0];
    pool.push({ id: 'refran', jugada: jug, nombre: 'Refrán regalado', desc: `Sube un nivel la ${JUGADAS[jug].nombre} (+${base(run, jug).upF} fichas, +${base(run, jug).upM} mult)` });
    const libres = MONOS.filter(m => !tiene(run, m.id) && (m.rareza === 'Común' || m.rareza === 'Poco común'));
    if (libres.length && run.monos.length < run.huecos) { const m = shuffle(libres, run.rand)[0]; pool.push({ id: 'mono', mono: m, nombre: `Mono de regalo: ${m.nombre}`, desc: m.desc }); }
    if (run.maldiciones.length) pool.push({ id: 'limpieza', nombre: 'Estampa de limpieza', desc: 'Quita tu Maldición más vieja' });
    pool.push({ id: 'vale', nombre: 'Vale de descarte', desc: '+1 Descarte por ronda para el resto de la partida' });
    return shuffle(pool, run.rand)[0];
  }

  function cumplirPromesa(run, p) {
    if (p.id === 'bolsa') run.plata += 8;
    else if (p.id === 'refran') run.niveles[p.jugada]++;
    else if (p.id === 'mono' && run.monos.length < run.huecos) run.monos.push(p.mono);
    else if (p.id === 'limpieza') run.maldiciones.shift();
    else if (p.id === 'vale') run.vales.descartes++;
  }

  function tienda(run) {
    const pool = [];
    const libres = MONOS.filter(c => !tiene(run, c.id));
    shuffle(libres, run.rand).slice(0, 2).forEach(c => pool.push({ tipo: 'mono', item: c, precio: c.precio }));
    const jug = shuffle(Object.keys(JUGADAS), run.rand)[0];
    pool.push({ tipo: 'refran', item: { id: jug, nombre: `Refrán: ${JUGADAS[jug].nombre}`, desc: `Sube un nivel la ${JUGADAS[jug].nombre} (+${base(run, jug).upF} fichas, +${base(run, jug).upM} mult)` }, precio: 3 });
    pool.push({ tipo: 'limpieza', item: { id: 'limpieza', nombre: 'Estampa de limpieza', desc: 'Quita una Maldición a elección' }, precio: 4 });
    const mej = shuffle(['dorada', 'marcada', 'bordada'], run.rand)[0];
    const descMej = { dorada: 'da 2 monedas al jugarla', marcada: '+4 mult al jugarla', bordada: '+30 fichas al jugarla' };
    pool.push({ tipo: 'estampa', item: { id: mej, nombre: `Estampa ${mej}`, desc: `Una carta al azar de tu baraja pasa a ser ${mej}: ${descMej[mej]}` }, precio: 3 });
    const vale = shuffle(['capturas', 'descartes', 'mano'], run.rand)[0];
    pool.push({ tipo: 'vale', item: { id: vale, nombre: `Vale: +1 ${({ mano: 'carta en la mano', capturas: 'mano por ronda', descartes: 'descarte por ronda' })[vale]}`, desc: 'Mejora fija para el resto de la partida' }, precio: 10 });
    return pool;
  }

  function comprar(run, oferta, extra) {
    if (run.plata < oferta.precio) return { error: 'No te alcanza la plata' };
    if (oferta.tipo === 'mono') {
      if (run.monos.length >= run.huecos) return { error: 'No tenés huecos libres' };
      run.monos.push(oferta.item);
    } else if (oferta.tipo === 'refran') run.niveles[oferta.item.id]++;
    else if (oferta.tipo === 'limpieza') {
      if (!run.maldiciones.length) return { error: 'No tenés Maldiciones' };
      const id = extra || run.maldiciones[0];
      run.maldiciones = run.maldiciones.filter(m => m !== id);
    } else if (oferta.tipo === 'estampa') {
      const libres = run.baraja.filter(c => !c.mejora);
      if (libres.length) libres[Math.floor(run.rand() * libres.length)].mejora = oferta.item.id;
    } else if (oferta.tipo === 'vale') run.vales[oferta.item.id]++;
    run.plata -= oferta.precio;
    oferta.vendida = true;
    return { ok: true };
  }

  // Vender un Mono: devuelve la mitad de su precio (mínimo 1) y libera el hueco.
  const precioVenta = m => Math.max(1, Math.floor(m.precio / 2));
  function vender(run, id) {
    const m = run.monos.find(x => x.id === id);
    if (!m) return { error: 'No tenés ese Mono' };
    run.monos = run.monos.filter(x => x.id !== id);
    if (id === 'gloton') run.glotonMult = 0;
    run.plata += precioVenta(m);
    return { ok: true, plata: precioVenta(m) };
  }

  // Guardar y retomar: las cartas se guardan una vez (con mejoras) y las pilas como ids.
  function serializar(run) {
    const { rand, r, monos, baraja, ...resto } = run;
    const ids = a => a.map(c => c.id);
    return {
      v: 1, rand: rand.estado(), baraja, monos: monos.map(m => m.id), run: resto,
      r: r ? { ...r, mazo: ids(r.mazo), mano: ids(r.mano), capturadas: ids(r.capturadas), ocultas: [...r.ocultas] } : null,
    };
  }
  function restaurar(o) {
    if (!o || o.v !== 1) return null;
    const porId = new Map(o.baraja.map(c => [c.id, c]));
    const cartas = a => a.map(id => porId.get(id)).filter(Boolean);
    const run = { ...o.run, rand: rng(o.rand), baraja: o.baraja, monos: o.monos.map(id => MONOS.find(m => m.id === id)).filter(Boolean) };
    if (o.r) run.r = { ...o.r, mazo: cartas(o.r.mazo), mano: cartas(o.r.mano), capturadas: cartas(o.r.capturadas), ocultas: new Set(o.r.ocultas) };
    return run;
  }

  const api = { serializar, restaurar, base, jugarCiega, vender, precioVenta, meta, MAZOS, promesa, cumplirPromesa, PALOS, FIGURA, JUGADAS, BONO_PALO, BASES, NOMBRE_RONDA, MONOS, MALDICIONES, MAX_DESCARTE, nuevaPartida, empezarRonda, objetivo, puntuar, capturar, descartar, opciones, errorCaptura, cobrar, avanzar, tienda, comprar, caciqueDePlaza, recuento, nombreCarta, tiene, maldito, suma };
  if (typeof module !== 'undefined') module.exports = api; else root.Core = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
