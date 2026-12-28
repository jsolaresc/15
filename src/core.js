// Núcleo de reglas de "15" v2 (sin mesa). Se usa en el navegador y en la simulación con Node.
(function (root) {
  const PALOS = ['oros', 'copas', 'espadas', 'bastos'];
  const FIGURA = { 8: 'Sota', 9: 'Caballo', 10: 'Rey' };
  const MANO = 7, CAPTURAS = 5, DESCARTES = 3, MAX_DESCARTE = 3;

  const JUGADAS = {
    pareja:   { nombre: 'Pareja',   cartas: '2',  fichas: 30, mult: 2, upF: 10, upM: 1 },
    terna:    { nombre: 'Terna',    cartas: '3',  fichas: 30, mult: 3, upF: 15, upM: 1 },
    cuaterna: { nombre: 'Cuaterna', cartas: '4',  fichas: 35, mult: 3, upF: 20, upM: 2 },
    escoba:   { nombre: 'Escoba',   cartas: '5+', fichas: 50, mult: 5, upF: 25, upM: 2 },
  };
  const BONO_PALO = { fichas: 10, mult: 1 };
  const BONO_FIGURA = 10; // fichas extra por cada sota, caballo o rey jugado
  // Mazo negro: la tabla al revés, menos cartas paga más (y las fichas de cada carta también: ver fichasCarta).
  const INVERTIDAS = {
    pareja:   { fichas: 35, mult: 4, upF: 20, upM: 2 },
    terna:    { fichas: 25, mult: 3, upF: 15, upM: 1 },
    cuaterna: { fichas: 15, mult: 2, upF: 10, upM: 1 },
    escoba:   { fichas: 10, mult: 1, upF: 10, upM: 1 },
  };
  // Fichas que da una carta al jugarla: su número, más el bono de las figuras.
  // Mazo negro: se da vuelta la escala entera (el 1 da lo que daría el 10 y el 10 lo que daría el 1); el número para sumar 15 no cambia.
  // Las cartas que son figura por una mejora ("Impares/Pares = figuras") suman el bono igual, una sola vez.
  function fichasCarta(run, c) {
    const v = run && run.invertido ? 11 - c.valor : c.valor;
    return v + (v >= 8 || (c.valor < 8 && esFigura(run, c)) ? BONO_FIGURA : 0);
  }
  // Base de una jugada en esta partida, con sus rangos (run.niveles).
  function base(run, tipo) {
    const J = JUGADAS[tipo], B = run && run.invertido ? INVERTIDAS[tipo] : J, lvl = run ? run.niveles[tipo] - 1 : 0;
    return { fichas: B.fichas + B.upF * lvl, mult: B.mult + B.upM * lvl, upF: B.upF, upM: B.upM, lvl };
  }

  // Objetivo base de la Ronda 1 por plaza. Ronda 2 x1,5 y Jefe x2.
  const BASES = [500, 1200, 2700, 7300, 17000, 39800];
  const MULT_RONDA = [1, 1.5, 2];
  const NOMBRE_RONDA = ['Ronda 1', 'Ronda 2', 'Jefe'];
  const PREMIO_RONDA = [3, 4, 5];

  const MONOS = [
    { id: 'barrendero', nombre: 'La Barrendera', rareza: 'Poco común', precio: 6, desc: '+12 mult en cada Escoba' },
    { id: 'contable', nombre: 'El Contable', rareza: 'Común', precio: 4, desc: '+3 fichas por cada carta jugada' },
    { id: 'monaguillo', nombre: 'El Monaguillo', rareza: 'Poco común', precio: 5, desc: 'Cada copa jugada da +3 mult' },
    { id: 'usurero', nombre: 'El Usurero', rareza: 'Común', precio: 4, desc: '+1 moneda por cada oro jugado' },
    { id: 'descartadora', nombre: 'La Descartadora', rareza: 'Poco común', precio: 6, desc: '+1 Descarte por ronda; cada Descarte da +10 fichas a la próxima mano' },
    { id: 'manollena', nombre: 'La Mano Llena', rareza: 'Poco común', precio: 6, desc: '+1 mult por cada carta que te quede en la mano al jugar' },
    { id: 'equilibrista', nombre: 'El Equilibrista', rareza: 'Poco común', precio: 7, desc: 'x3 mult si la mano jugada tiene una carta de cada palo' },
    { id: 'abuelo', nombre: 'El Abuelo', rareza: 'Poco común', precio: 6, desc: 'Cada punto de recuento vale +1 en vez de +0,5' },
    { id: 'patron', nombre: 'El Patrón', rareza: 'Común', precio: 4, desc: '+15 fichas por cada figura jugada (sota, caballo o rey)' },
    { id: 'caballerizo', nombre: 'El Caballero', rareza: 'Poco común', precio: 6, desc: '+4 mult por cada figura jugada' },
    { id: 'gloton', nombre: 'El Glotón', rareza: 'Raro', precio: 8, desc: '+1 mult permanente cada vez que hacés una Escoba', escala: true },
    { id: 'sietebello', nombre: 'El Siete Bello', rareza: 'Raro', precio: 8, desc: 'Cada 7 da x2 mult y cuenta como dos sietes' },
    { id: 'dona', nombre: 'La Doña', rareza: 'Raro', precio: 8, desc: 'x3 mult si la mano es una Pareja' },
    { id: 'corte', nombre: 'La Corte', rareza: 'Poco común', precio: 6, desc: 'Cada figura puede valer 5 para sumar 15 (también las que son figuras por una mejora)' },
    { id: 'rey', nombre: 'La Corona', rareza: 'Raro', precio: 8, desc: 'x2 mult si la mano tiene un rey' },
    { id: 'sota', nombre: 'La Sota', rareza: 'Común', precio: 4, desc: '+1 Mano en la ronda al jugar tu tercera figura' },
    { id: 'margen', nombre: 'El Margen', rareza: 'Legendario', precio: 10, desc: 'Las manos también valen si suman 14 o 16' },
    // De posición: los Monos se aplican de izquierda a derecha y se pueden reordenar.
    { id: 'padrino', nombre: 'El Padrino', rareza: 'Raro', precio: 9, desc: 'El Mono de su derecha cuenta dos veces', pos: true, logro: 'gana-rojo' },
    { id: 'imitador', nombre: 'El Mimo', rareza: 'Raro', precio: 8, desc: 'Copia el efecto del Mono de su izquierda', pos: true, logro: 'limpia5' },
    { id: 'tahur', nombre: 'El Tahúr', rareza: 'Poco común', precio: 6, desc: '+2 mult por cada Mono a su izquierda', pos: true },
    { id: 'changarin', nombre: 'El Changarín', rareza: 'Común', precio: 4, desc: '+30 fichas si la mano es una Pareja', logro: 'gana-verde' },
    { id: 'mezquino', nombre: 'El Mezquino', rareza: 'Poco común', precio: 6, desc: 'x2 mult si jugás 2 cartas y no descartaste en la ronda', logro: 'gana-verde' },
    { id: 'pibe', nombre: 'El Pibe', rareza: 'Común', precio: 4, desc: '+3 mult si la mano tiene un 1' },
    { id: 'tendera', nombre: 'La Tendera', rareza: 'Común', precio: 4, desc: '+2 monedas al ganar la ronda por cada Descarte sin usar' },
    { id: 'rematador', nombre: 'El Rematador', rareza: 'Poco común', precio: 6, desc: 'x3 mult en la última Mano de la ronda' },
    { id: 'coleccionista', nombre: 'El Coleccionista', rareza: 'Raro', precio: 8, desc: '+1 mult por cada carta mejorada en tu baraja' },
    { id: 'buscavidas', nombre: 'El Salvavidas', rareza: 'Poco común', precio: 6, desc: '+2 mult para siempre cada vez que vendés un Mono', escala: true, logro: 'compra5' },
    { id: 'bandoneonista', nombre: 'El Bandoneonista', rareza: 'Raro', precio: 8, desc: '+10 mult si todas las cartas de la mano son del mismo palo', logro: 'escoba7' },
    { id: 'abuela', nombre: 'La Abuela', rareza: 'Legendario', precio: 10, desc: 'Las cartas que te quedan en la mano suman su número como fichas', logro: 'nivel7' },
    { id: 'elmono', nombre: 'El Mono', rareza: 'Legendario', precio: 15, desc: 'x4 mult en todas las manos' },
    { id: 'seissiete', nombre: '67', rareza: 'Poco común', precio: 6, desc: 'Un 6 y un 7 juntos suman 15 (o lo que pida la mano)' },
    // Brainrot: cada carta de su palo multiplica. Se desbloquean jugando muchas cartas de ese palo.
    { id: 'tungtung', nombre: 'Tung Tung Sahur', rareza: 'Raro', precio: 9, fam: { palo: 'bastos', t: 'xc', v: 1.5 }, logro: 'palo:bastos:60' },
    { id: 'balerinna', nombre: 'Balerinna Cappucinna', rareza: 'Raro', precio: 9, fam: { palo: 'copas', t: 'xc', v: 1.5 }, logro: 'palo:copas:60' },
    { id: 'tralalelo', nombre: 'Tralalelo Tralalá', rareza: 'Raro', precio: 9, fam: { palo: 'espadas', t: 'xc', v: 1.5 }, logro: 'palo:espadas:60' },
    { id: 'bombardino', nombre: 'Bombardino Cocodrilo', rareza: 'Raro', precio: 9, fam: { palo: 'oros', t: 'xc', v: 1.5 }, logro: 'palo:oros:60' },
    // Familias por palo y por jugada: +fichas, +mult y ×mult. Los de jugada se desbloquean jugándola muchas veces.
    { id: 'cajero', nombre: 'El Cajero', rareza: 'Común', precio: 4, fam: { palo: 'oros', t: 'f', v: 12 } },
    { id: 'cantinero', nombre: 'El Cantinero', rareza: 'Común', precio: 4, fam: { palo: 'copas', t: 'f', v: 12 } },
    { id: 'herrero', nombre: 'El Herrero', rareza: 'Común', precio: 4, fam: { palo: 'espadas', t: 'f', v: 12 } },
    { id: 'lenador', nombre: 'El Leñador', rareza: 'Común', precio: 4, fam: { palo: 'bastos', t: 'f', v: 12 } },
    { id: 'joyero', nombre: 'El Joyero', rareza: 'Poco común', precio: 5, fam: { palo: 'oros', t: 'm', v: 3 } },
    { id: 'guapo', nombre: 'El Guapo', rareza: 'Poco común', precio: 5, fam: { palo: 'espadas', t: 'm', v: 3 } },
    { id: 'pastor', nombre: 'El Pastor', rareza: 'Poco común', precio: 5, fam: { palo: 'bastos', t: 'm', v: 3 } },
    { id: 'banquero', nombre: 'El Banquero', rareza: 'Raro', precio: 8, fam: { palo: 'oros', t: 'x', v: 2 } },
    { id: 'bodeguero', nombre: 'El Bodeguero', rareza: 'Raro', precio: 8, fam: { palo: 'copas', t: 'x', v: 2 } },
    { id: 'compadrito', nombre: 'El Compadrito', rareza: 'Raro', precio: 8, fam: { palo: 'espadas', t: 'x', v: 2 } },
    { id: 'gaucho', nombre: 'El Gaucho', rareza: 'Raro', precio: 8, fam: { palo: 'bastos', t: 'x', v: 2 } },
    { id: 'comadre', nombre: 'La Comadre', rareza: 'Común', precio: 4, fam: { jugada: 'terna', t: 'f', v: 40 } },
    { id: 'cuatrero', nombre: 'El Cuatrero', rareza: 'Común', precio: 4, fam: { jugada: 'cuaterna', t: 'f', v: 50 } },
    { id: 'escobero', nombre: 'El Escobero', rareza: 'Común', precio: 4, fam: { jugada: 'escoba', t: 'f', v: 60 } },
    { id: 'novios', nombre: 'Los Novios', rareza: 'Poco común', precio: 6, fam: { jugada: 'pareja', t: 'm', v: 6 }, logro: 'jug:pareja:15' },
    { id: 'payador', nombre: 'El Payador', rareza: 'Poco común', precio: 6, fam: { jugada: 'terna', t: 'm', v: 8 }, logro: 'jug:terna:15' },
    { id: 'murga', nombre: 'El Murguero', rareza: 'Poco común', precio: 6, fam: { jugada: 'cuaterna', t: 'm', v: 10 }, logro: 'jug:cuaterna:15' },
    { id: 'milonga', nombre: 'La Milonguera', rareza: 'Raro', precio: 8, fam: { jugada: 'terna', t: 'x', v: 3 }, logro: 'jug:terna:30' },
    { id: 'cuarteto', nombre: 'El Cuartetero', rareza: 'Raro', precio: 8, fam: { jugada: 'cuaterna', t: 'x', v: 3 }, logro: 'jug:cuaterna:20' },
    { id: 'mayordomo', nombre: 'El Mayordomo', rareza: 'Raro', precio: 8, fam: { jugada: 'escoba', t: 'x', v: 3 }, logro: 'jug:escoba:10' },
  ];
  // Cómo se desbloquea cada Mono o Maldición bloqueado (la interfaz lleva la cuenta).
  const LOGROS = {
    'gana-rojo': 'Ganá una partida con el Mazo rojo',
    'gana-verde': 'Ganá una partida con el Mazo verde',
    compra5: 'Comprá 5 veces el mismo Mono',
    escoba7: 'Hacé una Escoba de 7 cartas',
    nivel7: 'Llegá al Nivel 7',
    limpia5: 'Quitá 5 Maldiciones',
    gana1: 'Aparece después de tu primera partida ganada',
  };

  const SING = { oros: 'oro', copas: 'copa', espadas: 'espada', bastos: 'basto' };
  const NOMJ = { pareja: 'Pareja', terna: 'Terna', cuaterna: 'Cuaterna', escoba: 'Escoba' };
  MONOS.forEach(m => {
    const f = m.fam; if (!f) return;
    const JUG_G = palo => ['copas', 'espadas'].includes(palo) ? 'jugada' : 'jugado';
    if (f.t === 'xc') m.desc = `x${String(f.v).replace('.', ',')} mult por cada ${SING[f.palo]} ${JUG_G(f.palo)}`;
    else if (f.palo) m.desc = f.t === 'f' ? `+${f.v} fichas por cada ${SING[f.palo]} ${JUG_G(f.palo)}` : f.t === 'm' ? `+${f.v} mult por cada ${SING[f.palo]} ${JUG_G(f.palo)}` : `x${f.v} mult si la mano tiene 2 o más ${f.palo}`;
    else m.desc = (f.t === 'f' ? `+${f.v} fichas` : f.t === 'm' ? `+${f.v} mult` : `x${f.v} mult`) + ` si la mano es ${f.jugada === 'escoba' ? 'una Escoba' : 'una ' + NOMJ[f.jugada]}`;
    if (m.logro && m.logro.startsWith('palo:')) { const [, pl, n] = m.logro.split(':'); LOGROS[m.logro] = `Jugá ${n} cartas de ${pl} (en todas tus partidas)`; }
    else if (m.logro) { const [, j, n] = m.logro.split(':'); LOGROS[m.logro] = `Jugá ${n} ${j === 'escoba' ? 'Escobas' : NOMJ[j] + 's'} (en todas tus partidas)`; }
  });

  const MALDICIONES = [
    { id: 'cura', nombre: 'El Cura Nicolai', desc: 'Los oros no dan fichas' },
    { id: 'suegra', nombre: 'La Suegra', desc: 'No se puede descartar' },
    { id: 'alguacil', nombre: 'El Alguacil', desc: 'Máximo 4 cartas por Mano' },
    { id: 'sacristan', nombre: 'El Sacristán', desc: 'Prohibidas las Parejas' },
    { id: 'prestamista', nombre: 'El Prestamista', desc: 'Cada mano jugada cuesta 1 moneda; sin monedas no se juega' },
    { id: 'niebla', nombre: 'La Niebla', desc: 'Dos cartas de tu mano están boca abajo hasta que las uses' },
    { id: 'malojo', nombre: 'Mal de Ojo', desc: '-1 carta en la mano' },
    { id: 'mojada', nombre: 'Carta Mojada', desc: 'Un número al azar no se puede jugar' },
    { id: 'inflacion', nombre: 'La Devaluación', desc: 'Las manos tienen que sumar 10 en vez de 15' },
    { id: 'ladron', nombre: 'El Ladrón', desc: 'Un Mono al azar no funciona durante la ronda', logro: 'gana1' },
    { id: 'tormenta', nombre: 'La Tormenta', desc: 'Después de cada Mano, se va una carta al azar de tu mano' },
    { id: 'fiscal', nombre: 'El Fiscal', desc: 'La primera Mano de cada ronda no suma puntos' },
    { id: 'avaro', nombre: 'El Avaro', desc: 'Las cartas doradas no dan monedas y las marcadas no dan mult' },
    { id: 'viuda', nombre: 'La Viuda', desc: 'Los reyes no se pueden jugar' },
    { id: 'comisario', nombre: 'El Comisario', desc: 'Prohibidas las Escobas (manos de 5 o más cartas)', logro: 'gana1' },
    { id: 'contrabandista', nombre: 'El Contrabandista', desc: 'Cada Descarte cuesta 1 moneda' },
    { id: 'skibidi', nombre: 'Skibidi', desc: 'Después de cada Mano, tu mano vuelve al mazo, se mezcla y robás de nuevo' },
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

  // ---------- Seeds ----------
  // Cada cosa al azar (el Jefe de un nivel, una tienda, el reparto de una ronda) tiene su propio azar, que sale de la seed y de
  // una clave ("tienda:3-1:2"). Así, con la misma seed, lo que se decide en un lado no cambia lo que toca en otro.
  // Y cada opción recibe un número propio: se elige el más alto de las que se pueden, así que tener un Mono de más
  // solo cambia el lugar donde ese Mono habría salido.
  // REGLAS: subirla cuando un cambio del juego haga que una seed vieja dé otra partida (se guarda en el Historial).
  const REGLAS = 1;
  function hash(t) {
    let h = 2166136261;
    for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619);
    h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^ (h >>> 16)) >>> 0;
  }
  const rngDe = (run, clave) => rng(hash(run.semilla + '|' + clave));
  function azar(run, clave) {
    const n = q => rngDe(run, clave + '|' + q)();
    const idDe = x => typeof x === 'object' ? x.id : x;
    // Orden al azar; con peso, los más pesados salen antes (es lo mismo que sortear de a uno sin repetir).
    const orden = (q, lista, id = idDe, peso = () => 1) => lista.map(x => [Math.pow(n(q + '|' + id(x)), 1 / peso(x)), x]).sort((a, b) => b[0] - a[0]).map(p => p[1]);
    return { n, orden, uno: (q, lista, id, peso) => orden(q, lista, id, peso)[0], rand: () => rngDe(run, clave) };
  }
  // El código que se comparte: la seed, un guion, el mazo y la dificultad (una letra cada uno) y, si a quien la jugó le faltaba
  // desbloquear algo, qué le faltaba, para que la otra persona vea las mismas tiendas y los mismos Jefes. Los mazos nuevos van al final de MAZOS.
  const LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sin 0, O, 1, I ni L, que se confunden
  const LARGO_SEED = 6;
  const seedNueva = () => Array.from({ length: LARGO_SEED }, () => LETRAS[Math.floor(Math.random() * LETRAS.length)]).join('');
  // Los que se desbloquean, en orden fijo: los nuevos van SIEMPRE al final, para no cambiar los códigos ya compartidos.
  const BLOQUEABLES = ['padrino', 'imitador', 'changarin', 'mezquino', 'buscavidas', 'bandoneonista', 'abuela', 'tungtung', 'balerinna', 'tralalelo', 'bombardino',
    'novios', 'payador', 'murga', 'milonga', 'cuarteto', 'mayordomo', 'ladron', 'comisario'];
  // Seeds con nombre, de regalo para los amigos de Joaquín. Llevan 0 y 1, que las del juego no usan, así que nunca salen solas.
  // Van con todo desbloqueado: a todos les toca la misma partida.
  const ESPECIALES = { 'M4T303-SG4Y': ['rojo', 1], 'J04QU1-C4P0': ['quinze', 5], 'GR4C1A-J41R': ['amarillo', 2] };
  function codigoSeed(semilla, bloqueados = [], mazo = 'rojo', dif = 1) {
    const esp = Object.keys(ESPECIALES).find(c => c.startsWith(semilla + '-')); if (esp) return esp;
    let n = BLOQUEABLES.reduce((t, id, i) => t + (bloqueados.includes(id) ? 2 ** i : 0), 0), t = '';
    if (n) while (n || t.length < 4) { t = LETRAS[n % LETRAS.length] + t; n = Math.floor(n / LETRAS.length); }
    return `${semilla}-${LETRAS[Math.max(0, MAZOS.findIndex(m => m.id === mazo))]}${LETRAS[dif - 1]}${t}`;
  }
  // Lee lo que escriban o peguen (también el mensaje entero de Compartir). Solo valen los códigos del juego: inventar una
  // seed se probó y Joaquín lo sacó (27 dic). Los códigos de ese mismo día no traían mazo y vuelven con mazo null.
  function leerSeed(texto) {
    let t = String(texto || '').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const m = t.match(/SEED\s*:\s*([A-Z0-9-]+)/); if (m) t = m[1];
    t = t.replace(/[^A-Z0-9-]/g, '');
    if (!t.includes('-') && t.length > LARGO_SEED) t = t.slice(0, LARGO_SEED) + '-' + t.slice(LARGO_SEED); // sin el guion
    const [semilla, resto = '', ...mas] = t.split('-');
    if (ESPECIALES[t]) return { semilla, bloqueados: [], mazo: ESPECIALES[t][0], dif: ESPECIALES[t][1] };
    if (semilla.length !== LARGO_SEED || [...semilla].some(l => !LETRAS.includes(l)) || mas.length || (t.includes('-') && !resto)) return null;
    const is = [...resto].map(l => LETRAS.indexOf(l)); if (is.includes(-1)) return null;
    const sinMazo = !resto || resto.length === 4, [mz, d] = is, n = (sinMazo ? is : is.slice(2)).reduce((a, i) => a * LETRAS.length + i, 0);
    const largo = resto.length - (sinMazo ? 0 : 2);
    if ((largo && (largo < 4 || !n)) || n >= 2 ** BLOQUEABLES.length || (!sinMazo && (!MAZOS[mz] || !DIFICULTADES[d]))) return null;
    return { semilla, bloqueados: BLOQUEABLES.filter((_, i) => Math.floor(n / 2 ** i) % 2 === 1), mazo: sinMazo ? null : MAZOS[mz].id, dif: sinMazo ? null : d + 1 };
  }

  function barajaInicial() {
    const cartas = [];
    let id = 0;
    for (const palo of PALOS) for (let v = 1; v <= 10; v++) cartas.push({ id: id++, palo, valor: v, mejora: null });
    return cartas;
  }

  // Mazos iniciales: se desbloquean en orden ganando una partida con el anterior.
  // titulo: lo que se lee al elegirlo (un renglón). capturas/descartes/mano: cambios por ronda.
  const MAZOS = [
    { id: 'rojo', nombre: 'Mazo rojo', titulo: 'Clásico', desc: 'El mazo normal, sin ventajas ni desventajas', color: '#9e2a22' },
    { id: 'azul', nombre: 'Mazo azul', titulo: '+1 Descarte −1 Mano', desc: '+1 Descarte y −1 Mano por ronda', color: '#1f4f8f', descartes: 1, capturas: -1 },
    { id: 'verde', nombre: 'Mazo verde', titulo: '−1 Carta +1 Descarte', desc: '−1 carta en la mano y +1 Descarte por ronda', color: '#2f6b35', mano: -1, descartes: 1 },
    { id: 'negro', nombre: 'Mazo negro', titulo: 'Valores invertidos', desc: 'Valores invertidos', color: '#1b1b1b', invertido: true },
    { id: 'amarillo', nombre: 'Mazo amarillo', titulo: 'Menos monedas', desc: 'Cobrás la mitad de monedas al ganar o saltar una ronda', color: '#c99a1c', mitad: true },
    { id: 'quinze', nombre: 'Mazo Quinze', titulo: 'Quinze', desc: 'Difícil: 15 cartas al azar, mano de 5, 2 Descartes', color: '#0f3d24', dificil: true,
      cartas: 15, mano: -2, descartes: -1, factor: 0.8 },
  ];

  // Dificultades por mazo (⭐ a ⭐⭐⭐⭐⭐). Cada una suma su regla a las anteriores y se abre ganando la anterior con ese mazo.
  // Continuar (volver al inicio de la ronda perdida) no tiene límite en ninguna: la partida deja de contar para logros y desbloqueos.
  const DIFICULTADES = [
    { n: 1, regla: 'Normal' },
    { n: 2, regla: 'Monos invendibles' },
    { n: 3, regla: 'Cobrás la mitad de monedas' },
    { n: 4, regla: 'Objetivos +25%' },
    { n: 5, regla: 'Cada Jefe trae dos Maldiciones' },
  ];
  // Parejas de Maldiciones que un mismo Jefe no trae juntas (rondas casi imposibles).
  const PAREJAS_PROHIBIDAS = [['inflacion', 'malojo'], ['suegra', 'malojo'], ['suegra', 'inflacion']];
  const prohibida = (a, b) => PAREJAS_PROHIBIDAS.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

  function nuevaPartida(seed, mazoId, dif = 1) {
    const mazo = MAZOS.find(m => m.id === mazoId) || MAZOS[0];
    const semilla = String(seed || seedNueva()), az = azar({ semilla }, 'baraja');
    // Mazo Quinze: cada partida arranca con 15 cartas al azar de la baraja completa.
    const d = Math.max(1, Math.min(DIFICULTADES.length, dif | 0));
    const baraja = mazo.cartas ? az.orden('c', barajaInicial()).slice(0, mazo.cartas).sort((a, b) => a.id - b.id) : barajaInicial();
    return {
      semilla, rand: az.rand(), plaza: 1, ronda: 0, plata: 4, baraja,
      monos: [], huecos: 5, maldiciones: [], niveles: { pareja: 1, terna: 1, cuaterna: 1, escoba: 1 },
      vales: { capturas: 0, descartes: 0, mano: 0 }, glotonMult: 0, caciques: [],
      ajuste: { capturas: mazo.capturas || 0, descartes: mazo.descartes || 0, mano: mazo.mano || 0 },
      mazo: mazo.id, factor: (mazo.factor || 1) * (d >= 4 ? 1.25 : 1), mitad: !!mazo.mitad || d >= 3, dobleJefe: d >= 5, invertido: !!mazo.invertido,
      ...reglasDificultad(dif),
    };
  }
  function reglasDificultad(dif) {
    const d = Math.max(1, Math.min(DIFICULTADES.length, dif | 0)), o = { dif: d, continuos: 0 };
    if (d >= 2) { o.invendibles = true; o.huecos = 4; o.lugaresCons = LUGARES_CONSUMIBLE - 1; }
    return o;
  }

  const libre = (run, x) => !(run.bloqueados || []).includes(x.id);
  // Aparición progresiva: los Monos de ×mult y los Raros desde el Nivel 3; los Legendarios desde el 5.
  const X_MULT = new Set(['equilibrista', 'sietebello', 'dona', 'rey', 'mezquino', 'rematador', 'elmono']);
  const esXMult = m => X_MULT.has(m.id) || (m.fam && (m.fam.t === 'x' || m.fam.t === 'xc'));
  const aTiempo = (run, m) => m.rareza === 'Legendario' ? run.plaza >= 5 : (m.rareza === 'Raro' || esXMult(m)) ? run.plaza >= 3 : true;
  // Maldiciones que un Jefe recién puede traer desde cierto nivel (Joaquín): La Devaluación y El Prestamista desde el 3.
  const DESDE_NIVEL = { inflacion: 3, prestamista: 3 };
  const malsLibres = (run, plaza) => MALDICIONES.filter(m => libre(run, m) && plaza >= (DESDE_NIVEL[m.id] || 1));
  // Carta Mojada (pedido de Joaquín, 18 dic): cada una moja un número al azar ("mojada-7": los 7 no se juegan).
  // Puede haber más de una, cada una con su número. Las partidas viejas guardaban "mojada" sola: son los sietes.
  const baseMal = id => String(id).split('-')[0];
  const numMojada = id => baseMal(id) === 'mojada' ? +(String(id).split('-')[1] || 7) : null;
  const mojados = run => run.maldiciones.map(numMojada).filter(n => n != null);
  function sortearMal(run, ms, clave) {
    const az = azar(run, clave), id = az.uno('mal', ms).id;
    if (id !== 'mojada') return id;
    // Un número que no esté mojado ya (si están todos, cualquiera).
    const usados = new Set([...run.maldiciones, ...run.caciques, ...(run.caciques2 || [])].map(numMojada).filter(n => n != null));
    const nums = az.orden('num', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    return 'mojada-' + (nums.find(n => !usados.has(n)) || nums[0]);
  }
  // La Maldición con su nombre y lo que hace (la Carta Mojada dice qué número).
  function malInfo(id) {
    const m = MALDICIONES.find(x => x.id === baseMal(id));
    if (!m) return null;
    const n = String(id) === 'mojada' ? null : numMojada(id);
    return n == null ? m : { ...m, id: String(id), n, desc: `Los ${n} no se pueden jugar` };
  }
  function caciqueDePlaza(run, plaza) {
    while (run.caciques.length < plaza) { const n = run.caciques.length + 1; run.caciques.push(sortearMal(run, malsLibres(run, n), 'jefe:' + n)); }
    return run.caciques[plaza - 1];
  }
  // Las Maldiciones que trae el Jefe del nivel: una, o dos en la dificultad ⭐⭐⭐⭐⭐.
  function jefesDePlaza(run, plaza) {
    const a = caciqueDePlaza(run, plaza);
    if (!run.dobleJefe) return [a];
    run.caciques2 = run.caciques2 || [];
    let b = run.caciques2[plaza - 1];
    if (!b || baseMal(b) === baseMal(a) || prohibida(baseMal(a), baseMal(b))) {
      const ms = malsLibres(run, plaza).filter(m => m.id !== baseMal(a) && !prohibida(baseMal(a), m.id));
      b = run.caciques2[plaza - 1] = sortearMal(run, ms, 'jefe2:' + plaza);
    }
    return [a, b];
  }

  function objetivo(plaza, ronda, factor = 1) {
    const base = plaza <= BASES.length ? BASES[plaza - 1] : BASES[BASES.length - 1] * Math.pow(2.5, plaza - BASES.length);
    return Math.round(base * MULT_RONDA[ronda] * factor / 10) * 10;
  }

  const tiene = (run, id) => run.monos.some(c => c.id === id);
  // Los efectos activos, de izquierda a derecha. El Mimo (imitador) toma el efecto del de su izquierda;
  // el Padrino hace que el de su derecha cuente dos veces; el Ladrón apaga uno durante la ronda.
  // Si el Mimo copia al Padrino, hace de Padrino para el de su derecha (dos veces, porque el Padrino también lo repite a él).
  // "por" son los Monos que provocan cada repetición, para que la animación los marque.
  function efectos(run) {
    const out = [], ms = run.monos, anulado = run.r && run.r.anulado;
    const es = (i, id) => !!ms[i] && ms[i].id === id && id !== anulado;
    const repeticiones = i => es(i - 1, 'padrino') ? [['padrino']]
      : es(i - 1, 'imitador') && es(i - 2, 'padrino') ? [['imitador'], ['padrino', 'imitador']] : [];
    ms.forEach((m, i) => {
      if (m.id === anulado || m.id === 'padrino') return;
      let id = m.id;
      if (id === 'imitador') { const d = ms[i - 1]; if (!d || d.id === 'imitador' || d.id === 'padrino' || d.id === anulado) return; id = d.id; }
      out.push({ id, src: m.id, i });
      repeticiones(i).forEach(por => out.push({ id, src: m.id, i, por }));
    });
    return out;
  }
  const veces = (run, id) => efectos(run).filter(e => e.id === id).length;
  const activo = (run, id) => veces(run, id) > 0;
  const maldito = (run, id) => run.maldiciones.some(m => baseMal(m) === id);

  // Manos, Descartes y cartas en la mano por ronda: lo del mazo más las mejoras fijas.
  const aj = (run, k) => (run.ajuste ? run.ajuste[k] || 0 : 0) + run.vales[k];
  const manosRonda = run => Math.max(1, CAPTURAS + aj(run, 'capturas'));
  const descartesRonda = run => maldito(run, 'suegra') ? 0 : Math.max(0, DESCARTES + aj(run, 'descartes') + (tiene(run, 'descartadora') ? 1 : 0));

  function empezarRonda(run) {
    if (run.ronda === 2) {
      for (const m of jefesDePlaza(run, run.plaza)) if (!run.maldiciones.includes(m)) run.maldiciones.push(m);
    }
    // Continuar repite la ronda con otra mezcla. Lo que pase durante la ronda (La Tormenta, Skibidi) sigue con run.rand.
    const az = azar(run, `ronda:${run.plaza}-${run.ronda}:${run.continuos || 0}`);
    run.rand = az.rand();
    const r = {
      objetivo: objetivo(run.plaza, run.ronda, run.factor), puntos: 0,
      mazo: az.orden('c', run.baraja), mano: [], capturadas: [],
      capturas: manosRonda(run), descartes: descartesRonda(run),
      tamMano: MANO + aj(run, 'mano') - (maldito(run, 'malojo') ? 1 : 0),
      escobas: 0, bonoDescarte: 0, ocultas: new Set(), log: [], estado: 'jugando', jugadas: 0, descartados: 0,
    };
    if (maldito(run, 'ladron') && run.monos.length) r.anulado = az.uno('ladron', run.monos).id;
    reponer(r);
    if (maldito(run, 'niebla')) r.mano.slice(0, 2).forEach(c => r.ocultas.add(c.id));
    evaluar(run, r);
    run.r = r;
    return r;
  }

  // Mesa de la previa: cómo arranca la ronda (sin barajar ni robar), para pintar el fondo.
  function mesaPrevia(run) {
    const jefes = run.ronda === 2 ? jefesDePlaza(run, run.plaza) : [], mal = id => maldito(run, id) || jefes.some(j => baseMal(j) === id);
    return { objetivo: objetivo(run.plaza, run.ronda, run.factor), puntos: 0, mazo: run.baraja.slice(), mano: [], capturadas: [],
      capturas: manosRonda(run), descartes: mal('suegra') ? 0 : Math.max(0, DESCARTES + aj(run, 'descartes') + (tiene(run, 'descartadora') ? 1 : 0)),
      tamMano: 0, escobas: 0, bonoDescarte: 0, ocultas: new Set(), log: [], estado: 'previa', jugadas: 0, descartados: 0 };
  }
  function reponer(r) {
    while (r.mano.length < r.tamMano && r.mazo.length) r.mano.push(r.mazo.shift());
  }

  // Figura para bonos, Monos y recuento (no para sumar 15: el valor de la carta no cambia).
  const esFigura = (run, c) => c.valor >= 8 || (!!run.imparesFigura && c.valor % 2 === 1) || (!!run.paresFigura && c.valor % 2 === 0);

  function recuento(run, cartas, escobas) {
    const mojada = mojados(run).includes(7);
    const sietes = cartas.filter(c => c.valor === 7).length * (activo(run, 'sietebello') ? 2 : 1);
    const figuras = cartas.filter(c => esFigura(run, c)).length;
    const puntos = { sietes: !mojada && sietes >= 3, cartas: cartas.length >= 15, escobas: escobas >= 1, figuras: figuras >= 3 };
    const n = Object.values(puntos).filter(Boolean).length;
    return { puntos, n, mult: 1 + n * (activo(run, 'abuelo') ? 1 : 0.5) };
  }

  const tipoJugada = n => n <= 2 ? 'pareja' : n === 3 ? 'terna' : n === 4 ? 'cuaterna' : 'escoba';
  // Cuánto tiene que sumar una mano: 15, o 10 con La Devaluación (manos más cortas, menos puntos).
  const meta = run => maldito(run, 'inflacion') ? 10 : 15;
  const sumaValida = (run, s) => s === meta(run) || (activo(run, 'margen') && Math.abs(s - meta(run)) === 1);
  const suma = cartas => cartas.reduce((a, c) => a + c.valor, 0);
  // Sumas posibles de una selección: con La Corte, cada figura (incluidas pares/impares mejorados) puede valer 5.
  function sumas(run, cartas) {
    let res = new Set([suma(cartas.filter(c => !c.comodin))]);
    // Comodín: vale cualquier número del 1 al 10.
    cartas.filter(c => c.comodin).forEach(() => { const n = new Set(); res.forEach(t => { for (let v = 1; v <= 10; v++) n.add(t + v); }); res = n; });
    // El 67: un 6 y un 7 solos suman lo que pida la mano (15, o 10 con La Devaluación).
    const seis7 = run && activo(run, 'seissiete') && cartas.length === 2 && cartas.some(c => c.valor === 6) && cartas.some(c => c.valor === 7);
    if (seis7) res.add(meta(run));
    if (!run || !activo(run, 'corte')) return [...res];
    const figs = cartas.filter(c => !c.comodin && esFigura(run, c)).map(c => c.valor - 5), out = new Set(res);
    res.forEach(s => { for (let m = 0; m < (1 << figs.length); m++) { let t = s; figs.forEach((d, i) => { if (m & (1 << i)) t -= d; }); out.add(t); } });
    return [...out];
  }
  const valeSuma = (run, cartas) => sumas(run, cartas).some(x => sumaValida(run, x));
  // La suma a mostrar: la que vale si hay una, si no la normal.
  const sumaVista = (run, cartas) => sumas(run, cartas).find(x => sumaValida(run, x)) ?? suma(cartas);

  // Valida una captura de cartas de la mano. Devuelve motivo de error o null.
  function errorCaptura(run, r, cartas) {
    if (cartas.length < 2) return 'Elegí al menos dos cartas';
    if (r.capturas <= 0) return 'No te quedan manos';
    if (!valeSuma(run, cartas)) return `Suma ${suma(cartas)}, tiene que ser ${meta(run)}`;
    if (maldito(run, 'sacristan') && cartas.length === 2) return 'El Sacristán prohíbe las Parejas';
    if (maldito(run, 'comisario') && cartas.length >= 5) return 'El Comisario prohíbe las Escobas';
    const moj = mojados(run).find(n => cartas.some(c => c.valor === n));
    if (moj != null) return `Carta Mojada: los ${moj} no se pueden jugar`;
    if (maldito(run, 'viuda') && cartas.some(c => c.valor === 10)) return 'La Viuda: los reyes no se pueden jugar';
    if (maldito(run, 'alguacil') && cartas.length > 4) return 'El Alguacil: máximo 4 cartas';
    if (maldito(run, 'prestamista') && run.plata < 1) return 'El Prestamista: no tenés monedas para jugar';
    return null;
  }

  // Calcula el puntaje de una captura sin aplicarla. "pasos" detalla la cuenta para animarla.
  function puntuar(run, r, cartas) {
    const tipo = tipoJugada(cartas.length);
    const J = JUGADAS[tipo], b = base(run, tipo), lvl = b.lvl;
    let fichas = b.fichas, mult = b.mult;
    const detalle = [], pasos = [{ k: 'jugada', txt: `${J.nombre}${lvl ? ' rango ' + (lvl + 1) : ''}`, f: fichas, m: mult }];
    const suma = (k, extra) => { pasos.push({ k, ...extra }); if (extra.f) fichas += extra.f; if (extra.m) mult += extra.m; if (extra.x) mult *= extra.x; };
    const cura = maldito(run, 'cura'), avaro = maldito(run, 'avaro');
    for (const c of cartas) {
      const nula = cura && c.palo === 'oros';
      suma('carta', { id: c.id, f: nula ? 0 : fichasCarta(run, c) + ((run.paloFichas || {})[c.palo] || 0), ...(nula ? { mal: 'cura' } : {}) });
      if (c.mejora === 'bordada') suma('carta', { id: c.id, f: 30, txt: 'Bordada' });
      if (c.mejora === 'marcada') suma('carta', avaro ? { id: c.id, mal: 'avaro' } : { id: c.id, m: 4, txt: 'Marcada' });
    }
    if (r.bonoDescarte) suma('mono', { id: 'descartadora', f: r.bonoDescarte });
    const mismoPalo = cartas.every(c => c.palo === cartas[0].palo);
    if (mismoPalo) { suma('bono', { txt: 'Mismo palo', f: BONO_PALO.fichas, m: BONO_PALO.mult }); detalle.push('Mismo palo'); }
    if (run.primeraX2 && !r.jugadas) suma('bono', { txt: 'Primera Mano', x: 2 });
    const figs = cartas.filter(c => esFigura(run, c)), ids = new Set(cartas.map(c => c.id)), resto = r.mano.filter(c => !ids.has(c.id));
    // Cada Mono, en el orden de la fila. Cada carta que lo dispara es un paso propio (la animación la marca).
    for (const e of efectos(run)) {
      const id = e.src, add = x => suma('mono', { id, ...(e.por ? { por: e.por } : {}), ...x });
      switch (e.id) {
        case 'contable': add({ f: 3 * cartas.length }); break;
        case 'patron': figs.forEach(c => add({ f: 15, en: c.id })); break;
        case 'caballerizo': figs.forEach(c => add({ m: 4, en: c.id })); break;
        case 'monaguillo': cartas.filter(c => c.palo === 'copas').forEach(c => add({ m: 3, en: c.id })); break;
        case 'manollena': resto.forEach(c => add({ m: 1, en: c.id, enMano: true })); break;
        case 'abuela': resto.forEach(c => add({ f: c.valor, en: c.id, enMano: true })); break;
        case 'barrendero': if (tipo === 'escoba') add({ m: 12 }); break;
        case 'gloton': if (run.glotonMult) add({ m: run.glotonMult }); break;
        case 'buscavidas': if (run.buscavidasMult) add({ m: run.buscavidasMult }); break;
        case 'equilibrista': if (new Set(cartas.map(c => c.palo)).size === 4) add({ x: 3, todas: true }); break;
        case 'sietebello': cartas.filter(c => c.valor === 7).forEach(c => add({ x: 2, en: c.id })); break;
        case 'dona': if (tipo === 'pareja') add({ x: 3 }); break;
        case 'rey': { const k = cartas.find(c => c.valor === 10); if (k) add({ x: 2, en: k.id }); break; }
        case 'tahur': if (e.i) add({ m: 2 * e.i }); break;
        case 'changarin': if (tipo === 'pareja') add({ f: 30 }); break;
        case 'mezquino': if (cartas.length === 2 && !r.descartados) add({ x: 2 }); break;
        case 'pibe': { const u = cartas.find(c => c.valor === 1); if (u) add({ m: 3, en: u.id }); break; }
        case 'rematador': if (r.capturas === 1) add({ x: 3 }); break;
        case 'coleccionista': { const n = run.baraja.filter(c => c.mejora).length; if (n) add({ m: n }); break; }
        case 'elmono': add({ x: 4, todas: true }); break;
        case 'bandoneonista': if (mismoPalo) add({ m: 10, todas: true }); break;
        default: {
          const f = (MONOS.find(x => x.id === e.id) || {}).fam; if (!f) break;
          const k = f.t === 'f' ? 'f' : f.t === 'm' ? 'm' : 'x';
          if (f.palo) { const cs = cartas.filter(c => c.palo === f.palo); if (f.t === 'xc') cs.forEach(c => add({ x: f.v, en: c.id })); else if (f.t === 'x') { if (cs.length >= 2) add({ x: f.v, todas: true }); } else cs.forEach(c => add({ [k]: f.v, en: c.id })); }
          else if (f.jugada === tipo) add({ [k]: f.v });
        }
      }
    }
    const rec = recuento(run, r.capturadas.concat(cartas), r.escobas + (tipo === 'escoba' ? 1 : 0));
    let total = Math.round(fichas * mult * rec.mult);
    if (maldito(run, 'fiscal') && !r.jugadas) { pasos.push({ k: 'mal', id: 'fiscal', txt: 'El Fiscal: no suma' }); total = 0; }
    return { tipo, nombre: J.nombre, fichas, mult, recMult: rec.mult, total, detalle, pasos };
  }

  // Monedas que dan las cartas jugadas (Usurero por cada oro, cartas doradas salvo con El Avaro).
  function monedasDeCartas(run, cartas) {
    let n = veces(run, 'usurero') * cartas.filter(c => c.palo === 'oros').length;
    if (!maldito(run, 'avaro')) n += 2 * cartas.filter(c => c.mejora === 'dorada').length;
    return n;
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
    run.usos = run.usos || {}; run.usos[p.tipo] = (run.usos[p.tipo] || 0) + 1;
    run.usosPalo = run.usosPalo || {}; cartas.forEach(c => { run.usosPalo[c.palo] = (run.usosPalo[c.palo] || 0) + 1; });
    if (maldito(run, 'prestamista')) run.plata -= 1;
    run.plata += monedasDeCartas(run, cartas);
    if (p.tipo === 'escoba') run.glotonMult += veces(run, 'gloton');
    const antes = r.figuras || 0; r.figuras = antes + cartas.filter(c => esFigura(run, c)).length;
    if (activo(run, 'sota') && antes < 3 && r.figuras >= 3) { r.capturas += veces(run, 'sota'); r.log.unshift('La Sota: +1 Mano'); }
    r.jugadas++;
    r.mano.forEach(c => { delete c.comodin; }); run.baraja.forEach(c => { delete c.comodin; });
    // Resumen de la partida (se muestra al perder y en la imagen de Compartir).
    const z = run.resumen = run.resumen || { puntos: 0, mejor: 0, jugadas: {}, manos: 0, rondas: 0, monedas: 0 };
    z.puntos += p.total; z.mejor = Math.max(z.mejor, p.total); z.manos++; z.jugadas[p.tipo] = (z.jugadas[p.tipo] || 0) + 1;
    // La Tormenta: después de la Mano se va una carta al azar de la mano (antes de reponer).
    r.tormenta = null;
    if (maldito(run, 'tormenta') && r.mano.length && r.puntos < r.objetivo) {
      const c = r.mano[Math.floor(run.rand() * r.mano.length)];
      r.mano = r.mano.filter(x => x !== c); r.ocultas.delete(c.id); r.tormenta = c;
    }
    // Skibidi: tu mano vuelve al mazo, se mezcla y robás una mano nueva.
    r.skibidi = false;
    if (maldito(run, 'skibidi') && r.puntos < r.objetivo && r.mano.length) {
      r.mazo = shuffle(r.mazo.concat(r.mano), run.rand); r.mano = []; r.ocultas.clear(); r.skibidi = true;
    }
    r.log.unshift(`${p.nombre}${p.detalle.length ? ' + ' + p.detalle.join(' + ') : ''}: ${p.fichas} x ${p.mult}${p.recMult > 1 ? ' x ' + String(p.recMult).replace('.', ',') : ''} = ${p.total}`);
    reponer(r);
    evaluar(run, r);
    return { ok: true, p, tormenta: r.tormenta, skibidi: r.skibidi };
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
    if (maldito(run, 'contrabandista') && run.plata < 1) return { error: 'El Contrabandista: no tenés monedas para descartar' };
    if (!cartas.length || cartas.length > MAX_DESCARTE) return { error: `Descartá de 1 a ${MAX_DESCARTE} cartas` };
    const ids = new Set(cartas.map(c => c.id));
    r.mano = r.mano.filter(c => !ids.has(c.id));
    cartas.forEach(c => r.ocultas.delete(c.id));
    r.descartes--; r.descartados = (r.descartados || 0) + 1;
    if (maldito(run, 'contrabandista')) run.plata -= 1;
    if (activo(run, 'descartadora')) r.bonoDescarte += 10 * veces(run, 'descartadora');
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

  // Vender en plena ronda: Monos (salvo que la dificultad no deje) o consumibles.
  const puedeVender = run => (run.monos.length > 0 && !run.invendibles) || (run.consumibles || []).length > 0;
  // Después de vender o usar algo en plena ronda. Con consumibles en la mano todavía puede haber salida.
  function revisar(run) {
    if (run.r && run.r.estado === 'jugando' && !(run.consumibles || []).length) evaluar(run, run.r);
  }
  function evaluar(run, r) {
    if (r.puntos >= r.objetivo) { r.estado = 'ganada'; return; }
    if (r.capturas <= 0) { r.estado = 'perdida'; r.motivo = 'Te quedaste sin manos'; return; }
    // El Prestamista sin monedas: si no queda nada para vender, los Descartes no salvan y la ronda se pierde ahí.
    if (maldito(run, 'prestamista') && run.plata < 1 && !puedeVender(run)) { r.estado = 'perdida'; r.motivo = 'El Prestamista: te quedaste sin monedas'; return; }
    const puedeDescartar = r.descartes > 0 && r.mano.length > 0 && r.mazo.length > 0;
    // Sin jugadas ni Descartes se pierde la ronda: la única salida a una mano trabada son los Descartes.
    // Si faltan monedas pero hay algo para vender, la mano cuenta como posible.
    if (!puedeDescartar && opciones({ ...run, plata: Math.max(1, run.plata) }, r).length === 0) { r.estado = 'perdida'; r.motivo = 'No hay manos posibles ni Descartes'; }
  }

  // Devuelve el detalle del cobro para mostrarlo paso a paso.
  function cobrar(run, r) {
    const partes = [
      { txt: `Premio de la ronda (${NOMBRE_RONDA[run.ronda]})`, n: PREMIO_RONDA[run.ronda] },
      { txt: `Manos sin jugar (${r.capturas} x 1)`, n: r.capturas },
      { txt: `Interés: 1 por cada 5 ahorradas, hasta ${run.interesMax || 5}`, n: Math.min(run.interesMax || 5, Math.floor(run.plata / 5)) },
    ];
    if (activo(run, 'tendera') && r.descartes > 0) partes.push({ txt: `La Tendera (${r.descartes} Descartes)`, n: 2 * r.descartes * veces(run, 'tendera'), tendera: true });
    let premio = partes.reduce((a, p) => a + p.n, 0);
    if (run.mitad) { const m = Math.ceil(premio / 2); partes.push({ txt: run.mazo === 'amarillo' ? 'Mazo amarillo: la mitad' : 'Mitad de monedas', n: m - premio, mitad: true }); premio = m; }
    run.plata += premio;
    // Las partidas guardadas antes de contar esto no lo tienen: ahí no se muestra.
    const z = run.resumen; if (z && z.rondas != null) { z.rondas++; z.monedas += premio; }
    return { premio, partes };
  }

  function avanzar(run) {
    run.ronda++;
    if (run.ronda > 2) { run.ronda = 0; run.plaza++; }
  }

  function nombreCarta(c) {
    return `${FIGURA[c.valor] ? FIGURA[c.valor] + ' (' + c.valor + ')' : c.valor} de ${c.palo}`;
  }

  // Premio por saltar la Ronda 1 o la Ronda 2: uno al azar.
  const monedasMitad = (run, n) => run.mitad ? Math.ceil(n / 2) : n;
  const MEJORAS = { dorada: 'da 2 monedas al jugarla', marcada: '+4 mult al jugarla', bordada: '+30 fichas al jugarla' };
  function promesa(run) {
    const pool = [], az = azar(run, `premio:${run.plaza}-${run.ronda}`);
    run.rand = az.rand();
    const bolsa = monedasMitad(run, 8);
    pool.push({ id: 'bolsa', n: bolsa, nombre: `${bolsa} monedas`, desc: `Ganás ${bolsa} monedas` });
    const jug = az.uno('jugada', Object.keys(JUGADAS)), b = base(run, jug);
    pool.push({ id: 'refran', jugada: jug, nombre: `+1 ${JUGADAS[jug].nombre}`, desc: `Sube un rango la ${JUGADAS[jug].nombre}: +${b.upF} fichas y +${b.upM} mult` });
    const hueco = run.monos.length < run.huecos;
    const libres = MONOS.filter(m => !tiene(run, m.id) && libre(run, m) && aTiempo(run, m) && (m.rareza === 'Común' || m.rareza === 'Poco común'));
    if (libres.length && hueco) { const m = az.uno('mono', libres); pool.push({ id: 'mono', mono: m, nombre: m.nombre, desc: `Mono gratis. ${m.desc}` }); }
    const raros = MONOS.filter(m => !tiene(run, m.id) && libre(run, m) && aTiempo(run, m) && m.rareza === 'Raro');
    if (raros.length && hueco) { const m = az.uno('mono', raros); pool.push({ id: 'raro', mono: m, nombre: m.nombre, desc: `Mono raro gratis. ${m.desc}` }); }
    if (run.maldiciones.length) pool.push({ id: 'limpieza', nombre: 'Limpieza', desc: 'Quita tu Maldición más vieja' });
    pool.push({ id: 'vale', nombre: '+1 Descarte', desc: '+1 Descarte por ronda para el resto de la partida' });
    const mej = az.uno('mejora', Object.keys(MEJORAS));
    pool.push({ id: 'cartas', mejora: mej, nombre: `2 cartas ${mej}s`, desc: `Dos cartas al azar de tu baraja pasan a ser ${mej}s: ${MEJORAS[mej]}` });
    if (run.plata > 0) { const n = monedasMitad(run, Math.min(10, run.plata)); pool.push({ id: 'doble', n, nombre: 'Doble o nada', desc: `Ganás tantas monedas como tenés, hasta ${monedasMitad(run, 10)}` }); }
    if (!run.descuento) pool.push({ id: 'rebaja', nombre: 'Rebaja', desc: 'En la próxima tienda todo cuesta la mitad' });
    return az.uno('premio', pool);
  }

  function mejorar(run, mej, n) {
    const libres = shuffle(run.baraja.filter(c => !c.mejora), run.rand).slice(0, n);
    libres.forEach(c => { c.mejora = mej; });
    return libres.length;
  }

  // Lista de mejoras permanentes compradas, para mostrarlas al ver la baraja.
  function anotarPermanente(run, ico, txt) { (run.permanentes = run.permanentes || []).push({ ico, txt }); }
  function cumplirPromesa(run, p) {
    if (p.id === 'bolsa') run.plata += monedasMitad(run, 8);
    else if (p.id === 'refran') run.niveles[p.jugada]++;
    else if ((p.id === 'mono' || p.id === 'raro') && run.monos.length < run.huecos) run.monos.push(p.mono);
    else if (p.id === 'limpieza') run.maldiciones.shift();
    else if (p.id === 'vale') { run.vales.descartes++; anotarPermanente(run, 'vale', '+1 Descarte por ronda'); }
    else if (p.id === 'cartas') mejorar(run, p.mejora, 2);
    else if (p.id === 'doble') run.plata += monedasMitad(run, Math.min(10, run.plata));
    else if (p.id === 'rebaja') run.descuento = true;
  }

  function tienda(run) {
    // Cada vez que se baraja hay otro azar: run.vista cuenta las ofertas vistas en esta tienda (entrarTienda la pone en cero).
    run.vista = (run.vista || 0) + 1;
    const pool = [], az = azar(run, `tienda:${run.plaza}-${run.ronda}:${run.vista}`);
    run.rand = az.rand();
    const libres = MONOS.filter(c => !tiene(run, c.id) && libre(run, c) && aTiempo(run, c));
    // Con un Imán, los Monos de ese palo o jugada pesan 4 veces más.
    // Los Legendarios salen menos (40%).
    const peso = c => (atrae(run, afin(c)) ? 4 : 1) * (c.rareza === 'Legendario' ? .4 : 1);
    az.orden('mono', libres, c => c.id, peso).slice(0, 3).forEach(c => pool.push({ tipo: 'mono', item: c, precio: c.precio }));
    const imJ = (run.imanes || []).filter(m => m.jugada), imP = (run.imanes || []).filter(m => m.palo);
    const jug = imJ.length && az.n('iman-j') < .7 ? az.uno('iman-j2', imJ, m => m.jugada).jugada : az.uno('jugada', Object.keys(JUGADAS)), b = base(run, jug);
    pool.push({ tipo: 'refran', item: { id: jug, nombre: `+1 ${JUGADAS[jug].nombre}`, desc: `Sube un rango la ${JUGADAS[jug].nombre}: +${b.upF} fichas y +${b.upM} mult` }, precio: 3 });
    // Una carta: o mejora una de tu baraja, o se suma una nueva (siempre mejorada).
    const mej = az.uno('mejora', Object.keys(MEJORAS));
    if (az.n('carta') < .5) pool.push({ tipo: 'estampa', item: { id: mej, nombre: `Carta ${mej}`, desc: `Una carta al azar de tu baraja pasa a ser ${mej}: ${MEJORAS[mej]}` }, precio: 3 });
    else {
      const palo = imP.length && az.n('iman-p') < .7 ? az.uno('iman-p2', imP, m => m.palo).palo : az.uno('palo', PALOS), valor = 1 + Math.floor(az.n('valor') * 10);
      pool.push({ tipo: 'carta', item: { id: 'carta', carta: { palo, valor, mejora: mej }, nombre: nombreCarta({ palo, valor }), desc: `Se suma a tu baraja. Carta ${mej}: ${MEJORAS[mej]}` }, precio: 4 });
    }
    // Una mejora permanente al azar: de la partida (vale) o del mazo.
    // El cambio de palo tiene su propia frecuencia, para que se pueda armar un mazo de un solo palo.
    const perms = permanentes(run, az), cambio = perms.find(o => o.tipo === 'palo');
    pool.push(cambio && az.n('cambio') < CAMBIO_PALO ? cambio : az.uno('fija', perms.filter(o => o !== cambio), o => o.tipo === 'vale' ? o.item.id : o.tipo));
    // Un consumible: se guarda en tus 2 lugares y se usa cuando quieras.
    pool.push(az.uno('consumible', consumiblesTienda(az), o => o.item.id));
    marcarDestacado(run, pool);
    if (run.descuento) { pool.forEach(o => { o.precio = Math.max(1, Math.ceil(o.precio / 2)); o.rebaja = true; }); run.descuento = false; }
    return pool;
  }

  // Imanes: palo o jugada que un Mono favorece, y si alguno de tus imanes lo atrae.
  const AFIN = { monaguillo: { palo: 'copas' }, usurero: { palo: 'oros' }, changarin: { jugada: 'pareja' }, dona: { jugada: 'pareja' }, mezquino: { jugada: 'pareja' }, barrendero: { jugada: 'escoba' }, gloton: { jugada: 'escoba' } };
  const afin = m => m.fam || AFIN[m.id] || null;
  const atrae = (run, f) => !!f && (run.imanes || []).some(i => (i.palo && i.palo === f.palo) || (i.jugada && i.jugada === f.jugada));
  const SINGJ = { pareja: 'Parejas', terna: 'Ternas', cuaterna: 'Cuaternas', escoba: 'Escobas' };

  // ---------- Mejoras permanentes ----------
  const VALES = { capturas: '+1 Mano por ronda', descartes: '+1 Descarte por ronda', mano: '+1 carta en la mano', huecos: '+1 lugar para Monos', lugaresCons: '+1 lugar para consumibles' };
  function permanentes(run, az = azar(run, 'fijas')) {
    const out = Object.entries(VALES).map(([id, nombre]) => ({ tipo: 'vale', item: { id, nombre, desc: 'Mejora fija para el resto de la partida' }, precio: 8 }));
    // Del mazo: convertir un palo en otro (para aprovechar Monos de un palo).
    // Siempre entre palos que todavía están en la baraja, así cada compra acerca al mazo de un solo palo.
    const [de, a] = az.orden('de-a', PALOS.filter(p => run.baraja.some(c => c.palo === p)));
    if (a) out.push({ tipo: 'palo', item: { id: 'palo', de, a, nombre: `${cap(de)} → ${cap(a)}`, desc: `Todas tus cartas de ${de} pasan a ser de ${a}` }, precio: 6 });
    if (!run.imparesFigura) out.push({ tipo: 'impares', item: { id: 'impares', nombre: 'Impares = figuras', desc: 'El 1, 3, 5, 7 y 9 cuentan también como figuras (para bonos, Monos y recuento). Su número no cambia' }, precio: 8 });
    if (!run.paresFigura) out.push({ tipo: 'pares', item: { id: 'pares', nombre: 'Pares = figuras', desc: 'El 2, 4 y 6 cuentan también como figuras (para bonos, Monos y recuento). Su número no cambia' }, precio: 8 });
    const jug = az.uno('niveles', Object.keys(JUGADAS));
    out.push({ tipo: 'niveles', item: { id: jug, nombre: `+3 ${JUGADAS[jug].nombre}`, desc: `Sube tres rangos la ${JUGADAS[jug].nombre} de una vez` }, precio: 7 });
    const masUsada = (Object.entries(run.usos || {}).sort((a, b) => b[1] - a[1])[0] || ['terna'])[0];
    out.push({ tipo: 'favorita', item: { id: masUsada, nombre: `+2 ${JUGADAS[masUsada].nombre}`, desc: `Tu mano más jugada (${JUGADAS[masUsada].nombre}) sube dos rangos` }, precio: 6 });
    // +1 Descarte −1 Mano: sacada del juego (Joaquín, 18 dic: nadie la compraría en vez de +1 Descarte). Las compras de partidas guardadas siguen andando (comprar).
    const imP = (run.imanes || []).filter(m => m.palo);
    const pf = imP.length && az.n('fichas-iman') < .7 ? imP[0].palo : az.uno('fichas-palo', PALOS);
    // Imán: lo que más jugás (palo o jugada) aparece más seguido en la tienda.
    const masPalo = (Object.entries(run.usosPalo || {}).sort((a, b) => b[1] - a[1])[0] || [az.uno('iman-palo', PALOS)])[0];
    const im = az.n('iman') < .5 ? { palo: masPalo } : { jugada: masUsada };
    if (!atrae(run, im)) out.push({ tipo: 'iman', item: { id: 'iman', ...im, nombre: im.palo ? `Imán de ${im.palo}` : `Imán de ${SINGJ[im.jugada]}`, desc: `Tu ${im.palo ? 'palo' : 'mano'} más jugado: los Monos y mejoras de ${im.palo || SINGJ[im.jugada]} salen mucho más seguido en la tienda` }, precio: 5 });
    if (az.n('fichas') < .5) out.push({ tipo: 'palofichas', item: { id: 'palofichas', palo: pf, nombre: `${cap(pf)} +5 fichas`, desc: `Las cartas de ${pf} dan +5 fichas al jugarlas` }, precio: 6 });
    else out.push({ tipo: 'palofichas', item: { id: 'palofichas', palo: null, nombre: 'Un palo +5 fichas', desc: 'Elegí un palo: sus cartas dan +5 fichas al jugarlas' }, precio: 9 });
    out.push({ tipo: 'interes', item: { id: 'interes', nombre: 'Más ahorro', desc: `El interés llega hasta ${(run.interesMax || 5) + 1} monedas` }, precio: 7 });
    if (!run.primeraX2) out.push({ tipo: 'primera', item: { id: 'primera', nombre: 'Primera Mano x2', desc: 'La primera Mano de cada ronda da x2 mult' }, precio: 8 });
    return out;
  }
  const CAMBIO_PALO = 1 / 8; // en cuántas tiendas sale "todas tus cartas de un palo pasan a otro"
  const cap = t => t.charAt(0).toUpperCase() + t.slice(1);

  // ---------- Consumibles: 2 lugares, se usan una vez ----------
  const LUGARES_CONSUMIBLE = 2;
  const lugaresCons = run => run.lugaresCons || LUGARES_CONSUMIBLE;
  const CONSUMIBLES = {
    descarte: { desc: '+1 Descarte en esta ronda', precio: 3 },
    sello: { desc: 'La carta elegida pasa a ser {m}', precio: 3, carta: true },
    tinte: { desc: 'La carta elegida pasa a ser de {p}', precio: 3, carta: true },
    mas1: { desc: '+1 al número de la carta elegida', precio: 3, carta: true },
    menos1: { desc: '−1 al número de la carta elegida', precio: 3, carta: true },
    jefe: { desc: 'El próximo Jefe trae otra Maldición, al azar', precio: 4 },
    duplicar: { desc: 'Copia la carta elegida a tu mano (y queda en tu baraja)', precio: 4, carta: true },
    quemar: { desc: 'Saca para siempre la carta elegida de tu baraja', precio: 3, carta: true },
    mano: { desc: '+1 Mano en esta ronda', precio: 4 },
    cambiomono: { desc: 'Tu primer Mono se transforma en otro de la misma rareza', precio: 3 },
    comodin: { desc: 'La carta elegida vale el número que necesites en tu próxima Mano', precio: 4, carta: true },
  };
  function consumiblesTienda(az) {
    return Object.entries(CONSUMIBLES).map(([id, c]) => {
      const item = { id, desc: c.desc };
      if (id === 'sello') { item.mejora = az.uno('sello', Object.keys(MEJORAS)); item.desc = c.desc.replace('{m}', `${item.mejora}: ${MEJORAS[item.mejora]}`); }
      if (id === 'tinte') { item.palo = az.uno('tinte', PALOS); item.desc = c.desc.replace('{p}', item.palo); }
      item.nombre = item.desc;
      return { tipo: 'consumible', item, precio: c.precio };
    });
  }
  // Se puede usar ahora? Devuelve el motivo si no.
  function trabaConsumible(run, it, cartas) {
    const r = run.r, enJuego = r && r.estado === 'jugando';
    if (it.id === 'descarte' || it.id === 'mano') return enJuego ? null : 'Se usa durante una ronda';
    if (it.id === 'cambiomono') return run.monos.length ? (otrosMonos(run, run.monos[0]).length ? null : 'No hay otro Mono de esa rareza') : 'No tenés Monos';
    if (it.id === 'jefe') return run.ronda === 2 && enJuego ? 'El Jefe ya está en juego' : null;
    if (CONSUMIBLES[it.id].carta) {
      if (!enJuego) return 'Se usa durante una ronda';
      if (!cartas || cartas.length !== 1) return 'Elegí una carta de tu mano';
      if (it.id === 'mas1' && cartas[0].valor >= 10) return 'No se puede con un 10';
      if (it.id === 'menos1' && cartas[0].valor <= 1) return 'No se puede con un 1';
    }
    return null;
  }
  const otrosMonos = (run, m) => MONOS.filter(x => x.rareza === m.rareza && !tiene(run, x.id) && libre(run, x));
  function usarConsumible(run, i, cartas) {
    const it = (run.consumibles || [])[i];
    if (!it) return { error: 'No está' };
    const traba = trabaConsumible(run, it, cartas);
    if (traba) return { error: traba };
    const c = cartas && cartas[0];
    if (it.id === 'descarte') run.r.descartes++;
    else if (it.id === 'mano') run.r.capturas++;
    else if (it.id === 'duplicar') { const n = { ...c, id: Math.max(...run.baraja.map(x => x.id)) + 1 }; delete n.comodin; run.baraja.push(n); run.r.mano.push(n); }
    else if (it.id === 'quemar') { run.baraja = run.baraja.filter(x => x.id !== c.id); run.r.mano = run.r.mano.filter(x => x.id !== c.id); run.r.ocultas.delete(c.id); reponer(run.r); }
    else if (it.id === 'comodin') c.comodin = true;
    else if (it.id === 'cambiomono') { const os = otrosMonos(run, run.monos[0]); const n = os[Math.floor(run.rand() * os.length)]; const ms = run.monos.slice(); ms[0] = n; run.monos = ms; it.nuevo = n; }
    else if (it.id === 'sello') c.mejora = it.mejora;
    else if (it.id === 'tinte') c.palo = it.palo;
    else if (it.id === 'mas1') c.valor++;
    else if (it.id === 'menos1') c.valor--;
    else if (it.id === 'jefe') {
      const plaza = run.plaza;
      const actual = caciqueDePlaza(run, plaza), otra = run.dobleJefe ? jefesDePlaza(run, plaza)[1] : null;
      const otras = malsLibres(run, plaza).filter(m => m.id !== baseMal(actual) && (!otra || (m.id !== baseMal(otra) && !prohibida(m.id, baseMal(otra)))));
      run.cambiosJefe = (run.cambiosJefe || 0) + 1;
      run.caciques[plaza - 1] = sortearMal(run, otras, `jefe:${plaza}:${run.cambiosJefe}`);
    }
    run.consumibles.splice(i, 1);
    revisar(run);
    return { ok: true, it };
  }

  // Vender un consumible: la mitad de lo que costó (mínimo 1).
  const precioVentaCons = it => Math.max(1, Math.floor((it.precio || 3) / 2));
  function venderConsumible(run, i) {
    const it = (run.consumibles || [])[i];
    if (!it) return { error: 'No está' };
    run.consumibles.splice(i, 1); run.plata += precioVentaCons(it);
    revisar(run);
    return { ok: true, plata: precioVentaCons(it) };
  }

  // Destaca una oferta: un Mono raro o legendario si hay; si no, la que más conviene ahora.
  function marcarDestacado(run, pool) {
    pool.forEach(o => { delete o.destacado; });
    const raro = pool.find(o => o.tipo === 'mono' && (o.item.rareza === 'Raro' || o.item.rareza === 'Legendario'));
    if (raro) { raro.destacado = 'raro'; return; }
    if (run.plaza > 2) return;
    const hay = run.monos.length < run.huecos;
    const masUsada = Object.entries(run.usos || {}).sort((a, b) => b[1] - a[1])[0];
    const rec = (hay && pool.filter(o => o.tipo === 'mono' && o.precio <= run.plata).sort((a, b) => b.precio - a.precio)[0])
      || (masUsada && pool.find(o => o.tipo === 'refran' && o.item.id === masUsada[0] && o.precio <= run.plata))
      || pool.filter(o => o.precio <= run.plata).sort((a, b) => b.precio - a.precio)[0];
    if (rec) rec.destacado = 'recomendado';
  }

  // Al entrar a la tienda: precio de la Limpieza de esta visita (renovar ofertas no la repone).
  const PRECIO_LIMPIEZA = 4;
  function entrarTienda(run) {
    run.vista = 0;
    run.limpieza = { precio: run.descuento ? Math.ceil(PRECIO_LIMPIEZA / 2) : PRECIO_LIMPIEZA, usada: false };
    return tienda(run);
  }
  function limpiar(run, id) {
    const l = run.limpieza;
    if (!l || l.usada) return { error: 'Ya quitaste una Maldición en esta tienda' };
    if (!run.maldiciones.includes(id)) return { error: 'No tenés esa Maldición' };
    if (run.plata < l.precio) return { error: 'No te alcanzan las monedas' };
    run.maldiciones = run.maldiciones.filter(m => m !== id);
    run.plata -= l.precio; l.usada = true;
    return { ok: true };
  }

  function comprar(run, oferta, extra) {
    if (run.plata < oferta.precio) return { error: 'No te alcanzan las monedas' };
    if (oferta.tipo === 'mono') {
      if (run.monos.length >= run.huecos) return { error: 'No tenés huecos libres' };
      run.monos.push(oferta.item);
    } else if (oferta.tipo === 'refran') run.niveles[oferta.item.id]++;
    else if (oferta.tipo === 'limpieza') {
      if (!run.maldiciones.length) return { error: 'No tenés Maldiciones' };
      const id = extra || run.maldiciones[0];
      run.maldiciones = run.maldiciones.filter(m => m !== id);
    } else if (oferta.tipo === 'estampa') {
      mejorar(run, oferta.item.id, 1);
    } else if (oferta.tipo === 'vale') { if (oferta.item.id === 'huecos') run.huecos++; else if (oferta.item.id === 'lugaresCons') run.lugaresCons = lugaresCons(run) + 1; else run.vales[oferta.item.id]++; }
    else if (oferta.tipo === 'palo') run.baraja.forEach(c => { if (c.palo === oferta.item.de) c.palo = oferta.item.a; });
    else if (oferta.tipo === 'impares') run.imparesFigura = true;
    else if (oferta.tipo === 'pares') run.paresFigura = true;
    else if (oferta.tipo === 'niveles') run.niveles[oferta.item.id] += 3;
    else if (oferta.tipo === 'favorita') run.niveles[oferta.item.id] += 2;
    else if (oferta.tipo === 'apuesta') { run.vales.descartes++; run.vales.capturas--; }
    else if (oferta.tipo === 'palofichas') {
      const pal = oferta.item.palo || extra; if (!PALOS.includes(pal)) return { error: 'Elegí un palo' };
      oferta.item.nombre = `${cap(pal)} +5 fichas`;
      run.paloFichas = run.paloFichas || {}; run.paloFichas[pal] = (run.paloFichas[pal] || 0) + 5;
    }
    else if (oferta.tipo === 'iman') { run.imanes = run.imanes || []; run.imanes.push(oferta.item.palo ? { palo: oferta.item.palo } : { jugada: oferta.item.jugada }); }
    else if (oferta.tipo === 'interes') run.interesMax = (run.interesMax || 5) + 1;
    else if (oferta.tipo === 'primera') run.primeraX2 = true;
    else if (oferta.tipo === 'consumible') {
      run.consumibles = run.consumibles || [];
      if (run.consumibles.length >= lugaresCons(run)) return { error: 'No tenés lugar para consumibles' };
      run.consumibles.push({ ...oferta.item, precio: oferta.precio });
    }
    else if (oferta.tipo === 'carta') run.baraja.push({ id: Math.max(...run.baraja.map(c => c.id)) + 1, ...oferta.item.carta });
    if (['vale', 'palo', 'impares', 'pares', 'niveles', 'favorita', 'apuesta', 'palofichas', 'interes', 'primera', 'iman'].includes(oferta.tipo)) anotarPermanente(run, oferta.tipo === 'niveles' || oferta.tipo === 'favorita' ? 'refran' : oferta.tipo, oferta.item.nombre);
    run.plata -= oferta.precio;
    oferta.vendida = true;
    return { ok: true };
  }

  // Reordenar: mueve un Mono un lugar a la izquierda (-1) o a la derecha (+1).
  function moverMono(run, id, d) {
    const i = run.monos.findIndex(m => m.id === id), j = i + d;
    if (i < 0 || j < 0 || j >= run.monos.length) return { error: 'No se puede mover' };
    const ms = run.monos.slice(); [ms[i], ms[j]] = [ms[j], ms[i]]; run.monos = ms;
    return { ok: true };
  }
  // Vender un Mono: devuelve la mitad de su precio (mínimo 1) y libera el hueco.
  const precioVenta = m => Math.max(1, Math.floor(m.precio / 2));
  function vender(run, id) {
    const m = run.monos.find(x => x.id === id);
    if (!m) return { error: 'No tenés ese Mono' };
    if (run.invendibles) return { error: 'En esta dificultad los Monos no se venden' };
    run.monos = run.monos.filter(x => x.id !== id);
    if (id === 'gloton') run.glotonMult = 0;
    if (id === 'buscavidas') run.buscavidasMult = 0;
    else if (tiene(run, 'buscavidas')) run.buscavidasMult = (run.buscavidasMult || 0) + 2;
    run.plata += precioVenta(m);
    revisar(run);
    return { ok: true, plata: precioVenta(m) };
  }

  // Las partidas empezadas antes de las seeds reciben una al retomarlas ("vieja…"): lo que ya salió está guardado y no cambia,
  // pero desde el principio no se pueden repetir, así que no muestran seed.
  const seedDe = run => /^vieja/.test(run.semilla || 'vieja') ? null : codigoSeed(run.semilla, run.bloqueados, run.mazo, run.dif || 1);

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
    const run = { ...o.run, semilla: o.run.semilla || 'vieja' + o.rand, rand: rng(o.rand), baraja: o.baraja, monos: o.monos.map(id => MONOS.find(m => m.id === id)).filter(Boolean) };
    if (o.r) run.r = { ...o.r, mazo: cartas(o.r.mazo), mano: cartas(o.r.mano), capturadas: cartas(o.r.capturadas), ocultas: new Set(o.r.ocultas) };
    // Partidas guardadas con la mano trabada de cuando existía "Cambiar mano": ahora esa ronda se pierde.
    if (run.r && run.r.atascada) { delete run.r.atascada; if (run.r.estado === 'jugando') evaluar(run, run.r); }
    revisar(run);
    return run;
  }

  const api = { REGLAS, BLOQUEABLES, seedNueva, codigoSeed, leerSeed, seedDe, malInfo, baseMal, mojados, DIFICULTADES, jefesDePlaza, permanentes, esXMult, aTiempo, mesaPrevia, LOGROS, efectos, activo, veces, moverMono, monedasDeCartas, lugaresCons, venderConsumible, precioVentaCons, esFigura, CONSUMIBLES, LUGARES_CONSUMIBLE, usarConsumible, trabaConsumible, marcarDestacado, entrarTienda, limpiar, PRECIO_LIMPIEZA, sumas, sumaVista, MEJORAS, BONO_FIGURA, serializar, restaurar, base, fichasCarta, jugarCiega, vender, precioVenta, meta, MAZOS, promesa, cumplirPromesa, PALOS, FIGURA, JUGADAS, BONO_PALO, BASES, NOMBRE_RONDA, MONOS, MALDICIONES, MAX_DESCARTE, nuevaPartida, empezarRonda, objetivo, puntuar, capturar, descartar, opciones, errorCaptura, cobrar, avanzar, tienda, comprar, caciqueDePlaza, recuento, nombreCarta, tiene, maldito, suma };
  if (typeof module !== 'undefined') module.exports = api; else root.Core = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
