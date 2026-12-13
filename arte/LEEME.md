# Arte propio desde Figma

Todo SVG o PNG que pongas en esta carpeta reemplaza el dibujo por defecto del juego.
Después corré `python3 build.py` (o pedíselo a Claude) y queda en `index.html`.

Nombres que reconoce (podés dejar las subcarpetas que arma Figma al exportar):

| Archivo | Reemplaza |
|---|---|
| `Carta/Oros/07.svg` o `oros-07.svg` | El 7 de oros en el diseño "Reales" (palos: oros, copas, espadas, bastos; valores 01 a 10). El diseño "Simples" siempre se dibuja solo |
| `Mazo=Rojo.svg` (también Azul, Verde, Negro, Amarillo, Quinze) | El dorso de ese mazo (el de Quinze ya está: `mazo-quinze.svg`) |
| `Mono/El Barrendero.svg` | La carta de ese Mono |
| `Maldicion/El Cura.svg` | La carta de esa Maldición |
| `Moneda.svg` | El ícono de la moneda |
| `Objeto/Refran.svg` (también Estampa, Limpieza, Vale) | La carta de ese objeto en la tienda |
| `Promesa/Bolsa.svg` (también Refran, Mono, Limpieza, Vale) | La carta de esa Promesa en la previa de la ronda |

Las cartas chicas (Monos, Maldiciones, objetos, Promesas) se muestran a 100 × 145 de proporción.
Mientras no haya arte, el juego dibuja un placeholder: inicial del nombre, color de rareza o un ícono.

En Figma: seleccioná las cartas, en Export elegí SVG y dejá activado "Outline text"
para que los números se vean igual aunque el navegador no tenga la tipografía.
