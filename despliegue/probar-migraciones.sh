#!/usr/bin/env bash
# ¿Se puede reconstruir la base desde cero con las migraciones?
#
# Nacio de un fallo real que nadie habia visto porque nadie lo habia
# comprobado: el esquema de esta maquina y el del servidor los empujo el
# modo desarrollo de Payload, no las migraciones. Al correrlas seguidas
# sobre una base vacia, la cadena se rompia en 20261205_041500: era una
# migracion de datos escrita con la API de Payload, y la API consulta
# segun la configuracion de HOY, no segun el esquema que hay en ese punto
# de la cadena. Pedia una columna que creaba la migracion siguiente.
#
# Un respaldo no sirve de nada si el esquema sobre el que restaurarlo no se
# puede volver a crear. Esto lo comprueba.
#
#   ./despliegue/probar-migraciones.sh
#
# No toca la base real: solo la lee para sacar su esquema.
#
# La regla que sale de aqui: una migracion de datos va en SQL, nunca con
# payload.find/update. El SQL nombra las columnas que existen en ese punto
# y no cambia de opinion cuando cambia la configuracion.

set -euo pipefail

PUERTO="${PUERTO:-5499}"
NOMBRE="monkeds-prueba-migraciones"
CLAVE="prueba"
TMP="$(mktemp -d)"

limpiar() {
  docker rm -f "$NOMBRE" >/dev/null 2>&1 || true
  rm -rf "$TMP"
}
trap limpiar EXIT

cd "$(dirname "$0")/.."

CONTENEDOR_REAL="$(docker compose ps -q postgres 2>/dev/null || true)"
if [ -z "$CONTENEDOR_REAL" ]; then
  echo "ERROR: el Postgres del proyecto no esta corriendo (docker compose up -d postgres)"
  exit 1
fi

# El esquema, preguntado al catalogo en vez de comparando el texto de un
# pg_dump. pg_dump trae ruido que cambia en cada volcado (el token de
# \restrict) y el orden de las columnas dentro de cada tabla, que en
# Postgres no significa nada. Lo que importa es que existan las mismas
# columnas con el mismo tipo, los mismos indices y las mismas
# restricciones.
esquema() {
  docker exec -i "$1" psql -U monkeds -d "${2:-monkeds}" -tAF'|' -q <<'SQL'
-- Los espacios se aplastan: hay un valor por defecto con saltos de linea
-- dentro (las condiciones de pago), y una fila con un salto de linea
-- rompe la comparacion linea a linea sin que nada este mal de verdad.
select 'col', table_name, column_name, data_type,
       regexp_replace(coalesce(column_default,''), '[[:space:]]+', ' ', 'g'), is_nullable
  from information_schema.columns where table_schema='public'
union all
select 'idx', tablename, indexname, indexdef, '', ''
  from pg_indexes where schemaname='public'
union all
select 'con', rel.relname, con.conname, pg_get_constraintdef(con.oid), '', ''
  from pg_constraint con join pg_class rel on rel.oid=con.conrelid
  join pg_namespace n on n.oid=rel.relnamespace where n.nspname='public'
union all
select 'enum', t.typname, e.enumlabel, e.enumsortorder::text, '', ''
  from pg_type t join pg_enum e on e.enumtypid=t.oid
  join pg_namespace n on n.oid=t.typnamespace where n.nspname='public'
order by 1,2,3,4;
SQL
}

echo "==> Esquema de la base actual"
esquema "$CONTENEDOR_REAL" | sort > "$TMP/actual.txt"

echo "==> Postgres de usar y tirar en el puerto $PUERTO"
docker rm -f "$NOMBRE" >/dev/null 2>&1 || true
docker run -d --name "$NOMBRE" \
  -e POSTGRES_USER=monkeds -e POSTGRES_PASSWORD="$CLAVE" -e POSTGRES_DB=monkeds \
  -p "127.0.0.1:$PUERTO:5432" postgres:17-alpine >/dev/null

# La espera corre DENTRO del contenedor: asi funciona igual en cualquier
# shell, sin depender de que el `sleep` de fuera este disponible.
docker exec "$NOMBRE" sh -c \
  'for i in $(seq 1 60); do pg_isready -U monkeds -d monkeds >/dev/null 2>&1 && exit 0; sleep 1; done; exit 1' \
  || { echo "ERROR: el Postgres de prueba no arranco"; exit 1; }

echo "==> Corriendo las migraciones sobre la base vacia"
# NODE_ENV=production para que Payload no empuje el esquema por su cuenta:
# lo que se prueba es la migracion, no el modo desarrollo.
DATABASE_URL="postgres://monkeds:$CLAVE@127.0.0.1:$PUERTO/monkeds" \
PAYLOAD_SECRET="${PAYLOAD_SECRET:-secreto-de-prueba}" \
NODE_ENV=production \
  npm run payload -- migrate --forceAcceptWarning < /dev/null

echo "==> Esquema reconstruido"
esquema "$NOMBRE" | sort > "$TMP/reconstruido.txt"

# payload_migrations se ignora: en la base real tiene las filas de su
# historia y en la de prueba las de ahora. Es el cuaderno, no el esquema.
grep -v '|payload_migrations|' "$TMP/actual.txt" > "$TMP/a.txt"
grep -v '|payload_migrations|' "$TMP/reconstruido.txt" > "$TMP/b.txt"

echo
if diff -u "$TMP/a.txt" "$TMP/b.txt" > "$TMP/diff.txt"; then
  echo "OK — las migraciones reconstruyen el esquema actual:"
  echo "     $(wc -l < "$TMP/a.txt") columnas, indices, restricciones y valores de enum, identicos."
  exit 0
fi

echo "DIFERENCIAS entre la base actual (-) y lo que crean las migraciones (+):"
echo
cat "$TMP/diff.txt"
echo
echo "Una linea con - es algo que existe en la base y que una restauracion"
echo "desde cero NO crearia. Una con + es lo contrario. Las dos son un"
echo "problema: significa que falta una migracion."
exit 1
