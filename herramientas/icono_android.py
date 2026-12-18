# Ícono de la app de Android a partir de branding/icono-q-1024.png, nítido en cada densidad.
# El ícono adaptable muestra solo el centro (72 de 108 dp): ahí va el ícono entero, igual que el acceso directo de Chrome.
# Uso: python3 herramientas/icono_android.py
import pathlib
from PIL import Image, ImageDraw
raiz = pathlib.Path(__file__).resolve().parent.parent
res = raiz / 'android/app/src/main/res'
ic = Image.open(raiz / 'branding/icono-q-1024.png').convert('RGB')
col = [ic.getpixel((6, y)) for y in range(ic.height)]
densidades = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
for nombre, d in densidades.items():
    carpeta = res / f'mipmap-{nombre}'
    s = round(108 * d)
    fondo = Image.new('RGB', (1, ic.height))
    for y, c in enumerate(col):
        fondo.putpixel((0, y), c)
    fondo = fondo.resize((s, s), Image.BILINEAR)
    t = round(s * 72 / 108)
    fondo.paste(ic.resize((t, t), Image.LANCZOS), ((s - t) // 2, (s - t) // 2))
    fondo.save(carpeta / 'ic_launcher_background.png')
    Image.new('RGBA', (s, s), (0, 0, 0, 0)).save(carpeta / 'ic_launcher_foreground.png')
    # Íconos viejos (Android 7 o anterior): cuadrado y redondo de 48 dp.
    l = round(48 * d)
    cuadrado = ic.resize((l, l), Image.LANCZOS)
    cuadrado.save(carpeta / 'ic_launcher.png')
    mascara = Image.new('L', (l * 4, l * 4), 0)
    ImageDraw.Draw(mascara).ellipse([0, 0, l * 4 - 1, l * 4 - 1], 255)
    redondo = cuadrado.convert('RGBA')
    redondo.putalpha(mascara.resize((l, l), Image.LANCZOS))
    redondo.save(carpeta / 'ic_launcher_round.png')
xml = '''<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@mipmap/ic_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
</adaptive-icon>
'''
for f in ('ic_launcher.xml', 'ic_launcher_round.xml'):
    (res / 'mipmap-anydpi-v26' / f).write_text(xml)
print('Íconos de Android listos')
