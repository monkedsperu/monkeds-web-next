# Poner Monkeds en tu servidor de AWS

Manual paso a paso, para un servidor **que ya está en uso**: tu instancia de Lightsail tiene
nginx sirviendo varios puertos, cuatro apps en pm2 y el HTTPS de `nip.io`
funcionando, y nada de eso se toca.

Monkeds se añade al lado, en su propio puerto, igual que la app que ya
tienes en `https://34-225-2-242.nip.io:4100`.

Copia los comandos en el orden en que están. Si algo falla, salta al final:
**[Cuando algo no funciona](#cuando-algo-no-funciona)**.

> A lo largo del manual uso `34-225-2-242.nip.io` y el puerto **4200**.
> Ésos son los tuyos de verdad: `34.225.2.242` es la IP estática
> `monkeds-static-ip`, ya adjunta y fija. Lo único que podrías tener que
> cambiar es el puerto, si el paso 1 dice que el 4200 está ocupado.

---

## 0. Qué vamos a montar

```
                          internet
                              │
      ┌───────────────────────┴───────────────────────┐
      │                 N G I N X                     │
      │   :80  :443   :4000  :4100  :9080             │
      │                               :4200  ← nuevo  │
      └────┬──────────────────────────────┬───────────┘
           │                              │  127.0.0.1:3100
           ▼                              ▼
   ┌────────────────┐            ┌──────────────────┐
   │  lo que ya     │            │     LA WEB       │
   │  servías       │            │ Next.js + panel  │
   │  (otras apps)  │            │      (pm2)       │
   └────────────────┘            └────────┬─────────┘
                                          │  127.0.0.1:5433
                                          ▼
                                 ┌──────────────────┐
                                 │     POSTGRES     │
                                 │     (docker)     │
                                 └──────────────────┘

    Las fotos y los STL no van en la base: viven en el disco, en
    media/  y  archivos-modelo/  dentro del proyecto.
```

Tres cosas que conviene entender antes de empezar:

**La web no va en Docker.** Al compilar, Next lee la base de datos para
dejar las páginas ya hechas (el catálogo, las legales, el sitemap). Desde
dentro de una imagen no llega a la base, y resolverlo son tres rodeos.
Fuera de Docker funciona y punto. Postgres sí va en Docker, que es donde
Docker sí ayuda.

**La web no se asoma a internet.** Escucha en `127.0.0.1:3100`, que solo se
ve desde dentro de la máquina. Quien habla con internet es nginx, y es quien
pone el HTTPS.

**No tocamos nada de lo que ya sirve nginx.** El 80, el 443, el 4000, el
4100 y el 9080 se quedan como están: Monkeds solo añade un bloque nuevo en
el 4200, con el mismo certificado que ya tienes puesto.

---

## 1. Entrar y mirar qué hay

Esto es el paso más importante del manual: en una máquina compartida, el
80% de los problemas son dos cosas peleándose por el mismo puerto.

```bash
ssh ubuntu@34.225.2.242
```

Pega este bloque entero y guarda la salida:

```bash
echo '── quién escucha qué ──'
sudo ss -ltnp | sort -t: -k2 -n
echo '── versiones ──'
node -v; pm2 --version; docker --version; nginx -v 2>&1 | head -1
echo '── memoria y disco ──'
free -h; df -h /
echo '── certificados ──'
sudo certbot certificates 2>/dev/null | grep -E 'Certificate Name|Certificate Path|Private Key Path'
```

**nginx ya está instalado** y es quien sirve el 80, el 443, el 4000, el
4100 y el 9080. El 4200 está libre. Eso no hace falta que lo compruebes.

> **Pero el certificado que trae esta máquina no sirve.** Salió del snapshot
> de la máquina vieja y está emitido para `32-198-115-201.nip.io`, que ya no
> es la IP de aquí. La IP de esta máquina es **34.225.2.242**, fija, y el
> nombre que le corresponde es `34-225-2-242.nip.io`. Hay que pedir un
> certificado nuevo: lo hace el **paso 15**, en un solo comando.
>
> Eso también significa que la renovación automática del certificado viejo
> **va a fallar** a partir de ahora, y que tus bloques de nginx del 4000, el
> 4100 y el 9080 están sirviendo un certificado que no corresponde al nombre
> por el que ahora se llega a ellos. Es cosa de tus otras apps, no de
> Monkeds, pero conviene arreglarlo el mismo día.

Lo que sí tienes que buscar en la salida son estas tres:

| Qué buscas | Si sale | Si no sale |
|---|---|---|
| **`node -v` ≥ `v22.23.5`** | Nada que hacer. | Paso 4. **No actualices a lo loco**: tus otras apps de pm2 corren con ese Node. |
| **`docker --version`** | Nada que hacer. | Paso 5. |
| **El `3100` y el `5433` libres** | Adelante con ésos. | Elige otros y cámbialos donde dice el paso 2. |

> **En tu servidor el 3000 ya está ocupado** por otra de tus apps de pm2.
> Por eso Monkeds usa el **3100**, y los archivos del repositorio ya vienen
> con ese número puesto. No tienes que cambiar nada.

Ese primer `ss -ltnp` es el que importa: tus bloques de nginx del 4000,
4100 y 9080 apuntan a algo que corre dentro de la máquina, y **si una de
esas apps es la que tiene el 3100, hay que mover la de Monkeds**:

```bash
sudo ss -ltnp | grep -E ':(3100|5433)\b'
```

Si no imprime nada, los dos están libres.

Apunta también **RAM + swap sumados** (de `free -h`). Hace falta en el paso 13.

---

## 2. Los tres puertos

Para que no te pierdas, de aquí en adelante:

| Puerto | Quién | Se abre en el grupo de seguridad |
|---|---|---|
| **4200** | nginx sirviendo Monkeds por HTTPS | **sí** |
| **3100** | la web (Next.js), solo dentro de la máquina | **no, nunca** |
| **5433** | Postgres, solo dentro de la máquina | **no, nunca** |

Si cambias alguno porque estaba ocupado, los sitios donde aparece son:

- **3100** → `despliegue/ecosystem.config.cjs` (línea `args`) y el `proxy_pass` de `despliegue/nginx-monkeds.conf`.
- **4200** → el grupo de seguridad, el `listen` de `despliegue/nginx-monkeds.conf` y `NEXT_PUBLIC_SITE_URL` del `.env`.
- **5433** → `docker-compose.yml` y `DATABASE_URL` del `.env`.

---

## 3. Abrir el puerto 4200

En la consola de Lightsail: **la instancia → Networking → IPv4 Firewall →
Add rule**.

| Aplicación | Protocolo | Puerto |
|---|---|---|
| Custom | TCP | 4200 |

Comprueba de paso que el **80** y el **443** siguen abiertos: el 80 lo
necesita Let's Encrypt en el paso 15 para verificar que la máquina es tuya.

Y nada más. **El 3100 y el 5433 no se abren nunca**: la web y la base
escuchan solo dentro de la máquina.

---

## 4. Node 22 (solo si el paso 1 dijo que falta)

Monkeds necesita Node **22.23.5 o superior**. Con una versión más vieja
falla al arrancar, y con errores que no se entienden.

**Cuidado:** si instalas Node 22 "del sistema", se lo cambias también a tus
otras apps de pm2. Si alguna no aguanta la 22, instálalo con nvm, que deja
varias versiones conviviendo:

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
source ~/.bashrc
nvm install 22
nvm which 22        # apunta esta ruta, la necesitas abajo
```

Esa ruta (algo como `/home/ubuntu/.nvm/versions/node/v22.x.x/bin/node`) va
en `despliegue/ecosystem.config.cjs`, en la línea `interpreter`. Así
Monkeds usa la 22 y las demás apps siguen con la suya.

Si no te importa cambiarla para todos, es más simple:

```bash
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs
node -v
pm2 restart all     # para que tus otras apps cojan la nueva
```

---

## 5. Docker (solo si el paso 1 dijo que falta)

```bash
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER
```

> Después de esto **cierra la sesión SSH y vuelve a entrar**, o Docker te
> dirá `permission denied` en todos los comandos.

```bash
docker run --rm hello-world
```

---

## 6. Swap (solo si el paso 1 mostró `Swap: 0B`)

Es memoria prestada del disco. Hace falta porque compilar Monkeds es lo
único pesado de todo esto, y **si la máquina se queda sin memoria el kernel
mata un proceso al azar, que puede ser una de tus apps y no el
compilado**.

```bash
sudo fallocate -l 4G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
free -h          # debe aparecer 4,0Gi en la fila Swap
```

---

## 7. Traer el proyecto

El proyecto vive en **https://github.com/monkedsperu/monkeds-web-next**,
que es **privado**. Por eso el servidor necesita una llave propia para
leerlo: no le vamos a poner tu usuario ni tu contraseña de GitHub.

### 7.1 Una llave de solo lectura para el servidor

En el servidor, crea una llave sin contraseña:

```bash
ssh-keygen -t ed25519 -C "monkeds-lightsail" -f ~/.ssh/github_monkeds -N ""
cat ~/.ssh/github_monkeds.pub
```

Copia lo que imprime la última línea. En GitHub: **el repositorio →
Settings → Deploy keys → Add deploy key**. Título `lightsail`, pega la
llave, y **deja desmarcado "Allow write access"**: el servidor solo tiene
que leer. Si algún día te entran a la máquina, con esa llave no pueden
tocar tu código.

Dile a ssh que use esa llave para GitHub:

```bash
cat >> ~/.ssh/config <<'EOF'

Host github.com
    HostName github.com
    User git
    IdentityFile ~/.ssh/github_monkeds
    IdentitiesOnly yes
EOF
chmod 600 ~/.ssh/config
```

Compruébalo:

```bash
ssh -T git@github.com
```

Tiene que responder `Hi monkedsperu/monkeds-web-next! You've successfully
authenticated, but GitHub does not provide shell access.` Eso es correcto:
la llave no da shell, da git.

### 7.2 Clonar

```bash
cd ~
git clone git@github.com:monkedsperu/monkeds-web-next.git
cd monkeds-web-next
```

El proyecto queda en `/home/ubuntu/monkeds-web-next`. Esa ruta está
escrita en el `cwd` de `despliegue/ecosystem.config.cjs` y en
`despliegue/respaldo.sh`: si lo clonas en otro sitio, hay que cambiarla
en los dos.

> **Alternativa sin git**, si prefieres no montar la llave. Desde tu PC con
> Git Bash:
> ```bash
> cd /c/Users/Ryzen/Desktop/monkeds_web
> tar --exclude=node_modules --exclude=.next --exclude=.git -czf monkeds.tgz .
> scp monkeds.tgz ubuntu@34.225.2.242:~/
> ```
> y en el servidor: `mkdir monkeds-web-next && tar -xzf ~/monkeds.tgz -C monkeds-web-next`.
> Pero entonces cada cambio futuro es repetir todo esto a mano, y el paso 18
> deja de servirte.

---

## 8. El archivo `.env`

**Este es el paso que más se falla.** Tómate cinco minutos.

```bash
cd ~/monkeds-web-next
cp .env.example .env
nano .env
```

Rellena así:

```ini
# La clave que inventes, la misma en las dos líneas.
POSTGRES_PASSWORD=UNA-CLAVE-LARGA-QUE-INVENTES
DATABASE_URL=postgres://monkeds:UNA-CLAVE-LARGA-QUE-INVENTES@localhost:5433/monkeds

# Genera una con:  openssl rand -base64 48
PAYLOAD_SECRET=...

# Mientras pruebas. Ojo: CON el puerto.
NEXT_PUBLIC_SITE_URL=https://34-225-2-242.nip.io:4200

# Sin puerto: el panel compara solo el nombre de la máquina.
ADMIN_HOSTS=34-225-2-242.nip.io

# Las dos claves de Turnstile (paso 9)
NEXT_PUBLIC_TURNSTILE_SITE_KEY=...
TURNSTILE_SECRET_KEY=...
```

Guardar en nano: `Ctrl+O`, `Enter`, `Ctrl+X`.

### Qué hace cada una, y qué pasa si la dejas mal

| Variable | Si está mal |
|---|---|
| `POSTGRES_PASSWORD` | Si no coincide con la de `DATABASE_URL`, la web no conecta con la base. |
| `PAYLOAD_SECRET` | Firma las sesiones del panel. Si algún día la cambias, todos quedan deslogueados. No la pierdas. |
| `NEXT_PUBLIC_SITE_URL` | El sitemap, los enlaces canónicos y la imagen que sale al compartir por WhatsApp apuntarían a `localhost`. **Y aquí lleva puerto**: sin él, los enlaces apuntan al 443, que es otra cosa de tu servidor. |
| `ADMIN_HOSTS` | **`/admin` devuelve 404.** El panel solo contesta en los nombres de esta lista. Va sin puerto a propósito: `nip.io:4200` y `nip.io:4100` son la misma máquina. |
| `NEXT_PUBLIC_TURNSTILE_*` | **El formulario de cotización rechaza absolutamente todo.** Es a propósito: sin captcha en producción, se cierra. |

### Lo que tienes que saber de las `NEXT_PUBLIC_`

Las variables que empiezan por `NEXT_PUBLIC_` **se congelan dentro del
código al compilar**. No se leen al arrancar.

> Si cambias una de ésas, **no basta con reiniciar: hay que volver a
> compilar** (`npm run build` y después `pm2 reload monkeds-web`).

---

## 9. Las claves de Turnstile

Turnstile es el captcha de Cloudflare. Es **gratis**, y es lo que evita los
cientos de registros de bots que te entraron la última vez.

1. Entra a <https://dash.cloudflare.com/?to=/:account/turnstile>
2. *Add widget*. Nombre: `monkeds`.
3. En Hostnames pon **los dos**: `monkeds.com` y `34-225-2-242.nip.io`.
4. Widget Mode: *Managed*.
5. Te da dos claves. La **Site Key** va en `NEXT_PUBLIC_TURNSTILE_SITE_KEY`
   y la **Secret Key** en `TURNSTILE_SECRET_KEY`.

> **Si Cloudflare no te acepta el hostname de `nip.io`**, usa las claves de
> prueba de Cloudflare mientras pruebas, y saca las de verdad el día que
> muevas el dominio:
> ```ini
> NEXT_PUBLIC_TURNSTILE_SITE_KEY=1x00000000000000000000AA
> TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA
> ```
> Esas dos **aceptan cualquier cosa**: sirven para comprobar que el
> formulario funciona, no para defenderte. No las dejes puestas el día que
> el sitio sea público.

---

## 10. Arrancar la base de datos

```bash
cd ~/monkeds-web-next
docker compose up -d
docker compose ps        # postgres debe decir "healthy"
```

---

## 11. Crear las tablas

En tu PC, Payload crea y modifica las tablas solo. **En producción no lo
hace, a propósito**: un cambio mal hecho podría borrarte datos. Allí las
tablas se crean con *migraciones*, que son el esquema escrito en un archivo
y guardado en el repositorio.

```bash
npm ci                       # instala las dependencias (tarda unos minutos)
npm run payload migrate      # crea las 44 tablas
npm run payload migrate:status
```

Tiene que decir `Ran: Yes`.

> **Cada vez que cambies una colección o un campo** (en tu PC), antes de
> subirlo al servidor:
> ```bash
> npm run payload migrate:create -- lo-que-cambiaste
> ```
> Eso genera un archivo en `src/migrations/`, que **va al repositorio**. En
> el servidor, `npm run payload migrate` lo aplica. Si te lo saltas, el
> servidor se queda con las tablas viejas y la web falla.

---

## 12. Llevar lo que ya tienes

La base del servidor está vacía. Tu catálogo —las 27 piezas, las 166 fotos,
las páginas— está en tu PC. Hay que mudarlo.

### 12.1 Sacar la copia (en tu PC, con Git Bash)

```bash
cd /c/Users/Ryzen/Desktop/monkeds_web

# Los datos, sin el esquema: las tablas ya las creó la migración.
# Se excluye payload_migrations para no pisar el registro de migraciones.
docker exec $(docker compose ps -q postgres) \
  pg_dump -U monkeds -d monkeds --data-only --disable-triggers \
  --exclude-table=payload_migrations \
  | gzip > datos.sql.gz

# Las fotos y los STL (unos 90 MB).
tar -czf archivos.tgz media archivos-modelo
```

### 12.2 Subirlos

```bash
scp datos.sql.gz archivos.tgz ubuntu@34.225.2.242:~/monkeds-web-next/
```

### 12.3 Meterlos (en el servidor)

```bash
cd ~/monkeds-web-next
gunzip -c datos.sql.gz | docker exec -i $(docker compose ps -q postgres) \
  psql -U monkeds -d monkeds
tar -xzf archivos.tgz
rm datos.sql.gz archivos.tgz
```

Comprueba que llegó todo:

```bash
docker exec $(docker compose ps -q postgres) \
  psql -U monkeds -d monkeds -tAc "select count(*) from piezas"
ls media | wc -l
```

> **Si prefieres empezar de cero** en vez de mudar: `npm run seed` y
> `npm run paginas:sembrar`. Pero perderías las fotos y los textos que ya
> tienes cargados.

---

## 13. Compilar

Esto lee la base de datos para dejar las páginas ya hechas. Por eso va
**después** de cargar el contenido, no antes.

Mira lo que apuntaste de `free -h`:

**Si RAM + swap suman 6 GB o más:**

```bash
cd ~/monkeds-web-next
npm run build
```

**Si suman menos** (y tienes otras apps ocupando memoria), bájale
el techo para que el compilado no se lleve nada por delante:

```bash
cd ~/monkeds-web-next
NODE_OPTIONS="--no-deprecation --max-old-space-size=1536" npx next build
```

Al final tiene que decir `✓ Generating static pages`.

| Si falla con | Qué hacer |
|---|---|
| `JavaScript heap out of memory` | Súbele el techo: `2048`, `3072`. |
| `Killed` y nada más, o se te cae **otra** app | A la máquina le falta memoria. Bájale el techo: `MEM_BUILD=1536 ./despliegue/desplegar.sh`. O para la app de pm2 que más ocupe mientras compilas: `pm2 stop <nombre>`, compilas, `pm2 start <nombre>`. |

---

## 14. Arrancar con pm2

```bash
cd ~/monkeds-web-next
nano despliegue/ecosystem.config.cjs
```

Revisa tres líneas: `cwd` (dónde está el proyecto), `args` (el puerto
interno) e `interpreter` (la ruta de Node, si usaste nvm en el paso 4).

```bash
pm2 start despliegue/ecosystem.config.cjs
pm2 save                      # sin esto, no vuelve sola al reiniciar
pm2 list                      # monkeds-web debe decir "online"
```

Comprueba que contesta **desde dentro** de la máquina:

```bash
curl -I http://127.0.0.1:3100
```

Tiene que devolver `HTTP/1.1 200 OK`. Si no, mira el registro:

```bash
pm2 logs monkeds-web --lines 80
```

> Si nunca corriste `pm2 startup` en esta máquina, hazlo una vez ahora y
> pega el comando que te imprima. Es lo que hace que pm2 resucite tus apps
> al encender el servidor.

---

## 15. El HTTPS

### 15.1 Pedir el certificado

Esta máquina todavía no tiene un certificado válido para su nombre: el que
heredó del snapshot es de la IP vieja. Pídelo ahora:

```bash
sudo certbot --nginx -d 34-225-2-242.nip.io
```

Te pedirá un correo y que aceptes las condiciones. Let's Encrypt comprueba
que la máquina es tuya entrando por el **puerto 80**, así que tiene que
estar abierto en el firewall de Lightsail (paso 3) y nginx tiene que estar
corriendo. Al terminar, el certificado queda en
`/etc/letsencrypt/live/34-225-2-242.nip.io/`.

Si falla, lo más común es que el 80 esté cerrado. Compruébalo desde tu PC:

```bash
curl -I http://34-225-2-242.nip.io
```

### 15.2 Poner el bloque de nginx

El archivo [despliegue/nginx-monkeds.conf](despliegue/nginx-monkeds.conf) ya
viene relleno con lo tuyo: el puerto 4200, tu hostname y la ruta del
certificado que acabas de sacar. **No hay nada que editar dentro.**

```bash
cd ~/monkeds-web-next
sudo cp despliegue/nginx-monkeds.conf /etc/nginx/sites-available/monkeds
sudo ln -s /etc/nginx/sites-available/monkeds /etc/nginx/sites-enabled/
sudo nginx -t
```

`nginx -t` tiene que decir **`syntax is ok`** y **`test is successful`**.
Esto no es opcional: si la configuración está mal y recargas a ciegas, te
llevas por delante el 443, el 4100 y todo lo demás que sirve esta máquina.

Solo si pasó el test:

```bash
sudo systemctl reload nginx
```

`reload` y no `restart`: recarga la configuración sin cortar las conexiones
que tus otras apps tengan abiertas.

Abre **https://34-225-2-242.nip.io:4200**. Debería cargar con el candado
puesto y sin avisos.

> **El certificado no hay que mantenerlo.** Lo renueva certbot y recarga
> nginx él solo. Se emite por 90 días y se renueva cuando le quedan 30, sin
> que hagas nada. Puedes ensayar la renovación sin gastar cuota:
>
> ```bash
> sudo certbot renew --dry-run
> ```
>
> Si ahí te sale un fallo para `32-198-115-201.nip.io`, es el certificado
> viejo heredado del snapshot, no el tuyo. Se quita con
> `sudo certbot delete --cert-name 32-198-115-201.nip.io` **después** de
> haber cambiado los bloques del 4000, 4100 y 9080 para que usen el nuevo.

---

## 16. Tu usuario del panel

**Desde que abriste el puerto 4200, `/admin` está en internet.** La
contraseña que hay ahora es la de desarrollo. Cámbiala antes de seguir.

1. Entra a `https://34-225-2-242.nip.io:4200/admin`
2. Inicia sesión con `admin@monkeds.com`
3. Arriba a la derecha, tu nombre → edita el usuario → contraseña nueva

Y ya que estás, rellena lo que falta en **Configuración del sitio**: número
de Yape, QR, banco, titular, cuenta, CCI y dirección fiscal.

> **Si prefieres el panel cerrado al mundo mientras pruebas:** deja
> `ADMIN_HOSTS=` vacío, `pm2 reload monkeds-web`, y entra por un túnel SSH desde
> tu PC:
> ```bash
> ssh -L 3000:127.0.0.1:3100 ubuntu@34.225.2.242
> ```
> y abre `http://localhost:3000/admin`. El panel solo contesta desde dentro
> de la máquina, y el túnel te mete dentro. La web pública sigue
> funcionando igual.

---

## 17. Lista de comprobación

Recórrela entera. Marca cada una.

- [ ] `https://34-225-2-242.nip.io:4200` carga con candado
- [ ] El catálogo muestra las piezas **con sus fotos**
- [ ] Una ficha de pieza abre bien y el botón de WhatsApp lleva a tu número
- [ ] El cotizador calcula y **el formulario envía** (esto prueba Turnstile)
- [ ] Mandas el formulario 6 veces seguidas: la sexta debe ser rechazada
- [ ] `/admin` entra, y con la contraseña **nueva**
- [ ] Subes una foto de prueba desde el panel y se ve en la web
- [ ] Cambias un texto en Contenido → Páginas y se ve al recargar
- [ ] `/sitemap.xml` abre y las URLs **no** dicen `localhost`
- [ ] **Tus otras apps siguen vivas**: el `:4100`, el `:4000`, el `:9080` y
      lo que sirvas en el `:443`
- [ ] `sudo reboot`, esperas dos minutos, y vuelve **todo** solo: Monkeds y
      lo demás

Esas dos últimas son las que importan en una máquina compartida. Las otras
nueve prueban Monkeds; éstas prueban que no rompiste nada.

---

## 18. Publicar un cambio (el día a día)

Esto es lo que harás de aquí en adelante, con el cambio ya probado en local
y subido a GitHub:

```bash
ssh ubuntu@34.225.2.242
cd ~/monkeds-web-next
./despliegue/desplegar.sh
```

El script hace el `git pull` él solo, instala dependencias si cambiaron,
corre las migraciones que falten, compila y recarga pm2. Antes de tirar del
repositorio descarta los cambios de `payload-types.ts` e `importMap.js`, que
son archivos generados: si algo en el servidor los reescribe, el pull se
niega a avanzar y el despliegue se queda a medias sin que nadie se entere.

Si alguna vez quieres desplegar lo que haya en el disco sin traer nada:

```bash
SIN_PULL=1 ./despliegue/desplegar.sh
```

Son unos dos minutos, y el sitio está caído los últimos cinco segundos.

> **Los textos y las fotos no se despliegan.** Eso se edita en `/admin` y se
> ve al instante. Lo de arriba es solo para cambios de código.

---

## 18 bis. La versión que sale en el pie

Abajo del todo en la web pone algo como `v84 · 24f6fba`. Es lo primero que
hay que mirar cuando algo se ve raro: dice exactamente qué código está
sirviendo el servidor.

- **`v84`** es la cuenta de commits de la rama (`git rev-list --count HEAD`).
  Sube sola con cada commit, no hay que acordarse de tocar nada y nunca
  baja.
- **`24f6fba`** es el commit exacto. Con eso, `git show 24f6fba` dice qué
  lleva esa versión.

No es semver (1.2.3) a propósito: semver sirve para avisar a terceros de
que algo rompe la compatibilidad, y aquí no hay terceros, hay un taller y
un servidor. Lo que hace falta es saber si el servidor tiene lo último.

Se calcula al compilar y queda escrito en el HTML, así que en el servidor
no se ejecuta `git` en cada visita. Si compilas donde no hay repositorio,
sale `v0`.

**Para comprobar que un despliegue entró:** mira el pie antes y después. Si
el número no cambió, el despliegue no llegó.

## 18 ter. Comprobar que la base se puede reconstruir

```bash
npm run migraciones:probar
```

Levanta un Postgres de usar y tirar, corre **todas** las migraciones sobre
una base vacía y compara el esquema que sale con el de la base de verdad.
Tarda un par de minutos y no toca nada: la base real solo se lee.

Esto existe porque la cadena estaba rota y nadie lo sabía. El esquema de
este servidor lo empujó el modo desarrollo de Payload, no las migraciones,
así que nunca se habían corrido seguidas. Al hacerlo por primera vez, se
caía: una migración de datos escrita con la API de Payload pedía una
columna que creaba la migración siguiente. Un respaldo no vale de nada si
el esquema sobre el que restaurarlo no se puede volver a crear.

**La regla que sale de ahí: una migración que toca datos va en SQL**, con
`db.execute(sql...)`, nunca con `payload.find` o `payload.update`. La
API de Payload consulta según la configuración de hoy, no según el esquema
que hay en ese punto de la cadena, y por eso funciona en tu máquina y se
cae al reconstruir desde cero.

Conviene correrlo después de crear una migración y antes de un respaldo
importante.

## 18 quater. Acortar los codigos que ya estaban

Los enlaces de cotizacion, pedido y presupuesto llevan un codigo de 8
caracteres (`7F3K-2QXR`). Lo que se creo antes de eso tiene el token largo
de 32 o 36, asi que el buscador de `/seguimiento` no lo encuentra.

Para pasarlos a codigo corto, **en el servidor**:

```bash
cd ~/monkeds-web-next
npm run codigos:acortar            # solo ensena la lista, no toca nada
npm run codigos:acortar:hacerlo    # lo hace
```

El primero imprime que cambiaria, con el nombre y el WhatsApp del cliente
al lado. El segundo lo escribe y deja esa lista en `codigos-cambiados.txt`.
Pasarlo dos veces no hace nada: solo toca los que no miden ya 8.

> **Esto cambia enlaces que ya mandaste.** Un token es la llave de una
> cotizacion: al acortarlo, el enlace que el cliente tiene en su WhatsApp
> deja de abrir. No hay forma de acortar un codigo y que el largo siga
> funcionando salvo guardar los dos.
>
> Por eso **hay que reenviarles el enlace** a los de la lista, y por eso
> `codigos-cambiados.txt` importa: el token viejo ya no existe en ningun
> sitio, esa lista no se puede reconstruir despues.

Y por eso es un script a mano y no una migracion: `desplegar.sh` corre las
migraciones solo, y una reescritura que le cambia el enlace al cliente no
es algo que deba pasar por detras un martes cualquiera.

## 18 quinquies. La agenda y las reseñas

Dos cosas que hay que encender una vez.

**La agenda.** En **Configuracion del sitio > Taller** pon tus horas por
semana. No las de la semana laboral: las que de verdad te quedan para
producir despues de responder WhatsApps, comprar material y vivir. Por
defecto van 25 tuyas y 100 de impresora.

Con eso, el tablero suma las horas que ya tienes prometidas (de `horas de
trabajo`, `horas de resina` y `horas de FDM` del presupuesto, por la
cantidad) y dice **la primera fecha que puedes prometer**. Una barra roja
es una semana en la que prometiste mas de lo que cabe.

La agenda solo ve los pedidos que vienen de un presupuesto: uno creado a
mano no tiene horas, asi que ocupa tu tiempo de verdad pero no sale en el
grafico.

**Las reseñas.** No hay nada que configurar: al cliente le sale el
formulario en su enlace de seguimiento cuando pones el pedido en
**Entregado**. Nacen **sin publicar**; las ves en **Ventas > Reseñas** y
marcas "Publicada" para que salgan en la portada. Si no hay ninguna
publicada, la seccion entera no aparece.

Por eso no se pueden sembrar reseñas falsas: para escribir una hace falta
el codigo de un pedido que exista y este entregado, y solo se admite una
por pedido.

## 18 sexies. De donde vienen tus clientes

No hay nada que encender: el formulario de la web ya venia guardando en
cada solicitud la campaña o la pagina de la que llego el visitante. Lo que
faltaba era mirarlo. Al final del tablero hay dos tablas nuevas.

**De donde vienen tus clientes.** Por canal: consultas, cuantas llegaron a
cotizarse, cuantas cerraron y **cuanto dinero te dejo cada uno**. Esta
ordenada por dinero a proposito. El canal que mas te escribe casi nunca es
el que mas te paga, y tu tiempo de publicar es lo unico que no se compra.

Dos filas se leen distinto:

- **Directo o WhatsApp** suele ser la mas gorda y no es un fallo: WhatsApp
  borra de donde viene el enlace, asi que ahi cae todo lo que mandas tu y
  todo el que escribio monkeds.com a mano.
- **Sin pasar por la web** son las cotizaciones que escribiste tu sin que
  la consulta pasara por el formulario.

Para separar una campaña del resto, manda el enlace con la direccion
`monkeds.com/cotizar?utm_source=instagram&utm_campaign=navidad` y saldra
en su propia fila. El nombre que pongas en `utm_source` es el que veras.

**Por que se te caen.** En cada cotizacion rechazada hay un desplegable
nuevo, **Por que no cerro**, que solo aparece al marcarla como rechazada.
Marcalo en ese momento, que en una semana ya no te acuerdas.

Cada motivo apunta a un arreglo distinto, y confundirlos es caro:

| Si manda | El problema esta en |
| --- | --- |
| Le parecio caro | El valor que enseñas antes del numero, no el numero |
| Lo queria antes | La agenda: cuanto tardas en empezar |
| Nunca respondio | Lo que tardas tu en contestar |
| Se fue con otro | Lo que te diferencia, y que no se ve |

El tablero te avisa de cuantas rechazadas tienes sin motivo y te lleva a
ellas. Mientras la mitad este sin explicar, la tabla apunta al arreglo
equivocado con mucha seguridad.

## 18 septies. Las carpetas que ya no estan

Piezas y Media tenian una pestaña **Carpetas** que no pedi ni use nadie:
la active porque Payload la trae, no porque hiciera falta. Con un catalogo
de decenas de piezas es una segunda forma de navegar que no ordena nada y
que repite lo que ya hacen los filtros de obra y de tipo.

Quitada. No habia ni una carpeta creada, asi que no se pierde nada. Si
algun dia el catalogo crece hasta necesitarlas, la migracion
`20261210_192809_fuera_las_carpetas` se deshace con su `down`.

## 18 octies. Que trabajo te paga mejor la hora

En el tablero, debajo de "Lo que tienes en marcha".

Tu cuello de botella no es la resina ni la impresora: son tus horas. La
impresora da unas cien horas por semana y tus manos veinticinco, asi que esas
veinticinco son todo lo que tienes para vender. Por eso la tabla ordena por
**soles por hora de mano** y no por el total: ordenar por el total premia a la
pieza grande que te comio tres semanas.

Lo que se cuenta es lo que te quedo de verdad -- se le restan el coste de
produccion, el IGV y la renta, igual que en "Lo que tienes en marcha", porque
los impuestos se cobran al cliente y se le entregan a SUNAT.

Solo salen los **entregados**: el trabajo esta hecho y el dinero entro, asi que
no hay nada que estimar.

Debajo de la tabla sale la **mediana**, no el promedio. Un encargo redondo con
pocas horas levanta el promedio y hace creer que el taller entero rinde asi; la
mediana es lo que pasa en un trabajo normal. Al lado va lo que tienes
configurado en Costos como pago por hora, para comparar: eso es lo que *metes*
en el presupuesto, y la columna dice lo que de verdad te queda encima.

Un pedido escrito a mano, sin presupuesto detras, no tiene horas ni coste y no
se puede medir. No desaparece: se cuenta al pie, para que la tabla no parezca
mejor de lo que es.

**Para que sirve:** lo de arriba se busca mas; lo de abajo se cotiza mas caro o
se deja ir. No es que el diorama sea mal negocio, es que al precio de hoy te
paga la mitad por hora que un busto.

---

## 18 nonies. La lista de espera y las tiradas numeradas

En el tablero, debajo de "Cotizaciones dormidas".

### Que cambia

Hoy un personaje es una venta: preparas el modelo, lo imprimes, lo pintas y lo
cobras una vez. El trabajo caro -- preparar el modelo -- lo paga un solo
cliente.

En la ficha de cualquier pieza que **no se pueda llevar hoy** (a cotizar, por
encargo, o en stock sin unidades) sale el boton "Avisame si la hacen en
tirada". Pide el WhatsApp y nada mas.

Cuando varias personas piden la misma pieza, el tablero lo dice. A partir de
**cuatro** una tanda corta se paga sola aunque la mitad se arrepienta: el
modelo se prepara una vez y se cobra varias. La impresora, que es la capacidad
que te sobra, trabaja de noche; tus manos solo pintan.

### Como abrir una tirada

1. En la pieza, pestaña **Venta**, marca **Edicion numerada**.
2. Pon **cuantas en la tirada** (las que vas a hacer en total).
3. Si las vas a tener hechas, pon el modo de venta en "En stock" y el numero de
   unidades: la ficha dira "3 de 8" en vez de solo el precio.
4. Escribele a la lista **antes de empezar**. Estan en Ventas -> Lista de
   espera, o con el boton "Ver quienes" del tablero.
5. Segun les escribes, marca **Ya le escribi** en cada uno, o les escribiras
   dos veces.

Cuando se acaban, la ficha dice "Edicion completa". No dice "agotado": una
tirada termina a proposito, y lo que sigue abierto es que te avisen si abres
otra.

### Por que no hay que cobrar nada por adelantado

Es lo que mata este modelo en otras tiendas: piden tarjeta para reservar y no
se apunta nadie. Aqui el compromiso es un mensaje de WhatsApp. No necesitas
cobrar para medir la demanda, necesitas saber a quien escribirle.

Si borras una pieza, su lista de espera se borra con ella.

---

## 18 decies. Tus clientes, y de donde vino cada visita

### Tus clientes

Al final del tablero. Junta los pedidos por numero de WhatsApp y dice quien
compro, cuanto te dejo y **cuanto hace que no vuelve**, con un boton para
escribirle.

La segunda venta es la barata: a esa gente ya no hay que convencerla de que
pagar por una figura hecha a mano tiene sentido. El que compro hace ocho meses
no se fue enojado, se fue y nadie le volvio a escribir.

"Te dejo" es la suma de sus pagos -- lo que de verdad entro --, no lo que decia
el pedido. Se agrupan por los nueve digitos finales del numero, asi que el
mismo cliente guardado como "+51 933 005 573" y como "933005573" es uno solo.

### El enlace para publicar

En cada pieza del panel, en la barra lateral: eliges la red, escribes un nombre
de campaña y sale la direccion lista para copiar.

Un nombre distinto por publicacion y el tablero deja de decirte "Instagram, 40
consultas" para decirte **cual** de tus publicaciones te trajo clientes. Eso es
la diferencia entre repetir el reel que funciono y repetir los otros nueve.

El visitante que entra por ese enlace queda marcado el resto de su visita,
aunque despues se de una vuelta por el catalogo. Antes no era asi: solo contaba si
enviaba el formulario sin moverse de la pagina a la que cayo, que casi nadie
hace, y por eso la fila "Directo o WhatsApp" del embudo salia tan gorda.

---

## 19. Respaldos

Lo más importante de este manual. Si pierdes el disco de la instancia, pierdes el
catálogo entero y las 166 fotos.

```bash
cd ~/monkeds-web-next
chmod +x despliegue/respaldo.sh
mkdir -p ~/respaldos
./despliegue/respaldo.sh        # pruébalo a mano primero
ls -lh ~/respaldos
```

Si funcionó, prográmalo todas las noches a las 4:15:

```bash
crontab -e
```

y pega al final, sin borrar lo que ya tengas ahí:

```
15 4 * * * /home/ubuntu/monkeds-web-next/despliegue/respaldo.sh >> /home/ubuntu/respaldos/registro.txt 2>&1
```

> **Un respaldo en el mismo disco que el original no es un respaldo.** En
> cuanto esto funcione, llévalo fuera:
> ```bash
> sudo apt install -y awscli
> aws configure          # un usuario IAM que solo pueda escribir en ese bucket
> ```
> y añade al final de `despliegue/respaldo.sh`:
> ```bash
> aws s3 sync "$DESTINO" s3://monkeds-respaldos/ --delete
> ```

### Restaurar

```bash
cd ~/monkeds-web-next
gunzip -c ~/respaldos/base_FECHA.sql.gz \
  | docker exec -i $(docker compose ps -q postgres) psql -U monkeds -d monkeds
tar -xzf ~/respaldos/archivos_FECHA.tar.gz
pm2 reload monkeds-web
```

---

## 20. El día que muevas monkeds.com

Hoy el dominio apunta a tu WordPress, y el 443 de esta máquina tiene dueño.
Cuando quieras hacer el cambio, el orden es éste:

1. **Un bloque nuevo en nginx, y el certificado del dominio.** Más fácil de
   lo que parece, porque nginx ya manda en tu 443: no hay que mover nada,
   solo añadir. Con el DNS ya apuntando aquí (punto 6 de esta lista),
   certbot se encarga del resto:
   ```bash
   sudo cp /etc/nginx/sites-available/monkeds /etc/nginx/sites-available/monkeds.com
   # dentro: listen 443 ssl;  y  server_name monkeds.com www.monkeds.com;
   sudo nano /etc/nginx/sites-available/monkeds.com
   sudo ln -s /etc/nginx/sites-available/monkeds.com /etc/nginx/sites-enabled/
   sudo certbot --nginx -d monkeds.com -d www.monkeds.com
   ```
   Deja el bloque del 4200 un par de semanas, por si hay que volver atrás.
2. **El `.env`:**
   ```ini
   NEXT_PUBLIC_SITE_URL=https://monkeds.com
   ADMIN_HOSTS=monkeds.com,www.monkeds.com
   ```
3. **Vuelve a compilar** (acuérdate: las `NEXT_PUBLIC_` se congelan):
   `npm run build && pm2 reload monkeds-web`
4. **Las claves de Turnstile de verdad**, si estabas con las de prueba, y
   añade `monkeds.com` a los Hostnames del widget.
5. **Quita el `X-Robots-Tag noindex`** de la configuración del proxy, o
   Google no te indexará nunca.
6. **El DNS**: los registros A de `monkeds.com` y `www` a la IP elástica de
   la instancia. Pon el TTL en 300 segundos **unas horas antes**, para que el
   cambio se propague rápido.

> **Para volver atrás**, si algo sale mal: devuelve el DNS a la IP de
> WordPress. No se ha borrado nada, el sitio viejo sigue intacto.

Esta instancia ya tiene **IP estática** (`monkeds-static-ip`, 34.225.2.242), o cada
reinicio te cambia la dirección y el dominio deja de apuntar a ningún sitio.

---

## Cuando algo no funciona

**Lo primero, siempre:**

```bash
pm2 logs monkeds-web --lines 80                    # el registro de la web
docker compose logs --tail 40 postgres         # el de la base
sudo journalctl -u nginx -n 40 --no-pager      # el del portero
sudo ss -ltnp | sort -t: -k2 -n                # quién escucha qué
```

| Lo que ves | Qué pasa |
|---|---|
| `502 Bad Gateway` | La web no está corriendo. `pm2 list` y mira `pm2 logs monkeds-web`. |
| `address already in use` | Dos cosas peleando por un puerto. El `ss -ltnp` te dice quién lo tiene. Cambia el de Monkeds (paso 2). |
| `/admin` da **404** | Falta tu máquina en `ADMIN_HOSTS`. Edita `.env` y `pm2 reload monkeds-web`. **Va sin el puerto.** |
| pm2 dice `errored` y reinicia en bucle | Casi siempre la versión de Node. Comprueba `node -v` y la línea `interpreter` del ecosystem. |
| El formulario rechaza todo | Faltan las claves de Turnstile, o tu hostname no está en los Hostnames del widget en Cloudflare. |
| El sitemap dice `localhost`, o los enlaces pierden el `:4200` | `NEXT_PUBLIC_SITE_URL` mal, **o** no recompilaste después de cambiarla. |
| Las fotos no cargan | ¿Existe la carpeta `media/`? ¿Es tuya? `sudo chown -R $USER:$USER ~/monkeds-web-next/media` |
| Al subir una foto: `413` | Falta `client_max_body_size 100M` en el bloque de nginx. |
| El `build` muere sin decir nada | Se quedó sin memoria. Paso 13. |
| `ECONNREFUSED ... 5433` | Postgres no está arriba: `docker compose up -d`. |
| `relation "piezas" does not exist` | Faltan las migraciones: `npm run payload migrate`. |
| `permission denied` con docker | No cerraste sesión después del `usermod -aG docker`. Sal y vuelve a entrar. |
| **Otra de tus apps se cayó** | Vuelve atrás ya: `sudo rm /etc/nginx/sites-enabled/monkeds && sudo nginx -t && sudo systemctl reload nginx`. Y después mira `sudo ss -ltnp` para ver qué puerto se pisó. |

**Reiniciar solo lo de Monkeds, sin tocar el resto:**

```bash
cd ~/monkeds-web-next
docker compose restart
pm2 reload monkeds-web
```

---

## Lo que queda pendiente para más adelante

Nada de esto hace falta para arrancar, pero conviene saberlo:

- **Las fotos van en el disco de la instancia.** El día que quieras dos servidores,
  o dormir más tranquilo, se mueven a S3 con el plugin
  `@payloadcms/storage-s3`.
- **La base vive en la misma máquina**, compartiéndola con tus otras apps. Si el
  sitio crece, se muda a RDS y te despreocupas de respaldos y
  actualizaciones.
- **Correo.** Payload avisa de que no hay adaptador de correo configurado.
  Hoy no se manda ninguno: todo va por WhatsApp. El día que quieras
  recuperar contraseña por mail, o un aviso cuando entre una cotización,
  hace falta SES.
