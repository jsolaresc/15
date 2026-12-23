// Lo mínimo para que Quinze ande en el navegador interno de un estéreo Android viejo (desde Chrome 61, de 2017).
(function () {
  var chrome = /Chrome\/(\d+)/.exec(navigator.userAgent);
  if (chrome && +chrome[1] < 61) {
    document.documentElement.innerHTML = '<body style="background:#0b0f0c;color:#fff;font:24px sans-serif;padding:40px">Quinze necesita Android System WebView 61 o m\u00e1s nuevo. Este equipo tiene ' + chrome[1] + '.</body>';
    window.stop(); return;
  }
  // Pantalla siempre de 500 px de alto y 853 o más de ancho, sin importar la densidad del estéreo.
  var ALTO = 500, ANCHO = 853, meta = document.querySelector('meta[name=viewport]'), puesto = 0;
  function medir() {
    var w = screen.width, h = screen.height;
    if (window.outerWidth > 0 && window.outerHeight > 0) { w = window.outerWidth; h = window.outerHeight; }
    if (h > w) { var x = w; w = h; h = x; }
    var ancho = Math.max(ANCHO, Math.round(ALTO * w / h));
    if (ancho !== puesto) { puesto = ancho; meta.setAttribute('content', 'width=' + ancho + ',user-scalable=no'); }
  }
  medir(); addEventListener('resize', medir);

  if (!Array.prototype.at) Array.prototype.at = function (i) { return this[i < 0 ? this.length + i : i]; };
  if (!Promise.prototype.finally) Promise.prototype.finally = function (f) {
    return this.then(function (v) { return Promise.resolve(f()).then(function () { return v; }); },
      function (e) { return Promise.resolve(f()).then(function () { throw e; }); });
  };
  if (!window.ResizeObserver) window.ResizeObserver = function (f) { this.observe = function () { addEventListener('resize', f); }; this.disconnect = function () {}; };
  // style.translate (arrastrar cartas y Monos): se pasa a transform.
  if (!('translate' in document.documentElement.style)) {
    Object.defineProperty(CSSStyleDeclaration.prototype, 'translate', {
      get: function () { return this._t || ''; },
      set: function (v) { this._t = v; this.transform = v ? 'translate(' + v.replace(' ', ',') + ')' : ''; }
    });
    var animar = Element.prototype.animate;
    Element.prototype.animate = function (cuadros, op) {
      return animar.call(this, cuadros.map(function (c) { return c.translate ? { transform: 'translate(' + c.translate.replace(' ', ',') + ')' } : c; }), op);
    };
  }
  // Números enormes: "12,3 M" (el formato compacto llegó en 2019).
  var viejo; try { viejo = (12e6).toLocaleString('es', { notation: 'compact' }).length > 6; } catch (e) { viejo = true; }
  if (viejo) {
    var normal = Number.prototype.toLocaleString;
    Number.prototype.toLocaleString = function (l, o) {
      if (!o || o.notation !== 'compact') return normal.call(this, l, o);
      var n = +this, en = /^en/.test(l), u = n >= 1e12 ? [1e12, en ? 'T' : ' B'] : n >= 1e9 ? (en ? [1e9, 'B'] : [1e6, ' M']) : n >= 1e6 ? [1e6, en ? 'M' : ' M'] : n >= 1e3 ? [1e3, en ? 'K' : ' mil'] : [1, ''];
      return normal.call(n / u[0], l, { maximumFractionDigits: 1 }) + u[1];
    };
  }
  // Busca palabras enteras sin mirar atrás en la expresión (eso llegó en Chrome 62). Se usa en replace() y match().
  window.sinLetraAntes = function (patron) {
    var re = new RegExp(patron, 'g'), letra = /[a-zA-Z\u00c0-\u024f]/;
    function recorrer(s, f) {
      var m; re.lastIndex = 0;
      while ((m = re.exec(s))) {
        if (m.index && letra.test(s[m.index - 1])) { re.lastIndex = m.index + 1; continue; }
        f(m[0], m.index);
      }
    }
    var o = {};
    o[Symbol.replace] = function (s, f) { var r = '', i = 0; recorrer(s, function (t, p) { r += s.slice(i, p) + f(t); i = p + t.length; }); return r + s.slice(i); };
    o[Symbol.match] = function (s) { var r = []; recorrer(s, function (t) { r.push(t); }); return r.length ? r : null; };
    return o;
  };
  // Sin anuncios y con Continuar gratis.
  try { localStorage.setItem('quinze_premium', '1'); } catch (e) {}
})();
