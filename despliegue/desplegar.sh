#!/usr/bin/env bash
#
# Despliega Monkeds. Sirve igual para la primera vez y para cada cambio:
#
#   cd ~/monkeds-web-next && git pull && ./despliegue/desplegar.sh
#
# Se puede repetir las veces que haga falta, no rompe nada si ya esta hecho.
# Si dejas datos.sql.gz o archivos.tgz en la carpeta del proyecto, los
# importa y los quita de en medio.

set -euo pipefail

PROYECTO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROYECTO"

# Node 22, que es el que necesita Payload. La sesion arranca con la 20,
# que es la de las otras apps de pm2, asi que hay que decirlo a mano.
NODE_22="$HOME/.nvm/versions/node/v22.23.5/bin"
[ -d "$NODE_22" ] && export PATH="$NODE_22:$PATH"

paso() { printf '\n\033[1;33m== %s\033[0m\n' "$*"; }
morir() { printf '\n\033[1;31mFALLO: %s\033[0m\n' "$*" >&2; exit 1; }

[ -f .env ] || morir "no hay .env. Copia .env.example y rellenalo."

case "$(node -v)" in
  v22.*|v23.*|v24.*) ;;
  *) morir "node $(node -v); hace falta la 22. Revisa $NODE_22" ;;
esac

paso "carpetas de subidas"
mkdir -p media archivos-modelo

paso "base de datos"
docker compose up -d
for _ in $(seq 30); do
  docker compose exec -T postgres pg_isready -U monkeds -d monkeds >/dev/null 2>&1 && break
  sleep 2
done
docker compose exec -T postgres pg_isready -U monkeds -d monkeds \
  || morir "postgres no responde. Mira: docker compose logs postgres"

# npm ci tarda minutos: solo si cambiaron las dependencias.
if [ ! -d node_modules ] || [ package-lock.json -nt node_modules ]; then
  paso "dependencias"
  npm ci
  touch node_modules
fi

paso "migraciones"
# --forceAcceptWarning: en un despliegue automatico nadie puede contestar
# a un "estas seguro?". Las migraciones vienen revisadas en el repositorio.
npm run payload migrate -- --forceAcceptWarning

if [ -f datos.sql.gz ]; then
  paso "importando datos.sql.gz"
  gunzip -c datos.sql.gz | docker compose exec -T postgres psql -U monkeds -d monkeds
  mv datos.sql.gz datos.sql.gz.importado
fi

if [ -f archivos.tgz ]; then
  paso "extrayendo archivos.tgz"
  tar -xzf archivos.tgz && rm archivos.tgz
fi

paso "compilando"
# El package.json compila con --max-old-space-size=8000, que esta bien en
# una PC de 32 GB. Aqui hay 2 GB de RAM: con ese techo Node no libera
# memoria hasta mucho despues de agotarla, se va a swap y se arrastra, o
# el kernel lo mata. MEM_BUILD lo baja a algo que cabe.
MEM_BUILD="${MEM_BUILD:-1536}"
NODE_OPTIONS="--no-deprecation --max-old-space-size=${MEM_BUILD}" npx next build

paso "arrancando"
pm2 startOrReload despliegue/ecosystem.config.cjs
pm2 save --force

paso "comprobando"
# Next tarda unos segundos en abrir el puerto. Sin esta espera el curl
# sale antes de que haya nadie escuchando y parece que fallo el arranque.
for intento in $(seq 30); do
  CODIGO="$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:3100 || true)"
  [ "$CODIGO" = "200" ] && break
  sleep 2
done
[ "$CODIGO" = "200" ] \
  || morir "la web no contesta en el 3100 (codigo $CODIGO). Mira: pm2 logs monkeds-web --lines 80"
echo "la web contesta en el 3100: $CODIGO"

# --- HTTPS ---
# El archivo se llama monkeds-web y no monkeds: en esta maquina ya hay un
# /etc/nginx/sites-enabled/monkeds que vino en el snapshot, de otra app.
SITIO=/etc/nginx/sites-available/monkeds-web
HOST="$(sed -n 's/^ADMIN_HOSTS=\([^,]*\).*/\1/p' .env | tr -d '[:space:]')"
[ -n "$HOST" ] || morir "ADMIN_HOSTS esta vacio en .env; no se que nombre poner en el certificado"

if [ ! -d "/etc/letsencrypt/live/$HOST" ]; then
  paso "certificado para $HOST"
  sudo certbot certonly --nginx -d "$HOST" \
    || morir "certbot fallo. Revisa que el puerto 80 este abierto en Lightsail."
fi

if ! sudo cmp -s despliegue/nginx-monkeds.conf "$SITIO"; then
  paso "nginx en el 4200"
  sudo cp despliegue/nginx-monkeds.conf "$SITIO"
  sudo ln -sfn "$SITIO" /etc/nginx/sites-enabled/monkeds-web
  # nginx -t antes de recargar: una configuracion rota tumba tambien el
  # 443, el 4100 y lo demas que sirve esta maquina.
  sudo nginx -t || morir "la configuracion de nginx no pasa el test; no se recargo nada"
  sudo systemctl reload nginx
fi

printf '\n\033[1;32mListo: %s\033[0m\n' "$(sed -n 's/^NEXT_PUBLIC_SITE_URL=//p' .env)"
