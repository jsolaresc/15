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
core = (raiz / 'src/core.js').read_text(encoding='utf-8')
html = ui.replace('/*ARTE_FIGMA*/', 'const ARTE = ' + json.dumps(arte_figma) + ';').replace('/*ARTE*/', arte).replace('/*CORE*/', core)
(raiz / 'index.html').write_text(html, encoding='utf-8')
print(f'index.html listo ({len(arte_figma)} archivos de arte propio)')
