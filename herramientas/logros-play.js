// Arma la carpeta para "Importar logros" en Play Console: textos, traducciones e íconos de 512 px sacados del juego.
// Uso: python3 build.py && node herramientas/logros-play.js <carpeta>   (después se comprime sin subcarpetas)
// Formato: https://developer.android.com/games/pgs/integrate-achievements (CSV sin encabezado; nombre y descripción sin comas).
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const out = process.argv[2] || 'logros-play';
const BASE = 'en', LOCALES = { la: 'es-419', fr: 'fr-FR', it: 'it-IT', pt: 'pt-BR' }; // principal: el idioma predeterminado del juego en Play Juegos (en-US)
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const html = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8').replace('if (/debug/.test(location.hash))', 'window.__logros = { get Logros() { return Logros; }, I18N, T };\nif (/debug/.test(location.hash))');
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 512, height: 512 } });
  await p.route('http://localhost/', r => r.fulfill({ body: html, contentType: 'text/html' }));
  await p.route(u => u.hostname !== 'localhost', r => r.abort());
  p.on('pageerror', e => console.error(String(e)));
  await p.goto('http://localhost/', { waitUntil: 'domcontentloaded' });
  const textos = async l => p.evaluate(l => { const { Logros, I18N, T } = __logros; I18N.cambiar(l);
    return Logros.LISTA.map(x => ({ id: x.id, nombre: T(x.nombre), desc: T(x.desc).replace(/(\d)[,\u202f](?=\d{3})/g, '$1'), pts: x.pts, meta: x.meta, pasos: !!x.pasos, secreto: !!x.secreto })); }, l);
  const base = await textos(BASE);
  const csv = (n, filas) => { filas.forEach(f => f.forEach(c => { if (/[,"\n]/.test(String(c))) throw new Error('Coma o comilla en: ' + c); })); fs.writeFileSync(path.join(out, n), filas.map(f => f.join(',')).join('\n') + '\n'); };
  csv('AchievementsMetadata.csv', base.map((l, i) => [l.nombre, l.desc, l.pasos ? 'True' : 'False', l.pasos ? l.meta : '', l.secreto ? 'Hidden' : 'Revealed', l.pts, i + 1]));
  const loc = []; for (const [l, codigo] of Object.entries(LOCALES)) (await textos(l)).forEach((x, i) => loc.push([base[i].nombre, x.nombre, x.desc, codigo]));
  csv('AchievementsLocalizations.csv', loc);
  csv('AchievementsIconsMappings.csv', base.map(l => [l.nombre, l.id + '.png']));
  // Íconos: Play los recorta en círculo, así que el dibujo queda dentro y el color llega a los bordes.
  await p.evaluate(() => { document.body.innerHTML = '<style>body{margin:0}.medalla{width:512px!important;height:512px!important;border:0!important;border-radius:0!important;box-sizing:border-box}.medalla:not(.llena) img{width:76%!important;height:82%!important}</style><div id="ic"></div>'; });
  for (const l of base) {
    await p.evaluate(async id => { const { Logros } = __logros; document.getElementById('ic').innerHTML = Logros.medalla(Logros.LISTA.find(x => x.id === id)); const im = document.querySelector('#ic img'); if (im) await im.decode(); }, l.id);
    await p.screenshot({ path: path.join(out, l.id + '.png') });
  }
  await b.close(); console.log(base.length, 'logros,', base.reduce((t, l) => t + l.pts, 0), 'puntos');
})();
