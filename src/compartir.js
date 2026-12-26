/* ---------- Compartir el resultado de la partida ----------
   Pedido de Joaquín (26 dic): al terminar una partida, un botón que comparte una imagen con el mazo, el nivel y los puntos,
   y el texto "Así me fue en esta partida de Quinze". Está en Ganaste y en Perdiste.
   En la app abre el menú de compartir de Android (Compartir.java); en la web, el del navegador, y si no tiene, baja la imagen. */
const Compartir = (() => {
  const W = 1080, H = 1350, TIPO = 'image/jpeg', ARCHIVO = 'quinze.jpg';
  const TIENDA = 'https://play.google.com/store/apps/details?id=com.ronavideogames.quinze';
  const cap = window.Capacitor, NATIVA = !!cap?.isNativePlatform?.();
  const PAPEL = '#f3ead6', TINTA = '#22180f', TINTA2 = '#6b5a45', ORO = '#e3a83a';
  const NUM = 'Fraunces,Georgia,serif', COND = '"Barlow Condensed",Barlow,sans-serif';

  const cargarImg = src => new Promise(ok => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src; });
  const pieza = n => cargarImg(getComputedStyle(document.documentElement).getPropertyValue('--m-' + n).trim().replace(/^url\(["']?|["']?\)$/g, ''));

  // Lo que se cuenta, anotado al terminar: después la partida puede seguir en Modo Infinito.
  function datos(gano) {
    const z = run.resumen || { puntos: 0, mejor: 0, jugadas: {} };
    const fav = Object.entries(z.jugadas).sort((a, b) => b[1] - a[1])[0];
    return {
      gano, nivel: run.plaza, ronda: run.ronda, infinito: run.plaza > Core.BASES.length, dif: run.dif || 1, continuos: run.continuos || 0,
      mazo: Core.MAZOS.find(m => m.id === run.mazo) || Core.MAZOS[0], monos: [...run.monos],
      puntos: z.puntos, mejor: z.mejor, fav: fav && { nombre: Core.JUGADAS[fav[0]].nombre, veces: fav[1] },
    };
  }

  // Achica la letra hasta que el texto entre en el ancho.
  function texto(g, t, x, y, { tam, peso = 800, fuente = NUM, color = TINTA, ancho = 1e4, alinear = 'left' }) {
    g.fillStyle = color; g.textAlign = alinear;
    do g.font = `${peso} ${tam}px ${fuente}`; while (g.measureText(t).width > ancho && --tam > 16);
    g.fillText(t, x, y);
    return g.measureText(t).width;
  }

  async function marcoFileteado(g) {
    const N = ['tl', 'tr', 'bl', 'br', 't-linea', 'b-linea', 'l-linea', 'r-linea', 't-orn', 'b-orn', 'l-orn', 'r-orn'];
    const P = Object.fromEntries(await Promise.all(N.map(async n => [n, await pieza(n)])));
    const s = .82, m = 14, L = 190 * s, A = 200 * s, B = 230 * s, x1 = W - m - L, y1 = H - m - B;
    const d = (n, x, y, w, h) => P[n] && g.drawImage(P[n], x, y, w, h);
    const ow = 205 * s, oh = 220 * s, ox = (W - ow) / 2, oy = (m + A + y1 - oh) / 2;
    for (const [n, y, h] of [['t', m, A], ['b', y1, B]]) {
      d(n + '-linea', m + L, y, ox - m - L, h); d(n + '-linea', ox + ow, y, x1 - ox - ow, h); d(n + '-orn', ox, y, ow, h);
    }
    for (const [n, x] of [['l', m], ['r', x1]]) {
      d(n + '-linea', x, m + A, L, oy - m - A); d(n + '-linea', x, oy + oh, L, y1 - oy - oh); d(n + '-orn', x, oy, L, oh);
    }
    d('tl', m, m, L, A); d('tr', x1, m, L, A); d('bl', m, y1, L, B); d('br', x1, y1, L, B);
  }

  // Dorso del mazo: el dibujo si lo tiene (Quinze) o el cuadriculado del juego con su color.
  async function dorso(g, mazo, x, y, w, h) {
    const a = arte('mazo-' + mazo.id), im = a && await cargarImg(a);
    g.save();
    g.shadowColor = '#0006'; g.shadowBlur = 18; g.shadowOffsetY = 8;
    g.beginPath(); g.roundRect(x, y, w, h, 18); g.fillStyle = PAPEL; g.fill(); g.shadowColor = 'transparent';
    if (im) { g.clip(); g.drawImage(im, x, y, w, h); }
    else {
      const b = 11; g.beginPath(); g.roundRect(x + b, y + b, w - 2 * b, h - 2 * b, 10); g.fillStyle = mazo.color; g.fill(); g.clip();
      g.strokeStyle = '#ffffff2e'; g.lineWidth = 3; g.beginPath();
      for (let k = -h; k < w + h; k += 26) { g.moveTo(x + k, y); g.lineTo(x + k + h, y + h); g.moveTo(x + k, y); g.lineTo(x + k - h, y + h); }
      g.stroke();
    }
    g.restore();
  }
  function filaEstrellas(g, n, cx, y, lado) {
    const p = new Path2D(document.querySelector('#i-estrella path').getAttribute('d')), x0 = cx - n * lado / 2;
    for (let i = 0; i < n; i++) { g.save(); g.translate(x0 + i * lado, y); g.scale(lado / 24, lado / 24); g.fillStyle = ORO; g.strokeStyle = '#8a5f1d'; g.lineWidth = 1.4; g.lineJoin = 'round'; g.fill(p); g.stroke(p); g.restore(); }
  }

  async function dibujar(d) {
    await Promise.all([`800 50px Fraunces`, `700 40px "Barlow Condensed"`].map(f => document.fonts.load(f).catch(() => {})));
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d'); g.textBaseline = 'alphabetic';
    const f = g.createRadialGradient(W / 2, H * .4, 0, W / 2, H * .4, H * .75);
    f.addColorStop(0, '#145238'); f.addColorStop(.65, '#0c3a28'); f.addColorStop(1, '#071f16');
    g.fillStyle = f; g.fillRect(0, 0, W, H);
    await marcoFileteado(g);
    const logo = $('logo'), lh = 500, lw = lh * logo.naturalWidth / logo.naturalHeight;
    g.drawImage(logo, (W - lw) / 2, 8, lw, lh);
    texto(g, T('Así me fue en esta partida'), W / 2, 484, { tam: 50, color: PAPEL, ancho: 800, alinear: 'center' });

    // Panel claro, como las ventanas del juego.
    const x = 122, w = W - 2 * x, y = 520, h = 676, X = x + 44, X2 = x + w - 44;
    g.save(); g.shadowColor = '#000a'; g.shadowBlur = 40; g.shadowOffsetY = 14; g.fillStyle = PAPEL; g.beginPath(); g.roundRect(x, y, w, h, 34); g.fill(); g.restore();
    await dorso(g, d.mazo, X, y + 40, 150, 217);
    const tx = X + 190, tw = X2 - tx;
    const nivel = T(`Nivel ${d.nivel}`), donde = d.infinito ? T('Modo Infinito') : d.gano ? nivel : T(Core.NOMBRE_RONDA[d.ronda]);
    texto(g, donde, tx, y + 78, { tam: 38, peso: 700, fuente: COND, color: TINTA2, ancho: tw });
    texto(g, d.gano ? T('¡Gané!') : nivel, tx, y + 172, { tam: 98, ancho: tw });
    filaEstrellas(g, d.dif, tx + d.dif * 25, y + 200, 50);

    const filas = [[T('Puntos en la partida'), numG(d.puntos)], [T('Mejor mano'), numG(d.mejor)], [T('Mano favorita'), d.fav ? `${T(d.fav.nombre)} ×${d.fav.veces}` : '—']];
    if (d.continuos) filas.push([T('Continuar usados'), String(d.continuos)]);
    const y0 = y + 280, monosH = d.monos.length ? 130 : 0, alto = (h - 280 - 26 - monosH) / filas.length;
    filas.forEach(([n, v], i) => {
      const b = y0 + alto * i + alto / 2 + 15;
      g.fillStyle = '#0000001f'; g.fillRect(X, y0 + alto * i, X2 - X, 2);
      const usado = texto(g, v, X2, b, { tam: 44, ancho: 400, alinear: 'right' });
      texto(g, n, X, b, { tam: 36, peso: 700, fuente: COND, color: TINTA2, ancho: X2 - X - usado - 24 });
    });
    if (d.monos.length) {
      const n = d.monos.length, paso = Math.min(98, (X2 - X - 80) / Math.max(1, n - 1)), my = y + h - 26 - 116;
      const mx = W / 2 - (paso * (n - 1) + 80) / 2;
      const ims = await Promise.all(d.monos.map(m => imagenMono(m, 80, 116, 2)));
      ims.forEach((im, i) => im && g.drawImage(im, mx + paso * i, my, 80, 116));
    }
    return cv;
  }

  const enlace = () => NATIVA ? TIENDA : location.origin + location.pathname;
  function bajar(cv) {
    const a = document.createElement('a'); a.download = ARCHIVO; a.href = cv.toDataURL(TIPO, .92); a.click();
    toast('<span>Imagen guardada</span>');
  }
  async function enviar(cv) {
    const txt = `${T('Así me fue en esta partida de Quinze')}\n${enlace()}`;
    if (NATIVA) return cap.nativePromise('Compartir', 'imagen', { datos: cv.toDataURL(TIPO, .92).split(',')[1], texto: txt });
    const blob = await new Promise(ok => cv.toBlob(ok, TIPO, .92)), files = [new File([blob], ARCHIVO, { type: TIPO })];
    if (!navigator.canShare?.({ files })) return bajar(cv);
    try { await navigator.share({ files, text: txt }); }
    catch (e) { if (e.name !== 'AbortError') bajar(cv); } // AbortError: cerró el menú sin compartir
  }

  const boton = () => `<button class="btn compartir" id="compartirR">${ico('compartir')}Compartir</button>`;
  function conectar(gano) {
    const d = datos(gano), b = $('compartirR'); let imagen = null;
    const armar = () => imagen = imagen || dibujar(d);
    // Se arma antes de que lo toquen: el navegador solo deja compartir enseguida después del toque.
    setTimeout(() => { if (b.isConnected) armar().catch(() => { imagen = null; }); }, 1200);
    b.onclick = async () => {
      if (b.disabled) return; b.disabled = true; Sonido.fx.tocar();
      try { await enviar(await armar()); if (typeof Datos !== 'undefined' && Datos.ev) Datos.ev('compartir', { gano: !!gano }); }
      catch (e) { imagen = null; toast('<span>No se pudo compartir</span>'); }
      b.disabled = false;
    };
  }
  return { boton, conectar, datos, dibujar };
})();
