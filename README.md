# Monkeds

Figuras de colección en resina: impresión 3D, pintado a mano y venta por encargo.
Taller en Breña, Lima. Marca comercial de **Smart Craft S.A.C.**, RUC 20615909450.

Este repositorio es **una sola aplicación** que sirve dos cosas:

| | |
|---|---|
| **El sitio público** | `monkeds.com` — catálogo, servicios, calculadora de precios, seguimiento de pedidos |
| **El panel del taller** | `monkeds.com/admin` — el sistema con el que se gestiona el negocio entero |

No son dos proyectos ni dos servidores. Es un `next build`, un proceso de pm2 y
una base de datos.

- Para **montar o actualizar el servidor**: [DESPLIEGUE.md](DESPLIEGUE.md).
- Para **trabajar en el código con una IA**: [CLAUDE.md](CLAUDE.md).

---

## 1. Con qué está hecho

| Pieza | Versión | Por qué |
|---|---|---|
| Next.js (App Router) | 16.4.6 | El sitio se prerenderiza estático en el build: 48 páginas servidas sin tocar la base |
| Payload CMS | 3.94.2 | El panel no se programó, se configuró. Las colecciones *son* el panel |
| PostgreSQL | 17 (Docker) | El esquema se crea con migraciones versionadas, nunca a mano |
| React | 19 | Server Components: casi nada se envía al navegador |
| sharp | 0.35 | Miniaturas y la marca de agua |
| pm2 | — | Mantiene el proceso vivo y lo reinicia si se cae |
| nginx | — | HTTPS y proxy al puerto 3000 |

Sin Tailwind, sin librería de componentes, sin ORM aparte del de Payload.
Los estilos son SCSS propio; la paleta es blanco humo, gris granito y amarillo
Caterpillar (`--cat: #ffcd11`), en claro y en oscuro.

**Alojamiento:** AWS Lightsail, 2 GB de RAM. Varias decisiones del código salen
de ese límite y no de una preferencia: la cola de la marca de agua, el
`--max-old-space-size` del build, el swap.

---

## 2. Las reglas del negocio que el software da por ciertas

Esto no es configuración: está decidido dentro del código y de los textos.

- **No hay pasarela de pago.** Solo Yape y transferencia bancaria. No hay
  carrito, no hay checkout, no hay tarjeta. El sitio no cobra: informa y lleva
  la conversación a WhatsApp.
- **WhatsApp es el único canal de venta.** +51 933 005 573. Cada botón del sitio
  lleva el mensaje ya escrito, con el nombre de la pieza y su enlace dentro.
  Nunca un "Hola" vacío.
- **Adelanto del 50%**, o del 30% en piezas sobre S/ 1000. El saldo al entregar.
- **Envíos:** Olva Courier (hoy S/ 20 Lima y S/ 40 provincia, editables en
  Precios), Shalom, recojo en el taller o entrega en feria.
- **Empresa formal:** se emite boleta (DNI) o factura (RUC). El pedido guarda el
  documento y la razón social, y marca si ya se emitió en SUNAT.
- **Compra como invitado.** No hay registro de clientes. Lo que identifica a un
  cliente es su número de WhatsApp y el código de su pedido.
- **Nunca se dice "agotado".** Lo que no hay en stock se vende por encargo. La
  única excepción es una **tirada numerada**, que termina a propósito: ahí la
  ficha dice "Edición completa" y ofrece avisar si se abre otra.
- **Todo en español.** Un solo idioma, sin selector.

---

## 3. El sitio público

| Ruta | Qué es |
|---|---|
| `/` | Portada: titular, piezas destacadas en rotación, garantías, proceso, reseñas, cierre a WhatsApp |
| `/catalogo` | Catálogo con filtros por obra, tipo y escala, con contadores |
| `/pieza/[slug]` | Ficha: galería, escala, plazo, disponibilidad, precio, botón de WhatsApp y, si no se puede llevar hoy, la lista de espera |
| `/servicios` | Los cinco servicios con precios de referencia por escala |
| `/cotizar` | **La calculadora.** El cliente arma su figura y ve el rango de precio antes de escribir |
| `/modelos` y `/modelo/[slug]` | Los archivos STL a la venta (catálogo digital) |
| `/nosotros` | El taller |
| `/seguimiento` | **Buscador por código:** el cliente teclea su código y entra a su pedido |
| `/seguimiento/[token]` | Las etapas de su pieza, las fotos del taller, la fecha de entrega |
| `/cotizacion/[token]` | Su cotización, con desglose, y el botón de **aceptar** |
| `/presupuesto/[token]` | La versión interna, para imprimir |
| `/legal/[pagina]` | Términos, privacidad, FAQ — se editan desde el panel |
| `/foto/[nombre]` | Las imágenes con la marca de agua compuesta al servir |
| `/sitemap.xml`, `/robots.txt` | Generados del contenido real |

Lleva datos estructurados de Schema.org (`LocalBusiness`, `Product`,
`AggregateRating`) para que Google entienda qué se vende y a cuánto.

### La calculadora de `/cotizar`

Pregunta escala, cuántos personajes, altura, piezas intercambiables, tipo de
base, nivel de acabado y envío, y devuelve un rango. Dos razones para que exista:

1. Filtra. Quien ve el rango y sigue adelante ya aceptó el orden de precio.
2. Lo que marcó llega guardado en la solicitud, así que el presupuesto se arma
   sabiendo lo que el cliente ya vio.

---

## 4. El panel: cómo está organizado

La barra lateral sigue el orden del día a día:

**Catálogo** · Piezas, Precios de referencia
**Ventas** · Solicitudes, Presupuestos, Cotizaciones, Pedidos, Reseñas
**Catálogo digital** · Modelos, Licencias, Archivos
**Contenido** · Páginas, Aviso, Media, Inicio (cabecera)
**Utilitarios** · Costos de producción, Calculador de escalas
**Sistema** · Usuarios, Configuración del sitio, Intentos

### La cadena de la venta

Es una cadena de verdad: cada paso nace del anterior copiando sus datos, sin
volver a teclear nada.

```
Solicitud  →  Presupuesto  →  Cotización  →  Pedido  →  Reseña
(la web)      (tus costos)    (el cliente)   (taller)   (el cliente)
```

| Colección | Para qué | Lo que la hace distinta |
|---|---|---|
| **Solicitudes** | Lo que llega del formulario | Guarda lo que marcó en la calculadora, el rango que se le ofreció y **de dónde vino** (campaña o referente) |
| **Presupuestos** | El costo real, hacia dentro | Calcula resina, filamento, luz, depreciación, horas, pinturas, fallas, ganancia e impuestos. Es lo único que dice si el precio deja dinero |
| **Cotizaciones** | El precio, hacia fuera | Tiene enlace propio con código. El cliente la abre, ve el desglose y **acepta desde ahí**. Si la rechaza se anota **por qué** |
| **Pedidos** | La producción | Nueve etapas, pagos con voucher, fotos de avance, comprobante, plazo y saldo |
| **Reseñas** | La prueba social | Solo se puede dejar desde el código de un pedido **entregado**. No se pueden sembrar |
| **Lista de espera** | Quién quiere algo que aún no existe | Entra sola desde la ficha de la pieza. Cuando se juntan varias por la misma, hay tirada |

Las nueve etapas del pedido: Cotizado → Esperando adelanto → En modelado →
En impresión → Imprimado → En pintado → Listo (esperando saldo) → Enviado →
Entregado. (Y Cancelado.)

### El motor de costos

En **Utilitarios → Costos de producción** se configuran una vez: tipo de cambio,
precio del kilo de resina y de filamento, depreciación y luz por hora de cada
máquina, pago por hora de trabajo, pinturas y empaque por tamaño, insumos,
porcentaje de fallas, de ganancia, IGV e impuesto a la renta.

Cada presupuesto mide lo suyo (gramos, horas de máquina, horas de mano) y sale
el costo desglosado con el precio final. Cambiar el tipo de cambio reprecia
todo el taller sin tocar un solo presupuesto.

### El tablero (lo primero que se ve al entrar)

Diez bloques, en el orden en que se usan:

1. **Te está esperando** — solicitudes sin responder, cotizaciones sin contestar, pedidos atrasados
2. **Qué puedes prometer** — la **agenda**: horas ya comprometidas semana a semana contra la capacidad del taller, y el primer hueco real. Evita prometer una fecha que ya está vendida
3. **Cotizaciones dormidas** — enviadas y sin respuesta, con el enlace para reescribir
4. **Lo que te están pidiendo** — la lista de espera por pieza, y cuándo hay gente suficiente para abrir una tirada
5. **El dinero** — cobrado, pendiente, tasa de cierre
6. **Lo que tienes en marcha** — los pedidos abiertos con su etapa
7. **Qué trabajo te paga mejor la hora** — los entregados ordenados por lo que quedó **por cada hora de tu mano**, no por el total
8. **De dónde vienen tus clientes** — por canal: consultas → cotizadas → cerradas → **cuánto dejó cada uno**, ordenado por dinero
9. **Por qué se te caen** — las rechazadas agrupadas por motivo, y cuánto se dejó de vender en cada uno
10. **Tus clientes** — quién ya compró, cuánto dejó y cuánto hace que no vuelve, con el botón para escribirle

El bloque 7 es el que decide a qué trabajo decir que sí: el cuello de botella
del taller son las horas de mano (unas 25 por semana) frente a las de impresora
(unas 100), así que el encargo que deja más dinero no siempre es el que
conviene. Descuenta el coste y los impuestos, igual que el bloque 6, y usa la
mediana en vez del promedio para que un encargo redondo no haga creer que el
taller entero rinde así.

La capacidad del taller (horas de mano y de máquina por semana) se pone en
**Configuración → Taller**.

---

## 4 bis. Las tiradas numeradas

El techo del taller no es la resina: es que **un personaje era una venta**. Se
prepara el modelo, se imprime, se pinta y se cobra una vez, así que el trabajo
caro —preparar el modelo— lo paga un solo cliente.

En la ficha de cualquier pieza que no se pueda llevar hoy sale el botón
**"Avísame si la hacen en tirada"**. Pide el WhatsApp y nada más. Cuando varias
personas piden la misma, el tablero lo avisa y se abre una tanda corta: el
modelo se prepara una vez y se cobra varias. La impresora, que es la capacidad
que sobra, trabaja de noche; las manos, que son las que faltan, solo pintan.

Para abrirla: marcar **Edición numerada** en la pieza y poner cuántas van. La
ficha pasa a decir "3 de 8" en vez de solo el precio, que es lo que compra un
coleccionista.

Encaja con no tener pasarela de pago, que es lo que mata este modelo en otras
tiendas: aquí el compromiso es un mensaje de WhatsApp, no un cargo a una
tarjeta. No hace falta cobrar para medir la demanda, hace falta saber a quién
escribirle.

### De dónde vino cada visita

El origen de una consulta (la campaña, o la página de la que saltó) se anota en
la **primera** página de la visita y vive en `sessionStorage` hasta que se envía
el formulario. Antes se leía solo en la página del formulario, así que quien
entraba por un enlace a una pieza y luego iba a `/cotizar` se guardaba como
"Directo o WhatsApp": todos los enlaces de campaña contaban mal salvo que el
visitante aterrizara justo en `/cotizar` y enviara sin moverse de ahí.

En el panel, cada pieza trae un **generador de enlaces**: se elige la red, se
escribe un nombre de campaña y sale la dirección lista para pegar en la
publicación. Los nombres que pone son los que el embudo ya reconoce, así que la
campaña aparece junto a su red en la tabla.

## 5. Los códigos y los enlaces

Cada cotización y cada pedido tiene un código de **8 caracteres** en alfabeto
Crockford base32 — el de siempre menos la I, la L, la O y la U. Las tres
primeras porque se confunden con el 1 y el 0 en la pantalla de un teléfono, y la
U para que no salga ninguna palabrota por accidente.

Son 32⁸ ≈ 1,1 billones de combinaciones. Que sea corto no rebaja la seguridad:
el buscador público solo admite **diez intentos por hora y por IP**, así que
adivinar uno a ciegas tardaría del orden de mil millones de años.

El código se escribe a mano, con guión al leerlo (`7F3K-2QXR`), y el buscador
perdona las equivocaciones típicas: pone mayúsculas, la I y la L valen 1, la O
vale 0, y quita el `MK-` que alguno escribe por costumbre.

Los enlaces largos de antes (UUID de 32 o 36 caracteres) **siguen funcionando**:
están en el WhatsApp de clientes reales y se reconocen por la forma.

---

## 6. Los bots

La web anterior recogió cientos de registros de bots porque sus formularios no
validaban nada. Aquí no puede pasar, y no por una sola medida:

- **Todas las colecciones tienen `create` cerrado.** La API REST de Payload no
  acepta altas anónimas. No hay forma de escribir en la base desde fuera salvo
  por las tres puertas de abajo.
- **Cuatro puertas, y solo cuatro:** `/api/cotizar` (el formulario), `avisame`
  (la lista de espera de una pieza), `dejarResena` y `aceptarCotizacion`. Los
  filtros están en `src/lib/puerta.ts` para que una quinta pase por los mismos.
- Cada una pasa por: **honeypot** (un campo oculto que solo rellena un bot),
  **límite por IP** (5 envíos por hora, 10 búsquedas) y **Turnstile** de
  Cloudflare.
- **Sin clave de Turnstile, en producción se rechaza.** En desarrollo deja pasar
  para poder probar. Un error de configuración no se salda dejando la puerta
  abierta: eso es exactamente por donde entraron la vez pasada.
- **Nada de lo que llega se guarda tal cual.** Cada número se valida contra un
  rango creíble, cada opción contra su propia lista, y el texto se recorta.
- **El panel solo contesta desde los dominios de `ADMIN_HOSTS`.** Desde
  cualquier otro host, `/admin` devuelve 404 — ni admite que exista.
- Las reseñas nacen **sin publicar**, y solo se pueden dejar con el código de un
  pedido entregado.

Los intentos bloqueados se ven en **Sistema → Intentos**. La tabla se limpia
sola: nunca guarda más de la última hora.

---

## 7. Las fotos

Se suben al panel y Payload genera tres tamaños en WebP (`thumb` 400,
`card` 800, `full` 1600).

La **marca de agua** se compone al servir, en `/foto/[nombre]`, no al subir. Así
valió para las 700 fotos que ya estaban sin tocar ninguna, y si un día la marca
queda fea se cambia un número y se borra la caché, en vez de haber quemado los
originales sin vuelta atrás. Cada foto se procesa una sola vez y queda en
`.cache/marcas`.

Las composiciones van en cola: sharp descomprime la imagen entera en memoria, y
un rastreador entrando en frío sobre las 700 fotos tumbaba el servidor de 2 GB.

---

## 8. Lo demás

**Correo.** Solo para avisar al taller de que entró una solicitud. A los
clientes no se les escribe desde aquí: para eso está WhatsApp. Sin `SMTP_HOST`
los correos se escriben en la consola y el sitio funciona igual — si Brevo falla
se pierde el aviso, nunca la solicitud.

**Revalidación.** Al guardar en el panel se refresca sola la página afectada.
Editar una pieza refresca `/` y `/pieza/su-slug`; tocar Configuración refresca
el sitio entero.

**Avisos emergentes.** Un aviso con fechas de inicio y fin, retraso en segundos,
y elección de si sale solo en la portada o en todas. Se apaga con un clic.

**La versión del pie.** `v143 · 24f6fba`: la cuenta de commits y el hash.
Se calcula al compilar. Sirve para saber si el servidor tiene lo último.

**Analítica.** Cloudflare Web Analytics, sin cookies y sin banner de
consentimiento. Vacío el token, no se carga nada.

---

## 9. Trabajar en local

```bash
cp .env.example .env     # y rellenar
docker compose up -d     # solo Postgres, en el 5433
npm install
npm run payload migrate  # crea las tablas
npm run dev              # http://localhost:3000
```

La aplicación corre **fuera** de Docker. Docker es solo la base de datos, en tu
PC y en el servidor igual.

### Los comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` / `start` | Compilar y servir en producción |
| `npm run check` | **Los siete bloques de comprobación.** Esto es lo que se corre antes de commitear |
| `npm run migraciones:probar` | Reconstruye el esquema desde cero en una base desechable y lo compara con el real |
| `npm run test` | Vitest (integración) y Playwright (e2e) |
| `npm run payload migrate:create -- lo-que-cambiaste` | Crear una migración tras tocar una colección |
| `npm run generate:types` | Regenerar `src/payload-types.ts` |
| `npm run generate:importmap` | Tras añadir o quitar un componente del panel |
| `npm run seed` | Datos de ejemplo |
| `npm run clave` | Cambiar la contraseña de un usuario |
| `npm run fotos:preparar` / `fotos:importar` | Importar fotos en lote |
| `npm run codigos:acortar` | Ver qué códigos largos se acortarían (añadir `:hacerlo` para aplicarlo) |
| `npm run lint` | ESLint |

### Las comprobaciones

`npm run check` corre diez, cada una sobre algo que puede romperse en silencio:

| | Qué vigila |
|---|---|
| `esquema.check.mjs` | Que las colecciones y el esquema no se hayan desincronizado |
| `cotizacion.check.mjs` | El cálculo de la cotización |
| `estilos.check.mjs` | Que no haya clases de SCSS huérfanas |
| `codigo.test.ts` | Generación y normalización de códigos |
| `hooks-parciales.check.ts` | Que un guardado parcial no borre campos |
| `agenda.test.ts` | La carga por semana y el primer hueco |
| `embudo.test.ts` | Los canales de origen y los motivos de pérdida |
| `rinde.test.ts` | Los soles por hora de mano, con los impuestos fuera |
| `clientes.test.ts` | Que el mismo número escrito de tres formas sea una persona |
| `demanda.test.ts` | La lista de espera agrupada y el umbral de la tirada |

Aparte, `migraciones:probar` levanta un Postgres desechable en el puerto 5499,
aplica la cadena de migraciones completa desde cero y compara el resultado con
la base real, columna por columna. Es lo que caza una migración que funciona en
una base que ya existe pero no sabe reconstruirse.

---

## 10. La base de datos

El esquema **solo** se cambia con migraciones (`src/migrations/`). En desarrollo
Payload empuja los cambios solo; en producción no lo hace a propósito.

Tras tocar una colección o un campo:

```bash
npm run payload migrate:create -- lo-que-cambiaste   # aquí
npm run payload migrate                              # en el servidor (lo hace desplegar.sh)
```

**Dos tablas no se llaman como su colección**, por herencia del esquema viejo:

| Colección | Tabla real |
|---|---|
| `solicitudes` | `cotizaciones` |
| `cotizaciones` | `cotizaciones_oficiales` |

Escribir SQL a mano contra este proyecto sin mirar esta tabla es la forma más
rápida de tocar la colección equivocada.

---

## 11. Publicar un cambio

```bash
git push                                              # aquí
cd ~/monkeds-web-next && ./despliegue/desplegar.sh    # en el servidor
```

El script trae el código, instala, **corre las migraciones**, compila y recarga
pm2 sin cortar el servicio. Todo lo demás —HTTPS, nginx, respaldos, mover el
dominio, qué hacer cuando algo falla— está en [DESPLIEGUE.md](DESPLIEGUE.md).
