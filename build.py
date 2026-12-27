# Arma index.html juntando la interfaz, el arte y las reglas. Uso: python3 build.py
# Todo SVG o PNG que pongas en arte/ (exportado de Figma) reemplaza el dibujo por defecto:
#   Carta/Oros/07.svg o oros-07.svg -> 7 de oros · Mazo=Rojo.svg -> dorso del mazo rojo
#   Mono/El Barrendero.svg · Maldicion/El Cura.svg · Moneda.svg
import base64, json, pathlib, re, unicodedata
raiz = pathlib.Path(__file__).parent

def slug(t):
    t = unicodedata.normalize('NFD', t)
    t = ''.join(c for c in t if unicodedata.category(c) != 'Mn').lower()
    return re.sub(r'[^a-z0-9]+', '-', t).strip('-')

arte_figma = {}
carpeta = raiz / 'arte'
if carpeta.exists():
    for f in sorted(carpeta.rglob('*')):
        tipo = {'.svg': 'image/svg+xml', '.png': 'image/png'}.get(f.suffix.lower())
        if not tipo:
            continue
        clave = slug(str(f.relative_to(carpeta).with_suffix('')))
        arte_figma[clave] = f'data:{tipo};base64,' + base64.b64encode(f.read_bytes()).decode()

ui = (raiz / 'src/ui.html').read_text(encoding='utf-8')
arte = (raiz / 'src/arte.js').read_text(encoding='utf-8')
iconos = (raiz / 'src/iconos.js').read_text(encoding='utf-8')
core = (raiz / 'src/core.js').read_text(encoding='utf-8')
# Idiomas: el motor (src/idiomas.js) y las traducciones (src/traducciones.tsv: español, inglés, francés, italiano, portugués).
trad = {}
for linea in (raiz / 'src/traducciones.tsv').read_text(encoding='utf-8').splitlines()[1:]:
    if not linea.strip() or linea.startswith('#') or linea.startswith('es\t'):
        continue
    c = linea.split('\t')
    if len(c) >= 5:
        trad[c[0]] = (c[1:] + [''])[:5]
idiomas = 'const TRAD = ' + json.dumps(trad, ensure_ascii=False) + ';\n' + (raiz / 'src/idiomas.js').read_text(encoding='utf-8')
icono = ''
for tam, rel in ((64, 'icon'), (192, 'apple-touch-icon')):
    f = raiz / f'branding/icono-q-{tam}.png'
    if f.exists():
        icono += f'<link rel="{rel}" sizes="{tam}x{tam}" href="data:image/png;base64,' + base64.b64encode(f.read_bytes()).decode() + '">\n'
ui = ui.replace('<!--ICONO-->', icono.strip())
# Marca: logo de la portada y piezas del marco fileteado (branding/hacer_marca.py las genera).
def datauri(f):
    tipo = {'.png': 'image/png', '.webp': 'image/webp'}[f.suffix]
    return f'data:{tipo};base64,' + base64.b64encode(f.read_bytes()).decode()
logo = raiz / 'branding/logo-quinze.webp'
if logo.exists():
    ui = ui.replace('LOGO_QUINZE', datauri(logo))
marco = sorted((raiz / 'branding/marco').glob('*.png'))
ui = ui.replace('/*MARCO*/', ':root{' + ''.join(f'--m-{f.stem}:url({datauri(f)});' for f in marco) + '}')
# Análisis de juego (src/analitica.js): la versión es la fecha del build, para comparar cambios de equilibrio.
import datetime
analitica = (raiz / 'src/analitica.js').read_text(encoding='utf-8').replace('VERSION_BUILD', datetime.datetime.now().strftime('%Y-%m-%d %H:%M'))
ui = ui.replace('/*ANALITICA*/', analitica)
# Versión que se ve en Configuración: en la web, la fecha del build (hora argentina); herramientas/android.py pone la de la app.
hoy = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=-3)))
ui = ui.replace('VERSION_JUEGO', hoy.strftime('Web %d.%m'))
# Premium (src/premium.js): compra única con Google Play, desde la 1.1.0.
ui = ui.replace('/*PREMIUM*/', (raiz / 'src/premium.js').read_text(encoding='utf-8'))
# Anuncios de AdMob (src/anuncios.js): solo funcionan dentro de la app de Android.
ui = ui.replace('/*ANUNCIOS*/', (raiz / 'src/anuncios.js').read_text(encoding='utf-8'))
# Logros (src/logros.js): los del juego y su envío a Google Play Juegos.
ui = ui.replace('/*LOGROS*/', (raiz / 'src/logros.js').read_text(encoding='utf-8'))
# Historial de partidas en Colección (src/historial.js).
ui = ui.replace('/*HISTORIAL*/', (raiz / 'src/historial.js').read_text(encoding='utf-8'))
# Progreso en Google Play Juegos (src/nube.js): solo en la app de Android.
ui = ui.replace('/*NUBE*/', (raiz / 'src/nube.js').read_text(encoding='utf-8'))
# Compartir el resultado al terminar la partida (src/compartir.js).
ui = ui.replace('/*COMPARTIR*/', (raiz / 'src/compartir.js').read_text(encoding='utf-8'))
# Aviso de nueva versión (src/actualizar.js): solo en la app de Android instalada desde Google Play.
ui = ui.replace('/*ACTUALIZAR*/', (raiz / 'src/actualizar.js').read_text(encoding='utf-8'))
# Figuras (sota, caballo, rey) por palo: figuras/<palo>-<figura>.webp, dibujos de Joaquín.
figuras = {f.stem: f'data:image/webp;base64,' + base64.b64encode(f.read_bytes()).decode() for f in sorted((raiz / 'figuras').glob('*.webp'))}
ui = ui.replace('/*FIGURAS*/', 'const FIGURAS = ' + json.dumps(figuras) + ';')
html = ui.replace('/*ARTE_FIGMA*/', 'const ARTE = ' + json.dumps(arte_figma) + ';').replace('/*ARTE*/', arte).replace('/*ICONOS*/', iconos).replace('/*CORE*/', core).replace('/*IDIOMAS*/', idiomas)
(raiz / 'index.html').write_text(html, encoding='utf-8')
print(f'index.html listo ({len(arte_figma)} archivos de arte propio)')
