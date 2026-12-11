# Instrucciones para agentes

Lee [README.md](README.md) primero: dice qué es la aplicación, qué hace cada
colección y cómo encadenan. Este archivo no lo repite. Aquí están solo las
reglas, las trampas y lo que no se deduce leyendo el código.

Para operaciones (servidor, HTTPS, nginx, respaldos, despliegue):
[DESPLIEGUE.md](DESPLIEGUE.md).

Payload CMS: `.claude/skills/payload/SKILL.md` para la referencia rápida,
`.claude/skills/payload/reference/` para el detalle.

---

## Lo que no se negocia

**1. Ninguna colección abre `create` al público. Nunca.**
Las escrituras públicas entran por exactamente cuatro puertas, y todas pasan por
`src/lib/puerta.ts` (honeypot → límite por IP → Turnstile):

- `src/app/api/cotizar/route.ts`
- `avisame` en `src/app/(frontend)/pieza/acciones.ts`
- `dejarResena` en `src/app/(frontend)/seguimiento/acciones.ts`
- `aceptarCotizacion` en `src/app/(frontend)/cotizacion/acciones.ts`

Si añades una quinta, pasa por los mismos filtros, en ese orden, y usa
`overrideAccess: true` solo *después* de haberlos pasado. El dueño pidió esto
textualmente: la web anterior se llenó de registros de bots porque sus
formularios no validaban nada.

Las dos primeras llevan los tres filtros. `dejarResena` y `aceptarCotizacion`
se saltan Turnstile a propósito: exigen el código de un pedido o de una
cotización, que es una credencial más fuerte que un captcha. Un formulario sin
credencial lleva captcha siempre.

**2. Nada de lo que llega de fuera se guarda tal cual.**
Cada número contra un rango creíble, cada opción contra su propia lista, cada
texto recortado. Mira cómo lo hace `eleccionLimpia` en la ruta de cotizar antes
de escribir la validación de algo nuevo.

**3. Dos colecciones no usan la tabla que parece.**

| Colección (`slug`) | Tabla real (`dbName`) |
|---|---|
| `solicitudes` | `cotizaciones` |
| `cotizaciones` | `cotizaciones_oficiales` |

Herencia del esquema viejo. Antes de escribir SQL a mano o leer una migración,
comprueba a cuál de las dos te refieres. Confundirlas es el error más caro de
este repositorio.

**4. El esquema solo cambia con migraciones.**
`src/migrations/`. En desarrollo Payload empuja los cambios solo; en producción
no, a propósito. Tras tocar una colección o un campo:
`npm run payload migrate:create -- lo-que-cambiaste`.

**5. `src/payload-types.ts` tiene `autoGenerate: false`.**
Se regenera a propósito con `npm run generate:types`, no por sorpresa. El motivo
está comentado en `payload.config.ts`: se regeneraba al correr las migraciones
en el servidor y el `git pull` del siguiente despliegue se negaba a seguir.

---

## Cómo se escribe aquí

**Todo en español.** Colecciones, campos, variables, funciones, rutas,
comentarios. No hay una sola palabra en inglés que se pueda evitar.

**Todo lo que ve el usuario lleva sus acentos.** Sin excepción: `label`,
`description`, textos del sitio, mensajes de error. Es lo que se incumple con
más facilidad al añadir un campo, porque en los comentarios el repositorio es
mixto y se arrastra la costumbre. `'Por qué no cerró'`, nunca
`'Por que no cerro'`.

**Los comentarios explican el *por qué*, no el *qué*.** Mira
`src/lib/codigo.ts`, `src/lib/puerta.ts` o `src/lib/agenda.ts`: cada bloque
justifica una decisión, con el número o el incidente que la motivó. Un
comentario que parafrasea la línea de abajo no se escribe.

**Nada de dependencias nuevas sin que haga falta de verdad.** No hay Tailwind,
no hay librería de componentes, no hay ORM aparte del de Payload. Los estilos
del sitio son SCSS propio; los del panel están en
`src/app/(payload)/custom.scss`.

**La lógica calculable va en `src/lib/`, pura y con su prueba al lado.**
`embudo.ts` + `embudo.test.ts`, `agenda.ts` + `agenda.test.ts`,
`costeo.ts` + `costeo.test.ts`, y lo mismo para `rinde`, `clientes` y
`demanda`. Los componentes y las colecciones llaman; no calculan.

**Un cliente se identifica por los últimos nueve dígitos de su WhatsApp.**
`claveNumero()` en `src/lib/clientes.ts`. El mismo número llega guardado de
tres formas según por dónde entró (`+51 933 005 573`, `933005573`,
`51933005573`), así que cualquier cosa que agrupe o deduplique personas usa esa
función y no una comparación de texto. Ya costó un duplicado en la lista de
espera.

---

## Antes de dar algo por terminado

```bash
npm run check                # los siete bloques. No es opcional
npm run migraciones:probar   # si tocaste el esquema
npm run build                # si tocaste algo del sitio
```

`migraciones:probar` levanta un Postgres desechable en el 5499, aplica la cadena
de migraciones desde cero y la compara con la base real. Caza la migración que
funciona sobre una base que ya existe pero no sabe reconstruirse — y ya ha
cazado una.

**Verifica en el navegador, en `localhost:3000`.** Compilar no es verificar.

**No levantes el túnel de Cloudflare ni `npm run demo` por iniciativa propia.**
Solo si el dueño lo pide.

---

## Trampas conocidas

**`migrate:create` hace preguntas por TTY que no se pueden responder con una
tubería.** Cuando un cambio es ambiguo (típicamente "¿este enum es nuevo o se
renombró?"), el comando se queda esperando y `printf '\n' |` no sirve. La
salida: partir el cambio en dos migraciones inequívocas, generando cada una por
separado.

**El generador de migraciones de Payload emite `DROP TABLE x CASCADE` *antes* de
los `DROP CONSTRAINT` que dependen de ella.** El CASCADE ya se las llevó, así
que esos `DROP CONSTRAINT` fallan. Hay que añadirles `IF EXISTS` a mano. Lo
mismo con los `DROP INDEX`. Ejemplo resuelto:
`src/migrations/20261210_192809_fuera_las_carpetas.ts`.

**Los totales los calculan hooks `beforeChange`, no quien escribe.** En
`Cotizaciones`, `data.total` se recalcula desde `precioBase + ajuste`: pasar
`total` en un `create` no sirve de nada, lo pisa el hook. Para sembrar datos de
prueba, pon `precioBase`.

**Hay lógica en `beforeValidate` y no en `beforeChange` a propósito.** Los
campos obligatorios se validan *entre* los dos hooks, así que lo que copia datos
de un documento padre (presupuesto → cotización, cotización → pedido) tiene que
correr antes. Está comentado en el sitio; no lo muevas.

**Tras añadir, quitar o renombrar un componente del panel:**
`npm run generate:importmap`. Si no, el panel se cae en producción con un
componente que no existe en el mapa.

**`soles()` redondea, `solesExacto()` no.** En `src/lib/formato.ts`. Dos
pantallas que muestran el mismo importe con funciones distintas se contradicen
(hoy pasa: el seguimiento dice `S/ 400` donde la cotización dice `S/ 399.51`).

**`AGENTS.md` lo reescribe `next dev`.** Quitarlo de un diff solo vuelve a
crear el cambio sin commitear. Si aparece modificado, va con el commit.

**El servidor tiene 2 GB de RAM.** La cola de la marca de agua
(`src/app/(frontend)/foto/[nombre]/route.ts`), el `--max-old-space-size` del
build y el swap existen por eso. No quites ninguno de los tres pensando que
sobran.

**`/admin` solo contesta desde los hosts de `ADMIN_HOSTS`** (`src/proxy.ts`).
Desde cualquier otro devuelve 404. Si el panel "no existe" en un entorno nuevo,
ese es el motivo antes que cualquier otro.

---

## Hechos del negocio que el código da por ciertos

No los cambies ni los "mejores" sin preguntar:

- **No hay pasarela de pago.** Yape y transferencia. Sin carrito, sin checkout.
- **WhatsApp es el único canal de venta** (+51 933 005 573), y cada enlace lleva
  el mensaje ya escrito con la pieza y su URL dentro. Nunca un saludo genérico.
- **Adelanto 50%**, o 30% sobre S/ 1000.
- **Compra como invitado.** No hay registro de clientes.
- **Empresa formal:** boleta o factura. Smart Craft S.A.C., RUC 20615909450.
- **Nunca se dice "agotado":** lo que no hay en stock se vende por encargo.
- **Un solo idioma, español.** No hay localización ni selector.
