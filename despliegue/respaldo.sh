#!/usr/bin/env bash
# Respaldo diario: la base de datos y las fotos.
#
# La base esta en un contenedor y las fotos en disco. Si pierdes el disco,
# pierdes los dos. Esto los copia a /home/ubuntu/respaldos y borra lo que
# pase de 14 dias.
#
#   chmod +x despliegue/respaldo.sh
#   crontab -e      # y pegar:
#   15 4 * * * /home/ubuntu/monkeds-web-next/despliegue/respaldo.sh >> /home/ubuntu/respaldos/registro.txt 2>&1
#
# Un respaldo que vive en el mismo disco que el original no es un respaldo:
# cuando esto funcione, manda la carpeta a S3 (ver DESPLIEGUE.md).

set -euo pipefail

PROYECTO="${PROYECTO:-/home/ubuntu/monkeds-web-next}"
DESTINO="${DESTINO:-/home/ubuntu/respaldos}"
DIAS="${DIAS:-14}"
FECHA="$(date +%Y-%m-%d_%H%M)"

mkdir -p "$DESTINO"
cd "$PROYECTO"

# La base, comprimida. docker compose ps -q da el id del contenedor aunque
# le hayan cambiado el nombre.
CONTENEDOR="$(docker compose ps -q postgres)"
if [ -z "$CONTENEDOR" ]; then
  echo "[$FECHA] ERROR: el contenedor de postgres no esta corriendo"
  exit 1
fi
docker exec "$CONTENEDOR" pg_dump -U monkeds -d monkeds \
  | gzip > "$DESTINO/base_$FECHA.sql.gz"

# Las fotos y los STL que subieron por el panel. Si aun no hay carpeta, no
# es un error: todavia no se ha subido nada.
tar -czf "$DESTINO/archivos_$FECHA.tar.gz" \
  $( [ -d media ] && echo media ) \
  $( [ -d archivos-modelo ] && echo archivos-modelo ) \
  2>/dev/null || true

find "$DESTINO" -name '*.gz' -mtime +"$DIAS" -delete

echo "[$FECHA] listo — $(du -sh "$DESTINO" | cut -f1) en $DESTINO"
