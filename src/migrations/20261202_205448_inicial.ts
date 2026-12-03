import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_piezas_proceso_etapa" AS ENUM('modelado', 'impresion', 'curado', 'imprimado', 'pintado', 'final');
  CREATE TYPE "public"."enum_piezas_tipo" AS ENUM('figura', 'busto', 'diorama', 'prop', 'otro');
  CREATE TYPE "public"."enum_piezas_escala" AS ENUM('1/4', '1/6', '1/8', '1/10', 'otra');
  CREATE TYPE "public"."enum_piezas_modo_venta" AS ENUM('stock', 'encargo', 'cotizar');
  CREATE TYPE "public"."enum_piezas_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__piezas_v_version_proceso_etapa" AS ENUM('modelado', 'impresion', 'curado', 'imprimado', 'pintado', 'final');
  CREATE TYPE "public"."enum__piezas_v_version_tipo" AS ENUM('figura', 'busto', 'diorama', 'prop', 'otro');
  CREATE TYPE "public"."enum__piezas_v_version_escala" AS ENUM('1/4', '1/6', '1/8', '1/10', 'otra');
  CREATE TYPE "public"."enum__piezas_v_version_modo_venta" AS ENUM('stock', 'encargo', 'cotizar');
  CREATE TYPE "public"."enum__piezas_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_pedidos_pagos_concepto" AS ENUM('adelanto', 'saldo', 'completo');
  CREATE TYPE "public"."enum_pedidos_pagos_metodo" AS ENUM('yape', 'transferencia', 'efectivo');
  CREATE TYPE "public"."enum_pedidos_avances_etapa" AS ENUM('adelanto_pendiente', 'modelado', 'impresion', 'imprimado', 'pintado', 'listo', 'enviado', 'entregado');
  CREATE TYPE "public"."enum_pedidos_estado" AS ENUM('cotizado', 'adelanto_pendiente', 'modelado', 'impresion', 'imprimado', 'pintado', 'listo', 'enviado', 'entregado', 'cancelado');
  CREATE TYPE "public"."enum_pedidos_comprobante" AS ENUM('boleta', 'factura');
  CREATE TYPE "public"."enum_pedidos_entrega" AS ENUM('olva', 'recojo', 'feria', 'shalom');
  CREATE TYPE "public"."enum_pedidos_adelanto_pct" AS ENUM('30', '50', '100');
  CREATE TYPE "public"."enum_cotizaciones_estado" AS ENUM('nueva', 'respondida', 'convertida', 'descartada');
  CREATE TYPE "public"."enum_cotizaciones_servicio" AS ENUM('figura', 'impresion', 'pintado', 'modelado', 'clase', 'catalogo');
  CREATE TYPE "public"."enum_cotizaciones_escala" AS ENUM('1/4', '1/6', '1/8', '1/10', 'indeciso');
  CREATE TYPE "public"."enum_modelos_licencia" AS ENUM('personal', 'comercial');
  CREATE TYPE "public"."enum_paginas_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__paginas_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_users_roles" AS ENUM('superadmin', 'admin', 'cliente');
  CREATE TYPE "public"."enum_payload_folders_folder_type" AS ENUM('piezas', 'media');
  CREATE TYPE "public"."enum_portada_garantias_icono" AS ENUM('pincel', 'recibo', 'camara', 'yape', 'reloj', 'caja', 'camion', 'check', 'ojo', 'lupa', 'figura', 'impresion', 'pintado', 'modelado');
  CREATE TYPE "public"."enum_aviso_donde" AS ENUM('portada', 'todas');
  CREATE TABLE "piezas_galeria" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"imagen_id" integer
  );
  
  CREATE TABLE "piezas_proceso" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"imagen_id" integer,
  	"etapa" "enum_piezas_proceso_etapa" DEFAULT 'impresion',
  	"nota" varchar
  );
  
  CREATE TABLE "piezas" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"titulo" varchar,
  	"personaje" varchar,
  	"obra" varchar,
  	"tipo" "enum_piezas_tipo" DEFAULT 'figura',
  	"escala" "enum_piezas_escala",
  	"altura_cm" numeric,
  	"descripcion" jsonb,
  	"modo_venta" "enum_piezas_modo_venta" DEFAULT 'encargo',
  	"precio" numeric,
  	"precio_antes" numeric,
  	"stock" numeric DEFAULT 0,
  	"plazo_semanas" numeric DEFAULT 4,
  	"destacada" boolean DEFAULT false,
  	"ya_vendida" boolean DEFAULT false,
  	"portada_id" integer,
  	"meta_titulo" varchar,
  	"meta_descripcion" varchar,
  	"slug" varchar,
  	"folder_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_piezas_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_piezas_v_version_galeria" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"imagen_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_piezas_v_version_proceso" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"imagen_id" integer,
  	"etapa" "enum__piezas_v_version_proceso_etapa" DEFAULT 'impresion',
  	"nota" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_piezas_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_titulo" varchar,
  	"version_personaje" varchar,
  	"version_obra" varchar,
  	"version_tipo" "enum__piezas_v_version_tipo" DEFAULT 'figura',
  	"version_escala" "enum__piezas_v_version_escala",
  	"version_altura_cm" numeric,
  	"version_descripcion" jsonb,
  	"version_modo_venta" "enum__piezas_v_version_modo_venta" DEFAULT 'encargo',
  	"version_precio" numeric,
  	"version_precio_antes" numeric,
  	"version_stock" numeric DEFAULT 0,
  	"version_plazo_semanas" numeric DEFAULT 4,
  	"version_destacada" boolean DEFAULT false,
  	"version_ya_vendida" boolean DEFAULT false,
  	"version_portada_id" integer,
  	"version_meta_titulo" varchar,
  	"version_meta_descripcion" varchar,
  	"version_slug" varchar,
  	"version_folder_id" integer,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__piezas_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "pedidos_items" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"pieza_id" integer,
  	"descripcion" varchar NOT NULL,
  	"cantidad" numeric DEFAULT 1 NOT NULL,
  	"precio_unit" numeric NOT NULL
  );
  
  CREATE TABLE "pedidos_pagos" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"concepto" "enum_pedidos_pagos_concepto" DEFAULT 'adelanto' NOT NULL,
  	"metodo" "enum_pedidos_pagos_metodo" DEFAULT 'yape' NOT NULL,
  	"monto" numeric NOT NULL,
  	"fecha" timestamp(3) with time zone NOT NULL,
  	"voucher_id" integer
  );
  
  CREATE TABLE "pedidos_avances" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"foto_id" integer,
  	"etapa" "enum_pedidos_avances_etapa" NOT NULL,
  	"nota" varchar,
  	"fecha" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "pedidos" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"estado" "enum_pedidos_estado" DEFAULT 'cotizado' NOT NULL,
  	"token" varchar,
  	"cliente_nombre" varchar NOT NULL,
  	"cliente_whatsapp" varchar NOT NULL,
  	"cliente_email" varchar,
  	"comprobante" "enum_pedidos_comprobante" DEFAULT 'boleta' NOT NULL,
  	"doc_numero" varchar,
  	"razon_social" varchar,
  	"entrega" "enum_pedidos_entrega" DEFAULT 'olva' NOT NULL,
  	"direccion" varchar,
  	"tracking" varchar,
  	"nota_cliente" varchar,
  	"costo_envio" numeric DEFAULT 0,
  	"adelanto_pct" "enum_pedidos_adelanto_pct" DEFAULT '50',
  	"subtotal" numeric,
  	"total" numeric,
  	"adelanto_monto" numeric,
  	"saldo" numeric,
  	"comprobante_emitido" boolean DEFAULT false,
  	"notas_internas" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "cotizaciones_referencias" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"imagen_id" integer NOT NULL
  );
  
  CREATE TABLE "cotizaciones" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"estado" "enum_cotizaciones_estado" DEFAULT 'nueva' NOT NULL,
  	"servicio" "enum_cotizaciones_servicio" NOT NULL,
  	"pieza_id" integer,
  	"contacto_nombre" varchar NOT NULL,
  	"contacto_whatsapp" varchar NOT NULL,
  	"contacto_email" varchar,
  	"mensaje" varchar,
  	"escala" "enum_cotizaciones_escala",
  	"presupuesto" numeric,
  	"estimado_archivo_nombre" varchar,
  	"estimado_volumen_cm3" numeric,
  	"estimado_altura_cm" numeric,
  	"estimado_precio_estimado" numeric,
  	"notas_internas" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "modelos_galeria" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"imagen_id" integer NOT NULL
  );
  
  CREATE TABLE "modelos_archivos" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"archivo_id" integer NOT NULL,
  	"etiqueta" varchar
  );
  
  CREATE TABLE "modelos" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"titulo" varchar NOT NULL,
  	"descripcion" jsonb,
  	"portada_id" integer NOT NULL,
  	"precio" numeric NOT NULL,
  	"activo" boolean DEFAULT true,
  	"licencia" "enum_modelos_licencia" DEFAULT 'personal' NOT NULL,
  	"slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "licencias" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"comprador_id" integer NOT NULL,
  	"modelo_id" integer NOT NULL,
  	"pagado" boolean DEFAULT false,
  	"monto_pagado" numeric,
  	"descargas" numeric DEFAULT 0,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "archivos_modelo" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"nota" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric
  );
  
  CREATE TABLE "paginas" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"titulo" varchar,
  	"slug" varchar,
  	"ojo" varchar,
  	"resumen" varchar,
  	"cuerpo" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_paginas_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "_paginas_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_titulo" varchar,
  	"version_slug" varchar,
  	"version_ojo" varchar,
  	"version_resumen" varchar,
  	"version_cuerpo" jsonb,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__paginas_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"latest" boolean
  );
  
  CREATE TABLE "media" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"alt" varchar NOT NULL,
  	"credito" varchar,
  	"folder_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"url" varchar,
  	"thumbnail_u_r_l" varchar,
  	"filename" varchar,
  	"mime_type" varchar,
  	"filesize" numeric,
  	"width" numeric,
  	"height" numeric,
  	"focal_x" numeric,
  	"focal_y" numeric,
  	"sizes_thumb_url" varchar,
  	"sizes_thumb_width" numeric,
  	"sizes_thumb_height" numeric,
  	"sizes_thumb_mime_type" varchar,
  	"sizes_thumb_filesize" numeric,
  	"sizes_thumb_filename" varchar,
  	"sizes_card_url" varchar,
  	"sizes_card_width" numeric,
  	"sizes_card_height" numeric,
  	"sizes_card_mime_type" varchar,
  	"sizes_card_filesize" numeric,
  	"sizes_card_filename" varchar,
  	"sizes_full_url" varchar,
  	"sizes_full_width" numeric,
  	"sizes_full_height" numeric,
  	"sizes_full_mime_type" varchar,
  	"sizes_full_filesize" numeric,
  	"sizes_full_filename" varchar
  );
  
  CREATE TABLE "users_roles" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_users_roles",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "users_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "users" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"nombre" varchar NOT NULL,
  	"whatsapp" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"reset_password_requested_at" timestamp(3) with time zone,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "intentos" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"clave" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_kv" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"data" jsonb NOT NULL
  );
  
  CREATE TABLE "payload_folders_folder_type" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_payload_folders_folder_type",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "payload_folders" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"folder_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"piezas_id" integer,
  	"pedidos_id" integer,
  	"cotizaciones_id" integer,
  	"modelos_id" integer,
  	"licencias_id" integer,
  	"archivos_modelo_id" integer,
  	"paginas_id" integer,
  	"media_id" integer,
  	"users_id" integer,
  	"intentos_id" integer,
  	"payload_folders_id" integer
  );
  
  CREATE TABLE "payload_preferences" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "payload_migrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "configuracion" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"marca" varchar DEFAULT 'Monkeds' NOT NULL,
  	"tagline" varchar DEFAULT 'Detalle de museo, hecho a pedido' NOT NULL,
  	"descripcion_corta" varchar DEFAULT 'Figuras de colección en resina, impresión 3D de alta definición y pintado artesanal. Hechas a pedido en Perú.',
  	"logo_id" integer,
  	"og_imagen_id" integer,
  	"foto_taller_id" integer,
  	"whatsapp" varchar DEFAULT '51933005573' NOT NULL,
  	"horario_nota" varchar DEFAULT 'Te respondemos en cuanto podamos.',
  	"email" varchar,
  	"instagram" varchar,
  	"tiktok" varchar,
  	"facebook" varchar,
  	"cults3d" varchar,
  	"yape_numero" varchar,
  	"yape_titular" varchar,
  	"yape_q_r_id" integer,
  	"banco" varchar,
  	"banco_titular" varchar,
  	"cuenta" varchar,
  	"cci" varchar,
  	"razon_social" varchar DEFAULT 'Smart Craft S.A.C.',
  	"ruc" varchar,
  	"direccion_fiscal" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "portada_garantias" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"icono" "enum_portada_garantias_icono" DEFAULT 'check' NOT NULL,
  	"titulo" varchar NOT NULL,
  	"detalle" varchar
  );
  
  CREATE TABLE "portada" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"titulo1" varchar DEFAULT 'Detalle' NOT NULL,
  	"titulo2" varchar DEFAULT 'de museo' NOT NULL,
  	"subtitulo" jsonb,
  	"texto_catalogo" varchar DEFAULT 'Ver piezas',
  	"texto_whatsapp" varchar DEFAULT 'Pedir la mía',
  	"segundos" numeric DEFAULT 5,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "portada_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"piezas_id" integer
  );
  
  CREATE TABLE "precios_escalas" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"escala" varchar NOT NULL,
  	"altura_aprox" numeric NOT NULL,
  	"precio_base" numeric NOT NULL,
  	"confirmado" boolean
  );
  
  CREATE TABLE "precios_pintado" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"nombre" varchar NOT NULL,
  	"hasta_cm" numeric NOT NULL,
  	"precio" numeric NOT NULL
  );
  
  CREATE TABLE "precios_bases" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"clave" varchar NOT NULL,
  	"nombre" varchar NOT NULL,
  	"detalle" varchar,
  	"recargo" numeric DEFAULT 0 NOT NULL
  );
  
  CREATE TABLE "precios_acabados" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"clave" varchar NOT NULL,
  	"nombre" varchar NOT NULL,
  	"detalle" varchar,
  	"factor" numeric DEFAULT 1 NOT NULL
  );
  
  CREATE TABLE "precios_extras" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"clave" varchar NOT NULL,
  	"nombre" varchar NOT NULL,
  	"precio" numeric NOT NULL
  );
  
  CREATE TABLE "precios_envios" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"clave" varchar NOT NULL,
  	"nombre" varchar NOT NULL,
  	"detalle" varchar,
  	"precio" numeric DEFAULT 0 NOT NULL
  );
  
  CREATE TABLE "precios" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"impresion_precio_por_cm3" numeric DEFAULT 2 NOT NULL,
  	"impresion_minimo" numeric DEFAULT 40 NOT NULL,
  	"modelado_minimo" numeric DEFAULT 250,
  	"factor_personaje_extra" numeric DEFAULT 0.8 NOT NULL,
  	"pieza_intercambiable" numeric DEFAULT 60 NOT NULL,
  	"margen_estimado" numeric DEFAULT 8 NOT NULL,
  	"umbral_adelanto30" numeric DEFAULT 1000 NOT NULL,
  	"nota" varchar DEFAULT 'Precios de referencia en soles. El precio final depende del modelo, el tamaño, la complejidad del pintado y la base. Te confirmamos por WhatsApp antes de empezar.',
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  CREATE TABLE "aviso" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"activo" boolean DEFAULT false,
  	"version" varchar DEFAULT 'aviso-1' NOT NULL,
  	"titulo" varchar DEFAULT 'Tenemos algo que contarte' NOT NULL,
  	"etiqueta" varchar,
  	"mensaje" varchar DEFAULT 'Escribe aqui el aviso.' NOT NULL,
  	"imagen_id" integer,
  	"boton_texto" varchar,
  	"boton_enlace" varchar,
  	"donde" "enum_aviso_donde" DEFAULT 'portada' NOT NULL,
  	"retraso_seg" numeric DEFAULT 3 NOT NULL,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "piezas_galeria" ADD CONSTRAINT "piezas_galeria_imagen_id_media_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "piezas_galeria" ADD CONSTRAINT "piezas_galeria_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."piezas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "piezas_proceso" ADD CONSTRAINT "piezas_proceso_imagen_id_media_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "piezas_proceso" ADD CONSTRAINT "piezas_proceso_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."piezas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "piezas" ADD CONSTRAINT "piezas_portada_id_media_id_fk" FOREIGN KEY ("portada_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "piezas" ADD CONSTRAINT "piezas_folder_id_payload_folders_id_fk" FOREIGN KEY ("folder_id") REFERENCES "public"."payload_folders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_piezas_v_version_galeria" ADD CONSTRAINT "_piezas_v_version_galeria_imagen_id_media_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_piezas_v_version_galeria" ADD CONSTRAINT "_piezas_v_version_galeria_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_piezas_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_piezas_v_version_proceso" ADD CONSTRAINT "_piezas_v_version_proceso_imagen_id_media_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_piezas_v_version_proceso" ADD CONSTRAINT "_piezas_v_version_proceso_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_piezas_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_piezas_v" ADD CONSTRAINT "_piezas_v_parent_id_piezas_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."piezas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_piezas_v" ADD CONSTRAINT "_piezas_v_version_portada_id_media_id_fk" FOREIGN KEY ("version_portada_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_piezas_v" ADD CONSTRAINT "_piezas_v_version_folder_id_payload_folders_id_fk" FOREIGN KEY ("version_folder_id") REFERENCES "public"."payload_folders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pedidos_items" ADD CONSTRAINT "pedidos_items_pieza_id_piezas_id_fk" FOREIGN KEY ("pieza_id") REFERENCES "public"."piezas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pedidos_items" ADD CONSTRAINT "pedidos_items_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pedidos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pedidos_pagos" ADD CONSTRAINT "pedidos_pagos_voucher_id_media_id_fk" FOREIGN KEY ("voucher_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pedidos_pagos" ADD CONSTRAINT "pedidos_pagos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pedidos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pedidos_avances" ADD CONSTRAINT "pedidos_avances_foto_id_media_id_fk" FOREIGN KEY ("foto_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pedidos_avances" ADD CONSTRAINT "pedidos_avances_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pedidos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cotizaciones_referencias" ADD CONSTRAINT "cotizaciones_referencias_imagen_id_media_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cotizaciones_referencias" ADD CONSTRAINT "cotizaciones_referencias_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."cotizaciones"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cotizaciones" ADD CONSTRAINT "cotizaciones_pieza_id_piezas_id_fk" FOREIGN KEY ("pieza_id") REFERENCES "public"."piezas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "modelos_galeria" ADD CONSTRAINT "modelos_galeria_imagen_id_media_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "modelos_galeria" ADD CONSTRAINT "modelos_galeria_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."modelos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "modelos_archivos" ADD CONSTRAINT "modelos_archivos_archivo_id_archivos_modelo_id_fk" FOREIGN KEY ("archivo_id") REFERENCES "public"."archivos_modelo"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "modelos_archivos" ADD CONSTRAINT "modelos_archivos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."modelos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "modelos" ADD CONSTRAINT "modelos_portada_id_media_id_fk" FOREIGN KEY ("portada_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "licencias" ADD CONSTRAINT "licencias_comprador_id_users_id_fk" FOREIGN KEY ("comprador_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "licencias" ADD CONSTRAINT "licencias_modelo_id_modelos_id_fk" FOREIGN KEY ("modelo_id") REFERENCES "public"."modelos"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_paginas_v" ADD CONSTRAINT "_paginas_v_parent_id_paginas_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."paginas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "media" ADD CONSTRAINT "media_folder_id_payload_folders_id_fk" FOREIGN KEY ("folder_id") REFERENCES "public"."payload_folders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "users_roles" ADD CONSTRAINT "users_roles_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "users_sessions" ADD CONSTRAINT "users_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_folders_folder_type" ADD CONSTRAINT "payload_folders_folder_type_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_folders"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_folders" ADD CONSTRAINT "payload_folders_folder_id_payload_folders_id_fk" FOREIGN KEY ("folder_id") REFERENCES "public"."payload_folders"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_piezas_fk" FOREIGN KEY ("piezas_id") REFERENCES "public"."piezas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_pedidos_fk" FOREIGN KEY ("pedidos_id") REFERENCES "public"."pedidos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_cotizaciones_fk" FOREIGN KEY ("cotizaciones_id") REFERENCES "public"."cotizaciones"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_modelos_fk" FOREIGN KEY ("modelos_id") REFERENCES "public"."modelos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_licencias_fk" FOREIGN KEY ("licencias_id") REFERENCES "public"."licencias"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_archivos_modelo_fk" FOREIGN KEY ("archivos_modelo_id") REFERENCES "public"."archivos_modelo"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_paginas_fk" FOREIGN KEY ("paginas_id") REFERENCES "public"."paginas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_intentos_fk" FOREIGN KEY ("intentos_id") REFERENCES "public"."intentos"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_payload_folders_fk" FOREIGN KEY ("payload_folders_id") REFERENCES "public"."payload_folders"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "configuracion" ADD CONSTRAINT "configuracion_logo_id_media_id_fk" FOREIGN KEY ("logo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "configuracion" ADD CONSTRAINT "configuracion_og_imagen_id_media_id_fk" FOREIGN KEY ("og_imagen_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "configuracion" ADD CONSTRAINT "configuracion_foto_taller_id_media_id_fk" FOREIGN KEY ("foto_taller_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "configuracion" ADD CONSTRAINT "configuracion_yape_q_r_id_media_id_fk" FOREIGN KEY ("yape_q_r_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "portada_garantias" ADD CONSTRAINT "portada_garantias_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."portada"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "portada_rels" ADD CONSTRAINT "portada_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."portada"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "portada_rels" ADD CONSTRAINT "portada_rels_piezas_fk" FOREIGN KEY ("piezas_id") REFERENCES "public"."piezas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "precios_escalas" ADD CONSTRAINT "precios_escalas_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."precios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "precios_pintado" ADD CONSTRAINT "precios_pintado_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."precios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "precios_bases" ADD CONSTRAINT "precios_bases_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."precios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "precios_acabados" ADD CONSTRAINT "precios_acabados_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."precios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "precios_extras" ADD CONSTRAINT "precios_extras_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."precios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "precios_envios" ADD CONSTRAINT "precios_envios_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."precios"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "aviso" ADD CONSTRAINT "aviso_imagen_id_media_id_fk" FOREIGN KEY ("imagen_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "piezas_galeria_order_idx" ON "piezas_galeria" USING btree ("_order");
  CREATE INDEX "piezas_galeria_parent_id_idx" ON "piezas_galeria" USING btree ("_parent_id");
  CREATE INDEX "piezas_galeria_imagen_idx" ON "piezas_galeria" USING btree ("imagen_id");
  CREATE INDEX "piezas_proceso_order_idx" ON "piezas_proceso" USING btree ("_order");
  CREATE INDEX "piezas_proceso_parent_id_idx" ON "piezas_proceso" USING btree ("_parent_id");
  CREATE INDEX "piezas_proceso_imagen_idx" ON "piezas_proceso" USING btree ("imagen_id");
  CREATE INDEX "piezas_obra_idx" ON "piezas" USING btree ("obra");
  CREATE INDEX "piezas_portada_idx" ON "piezas" USING btree ("portada_id");
  CREATE UNIQUE INDEX "piezas_slug_idx" ON "piezas" USING btree ("slug");
  CREATE INDEX "piezas_folder_idx" ON "piezas" USING btree ("folder_id");
  CREATE INDEX "piezas_updated_at_idx" ON "piezas" USING btree ("updated_at");
  CREATE INDEX "piezas_created_at_idx" ON "piezas" USING btree ("created_at");
  CREATE INDEX "piezas__status_idx" ON "piezas" USING btree ("_status");
  CREATE INDEX "_piezas_v_version_galeria_order_idx" ON "_piezas_v_version_galeria" USING btree ("_order");
  CREATE INDEX "_piezas_v_version_galeria_parent_id_idx" ON "_piezas_v_version_galeria" USING btree ("_parent_id");
  CREATE INDEX "_piezas_v_version_galeria_imagen_idx" ON "_piezas_v_version_galeria" USING btree ("imagen_id");
  CREATE INDEX "_piezas_v_version_proceso_order_idx" ON "_piezas_v_version_proceso" USING btree ("_order");
  CREATE INDEX "_piezas_v_version_proceso_parent_id_idx" ON "_piezas_v_version_proceso" USING btree ("_parent_id");
  CREATE INDEX "_piezas_v_version_proceso_imagen_idx" ON "_piezas_v_version_proceso" USING btree ("imagen_id");
  CREATE INDEX "_piezas_v_parent_idx" ON "_piezas_v" USING btree ("parent_id");
  CREATE INDEX "_piezas_v_version_version_obra_idx" ON "_piezas_v" USING btree ("version_obra");
  CREATE INDEX "_piezas_v_version_version_portada_idx" ON "_piezas_v" USING btree ("version_portada_id");
  CREATE INDEX "_piezas_v_version_version_slug_idx" ON "_piezas_v" USING btree ("version_slug");
  CREATE INDEX "_piezas_v_version_version_folder_idx" ON "_piezas_v" USING btree ("version_folder_id");
  CREATE INDEX "_piezas_v_version_version_updated_at_idx" ON "_piezas_v" USING btree ("version_updated_at");
  CREATE INDEX "_piezas_v_version_version_created_at_idx" ON "_piezas_v" USING btree ("version_created_at");
  CREATE INDEX "_piezas_v_version_version__status_idx" ON "_piezas_v" USING btree ("version__status");
  CREATE INDEX "_piezas_v_created_at_idx" ON "_piezas_v" USING btree ("created_at");
  CREATE INDEX "_piezas_v_updated_at_idx" ON "_piezas_v" USING btree ("updated_at");
  CREATE INDEX "_piezas_v_latest_idx" ON "_piezas_v" USING btree ("latest");
  CREATE INDEX "pedidos_items_order_idx" ON "pedidos_items" USING btree ("_order");
  CREATE INDEX "pedidos_items_parent_id_idx" ON "pedidos_items" USING btree ("_parent_id");
  CREATE INDEX "pedidos_items_pieza_idx" ON "pedidos_items" USING btree ("pieza_id");
  CREATE INDEX "pedidos_pagos_order_idx" ON "pedidos_pagos" USING btree ("_order");
  CREATE INDEX "pedidos_pagos_parent_id_idx" ON "pedidos_pagos" USING btree ("_parent_id");
  CREATE INDEX "pedidos_pagos_voucher_idx" ON "pedidos_pagos" USING btree ("voucher_id");
  CREATE INDEX "pedidos_avances_order_idx" ON "pedidos_avances" USING btree ("_order");
  CREATE INDEX "pedidos_avances_parent_id_idx" ON "pedidos_avances" USING btree ("_parent_id");
  CREATE INDEX "pedidos_avances_foto_idx" ON "pedidos_avances" USING btree ("foto_id");
  CREATE UNIQUE INDEX "pedidos_token_idx" ON "pedidos" USING btree ("token");
  CREATE INDEX "pedidos_updated_at_idx" ON "pedidos" USING btree ("updated_at");
  CREATE INDEX "pedidos_created_at_idx" ON "pedidos" USING btree ("created_at");
  CREATE INDEX "cotizaciones_referencias_order_idx" ON "cotizaciones_referencias" USING btree ("_order");
  CREATE INDEX "cotizaciones_referencias_parent_id_idx" ON "cotizaciones_referencias" USING btree ("_parent_id");
  CREATE INDEX "cotizaciones_referencias_imagen_idx" ON "cotizaciones_referencias" USING btree ("imagen_id");
  CREATE INDEX "cotizaciones_pieza_idx" ON "cotizaciones" USING btree ("pieza_id");
  CREATE INDEX "cotizaciones_updated_at_idx" ON "cotizaciones" USING btree ("updated_at");
  CREATE INDEX "cotizaciones_created_at_idx" ON "cotizaciones" USING btree ("created_at");
  CREATE INDEX "modelos_galeria_order_idx" ON "modelos_galeria" USING btree ("_order");
  CREATE INDEX "modelos_galeria_parent_id_idx" ON "modelos_galeria" USING btree ("_parent_id");
  CREATE INDEX "modelos_galeria_imagen_idx" ON "modelos_galeria" USING btree ("imagen_id");
  CREATE INDEX "modelos_archivos_order_idx" ON "modelos_archivos" USING btree ("_order");
  CREATE INDEX "modelos_archivos_parent_id_idx" ON "modelos_archivos" USING btree ("_parent_id");
  CREATE INDEX "modelos_archivos_archivo_idx" ON "modelos_archivos" USING btree ("archivo_id");
  CREATE INDEX "modelos_portada_idx" ON "modelos" USING btree ("portada_id");
  CREATE UNIQUE INDEX "modelos_slug_idx" ON "modelos" USING btree ("slug");
  CREATE INDEX "modelos_updated_at_idx" ON "modelos" USING btree ("updated_at");
  CREATE INDEX "modelos_created_at_idx" ON "modelos" USING btree ("created_at");
  CREATE INDEX "licencias_comprador_idx" ON "licencias" USING btree ("comprador_id");
  CREATE INDEX "licencias_modelo_idx" ON "licencias" USING btree ("modelo_id");
  CREATE INDEX "licencias_updated_at_idx" ON "licencias" USING btree ("updated_at");
  CREATE INDEX "licencias_created_at_idx" ON "licencias" USING btree ("created_at");
  CREATE INDEX "archivos_modelo_updated_at_idx" ON "archivos_modelo" USING btree ("updated_at");
  CREATE INDEX "archivos_modelo_created_at_idx" ON "archivos_modelo" USING btree ("created_at");
  CREATE UNIQUE INDEX "archivos_modelo_filename_idx" ON "archivos_modelo" USING btree ("filename");
  CREATE UNIQUE INDEX "paginas_slug_idx" ON "paginas" USING btree ("slug");
  CREATE INDEX "paginas_updated_at_idx" ON "paginas" USING btree ("updated_at");
  CREATE INDEX "paginas_created_at_idx" ON "paginas" USING btree ("created_at");
  CREATE INDEX "paginas__status_idx" ON "paginas" USING btree ("_status");
  CREATE INDEX "_paginas_v_parent_idx" ON "_paginas_v" USING btree ("parent_id");
  CREATE INDEX "_paginas_v_version_version_slug_idx" ON "_paginas_v" USING btree ("version_slug");
  CREATE INDEX "_paginas_v_version_version_updated_at_idx" ON "_paginas_v" USING btree ("version_updated_at");
  CREATE INDEX "_paginas_v_version_version_created_at_idx" ON "_paginas_v" USING btree ("version_created_at");
  CREATE INDEX "_paginas_v_version_version__status_idx" ON "_paginas_v" USING btree ("version__status");
  CREATE INDEX "_paginas_v_created_at_idx" ON "_paginas_v" USING btree ("created_at");
  CREATE INDEX "_paginas_v_updated_at_idx" ON "_paginas_v" USING btree ("updated_at");
  CREATE INDEX "_paginas_v_latest_idx" ON "_paginas_v" USING btree ("latest");
  CREATE INDEX "media_folder_idx" ON "media" USING btree ("folder_id");
  CREATE INDEX "media_updated_at_idx" ON "media" USING btree ("updated_at");
  CREATE INDEX "media_created_at_idx" ON "media" USING btree ("created_at");
  CREATE UNIQUE INDEX "media_filename_idx" ON "media" USING btree ("filename");
  CREATE INDEX "media_sizes_thumb_sizes_thumb_filename_idx" ON "media" USING btree ("sizes_thumb_filename");
  CREATE INDEX "media_sizes_card_sizes_card_filename_idx" ON "media" USING btree ("sizes_card_filename");
  CREATE INDEX "media_sizes_full_sizes_full_filename_idx" ON "media" USING btree ("sizes_full_filename");
  CREATE INDEX "users_roles_order_idx" ON "users_roles" USING btree ("order");
  CREATE INDEX "users_roles_parent_idx" ON "users_roles" USING btree ("parent_id");
  CREATE INDEX "users_sessions_order_idx" ON "users_sessions" USING btree ("_order");
  CREATE INDEX "users_sessions_parent_id_idx" ON "users_sessions" USING btree ("_parent_id");
  CREATE INDEX "users_updated_at_idx" ON "users" USING btree ("updated_at");
  CREATE INDEX "users_created_at_idx" ON "users" USING btree ("created_at");
  CREATE UNIQUE INDEX "users_email_idx" ON "users" USING btree ("email");
  CREATE INDEX "intentos_clave_idx" ON "intentos" USING btree ("clave");
  CREATE INDEX "intentos_updated_at_idx" ON "intentos" USING btree ("updated_at");
  CREATE INDEX "intentos_created_at_idx" ON "intentos" USING btree ("created_at");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "payload_kv" USING btree ("key");
  CREATE INDEX "payload_folders_folder_type_order_idx" ON "payload_folders_folder_type" USING btree ("order");
  CREATE INDEX "payload_folders_folder_type_parent_idx" ON "payload_folders_folder_type" USING btree ("parent_id");
  CREATE INDEX "payload_folders_name_idx" ON "payload_folders" USING btree ("name");
  CREATE INDEX "payload_folders_folder_idx" ON "payload_folders" USING btree ("folder_id");
  CREATE INDEX "payload_folders_updated_at_idx" ON "payload_folders" USING btree ("updated_at");
  CREATE INDEX "payload_folders_created_at_idx" ON "payload_folders" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_piezas_id_idx" ON "payload_locked_documents_rels" USING btree ("piezas_id");
  CREATE INDEX "payload_locked_documents_rels_pedidos_id_idx" ON "payload_locked_documents_rels" USING btree ("pedidos_id");
  CREATE INDEX "payload_locked_documents_rels_cotizaciones_id_idx" ON "payload_locked_documents_rels" USING btree ("cotizaciones_id");
  CREATE INDEX "payload_locked_documents_rels_modelos_id_idx" ON "payload_locked_documents_rels" USING btree ("modelos_id");
  CREATE INDEX "payload_locked_documents_rels_licencias_id_idx" ON "payload_locked_documents_rels" USING btree ("licencias_id");
  CREATE INDEX "payload_locked_documents_rels_archivos_modelo_id_idx" ON "payload_locked_documents_rels" USING btree ("archivos_modelo_id");
  CREATE INDEX "payload_locked_documents_rels_paginas_id_idx" ON "payload_locked_documents_rels" USING btree ("paginas_id");
  CREATE INDEX "payload_locked_documents_rels_media_id_idx" ON "payload_locked_documents_rels" USING btree ("media_id");
  CREATE INDEX "payload_locked_documents_rels_users_id_idx" ON "payload_locked_documents_rels" USING btree ("users_id");
  CREATE INDEX "payload_locked_documents_rels_intentos_id_idx" ON "payload_locked_documents_rels" USING btree ("intentos_id");
  CREATE INDEX "payload_locked_documents_rels_payload_folders_id_idx" ON "payload_locked_documents_rels" USING btree ("payload_folders_id");
  CREATE INDEX "payload_preferences_key_idx" ON "payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_users_id_idx" ON "payload_preferences_rels" USING btree ("users_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "payload_migrations" USING btree ("created_at");
  CREATE INDEX "configuracion_logo_idx" ON "configuracion" USING btree ("logo_id");
  CREATE INDEX "configuracion_og_imagen_idx" ON "configuracion" USING btree ("og_imagen_id");
  CREATE INDEX "configuracion_foto_taller_idx" ON "configuracion" USING btree ("foto_taller_id");
  CREATE INDEX "configuracion_yape_q_r_idx" ON "configuracion" USING btree ("yape_q_r_id");
  CREATE INDEX "portada_garantias_order_idx" ON "portada_garantias" USING btree ("_order");
  CREATE INDEX "portada_garantias_parent_id_idx" ON "portada_garantias" USING btree ("_parent_id");
  CREATE INDEX "portada_rels_order_idx" ON "portada_rels" USING btree ("order");
  CREATE INDEX "portada_rels_parent_idx" ON "portada_rels" USING btree ("parent_id");
  CREATE INDEX "portada_rels_path_idx" ON "portada_rels" USING btree ("path");
  CREATE INDEX "portada_rels_piezas_id_idx" ON "portada_rels" USING btree ("piezas_id");
  CREATE INDEX "precios_escalas_order_idx" ON "precios_escalas" USING btree ("_order");
  CREATE INDEX "precios_escalas_parent_id_idx" ON "precios_escalas" USING btree ("_parent_id");
  CREATE INDEX "precios_pintado_order_idx" ON "precios_pintado" USING btree ("_order");
  CREATE INDEX "precios_pintado_parent_id_idx" ON "precios_pintado" USING btree ("_parent_id");
  CREATE INDEX "precios_bases_order_idx" ON "precios_bases" USING btree ("_order");
  CREATE INDEX "precios_bases_parent_id_idx" ON "precios_bases" USING btree ("_parent_id");
  CREATE INDEX "precios_acabados_order_idx" ON "precios_acabados" USING btree ("_order");
  CREATE INDEX "precios_acabados_parent_id_idx" ON "precios_acabados" USING btree ("_parent_id");
  CREATE INDEX "precios_extras_order_idx" ON "precios_extras" USING btree ("_order");
  CREATE INDEX "precios_extras_parent_id_idx" ON "precios_extras" USING btree ("_parent_id");
  CREATE INDEX "precios_envios_order_idx" ON "precios_envios" USING btree ("_order");
  CREATE INDEX "precios_envios_parent_id_idx" ON "precios_envios" USING btree ("_parent_id");
  CREATE INDEX "aviso_imagen_idx" ON "aviso" USING btree ("imagen_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "piezas_galeria" CASCADE;
  DROP TABLE "piezas_proceso" CASCADE;
  DROP TABLE "piezas" CASCADE;
  DROP TABLE "_piezas_v_version_galeria" CASCADE;
  DROP TABLE "_piezas_v_version_proceso" CASCADE;
  DROP TABLE "_piezas_v" CASCADE;
  DROP TABLE "pedidos_items" CASCADE;
  DROP TABLE "pedidos_pagos" CASCADE;
  DROP TABLE "pedidos_avances" CASCADE;
  DROP TABLE "pedidos" CASCADE;
  DROP TABLE "cotizaciones_referencias" CASCADE;
  DROP TABLE "cotizaciones" CASCADE;
  DROP TABLE "modelos_galeria" CASCADE;
  DROP TABLE "modelos_archivos" CASCADE;
  DROP TABLE "modelos" CASCADE;
  DROP TABLE "licencias" CASCADE;
  DROP TABLE "archivos_modelo" CASCADE;
  DROP TABLE "paginas" CASCADE;
  DROP TABLE "_paginas_v" CASCADE;
  DROP TABLE "media" CASCADE;
  DROP TABLE "users_roles" CASCADE;
  DROP TABLE "users_sessions" CASCADE;
  DROP TABLE "users" CASCADE;
  DROP TABLE "intentos" CASCADE;
  DROP TABLE "payload_kv" CASCADE;
  DROP TABLE "payload_folders_folder_type" CASCADE;
  DROP TABLE "payload_folders" CASCADE;
  DROP TABLE "payload_locked_documents" CASCADE;
  DROP TABLE "payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload_preferences" CASCADE;
  DROP TABLE "payload_preferences_rels" CASCADE;
  DROP TABLE "payload_migrations" CASCADE;
  DROP TABLE "configuracion" CASCADE;
  DROP TABLE "portada_garantias" CASCADE;
  DROP TABLE "portada" CASCADE;
  DROP TABLE "portada_rels" CASCADE;
  DROP TABLE "precios_escalas" CASCADE;
  DROP TABLE "precios_pintado" CASCADE;
  DROP TABLE "precios_bases" CASCADE;
  DROP TABLE "precios_acabados" CASCADE;
  DROP TABLE "precios_extras" CASCADE;
  DROP TABLE "precios_envios" CASCADE;
  DROP TABLE "precios" CASCADE;
  DROP TABLE "aviso" CASCADE;
  DROP TYPE "public"."enum_piezas_proceso_etapa";
  DROP TYPE "public"."enum_piezas_tipo";
  DROP TYPE "public"."enum_piezas_escala";
  DROP TYPE "public"."enum_piezas_modo_venta";
  DROP TYPE "public"."enum_piezas_status";
  DROP TYPE "public"."enum__piezas_v_version_proceso_etapa";
  DROP TYPE "public"."enum__piezas_v_version_tipo";
  DROP TYPE "public"."enum__piezas_v_version_escala";
  DROP TYPE "public"."enum__piezas_v_version_modo_venta";
  DROP TYPE "public"."enum__piezas_v_version_status";
  DROP TYPE "public"."enum_pedidos_pagos_concepto";
  DROP TYPE "public"."enum_pedidos_pagos_metodo";
  DROP TYPE "public"."enum_pedidos_avances_etapa";
  DROP TYPE "public"."enum_pedidos_estado";
  DROP TYPE "public"."enum_pedidos_comprobante";
  DROP TYPE "public"."enum_pedidos_entrega";
  DROP TYPE "public"."enum_pedidos_adelanto_pct";
  DROP TYPE "public"."enum_cotizaciones_estado";
  DROP TYPE "public"."enum_cotizaciones_servicio";
  DROP TYPE "public"."enum_cotizaciones_escala";
  DROP TYPE "public"."enum_modelos_licencia";
  DROP TYPE "public"."enum_paginas_status";
  DROP TYPE "public"."enum__paginas_v_version_status";
  DROP TYPE "public"."enum_users_roles";
  DROP TYPE "public"."enum_payload_folders_folder_type";
  DROP TYPE "public"."enum_portada_garantias_icono";
  DROP TYPE "public"."enum_aviso_donde";`)
}
