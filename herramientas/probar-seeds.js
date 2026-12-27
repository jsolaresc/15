// Pruebas de las seeds: node herramientas/probar-seeds.js
// Con la misma seed, dos personas que juegan distinto tienen que cruzarse con los mismos Jefes, repartos y tiendas.
const assert = require('assert'), C = require('../src/core.js');
const N = 300, ids = os => os.map(o => o.tipo + ':' + (o.item.carta ? o.item.carta.palo + o.item.carta.valor : o.item.id));

// Códigos: ida y vuelta, y lo que la gente pega.
assert.deepStrictEqual([...C.MONOS, ...C.MALDICIONES].filter(x => x.logro).map(x => x.id).filter(id => !C.BLOQUEABLES.includes(id)), [], 'falta agregar al final de BLOQUEABLES');
for (let i = 0; i < 2000; i++) {
  const semilla = C.seedNueva(), bloqueados = C.BLOQUEABLES.filter(() => Math.random() < i % 3 / 2), mazo = C.MAZOS[i % C.MAZOS.length].id, dif = 1 + i % 5;
  const cod = C.codigoSeed(semilla, bloqueados, mazo, dif), todo = { semilla, bloqueados, mazo, dif };
  assert.deepStrictEqual(C.leerSeed(cod), todo);
  assert.deepStrictEqual(C.leerSeed(` ${cod.toLowerCase()} `), todo);
  assert.deepStrictEqual(C.leerSeed(`Así me fue en esta partida de Quinze\nSeed: ${cod}`), todo);
}
// Inventadas: valen con espacios, tildes y minúsculas; el mazo se elige y a todos les toca todo desbloqueado.
const inventada = semilla => ({ semilla, bloqueados: [], mazo: null, dif: null });
for (const [t, x] of [['Joaquín', 'JOAQUIN'], ['los pibes', 'LOSPIBES'], ['ensalada', 'ENSALADA'], ['Seed: los pibes', 'LOSPIBES'], ['K7QF2M', 'K7QF2M'], ['ñoquis 29', 'NOQUIS29']]) assert.deepStrictEqual(C.leerSeed(t), inventada(x));
assert.deepStrictEqual(C.leerSeed(C.codigoSeed('LOSPIBES', [], 'verde', 3)), { semilla: 'LOSPIBES', bloqueados: [], mazo: 'verde', dif: 3 });
// Los códigos del 27 dic (sin mazo ni dificultad) se reconocen, pero sin mazo.
assert.strictEqual(C.leerSeed('K7QF2M-UVUS').mazo, null); assert(C.leerSeed('K7QF2M-UVUS').bloqueados.length);
for (const mal of ['', '   ', '-ABCD', 'ABCDEF-', 'ABCDEF-A', 'ABCDEF-ABC', 'ABCDEF-A9', 'ABCDEF-9A', 'ABCDEF-ABAAAA', 'ABCDEF-AB99999', 'UNAPALABRALARGUISIMA', 'A-BBBB-CCCC']) assert.strictEqual(C.leerSeed(mal), null, mal);

// Dos partidas con la misma seed y decisiones distintas: una compra y baraja la tienda; la otra no toca nada.
let jefes = 0, repartos = 0, ofertas = 0, iguales = 0;
for (let i = 0; i < N; i++) {
  const s = 'P' + i, a = C.nuevaPartida(s, 'rojo'), b = C.nuevaPartida(s, 'rojo');
  for (let k = 0; k < 9; k++) {
    C.jefesDePlaza(a, a.plaza); C.jefesDePlaza(b, b.plaza);
    if (a.ronda < 2) assert.strictEqual(C.promesa(C.nuevaPartida(s, 'rojo')).id, C.promesa(C.nuevaPartida(s, 'rojo')).id);
    const ra = C.empezarRonda(a), rb = C.empezarRonda(b);
    repartos += ra.mano.map(c => c.id).join() === rb.mano.map(c => c.id).join();
    C.descartar(a, ra, ra.mano.slice(0, 3));
    a.r = b.r = null; C.avanzar(a); C.avanzar(b);
    const ta = ids(C.entrarTienda(a)), tb = ids(C.entrarTienda(b));
    ofertas += ta.length; iguales += ta.filter(x => tb.includes(x)).length;
    a.plata = 99; const t = C.tienda(a), m = t.find(o => o.tipo === 'mono'); if (m && a.monos.length < 5) C.comprar(a, m); // baraja y compra
  }
  jefes += a.caciques.join() === b.caciques.join();
}
const pct = (x, n) => (100 * x / n).toFixed(1) + '%';
console.log(`Jugando distinto: mismos Jefes ${pct(jefes, N)}, mismo reparto ${pct(repartos, N * 9)}, mismas ofertas ${pct(iguales, ofertas)}`);
assert.strictEqual(jefes, N); assert.strictEqual(repartos, N * 9); assert(iguales / ofertas > .85);

// Guardar y retomar en cualquier momento no cambia nada de lo que sigue.
for (let i = 0; i < N; i++) {
  let a = C.nuevaPartida('G' + i, 'quinze', 5), b = C.nuevaPartida('G' + i, 'quinze', 5);
  const vuelta = x => C.restaurar(JSON.parse(JSON.stringify(C.serializar(x))));
  for (let k = 0; k < 6; k++) {
    C.jefesDePlaza(a, a.plaza); C.jefesDePlaza(b, b.plaza); b = vuelta(b);
    C.empezarRonda(a); C.empezarRonda(b); b = vuelta(b);
    for (let j = 0; j < 4; j++) { const o = C.opciones(a, a.r)[0]; if (!o || a.r.estado !== 'jugando') break; C.capturar(a, a.r, o); C.capturar(b, b.r, b.r.mano.filter(c => o.some(x => x.id === c.id))); b = vuelta(b); }
    assert.deepStrictEqual(b.r.mano, a.r.mano); assert.strictEqual(b.r.puntos, a.r.puntos);
    a.r = b.r = null; C.avanzar(a); C.avanzar(b);
    assert.deepStrictEqual(ids(C.entrarTienda(b)), ids(C.entrarTienda(a))); b = vuelta(b);
    assert.deepStrictEqual(ids(C.tienda(b)), ids(C.tienda(a)));
  }
}
console.log('Todo bien');
