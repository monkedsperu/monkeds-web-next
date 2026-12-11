import * as migration_20261202_205448_inicial from './20261202_205448_inicial';
import * as migration_20261203_210314_presupuestos from './20261203_210314_presupuestos';
import * as migration_20261203_214610_ficha_presupuesto from './20261203_214610_ficha_presupuesto';
import * as migration_20261204_022744_menu_configurable from './20261204_022744_menu_configurable';
import * as migration_20261204_025548_entrega_y_destacado from './20261204_025548_entrega_y_destacado';
import * as migration_20261204_032458_aviso_coleccion from './20261204_032458_aviso_coleccion';
import * as migration_20261204_032511_aviso_sin_version from './20261204_032511_aviso_sin_version';
import * as migration_20261204_155904_pedido_enlaces_y_etapas from './20261204_155904_pedido_enlaces_y_etapas';
import * as migration_20261204_165648_calculador_escalas from './20261204_165648_calculador_escalas';
import * as migration_20261204_174416_ajuste_y_pedido_desde_presupuesto from './20261204_174416_ajuste_y_pedido_desde_presupuesto';
import * as migration_20261204_180152_renombrar_solicitudes from './20261204_180152_renombrar_solicitudes';
import * as migration_20261204_180741_cotizacion_oficial from './20261204_180741_cotizacion_oficial';
import * as migration_20261204_180756_pedido_sin_presupuesto from './20261204_180756_pedido_sin_presupuesto';
import * as migration_20261204_195338_estimado_de_la_web from './20261204_195338_estimado_de_la_web';
import * as migration_20261204_200126_etiquetas from './20261204_200126_etiquetas';
import * as migration_20261204_203000_rotulo_con_fecha from './20261204_203000_rotulo_con_fecha';
import * as migration_20261204_234455_entrega_del_pedido from './20261204_234455_entrega_del_pedido';
import * as migration_20261205_030605_eleccion_de_la_web from './20261205_030605_eleccion_de_la_web';
import * as migration_20261205_030615_sin_estimado_stl from './20261205_030615_sin_estimado_stl';
import * as migration_20261205_032514_titulo_opcional from './20261205_032514_titulo_opcional';
import * as migration_20261205_041500_incluye_por_defecto from './20261205_041500_incluye_por_defecto';
import * as migration_20261205_043919_cuando_aplica_columna from './20261205_043919_cuando_aplica_columna';
import * as migration_20261205_045004_porcentajes_servicio from './20261205_045004_porcentajes_servicio';
import * as migration_20261205_051436_nota_cotizacion from './20261205_051436_nota_cotizacion';
import * as migration_20261205_060000_cuando_aplica from './20261205_060000_cuando_aplica';
import * as migration_20261206_225448_oferta_modelos from './20261206_225448_oferta_modelos';
import * as migration_20261207_033356_correcciones_auditoria from './20261207_033356_correcciones_auditoria';
import * as migration_20261207_173820_correcciones_negocio from './20261207_173820_correcciones_negocio';
import * as migration_20261210_192757_motivo_de_la_perdida from './20261210_192757_motivo_de_la_perdida';
import * as migration_20261210_192809_fuera_las_carpetas from './20261210_192809_fuera_las_carpetas';
import * as migration_20261211_003416_lista_de_espera_y_tiradas from './20261211_003416_lista_de_espera_y_tiradas';
import * as migration_20261211_005939_el_stl_no_es_obligatorio from './20261211_005939_el_stl_no_es_obligatorio';

export const migrations = [
  {
    up: migration_20261202_205448_inicial.up,
    down: migration_20261202_205448_inicial.down,
    name: '20261202_205448_inicial',
  },
  {
    up: migration_20261203_210314_presupuestos.up,
    down: migration_20261203_210314_presupuestos.down,
    name: '20261203_210314_presupuestos',
  },
  {
    up: migration_20261203_214610_ficha_presupuesto.up,
    down: migration_20261203_214610_ficha_presupuesto.down,
    name: '20261203_214610_ficha_presupuesto',
  },
  {
    up: migration_20261204_022744_menu_configurable.up,
    down: migration_20261204_022744_menu_configurable.down,
    name: '20261204_022744_menu_configurable',
  },
  {
    up: migration_20261204_025548_entrega_y_destacado.up,
    down: migration_20261204_025548_entrega_y_destacado.down,
    name: '20261204_025548_entrega_y_destacado',
  },
  {
    up: migration_20261204_032458_aviso_coleccion.up,
    down: migration_20261204_032458_aviso_coleccion.down,
    name: '20261204_032458_aviso_coleccion',
  },
  {
    up: migration_20261204_032511_aviso_sin_version.up,
    down: migration_20261204_032511_aviso_sin_version.down,
    name: '20261204_032511_aviso_sin_version',
  },
  {
    up: migration_20261204_155904_pedido_enlaces_y_etapas.up,
    down: migration_20261204_155904_pedido_enlaces_y_etapas.down,
    name: '20261204_155904_pedido_enlaces_y_etapas',
  },
  {
    up: migration_20261204_165648_calculador_escalas.up,
    down: migration_20261204_165648_calculador_escalas.down,
    name: '20261204_165648_calculador_escalas',
  },
  {
    up: migration_20261204_174416_ajuste_y_pedido_desde_presupuesto.up,
    down: migration_20261204_174416_ajuste_y_pedido_desde_presupuesto.down,
    name: '20261204_174416_ajuste_y_pedido_desde_presupuesto',
  },
  {
    up: migration_20261204_180152_renombrar_solicitudes.up,
    down: migration_20261204_180152_renombrar_solicitudes.down,
    name: '20261204_180152_renombrar_solicitudes',
  },
  {
    up: migration_20261204_180741_cotizacion_oficial.up,
    down: migration_20261204_180741_cotizacion_oficial.down,
    name: '20261204_180741_cotizacion_oficial',
  },
  {
    up: migration_20261204_180756_pedido_sin_presupuesto.up,
    down: migration_20261204_180756_pedido_sin_presupuesto.down,
    name: '20261204_180756_pedido_sin_presupuesto',
  },
  {
    up: migration_20261204_195338_estimado_de_la_web.up,
    down: migration_20261204_195338_estimado_de_la_web.down,
    name: '20261204_195338_estimado_de_la_web',
  },
  {
    up: migration_20261204_200126_etiquetas.up,
    down: migration_20261204_200126_etiquetas.down,
    name: '20261204_200126_etiquetas',
  },
  {
    up: migration_20261204_203000_rotulo_con_fecha.up,
    down: migration_20261204_203000_rotulo_con_fecha.down,
    name: '20261204_203000_rotulo_con_fecha',
  },
  {
    up: migration_20261204_234455_entrega_del_pedido.up,
    down: migration_20261204_234455_entrega_del_pedido.down,
    name: '20261204_234455_entrega_del_pedido',
  },
  {
    up: migration_20261205_030605_eleccion_de_la_web.up,
    down: migration_20261205_030605_eleccion_de_la_web.down,
    name: '20261205_030605_eleccion_de_la_web',
  },
  {
    up: migration_20261205_030615_sin_estimado_stl.up,
    down: migration_20261205_030615_sin_estimado_stl.down,
    name: '20261205_030615_sin_estimado_stl',
  },
  {
    up: migration_20261205_032514_titulo_opcional.up,
    down: migration_20261205_032514_titulo_opcional.down,
    name: '20261205_032514_titulo_opcional',
  },
  {
    up: migration_20261205_041500_incluye_por_defecto.up,
    down: migration_20261205_041500_incluye_por_defecto.down,
    name: '20261205_041500_incluye_por_defecto',
  },
  {
    up: migration_20261205_043919_cuando_aplica_columna.up,
    down: migration_20261205_043919_cuando_aplica_columna.down,
    name: '20261205_043919_cuando_aplica_columna',
  },
  {
    up: migration_20261205_045004_porcentajes_servicio.up,
    down: migration_20261205_045004_porcentajes_servicio.down,
    name: '20261205_045004_porcentajes_servicio',
  },
  {
    up: migration_20261205_051436_nota_cotizacion.up,
    down: migration_20261205_051436_nota_cotizacion.down,
    name: '20261205_051436_nota_cotizacion',
  },
  {
    up: migration_20261205_060000_cuando_aplica.up,
    down: migration_20261205_060000_cuando_aplica.down,
    name: '20261205_060000_cuando_aplica',
  },
  {
    up: migration_20261206_225448_oferta_modelos.up,
    down: migration_20261206_225448_oferta_modelos.down,
    name: '20261206_225448_oferta_modelos',
  },
  {
    up: migration_20261207_033356_correcciones_auditoria.up,
    down: migration_20261207_033356_correcciones_auditoria.down,
    name: '20261207_033356_correcciones_auditoria',
  },
  {
    up: migration_20261207_173820_correcciones_negocio.up,
    down: migration_20261207_173820_correcciones_negocio.down,
    name: '20261207_173820_correcciones_negocio',
  },
  {
    up: migration_20261210_192757_motivo_de_la_perdida.up,
    down: migration_20261210_192757_motivo_de_la_perdida.down,
    name: '20261210_192757_motivo_de_la_perdida',
  },
  {
    up: migration_20261210_192809_fuera_las_carpetas.up,
    down: migration_20261210_192809_fuera_las_carpetas.down,
    name: '20261210_192809_fuera_las_carpetas',
  },
  {
    up: migration_20261211_003416_lista_de_espera_y_tiradas.up,
    down: migration_20261211_003416_lista_de_espera_y_tiradas.down,
    name: '20261211_003416_lista_de_espera_y_tiradas',
  },
  {
    up: migration_20261211_005939_el_stl_no_es_obligatorio.up,
    down: migration_20261211_005939_el_stl_no_es_obligatorio.down,
    name: '20261211_005939_el_stl_no_es_obligatorio'
  },
];
