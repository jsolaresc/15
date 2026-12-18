// Uso: node herramientas/catalogo.js salida.png (después de python3 build.py): todas las cartas con código y nombre, para que Joaquín comente.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1640, height: 1200 }, deviceScaleFactor: 2, locale: 'es-AR' });
  await p.goto('file://' + require('path').resolve(__dirname, '../index.html') + '?prueba'); await p.waitForTimeout(800);
  await p.evaluate(() => {
    const it = (cod, html, nom) => `<div class="c">${html}<b>${cod}</b><i>${nom}</i></div>`;
    const R = ['Común', 'Poco común', 'Raro', 'Legendario'];
    const monos = [...Core.MONOS].sort((a, b) => R.indexOf(a.rareza) - R.indexOf(b.rareza)).map((m, i) => it('M' + (i + 1), mini('mono', m, { tag: 'span' }), m.nombre));
    const mals = Core.MALDICIONES.map((m, i) => it('J' + (i + 1), mini('mal', m, { tag: 'span' }), m.nombre + '<br><small>' + m.desc + '</small>'));
    const CN = { descarte: '+1 Descarte', sello: 'Sello (carta marcada)', tinte: 'Pincel (pasa a bastos)', mas1: '+1 a una carta', menos1: '−1 a una carta', jefe: 'Cambiar Jefe', duplicar: 'Duplicar', quemar: 'Destruir carta', mano: '+1 Mano', cambiomono: 'Cambiar Mono', comodin: 'Comodín' };
    const cons = Object.keys(Core.CONSUMIBLES).map((id, i) => it('C' + (i + 1), mini('cons', { id: 'c-' + id, item: { id, palo: 'bastos', mejora: 'marcada' } }, { tag: 'span' }), CN[id]));
    const F = [['vale', { item: { id: 'capturas' } }, '+1 Mano por ronda'], ['vale', { item: { id: 'descartes' } }, '+1 Descarte por ronda'], ['vale', { item: { id: 'mano' } }, '+1 carta en la mano'], ['vale', { item: { id: 'huecos' } }, '+1 lugar para Monos'], ['vale', { item: { id: 'lugaresCons' } }, '+1 lugar para consumibles'],
      ['refran', { jugada: 'terna', n: 1 }, '+1 Terna'], ['refran', { jugada: 'pareja', n: 2 }, '+2 a tu mano favorita'], ['refran', { jugada: 'escoba', n: 3 }, '+3 Escoba'],
      ['estampa', { item: { id: 'dorada' } }, 'Carta dorada'], ['estampa', { item: { id: 'marcada' } }, 'Carta marcada'], ['estampa', { item: { id: 'bordada' } }, 'Carta bordada'],
      ['palo', { item: { de: 'oros', a: 'copas' } }, 'Oros → Copas'], ['impares', {}, 'Impares = figuras'], ['pares', {}, 'Pares = figuras'], ['apuesta', {}, '+1 Descarte, −1 Mano'],
      ['iman', { item: { palo: 'copas' } }, 'Imán de copas'], ['iman', { item: { jugada: 'terna' } }, 'Imán de Ternas'], ['palofichas', { item: { palo: 'bastos' } }, 'Bastos +5 fichas'], ['palofichas', { item: {} }, 'Un palo +5 fichas (elegido)'],
      ['interes', {}, 'Más ahorro'], ['primera', {}, 'Primera Mano x2']];
    const mej = F.map(([id, x, nom], i) => it('F' + (i + 1), mini('obj', { id, ...x }, { tag: 'span' }), nom));
    const P = [['bolsa', { n: 8 }, '8 monedas'], ['refran', { jugada: 'pareja' }, '+1 Pareja'], ['mono', {}, 'Mono gratis (en juego se ve el Mono)'], ['raro', {}, 'Mono raro gratis'], ['limpieza', {}, 'Limpieza'], ['vale', {}, '+1 Descarte por ronda'], ['cartas', { mejora: 'dorada' }, '2 cartas doradas'], ['cartas', { mejora: 'marcada' }, '2 cartas marcadas'], ['cartas', { mejora: 'bordada' }, '2 cartas bordadas'], ['doble', { n: 5 }, 'Doble o nada'], ['rebaja', {}, 'Rebaja']];
    const prem = P.map(([id, x, nom], i) => it('P' + (i + 1), mini('prom', { id, ...x }, { tag: 'span' }), nom));
    const baraja = Core.PALOS.flatMap(palo => Array.from({ length: 10 }, (_, k) => ({ id: palo + k, palo, valor: k + 1, mejora: null })));
    const bar = baraja.map((c, i) => it('B' + (i + 1), `<div class="nb">${naipe(c, { tag: 'span' })}</div>`, Core.nombreCarta(c)));
    const sec = (t, a) => `<h2>${t}</h2><div class="g">${a.join('')}</div>`;
    document.body.innerHTML = `<style>html,body{height:auto!important;overflow:visible!important;position:static!important}body{background:#17382a;color:#f3ead6;font:13px Barlow Condensed,sans-serif;padding:16px 24px;margin:0}
      h1{font:700 30px Fraunces,serif;margin:0 0 4px}p.s{margin:0 0 6px;opacity:.75;font-size:15px}h2{font:700 20px Fraunces,serif;margin:18px 0 8px;border-bottom:1px solid #f3ead633;padding-bottom:4px}
      .g{display:grid;grid-template-columns:repeat(13,1fr);gap:14px 10px}.c{display:flex;flex-direction:column;align-items:center;text-align:center;gap:2px}.c .mini{--mw:96px}
      .c b{font-size:17px;color:#f1cf7f;margin-top:4px}.c i{font-style:normal;font-size:13px;line-height:1.15;max-width:116px}.c small{opacity:.7;font-size:11.5px}
      .nb{width:96px;position:relative}.nb .carta{display:block!important;position:relative!important;width:96px!important;height:auto!important;aspect-ratio:100/145;transform:none!important;left:auto!important;top:auto!important;margin:0!important}</style>
      <h1>Quinze · todas las cartas · 18 dic</h1><p class="s">Comentá por código (M = Monos, J = Jefes/Maldiciones, C = consumibles, F = mejoras fijas, P = premios por saltar, B = baraja).</p>`
      + sec('Monos (' + monos.length + ')', monos) + sec('Maldiciones de los Jefes (' + mals.length + ')', mals) + sec('Consumibles (' + cons.length + ')', cons) + sec('Mejoras fijas de la tienda (' + mej.length + ')', mej) + sec('Premios por saltar (' + prem.length + ')', prem) + sec('Baraja (40)', bar);
  });
  await p.waitForTimeout(1200);
  await p.screenshot({ path: process.argv[2], fullPage: true }); await b.close();
})();
