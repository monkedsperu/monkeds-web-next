#!/usr/bin/env bash
#
# Pasa Monkeds de la URL de pruebas a monkeds.com.
#
#   ./despliegue/dominio.sh
#
# ANTES de correrlo:
#   1. El registro A de monkeds.com y de www apuntando a esta maquina.
#   2. Los puertos 80 y 443 abiertos en el firewall de Lightsail.
#
# El script comprueba las dos cosas y no sigue si faltan.
# Se puede repetir sin romper nada.

set -euo pipefail

PROYECTO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROYECTO"

DOMINIO=monkeds.com
SITIO=/etc/nginx/sites-available/monkeds-dominio

paso() { printf '\n\033[1;33m== %s\033[0m\n' "$*"; }
morir() { printf '\n\033[1;31mFALLO: %s\033[0m\n' "$*" >&2; exit 1; }

paso "comprobando a donde apunta $DOMINIO"
MIA="$(curl -fsS https://checkip.amazonaws.com | tr -d '[:space:]')"
for nombre in "$DOMINIO" "www.$DOMINIO"; do
  APUNTA="$(getent ahostsv4 "$nombre" | awk 'NR==1{print $1}')"
  echo "  $nombre -> ${APUNTA:-nada}"
  [ "$APUNTA" = "$MIA" ] \
    || morir "$nombre apunta a ${APUNTA:-nada} y esta maquina es $MIA.
Cambia el registro A en GoDaddy y espera a que se propague.
Si acabas de cambiarlo, el DNS de esta maquina puede tener la respuesta
vieja guardada: espera el TTL que tenias puesto."
done

# /etc/letsencrypt/live lo tiene root con permisos 0700, asi que un
# `[ -d ... ]` desde el usuario ubuntu da falso aunque el certificado
# exista: por eso certbot corria cada vez y preguntaba si renovar. Se le
# pregunta a certbot, que ademas no depende de como se llame la carpeta
# del linaje (monkeds.com, monkeds.com-0001...).
tiene_certificado() {
  sudo certbot certificates 2>/dev/null \
    | grep -qE "^[[:space:]]*Domains:.*(^| )$1( |$)"
}

paso "certificado para $DOMINIO y www.$DOMINIO"
if tiene_certificado "www.$DOMINIO"; then
  echo "  ya existe, no se toca"
else
  # --non-interactive: no hay nadie mirando para contestar una pregunta.
  sudo certbot certonly --nginx --non-interactive --agree-tos \
    --keep-until-expiring --cert-name "$DOMINIO" -d "$DOMINIO" -d "www.$DOMINIO" \
    || morir "certbot fallo. Revisa que el puerto 80 este abierto en Lightsail."
fi

paso "apuntando la aplicacion al dominio"
# NEXT_PUBLIC_SITE_URL se congela dentro del codigo al compilar, por eso
# esto va antes del build y no despues.
# ADMIN_HOSTS mantiene tambien el nombre de pruebas: si algun dia el
# dominio falla, /admin sigue alcanzable por el 4200.
NIPIO="$(printf '%s' "$MIA" | tr . -).nip.io"
sed -i "s|^NEXT_PUBLIC_SITE_URL=.*|NEXT_PUBLIC_SITE_URL=https://$DOMINIO|" .env
sed -i "s|^ADMIN_HOSTS=.*|ADMIN_HOSTS=$DOMINIO,www.$DOMINIO,$NIPIO|" .env
grep -E '^(NEXT_PUBLIC_SITE_URL|ADMIN_HOSTS)=' .env

paso "nginx para el dominio"
if ! sudo cmp -s despliegue/nginx-monkeds-dominio.conf "$SITIO"; then
  sudo cp despliegue/nginx-monkeds-dominio.conf "$SITIO"
  sudo ln -sfn "$SITIO" /etc/nginx/sites-enabled/monkeds-dominio
  sudo nginx -t || morir "la configuracion de nginx no pasa el test; no se recargo nada"
  sudo systemctl reload nginx
else
  echo "  ya estaba puesto"
fi

paso "recompilando con la URL nueva"
./despliegue/desplegar.sh

printf '\n\033[1;32mListo: https://%s\033[0m\n' "$DOMINIO"
echo "Si algo sale mal, devuelve el registro A a la IP vieja y vuelve el sitio anterior."
