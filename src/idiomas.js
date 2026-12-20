/* ---------- Idiomas ----------
   El juego se escribe en español y se traduce al mostrarse: cada texto que entra a la pantalla (y los aria-label, title y alt)
   se busca en TRAD (src/traducciones.js), con los números como comodines ({}). Si el texto mezcla partes fijas con nombres o
   descripciones de Monos, Maldiciones, mazos, etc., esas partes se traducen aparte y se arma la frase con la plantilla.
   Por defecto, el idioma del celular; se cambia en Configuración. Lo que no está traducido queda en español (?faltan lo lista). */
const I18N = (() => {
  const LANGS = ['es', 'la', 'en', 'fr', 'it', 'pt'];
  const NOMBRES = { es: 'Español (Argentina)', la: 'Español (Latinoamérica)', en: 'English', fr: 'Français', it: 'Italiano', pt: 'Português' };
  const LOCALE = { es: 'es-AR', la: 'es-AR', en: 'en-US', fr: 'fr-FR', it: 'it-IT', pt: 'pt-BR' };
  const col = { en: 0, fr: 1, it: 2, pt: 3, la: 4 };
  const HTML_LANG = { es: 'es-AR', la: 'es-419' };
  const guardado = (() => { try { return (JSON.parse(localStorage.getItem('quince.ajustes') || '{}') || {}).idioma; } catch (e) { return null; } })();
  const delCelular = () => {
    for (const l of (navigator.languages || [navigator.language || 'en'])) {
      const c = String(l).slice(0, 2).toLowerCase(), pais = String(l).slice(3, 5).toUpperCase();
      // Español: con voseo en Argentina, Uruguay y Paraguay; con tú en el resto (también España y sin país).
      if (c === 'es') return ['AR', 'UY', 'PY'].includes(pais) ? 'es' : 'la';
      if (LANGS.includes(c)) return c;
    }
    return 'en';
  };
  let lang = LANGS.includes(guardado) ? guardado : delCelular();
  const faltan = new Set(), VER_FALTAN = /[?&]faltan\b/.test(location.search);
  const NUM = /\d+(?:[.,]\d+)*/g;
  const cache = new Map();
  let atomos = null, atomosRe = null;

  // Números: miles y decimales a la manera de cada idioma (en español: 1.234 y 0,5).
  function numero(s) {
    if (lang === 'en') return s.replace(/[.,]/g, ch => ch === '.' ? ',' : '.');
    if (lang === 'fr') return s.replace(/\.(?=\d{3}\b)/g, '\u202f');
    return s;
  }
  const llenar = (plantilla, vals) => plantilla.replace(/\{(\d)\}/g, (_, i) => vals[+i] ?? '');
  // Español de Latinoamérica: si la columna está vacía, queda igual que el de Argentina.
  const fila = k => { const f = TRAD[k]; if (!f) return undefined; const v = f[col[lang]]; if (v || lang !== 'la') return v; let i = 0; return k.replace(/\{\}/g, () => `{${i++}}`); };

  // Partes con nombre propio: se buscan dentro de frases armadas por el juego.
  function armarAtomos() {
    const s = new Set();
    const C = typeof Core !== 'undefined' ? Core : null;
    if (C) {
      [...C.MONOS, ...C.MALDICIONES].forEach(m => { s.add(m.nombre); s.add(m.desc); });
      C.MAZOS.forEach(m => { s.add(m.nombre); s.add(m.desc); s.add(m.titulo); });
      Object.values(C.LOGROS).forEach(v => s.add(v));
            Object.values(C.CONSUMIBLES || {}).forEach(c => { if (c && c.desc) s.add(c.desc); if (c && c.nombre) s.add(c.nombre); });
    }
    if (C) Object.values(C.MEJORAS).forEach(v => s.add(v));
    ['Común', 'Poco común', 'Raro', 'Legendario', 'común', 'poco común', 'raro', 'legendario', 'Pareja', 'Terna', 'Cuaterna', 'Escoba', 'Parejas', 'Ternas', 'Cuaternas', 'Escobas',
      'oros', 'copas', 'espadas', 'bastos', 'Oros', 'Copas', 'Espadas', 'Bastos', 'Sota', 'Caballo', 'Rey',
      'dorada', 'marcada', 'bordada', 'doradas', 'marcadas', 'bordadas'].forEach(x => s.add(x));
    ['Mono', 'Jefe'].forEach(x => s.delete(x)); // palabras comunes: van escritas en las plantillas
    atomos = [...s].filter(x => x && x.length > 2).sort((a, b) => b.length - a.length);
    const esc = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    atomosRe = new RegExp(`(?<![\\p{L}])(?:${atomos.map(esc).join('|')})(?![\\p{L}])`, 'gu');
  }

  function directo(k) {
    let v = fila(k); if (v !== undefined) return v;
    const nums = k.match(NUM); if (!nums) return undefined;
    v = fila(k.replace(NUM, '{}')); return v === undefined ? undefined : llenar(v, nums.map(numero));
  }

  // Plantillas con comodines ("Compraste {}", "{}, {} monedas. {}"): cada parte se traduce aparte.
  let moldes = null;
  function armarMoldes() {
    const esc = x => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    moldes = Object.keys(TRAD).filter(k => k.includes('{}') && k.replace(/\{\}/g, '').replace(/[\s·:,.()]/g, '').length >= 2)
      .map(k => ({ k, lit: k.replace(/\{\}/g, '').length, re: [new RegExp('^' + k.split('{}').map(esc).join('(.+?)') + '$', 'u'), new RegExp('^' + k.split('{}').map(esc).join('(.+)') + '$', 'u')] }))
      .sort((a, b) => b.lit - a.lit);
  }
  function porMolde(k, prof) {
    if (prof > 3) return undefined;
    if (!moldes) armarMoldes();
    for (const m of moldes) for (const re of m.re) {
      const g = k.match(re); if (!g) continue;
      const vals = [];
      for (const parte of g.slice(1)) {
        if (!/\p{L}/u.test(parte)) { vals.push(numero(parte)); continue; }
        const t = trad(parte.trim(), prof + 1); if (t === undefined) { vals.length = 0; break; }
        vals.push(parte.replace(parte.trim(), () => t));
      }
      if (vals.length === g.length - 1) return llenar(fila(m.k), vals);
    }
    return undefined;
  }

  // Traducción de un texto sin espacios en los bordes; undefined si no está.
  function trad(k, prof = 0) {
    if (cache.has(k)) { const v = cache.get(k); return v === null ? undefined : v; }
    let v = directo(k);
    if (v === undefined) {
      if (!atomos) armarAtomos();
      const vals = [];
      const plantilla = k.replace(atomosRe, m => { vals.push(directo(m) ?? m); return '\u0000'; }).replace(NUM, m => { vals.push(numero(m)); return '\u0001'; });
      if (vals.length) {
        // Los comodines se numeran en el orden en que aparecen (nombres y números mezclados).
        const orden = []; let ia = 0, in_ = 0;
        const nAt = (k.match(atomosRe) || []).length;
        const clave = plantilla.replace(/[\u0000\u0001]/g, ch => { orden.push(ch === '\u0000' ? ia++ : nAt + in_++); return '{}'; });
        const t = fila(clave);
        if (t !== undefined) v = llenar(t, orden.map(i => vals[i]));
      }
    }
    if (v === undefined) v = porMolde(k, prof);
    // Francés: "de épées" → "d'épées".
    if (v !== undefined && lang === 'fr') v = v.replace(/\b([Dd])e (?=[aeiouéèêhAEIOUÉÈÊ])/g, "$1'");
    if (v !== undefined || prof === 0) cache.set(k, v === undefined ? null : v);
    return v;
  }

  // Lo que ya está traducido no se anota como faltante.
  let salidas = null;
  const yaTraducido = k => {
    if (!salidas) salidas = new Set(Object.values(TRAD).map(f => (f[col[lang]] || '').replace(/\{\d\}/g, '{}')));
    return salidas.has(k.replace(NUM, '{}'));
  };

  // Traduce un texto entero (los espacios de los bordes se respetan).
  function T(texto) {
    if (lang === 'es' || texto == null) return texto;
    const s = String(texto), k = s.trim();
    if (!k || !/\p{L}{2}/u.test(k)) return s;
    const v = trad(k);
    if (v === undefined && VER_FALTAN && !yaTraducido(k)) faltan.add(k.replace(NUM, '{}'));
    return v === undefined ? s : s.replace(k, () => v);
  }

  /* Pantalla: se traduce todo lo que entra, guardando el original para poder cambiar de idioma sin recargar. */
  const ATR = ['aria-label', 'title', 'alt', 'placeholder'];
  const orig = new WeakMap(); // nodo de texto -> [original, traducido]
  const origAtr = new WeakMap(); // elemento -> { atributo: [original, traducido] }
  const saltar = el => el && el.closest && el.closest('script,style,textarea,[translate=no]');
  function texto(n) {
    const d = n.data, o = orig.get(n);
    if (o && d === o[1]) return;
    const es = d; const t = T(es);
    orig.set(n, [es, t]);
    if (t !== d) n.data = t;
  }
  function atributos(el) {
    if (!el.getAttribute) return;
    for (const a of ATR) {
      const v = el.getAttribute(a); if (v == null) continue;
      const m = origAtr.get(el) || {}; const o = m[a];
      if (o && v === o[1]) continue;
      const t = T(v); m[a] = [v, t]; origAtr.set(el, m);
      if (t !== v) el.setAttribute(a, t);
    }
  }
  function recorrer(raiz) {
    if (raiz.nodeType === 3) { if (!saltar(raiz.parentElement)) texto(raiz); return; }
    if (raiz.nodeType !== 1 && raiz.nodeType !== 9 && raiz.nodeType !== 11) return;
    if (raiz.nodeType === 1 && saltar(raiz)) return;
    if (raiz.nodeType === 1) atributos(raiz);
    const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
      acceptNode: n => n.nodeType === 1 && /^(SCRIPT|STYLE|TEXTAREA)$/.test(n.tagName) || (n.nodeType === 1 && n.getAttribute('translate') === 'no') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    let n; while ((n = w.nextNode())) n.nodeType === 3 ? texto(n) : atributos(n);
  }
  const obs = new MutationObserver(lista => {
    if (lang === 'es') return;
    for (const m of lista) {
      if (m.type === 'characterData') { if (!saltar(m.target.parentElement)) texto(m.target); }
      else if (m.type === 'attributes') { if (!saltar(m.target)) atributos(m.target); }
      else m.addedNodes.forEach(recorrer);
    }
  });
  obs.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATR });

  // Cambiar de idioma: lo que está en pantalla vuelve a su original y se traduce de nuevo.
  function cambiar(nuevo) {
    if (!LANGS.includes(nuevo) || nuevo === lang) return;
    obs.takeRecords();
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    const nodos = []; let n; while ((n = w.nextNode())) nodos.push(n);
    nodos.forEach(n => {
      if (n.nodeType === 3) { const o = orig.get(n); if (o && n.data === o[1]) { n.data = o[0]; orig.delete(n); } }
      else { const m = origAtr.get(n); if (m) { for (const a in m) if (n.getAttribute(a) === m[a][1]) n.setAttribute(a, m[a][0]); origAtr.delete(n); } }
    });
    lang = nuevo; cache.clear(); salidas = null; obs.takeRecords();
    document.documentElement.lang = HTML_LANG[lang] || lang;
    if (lang !== 'es') recorrer(document.body);
  }
  document.documentElement.lang = HTML_LANG[lang] || lang;
  if (document.body && lang !== 'es') recorrer(document.body);
  document.addEventListener('DOMContentLoaded', () => { if (lang !== 'es') recorrer(document.body); });

  // Palabras que el texto pinta de color (fichas en azul, mult en rojo, monedas en cobre).
  const COLOR = {
    es: { f: 'fichas?', p: 'monedas?' }, la: { f: 'fichas?', p: 'monedas?' }, en: { f: 'chips?', p: 'coins?' }, fr: { f: 'jetons?', p: 'pièces?' },
    it: { f: 'fiches|fiche', p: 'monete|moneta' }, pt: { f: 'fichas?', p: 'moedas?' },
  };
  return {
    T, cambiar, LANGS, NOMBRES,
    get lang() { return lang; }, get locale() { return LOCALE[lang]; }, get color() { return COLOR[lang]; },
    faltan: () => [...faltan].sort(),
  };
})();
const T = I18N.T;
