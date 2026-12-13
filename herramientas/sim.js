// Simulación de equilibrio para "15" v2 (sin mesa). Uso: node sim.js [partidas] [mazo|todos]
const C = require('../src/core.js');

function mejorCaptura(run, r) {
  let best = null, bs = -1;
  for (const o of C.opciones(run, r)) { const s = C.puntuar(run, r, o).total; if (s > bs) { bs = s; best = o; } }
  return best ? { cartas: best, total: bs } : null;
}

// Descarta las cartas que no aparecen en ninguna captura posible (hasta el máximo), o las más altas.
function elegirDescarte(run, r) {
  const usadas = new Set(C.opciones(run, r).flat().map(c => c.id));
  let sobran = r.mano.filter(c => !usadas.has(c.id));
  if (!sobran.length) sobran = r.mano.slice().sort((a, b) => b.valor - a.valor);
  return sobran.slice(0, C.MAX_DESCARTE);
}

function jugarRonda(run, objetivoInfinito) {
  const r = C.empezarRonda(run);
  if (objetivoInfinito) r.objetivo = 1e12;
  let guard = 0;
  while (r.estado === 'jugando' && guard++ < 100) {
    if (r.atascada) { C.cambiarMano(run, r); continue; }
    const best = mejorCaptura(run, r);
    const flojo = !best || best.total < 70;
    if (flojo && r.descartes > 0 && r.mazo.length > 0) { C.descartar(run, r, elegirDescarte(run, r)); continue; }
    if (best) C.capturar(run, r, best.cartas);
    else break;
  }
  return r;
}

const ORDEN = { limpieza: 0, mono: 1, refran: 2, estampa: 3, vale: 4 };
function simular(n, conTienda, mazo) {
  const llegadas = {};
  for (let s = 1; s <= n; s++) {
    const run = C.nuevaPartida(s * 7919, mazo);
    while (run.plaza <= 6) {
      const r = jugarRonda(run);
      const key = `${run.plaza}-${C.NOMBRE_RONDA[run.ronda]}`;
      llegadas[key] = (llegadas[key] || 0) + 1;
      if (r.estado !== 'ganada') break;
      C.cobrar(run, r);
      if (conTienda) for (const o of C.tienda(run).sort((a, b) => ORDEN[a.tipo] - ORDEN[b.tipo])) {
        if (o.tipo === 'limpieza' && !run.maldiciones.length) continue;
        C.comprar(run, o);
      }
      C.avanzar(run);
      if (run.plaza > 6) llegadas.gana = (llegadas.gana || 0) + 1;
    }
  }
  return llegadas;
}

const n = +process.argv[2] || 300, arg = process.argv[3] || 'rojo';
for (const mazo of arg === 'todos' ? C.MAZOS.map(m => m.id) : [arg]) {
  console.log(`== Mazo ${mazo} ==`);
  for (const t of [false, true]) {
    const l = simular(n, t, mazo);
    console.log(t ? 'CON tienda' : 'SIN tienda');
    for (const [k, v] of Object.entries(l)) console.log('  llega a', k.padEnd(14), (100 * v / n).toFixed(0) + '%');
  }
  let tot = 0;
  for (let s = 1; s <= n; s++) { const run = C.nuevaPartida(s, mazo); tot += jugarRonda(run, true).puntos; }
  console.log('Puntaje medio de una ronda completa (baraja inicial):', Math.round(tot / n));
}
