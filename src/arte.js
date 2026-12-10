// Arte dibujado por código: cartel fileteado de la portada y símbolos de los palos.
/* ---------- Cartel fileteado ---------- */
function cartel() {
  const s = $('cartel');
  const W = 800, H = 520;
  const voluta = (R, turns, w0, grad) => {
    const N = 90, pts = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, th = t * turns * Math.PI * 2, r = R * Math.exp(-2.1 * t);
      pts.push([r * Math.cos(th), r * Math.sin(th), w0 * (1 - .82 * t)]);
    }
    const out = [], inn = [], hi = [];
    for (let i = 0; i <= N; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N, i + 1)], p = pts[i];
      let nx = -(b[1] - a[1]), ny = b[0] - a[0];
      const L = Math.hypot(nx, ny) || 1; nx /= L; ny /= L;
      out.push(`${(p[0] + nx * p[2] / 2).toFixed(1)},${(p[1] + ny * p[2] / 2).toFixed(1)}`);
      inn.push(`${(p[0] - nx * p[2] / 2).toFixed(1)},${(p[1] - ny * p[2] / 2).toFixed(1)}`);
      hi.push(`${(p[0] + nx * p[2] * .22).toFixed(1)},${(p[1] + ny * p[2] * .22).toFixed(1)}`);
    }
    return `<path d="M${out.join('L')}L${inn.reverse().join('L')}Z" fill="url(#${grad})" stroke="#140a05" stroke-width="2.2" stroke-linejoin="round"/><path d="M${hi.join('L')}" fill="none" stroke="#fff" stroke-width="1.4" opacity=".75" stroke-linecap="round"/>`;
  };
  const hoja = (x, y, len, ang, grad) => `<g transform="translate(${x} ${y}) rotate(${ang})"><path d="M0 0C${len * .3} ${-len * .38} ${len * .78} ${-len * .3} ${len} 0C${len * .72} ${len * .17} ${len * .3} ${len * .22} 0 0Z" fill="url(#${grad})" stroke="#140a05" stroke-width="2"/><path d="M${len * .08} ${-len * .02}Q${len * .5} ${-len * .16} ${len * .9} 0" fill="none" stroke="#fff" stroke-width="1.3" opacity=".8"/></g>`;
  const flor = (x, y, r, c) => { let p = ''; for (let i = 0; i < 5; i++) { const a = i * 72; p += `<ellipse cx="0" cy="${-r * .62}" rx="${r * .42}" ry="${r * .62}" transform="rotate(${a})" fill="${c}" stroke="#140a05" stroke-width="1.6"/>`; } return `<g transform="translate(${x} ${y})">${p}<circle r="${r * .3}" fill="#f5c400" stroke="#140a05" stroke-width="1.5"/><circle r="${r * .11}" cx="${-r * .08}" cy="${-r * .08}" fill="#fff"/></g>`; };
  const esquina = `<g>${voluta(78, 1.55, 26, 'gR')}<g transform="translate(96 14) rotate(-30)">${voluta(44, 1.35, 16, 'gV')}</g><g transform="translate(18 92) rotate(55) scale(-1 1)">${voluta(40, 1.3, 15, 'gA')}</g>${hoja(52, -34, 70, -8, 'gV')}${hoja(-30, 60, 62, 92, 'gA')}${hoja(120, 50, 48, 20, 'gR')}${flor(150, -4, 15, '#d62828')}</g>`;
  const pos = [[92, 96, 1, 1], [W - 92, 96, -1, 1], [92, H - 96, 1, -1], [W - 92, H - 96, -1, -1]];
  const esquinas = pos.map(([x, y, sx, sy]) => `<g transform="translate(${x} ${y}) scale(${sx} ${sy})">${esquina}</g>`).join('');
  const cinta = `<g transform="translate(400 400)"><path d="M-250 -6L-300 -24L-282 12L-300 46L-238 36Z" fill="#5aa9dc" stroke="#140a05" stroke-width="2.2"/><path d="M250 -6L300 -24L282 12L300 46L238 36Z" fill="#5aa9dc" stroke="#140a05" stroke-width="2.2"/><path d="M-250 -14Q0 30 250 -14L250 30Q0 74 -250 30Z" fill="#fff" stroke="#140a05" stroke-width="2.4"/><path d="M-250 -14Q0 30 250 -14L250 -4Q0 40 -250 -4Z" fill="#5aa9dc"/><path d="M-250 20Q0 64 250 20L250 30Q0 74 -250 30Z" fill="#5aa9dc"/><path id="curva" d="M-220 13Q0 56 220 13" fill="none"/><text font-family="Abril Fatface,serif" font-size="27" fill="#1a1a1a" text-anchor="middle"><textPath href="#curva" startOffset="50%">Escoba de quince</textPath></text></g>`;
  // Logo "Quinze": letra gruesa con sombra corrida, contorno negro y rojo, relleno dorado,
  // bisel blanco por dentro y filete cortado, como en los carteles de fileteado.
  const L = 'Quinze', X = 400, Y = 292, tx = (extra = '') => `<text x="${X}" y="${Y}" ${extra}>${L}</text>`;
  const t15 = `<defs><clipPath id="cLetra"><text x="${X}" y="${Y}" font-family="Abril Fatface,serif" font-size="160" text-anchor="middle" letter-spacing="2">${L}</text></clipPath></defs>
    <g font-family="Abril Fatface,serif" font-size="160" text-anchor="middle" letter-spacing="2" stroke-linejoin="round">
      ${tx('transform="translate(9 9)" fill="#000" opacity=".85"')}
      ${tx('transform="translate(6 6)" fill="#7a1a10" stroke="#140a05" stroke-width="16"')}
      ${tx('fill="none" stroke="#140a05" stroke-width="18"')}
      ${tx('fill="none" stroke="#d62828" stroke-width="9"')}
      ${tx('fill="url(#gOro)"')}
      <g clip-path="url(#cLetra)">${tx('transform="translate(-5 -5)" fill="none" stroke="#fff" stroke-width="4" opacity=".9"')}${tx('transform="translate(4 5)" fill="none" stroke="#b86e00" stroke-width="5" opacity=".7"')}</g>
    </g>
    `;
  const marco = `<rect x="14" y="14" width="${W - 28}" height="${H - 28}" rx="26" fill="none" stroke="#f5c400" stroke-width="5"/><rect x="26" y="26" width="${W - 52}" height="${H - 52}" rx="18" fill="none" stroke="#d62828" stroke-width="2.5"/>`;
  const grads = [['gR', '#ff5a3c', '#9e1414'], ['gV', '#5fd17f', '#136b33'], ['gA', '#6ec3ff', '#1a4fa0'], ['gOro', '#fff2a8', '#f0a500']]
    .map(([id, a, b]) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`).join('');
  s.innerHTML = `<defs>${grads}</defs><rect width="${W}" height="${H}" fill="#0b0b0b"/>${marco}${esquinas}${flor(400, 64, 20, '#d62828')}${hoja(370, 64, 50, 190, 'gV')}${hoja(430, 64, 50, -10, 'gV')}${t15}${cinta}`;
}

const SIMBOLO = {
  oros: '<circle cx="24" cy="24" r="17" fill="#e8b33a" stroke="#8a6206" stroke-width="2.5"/><circle cx="24" cy="24" r="9" fill="none" stroke="#8a6206" stroke-width="2"/><circle cx="24" cy="24" r="3" fill="#8a6206"/>',
  copas: '<path d="M10 9H38C38 22 32 28 24 29C16 28 10 22 10 9Z" fill="#d8432f" stroke="#7a1a10" stroke-width="2.2"/><path d="M21 29H27V36H21Z" fill="#e8b33a" stroke="#7a1a10" stroke-width="2"/><path d="M14 41H34L31 36H17Z" fill="#e8b33a" stroke="#7a1a10" stroke-width="2"/>',
  espadas: '<path d="M24 3L28 9V32H20V9Z" fill="#b9d0e8" stroke="#1d3f63" stroke-width="2"/><path d="M13 32H35V36H13Z" fill="#e8b33a" stroke="#1d3f63" stroke-width="2"/><path d="M21.5 36H26.5V45H21.5Z" fill="#2d5f93" stroke="#1d3f63" stroke-width="2"/>',
  bastos: '<path d="M18 45L15 12C14 6 19 3 24 3C30 3 34 7 33 13L28 45Z" fill="#8ab96b" stroke="#2c4f1f" stroke-width="2.2"/><circle cx="21" cy="17" r="2.6" fill="#2c4f1f"/><circle cx="27" cy="26" r="2.6" fill="#2c4f1f"/><circle cx="22" cy="35" r="2.4" fill="#2c4f1f"/>'
};
