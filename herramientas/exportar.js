// Genera las cartas base en SVG para importar en Figma. Uso: node exportar.js <carpeta>
const fs = require('fs'), path = require('path');
const out = process.argv[2] || 'cartas-svg';
fs.mkdirSync(out, { recursive: true });
const html = fs.readFileSync(path.join(__dirname, '../src/arte.js'), 'utf8');
const SIMBOLO = eval('(' + html.slice(html.indexOf('const SIMBOLO = {') + 16, html.indexOf('};', html.indexOf('const SIMBOLO = {')) + 1) + ')');
const COLOR = { oros: '#b8860b', copas: '#c0392b', espadas: '#2d5f93', bastos: '#3f7a33' };
const FIG = { 8: 'Sota', 9: 'Caballo', 10: 'Rey' };
const W = 250, H = 360;
const marco = (fill, stroke) => `<rect id="fondo" x="2" y="2" width="${W - 4}" height="${H - 4}" rx="20" fill="${fill}" stroke="${stroke}" stroke-width="3"/>`;
const svg = (body, titulo) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><title>${titulo}</title>${body}</svg>\n`;
let n = 0;
for (const palo of Object.keys(COLOR)) for (let v = 1; v <= 10; v++) {
  const body = marco('#fbf6ea', '#d9d0bd') +
    `<text id="numero" x="22" y="78" font-family="Abril Fatface" font-size="72" fill="${COLOR[palo]}">${v}</text>` +
    `<g id="palo" transform="translate(${W / 2 - 66} ${H / 2 - 50}) scale(2.75)">${SIMBOLO[palo]}</g>` +
    (FIG[v] ? `<text id="figura" x="${W / 2}" y="${H - 24}" text-anchor="middle" font-family="Barlow Condensed" font-weight="700" font-size="26" fill="#6b6457">${FIG[v]}</text>` : '');
  fs.writeFileSync(path.join(out, `${palo}-${String(v).padStart(2, '0')}.svg`), svg(body, `${v} de ${palo}`)); n++;
}
let rayas = ''; for (let i = -H; i < W + H; i += 22) rayas += `<path d="M${i} 0L${i + H} ${H}" stroke="#8f2a2a" stroke-width="11"/>`;
fs.writeFileSync(path.join(out, 'dorso.svg'), svg(`<clipPath id="c"><rect x="10" y="10" width="${W - 20}" height="${H - 20}" rx="14"/></clipPath>${marco('#fbf6ea', '#d9d0bd')}<g id="trama" clip-path="url(#c)"><rect width="${W}" height="${H}" fill="#7a1f1f"/>${rayas}</g>`, 'Dorso'));
fs.writeFileSync(path.join(out, 'plantilla-mono.svg'), svg(`${marco('#fbf6ea', '#d9d0bd')}<rect id="rareza" x="2" y="2" width="${W - 4}" height="26" rx="20" fill="#7fa48f"/><rect id="ilustracion" x="24" y="50" width="${W - 48}" height="200" rx="12" fill="#e9e1cf" stroke="#cfc4ac" stroke-dasharray="8 6" stroke-width="2"/><text id="nombre" x="${W / 2}" y="292" text-anchor="middle" font-family="Abril Fatface" font-size="26" fill="#1d1a16">Nombre del Mono</text><text id="efecto" x="${W / 2}" y="326" text-anchor="middle" font-family="Barlow" font-size="17" fill="#4a453d">Efecto en una línea</text>`, 'Plantilla de Mono'));
fs.writeFileSync(path.join(out, 'plantilla-maldicion.svg'), svg(`${marco('#3a0f0c', '#d8432f')}<rect id="ilustracion" x="24" y="40" width="${W - 48}" height="210" rx="12" fill="#521612" stroke="#a8392b" stroke-dasharray="8 6" stroke-width="2"/><text id="nombre" x="${W / 2}" y="292" text-anchor="middle" font-family="Abril Fatface" font-size="26" fill="#ffd8cf">Nombre</text><text id="efecto" x="${W / 2}" y="326" text-anchor="middle" font-family="Barlow" font-size="17" fill="#f6b8ac">Efecto en una línea</text>`, 'Plantilla de Maldición'));
fs.writeFileSync(path.join(out, 'moneda-provisoria.svg'), `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 20 20"><title>Moneda provisoria</title><circle cx="10" cy="10" r="9" fill="#e8b33a" stroke="#8a6206" stroke-width="1.6"/><circle cx="10" cy="10" r="5.6" fill="none" stroke="#8a6206" stroke-width="1.2"/><path d="M8.6 7.2H10.6V13" fill="none" stroke="#8a6206" stroke-width="1.6" stroke-linecap="round"/></svg>\n`);
console.log('cartas', n, '+ dorso, plantillas y moneda');
