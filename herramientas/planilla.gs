// Apps Script de la planilla "Quinze · Datos de prueba".
// Uso: en la planilla, Extensiones → Apps Script, pegar esto, Implementar → Nueva implementación →
// Aplicación web, "Ejecutar como: yo", "Quién tiene acceso: cualquier usuario". La URL /exec va en src/analitica.js.
var COMUNES = ['pantalla', 'mazo', 'plaza', 'ronda', 'monedas', 'puntos', 'objetivo', 'manos', 'descartes', 'monos'];

function doPost(e) {
  var lote = JSON.parse(e.postData.contents);
  var txt = function (v) {
    if (v === undefined || v === null) return '';
    if (typeof v === 'number' || typeof v === 'boolean') return v;
    v = String(v).slice(0, 2000);
    return /^[=+\-@]/.test(v) ? "'" + v : v; // que nada se lea como fórmula
  };
  var eventos = [], propuestas = [];
  (lote.e || []).slice(0, 200).forEach(function (x) {
    var detalle = {};
    Object.keys(x).forEach(function (k) { if (k !== 't' && k !== 'evento' && COMUNES.indexOf(k) < 0) detalle[k] = x[k]; });
    var fecha = new Date(x.t || Date.now());
    eventos.push([fecha, txt(lote.quien), txt(lote.jugador), txt(lote.sesion), txt(lote.version), txt(x.evento)]
      .concat(COMUNES.map(function (k) { return txt(x[k]); }))
      .concat([Object.keys(detalle).length ? txt(JSON.stringify(detalle)) : '']));
    if (x.evento === 'propuesta') propuestas.push([fecha, txt(lote.quien), txt(lote.jugador), txt(lote.version), txt(x.donde), txt(x.plaza), txt(x.ronda), txt(x.texto)]);
  });
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var agregar = function (nombre, filas) {
      if (!filas.length) return;
      var h = ss.getSheetByName(nombre);
      h.getRange(h.getLastRow() + 1, 1, filas.length, filas[0].length).setValues(filas);
    };
    agregar('Eventos', eventos);
    agregar('Propuestas', propuestas);
  } finally {
    lock.releaseLock();
  }
  return ContentService.createTextOutput('ok');
}

function doGet() { return ContentService.createTextOutput('Quinze: datos de prueba activos'); }
