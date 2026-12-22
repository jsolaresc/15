/* ---------- Actualizar el juego (solo en la app de Android instalada desde Google Play) ----------
   Pedido de Joaquín (22 dic): media pantalla de Google en la portada y nada dentro de la partida.
   - Si acepta, una hoja nuestra muestra el avance; al terminar se instala y el juego se vuelve a abrir solo.
   - La cruz cierra la hoja: la descarga sigue y se instala la próxima vez que esté en la portada.
   - Si cierra el cuadro de Google, no se le vuelve a ofrecer por 3 días.
   Lo nativo está en Actualizar.java. En la web no hace nada. */
const Actualizar = (() => {
  const ESPERA = 3 * 24 * 60 * 60e3, CADA = 500, GUARDADO = 3000;
  const cap = window.Capacitor;
  const Play = cap?.isNativePlatform?.() && typeof cap.nativePromise === 'function'
    ? metodo => cap.nativePromise('Actualizar', metodo, {}) : null;
  const pausa = ms => new Promise(ok => setTimeout(ok, ms));
  const enPortada = () => pantalla === 'inicio' && $('hoja').classList.contains('hide');
  let ocupado = false, fallo = false, abierta = false;

  function mostrar(titulo, conCruz) {
    abierta = true;
    hoja(`${conCruz ? '<button class="ico baja-x" id="bajaX" aria-label="Cerrar"><svg class="i" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' : ''}<h2 class="baja-t">${titulo}</h2><div class="baja" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-label="Avance"><i><u id="bajaU"></u></i><b id="bajaN"></b></div>`, titulo);
    if (conCruz) $('bajaX').onclick = () => { Sonido.fx.tocar(); cerrar(); };
  }
  function pintar(parte) {
    const n = Math.floor(Math.min(1, parte) * 100);
    $('bajaU').style.width = n + '%'; $('bajaN').textContent = n + '%';
    document.querySelector('.baja').setAttribute('aria-valuenow', n);
  }
  function cerrar() { if (abierta) { abierta = false; cerrarHoja(); } }
  function error() { fallo = true; cerrar(); toast('<span>No se pudo actualizar</span>'); }

  async function instalar() {
    mostrar('Instalando', false); pintar(1);
    await pausa(GUARDADO); // el navegador interno tarda un poco en escribir la partida guardada
    await Play('instalar');
  }
  async function bajar() {
    mostrar('Descargando', true); pintar(0);
    while (abierta) {
      const a = await Play('avance');
      if (!abierta) return;
      if (a.estado === 'lista') return instalar();
      if (a.estado === 'error') throw new Error('descarga');
      pintar(a.parte || 0);
      await pausa(CADA);
    }
  }

  // Se llama al abrir el juego, al llegar a la portada y al volver a la app.
  async function revisar() {
    if (!Play || ocupado || fallo || !enPortada()) return;
    ocupado = true;
    let empezo = false;
    try {
      const e = await Play('estado');
      if (!enPortada()) return;
      if (e.estado === 'lista') { empezo = true; await instalar(); return; }
      if (e.estado !== 'nada' && e.estado !== 'error') return; // ya se está bajando
      if (!e.hay || Date.now() - cargar('actualizarNo', 0) < ESPERA) return;
      const { respuesta } = await Play('pedir');
      if (respuesta === 'no') guardar('actualizarNo', Date.now());
      if (respuesta === 'error') fallo = true;
      if (respuesta === 'si') { empezo = true; await bajar(); }
    } catch (e) { if (empezo) error(); else fallo = true; } // sin Play o sin internet: se prueba en el próximo arranque
    finally { ocupado = false; }
  }
  if (Play) document.addEventListener('visibilitychange', () => { if (!document.hidden) revisar(); });
  return { revisar };
})();
