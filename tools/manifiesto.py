# -*- coding: utf-8 -*-
"""Redimensiona las fotos y arma el manifiesto que consumira Payload."""
import json, os, re, sys
from PIL import Image

FOTOS, STAGE, SALIDA = sys.argv[1], sys.argv[2], sys.argv[3]
MAX = 2400

MAPA = {
    'grogu': 'grogu-the-mandalorian-and-grogu',
    'michael-jackson': 'michael-jackson-rey-del-pop',
    'lucy': 'lucy-cyberpunk-edgerunners',
    'uss-enterprise-ncc-1701-d': 'nave-espacial-uss-enterprise-ncc-1701-d-star-tre',
    'kabuterimon': 'kabuterimon-digimon-adventure',
    'winry-rockbell': 'winry-rockbell-fullmetal-alchemist7',
    'lujuria': 'lujuria-lust-fullmetal-alchemist',
    'androide-18': 'androide-18-dragon-ball-z',
    'asuka-langley': 'asuka-langley-neon-genesis-evangelion',
    'fellbeast': 'fellbeast-bestia-alada-el-senor-de-los-anillos',
    'sung-jin-woo': 'sung-jin-woo-solo-leveling',
    'morrigan': 'morrigan',
    'jinx': 'jinx-league-of-legends-arcane',
    'kratos': 'kratos-god-of-war-ragnarok',
    'sylvanas-windrunner': 'sylvanas-windrunner-world-of-warcraft',
    'hulk': 'hulk-marvel-comics',
    'peter-b-parker-y-mayday': 'peter-b-parker-mayday-parker-spider-man-across-t',
    'scarlet-witch': 'scarlet-witch-wanda-maximoff-marvel-comics',
    'arthas-menethil': 'arthas-menethil-principe-de-lordaeron',
    'diorama-tortugas-ninja': 'diorama-coleccionable-tortugas-ninja-tmnt',
    'busto-hellboy': 'busto-hellboy-anung-un-rama',
    'goliath': 'goliath-las-gargolas',
    'cammy-white': 'cammy-white-street-fighter',
    # Las cuatro que estaban en la tienda vieja pero no se habian creado.
    'dr-doom': 'dr-doom-avengers-doomsday',
    'la-mascara': 'la-mascara-ssssssmokin',
    'rocky': 'rocky-el-proyecto-fin-del-mundo-project-hail-mar',
    'rocky-mini': 'rocky-b-el-proyecto-fin-del-mundo-project-hail-m',
}


def orden(f):
    """01-portada primero, luego 02..NN, luego extra-NN."""
    b = os.path.basename(f)
    if b.startswith('01-portada'):
        return (0, 0)
    m = re.match(r'extra-(\d+)', b)
    if m:
        return (2, int(m.group(1)))
    m = re.match(r'(\d+)', b)
    return (1, int(m.group(1)) if m else 999)


def prepara(origen, destino):
    im = Image.open(origen)
    alfa = im.mode in ('RGBA', 'LA', 'P') and 'transparency' in im.info or im.mode in ('RGBA', 'LA')
    if max(im.size) > MAX:
        im.thumbnail((MAX, MAX), Image.LANCZOS)
    os.makedirs(os.path.dirname(destino), exist_ok=True)
    if alfa:
        im.convert('RGBA').save(destino, 'PNG', optimize=True)
    else:
        im.convert('RGB').save(destino, 'JPEG', quality=90, optimize=True, progressive=True)
    return im.size


salida, faltan = [], []
for slug, carpeta in sorted(MAPA.items()):
    d = os.path.join(FOTOS, '01-productos', carpeta)
    if not os.path.isdir(d):
        faltan.append(slug)
        continue
    titulo = open(os.path.join(d, 'ficha.txt'), encoding='utf-8').readline().strip()
    fotos = sorted((os.path.join(d, f) for f in os.listdir(d) if not f.endswith('.txt')), key=orden)
    reg = {'slug': slug, 'titulo': titulo, 'portada': None, 'galeria': []}
    for n, f in enumerate(fotos):
        alfa = os.path.splitext(f)[1].lower() == '.png'
        ext = '.png' if alfa else '.jpg'
        nom = f'{slug}-{"portada" if n == 0 else f"{n:02d}"}{ext}'
        dest = os.path.join(STAGE, slug, nom)
        try:
            prepara(f, dest)
        except Exception as e:
            print(f'  ! {f}: {e}')
            continue
        item = {'archivo': dest.replace(os.sep, chr(47)), 'nombre': nom,
                'alt': (f'{titulo}, figura de resina pintada a mano por Monkeds'
                        if n == 0 else f'{titulo}, vista {n}')}
        if n == 0:
            reg['portada'] = item
        else:
            reg['galeria'].append(item)
    salida.append(reg)

json.dump(salida, open(SALIDA, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
tot = sum(1 + len(r['galeria']) for r in salida)
print(f'piezas: {len(salida)}   imagenes preparadas: {tot}')
if faltan:
    print('sin carpeta:', faltan)
for r in salida:
    print(f"  {r['slug']:<26} portada + {len(r['galeria'])}")
