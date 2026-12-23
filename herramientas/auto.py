# Arma la app de Quinze para la pantalla del auto: el mismo juego, apaisado. No se publica: el APK se instala a mano.
# Uso: python3 herramientas/android.py && python3 herramientas/auto.py   (sale en auto-build/, fuera de git)
#      cd auto-build/android && ./gradlew assembleRelease
# Trabaja sobre copias: ni la web ni el proyecto de Google Play (android/) cambian.
# - Prende el CSS apaisado que en src/ui.html está apagado con "(max-width:0px)" y suma src/auto/auto.css.
# - src/auto/compat.js y esbuild lo hacen andar en los WebView viejos que suelen traer los estéreos.
# - Otro paquete (…quinze.auto), así convive con el de Google Play; sin anuncios ni Google Play Juegos.
import pathlib, re, shutil, subprocess
raiz = pathlib.Path(__file__).resolve().parent.parent
sal = raiz / 'auto-build'
ESBUILD, OBJETIVO = 'esbuild@0.25.0', 'chrome61'


def cambiar(texto, viejo, nuevo, veces=1):
    if texto.count(viejo) != veces:
        raise SystemExit(f'Esperaba {veces} vez/veces y encontré {texto.count(viejo)}: {viejo[:80]}')
    return texto.replace(viejo, nuevo)


def editar(ruta, *cambios):
    t = ruta.read_text(encoding='utf-8')
    for viejo, nuevo in cambios:
        t = cambiar(t, viejo, nuevo)
    ruta.write_text(t, encoding='utf-8')


def bajar_js(js):
    return subprocess.run(['npx', '-y', ESBUILD, f'--target={OBJETIVO}', '--charset=utf8', '--log-level=error'],
                          input=js, capture_output=True, text=True, encoding='utf-8', check=True).stdout


ANCHO, ALTO = 853, 500  # la pantalla en px de CSS (la fija src/auto/compat.js)
# Reglas con "gap" sin display propio en el mismo lugar: hacia dónde van sus hijos.
GRILLAS = {'.lista', '.jugadas.mazo .jug'}
COLUMNAS = {'.papel', '.mostrador.apretada', '.mostrador.apretada .ofertas', '.mostrador.apretada .seccion', '.mostrador.apretada .tuyos'}
FILAS = {'.tuyos', '.ofertas'}  # en vertical son columnas; auto.css las pone en fila


def px(m):
    n, u = float(m[1]), m[2]
    return f"{n * {'vw': ANCHO, 'vh': ALTO, 'dvh': ALTO}[u] / 100:g}px"


def bajar_regla(m):
    sel, cuerpo = m[1], m[2]
    limpio = re.sub(r'/\*.*?\*/', '', sel, flags=re.S).strip()
    if limpio.startswith('@') or limpio == ':root' and '--m-' in cuerpo:
        return m[0]
    cuerpo = cuerpo.replace(' safe center', ' center').replace(':safe center', ':center')
    cuerpo = re.sub(r'(?<![\w-])([\d.]+)(dvh|vw|vh)\b', px, cuerpo)
    cuerpo = re.sub(r'(?<![\w-])([\d.]+)cq[wh]\b', '1px', cuerpo)  # todas tienen su medida fija en auto.css
    cuerpo = re.sub(r'(?<![\w-])width:min\(([^(),]+),100%\)', r'width:\1;max-width:100%', cuerpo)

    cuerpo = re.sub(r'(?<![\w-])width:min\(100%,([^(),]+)\)', r'width:\1;max-width:100%', cuerpo)

    def inset(i):
        v = re.findall(r'(?:calc\([^)]*\)|\S)+', i[1])
        t, r, b, l = v * 4 if len(v) == 1 else v * 2 if len(v) == 2 else v + [v[1]] if len(v) == 3 else v
        return f'top:{t};right:{r};bottom:{b};left:{l}'
    cuerpo = re.sub(r'(?<![\w-])inset:([^;]+)', inset, cuerpo)
    cuerpo = re.sub(r'(?<![\w-])column-gap:([^;]+)', r'grid-column-gap:\1;column-gap:\1', cuerpo)
    # colores con transparencia en hexadecimal (#0008, #22180f55)
    cuerpo = re.sub(r'#([0-9a-fA-F]{8}|[0-9a-fA-F]{4})\b', lambda h: rgba(h[1]), cuerpo)
    extra = ''
    g = re.search(r'(?<![\w-])gap:([^;]+)', cuerpo)
    if g:
        partes = g[1].replace('!important', '').strip()
        cl = re.fullmatch(r'clamp\((.*),(.*),(.*)\)', partes)
        if cl:
            partes = cl[3]
        if 'display:grid' in cuerpo or limpio in GRILLAS:
            v = partes.split()
            cuerpo = cuerpo.replace(g[0], f'grid-row-gap:{v[0]};grid-column-gap:{v[-1]};row-gap:{v[0]};column-gap:{v[-1]}')
        else:  # el espacio entre hijos de un flex pasa a ser margen
            cuerpo = cuerpo.replace(g[0], '')
            col = limpio in COLUMNAS or ('flex-direction:column' in cuerpo and limpio not in FILAS)
            lado, otro = ('top', 'left') if col else ('left', 'top')
            hijos = ','.join(s.strip() + '>*+*' for s in limpio.split(','))
            extra = f'{hijos}{{margin-{lado}:{partes}}}'
    return sel + '{' + cuerpo + '}' + extra


def rgba(h):
    if len(h) == 4:
        h = ''.join(c * 2 for c in h)
    r, g, b, a = (int(h[i:i + 2], 16) for i in (0, 2, 4, 6))
    return f'rgba({r},{g},{b},{a / 255:.3g})'


def bajar_css(css):
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    return re.sub(r'([^{}]+)\{([^{}]*)\}', bajar_regla, css)


# ---------- el juego ----------
shutil.rmtree(sal, ignore_errors=True)
shutil.copytree(raiz / 'www', sal / 'www')
html = (sal / 'www/index.html').read_text(encoding='utf-8')
APAGADO = '(orientation:landscape) and (max-width:0px)'
if APAGADO not in html:
    raise SystemExit('No encontré el CSS apaisado apagado')
html = html.replace(APAGADO, '(orientation:landscape)')
html = cambiar(html, "screen.orientation?.lock?.('portrait').catch(() => {});", '')
html = cambiar(html, 'const acostado = TACTIL.matches && innerWidth > innerHeight;', 'const acostado = false;')
# La grilla de la Colección: seis por fila, con medidas fijas.
html = cambiar(html, "const cols = 3, gap = pestana === 'mazos' ? 18 : 12,", "const cols = pestana === 'mazos' ? 3 : 6, gap = pestana === 'mazos' ? 18 : 12,")
html = cambiar(html, "`min(${ancho},calc((100cqh - ${filas * gap}px) / ${filas} * .69),100px)` : `min(${ancho},132px)`", "'98px' : '108px'")
html = re.sub(r"(['\"(=:])#([0-9a-fA-F]{8}|[0-9a-fA-F]{4})(?=['\";)])", lambda m: m[1] + rgba(m[2]), html)  # los de los estilos y dibujos que arma el juego
html = cambiar(html, 'width=device-width, initial-scale=1, viewport-fit=cover', f'width={ANCHO},user-scalable=no')
compat = (raiz / 'src/auto/compat.js').read_text(encoding='utf-8')
# Traductor: \\p{L} y (?<!…) son posteriores a Chrome 61.
html = cambiar(html, "new RegExp(`(?<![\\\\p{L}])(?:${atomos.map(esc).join('|')})(?![\\\\p{L}])`, 'gu')",
               "sinLetraAntes(`(?:${atomos.map(esc).join('|')})(?![a-zA-Z\\u00c0-\\u024f])`)")
html = html.replace(r'\p{L}', 'LETRA_').replace('/LETRA_/u', r'/[a-zA-Z\u00c0-\u024f]/').replace('/LETRA_{2}/u', r'/[a-zA-Z\u00c0-\u024f]{2}/')
if 'LETRA_' in html:
    raise SystemExit(r'Quedó un \p{L} sin reemplazar')
html = re.sub(r'<style>\n(.*?)</style>', lambda m: '<style>\n' + bajar_css(m[1]) + '</style>', html, flags=re.S)
html = re.sub(r'<script>\n(.*?)</script>', lambda m: '<script>\n' + bajar_js(m[1]) + '</script>', html, flags=re.S)
css = bajar_css((raiz / 'src/auto/auto.css').read_text(encoding='utf-8'))
html = cambiar(html, '</style>\n</head>', css + '</style>\n<script>\n' + compat + '</script>\n</head>')
(sal / 'www/index.html').write_text(html, encoding='utf-8')
print('auto-build/www listo')

# ---------- la app: una sola pantalla con el navegador interno, sin librerías ----------
app = sal / 'android'
shutil.copytree(raiz / 'herramientas/auto-android', app)
main = app / 'app/src/main'
shutil.copytree(sal / 'www', main / 'assets/www')
for f in (raiz / 'android/app/src/main/res').glob('mipmap-*dpi/ic_launcher.png'):
    (main / 'res' / f.parent.name).mkdir(parents=True, exist_ok=True)
    shutil.copy(f, main / 'res' / f.parent.name)
shutil.copytree(raiz / 'android/gradle', app / 'gradle')
shutil.copy(raiz / 'android/gradlew', app)
print('auto-build/android listo')
