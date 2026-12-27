# Quinze

Quinze es un roguelike de cartas con baraja española de 40 cartas, inspirado en la Escoba de 15. Juntá cartas de tu mano que sumen 15, llegá al objetivo de cada ronda y pasá de nivel en nivel comprando Monos y esquivando Maldiciones.

**Jugar:** https://jsolaresc.github.io/15/

## Para quien prueba (QA)

- Pensado primero para el celular, siempre en vertical (el modo apaisado queda para después del MVP; en PC se ve como una columna centrada). Todo entra en una pantalla, sin scroll. En PC también anda (teclas: 1-9 eligen cartas, Enter juega, D descarta, Esc pausa).
- Monos, Maldiciones y objetos se leen tocándolos; tocar de nuevo o afuera cierra el detalle.
- La Colección y la Configuración se guardan en el navegador. `#todos` al final de la dirección desbloquea todos los mazos.
- Si algo se ve mal o no anda, anotá qué dispositivo y navegador usabas, en qué nivel y ronda estabas, y qué hiciste justo antes.
- Tocá la pantalla durante la cuenta de una captura para adelantarla.
- Dificultades: cada mazo tiene 5 (estrellas, en un modal al tocar Jugar). Se abre la siguiente ganando la anterior con ese mazo; con `?prueba` están todas abiertas. Al perder se puede Continuar sin límite y esa partida ya no cuenta para logros, Colección, desbloqueos ni récords.

## Análisis de juego

`src/analitica.js` anota cada partida en la planilla de Google "Quinze · Datos de prueba": rondas, manos, descartes, compras, tutorial, abandonos. Los eventos viajan en tandas a un Apps Script (`herramientas/planilla.gs`) y se activan al poner su URL en `ANALITICA.url`; sin URL no se manda nada. Desde el 18 dic solo registra a quien entró alguna vez con un link de probador (`?quien=`, `?yo` o `?prueba`), que ve un aviso una vez; quien juega sin link no manda nada.

- Link para un probador: `https://jsolaresc.github.io/15/?quien=Ana` (etiqueta sus partidas con ese nombre).
- `?yo` marca tu navegador como "Joaquín (interno)". Con `#debug` no se registra nada.

## Cómo está armado

- `index.html`: el juego completo en un solo archivo (es lo que publica GitHub Pages). No se edita a mano: lo genera `build.py`.
- `src/core.js`: las reglas, sin interfaz.
- `src/ui.html`: la interfaz.
- `src/analitica.js`: registro de eventos para el análisis de juego.
- `src/compartir.js`: botón Compartir de Ganaste y Perdiste (imagen con el resultado). En la app usa `Compartir.java`; en la web, el menú del navegador o la descarga de la imagen.
- `src/historial.js`: pestaña Historial de Colección (últimas 300 partidas: ganadas, perdidas y abandonadas), con detalle, seed y Compartir.
- Seeds: cada Jefe, tienda y reparto tiene su propio azar, que sale de la seed (`azar` en `src/core.js`). El código lleva, después del guion, el mazo, la dificultad y lo que a esa persona le faltaba desbloquear. Los mazos nuevos van al final de `MAZOS`. Un Mono o Maldición nuevo que se desbloquea va al final de `BLOQUEABLES`; si un cambio de reglas hace que una seed vieja dé otra partida, subir `REGLAS`. Pruebas: `node herramientas/probar-seeds.js`.
- `src/traducciones.tsv`: los textos en inglés, francés, italiano, portugués y español de Latinoamérica (con tú; columna es-419, vacía = igual que el de Argentina) (se abre en una planilla; columnas separadas por tabulación). El juego se escribe en español y `src/idiomas.js` traduce lo que aparece en pantalla. Arranca en el idioma del celular (español: Argentina, Uruguay y Paraguay con voseo, el resto con tú; si no es ninguno, en inglés) y se cambia en Configuración > Idioma. Para ver qué textos faltan: abrir el juego con `?faltan` y en la consola `I18N.faltan()`.
- `musica/`: la música de Joaquín (15, 15 Jefe y 15 Triunfo), en loop; los archivos ya vienen bajos (−17 dB); en Configuración, Volumen, Música y Efectos arrancan en 100 (suben hasta 150).
- `src/arte.js`: el cartel fileteado de la portada y los símbolos de los palos.
- `herramientas/sim.js`: simulación de equilibrio (`node herramientas/sim.js 300 rojo 1`: partidas, mazo y dificultad).
- `herramientas/exportar.js`: genera las cartas base en SVG (`node herramientas/exportar.js cartas-svg`).
- `cartas-svg/`: 40 naipes, dorso, plantillas de Mono y Maldición y moneda provisoria, a 250 × 360 px, para diseñar en Figma.
- `versiones/v1/`: la primera versión, con mesa.

Después de cambiar algo en `src/`, corré `python3 build.py` para regenerar `index.html`.

## App de Android (Capacitor)
- Paquete: `com.ronavideogames.quinze` (desarrollador Rona Videogames) (capacitor.config.json y android/app/build.gradle). No se puede cambiar después de la primera subida a Google Play.
- `.github/workflows/android.yml` corre solo a mano (Actions > Android > Run workflow), así los cambios se prueban primero en la web: deja un APK de prueba y, si están los secretos de firma, el AAB para Google Play (pestaña Actions).
- Anuncios: `src/anuncios.js` (AdMob, solo en la app). Los IDs de los bloques van en `BLOQUES`; vacíos = anuncios de prueba de Google.
- Premium: `src/premium.js` y `Compras.java` (Google Play, producto `premium`). Solo desde la versión 1.1.0: al correr el workflow se escribe `1.1.0` en "version"; vacío sale `1.0.N`, sin premium. En la web, `?premium` muestra las pantallas con una compra de mentira.
- Progreso: `src/nube.js` y `Nube.java` lo guardan en las Partidas guardadas de Google Play Juegos (hay que activarlas en Play Console) y unen lo de cada celular. En la web queda solo en el navegador.
- A mano: `npm ci && npm run android:sync` y abrir `android/` en Android Studio. Pantalla de inicio: `assets/` (`npx @capacitor/assets generate --android`). Ícono: `python3 herramientas/icono_android.py` (correrlo después de assets, que lo pisa).
