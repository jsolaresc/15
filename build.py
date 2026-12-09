# Arma index.html juntando la interfaz, el arte y las reglas. Uso: python3 build.py
import pathlib
raiz = pathlib.Path(__file__).parent
ui = (raiz / 'src/ui.html').read_text(encoding='utf-8')
arte = (raiz / 'src/arte.js').read_text(encoding='utf-8')
core = (raiz / 'src/core.js').read_text(encoding='utf-8')
(raiz / 'index.html').write_text(ui.replace('/*ARTE*/', arte).replace('/*CORE*/', core), encoding='utf-8')
print('index.html listo')
