# Genera la marca a partir de las imágenes de Joaquín: logo limpio, wordmark, ícono Q y piezas del marco.
import numpy as np, pathlib
from PIL import Image
from scipy import ndimage as nd

# Uso: python3 branding/hacer_marca.py  (lee branding/original/, escribe en branding/)
out = pathlib.Path(__file__).parent
src = out / 'original'
(out / 'marco').mkdir(parents=True, exist_ok=True)

# ---------- logo ----------
logo = Image.open(src / 'logo-joaquin.png').convert('RGBA')
a = np.array(logo)
lab, n = nd.label(a[:, :, 3] > 10)
tam = nd.sum(np.ones(lab.shape), lab, range(1, n + 1))
# fuera el polvillo: componentes chicos
limpio = a.copy()
for i, s in enumerate(tam, 1):
    if s < 400:
        limpio[lab == i, 3] = 0
# además, cualquier píxel semitransparente suelto fuera del cuerpo principal
img = Image.fromarray(limpio)
img = img.crop(img.getbbox())
img.save(out / 'logo-quinze.png', optimize=True)
w = 720
img.resize((w, round(img.height * w / img.width)), Image.LANCZOS).save(out / 'logo-quinze.webp', quality=84, method=6)
print('logo', img.size)

# wordmark (solo "Quinze"): la Q y el resto de las letras son dos componentes grandes
lab60, n60 = nd.label(a[:, :, 3] > 10)
def comp_en(x, y):
    return lab60[y, x]
q_id = None
# la Q: componente cuya caja va de ~167 a ~361 en x
cajas = nd.find_objects(lab60)
letras = []
for i, c in enumerate(cajas, 1):
    ys, xs = c
    if 380 <= ys.start <= 400 and xs.start in range(160, 175):
        q_id = i
    if 380 <= ys.start <= 400 and xs.start in range(340, 355):
        letras.append(i)
ids = [q_id] + letras
print('wordmark ids', ids)
mask = np.isin(lab60, ids)
wm = a.copy(); wm[~mask, 3] = 0
wmi = Image.fromarray(wm); wmi = wmi.crop(wmi.getbbox()); wmi.save(out / 'marca-quinze.png', optimize=True)

# ---------- ícono: la Q sola sobre negro ----------
qm = a.copy(); qm[lab60 != q_id, 3] = 0
qi = Image.fromarray(qm); qi = qi.crop(qi.getbbox())
qi.save(out / 'q-sola.png', optimize=True)
for t in (1024, 512, 192, 64):
    fondo = Image.new('RGBA', (t, t), (12, 12, 12, 255))
    # leve viñeta verde abajo, como el paño
    g = np.zeros((t, t, 4), np.uint8)
    yy = np.linspace(0, 1, t)[:, None]
    alfa = (np.clip((yy - .45) / .55, 0, 1) ** 1.6 * 150).astype(np.uint8)
    g[:, :, 0] = 12; g[:, :, 1] = 58; g[:, :, 2] = 40; g[:, :, 3] = np.repeat(alfa, t, 1)
    fondo.alpha_composite(Image.fromarray(g))
    alto = round(t * .74)
    ancho = round(qi.width * alto / qi.height)
    qq = qi.resize((ancho, alto), Image.LANCZOS)
    fondo.alpha_composite(qq, ((t - ancho) // 2 + round(t * .01), (t - alto) // 2))
    fondo.convert('RGB').save(out / f'icono-q-{t}.png', optimize=True)

# ---------- marco: piezas para armarlo a cualquier proporción ----------
m = Image.open(src / 'marco-joaquin.png').convert('RGBA')
m = m.crop((26, 30, 730, 1344))  # 704 x 1314
W, H = m.size
L, T, B = 190, 200, 230         # ancho de columna lateral, alto de fila superior e inferior
piezas = {
    'tl': (0, 0, L, T), 'tr': (W - L, 0, W, T),
    'bl': (0, H - B, L, H), 'br': (W - L, H - B, W, H),
    't-linea': (224, 0, 225, T), 'b-linea': (224, H - B, 225, H),
    'l-linea': (0, 270, L, 271), 'r-linea': (W - L, 270, W, 271),
    't-orn': (249, 0, 454, T), 'b-orn': (249, H - B, 454, H),
    'l-orn': (0, 535, L, 755), 'r-orn': (W - L, 535, W, 755),
}
for k, caja in piezas.items():
    p = m.crop(caja)
    p.save(out / 'marco' / f'{k}.png', optimize=True)
print('marco', W, H)
