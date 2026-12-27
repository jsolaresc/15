// Íconos del estilo "Clásico": cada Mono, Maldición, consumible y mejora se dibuja con lo que
// hace. Arriba el dibujo (una carta con su palo, un abanico de dorsos con tantas cartas como la
// jugada, una figura...) y abajo el número del efecto con el color de la cuenta:
// fichas en azul, mult en rojo, ×mult en rojo, monedas en cobre.
// El estilo "Sencillo" sigue usando los íconos de línea de siempre (ICO_MONO, ICO_MAL, OBJ_ICO).
const IconosClasicos = (() => {
  const T = '#1d1a16', PAPEL = '#fffaf0';
  const COL = { f: 'var(--fichas)', m: 'var(--mult)', x: 'var(--mult)', p: 'var(--cobre)', n: T };
  const fmt = v => String(v).replace('.', typeof I18N !== 'undefined' && I18N.lang === 'en' ? '.' : ',');

  // ---------- piezas ----------
  // Un naipe centrado en (0,0), de 36 × 52. c: { palo, n, dorso, fig, rey, mejora, comodin, color, dibujo }
  function naipe(c = {}) {
    const w = 36, h = 52, x = -w / 2, y = -h / 2;
    // Dorso: el mismo del mazo rojo del juego (borde papel y rayas en diagonal).
    // Post MVP: el dorso del mazo que se está usando.
    if (c.dorso) {
      const col = c.dorso === true ? '#a83d35' : c.dorso, ix = x + 3, iy = y + 3, iw = w - 6, ih = h - 6;
      let rayas = '';
      for (let k = -ih; k < iw; k += 5) {
        // recta x - ix - k = y - iy, recortada al rectángulo de adentro
        const x1 = ix + Math.max(k, 0), y1 = iy + Math.max(-k, 0), L = Math.min(iw - Math.max(k, 0), ih - Math.max(-k, 0));
        if (L > 0) rayas += `M${x1.toFixed(1)} ${y1.toFixed(1)}l${L.toFixed(1)} ${L.toFixed(1)}`;
      }
      // Las rayas van primero y el borde papel encima (marco con agujero): así nunca se pasan del borde.
      const rr = (X, Y, W, H, r) => `M${X + r} ${Y}H${X + W - r}a${r} ${r} 0 0 1 ${r} ${r}V${Y + H - r}a${r} ${r} 0 0 1 ${-r} ${r}H${X + r}a${r} ${r} 0 0 1 ${-r} ${-r}V${Y + r}a${r} ${r} 0 0 1 ${r} ${-r}z`;
      return `<g><rect x="${ix}" y="${iy}" width="${iw}" height="${ih}" rx="3" fill="${col}"/>`
        + `<path d="${rayas}" stroke="#8f241d" stroke-width="2" opacity=".7"/>`
        + `<path d="${rr(x, y, w, h, 4.5)}${rr(ix, iy, iw, ih, 3)}" fill="#fbf6ea" fill-rule="evenodd"/>`
        + `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4.5" fill="none" stroke="${T}" stroke-width="1.8"/></g>`;
    }
    const borde = c.mejora === 'dorada' ? '#d29a1f' : c.mejora === 'marcada' ? '#c23a2c' : c.mejora === 'bordada' ? '#2f63a6' : T;
    let s = `<g><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4.5" fill="${PAPEL}" stroke="${borde}" stroke-width="${c.mejora ? 3.6 : 2.2}"/>`;
    // Borde oscuro por fuera: la carta dorada se distingue también sobre el ocre de los premios.
    if (c.mejora) s += `<rect x="${x - 2}" y="${y - 2}" width="${w + 4}" height="${h + 4}" rx="6" fill="none" stroke="${T}" stroke-width="1.1"/>`;
    if (c.mejora) s += `<rect x="${x + 4}" y="${y + 4}" width="${w - 8}" height="${h - 8}" rx="2.5" fill="none" stroke="${borde}" stroke-width="1.2" opacity=".6"/>`;
    // En abanico el palo y el número van en la esquina, como en la mano: así se ven aunque se tapen.
    if (c.fig) return s + figura(c.fig, c.palo) + '</g>';
    if (c.esquina) {
      if (c.n != null) s += `<text x="${x + 3.5}" y="${y + 15}" font-size="${String(c.n).length > 1 ? 13 : 16}" font-weight="800" fill="${c.color || T}" style="font-family:var(--num)" letter-spacing="-1">${c.n}</text>`;
      // Un solo palo por carta: la de adelante lo lleva al centro, las de atrás arriba a la izquierda (lo que se ve).
      if (c.palo && c.n != null) s += `<svg x="${x + 2}" y="${y + 16}" width="15" height="15" viewBox="0 0 48 48">${SIMBOLO[c.palo]}</svg>`;
      else if (c.palo && c.frente) s += `<svg x="-12" y="-12" width="24" height="24" viewBox="0 0 48 48">${SIMBOLO[c.palo]}</svg>`;
      else if (c.palo) s += `<svg x="${x + 1}" y="${y + 3}" width="18" height="18" viewBox="0 0 48 48">${SIMBOLO[c.palo]}</svg>`;
      return s + (c.dibujo || '') + '</g>';
    }
    if (c.palo && c.n == null) s += `<svg x="-14" y="-14" width="28" height="28" viewBox="0 0 48 48">${SIMBOLO[c.palo]}</svg>`;
    if (c.palo && c.n != null) s += `<text x="${x + 4}" y="${y + 13}" font-size="12" font-weight="800" fill="${T}" style="font-family:var(--num)">${c.n}</text><svg x="-11" y="-6" width="22" height="22" viewBox="0 0 48 48">${SIMBOLO[c.palo]}</svg>`;
    if (!c.palo && c.n != null) s += `<text x="0" y="${String(c.n).length > 1 ? 9 : 10}" text-anchor="middle" font-size="${String(c.n).length > 1 ? 22 : 28}" font-weight="800" fill="${c.color || T}" style="font-family:var(--num)" letter-spacing="-1">${c.n}</text>`;
    if (c.comodin) s += `<path d="M0 -16l4.2 8.6 9.4 1.4-6.8 6.6 1.6 9.4L0 5.6l-8.4 4.4 1.6-9.4-6.8-6.6 9.4-1.4z" fill="#e8b33a" stroke="#8a5f1d" stroke-width="1.6" stroke-linejoin="round"/>`;
    if (c.dibujo) s += c.dibujo;
    return s + '</g>';
  }
  // Figura (sota, caballo o rey) con los dibujos de Joaquín; si no están, un busto simple.
  // Caras genéricas de Joaquín (sin palo): figuras/gen-<nombre>.webp
  const gen = n => typeof FIGURAS !== 'undefined' && FIGURAS[`gen-${n}`];
  // Con palo: la figura entera del palo. Sin palo (lo que habla de "figuras" en general): la cara genérica.
  function figura(f, palo) {
    if (!palo && gen(f)) return `<image href="${gen(f)}" x="-15" y="-15" width="30" height="37" preserveAspectRatio="xMidYMax meet"/>`;
    const img = typeof FIGURAS !== 'undefined' && FIGURAS[`${palo || 'oros'}-${f}`];
    if (img) return `<image href="${img}" x="-17" y="-24.5" width="34" height="49" preserveAspectRatio="xMidYMax meet"/>`;
    return `<path d="M-12 20c0-10 5-15 12-15s12 5 12 15z" fill="#c23a2c" stroke="${T}" stroke-width="1.6"/><circle cx="0" cy="-3" r="7" fill="#f0cfad" stroke="${T}" stroke-width="1.6"/>`
      + (f === 'rey' ? `<path d="M-8 -9l-1-9 4.5 4 4.5-6 4.5 6 4.5-4-1 9z" fill="#e8b33a" stroke="#8a5f1d" stroke-width="1.4" stroke-linejoin="round"/>` : `<path d="M-9 -8c1-6 5-9 9-9s8 3 9 9z" fill="#2f63a6" stroke="${T}" stroke-width="1.4"/>`);
  }
  // Coloca algo en (x, y) con escala y giro.
  const en = (x, y, s, rot, cont) => `<g transform="translate(${x} ${y}) rotate(${rot || 0}) scale(${s})">${cont}</g>`;
  // Abanico: las cartas giran alrededor de un punto debajo, como en la mano.
  function abanico(cartas, { cx = 50, cy = 66, s, abre } = {}) {
    const n = cartas.length;
    s = s ?? ({ 1: 1.35, 2: 1.2, 3: 1.12, 4: 1.06, 5: 1 }[n] || 1);
    const paso = abre ?? ({ 1: 0, 2: 17, 3: 15, 4: 13, 5: 11 }[n] || 10), R = 58 * s;
    return cartas.map((c, i) => {
      const a = (i - (n - 1) / 2) * paso;
      return `<g transform="translate(${cx} ${cy + R}) rotate(${a}) translate(0 ${-R}) scale(${s})">${naipe(n > 1 && !c.dorso ? { esquina: true, frente: i === n - 1, ...c } : c)}</g>`;
    }).join('');
  }
  const dorsos = n => Array.from({ length: n }, () => ({ dorso: true }));
  // Mono chiquito (para los Monos que actúan sobre otros Monos).
  const monito = (x, y, s, banda = '#8a5cc0', cara = true) => en(x, y, s, 0,
    `<rect x="-15" y="-21" width="30" height="42" rx="4" fill="#f3ead6" stroke="${T}" stroke-width="2"/><path d="M-15 -14v-3a4 4 0 0 1 4-4h22a4 4 0 0 1 4 4v3z" fill="${banda}"/>`
    + (cara ? (gen('mono') ? `<image href="${gen('mono')}" x="-14.5" y="-13" width="29" height="33" preserveAspectRatio="xMidYMax meet"/>` : `<circle cx="0" cy="3" r="9" fill="#8a5a2b" stroke="${T}" stroke-width="1.4"/><ellipse cx="0" cy="6" rx="6" ry="4.5" fill="#e3b48f"/><circle cx="-3" cy="1" r="1.4" fill="${T}"/><circle cx="3" cy="1" r="1.4" fill="${T}"/><circle cx="-9.5" cy="2" r="3" fill="#8a5a2b" stroke="${T}" stroke-width="1.2"/><circle cx="9.5" cy="2" r="3" fill="#8a5a2b" stroke="${T}" stroke-width="1.2"/>` ) : ''));
  const moneda = (x, y, r = 9) => `<g><circle cx="${x}" cy="${y}" r="${r}" fill="#d98a48" stroke="#7a4418" stroke-width="2"/><circle cx="${x}" cy="${y}" r="${r * .58}" fill="none" stroke="#7a4418" stroke-width="1.4"/></g>`;
  const prohibido = (x, y, r = 20) => prohib(x + 18, y + 24, 14);
  const prohib = (x, y, r) => `<g transform="translate(${x} ${y})"><circle r="${r}" fill="none" stroke="#fff" stroke-width="10" opacity=".9"/><path d="M${-r * .7} ${-r * .7}L${r * .7} ${r * .7}" stroke="#fff" stroke-width="10"/><circle r="${r}" fill="none" stroke="#e23b2e" stroke-width="5.5"/><path d="M${-r * .7} ${-r * .7}L${r * .7} ${r * .7}" stroke="#e23b2e" stroke-width="5.5"/></g>`;
  const flecha = (x1, y1, x2, y2, col = T) => { const a = Math.atan2(y2 - y1, x2 - x1), L = 7; return `<g stroke="${col}" stroke-width="3.2" stroke-linecap="round" fill="none"><path d="M${x1} ${y1}L${x2} ${y2}"/><path d="M${x2 - L * Math.cos(a - .5)} ${y2 - L * Math.sin(a - .5)}L${x2} ${y2}L${x2 - L * Math.cos(a + .5)} ${y2 - L * Math.sin(a + .5)}"/></g>`; };
  const giro = (x, y, r, col = T) => `<g transform="translate(${x} ${y})" fill="none" stroke="${col}" stroke-width="3.4" stroke-linecap="round"><path d="M${r} 0A${r} ${r} 0 1 1 ${r * .3} ${-r * .95}"/><path d="M${r * .3 - 1} ${-r * .95 - 6}L${r * .3 + 1} ${-r * .95}L${r * .3 - 6} ${-r * .95 + 3}"/></g>`;
  const rayo = (x, y, s = 1) => en(x, y, s, 0, `<path d="M3 -22L-11 3h9l-4 19L13 -4H4z" fill="#f5c400" stroke="${T}" stroke-width="2" stroke-linejoin="round"/>`);
  const llama = (x, y, s = 1) => en(x, y, s, 0, `<path d="M0 -22c3 8 13 12 13 24A13 13 0 0 1 -13 2c0-7 4-10 6-14 1 5 3 7 5 7 0-6-1-11 2-17z" fill="#f08a24" stroke="#7a2a10" stroke-width="2" stroke-linejoin="round"/><path d="M0 -2c2 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-5 3-7 1 2 2 3 3 3z" fill="#f5d03a"/>`);
  const mano = (x, y, s = 1) => en(x, y, s, 0, `<path d="M-14 8c-3-5-5-9-2-11s5 1 7 4v-17a3 3 0 0 1 6 0v12-15a3 3 0 0 1 6 0v15-13a3 3 0 0 1 6 0v14-9a3 3 0 0 1 6 0v18c0 9-6 16-15 16-7 0-10-3-14-10z" fill="#f0cfad" stroke="${T}" stroke-width="2" stroke-linejoin="round"/>`);
  const anteojos = (x, y, s = 1) => en(x, y, s, 0, `<g fill="#ffffffaa" stroke="#8a5f1d" stroke-width="3"><circle cx="-12" cy="0" r="10"/><circle cx="12" cy="0" r="10"/></g><path d="M-2 -1q2-3 4 0M-22 -2l-6-4M22 -2l6-4" stroke="#8a5f1d" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M-17 -4q3-3 6-2M7 -4q3-3 6-2" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>`);
  const nube = (x, y, s = 1, col = '#cfd6dc') => en(x, y, s, 0, `<path d="M-20 8a9 9 0 0 1 2-17 12 12 0 0 1 22-5 10 10 0 0 1 16 8 8 8 0 0 1-2 14z" fill="${col}" stroke="${T}" stroke-width="2" stroke-linejoin="round"/>`);
  const gota = (x, y, s = 1) => en(x, y, s, 0, `<path d="M0 -10C4 -4 7 0 7 4a7 7 0 0 1-14 0c0-4 3-8 7-14z" fill="#5aa9dc" stroke="#1d3f63" stroke-width="1.6"/><circle cx="-2" cy="3" r="1.6" fill="#fff"/>`);

  // Número del efecto, abajo de la carta. Un solo tamaño (TAM) en mejoras, consumibles y Maldiciones.
  // Los Monos no lo llevan: el dibujo solo, y el efecto en el tooltip (callar = true mientras se dibuja un Mono).
  const TAM = 26;
  let callar = false, callado = null;
  function valor(txt, t, { y = 133, tam = TAM, fondo = '#f3ead6', x = 50 } = {}) {
    if (callar) { if (txt != null && txt !== '') callado = callado || { txt, t }; return ''; }
    if (txt == null || txt === '') return '';
    return `<text x="${x}" y="${y}" text-anchor="middle" font-size="${tam}" font-weight="800" fill="${COL[t] || t}" stroke="${fondo}" stroke-width="5" paint-order="stroke" stroke-linejoin="round" style="font-family:var(--num)" letter-spacing="-1">${txt}</text>`;
  }
  const svg = cont => `<svg class="dib ico-c" viewBox="0 0 100 145" aria-hidden="true">${cont}</svg>`;
  const JUG_N = { pareja: 2, terna: 3, cuaterna: 4, escoba: 5 };
  // Abanico de dorsos de una jugada (la Escoba, 5 cartas).
  const jugada = (j, o = {}) => abanico(dorsos(JUG_N[j]), o);

  // ---------- Monos ----------
  const C = 66; // centro del dibujo en los Monos (debajo de la banda de rareza)
  const MONO = {
    barrendero: () => jugada('escoba') + valor('+12', 'm'),
    contable: () => en(50, C, 1.35, 0, naipe({ dorso: true })) + valor('+3', 'f'),
    monaguillo: () => en(50, C, 1.35, 0, naipe({ palo: 'copas' })) + valor('+3', 'm'),
    usurero: () => en(50, C, 1.35, 0, naipe({ palo: 'oros' })) + moneda(70, C + 26, 10) + valor('+1', 'p'),
    descartadora: () => en(40, C + 4, 1, -12, naipe({ dorso: true })) + en(64, C - 6, 1, 20, naipe({ dorso: true })) + flecha(52, C - 30, 78, C - 36) + valor('+10', 'f'),
    manollena: () => abanico(dorsos(4), { cy: 56, s: .92, abre: 14 }) + mano(50, 86, .9) + valor('+1', 'm'),
    equilibrista: () => abanico(['oros', 'copas', 'espadas', 'bastos'].map(p => ({ palo: p })), { s: .95 }) + valor('×3', 'x'),
    abuelo: () => anteojos(50, C, 1.15) + valor('+1', 'n'),
    patron: () => abanico([{ fig: 'sota' }, { fig: 'caballo' }, { fig: 'rey' }]) + valor('+15', 'f'),
    caballerizo: () => en(50, C, 1.35, 0, naipe({ fig: 'caballo' })) + valor('+4', 'm'),
    gloton: () => jugada('escoba') + `<path d="M50 ${C + 58}v-18M42 ${C + 48}l8-8 8 8" fill="none" stroke="#2f8a4a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>` + valor('+1', 'm'),
    sietebello: () => en(50, C, 1.35, 0, naipe({ n: 7 })) + valor('×2', 'x'),
    dona: () => jugada('pareja') + valor('×3', 'x'),
    corte: () => abanico([{ fig: 'sota' }, { fig: 'caballo' }, { fig: 'rey' }]) + valor('= 5', 'n'),
    rey: () => en(50, C, 1.35, 0, naipe({ fig: 'rey' })) + valor('×2', 'x'),
    sota: () => abanico([{ fig: 'sota' }, { fig: 'sota' }, { fig: 'sota' }]) + valor('+1', 'n'),
    margen: () => abanico([{ n: 14 }, { n: 16 }]) + valor('= 15', 'n'),
    padrino: () => monito(28, C, .85) + flecha(44, C, 56, C) + monito(72, C, .85, '#4a7fc1') + valor('×2', 'n'),
    imitador: () => monito(72, C, .85) + flecha(56, C, 44, C) + en(28, C, .85, 0, `<rect x="-15" y="-21" width="30" height="42" rx="4" fill="#f3ead6" stroke="${T}" stroke-width="2" stroke-dasharray="4 3"/><text y="9" text-anchor="middle" font-size="26" font-weight="800" fill="${T}" style="font-family:var(--num)">?</text>`) + valor('=', 'n'),
    tahur: () => monito(30, C, .78, '#4a7fc1') + monito(50, C, .78, '#8aa69a') + flecha(84, C, 66, C) + valor('+2', 'm'),
    changarin: () => jugada('pareja') + valor('+30', 'f'),
    mezquino: () => jugada('pareja') + en(78, C + 22, 1, 0, `<rect x="-8" y="-4" width="16" height="13" rx="2" fill="#e8b33a" stroke="${T}" stroke-width="1.8"/><path d="M-5 -4v-4a5 5 0 0 1 10 0v4" fill="none" stroke="${T}" stroke-width="2"/>`) + valor('×2', 'x'),
    pibe: () => en(50, C, 1.35, 0, naipe({ n: 1 })) + valor('+3', 'm'),
    tendera: () => en(50, C, 1.3, -8, naipe({ dorso: true })) + moneda(70, C + 26, 10) + valor('+2', 'p'),
    rematador: () => en(50, C, 1, 0, `<g transform="rotate(-35)"><rect x="-4" y="-6" width="8" height="40" rx="3" fill="#a0662f" stroke="${T}" stroke-width="2"/><rect x="-17" y="-22" width="34" height="18" rx="3" fill="#8a8f98" stroke="${T}" stroke-width="2"/><rect x="-17" y="-22" width="34" height="5" rx="2" fill="#c9ced6"/></g><path d="M20 28h22" stroke="${T}" stroke-width="3" stroke-linecap="round"/>`) + valor('×3', 'x'),
    coleccionista: () => en(50, C, 1.35, 0, naipe({ mejora: 'dorada', dibujo: `<path d="M0 -10l3 6 6 1-4.5 4.5 1 6.5L0 5l-5.5 3 1-6.5L-9 -3l6-1z" fill="#e8b33a" stroke="#8a5f1d" stroke-width="1.2"/>` })) + valor('+1', 'm'),
    buscavidas: () => monito(42, C, .95) + moneda(66, C + 14, 10) + valor('+2', 'm'),
    bandoneonista: () => en(50, C, 1, 0, `<rect x="-36" y="-18" width="13" height="36" rx="3" fill="#2a1d14" stroke="${T}" stroke-width="2"/><rect x="23" y="-18" width="13" height="36" rx="3" fill="#2a1d14" stroke="${T}" stroke-width="2"/><path d="M-23 -16L-15 -12L-7 -16L1 -12L9 -16L17 -12L23 -16V16L17 12L9 16L1 12L-7 16L-15 12L-23 16Z" fill="#c23a2c" stroke="${T}" stroke-width="2" stroke-linejoin="round"/><path d="M-15 -12V12M-7 -16V16M1 -12V12M9 -16V16M17 -12V12" stroke="${T}" stroke-width="1.2" opacity=".6"/><g fill="#f3ead6"><circle cx="-29.5" cy="-8" r="2"/><circle cx="-29.5" cy="0" r="2"/><circle cx="-29.5" cy="8" r="2"/><circle cx="29.5" cy="-8" r="2"/><circle cx="29.5" cy="0" r="2"/><circle cx="29.5" cy="8" r="2"/></g>`) + valor('+10', 'm'),
    abuela: () => abanico([{ n: 3 }, { n: 5 }, { n: 7 }]) + valor('+15', 'f'),
    elmono: () => (gen('monorey') ? `<image href="${gen('monorey')}" x="18" y="14" width="64" height="76" preserveAspectRatio="xMidYMax meet"/>` + valor('×4', 'x') : en(50, C, 1.25, 0, `<circle cx="-17" cy="0" r="8" fill="#8a5a2b" stroke="${T}" stroke-width="2"/><circle cx="17" cy="0" r="8" fill="#8a5a2b" stroke="${T}" stroke-width="2"/><circle cx="-17" cy="0" r="4" fill="#e3b48f"/><circle cx="17" cy="0" r="4" fill="#e3b48f"/><circle cx="0" cy="0" r="18" fill="#8a5a2b" stroke="${T}" stroke-width="2"/><path d="M-12 4c0-8 5-10 12-10s12 2 12 10c0 8-6 12-12 12s-12-4-12-12z" fill="#e3b48f"/><circle cx="-6" cy="-5" r="2.4" fill="${T}"/><circle cx="6" cy="-5" r="2.4" fill="${T}"/><path d="M-5 8q5 4 10 0" stroke="${T}" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M-12 -20l4-4 4 3 4-5 4 5 4-3 4 4-2 4h-20z" fill="#e8b33a" stroke="#8a5f1d" stroke-width="1.5"/>`) + valor('×4', 'x')),
    seissiete: () => abanico([{ n: 6 }, { n: 7 }]) + valor('= 15', 'n'),
  };
  // Carta de Mono (pedido de Joaquín, 17 dic: mezcla de las propuestas A y B): la rareza es el marco
  // y tiñe el fondo; el dibujo (retrato o ícono) arriba sin número: el efecto está en el tooltip.
  const RAR_COL = { 'Común': '#8aa596', 'Poco común': '#4f86c6', 'Raro': '#9b55b8', 'Legendario': '#c08a1e' };
  // Legendario: marco de oro (dorado con filos claros), distinto del amarillo de la selección.
  const ORO = '<rect x="5" y="5" width="90" height="135" rx="4.5" fill="none" stroke="#fff0b8" stroke-width="1.6"/><rect x="1.2" y="1.2" width="97.6" height="142.6" rx="8" fill="none" stroke="#fff3c4" stroke-opacity=".75" stroke-width="1.4"/>';
  const RAR_TINTE = { 'Común': '#ecede0', 'Poco común': '#e6ebf1', 'Raro': '#efe6ee', 'Legendario': '#f4ead0' };
  // Proporción (ancho / alto) de cada dibujo, para que todos se vean del mismo tamaño.
  const ASPECTO = {"abuela": 0.67, "abuelo": 0.71, "balerinna": 0.96, "bandoneonista": 1.33, "banquero": 0.64, "barrendero": 0.64, "bodeguero": 0.83, "bombardino": 1.06, "buscavidas": 0.95, "caballerizo": 0.73, "cajero": 0.66, "cantinero": 0.82, "changarin": 1.02, "coleccionista": 0.67, "comadre": 0.75, "compadrito": 0.81, "contable": 0.66, "corte": 1.54, "cuarteto": 0.88, "cuatrero": 0.76, "descartadora": 0.61, "dona": 0.57, "elmono": 0.84, "equilibrista": 1.08, "escobero": 0.8, "gaucho": 0.86, "gloton": 1.03, "guapo": 0.79, "herrero": 0.84, "imitador": 0.99, "joyero": 0.68, "lenador": 0.81, "manollena": 0.92, "margen": 1.0, "mayordomo": 0.75, "mezquino": 0.68, "milonga": 0.69, "monaguillo": 0.82, "murga": 0.79, "novios": 1.45, "padrino": 1.04, "pastor": 0.74, "patron": 0.9, "payador": 0.96, "pibe": 0.83, "rematador": 0.87, "rey": 1.23, "seissiete": 1.71, "sietebello": 1.18, "sota": 0.57, "tahur": 0.92, "tendera": 0.61, "tralalelo": 0.85, "tungtung": 0.7, "usurero": 0.68};
  const OBJETOS = ['bandoneonista', 'buscavidas', 'corte', 'margen', 'rey', 'seissiete', 'sietebello', 'manollena', 'novios', 'tralalelo'];
  // Se dibujan al alto completo aunque se corten los costados (pedido de Joaquín: Bombardino del tamaño de Tung Tung y Balerinna).
  const SIN_TOPE = ['bombardino'];
  // Ajustes de tamaño pedidos por Joaquín (17 dic).
  const ESCALA = { changarin: 1.1, pibe: .9, cajero: 1.12, joyero: 1.12, banquero: 1.1, seissiete: 1.08 };
  // Cuánto bajan (los más grandes, para que la cabeza no toque el borde de arriba).
  const BAJAR = { cajero: 13, joyero: 13, banquero: 15 };
  // De qué lado tiene el objeto en la mano (i = izquierda, d = derecha, ambos = los dos).
  const LADO = { monaguillo: 'd', cantinero: 'i', bodeguero: 'd', herrero: 'i', guapo: 'd', compadrito: 'd', lenador: 'd', pastor: 'i', gaucho: 'd', usurero: 'i', cajero: 'i', joyero: 'd', banquero: 'd', equilibrista: 'ambos', barrendero: 'i', escobero: 'i', mayordomo: 'd', murga: 'd', milonga: 'i', cuarteto: 'i' };
  const ANCHO_MAX = { equilibrista: 90 };
  const retratoDe = id => typeof FIGURAS !== 'undefined' && FIGURAS[`mono-${id}`];
  // El borde de Monos y Maldiciones: va encima del dibujo, así nada se sale.
  const marcoCarta = col => `<path d="M-1 -1H101V146H-1ZM9.5 5A4.5 4.5 0 0 0 5 9.5V135.5A4.5 4.5 0 0 0 9.5 140H90.5A4.5 4.5 0 0 0 95 135.5V9.5A4.5 4.5 0 0 0 90.5 5Z" fill="${col}" fill-rule="evenodd"/>`;
  function mono(m) {
    const f = m.fam, img = retratoDe(m.id);
    callar = true; callado = null;
    let d;
    try {
      d = MONO[m.id] ? MONO[m.id]() : !f ? ''
        : f.jugada ? jugada(f.jugada)
        : f.t === 'x' ? abanico([{ palo: f.palo }, { palo: f.palo }])
        : en(50, C, 1.35, 0, naipe({ palo: f.palo })) + (f.t === 'xc' ? brillos(50, C) : '');
    } finally { callar = false; }
    if (!img && !d) return '';
    const col = RAR_COL[m.rareza] || RAR_COL['Común'], tinte = RAR_TINTE[m.rareza] || RAR_TINTE['Común'];
    let dibujo;
    if (img) {
      // Personas: el torso llena el alto y apoya en el borde de abajo (si es ancho, se recortan los costados).
      // Objetos: centrados y lo más grandes que entren.
      const r = ASPECTO[m.id] || .75;
      let w, h, y;
      const k = ESCALA[m.id] || 1, lado = LADO[m.id];
      if (OBJETOS.includes(m.id)) { w = Math.min(90, 106 * r) * k; h = w / r; y = 74 - h / 2; }
      else {
        h = 126 * k; w = h * r;
        // Lo que tiene en la mano (copa, basto, espada, bandeja) no se corta: si el dibujo es más ancho
        // que la carta, se apoya del lado del objeto y se corta el hombro del otro lado.
        // El Equilibrista (dibujo del 18 dic) lleva los cuatro palos en las puntas: entra entero en el marco.
        const max = ANCHO_MAX[m.id] || 112;
        if (w > max && !SIN_TOPE.includes(m.id)) { w = max; h = w / r; }
        y = 143 - h + (BAJAR[m.id] || 0);
      }
      const x = w <= 90 || !lado || lado === 'ambos' ? 50 - w / 2 : lado === 'i' ? 5 : 95 - w;
      dibujo = `<image href="${img}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" preserveAspectRatio="xMidYMax meet"/>`;
      if (m.id === 'seissiete') dibujo += [['6', 27, 66], ['7', 74, 42]].map(([n, x, y]) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="28" font-weight="800" fill="${T}" stroke="${tinte}" stroke-width="5" paint-order="stroke" style="font-family:var(--num)">${n}</text>`).join('');
    } else dibujo = `<g transform="translate(50 74) scale(1.15) translate(-50 -66)">${d}</g>`;
    return `<rect width="100" height="145" fill="${tinte}"/>${dibujo}${marcoCarta(col)}${m.rareza === 'Legendario' ? ORO : ''}`;
  }
  // Destellos alrededor de la carta (Monos que multiplican por cada carta).
  const brillos = (x, y) => [[-27, -24, 1], [27, -18, .8], [-25, 22, .7], [26, 26, .9]].map(([dx, dy, s]) => en(x + dx, y + dy, s, 0, '<path d="M0 -6L1.6 -1.6L6 0L1.6 1.6L0 6L-1.6 1.6L-6 0L-1.6 -1.6Z" fill="#e8b33a"/>')).join('');

  // ---------- Dibujos de Joaquín (figuras/mal-<id>.webp y figuras/obj-<nombre>.webp) ----------
  // Pedido de Joaquín (18 dic): Maldiciones, mejoras y consumibles sin número abajo, como los Monos.
  // Solo llevan número los "+1/+2/+3 a una mano" y los premios por saltar.
  const ASP_IMG = {"mal-cura": 0.71, "mal-suegra": 0.78, "mal-alguacil": 0.84, "mal-sacristan": 0.85, "mal-prestamista": 0.84, "mal-contrabandista": 0.84, "mal-ladron": 0.81, "mal-niebla": 1.02, "mal-malojo": 0.82, "mal-mojada": 0.73, "mal-tormenta": 0.99, "mal-fiscal": 0.75, "mal-avaro": 0.85, "mal-viuda": 0.76, "mal-skibidi": 0.81, "mal-inflacion": 1.14, "mal-comisario": 0.62, "obj-descarte": 0.89, "obj-quemar": 0.75, "obj-rebaja": 1.03, "obj-pincel": 0.98, "obj-iman": 0.95, "obj-cartaextra": 0.9, "obj-manos": 1.05, "obj-bolsa": 0.82, "obj-limpieza": 0.53};
  const imgDe = k => typeof FIGURAS !== 'undefined' && FIGURAS[k];
  // Personas: llenan el alto y se apoyan en el borde de abajo, sin pasarse del marco a los costados. Objetos: centrados en (cx, cy), dentro de una caja de w × h.
  function foto(k, { persona = false, cx = 50, cy = 72.5, w: W = 80, h: H = 100 } = {}) {
    const src = imgDe(k); if (!src) return '';
    const r = ASP_IMG[k] || .8;
    let w, h, x, y;
    if (persona) { h = 126; w = h * r; if (w > 90) { w = 90; h = w / r; } x = 50 - w / 2; y = 141 - h; }
    else { w = Math.min(W, H * r); h = w / r; x = cx - w / 2; y = cy - h / 2; }
    return `<image href="${src}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" preserveAspectRatio="xMidYMid meet"/>`;
  }
  const hay = k => !!imgDe(k);

  // ---------- Maldiciones (fondo bordó) ----------
  const CM = 72.5, FM = '#3b0f0c', CLARO = '#ffd9cf';
  // Detrás de las personas, un halo apenas más claro para que la ropa oscura no se pierda en el bordó.
  const HALO = `<radialGradient id="halo-mal"><stop offset="0" stop-color="#7a2a22"/><stop offset="1" stop-color="#7a2a22" stop-opacity="0"/></radialGradient><circle cx="50" cy="70" r="52" fill="url(#halo-mal)"/>`;
  const PERSONAS_MAL = ['cura', 'suegra', 'alguacil', 'sacristan', 'prestamista', 'contrabandista', 'ladron', 'fiscal', 'avaro', 'viuda', 'comisario'];
  const OBJ_MAL = { niebla: { w: 84, h: 104 }, malojo: { w: 82, h: 108 }, mojada: { w: 78, h: 110 }, tormenta: { w: 84, h: 104 }, skibidi: { w: 80, h: 108 }, inflacion: { w: 84, h: 96 } };
  // El número que moja la Carta Mojada (al azar en cada una): en una ficha clara arriba a la izquierda.
  const numMojado = n => `<g transform="translate(25 27)"><circle r="16" fill="#fffaf0" stroke="${T}" stroke-width="2.4"/><text y="${String(n).length > 1 ? 7.5 : 8.5}" text-anchor="middle" font-size="${String(n).length > 1 ? 19 : 24}" font-weight="800" fill="#1d3f63" style="font-family:var(--num)" letter-spacing="-1">${n ?? '?'}</text></g>`;
  const MAL = {
    cura: () => en(50, CM, 1.3, 0, naipe({ palo: 'oros' })),
    suegra: () => en(50, CM, 1.15, -10, naipe({ dorso: true })) + flecha(36, CM - 36, 20, CM - 44, CLARO) + prohibido(50, CM, 24),
    alguacil: () => jugada('cuaterna', { cy: CM - 4, s: .95 }) + en(78, CM + 30, .62, 14, naipe({ dorso: true })) + prohib(78, CM + 30, 13),
    sacristan: () => jugada('pareja', { cy: CM }) + prohibido(50, CM + 4, 24),
    prestamista: () => en(50, CM - 2, 1.05, 0, naipe({ dorso: true })) + moneda(70, CM + 18, 11),
    niebla: () => abanico(dorsos(2), { cy: CM }) + nube(50, CM + 20, 1.2) + nube(30, CM - 20, .7, '#b8c0c8'),
    malojo: () => en(50, CM, 1, 0, `<ellipse rx="34" ry="20" fill="#fff" stroke="${T}" stroke-width="2.4"/><circle r="15" fill="#2f63a6"/><circle r="9" fill="#9fd0ff"/><circle r="5" fill="${T}"/><circle cx="-3" cy="-4" r="2.4" fill="#fff"/>`),
    mojada: () => en(50, CM, 1.3, 0, naipe({ dorso: true })) + gota(28, CM - 26, 1.1) + gota(74, CM - 10, .9) + gota(32, CM + 28, .8),
    // La Devaluación: el 15 tachado pasa a ser 10.
    inflacion: () => en(34, CM - 6, 1.05, -10, naipe({ n: 15, color: '#9a948a' })) + `<path d="M16 ${CM - 26}L52 ${CM + 14}" stroke="#e23b2e" stroke-width="4" stroke-linecap="round"/>` + flecha(44, CM + 26, 56, CM + 26, CLARO) + en(66, CM + 6, 1.15, 8, naipe({ n: 10, color: '#c23a2c' })),
    ladron: () => monito(50, CM + 2, 1.15, '#8a5cc0', true) + en(50, CM + 9, 1.15, 0, `<path d="M-14 -4c5-4 10-3 14 0 4-3 9-4 14 0l-2 6c-4 3-8 2-12-1-4 3-8 4-12 1z" fill="${T}"/><circle cx="-6" cy="-1" r="1.8" fill="#fff"/><circle cx="6" cy="-1" r="1.8" fill="#fff"/>`),
    tormenta: () => nube(50, CM - 18, 1.3, '#8a96a3') + rayo(46, CM + 12, 1) + en(76, CM + 22, .55, 30, naipe({ dorso: true })),
    fiscal: () => en(50, CM, 1, 0, `<path d="M-20 -28h30l10 10v46h-40z" fill="#f3ead6" stroke="${T}" stroke-width="2.2" stroke-linejoin="round"/><path d="M10 -28v10h10" fill="none" stroke="${T}" stroke-width="2"/><path d="M-13 -14h18M-13 -6h26M-13 2h26M-13 10h14" stroke="#9a948a" stroke-width="2.4" stroke-linecap="round"/><circle cx="10" cy="17" r="9" fill="#c23a2c" stroke="#6b1a12" stroke-width="2"/>`),
    avaro: () => en(50, CM, 1.3, 0, naipe({ mejora: 'dorada', palo: 'oros' })) + prohibido(50, CM, 24),
    viuda: () => en(50, CM, 1.3, 0, naipe({ fig: 'rey' })) + en(50, CM, 1.15, 0, `<path d="M-18 -26h36v30l-6-4-6 5-6-5-6 5-6-5-6 4z" fill="#111" opacity=".55"/>`) + prohibido(50, CM, 24),
    comisario: () => jugada('escoba', { cy: CM }) + prohibido(50, CM + 4, 24),
    contrabandista: () => en(50, CM, 1.15, -14, naipe({ dorso: true })) + moneda(70, CM + 18, 11),
    skibidi: () => abanico(dorsos(3), { cy: CM }) + en(50, CM + 4, 1, 0, `<path d="M0 0a4 4 0 0 1 8 0 8 8 0 0 1-16 0 12 12 0 0 1 24 0 16 16 0 0 1-32 0" fill="none" stroke="#c06bff" stroke-width="4" stroke-linecap="round"/>`),
  };
  const COL_MAL = '#8f3228';
  function mal(m) {
    const id = String(m.id).split('-')[0], k = 'mal-' + id, persona = PERSONAS_MAL.includes(id);
    const d = hay(k) ? (persona ? HALO : '') + foto(k, persona ? { persona } : OBJ_MAL[id] || {}) : MAL[id] ? MAL[id]() : '';
    return d && d + marcoCarta(COL_MAL) + (id === 'mojada' ? numMojado(m.n) : '');
  }

  // ---------- Consumibles (ficha ovalada oscura) ----------
  const FC = '#22170a', DOR = '#f1cf7f';
  const CC = 72.5;
  const PINTURA = { oros: '#e8b33a', copas: '#d8432f', espadas: '#5b8fd0', bastos: '#5f9a4a' };
  // Pincel e Imán van con una carta del palo (o un abanico de la jugada) abajo a la derecha.
  const cartaPalo = (palo, x = 68, y = 98, s = .78, rot = 8) => en(x, y, s, rot, naipe({ palo }));
  const CONS = {
    descarte: () => hay('obj-descarte') ? foto('obj-descarte', { w: 74, h: 86 }) : en(46, CC + 4, 1, -14, naipe({ dorso: true })) + flecha(58, CC - 26, 78, CC - 34, DOR),
    sello: it => en(50, CC, 1.1, 0, naipe({ mejora: (it && it.mejora) || 'dorada', dibujo: `<circle r="9" fill="${{ dorada: '#e8b33a', marcada: '#c23a2c', bordada: '#2f63a6' }[(it && it.mejora) || 'dorada']}" stroke="${T}" stroke-width="1.6"/><path d="M-4 0l3 3 5-6" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>` })),
    tinte: it => {
      const palo = (it && it.palo) || 'copas';
      if (hay('obj-pincel')) return cartaPalo(palo, 38, CC + 6, .95, -8) + foto('obj-pincel', { cx: 64, cy: CC - 12, w: 52, h: 56 });
      return en(46, CC + 2, 1.05, -8, naipe({ palo })) + en(70, CC - 16, 1, 35, `<rect x="-3" y="-4" width="6" height="26" rx="2" fill="#a0662f" stroke="${T}" stroke-width="1.6"/><rect x="-4.5" y="-10" width="9" height="7" fill="#c9ced6" stroke="${T}" stroke-width="1.4"/><path d="M-4.5 -10c0-7 2-10 4.5-12 2.5 2 4.5 5 4.5 12z" fill="${PINTURA[palo]}" stroke="${T}" stroke-width="1.4"/>`);
    },
    mas1: () => en(50, CC, 1.1, 0, naipe({ n: '+1', color: '#2f8a4a' })),
    menos1: () => en(50, CC, 1.1, 0, naipe({ n: '−1', color: '#c23a2c' })),
    // La carta de adentro con el mismo fondo que las Maldiciones (bordó con el halo más claro al centro).
    jefe: () => en(50, CC, 1, 0, `<radialGradient id="fondo-jefe"><stop offset="0" stop-color="#7a2a22"/><stop offset="1" stop-color="#3b0f0c"/></radialGradient><rect x="-17" y="-25" width="34" height="50" rx="4.5" fill="url(#fondo-jefe)" stroke="${DOR}" stroke-width="2"/><circle r="9" fill="none" stroke="#ff9c8c" stroke-width="2.4"/><path d="M-6 -6l12 12" stroke="#ff9c8c" stroke-width="2.4"/>`) + giro(50, CC, 32, DOR),
    // Duplicar: la carta y su copia, sin el ×2.
    duplicar: () => en(42, CC - 4, 1.05, -6, naipe({ palo: 'espadas' })) + en(58, CC + 4, 1.05, 6, naipe({ palo: 'espadas' })),
    quemar: () => hay('obj-quemar') ? foto('obj-quemar', { w: 70, h: 92 }) : en(50, CC + 4, 1.05, 0, naipe({ dorso: '#5a4a3a' })) + llama(50, CC - 4, 1.05),
    mano: () => hay('obj-manos') ? foto('obj-manos', { w: 74, h: 80 }) : abanico(dorsos(2), { cy: CC - 4, s: .9 }),
    cambiomono: () => monito(50, CC, 1.05) + giro(50, CC, 30, DOR),
    comodin: () => en(50, CC, 1.1, 0, naipe({ comodin: true })),
  };

  // ---------- Mejoras (papel) y premios por saltar (ocre) ----------
  // Las mejoras van sin número y centradas; los premios y los "+N a una mano" llevan el número abajo.
  let premio = false;
  const cy0 = () => premio ? 62 : 72.5;
  // En el ocre de los premios el dorado y el cobre no se leían: ahí el número va oscuro con borde claro.
  const COL_PREMIO = { f: '#1d4f9a', m: '#9e1f14', x: '#9e1f14', p: '#7a3510', n: '#2a1a02' };
  const vo = (txt, t, siempre = false) => premio ? valor(txt, COL_PREMIO[t] || t, { y: 130, fondo: '#f7dc8f' }) : siempre ? valor(txt, t, { y: 128, fondo: '#e8dcc0' }) : '';
  // Pares/Impares = figuras: los números con caras de figura adentro.
  const conCara = (n, f) => ({ n, dibujo: gen(f) ? `<image href="${gen(f)}" x="-12" y="-11" width="26" height="33" preserveAspectRatio="xMidYMax meet"/>` : '' });
  const VALE = {
    // +1 Mano: las manos de Joaquín (antes, el botón dorado de Jugar mano).
    capturas: () => hay('obj-manos') ? foto('obj-manos', { cy: cy0(), w: 82, h: 86 }) + vo('+1', 'n') : en(50, cy0() - 2, 1, 0, `<rect x="-30" y="-13" width="60" height="26" rx="13" fill="#e8b33a" stroke="#8a5f1d" stroke-width="2"/><rect x="-30" y="-13" width="60" height="9" rx="4.5" fill="#f5d77e" opacity=".8"/><circle cx="26" cy="-13" r="10" fill="${T}" stroke="#f3ead6" stroke-width="2"/><path d="M22 -13h8M26 -17v8" stroke="#f3ead6" stroke-width="2.6" stroke-linecap="round"/><path d="M-16 0h22" stroke="#8a5f1d" stroke-width="3" stroke-linecap="round" opacity=".6"/>`) + vo('+1', 'n'),
    descartes: () => hay('obj-descarte') ? foto('obj-descarte', { cy: cy0(), w: 80, h: premio ? 88 : 100 }) + vo('+1', 'n') : en(46, cy0() + 2, 1.05, -14, naipe({ dorso: true })) + flecha(58, cy0() - 28, 80, cy0() - 36) + vo('+1', 'n'),
    mano: () => hay('obj-cartaextra') ? foto('obj-cartaextra', { cy: cy0(), w: 84, h: premio ? 88 : 100 }) + vo('+1', 'n') : abanico(dorsos(4), { cy: cy0() - 8, s: .85, abre: 13 }) + mano(50, cy0() + 22, .85) + vo('+1', 'n'),
    huecos: () => monito(29, cy0(), 1.05) + en(71, cy0(), 1.05, 0, `<rect x="-15" y="-21" width="30" height="42" rx="4" fill="none" stroke="${T}" stroke-width="2" stroke-dasharray="4 3"/><path d="M-6 0h12M0 -6v12" stroke="${T}" stroke-width="3" stroke-linecap="round"/>`) + vo('+1', 'n'),
    lugaresCons: () => en(50, cy0(), 1.25, 0, `<rect x="-16" y="-24" width="32" height="48" rx="16" fill="#22170a" stroke="#d29a3f" stroke-width="2" stroke-dasharray="5 3"/><path d="M-7 0h14M0 -7v14" stroke="#f1cf7f" stroke-width="3.4" stroke-linecap="round"/>`) + vo('+1', 'n'),
  };
  const MEJ_VAL = { dorada: ['+2', 'p'], marcada: ['+4', 'm'], bordada: ['+30', 'f'] };
  const flechaV = (x, y, sube) => `<path d="M${x} ${y + (sube ? 9 : -9)}V${y + (sube ? -9 : 9)}M${x - 7} ${y + (sube ? -2 : 2)}L${x} ${y + (sube ? -9 : 9)}L${x + 7} ${y + (sube ? -2 : 2)}" fill="none" stroke="${sube ? '#2f8a4a' : '#c23a2c'}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
  function obj(x) {
    const it = x.item || {}, cy = cy0();
    switch (x.id) {
      case 'vale': return (VALE[it.id] || VALE.descartes)();
      case 'refran': return jugada(x.jugada || it.id || 'terna', { cy: 62 - 4, s: .95 }) + vo(`+${x.n || 1}`, 'n', true);
      case 'estampa': case 'cartas': { const mj = it.id && MEJ_VAL[it.id] ? it.id : x.mejora || 'dorada', [t, c] = MEJ_VAL[mj];
        return (x.id === 'cartas' ? abanico([{ mejora: mj, dorso: false }, { mejora: mj }], { cy: cy - 4 }) : en(50, cy, 1.3, 0, naipe({ mejora: mj }))) + vo(t, c); }
      case 'palo': return en(28, cy, .95, -6, naipe({ palo: it.de || 'oros' })) + flecha(43, cy, 57, cy) + en(72, cy, .95, 6, naipe({ palo: it.a || 'copas' }));
      case 'impares': return abanico([conCara(1, 'sota'), conCara(3, 'caballo'), conCara(5, 'rey')], { cy: cy - 4, s: 1.05 });
      case 'pares': return abanico([conCara(2, 'sota'), conCara(4, 'caballo'), conCara(6, 'rey')], { cy: cy - 4, s: 1.05 });
      // +1 Descarte, −1 Mano: el descarte sube, las manos bajan.
      case 'apuesta': return hay('obj-descarte') && hay('obj-manos')
        ? foto('obj-descarte', { cx: 34, cy: cy - 24, w: 44, h: 50 }) + flechaV(76, cy - 24, true) + foto('obj-manos', { cx: 40, cy: cy + 26, w: 50, h: 46 }) + flechaV(76, cy + 26, false)
        : en(36, cy, .9, -10, naipe({ dorso: true })) + en(66, cy, .9, 10, naipe({ dorso: '#7a2a22' }));
      case 'iman': return hay('obj-iman')
        ? foto('obj-iman', { cx: 44, cy: cy - 14, w: 66, h: 68 }) + (it.palo ? cartaPalo(it.palo, 70, cy + 30, .78, 10) : it.jugada ? abanico(dorsos(JUG_N[it.jugada]), { cx: 66, cy: cy + 22, s: .6 }) : '')
        : en(50, cy, 1, 0, `<path d="M-22 -18v14a22 22 0 0 0 44 0v-14h-12v14a10 10 0 0 1-20 0v-14z" fill="#c23a2c" stroke="${T}" stroke-width="2.2" stroke-linejoin="round"/><rect x="-22" y="-26" width="12" height="9" fill="#c9ced6" stroke="${T}" stroke-width="2"/><rect x="10" y="-26" width="12" height="9" fill="#c9ced6" stroke="${T}" stroke-width="2"/>`)
          + (it.palo ? `<svg x="38" y="${cy + 10}" width="24" height="24" viewBox="0 0 48 48">${SIMBOLO[it.palo]}</svg>` : it.jugada ? abanico(dorsos(JUG_N[it.jugada]), { cy: cy + 30, s: .45 }) : '');
      // Un palo +5 fichas: como antes, la carta del palo con el +5 abajo (pedido de Joaquín: lleva número).
      case 'palofichas': return (it.palo ? en(50, 62, 1.1, 0, naipe({ palo: it.palo })) : abanico(['oros', 'copas', 'espadas', 'bastos'].map(p => ({ palo: p })), { cy: 58, s: .9 })) + vo('+5', 'f', true);
      // Más ahorro: la bolsa de monedas, como los premios de monedas, con su +1 abajo.
      case 'interes': return foto('obj-bolsa', { cy: 62, w: 74, h: 88 }) + vo('+1', 'p', true);
      case 'primera': return en(50, cy, 1.3, 0, naipe({ n: '1ª' }));
      case 'limpieza': return hay('obj-limpieza') ? foto('obj-limpieza', { cy: 72.5, w: 70, h: 104 })
        : en(50, cy, 1, 0, `<rect x="-17" y="-25" width="34" height="50" rx="4.5" fill="#3b0f0c" stroke="${T}" stroke-width="2"/>`) + en(50, cy, 1, 0, '<path d="M0 -14l3.5 9.5L13 -1l-9.5 3.5L0 12l-3.5-9.5L-13 -1l9.5-3.5z" fill="#f1cf7f"/>');
      case 'bolsa': case 'doble': return (hay('obj-bolsa') ? foto('obj-bolsa', { cy, w: 74, h: 88 })
        : en(50, cy, 1, 0, `<path d="M-8 -22h16l-4 8c14 4 20 14 20 24 0 10-8 16-24 16s-24-6-24-16c0-10 6-20 20-24z" fill="#c9a24a" stroke="${T}" stroke-width="2.2" stroke-linejoin="round"/><path d="M-10 -14h20" stroke="${T}" stroke-width="2.2"/>`) + moneda(50, cy + 12, 9)) + vo(x.id === 'doble' ? '×2' : `+${x.n || ''}`, 'p');
      case 'rebaja': return (hay('obj-rebaja') ? foto('obj-rebaja', { cy, w: 84, h: 86 }) : en(50, cy, 1, 0, `<path d="M-20 -14L4 -24L24 0L0 24L-20 4z" fill="#e8b33a" stroke="${T}" stroke-width="2.2" stroke-linejoin="round"/><circle cx="-8" cy="-8" r="4" fill="#f3ead6" stroke="${T}" stroke-width="1.8"/>`)) + vo('½', 'p');
      // Mono gratis: el Mono grande, que ocupe la carta.
      case 'mono': case 'raro': return monito(50, 72.5, 2.3, x.id === 'raro' ? '#8a5cc0' : '#4a7fc1');
    }
    return '';
  }

  // tipo: mono | mal | cons | obj | prom. Devuelve '' si no hay dibujo (queda el ícono sencillo).
  function dibujar(tipo, x) {
    let c = '';
    if (tipo === 'mono') c = mono(x);
    else if (tipo === 'mal') c = mal(x);
    else if (tipo === 'cons') { const id = String(x.id).replace(/^c-/, ''); c = CONS[id] ? CONS[id](x.item) : ''; }
    else { premio = tipo === 'prom'; try { c = obj(x); } finally { premio = false; } }
    return c ? svg(c) : '';
  }
  return { dibujar, naipe, abanico };
})();
