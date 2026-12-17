// Bot que recorre el juego en un idioma y anota los textos sin traducir (necesita un servidor en localhost:8015). Uso: node herramientas/idiomas-bot.js en 2 [carpeta-capturas]
const { chromium } = require('playwright');
const lang = process.argv[2] || 'en', N = +(process.argv[3] || 3), shots = process.argv[4];
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 400, height: 860 }, deviceScaleFactor: 1, hasTouch: false });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  const url = `http://localhost:8015/index.html?prueba&faltan#debug`;
  await ctx.addInitScript(l => { if (!sessionStorage.getItem('ya')) { sessionStorage.setItem('ya', 1); localStorage.setItem('quince.ajustes', JSON.stringify({ idioma: l, musicaV: 3, rapida: true, movimiento: true })); } }, lang);
  await p.goto(url); await p.waitForTimeout(500);
  const w = ms => p.waitForTimeout(Math.min(ms, 250));
  const todas = new Set(); const juntar = async () => { (await p.evaluate(() => I18N.faltan())).forEach(x => todas.add(x)); require('fs').writeFileSync(`faltan-${lang}.json`, JSON.stringify([...todas].sort(), null, 1)); };
  const shot = async n => { if (shots) await p.screenshot({ path: `${shots}/${lang}-${n}.png` }); };
  const clickAll = async sel => { const n = await p.$$eval(sel, e => e.length); for (let i = 0; i < n; i++) { await p.evaluate(([s, i]) => { const e = document.querySelectorAll(s)[i]; if (e) e.click(); }, [sel, i]); await w(60); await p.evaluate(() => document.body.click()); } };
  await shot('inicio');
  // Cómo jugar
  await p.click('[data-ir=ayuda]'); await w(300); await shot('ayuda');
  for (let i = 0; i < 8; i++) { await p.evaluate(() => document.getElementById('pasoSig').click()); await w(150); }
  await p.evaluate(() => document.querySelector('#ayuda [data-volver]').click()); await w(300);
  // Configuración
  await p.click('[data-ir=ajustes]'); await w(300); await shot('ajustes');
  await p.evaluate(() => document.querySelector('#ajustes [data-volver]').click()); await w(300);
  // Colección
  await p.click('[data-ir=coleccion]'); await w(300);
  const tabs = await p.$$eval('#pestanas button', e => e.length);
  for (let t = 0; t < tabs; t++) { await p.evaluate(t => document.querySelectorAll('#pestanas button')[t].click(), t); await w(200); await shot('col' + t); await clickAll('#vitrina [data-tip]'); }
  await p.evaluate(() => document.querySelector('#coleccion [data-volver]').click()); await w(300);
  for (let partida = 0; partida < N; partida++) {
    await p.evaluate(() => document.getElementById('jugar').click()); await w(400);
    // Si ofrece Continuar/Nueva
    await p.evaluate(() => { const b = [...document.querySelectorAll('#hoja button')].find(x => /Nueva|New|Nouvelle|Nuova|Nova/.test(x.textContent)); if (b) { b.click(); b.click(); } }); await w(300);
    await p.evaluate(() => document.getElementById('mazoSig').click()); await w(100);
    for (let i = 0; i < partida % 6; i++) { await p.evaluate(() => document.getElementById('mazoSig').click()); await w(100); }
    await shot('mazos' + partida);
    await p.evaluate(() => document.getElementById('empezar').click()); await w(600);
    for (let paso = 0; paso < 150; paso++) { if (paso % 20 === 0) { console.log('p', partida, paso); await juntar(); }
      const st = await p.evaluate(() => { const r = window.__15.run; const vis = id => !document.getElementById(id).classList.contains('hide');
        return { juego: vis('juego'), tienda: vis('tienda'), hoja: vis('hoja'), estado: r && r.r && r.r.estado, fin: !r }; });
      if (st.hoja) {
        await shot('hoja' + partida + '-' + paso);
        await clickAll('#hoja [data-tip]');
        if (Math.random() < .5) { const ok = await p.evaluate(() => { const e = document.getElementById('saltar'); if (!e) return false; e.click(); const a = document.querySelector('#tip [data-acc="saltar"]'); if (a) { a.click(); return true; } document.body.click(); return false; }); await w(500); if (ok) { await shot('saltada' + partida + '-' + paso); continue; } }
        const r = await p.evaluate(() => { const ids = ['sigue', 'cobrar', 'pSeguir', 'otra', 'aInicio']; const bs = [...document.querySelectorAll('#hoja button.main, #hoja button')]; const t = bs.map(b => b.id + ':' + b.textContent).join('|'); const m = document.querySelector('#hoja button.main') || bs[0]; if (m) m.click(); return t; });
        await w(500);
        if (/otra|aInicio/.test(r) && !/sigue/.test(r)) break;
        continue;
      }
      if (st.tienda) {
        await shot('tienda' + partida + '-' + paso);
        await p.evaluate(() => { window.__15.run.plata = 60; window.__15.pintarTienda(); });
        await clickAll('#tienda [data-tip]');
        // comprar todo lo que se pueda
        for (let k = 0; k < 8; k++) {
          const ok = await p.evaluate(() => { const els = [...document.querySelectorAll('#ofertas [data-tip]')]; const e = els[Math.floor(Math.random() * els.length)]; if (!e) return false; e.click(); const a = document.querySelector('#tip [data-acc]:not([disabled])'); if (a) a.click(); else document.body.click(); return true; });
          await w(150); if (!ok) break;
        }
        await shot('tienda-b' + partida + '-' + paso);
        await clickAll('#tuyos [data-tip]');
        // usar consumibles / limpiar
        await p.evaluate(() => { document.querySelectorAll('#tuyos [data-tip]').forEach(e => { e.click(); const a = [...document.querySelectorAll('#tip [data-acc]')].find(x => /usar|limpiar/.test(x.dataset.acc)); if (a) a.click(); document.body.click(); }); });
        await p.evaluate(() => document.getElementById('renovar').click()); await w(200);
        await p.evaluate(() => document.getElementById('seguir').click()); await w(500);
        continue;
      }
      if (st.juego) {
        if (st.estado === 'previa' || !st.estado) {
          await clickAll('#juego [data-tip], #hoja [data-tip]'); await shot('previa' + partida + '-' + paso);
          // A veces salta la ronda (abre el tooltip del premio y cobra)
          if (Math.random() < .5) { const ok = await p.evaluate(() => { const e = document.querySelector('[data-tip^="saltar"]'); if (!e) return false; e.click(); const a = document.querySelector('#tip [data-acc="saltar"]'); if (a) { a.click(); return true; } return false; }); await w(500); if (ok) continue; }
          await p.evaluate(() => { const b = [...document.querySelectorAll('#juego button, #hoja button')].find(x => /^(Jugar|Play|Jouer|Gioca|Jogar)$/.test(x.textContent.trim())); if (b) b.click(); }); await w(500);
          continue;
        }
        if (paso % 7 === 1) { await clickAll('#juego [data-tip]'); await shot('juego' + partida + '-' + paso); }
        if (paso % 11 === 3) { await p.evaluate(() => document.getElementById('pausa').click()); await w(200); await p.evaluate(() => { const b = document.getElementById('pSeguir'); if (b) b.click(); }); }
        if (paso % 5 === 2) await p.evaluate(() => { const g = window.__15; if (g.run && g.run.r && g.run.plaza < 6 && true) g.run.plaza = 6; });
        if (paso % 3 === 2) await p.evaluate(() => { const r = window.__15.run.r; if (r && r.estado === 'jugando') r.objetivo = Math.min(r.objetivo, r.puntos + 10); });
        const jug = await p.evaluate(() => { const g = window.__15, run = g.run, r = run.r; const ops = g.Core.opciones(run, r);
          if (r.descartes > 0 && Math.random() < .25 && r.mazo.length) { const c = r.mano.slice(0, 2); return { ids: c.map(x => x.id), des: true }; }
          if (!ops.length) return { ids: r.mano.slice(0, 2).map(x => x.id), des: r.descartes > 0 };
          ops.sort((a, b) => b.length - a.length); return { ids: ops[0].map(c => c.id), des: false }; });
        for (const id of jug.ids) { await p.evaluate(id => { const e = document.querySelector(`#mano .carta[data-id="${id}"]`); if (e) e.click(); }, id); await w(30); }
        await p.evaluate(d => { const b = document.getElementById(d ? 'btnDes' : 'btnCap'); if (!b.disabled) b.click(); else document.querySelectorAll('#mano .carta[aria-pressed=true]').forEach(e => e.click()); }, jug.des);
        await w(900);
        continue;
      }
      await w(300);
      if (st.fin) break;
    }
    await p.evaluate(() => { const v = document.querySelector('#inicio'); }); await w(200);
    await juntar(); await p.goto(url); await w(400);
  }
  await juntar();
  console.log('faltan', todas.size, 'errores', errs.slice(0, 5));
  await b.close();
})();
