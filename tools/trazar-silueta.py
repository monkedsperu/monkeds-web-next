# -*- coding: utf-8 -*-
"""Pasa un PNG de silueta a un SVG de un solo path.

Sigue las grietas entre pixeles de tinta y de fondo (cada arista es un
segmento unitario), encadena los bucles, los suaviza con Chaikin y los
simplifica con Ramer-Douglas-Peucker. Sin dependencias raras: PIL y numpy.

Los bucles salen con el interior siempre a la derecha, asi que los agujeros
quedan al reves que el contorno y fill-rule nonzero los recorta solo.
"""
import sys
import numpy as np
from PIL import Image


def mascara(ruta, umbral=128):
    im = Image.open(ruta).convert('L')
    a = np.asarray(im)
    return a < umbral  # tinta = oscuro


def bucles(m):
    """Bucles cerrados de las grietas, interior a la derecha."""
    alto, ancho = m.shape
    p = np.zeros((alto + 2, ancho + 2), bool)
    p[1:-1, 1:-1] = m

    salidas = {}
    ys, xs = np.nonzero(p)
    for y, x in zip(ys.tolist(), xs.tolist()):
        if not p[y - 1, x]:
            salidas.setdefault((x, y), []).append((x + 1, y))
        if not p[y, x + 1]:
            salidas.setdefault((x + 1, y), []).append((x + 1, y + 1))
        if not p[y + 1, x]:
            salidas.setdefault((x + 1, y + 1), []).append((x, y + 1))
        if not p[y, x - 1]:
            salidas.setdefault((x, y + 1), []).append((x, y))

    def giro(ent, sal):
        """Cruce ambiguo (pixeles en diagonal): se gira siempre a la derecha."""
        dx, dy = ent
        # derecha, recto, izquierda, vuelta — en coordenadas de pantalla
        return [(-dy, dx), (dx, dy), (dy, -dx), (-dx, -dy)].index(sal)

    salida = []
    for inicio in list(salidas):
        while salidas.get(inicio):
            bucle = [inicio]
            actual = inicio
            ent = None
            while True:
                opciones = salidas.get(actual)
                if not opciones:
                    break
                if len(opciones) == 1 or ent is None:
                    sig = opciones[0]
                else:
                    sig = min(opciones, key=lambda s: giro(ent, (s[0] - actual[0], s[1] - actual[1])))
                opciones.remove(sig)
                if not opciones:
                    del salidas[actual]
                ent = (sig[0] - actual[0], sig[1] - actual[1])
                actual = sig
                if actual == inicio:
                    break
                bucle.append(actual)
            if len(bucle) > 7:
                salida.append(bucle)
    return salida


def chaikin(pts, vueltas=2):
    for _ in range(vueltas):
        nuevo = []
        n = len(pts)
        for i in range(n):
            ax, ay = pts[i]
            bx, by = pts[(i + 1) % n]
            nuevo.append((ax * 0.75 + bx * 0.25, ay * 0.75 + by * 0.25))
            nuevo.append((ax * 0.25 + bx * 0.75, ay * 0.25 + by * 0.75))
        pts = nuevo
    return pts


def rdp(pts, tol):
    if len(pts) < 3:
        return pts
    ax, ay = pts[0]
    bx, by = pts[-1]
    dx, dy = bx - ax, by - ay
    norma = (dx * dx + dy * dy) ** 0.5
    peor, idx = -1.0, 0
    for i in range(1, len(pts) - 1):
        px, py = pts[i]
        d = (
            abs(dy * px - dx * py + bx * ay - by * ax) / norma
            if norma
            else ((px - ax) ** 2 + (py - ay) ** 2) ** 0.5
        )
        if d > peor:
            peor, idx = d, i
    if peor <= tol:
        return [pts[0], pts[-1]]
    return rdp(pts[: idx + 1], tol)[:-1] + rdp(pts[idx:], tol)


def main(entrada, destino, ancho_svg=90.0, tol=0.9):
    m = mascara(entrada)
    ys, xs = np.nonzero(m)
    x0, x1 = xs.min(), xs.max() + 1
    y0, y1 = ys.min(), ys.max() + 1
    ancho_px, alto_px = x1 - x0, y1 - y0
    k = ancho_svg / ancho_px
    alto_svg = round(alto_px * k, 2)

    partes = []
    for bucle in bucles(m):
        pts = rdp(chaikin([(x - x0, y - y0) for x, y in bucle]), tol)
        if len(pts) < 4:
            continue
        d = ' '.join(
            ('M' if i == 0 else 'L') + f'{x * k:.2f} {y * k:.2f}' for i, (x, y) in enumerate(pts)
        )
        partes.append(d + 'Z')

    partes.sort(key=len, reverse=True)
    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {ancho_svg:g} {alto_svg:g}" '
        f'fill="currentColor" fill-rule="nonzero">\n  <path d="'
        + ' '.join(partes)
        + '"/>\n</svg>\n'
    )
    open(destino, 'w', encoding='utf-8').write(svg)
    print(f'bucles: {len(partes)}  viewBox: 0 0 {ancho_svg:g} {alto_svg:g}  bytes: {len(svg)}')


if __name__ == '__main__':
    sys.setrecursionlimit(20000)
    main(sys.argv[1], sys.argv[2])
