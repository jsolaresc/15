# Arma www/ para la app de Android (Capacitor) a partir del index.html que genera build.py.
# Uso: python3 build.py && python3 herramientas/android.py && npx cap sync android
# Cambia las fuentes de Google por copias locales (fuentes/) para que el juego funcione sin internet.
import pathlib, re, shutil
raiz = pathlib.Path(__file__).resolve().parent.parent
www = raiz / 'www'
shutil.rmtree(www, ignore_errors=True)
www.mkdir()
html = (raiz / 'index.html').read_text(encoding='utf-8')
html, n = re.subn(r'<link rel="preconnect" href="https://fonts\.googleapis\.com">\s*<link href="https://fonts\.googleapis\.com/css2[^"]*" rel="stylesheet">',
                  '<link href="fuentes/fuentes.css" rel="stylesheet">', html)
if n != 1:
    raise SystemExit('No encontré el link de Google Fonts en index.html')
(www / 'index.html').write_text(html, encoding='utf-8')
for carpeta in ('fuentes', 'musica'):
    shutil.copytree(raiz / carpeta, www / carpeta)
print('www/ listo para Android')
