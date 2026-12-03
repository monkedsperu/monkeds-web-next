"""Genera las imagenes que todavia faltan, marcadas como provisionales.

    python tools/placeholders.py <carpeta-salida>

Son dos:

  og.jpg      1200x630, la miniatura que sale al compartir un enlace por
              WhatsApp. Montada sobre una foto real del taller.
  taller.jpg  1600x1067, el hueco de la foto del taller en /nosotros.
              Esta si es un relleno evidente: no se puede inventar un taller.

Las dos ultimas llevan el texto de donde se cambian, para no tener que
buscarlo despues.
"""

import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

CAT = (255, 205, 17)
CARBON = (14, 14, 16)
HUMO = (245, 245, 246)
GRANITO = (107, 107, 116)

FUENTES = Path("C:/Windows/Fonts")


def fuente(nombre, tam):
    return ImageFont.truetype(str(FUENTES / nombre), tam)


def centrar(d, caja, texto, f, color):
    x0, y0, x1, y1 = caja
    izq, arr, der, aba = d.textbbox((0, 0), texto, font=f)
    d.text(
        ((x0 + x1 - (der - izq)) / 2 - izq, (y0 + y1 - (aba - arr)) / 2 - arr),
        texto,
        font=f,
        fill=color,
    )


def og(salida, foto):
    """1200x630 con una foto real de fondo, oscurecida, y la marca encima."""
    im = Image.new("RGB", (1200, 630), CARBON)
    if foto and foto.exists():
        base = Image.open(foto).convert("RGB")
        # Recorte centrado al alto, para que la figura no quede cortada arriba.
        ancho = int(base.height * 1200 / 630)
        izq = max(0, (base.width - ancho) // 2)
        base = base.crop((izq, 0, izq + min(ancho, base.width), base.height))
        base = base.resize((1200, 630), Image.LANCZOS)
        velo = Image.new("RGB", (1200, 630), CARBON)
        im = Image.blend(base, velo, 0.40)

    d = ImageDraw.Draw(im, "RGBA")
    # Degradado hacia la izquierda, donde va el texto.
    for x in range(700):
        d.line([(x, 0), (x, 630)], fill=(14, 14, 16, int(238 * (1 - x / 700) ** 0.85)))

    d.text((80, 150), "monkeds", font=fuente("ariblk.ttf", 96), fill=HUMO)
    d.rectangle([80, 282, 190, 292], fill=CAT)
    d.text(
        (80, 330),
        "Figuras de colección en resina,\nimpresas y pintadas a mano en Lima.",
        font=fuente("segoeuib.ttf", 40),
        fill=(230, 230, 235),
        spacing=14,
    )
    d.text((80, 500), "monkeds.com", font=fuente("segoeuib.ttf", 30), fill=CAT)
    im.save(salida, "JPEG", quality=88, optimize=True)
    return salida


def taller(salida):
    """Relleno declarado: dice que es y donde se cambia."""
    im = Image.new("RGB", (1600, 1067), (26, 26, 29))
    d = ImageDraw.Draw(im, "RGBA")

    # Trama diagonal tenue, para que se lea como hueco y no como foto fallida.
    for i in range(-1067, 1600, 48):
        d.line([(i, 0), (i + 1067, 1067)], fill=(255, 255, 255, 8), width=18)

    d.rectangle([60, 60, 1540, 1007], outline=(255, 205, 17, 90), width=3)

    # Icono de camara, dibujado a mano con rectangulos.
    cx, cy = 800, 400
    d.rounded_rectangle([cx - 110, cy - 70, cx + 110, cy + 80], 16, outline=CAT, width=7)
    d.rounded_rectangle([cx - 46, cy - 100, cx + 16, cy - 66], 8, outline=CAT, width=7)
    d.ellipse([cx - 52, cy - 42, cx + 52, cy + 62], outline=CAT, width=7)

    centrar(d, (0, 540, 1600, 620), "FALTA LA FOTO DEL TALLER", fuente("ariblk.ttf", 56), HUMO)
    centrar(
        d,
        (0, 640, 1600, 700),
        "Imagen provisional. Cámbiala en el panel:",
        fuente("segoeuib.ttf", 34),
        (190, 190, 198),
    )
    centrar(
        d,
        (0, 700, 1600, 760),
        "Configuración del sitio → Marca → Foto del taller",
        fuente("segoeuib.ttf", 34),
        CAT,
    )
    centrar(
        d,
        (0, 800, 1600, 860),
        "Horizontal, mínimo 1600 px de ancho.",
        fuente("segoeuib.ttf", 28),
        GRANITO,
    )
    im.save(salida, "JPEG", quality=86, optimize=True)
    return salida


if __name__ == "__main__":
    fuera = Path(sys.argv[1])
    fuera.mkdir(parents=True, exist_ok=True)
    foto = Path(sys.argv[2]) if len(sys.argv) > 2 else None

    print(og(fuera / "og-monkeds.jpg", foto))
    print(taller(fuera / "taller-provisional.jpg"))
