/* ---------- Compartir el resultado de la partida ----------
   Pedido de Joaquín (26 dic): al terminar una partida, un botón que comparte una imagen con el mazo, el nivel y los puntos,
   y el texto "Así me fue en esta partida de Quinze". Está en Ganaste y en Perdiste, como ícono arriba a la derecha, y en cada partida del Historial.
   En la imagen no va la frase, solo los datos; la frase acompaña al enlace en el mensaje.
   En la app abre el menú de compartir de Android (Compartir.java); en la web, el del navegador, y si no tiene, baja la imagen. */
const Compartir = (() => {
  const W = 1080, H = 1350, TIPO = 'image/jpeg', ARCHIVO = 'quinze.jpg';
  const TIENDA = 'https://play.google.com/store/apps/details?id=com.ronavideogames.quinze';
  const cap = window.Capacitor, NATIVA = !!cap?.isNativePlatform?.();
  const PAPEL = '#f3ead6', TINTA = '#22180f', TINTA2 = '#6b5a45', ORO = '#e3a83a';
  const NUM = 'Fraunces,Georgia,serif', COND = '"Barlow Condensed",Barlow,sans-serif';

  const cargarImg = src => new Promise(ok => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src; });
  const pieza = n => cargarImg(getComputedStyle(document.documentElement).getPropertyValue('--m-' + n).trim().replace(/^url\(["']?|["']?\)$/g, ''));

  // Lo que se cuenta sale de la fila del Historial (Historial.entrada), así se puede compartir también una partida vieja.
  function datos(h) {
    const infinito = h.nv > Core.BASES.length, gano = h.e === 'g' && !infinito;
    const run = { niveles: h.rangos, invertido: !!(Core.MAZOS.find(m => m.id === h.mz) || {}).invertido };
    return {
      gano, nivel: h.nv, ronda: h.rd, infinito, dif: h.dif, continuos: h.cont, seed: h.seed,
      mazo: Core.MAZOS.find(m => m.id === h.mz) || Core.MAZOS[0], monos: h.monos.map(id => Core.MONOS.find(m => m.id === id)).filter(Boolean), maldiciones: h.mals.map(MAL).filter(Boolean),
      puntos: h.pts, mejor: h.mejor, manos: h.manos, rondas: h.rondas, monedas: h.monedas, jefes: h.nv - (gano ? 0 : 1),
      jugadas: Object.entries(Core.JUGADAS).map(([k, J]) => ({ nombre: J.nombre + 's', veces: h.jug[k] || 0, rango: Core.base(run, k).lvl + 1 })),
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
    const logo = $('logo'), lh = 430, lw = lh * logo.naturalWidth / logo.naturalHeight;
    g.drawImage(logo, (W - lw) / 2, -4, lw, lh);

    // Panel claro, como las ventanas del juego.
    const cartas = [...d.monos.map(m => [imagenMono, m]), ...d.maldiciones.map(m => [imagenMal, m])], k = cartas.length;
    const x = 104, w = W - 2 * x, h = k ? 880 : 766, y = k ? 366 : 410, X = x + 40, X2 = x + w - 40, A = X2 - X;
    g.save(); g.shadowColor = '#000a'; g.shadowBlur = 40; g.shadowOffsetY = 14; g.fillStyle = PAPEL; g.beginPath(); g.roundRect(x, y, w, h, 34); g.fill(); g.restore();
    const raya = Y => { g.fillStyle = '#0000001f'; g.fillRect(X, Y, A, 2); };

    // Mazo, nivel y dificultad.
    await dorso(g, d.mazo, X, y + 36, 138, 200);
    const tx = X + 174, tw = X2 - tx, nivel = T(`Nivel ${d.nivel}`);
    const donde = d.infinito ? T('Modo Infinito') : d.gano ? nivel : T(Core.NOMBRE_RONDA[d.ronda]);
    texto(g, donde, tx, y + 68, { tam: 36, peso: 700, fuente: COND, color: TINTA2, ancho: tw - 240 });
    filaEstrellas(g, d.dif, X2 - d.dif * 22, y + 34, 44);
    texto(g, d.gano ? T('¡Gané!') : nivel, tx, y + 166, { tam: 100, ancho: tw });
    texto(g, T(d.mazo.titulo), tx, y + 224, { tam: 36, peso: 700, fuente: COND, color: TINTA2, ancho: tw });

    // Puntos, en grande.
    raya(y + 262);
    const pw = texto(g, numG(d.puntos), X2, y + 338, { tam: 76, ancho: 480, alinear: 'right' });
    texto(g, T('Puntos en la partida'), X, y + 328, { tam: 40, peso: 700, fuente: COND, color: TINTA2, ancho: A - pw - 24 });

    // Datos en casilleros: número arriba y nombre abajo.
    const casilleros = (lista, Y, alto, tam) => {
      const sep = 12, cw = (A - sep * (lista.length - 1)) / lista.length;
      lista.forEach(([n, v, extra], i) => {
        const cx = X + i * (cw + sep), m = cx + cw / 2;
        g.fillStyle = '#0000000d'; g.beginPath(); g.roundRect(cx, Y, cw, alto, 14); g.fill();
        texto(g, v, m, Y + tam + 8, { tam, ancho: cw - 20, alinear: 'center' });
        texto(g, n, m, Y + tam + 42, { tam: 27, peso: 700, fuente: COND, color: TINTA2, ancho: cw - 14, alinear: 'center' });
        if (extra) texto(g, extra, m, Y + tam + 72, { tam: 25, peso: 700, fuente: COND, color: '#9a6a12', ancho: cw - 14, alinear: 'center' });
      });
    };
    const hay = l => l.filter(c => c[1] != null);
    const n = v => v == null ? null : numG(v);
    casilleros(hay([[T('Mejor mano'), n(d.mejor)], [T('Puntos por mano'), d.manos ? n(Math.round(d.puntos / d.manos)) : '—'], [T('Manos jugadas'), n(d.manos)]]), y + 370, 102, 44);
    casilleros(hay([[T('Rondas ganadas'), n(d.rondas)], [T('Jefes vencidos'), n(d.jefes)], [T('Monedas ganadas'), n(d.monedas)], [T('Continuar usados'), d.continuos ? n(d.continuos) : null]]), y + 484, 102, 44);
    casilleros(d.jugadas.map(j => [T(j.nombre), n(j.veces), T(`Rango ${j.rango}`)]), y + 598, 128, 40);

    // Monos y Maldiciones.
    if (k) {
      const cw = 76, ch = 110, paso = Math.min(cw + 16, (A - cw) / Math.max(1, k - 1)), x0 = W / 2 - (paso * (k - 1) + cw) / 2;
      const ims = await Promise.all(cartas.map(([f, m]) => f(m, cw, ch, 2)));
      ims.forEach((im, i) => im && g.drawImage(im, x0 + paso * i, y + 748, cw, ch));
    }
    return cv;
  }

  const enlace = () => NATIVA ? TIENDA : location.origin + location.pathname;
  function bajar(cv) {
    const a = document.createElement('a'); a.download = ARCHIVO; a.href = cv.toDataURL(TIPO, .92); a.click();
    toast('<span>Imagen guardada</span>');
  }
  // La seed va en el texto y no en la imagen (Joaquín, 27 dic), para poder copiarla. Core.leerSeed entiende el mensaje entero.
  async function enviar(cv, seed) {
    const txt = `${T('Así me fue en esta partida de Quinze')}\n${seed ? `Seed: ${seed}\n` : ''}${enlace()}`;
    if (NATIVA) return cap.nativePromise('Compartir', 'imagen', { datos: cv.toDataURL(TIPO, .92).split(',')[1], texto: txt });
    const blob = await new Promise(ok => cv.toBlob(ok, TIPO, .92)), files = [new File([blob], ARCHIVO, { type: TIPO })];
    if (!navigator.canShare?.({ files })) return bajar(cv);
    try { await navigator.share({ files, text: txt }); }
    catch (e) { if (e.name !== 'AbortError') bajar(cv); } // AbortError: cerró el menú sin compartir
  }

  const boton = () => `<button class="ico baja-x" id="compartirR" aria-label="Compartir">${ico('compartir')}</button>`;
  function conectar(h) {
    const d = datos(h), b = $('compartirR'); let imagen = null;
    const armar = () => imagen = imagen || dibujar(d);
    // Se arma antes de que lo toquen: el navegador solo deja compartir enseguida después del toque.
    setTimeout(() => { if (b.isConnected) armar().catch(() => { imagen = null; }); }, 1200);
    b.onclick = async () => {
      if (b.disabled) return; b.disabled = true; Sonido.fx.tocar();
      try { await enviar(await armar(), d.seed); if (typeof Datos !== 'undefined' && Datos.ev) Datos.ev('compartir', { gano: h.e === 'g' }); }
      catch (e) { imagen = null; toast('<span>No se pudo compartir</span>'); }
      b.disabled = false;
    };
  }
  return { boton, conectar, datos, dibujar };
})();
