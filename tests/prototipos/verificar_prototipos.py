"""Pruebas de humo de los prototipos v2 con Playwright (Chromium, sin interfaz).

Requisitos (una vez):
    pip install playwright
    playwright install chromium

Uso (desde la raíz del proyecto):
    python tests/prototipos/verificar_prototipos.py

Levanta su propio servidor estático de prototipos-v2/ en un puerto libre y lo cierra
al terminar. Con BASE_URL se usa un servidor ya levantado. CAPTURAS cambia la carpeta
de salida de las imágenes. Sale con código 1 si alguna verificación falla.
"""
import functools
import http.server
import os
import re
import sys
import threading
from decimal import ROUND_HALF_UP, Decimal
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from playwright.sync_api import sync_playwright

RAIZ = Path(__file__).resolve().parents[2]
PROTOTIPOS = RAIZ / "prototipos-v2"
CAPTURAS = Path(os.environ.get("CAPTURAS", Path(__file__).parent / "capturas"))


class _Silencioso(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


class _Servidor(http.server.ThreadingHTTPServer):
    request_queue_size = 128  # con 5, el valor de Python, Windows rechaza conexiones cuando una pantalla pide muchos archivos a la vez


def levantar_servidor():
    """Servidor estático en un hilo; puerto 0 = el sistema elige uno libre."""
    handler = functools.partial(_Silencioso, directory=str(PROTOTIPOS))
    servidor = _Servidor(("127.0.0.1", 0), handler)
    threading.Thread(target=servidor.serve_forever, daemon=True).start()
    return servidor, f"http://127.0.0.1:{servidor.server_address[1]}"


def aviso_libre(page) -> bool:
    """El aviso de resultado va abajo y al centro, no tapa ningún control y se va solo (docs/04, regla 9)."""
    return page.evaluate("""() => {
      const h = document.querySelector('.hecho[role="status"]:not([hidden])'), a = h.getBoundingClientRect();
      const libre = (e) => { const r = e.getBoundingClientRect(); return !r.width || e.closest('.hecho') || r.right <= a.left || r.left >= a.right || r.bottom <= a.top || r.top >= a.bottom; };
      return getComputedStyle(h).animationName === 'aviso-sale' && Math.abs(a.left + a.width / 2 - 720) < 1 && a.bottom <= 881 && [...document.querySelectorAll('.screen :is(button, a, input, select)')].every(libre); }""")


def carpeta(archivo: str) -> str:
    """Las pantallas web-* van en web/; las de la app y la caja (app-* y pos-*), en app/."""
    return "web" if archivo.startswith("web-") else "app"


def fuera_de_lugar() -> list[str]:
    """Archivos que no siguen el orden de prototipos-v2/README.md."""
    fallas = []
    for ruta in sorted(p for p in PROTOTIPOS.rglob("*") if p.is_file()):
        relativa = ruta.relative_to(PROTOTIPOS).as_posix()
        if relativa == "README.md":
            continue
        if ruta.suffix == ".html":
            if not ruta.name.startswith(("web-", "app-", "pos-")):
                fallas.append(f"{relativa}: el nombre debe empezar con web-, app- o pos-")
            elif relativa != f"{carpeta(ruta.name)}/{ruta.name}":
                fallas.append(f"{relativa}: va en prototipos-v2/{carpeta(ruta.name)}/")
        elif relativa.split("/")[0] not in ("web", "app", "compartido"):
            fallas.append(f"{relativa}: va en web/, app/ o compartido/")
    return fallas

PANTALLAS = {
    "web-garantias.html": (1440, 900),
    "web-servicio.html": (1440, 900),
    "app-pin.html": (412, 915),
    "app-proyecciones.html": (412, 915),
}

# web-campanas.html (MKT-01) es una sola pantalla con varias vistas elegidas con ?vista=
VISTAS_CAMPANAS = (
    "lista", "lista-supervisor", "lista-sin-resultados", "lista-vacia", "lista-error",
    "nueva", "nueva-errores", "editar", "editar-conflicto",
    "detalle", "detalle-supervisor", "detalle-borrador", "detalle-pausada", "detalle-cerrada",
    "detalle-avisos", "detalle-pausar", "detalle-cerrar", "detalle-eliminar",
)
# web-garantias.html (CU-05 y CU-06): pestañas, filtros, ficha y reclamo en una pantalla
GARANTIAS_WEB = [
    "clientes", "por-vencer", "en-reclamo", "vencida", "anulada", "historial", "buscar-telefono", "sin-resultados", "solo-ver", "error",
    "proveedores", "proveedores-en-stock", "reparaciones",
    "reclamo", "reclamo-falta", "reclamo-cubierto", "reclamo-mal-uso", "reclamo-vencida", "reclamo-listo",
]
PANTALLAS.update({f"web-garantias.html?vista={v}": (1440, 900) for v in GARANTIAS_WEB})
# web-servicio.html (CU-14 y CU-06): tablero, recibir un equipo y un paso por estado de la orden
SERVICIO_WEB = [
    "tablero", "mis-ordenes", "atrasadas", "buscar", "sin-resultados", "error",
    "recibir", "recibir-falta", "recibir-cubierto", "recibir-vencida", "recibir-ajeno", "recibir-listo",
    "recibido", "diagnostico", "diagnostico-proveedor", "presupuesto", "presupuesto-falta", "respuesta", "respuesta-firma", "respuesta-no",
    "reparacion", "falta-repuesto", "en-proveedor", "proveedor-cambio", "entregar", "entregar-cobrar",
]
PANTALLAS.update({f"web-servicio.html?vista={v}": (1440, 900) for v in SERVICIO_WEB})
# Compras (RF-PUR-01 a 08): lista, compra nueva y proveedores en la web; recibir una compra en la app (CU-04)
COMPRAS_WEB = [
    "compras", "por-aprobar", "por-aprobar-propia", "por-aprobar-limite", "no-aprobar", "no-aprobar-falta", "atrasadas", "parcial",
    "sobra", "sobra-propia",
    "factura", "factura-falta", "factura-distinta", "pagar", "anular", "sin-resultados", "vacio", "error", "nueva", "nueva-falta",
    "nueva-llena", "nueva-enviada", "proveedores", "proveedor-nuevo", "proveedor-falta",
]
PANTALLAS.update({f"web-compras.html?vista={v}": (1440, 900) for v in COMPRAS_WEB})
RECEPCION_APP = [
    "compras", "nada-llega", "compra", "escanear", "escanear-varios", "repetido", "ya-en-stock", "no-es-imei", "de-mas", "escribir",
    "escribir-mal", "danado", "danado-falta", "contar", "sin-internet", "revisar", "revisar-completo", "listo", "listo-falta",
    "listo-sin-internet",
]
PANTALLAS.update({f"app-recepcion.html?vista={v}": (412, 915) for v in RECEPCION_APP})
# pos-caja.html (CU-10, RF-POS-02): abrir, sacar o poner dinero y cerrar
CAJA_POS = [
    "cerrada", "abrir-firma", "abrir-contar", "abrir-no-cuadra", "abrir-vacia", "mi-caja", "sacar", "sacar-falta", "sacar-firma",
    "poner", "venta-sin-terminar", "cerrar", "cerrar-contado", "cerrar-falta", "cerrar-cuadra", "cerrar-no-cuadra",
    "cerrar-motivo-falta", "cerrar-sobra", "cerrar-corregir", "cerrar-corregido", "dejar-otro", "dejar-nada", "cerrar-firma",
    "cerrar-pin-mal", "cerrar-listo", "sin-internet", "sin-internet-listo", "quedo-abierta",
    "adelanto", "adelanto-firma", "adelanto-pin-mal", "adelanto-entregado", "adelanto-no-alcanza", "adelanto-es-mio",
    "adelanto-sin-internet",
]
PANTALLAS.update({f"pos-caja.html?vista={v}": (1280, 800) for v in CAJA_POS})
# pos-devolucion.html (RF-POS-09 y 10): devolver el dinero, cambiar por otro producto y anular
DEVOLUCION_POS = [
    "buscar", "buscar-dni", "buscar-nada", "venta", "imei", "imei-otro", "elegido", "falta", "dinero", "cantidad", "dos-productos",
    "sin-efectivo", "por-transferencia", "firma", "firma-mal", "firma-gerente", "tarjeta", "tarjeta-no-paso", "yape", "listo", "listo-tarjeta",
    "cambiar", "cambiar-buscar", "cambiar-igual", "cambiar-paga", "cambiar-falta", "cambiar-devuelve", "cambiar-vendedor", "cambiar-listo",
    "anular", "anular-falta", "anular-sin-efectivo", "anular-listo", "ya-devuelto", "fuera-de-plazo", "otra-tienda", "ya-anulada", "sin-internet",
]
PANTALLAS.update({f"pos-devolucion.html?vista={v}": (1280, 800) for v in DEVOLUCION_POS})
# Cobro de una separación (CU-23), en la tablet de la caja
SEPARACION_POS = [
    "lista", "lista-otras", "lista-confirmar", "lista-vencidas", "buscar", "buscar-nada", "vacio", "equipo", "equipo-otro",
    "vence-hoy", "cobrar", "escanear-caja", "efectivo-otro", "tarjeta", "yape", "transferencia", "una-parte", "una-parte-falta",
    "dos-medios", "agregar", "agregar-falta", "agregado", "agregado-aparte", "vendedor", "vendedor-mal", "listo", "listo-tarjeta",
    "listo-aparte", "listo-factura", "ya-no", "ya-no-mal", "ya-no-favor", "devolver", "cancelada", "cancelada-favor", "vencida",
    "otra-tienda", "otra-tienda-hay", "entregar-igual", "traslado", "traslado-cancelado", "traslado-otra-vez", "traslado-sin-otro", "por-confirmar", "ya-entregada", "sin-internet", "sin-internet-cobrar", "sin-internet-listo",
]
PANTALLAS.update({f"pos-cobro-separacion.html?vista={v}": (1280, 800) for v in SEPARACION_POS})
# Marcar entrada y salida en el dispositivo maestro (RF-ASI-02 y 03): la misma pantalla en tablet y en el celular de la tienda
MARCAR = [
    "inicio", "quien", "quien-tarde", "otros", "fotocheck", "fotocheck-no", "pin", "pin-mal", "bloqueado", "sin-pin", "entrada",
    "entrada-tarde", "entrada-ayer", "entrada-descanso", "entrada-otra-tienda", "repetida", "pregunta", "salida", "salida-antes",
    "salida-de-mas", "sin-internet", "sin-internet-marcada", "sin-internet-tope",
]
PANTALLAS.update({f"pos-marcar.html?vista={v}": (1280, 800) for v in MARCAR})
PANTALLAS.update({f"app-marcar.html?vista={v}": (412, 915) for v in MARCAR})
# Mi asistencia (RF-ASI-09), en el celular de cada persona
MI_ASISTENCIA_APP = [
    "hoy", "hoy-antes", "hoy-tarde", "hoy-sin-marca", "hoy-equipo-sin-internet", "hoy-salio", "hoy-descansa", "hoy-vacaciones", "todo-bien",
    "mes-anterior", "dia-normal", "dia-tarde", "dia-perdonado", "dia-perdonado-todo", "dia-sin-salida", "dia-sin-marcas", "dia-corregido",
    "dia-extra-espera", "dia-extra-si", "dia-extra-no", "dia-libre-trabajado", "dia-falta", "dia-falta-perdonada", "dia-permiso",
    "dia-permiso-sin-pago", "dia-medico", "dia-que-viene", "dia-libre", "jefa", "sin-internet", "no-marca", "error",
]
PANTALLAS.update({f"app-mi-asistencia.html?vista={v}": (412, 915) for v in MI_ASISTENCIA_APP})
# Cobro de una reparación (RF-SRV-07, CU-14), en la tablet de la caja
REPARACION_POS = [
    "lista", "lista-taller", "buscar", "buscar-nada", "vacio", "cobrar", "efectivo-otro", "tarjeta", "yape",
    "transferencia", "una-parte", "una-parte-falta", "dos-medios", "dni", "dni-cobrar", "factura", "factura-mal",
    "factura-nueva", "factura-nueva-falta", "factura-cobrar", "agregar", "agregar-falta", "agregado", "vendedor",
    "vendedor-falta", "vendedor-mal", "listo", "listo-solo", "listo-producto", "listo-factura", "falta-traer",
    "en-reparacion", "espera-respuesta", "en-garantia", "ya-cobrada", "sin-internet", "sin-internet-cobrar",
    "sin-internet-listo",
]
PANTALLAS.update({f"pos-cobro-reparacion.html?vista={v}": (1280, 800) for v in REPARACION_POS})
# Ventas sin internet que chocan al enviarse (CU-02 y CU-12), en la tablet de la caja
POR_REVISAR_POS = [
    "enviando", "enviadas", "enviadas-revisar", "lista", "lista-gerencia", "lista-resueltas", "vacio", "sin-internet",
    "pin", "pin-mal", "mismo-imei", "imei-corregir", "imei-del-otro", "imei-listo", "cobro-doble", "doble-anular",
    "doble-devolver", "doble-listo", "tarjeta-devolver", "vendio-de-mas", "contar", "contar-falta", "contar-listo", "separado",
    "separado-guardado", "separado-lejos", "separado-traslado", "separado-devolver", "separado-devuelto", "vendedor", "terminado",
]
PANTALLAS.update({f"pos-por-revisar.html?vista={v}": (1280, 800) for v in POR_REVISAR_POS})
PERSONAL = [
    "colaboradores", "solo-comision", "cambio-programado", "sin-sueldo", "no-puede-vender",
    "ya-no-trabaja", "una-tienda", "recursos-humanos", "gerente", "historial",
    "sin-resultados", "vacio", "error", "cambiar", "cambiar-sueldo",
    "sueldo-fijo", "sueldo-comision", "vende-poco", "sueldo-falta", "mes-pagado",
    "guardado", "datos-recursos-humanos", "nuevo", "nuevo-falta", "nuevo-lleno",
    "nuevo-guardado", "salida", "salida-falta",
]
PANTALLAS.update({f"web-personal.html?vista={v}": (1440, 900) for v in PERSONAL})
# Panel de marketing (CU-22): el completo y la primera versión del piloto
PANEL_MARKETING = [
    "resultados", "siete-dias", "este-mes", "por-canal", "por-sucursal", "filtrar", "filtrar-mal", "febrero", "una-sucursal",
    "detalle", "detalle-campana", "detalle-falta-gasto", "detalle-sin-campana", "envios", "envio", "envio-anuncios", "detalle-canal", "detalle-sucursal",
    "anotar-gasto", "anotar-gasto-otras-fechas", "anotar-gasto-falta", "anotar-gasto-repetido", "gasto-anotado", "corregir-gasto",
    "gerente", "sin-personas", "vacio", "error", "primera-version", "primera-version-sucursal", "primera-version-canal",
]
PANTALLAS.update({f"web-panel-marketing.html?vista={v}": (1440, 900) for v in PANEL_MARKETING})
# Contactos y grupos (CU-24): personas, su ficha, grupos y lo que se les envía
CONTACTOS_WEB = [
    "personas", "frecuentes", "filtrar", "filtradas", "sin-resultados", "vacio", "error", "persona", "persona-nueva", "persona-no-recogio", "persona-no-acepta",
    "dejar-de-escribir", "corregir", "corregir-falta", "borrar-datos", "borrar-datos-falta", "grupos", "grupos-vacio", "grupo", "grupo-lista",
    "grupo-sin-usar", "eliminar-grupo", "grupo-nuevo", "grupo-nuevo-ejemplo", "grupo-nuevo-condiciones", "grupo-nuevo-falta", "grupo-nuevo-nadie", "grupo-nuevo-lista", "grupo-editar", "enviar-lista", "enviar",
    "enviar-falta", "enviado", "enviar-no-aprobado", "anuncios", "anuncios-falta", "anuncios-pocas", "anuncios-activos", "detener-anuncios",
    "solo-mirar", "solo-mirar-grupo",
]
PANTALLAS.update({f"web-contactos-segmentos.html?vista={v}": (1440, 900) for v in CONTACTOS_WEB})
# Comisiones y reglas (CU-18, RF-REM-04 a 07 y 12), la app de cada vendedor (RF-REM-11) y Finanzas (RF-FIN-01 a 03)
COMISIONES_WEB = [
    "comisiones", "llego-a-la-meta", "sin-meta", "tecnico", "una-tienda", "mes-anterior", "supervisor", "recursos-humanos", "gerente",
    "vacio", "error", "mas-ventas", "solo-por-confirmar", "solo-devoluciones", "venta", "venta-devuelta", "venta-sin-internet",
    "venta-al-credito", "venta-con-descuento", "arreglo-en-garantia", "metas", "metas-mas", "metas-supervisor", "metas-mal", "metas-guardadas", "reglas", "reglas-cambiadas", "reglas-ganancia", "reglas-falta", "reglas-agregar",
    "reglas-agregar-falta", "reglas-guardar", "reglas-guardar-fecha-mal", "reglas-guardadas", "reglas-anteriores", "reglas-solo-mirar",
]
PANTALLAS.update({f"web-comisiones.html?vista={v}": (1440, 900) for v in COMISIONES_WEB})
COMISIONES_APP = [
    "julio", "llego-a-la-meta", "sin-meta", "tecnico", "mes-anterior", "sin-ventas", "sin-internet", "devoluciones", "por-confirmar",
    "venta", "venta-por-confirmar", "venta-devuelta", "venta-al-credito",
]
PANTALLAS.update({f"app-comisiones.html?vista={v}": (412, 915) for v in COMISIONES_APP})
FINANZAS_WEB = [
    "debemos", "pagada-en-parte", "una-tienda", "pagado", "pago-deshecho", "otro-monto", "pago-de-mas", "pago-fecha-mal",
    "pago-en-parte-guardado", "todo-pagado", "nos-deben", "nos-deben-a-tiempo", "cobrado", "todo-cobrado", "entro-y-salio",
    "flujo-de-una-tienda", "mes-anterior", "movimientos", "mes-sin-datos", "gasto", "gasto-por-pagar", "gasto-falta",
    "gasto-guardado", "archivo", "archivo-nada", "archivo-listo", "error", "solo-mirar",
]
PANTALLAS.update({f"web-finanzas.html?vista={v}": (1440, 900) for v in FINANZAS_WEB})
# Pago de sueldos (CU-16, RF-REM-08 a 10), reportes (RF-REP-01 y 02) y proyecciones en la app (RF-REP-03, CU-13)
SUELDOS_WEB = [
    "julio", "llego-a-la-meta", "entro-a-mitad", "sueldo-fijo", "con-ajuste", "sus-ventas", "una-venta", "sus-devoluciones", "una-tienda", "sumar",
    "descontar", "ajuste-falta", "descontar-de-mas", "ajuste-guardado", "enviar", "enviado", "gerente", "devolver", "devolver-falta",
    "devuelto-gerente", "aprobado-gerente", "devuelto", "aprobado", "cerrar", "cerrado", "contador", "mes-anterior", "mes-siguiente", "administrador",
    "error", "con-descuentos", "tardanzas", "falta", "horas-extra", "feriado", "de-junio", "perdonar", "perdonar-minutos", "perdonar-falta",
    "perdonado", "falta-perdonada", "sin-monto", "poner-monto", "poner-monto-falta", "falta-revisar", "no-se-puede-enviar", "gerente-perdonado",
    "a-mano", "a-mano-descontar",
    "quincena", "quincena-sin-alguien", "quincena-pagada", "con-quincena",
]
PANTALLAS.update({f"web-sueldos.html?vista={v}": (1440, 900) for v in SUELDOS_WEB})
REGLAS_ASISTENCIA = [
    "reglas", "dias-del-mes", "febrero", "mas-tolerancia", "falta", "guardar", "guardado", "julio-enviado", "sin-cambios", "solo-mirar", "error",
    "quincena", "quincena-falta", "quincena-guardada",
]
PANTALLAS.update({f"web-sueldos-reglas.html?vista={v}": (1440, 900) for v in REGLAS_ASISTENCIA})
# Adelantos de sueldo (RF-REM-17); la entrega en la caja va en CAJA_POS y la quincena en las dos listas de arriba
ADELANTOS_WEB = [
    "adelantos", "por-entregar", "en-la-caja", "se-descuenta", "entregado-en-caja", "no-entro-toda", "ya-no-trabaja",
    "terminados", "no-aprobado", "una-tienda", "nuevo", "nuevo-buscar", "nuevo-quien-falta", "nuevo-cuanto",
    "nuevo-cuanto-falta", "nuevo-pasa-el-tope", "nuevo-firma", "nuevo-firma-falta", "nuevo-guardado", "gerente", "aprobado",
    "no-aprobar", "no-aprobar-falta", "entregar", "entregar-falta", "entregar-caja", "mandado-a-caja", "entregado", "anular",
    "autorizacion", "contador", "vacio", "error",
]
PANTALLAS.update({f"web-adelantos.html?vista={v}": (1440, 900) for v in ADELANTOS_WEB})
REPORTES_WEB = [
    "hoy", "otro-dia", "dia-este-mes", "dia-de-una-tienda", "dia-sin-ventas", "ventas", "ventas-por-marca", "ventas-por-producto",
    "ventas-por-tienda", "ventas-de-una-tienda", "mes-anterior", "mes-sin-ventas", "mercaderia", "se-acaba", "no-se-vende", "producto",
    "mercaderia-de-una-tienda", "nada-se-acaba", "descargado", "jefe-de-tienda", "jefe-de-tienda-ventas", "jefe-de-tienda-mercaderia", "contador",
    "error",
]
PANTALLAS.update({f"web-reportes.html?vista={v}": (1440, 900) for v in REPORTES_WEB})
REPORTES_APP = [
    "hoy", "hoy-una-tienda", "mes", "mes-una-tienda", "pasa-la-meta", "reponer", "compra-creada", "compra-nada", "nada-que-reponer", "sin-internet",
    "compra-sin-internet", "error", "hoy-vendedores", "hoy-pagos", "hoy-productos", "sin-ver-ganancia", "mes-semanas", "no-se-vende",
]
PANTALLAS.update({f"app-proyecciones.html?vista={v}": (412, 915) for v in REPORTES_APP})
# Auditoría (RF-SEC-10, RNF-10), en el ERP web
AUDITORIA_WEB = [
    "inicio", "segunda-pagina", "hoy", "menu-dias", "menu-persona", "menu-que-hizo", "menu-tienda", "menu-equipo",
    "descuentos", "ventas", "una-tienda", "un-equipo", "varios-filtros", "no-se-permitio", "no-se-permitio-nada",
    "buscar", "buscar-nada", "descuento", "caja", "sueldo", "solo-miro", "sin-internet", "el-sistema", "una-persona",
    "historia", "fechas", "fechas-falta", "fechas-mal", "fechas-elegidas", "sin-registros", "descargar",
    "descargar-filtrado", "descargar-nada", "descargado", "no-cuadra", "registro-cambiado", "no-cargo", "solo-mirar",
]
PANTALLAS.update({f"web-auditoria.html?vista={v}": (1440, 900) for v in AUDITORIA_WEB})

TIENDAS_WEB = [
    "tiendas", "con-taller", "sin-uso", "cerrada", "solo-mirar", "vacio",
    "error", "nueva", "nueva-llena", "nueva-falta", "nueva-repetida", "nueva-guardada",
    "cambiar", "cambiar-falta", "cambiar-guardado", "almacen-nuevo", "almacen-falta", "almacen-repetido",
    "almacen-guardado", "almacen-cambiar", "almacen-vacio", "almacen-tienda", "almacen-quitado", "cerrar-pendiente",
    "cerrar", "cerrar-falta", "cerrar-hecho", "abierta-otra-vez",
]
PANTALLAS.update({f"web-tiendas.html?vista={v}": (1440, 900) for v in TIENDAS_WEB})
# web-asistencia.html (RF-ASI-05 a 08): asistencia del día y del mes
ASISTENCIA_WEB = [
    "hoy", "hoy-tarde", "al-dia", "vendio-sin-marcar", "sin-internet", "dia-anterior",
    "no-abre", "salida", "salida-otra", "salida-falta", "salida-mal", "salida-guardada",
    "no-marco", "no-marco-falto", "no-marco-permiso", "no-marco-vino", "no-marco-falta", "no-marco-guardado",
    "de-mas", "de-mas-no", "de-mas-guardado", "en-su-descanso", "hora-del-equipo", "todavia-no-llega",
    "ya-llego", "su-dia", "su-dia-corregido", "corregir", "mi-dia", "mes",
    "mes-falta", "mes-listo", "mes-revisado", "mes-pagado", "mes-pagado-corregir", "recursos-humanos",
    "recursos-humanos-mes", "solo-mirar", "error", "reloj-traido",
    "perdonar", "perdonar-parte", "perdonar-faltan-datos", "perdonar-mal", "perdonar-guardado", "perdonar-pasa", "perdonar-pedido",
    "perdon-por-aprobar", "perdon-aprobar", "perdon-no", "perdon-no-aprobado", "perdon-por-revisar", "dia-perdonado",
    "soles-mes", "soles-persona", "soles-cambiar", "soles-mal", "soles-guardado", "soles-extra", "soles-por-revisar",
]
# Con qué se marca en cada tienda y traer las marcas de un reloj (RF-ASI-04)
FORMAS_WEB = [
    "miraflores", "centro", "san-isidro", "encendido", "apagado", "sin-responder", "tarjetas", "tarjeta-acercar",
    "tarjeta-de-otra-persona", "tarjeta-lista", "huella", "huella-falta", "huella-encendida", "error",
]
PANTALLAS.update({f"web-formas-de-marcar.html?vista={v}": (1440, 900) for v in FORMAS_WEB})
RELOJ_WEB = [
    "elegir", "archivo-malo", "revisar", "revisar-ya-estaban", "revisar-sin-persona", "revisar-con-persona",
    "revisar-errores", "guardado", "repetido", "sin-reloj",
]
PANTALLAS.update({f"web-marcas-reloj.html?vista={v}": (1440, 900) for v in RELOJ_WEB})
PANTALLAS.update({f"web-asistencia.html?vista={v}": (1440, 900) for v in ASISTENCIA_WEB})
# web-horarios.html (RF-ASI-01 y 07): horarios de la semana, permisos de varios días y feriados
HORARIOS_WEB = [
    "horarios", "horarios-proxima", "horarios-feriado", "horarios-pasada", "horario", "horario-un-dia",
    "horario-otra-tienda", "horario-solo-semana", "horario-esta-semana", "horario-muchas-horas", "horario-mal", "horario-guardado",
    "horario-nuevo", "horario-nuevo-falta", "horario-no-marca", "horario-anteriores",
    "permisos", "permisos-antes", "permisos-vacio", "permiso-nuevo", "permiso-falta", "permiso-vacaciones",
    "permiso-medico", "permiso-sin-pago", "permiso-se-cruza", "permiso-ya-tiene", "permiso-vino", "permiso-guardado",
    "permiso", "permiso-cambiar", "permiso-anular", "permiso-anulado", "permiso-mes-pagado",
    "feriados", "feriados-siguiente", "feriado-nuevo", "feriado-falta", "feriado-guardado", "feriado-quitar",
    "jefa-horarios", "jefa-horario", "jefa-permisos", "jefa-permiso-nuevo", "jefa-mi-permiso", "jefa-feriados", "error",
]
PANTALLAS.update({f"web-horarios.html?vista={v}": (1440, 900) for v in HORARIOS_WEB})
# app-garantia.html (CU-05): una vista por color del semáforo y la búsqueda sin resultado
GARANTIAS_APP = {  # vista: (estado, días, botón principal)
    "por-vencer": ("POR_VENCER", "18 días", "Registrar reclamo"),
    "vigente": ("VIGENTE", "247 días", "Registrar reclamo"),
    "vencida": ("VENCIDA", "Hace 19 días", "Hacer presupuesto"),
    "reclamo": ("EN_RECLAMO", "117 días", "Ver orden de servicio"),
    "no-encontrada": None,
}
PANTALLAS.update({f"app-garantia.html?vista={v}": (412, 915) for v in GARANTIAS_APP})
PANTALLAS.update({f"web-campanas.html?vista={v}": (1440, 900) for v in VISTAS_CAMPANAS})

# Inventario (RF-INV-01 a 07 y 10), con ?vista=
VISTAS_INVENTARIO = {
    "web-inventario.html": ((1440, 900), (
        "stock", "stock-sin-resultados", "stock-vacio", "stock-error", "producto", "producto-sin-costo", "producto-equipos",
        "ajuste", "ajuste-equipo", "ajuste-imei-malo", "ajuste-enviado", "equipo", "traslados", "traslados-almacenero", "traslado",
        "traslado-pedir", "conteos", "conteos-ajuste", "conteos-rechazar", "conteos-almacenero", "conteos-cuadra")),
    "app-inventario.html": ((412, 915), (
        "inicio", "producto", "unidad", "no-encontrado", "contar-que", "contar", "contar-cantidad", "contar-duda",
        "contar-sin-internet", "contar-fin", "contar-cuadra", "contar-listo", "enviar-a", "enviar", "enviar-libre", "enviar-listo",
        "recibir", "recibir-mitad", "recibir-falta", "recibir-listo")),
}
PANTALLAS.update({f"{a}?vista={v}": tam for a, (tam, vistas) in VISTAS_INVENTARIO.items() for v in vistas})

# web-stock-minimo.html (CU-25, Sprint 6): Stock mínimo, Stock bajo y Sin movimiento con ?vista=
VISTAS_STOCK = (
    "minimos", "minimos-almacenero", "minimos-conflicto", "minimos-valor-invalido", "minimos-sin-reposicion",
    "minimos-dejar-de-reponer", "minimos-error", "stock-bajo", "stock-bajo-comprador", "stock-bajo-vacio",
    "sin-movimiento", "sin-movimiento-60", "sin-movimiento-vacio",
)
PANTALLAS.update({f"web-stock-minimo.html?vista={v}": (1440, 900) for v in VISTAS_STOCK})

# Acceso, usuarios, perfiles y autorizaciones (CU-08, CU-09 y CU-19), con ?vista=
VISTAS_ACCESO = {
    "web-acceso.html": ((1440, 900), (
        "login", "login-error", "login-bloqueado", "olvide", "recuperar", "recuperar-enviado", "contrasena-nueva",
        "mfa-configurar", "mfa-codigo", "mfa-error", "contrasena-actual", "contrasena-actual-error", "contrasena-cambiar",
        "celular-nuevo", "celular-encender", "sesion-vencida", "ingreso-caido", "cuenta-sin-acceso",
        "inicio", "inicio-equipo-nuevo", "sin-acceso", "sin-perfil")),
    "web-perfiles.html": ((1440, 900), (
        "lista", "lista-designada", "nuevo", "editar", "editar-solo-ver", "editar-separacion", "editar-sensible", "editar-perdonar", "editar-soles", "editar-sin-tope", "editar-conflicto", "editar-rechazo",
        "editar-designada", "resumen", "ver-como", "desactivar", "comparar", "designados", "designar", "historial")),
    "web-usuarios.html": ((1440, 900), (
        "usuarios", "usuario-bloqueado", "usuario-nuevo", "usuario-creado", "usuario-asignar", "usuario-celular",
        "usuario-historial", "usuario-baja", "usuario-datos", "usuario-reactivado", "usuarios-designada", "asignar-designada",
        "dispositivos", "dispositivos-vacio", "dispositivo-nuevo", "dispositivo-persona", "dispositivo-codigo", "dispositivo-registrado",
        "dispositivo-rechazado", "dispositivo-quitado", "dispositivo-cerrada", "dispositivo-quitar")),
    "web-mi-cuenta.html": ((1440, 900), ("cuenta", "contrasena-guardada", "pin", "celular", "celular-guardado",
        "codigo-apagado", "codigo-encendido", "codigo-apagar", "codigo-apagar-error", "equipo-nuevo", "equipo-nuevo-no", "equipo-nuevo-ahi")),
    "app-acceso.html": ((412, 915), (
        "registrar", "registrar-error", "espera", "sin-conexion", "leer-qr", "por-aprobar", "inicio", "login", "olvide", "crear-pin", "crear-pin-error",
        "pin-listo", "pin-bloqueado", "mi-cuenta", "contrasena-actual", "contrasena-cambiar", "contrasena-guardada", "cuenta-sin-internet", "otra-sucursal", "otra-persona", "sucursal-cerrada", "hora",
        "equipo-nuevo", "equipo-nuevo-no", "sin-acceso")),
}
PANTALLAS.update({f"{a}?vista={v}": tam for a, (tam, vistas) in VISTAS_ACCESO.items() for v in vistas})

VISTAS_CATALOGO = (
    "lista", "lista-sin-resultados", "lista-vacia", "lista-comprador", "lista-consulta", "lista-eliminados", "desactivar",
    "nuevo", "nuevo-datos", "nuevo-variantes", "nuevo-valor", "nuevo-precios", "nuevo-fotos", "nuevo-listo", "nuevo-sin-precio",
    "editar", "editar-variantes", "editar-dato-nuevo", "editar-errores", "editar-precios", "editar-ganancia", "editar-stock", "editar-garantia",
    "editar-fotos", "editar-cambios", "editar-comprador", "editar-conflicto", "eliminar",
    "precios", "precios-ganancia", "precios-porcentaje", "precios-aplicado", "precios-cambio", "precios-sin-cambio", "precios-lista",
    "categorias", "categoria-nueva", "categoria-dato", "marcas", "garantias", "garantia-editar",
    "importar", "importar-revision", "importar-listo", "importar-comprador", "importar-comprador-listo")
PANTALLAS.update({f"web-catalogo.html?vista={v}": (1440, 900) for v in VISTAS_CATALOGO})

# web-leads.html (RF-MKT-11, CU-20, CU-21 y CU-23): bandeja, conversación y adelantos con ?vista=
VISTAS_LEADS = (
    "lista", "lista-vendedor", "lista-supervisora", "lista-bot", "lista-atencion", "lista-separados", "lista-cerrados", "lista-filtros",
    "lista-sin-resultados", "lista-al-dia", "lista-error", "exportar",
    "lead", "lead-prioritario", "lead-atencion", "lead-24h", "lead-24h-sin-permiso", "lead-devolver", "lead-no-compro", "lead-reasignado",
    "lead-supervisora", "lead-repartir", "lead-bot", "lead-historial", "lead-consulta", "lead-compro",
    "adelantos", "adelanto-cuenta", "adelanto-listo", "adelanto-tarde", "adelanto-tarde-aviso", "adelanto-no-coincide", "adelanto-propio", "adelantos-al-dia",
    "tiempos", "tiempos-tiendas", "tiempos-error", "tiempos-guardado")
PANTALLAS.update({f"web-leads.html?vista={v}": (1440, 900) for v in VISTAS_LEADS})

# app-mis-leads.html (RF-MKT-12, CU-21): avisos, lista, conversación y «¿Viene de un lead?» con ?vista=
VISTAS_APP_LEADS = (
    "aviso", "aviso-responder", "aviso-recojo", "inicio", "inicio-te-escribio", "inicio-al-dia", "inicio-sin-internet", "inicio-paso-a-otro", "inicio-equipo-nuevo",
    "lead", "lead-deshacer", "lead-separo", "lead-responder", "lead-enviar", "lead-foto", "lead-separar", "lead-separar-espera",
    "lead-sin-internet", "lead-24h", "lead-24h-sin-permiso", "lead-datos", "lead-devolver", "lead-no-compro",
    "cobro", "cobro-saldo", "cobro-reconocido", "cobro-duda", "cobro-listo")
PANTALLAS.update({f"app-mis-leads.html?vista={v}": (412, 915) for v in VISTAS_APP_LEADS})

# pos-venta.html (CU-01, CU-02, CU-03, CU-09 y CU-17): la venta completa en la caja, con ?vista=
VISTAS_VENTA = (
    "inicio", "buscar-abrir", "categoria", "buscar", "sin-resultados", "pide-imei", "imei-otra-tienda", "producto", "producto-cantidad",
    "producto-muchos", "boleta", "descuento", "descuento-pide", "descuento-supervisor", "descuento-pin-mal", "descuento-gerente", "descuento-listo", "voz", "voz-opciones", "voz-no-entendio",
    "reserva-vencida", "borrar-venta", "cliente", "cliente-camara", "cliente-nuevo", "cliente-sin-dni", "factura", "factura-ruc-mal",
    "factura-nueva", "pago", "pago-efectivo", "pago-efectivo-otro", "pago-tarjeta", "pago-no-paso", "pago-yape", "pago-transferencia",
    "pago-dos-medios", "pago-ya-cobrado", "vendedor", "vendedor-pin", "vendedor-pin-mal", "vendedor-bloqueado", "vendedor-desbloquear",
    "vendedor-listo", "vendedor-dos", "vendedor-cambio-venta", "vendedor-lead", "listo", "listo-tarjeta", "listo-enviar", "listo-boleta",
    "listo-sin-papel", "listo-sunat", "mas", "sin-internet", "sin-internet-por-enviar", "sin-internet-descuento", "sin-internet-pago", "sin-internet-yape",
    "sin-internet-pin", "sin-internet-listo", "sin-internet-sin-boletas", "volvio-internet")
PANTALLAS.update({f"pos-venta.html?vista={v}": (1280, 800) for v in VISTAS_VENTA})

# Acciones de campaña por estado para un perfil con todos los permisos campaign:* (data-model.md, transiciones)
ACCIONES_CAMPANA = {
    "BORRADOR": {"ACTIVATE", "EDIT", "DELETE"},
    "ACTIVA": {"PAUSE", "EDIT", "CLOSE"},
    "PAUSADA": {"RESUME", "EDIT", "CLOSE"},
    "CERRADA": set(),
}

# Reglas de texto de la dirección visual v2 (docs/04-direccion-visual-v2.md, principio 5)
PROHIBIDOS = {"·": "punto medio para unir metadatos", "→": "flecha", "←": "flecha", "↗": "flecha", "⟶": "flecha"}

# En acceso y permisos se usan palabras de la tienda, no técnicas
TECNICAS = re.compile(r"\b(MFA|TOTP|revoc\w*|huella del equipo|sincroniz\w*|contingencia)\b", re.I)

# Hosts externos que se ignoran si fallan (las pruebas pueden correr sin internet)
EXTERNOS_TOLERADOS = ("fonts.googleapis.com", "fonts.gstatic.com", "mcp.figma.com")

JS_DESBORDES = """
() => {
  const s = document.querySelector('.screen').getBoundingClientRect();
  const out = [];
  for (const el of document.querySelectorAll('.screen *')) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    if (el.parentElement.closest('.cuerpo--lista')) continue;   // lista larga de la app: se desliza; verificar_app_comisiones prueba que se llega al final
    if (r.right > s.right + 1 || r.bottom > s.bottom + 1 || r.left < s.left - 1) {
      out.push(`${el.tagName.toLowerCase()}.${[...el.classList].join('.')} (${Math.round(r.right)}x${Math.round(r.bottom)})`);
    }
  }
  return out.slice(0, 5);
}
"""

JS_TEXTO_RECORTADO = """
() => [...document.querySelectorAll('.cell-main, .order__dev, .tag__name, .prod__name, .rs__name, .person__name, .mv__name, .mv__sub')]
  .filter(el => el.scrollWidth > el.clientWidth + 1)
  .map(el => el.textContent.trim())
"""

JS_MAYUSCULAS = """
() => [...document.querySelectorAll('.screen *')]
  .filter(el => getComputedStyle(el).textTransform === 'uppercase' && el.textContent.trim())
  .map(el => el.textContent.trim()).slice(0, 5)
"""


def soles(texto: str) -> float:
    return float(re.sub(r"[^\d.]", "", texto))


def verificar_regla(page, fallas):
    for regla in page.locator(".ruler").all():
        ticks = regla.locator(".ruler__tick").count()
        if ticks != 13:
            fallas.append(f"regla de garantía con {ticks} marcas (se esperan 13, una por mes)")


def verificar_garantia_app(page, fallas):
    """CU-05: días y semáforo (RF-WAR-03), una parte del anillo por mes y sin avisos de vencimiento (ADR-010)."""
    if "app-garantia.html" not in page.url:
        return
    vista = page.locator(".screen").get_attribute("data-vista")
    if GARANTIAS_APP[vista] is None:
        if page.locator("[data-estado]").count():
            fallas.append("muestra una garantía que no encontró")
        return
    visto = (page.locator(".ficha").get_attribute("data-estado"), page.locator(".dias").inner_text(), page.locator(".btn--pri").inner_text())
    if visto != GARANTIAS_APP[vista]:
        fallas.append(f"garantía {visto}, se espera {GARANTIAS_APP[vista]}")
    if page.locator(".anillo .mes").count() != 12:
        fallas.append("el anillo no tiene una parte por mes")
    if "WhatsApp" in page.locator(".screen").inner_text():
        fallas.append("muestra un aviso al cliente (ADR-010)")


def verificar_garantias_web(page, fallas):
    """CU-05 y CU-06: días y estado (RN-05), filtros, permisos, reclamo y campos en rojo (RNF-29)."""
    if "web-garantias.html" not in page.url:
        return
    url, vista = page.url, page.locator(".screen").get_attribute("data-vista")

    def espera(condicion, mensaje):
        if not condicion:
            fallas.append(f"garantías: {mensaje}")

    def texto(sel=".side"):
        return page.locator(sel).inner_text()

    estados = lambda: set(page.locator(".table [data-g] .estado").all_inner_texts())
    if "WhatsApp" in texto(".screen"):
        fallas.append("garantías: muestra un aviso al cliente (ADR-010)")
    if vista == "clientes":
        for unidad, dias in {"iphone": "276 días", "a55": "18 días", "lenovo": "22 días", "redmi": "219 días", "airpods": "85 días", "hp": "Hace 19 días"}.items():
            page.click(f"[data-g={unidad}]")
            espera(page.locator(".dias").inner_text() == dias, f"{unidad} no da {dias}")
        for filtro, nombre in {"POR_VENCER": "Por vencer", "EN_RECLAMO": "En reclamo", "VENCIDA": "Vencida", "VIGENTE": "Vigente"}.items():
            page.click(f"[data-f={filtro}]")
            espera(estados() == {nombre}, f"el filtro {nombre} muestra {estados()}")
        page.click("[data-f=VIGENTE]")
        espera(len(estados()) == 5, "tocar el filtro otra vez no muestra todas")
        for dato in ("70881245", "956118402", "B001-00013902", "359871"):
            page.fill("#q", dato)
            espera(page.locator("[data-g]").count() == 1 and "Luis Quispe" in texto(), f"no encuentra por {dato}")
        # Un reclamo completo, desde la ficha hasta que la garantía queda en reclamo
        page.goto(url)
        page.click("[data-reclamo]")
        page.click(".chips label:has-text('Batería')")
        page.click("[data-foto]")
        page.click("[data-guardar]")
        espera("En reclamo" in texto() and "Ver orden de servicio" in texto() and page.locator("[data-reclamo]").count() == 0, "al terminar no queda en reclamo")
    elif vista == "proveedores":
        espera(page.locator(".dias").inner_text() == "Vence hoy" and "Por vencer" in texto(), "el monitor no vence hoy")
        espera(page.locator("[data-reclamo], [data-constancia]").count() == 0, "la pestaña de proveedores no es solo de lectura")
        page.select_option("#f-prov", "Intcomex")
        page.select_option("#f-donde", "Con el proveedor")
        espera(page.locator("[data-g]").count() == 1, "los filtros de proveedor y lugar no se suman")
    elif vista == "solo-ver":
        for unidad in page.locator("[data-g]").evaluate_all("(xs) => xs.map((x) => x.dataset.g)"):
            page.click(f"[data-g={unidad}]")
            espera(page.locator("[data-reclamo], [data-constancia]").count() == 0, f"sin permiso ofrece actuar en {unidad}")
    elif vista == "anulada":
        espera(page.locator("[data-reclamo], [data-constancia]").count() == 0, "una garantía anulada ofrece reclamo o constancia")
    elif vista == "vencida":
        espera(texto(".side .btn--pri") == "Hacer presupuesto" and page.locator("[data-constancia]").count() == 0, "vencida no ofrece solo el presupuesto")
    elif vista == "reclamo-falta":
        espera(page.locator("[data-campo=falla][aria-invalid=true]").count() == 1 and page.locator(".falta:visible").all_inner_texts() == ["Elige la falla."], "no marca la falla que falta")
        espera(page.evaluate("document.activeElement.name") == "falla", "el cursor no va al campo que falta")
        page.click(".chips label:has-text('Otra')")
        espera(page.locator("[data-campo=falla][aria-invalid]").count() == 0, "el rojo no se quita al corregir")
        espera(page.locator("#detalle[aria-invalid=true]").count() == 1, "con «Otra» no pide escribir qué pasa")
        page.fill("#detalle", "Pita al encender")
        espera(page.locator(".falta:visible").count() == 0, "el rojo del detalle no se quita al escribir")
        page.locator("#golpes").check()
        espera(page.input_value("#detalle") == "Pita al encender", "se pierde lo escrito")
    elif vista == "reclamo-cubierto":
        espera("Lo cubre la garantía" in texto(), "no dice que lo cubre la garantía")
        page.click("[data-quitar-foto]")
        page.locator("#golpes").check()
        espera("La garantía no lo cubre" in texto() and texto("[data-guardar]") == "Rechazar reclamo", "el mal uso no se rechaza")
        tocar_apagado(page, "[data-guardar]", fallas)
        espera(page.locator("[data-campo=fotos][aria-invalid=true]").count() == 1, "el mal uso no pide fotos (RF-WAR-07)")
        espera(page.locator("[data-campo=quiere][aria-invalid=true]").count() == 1, "no pide qué prefiere el cliente")
    elif vista == "reclamo-mal-uso":
        page.click(".chips label:has-text('Llevárselo')")
        page.click("[data-guardar]")
        espera("Por vencer" in texto() and "18 días" in texto() and page.locator("[data-historial]").count() == 1, "el rechazo no vuelve al estado de sus días con historial")
    elif vista == "reclamo-listo":
        espera("En reclamo" in texto() and "OS-2027-0413" in texto(".hecho"), "al registrar no vuelve a la lista con la orden")
    elif vista == "reclamo-vencida":
        espera("Lo paga el cliente" in texto() and texto("[data-guardar]") == "Crear orden con presupuesto", "vencida no lleva a presupuesto")
    else:
        return
    page.goto(url)


def verificar_servicio_web(page, fallas):
    """CU-14 y CU-06: estados (RF-SRV-02), quién paga (RF-SRV-03), presupuesto (RF-SRV-04), entrega y campos en rojo (RNF-29)."""
    if "web-servicio.html" not in page.url:
        return
    url, vista = page.url, page.locator(".screen").get_attribute("data-vista")

    def espera(condicion, mensaje):
        if not condicion:
            fallas.append(f"servicio: {mensaje}")

    def texto(sel=".side"):
        return page.locator(sel).inner_text()

    def carril(orden):
        return page.locator(f".lane:has([data-o='OS-2027-{orden}'])").get_attribute("data-e")

    def rojos():
        return page.locator(".falta:visible").all_inner_texts()

    if page.locator(".screen .btn--pri:visible").count() > 1:
        fallas.append("servicio: hay más de un botón principal")
    if vista == "tablero":
        espera(page.evaluate("[...document.querySelectorAll('.order__pie')].every((x) => x.scrollWidth <= x.clientWidth)"), "una tarjeta no cabe en su carril")
        espera(page.locator(".order").count() == 23 and page.locator(".lane").count() == 6, "el tablero no tiene 23 órdenes en 6 carriles")
        page.click("[data-tarde]")
        espera(page.locator(".order").count() == 4, "el filtro de más de 7 días no muestra 4")
        page.click("[data-tarde]")
        for dato in ("0397", "350744", "Elena Cruz", "949803512"):
            page.fill("#q", dato)
            espera(page.locator(".order").count() == 1, f"no encuentra la orden por {dato}")
        # Una orden pagada, de principio a fin
        page.goto(url)
        page.click("[data-o='OS-2027-0412']")
        page.click("[data-sigue]")
        espera(page.locator("[data-estado=DIAGNOSTICO]").count() == 1 and "Kevin T." in texto(), "empezar el diagnóstico no asigna al técnico")
        page.fill("[data-a=diag]", "Pantalla rota")
        page.select_option("#rep-mas", "pantalla")
        page.fill("[data-a=mano]", "60")
        espera(texto(".total b") == "S/ 180.00", "el presupuesto no suma repuesto y mano de obra")
        page.click("[data-sigue]")
        espera(carril("0412") == "PRESUPUESTO", "el presupuesto no pasa a esperar respuesta")
        page.click("[data-o='OS-2027-0412']")
        page.click(".chips label:text-is('Acepta')")
        page.click(".chips label:has-text('Por mensaje')")
        page.click("[data-sigue]")
        espera(page.locator("[data-estado=EN_REPARACION]").count() == 1, "aceptar no pasa a reparación")
        page.click("[data-sigue]")
        espera(carril("0412") == "LISTO", "terminar no pasa a listo")
        page.click("[data-o='OS-2027-0412']")
        espera(texto(".total b") == "S/ 180.00" and texto("[data-sigue]") == "Cobrar en caja y entregar", "la entrega no cobra lo aceptado")
        page.click("[data-sigue]")
        espera(page.locator(".order").count() == 22 and page.locator("[data-o='OS-2027-0412']").count() == 0, "la orden entregada sigue en el tablero")
    elif vista == "recibir":
        page.fill("[data-a=busca]", "352104118709902")
        espera("Lo cubre la garantía" in texto() and "María Huamán" in texto(), "al escanear no dice que lo cubre la garantía")
        page.locator("#golpes").check()
        espera("Paga el cliente" in texto(), "con golpes sigue cubierto")
        page.click(".chips label:has-text('Pantalla')")
        tocar_apagado(page, "[data-guardar]", fallas)
        espera(rojos() == ["Agrega una foto del golpe o del líquido."], "con golpes no pide foto")
    elif vista == "recibir-falta":
        espera(rojos() == ["Escanea o escribe el IMEI o la serie.", "Elige la falla."], f"al recibir vacío avisa {rojos()}")
        espera(page.evaluate("document.activeElement.dataset.a") == "busca", "el cursor no va al primer campo que falta")
        page.fill("[data-a=busca]", "358240051111110")
        espera(rojos() == ["Escribe qué equipo es.", "Escribe el nombre.", "Escribe los 9 números del celular.", "Elige la falla."], "un equipo de fuera no pide sus datos")
    elif vista == "recibir-vencida":
        espera("Paga el cliente" in texto(), "con la garantía vencida no paga el cliente")
    elif vista == "recibir-listo":
        espera(carril("0413") == "RECIBIDO" and "OS-2027-0413" in texto(".hecho"), "recibir no crea la orden")
    elif vista == "diagnostico":
        espera("S/" not in texto(".det"), "en garantía se muestran precios")
        page.fill("[data-a=diag]", "Falla la batería")
        tocar_apagado(page, "[data-sigue]", fallas)
        espera(rojos() == ["Elige cómo se arregla."], "no pide elegir cómo se arregla")
        page.click(".chips label:has-text('Reparar aquí')")
        page.select_option("#rep-mas", "camara")
        page.click("[data-sigue]")
        espera(page.locator("#sin-rep").is_checked(), "un repuesto sin stock no marca que falta")
    elif vista == "diagnostico-proveedor":
        page.click("[data-sigue]")
        espera(carril("0401") == "EN_RMA", "enviar al proveedor no cambia de carril")
    elif vista == "presupuesto-falta":
        espera(rojos() == ["Escribe qué encontraste.", "Escribe el precio con números."], f"el presupuesto vacío avisa {rojos()}")
    elif vista == "respuesta":
        tocar_apagado(page, "[data-sigue]", fallas)
        espera(rojos() == ["Elige qué respondió."], "no pide la respuesta del cliente")
        page.click(".chips label:text-is('Acepta')")
        page.click(".chips label:has-text('Firma aquí')")
        espera(rojos() == ["Falta la firma del cliente."], "no pide la firma")
        page.click("[data-firma]")
        espera(rojos() == [], "el rojo de la firma no se quita al firmar")
    elif vista == "respuesta-no":
        page.click("[data-sigue]")
        page.click("[data-o='OS-2027-0397']")
        espera(page.locator(".total").count() == 0 and "Se devuelve sin reparar" in texto(".det"), "devolver sin reparar cobra algo")
    elif vista == "falta-repuesto":
        espera(len(rojos()) == 1, "deja terminar con un repuesto pendiente")
        page.locator("#sin-rep").uncheck()
        page.click("[data-sigue]")
        espera(carril("0389") == "LISTO", "con el repuesto no pasa a listo")
    elif vista == "proveedor-cambio":
        espera(rojos() == ["Escanea o escribe el IMEI o la serie."], "la unidad nueva no pide su serie")
    elif vista == "entregar":
        tocar_apagado(page, "[data-sigue]", fallas)
        espera(rojos() == ["Marca todo lo que dejó el cliente."], "entrega sin devolver lo que dejó")
        espera("20 sep 2027" in texto(".det"), "la garantía no suma los días en el taller (RN-04)")
    elif vista == "entregar-cobrar":
        espera("90 días, hasta el 8 sep 2027" in texto(".det"), "lo cobrado no lleva garantía de reparación (RF-WAR-09)")
    else:
        return
    page.goto(url)


def verificar_compras(page, fallas):
    """RF-PUR-01 a 08 y CU-04: aprobar (RN-26 y límite), factura, compra nueva, proveedores y recepción, con campos en rojo (RNF-29)."""
    web, app = "web-compras.html" in page.url, "app-recepcion.html" in page.url
    if not web and not app:
        return
    url, vista = page.url, page.locator(".screen").get_attribute("data-vista")

    def espera(condicion, mensaje):
        if not condicion:
            fallas.append(f"compras: {mensaje}")

    def texto(sel=".side"):
        return page.locator(sel).inner_text()

    def rojos():
        return page.locator(".falta:visible").all_inner_texts()

    def hay(sel):
        return page.locator(sel).count()

    espera(hay(".screen .btn--pri:visible") <= 1 or hay(".scrim:visible"), "hay más de un botón principal")
    if app:
        espera("S/" not in texto(".screen"), "el almacenero ve costos")
    if web and vista == "compras":
        espera(hay("[data-g]") == 9, "la lista no tiene 9 compras")
        for filtro, n in (("aprobar", 2), ("camino", 3), ("tarde", 1), ("factura", 1)):
            page.click(f"[data-f={filtro}]")
            espera(hay("[data-g]") == n, f"el filtro {filtro} no muestra {n}")
        page.click("[data-f=factura]")
        page.fill("#q", "F014-0010022")
        espera(hay("[data-g]") == 1, "no encuentra la compra por su factura")
        page.fill("#q", "")
        page.click("[data-g='OC-0061']")
        page.click("[data-seguir]")
        espera(hay(".pide[data-lin]") == 2, "el borrador no abre con sus productos")
        page.click("[data-enviar]")
        espera("OC-0061 enviada" in texto(".hecho") and hay("[data-g]") == 9, "enviar el borrador crea otra compra")
    elif vista == "por-aprobar":
        page.click("[data-aprobar]")
        espera("En camino" in texto(), "aprobar no pone la compra en camino")
    elif vista in ("por-aprobar-propia", "por-aprobar-limite"):
        espera(hay("[data-aprobar]") == 0, "deja aprobar la propia o sobre el límite (RN-26)")
        espera(("otra persona" if vista.endswith("propia") else "Apruebas hasta S/ 5 000.00") in texto(), "no dice por qué no puede aprobar")
    elif vista == "no-aprobar-falta":
        espera(rojos() == ["Escribe el motivo."], f"no aprobar sin motivo avisa {rojos()}")
        page.fill("#motivo", "Muy caro")
        espera(rojos() == [], "el rojo no se quita al escribir")
        page.click("#dlg [data-ok]")
        espera("Borrador" in texto(), "no aprobar no la devuelve como borrador")
    elif vista == "parcial":
        espera("6 de 10" in texto() and "Faltan 4 unidades" in texto(), "no dice lo que falta")
        page.click("[data-cerrar-oc]")
        page.fill("#motivo", "Ya no lo tienen")
        page.click("#dlg [data-ok]")
        espera("Recibida" in texto() and hay("[data-factura]") == 1, "cerrar no deja registrar la factura")
    elif vista == "sobra":
        espera("Dañados" in texto() and "Caja rota" in texto(), "no dice qué llegó dañado")
        page.click("[data-quedar]")
        espera("S/ 11 027.10" in texto(), f"quedarse con lo que sobra no suma al total: {texto('.suma')}")
    elif vista == "sobra-propia":
        espera(hay("[data-quedar]") == 0 and "Lo decide otra persona" in texto(), "decide lo que sobra quien hizo la compra (CU-04)")
    elif vista == "factura-falta":
        espera(rojos() == ["Escríbelo como F001-1234.", "Elige la fecha.", "Escribe el total de la factura."], f"la factura vacía avisa {rojos()}")
        page.fill("#fac-n", "F014-0010120")
        page.fill("#fac-f", "2027-02-17")
        page.fill("#fac-t", "7351.40")
        espera(rojos() == [] and "Se paga hasta el 19 mar 2027" in texto("#fac-nota"), f"la factura no calcula el pago: {texto('#fac-nota')}")
        page.click("#dlg [data-ok]")
        espera("F014-0010120" in texto(), "la factura no se guarda")
    elif vista == "factura-distinta":
        espera("148.60 de más" in texto("#fac-nota"), f"no dice cuánto cambia: {texto('#fac-nota')}")
        tocar_apagado(page, "#dlg [data-ok]", fallas)
        espera(rojos() == ["Escribe el motivo."], "acepta otro total sin motivo")
    elif vista == "nueva-falta":
        espera(rojos() == ["Elige el proveedor.", "Elige la tienda.", "Elige la fecha.", "Agrega al menos un producto."], f"la compra vacía avisa {rojos()}")
        espera(page.evaluate("document.activeElement.id") == "n-prov", "el cursor no va al primer campo que falta")
        page.select_option("#n-prov", "deltron")
        espera(len(rojos()) == 3, "el rojo del proveedor no se quita al elegir")
    elif vista == "nueva-llena":
        espera("S/ 9 097.80" in texto() and "La aprueba un gerente" in texto(), f"el total no suma: {texto()}")
        page.fill("#c-0", "0")
        tocar_apagado(page, "[data-enviar]", fallas)
        espera(rojos() == ["Escribe cuántas unidades quieres."] and page.evaluate("document.activeElement.id") == "c-0", "no marca la cantidad en cero")
        page.fill("#c-0", "1")
        espera(rojos() == [], "el rojo de la cantidad no se quita")
    elif vista == "nueva-enviada":
        espera("OC-0062 enviada" in texto(".hecho") and "Por aprobar" in texto(), "enviar no crea la compra")
    elif vista == "proveedor-falta":
        espera(len(rojos()) == 6, f"el proveedor vacío avisa {rojos()}")
        page.fill("#p-ruc", "20999000111")
        espera("Ese RUC es de Intcomex." in rojos(), "no avisa que el RUC ya existe")
    elif vista == "compra" and app:
        page.click("[data-sku='SM-A556-256']")
        for _ in range(2):
            page.click("[data-leer]")
        espera(texto("[data-van]") == "4", "escanear no suma")
        page.click("[data-leer]")
        espera("de más" in texto(".dialog"), "leer uno más no pregunta")
        page.click("[data-sobra]")
        page.click("[data-sku='EP-TA800']")
        page.click("[data-n='-1']")
        page.click("[data-guardar-n]")
        page.click("[data-pane=revisar]")
        t = texto(".cuerpo")
        espera("Sobra 1" in t and "Faltan 2" in t and "Falta 1" in t and "Recibir 13 unidades" in t, f"las diferencias no cuadran: {t}")
        page.click("[data-pane=listo]")
        espera("Faltan 3" in texto(".cuerpo"), "al terminar no dice lo que falta")
    elif vista == "escribir-mal":
        espera(rojos() == ["Son 15 números, escribiste 14."], f"el IMEI corto avisa {rojos()}")
        page.fill("#imei", "352104118700091")
        espera(rojos() == ["Revisa los números, hay uno mal."], "no revisa el dígito de control (RF-INV-03)")
    elif vista == "danado-falta":
        espera(rojos() == ["Elige qué tiene.", "Toma al menos una foto."], f"lo dañado avisa {rojos()}")
        page.click(".chips label:has-text('Caja rota')")
        page.click("[data-foto]")
        espera(rojos() == [], "el rojo de lo dañado no se quita")
        page.click("[data-guardar-dano]")
        espera("1 dañado" in texto(".cuerpo"), "lo dañado no se guarda")
    else:
        return
    page.goto(url)


def verificar_caja(page, fallas):
    """CU-10 y RF-POS-02: contar sin ver cuánto debe haber, diferencias con motivo, firma con permiso y campos en rojo (RNF-29)."""
    if "pos-caja.html" not in page.url:
        return
    url, vista = page.url, page.locator(".screen").get_attribute("data-vista")

    def espera(condicion, mensaje):
        if not condicion:
            fallas.append(f"caja: {mensaje}")

    def texto(sel=".esc2"):
        return page.locator(sel).inner_text().replace("\u00a0", " ")

    def rojos():
        return page.locator(".falta:visible").all_inner_texts()

    def teclas(n):
        for x in n:
            page.click(f"[data-tecla='{x}']")

    def acc(a):
        page.click(f"[data-acc='{a}']")

    espera(page.locator(".cuerpo .btn--pri:visible").count() <= 1, "hay más de un botón principal")
    if vista == "cerrada":
        acc("pin")
        espera("Para abrir la caja con S/ 200.00." in texto(".dialog"), "la firma no dice con cuánto se abre")
        teclas("000000")
        espera("Quedan 4 intentos" in texto(".dialog"), "no avisa el PIN incorrecto")
        teclas("123456")
        page.wait_for_url("**/pos-venta.html*")
    elif vista == "abrir-no-cuadra":
        espera("Quedaron S/ 200.00 y hay S/ 180.00." in texto(".dialog"), "no avisa que falta de ayer")
    elif vista == "sacar-falta":
        espera(rojos() == ["Escribe el monto.", "Elige un motivo."], f"sacar vacío avisa {rojos()}")
        teclas("9999")
        page.click(".chips label:has-text('Movilidad')")
        espera(rojos() == ["No hay tanto dinero en la caja."], "deja sacar más de lo que hay")
        teclas("bb")
        acc("mover")
        espera("Para sacar S/ 99.00: movilidad." in texto(".dialog"), "la firma no dice qué se saca")
        page.keyboard.type("123456")
        espera("Salieron S/ 99.00." in texto() and "Salió S/ 99.00" in texto(".hoy"), "la salida no queda anotada")
    elif vista == "poner":
        acc("mover")
        espera("Entraron S/ 100.00." in texto() and page.locator(".dialog").count() == 0, "la entrada no queda anotada")
    elif vista == "cerrar-falta":
        espera(rojos() == ["Escribe cuántos billetes y monedas hay."], f"sin contar avisa {rojos()}")
        teclas("1")
        espera(rojos() == [], "el rojo no se quita al contar")
    elif vista == "cerrar":
        espera("3 902" not in texto(".screen"), "al contar se ve cuánto debe haber")
        # 18 de 200, 3 de 100 y 1 de 2: justo lo que debe haber, con el teclado físico
        page.keyboard.type("18")
        page.keyboard.press("Enter")
        page.keyboard.type("3")
        page.click("[data-foco='200']")
        page.keyboard.type("1")
        espera(texto("[data-total]") == "S/ 3 902.00", f"el teclado físico no cuenta: {texto('[data-total]')}")
        acc("contado")
        espera("El efectivo cuadra" in texto() and texto("[data-entrega]") == "S/ 3 702.00", "no cuadra al contar lo justo")
        acc("pedir")
        teclas("123456")
        espera("S/ 3 702.00" in texto() and "S/ 200.00" in texto(), "no dice cuánto entregar y cuánto dejar")
    elif vista == "cerrar-corregir":
        tocar_apagado(page, "[data-acc='guardar']", fallas)
        espera(rojos() == ["Escribe el monto."], "acepta un pago corregido sin monto")
        teclas("5096")
        acc("guardar")
        espera("Faltan S/ 90.00" in texto("h1"), "la tarjeta corregida no sale en el resultado")
        tocar_apagado(page, "[data-acc='pedir']", fallas)
        espera(rojos() == ["Elige un motivo."], "cierra con diferencia sin motivo")
    elif vista == "cerrar-motivo-falta":
        espera(rojos() == ["Elige un motivo."], "cierra con diferencia sin motivo")
        page.click(".chips label:has-text('No sé')")
        espera(rojos() == [], "el rojo del motivo no se quita")
    elif vista == "cerrar-sobra":
        espera("Sobran S/ 20.00" in texto("h1"), "no dice cuánto sobra")
    elif vista == "dejar-otro":
        teclas("9999")
        tocar_apagado(page, "[data-acc='guardar']", fallas)
        espera(rojos() == ["No hay tanto dinero en la caja."], "deja más dinero del que hay")
        teclas("bb")
        teclas("0")
        acc("guardar")
        espera(texto("[data-entrega]") == "S/ 2 912.00", f"lo que se entrega no descuenta lo que queda: {texto('[data-entrega]')}")
        page.click(".dejas .chips label:has-text('200.00')")
        espera(texto("[data-entrega]") == "S/ 3 702.00", "no vuelve a lo de siempre")
    elif vista == "dejar-nada":
        espera(texto("[data-entrega]") == "S/ 3 902.00", "sin dejar nada no se entrega todo")
        acc("pedir")
        teclas("123456")
        acc("terminar")
        espera("El sábado no quedó dinero" in texto(), "al abrir sin dinero no pide contarlo")
    elif vista == "sin-internet-listo":
        espera("Se confirma solo cuando vuelva internet." in texto(), "no dice que el cierre es provisional (CU-10)")
    else:
        return
    page.goto(url)


def verificar_devolucion(page, fallas):
    """RF-POS-09 y 10, RF-SEC-05, RN-07: solo vuelve lo de esa venta, el dinero vuelve por donde entró y firma quien alcanza el límite."""
    if "pos-devolucion.html" not in page.url:
        return
    url, vista = page.url, page.locator(".screen").get_attribute("data-vista")

    def espera(condicion, mensaje):
        if not condicion:
            fallas.append(f"devolución: {mensaje}")

    def texto(sel=".esc2"):
        return page.locator(sel).inner_text().replace("\u00a0", " ")

    def rojos():
        return [x.replace("\u00a0", " ") for x in page.locator(".falta:visible").all_inner_texts()]

    def acc(a):
        page.click(f"[data-acc='{a}']")

    def chip(t, donde=".chips"):
        page.click(f"{donde} label:has-text('{t}')")

    def pin(n="123456"):
        page.keyboard.type(n)

    espera(page.locator(".cuerpo .btn--pri:visible").count() <= 1, "hay más de un botón principal")
    espera(page.locator("button:disabled:visible:not([data-linea]):not([data-cuantos])").count() == 0, "hay un botón apagado")
    if vista == "buscar":
        page.fill("#q", "46630917")
        espera(page.locator("[data-venta]").count() == 1 and "MacBook" in texto(".ventas"), "no busca por DNI")
        page.fill("#q", "")
        # de principio a fin: escanear la boleta, el equipo, responder y firmar
        acc("escanea")
        page.click("[data-linea='0']")
        espera("Escanea su IMEI" in texto(), "deja devolver un celular sin leer su IMEI")
        acc("lee-serie")
        chip("Abierto")
        chip("Cambió de idea")
        page.click("[data-da='dinero']")
        espera("A su tarjeta" in texto(".vuelve") and "S/ 3 599.00" in texto(".vuelve"), "el dinero no vuelve por donde entró")
        acc("seguir")
        espera("Patricia" in texto(".dialog h2"), "no firma quien alcanza el límite")
        pin()
        espera("Devuelve S/ 3 599.00 a su tarjeta" in texto(), "no pide devolver en la máquina de tarjetas")
        acc("hecho")
        espera("Nota de crédito" in texto() and "A revisar" in texto(), "al terminar no hay nota de crédito ni destino")
    elif vista == "venta":
        page.click("[data-linea='1']")
        espera("Devolver S/ 89.00" in texto(".sigue"), "la funda no se marca con un toque")
        page.click("[data-linea='1']")
        espera("¿Qué devuelve?" in texto(), "no se desmarca al tocar otra vez")
        acc("anular")
        espera("los 2 productos" in texto(".dialog"), "anular no avisa que tengas los productos")
        acc("cerrar-dlg")
        espera("¿Qué devuelve?" in texto(), "cancelar no vuelve a la venta")
    elif vista == "imei-otro":
        espera("4411" in texto(), "no dice en qué termina el IMEI correcto")
    elif vista == "falta":
        espera(rojos() == ["Elige cómo llegó.", "Elige un motivo.", "Elige qué le das."], f"sin responder avisa {rojos()}")
        chip("Cerrado")
        espera(rojos() == ["Elige un motivo.", "Elige qué le das."], "el rojo no se quita al responder")
        page.click("[data-da='cambio']")
        tocar_apagado(page, "[data-acc='seguir']", fallas)
        espera(rojos() == ["Elige un motivo."], "sigue sin motivo")
    elif vista == "cantidad":
        page.click("[data-cuantos='1']")
        espera("Devolver S/ 78.00" in texto(".sigue"), "el monto no cambia con la cantidad")
        espera(page.locator("[data-cuantos='1']").is_disabled(), "deja devolver más de lo comprado")
    elif vista == "dos-productos":
        espera("Va al taller" in texto() and "Vuelve a la venta" in texto(), "lo dañado y lo cerrado van al mismo lugar")
    elif vista == "sin-efectivo":
        espera(rojos() == ["En la caja solo hay S/ 412.00."], "no avisa que falta efectivo")
        tocar_apagado(page, "[data-acc='seguir']", fallas)
        espera(page.locator(".dialog").count() == 0, "deja devolver sin efectivo")
        acc("transferir")
        espera(rojos() == [] and "Por transferencia" in texto(".vuelve"), "no cambia a transferencia")
    elif vista == "firma":
        pin("000000")
        espera("Quedan 4 intentos" in texto(".dialog"), "no avisa el PIN incorrecto")
        pin()
        espera("Devolución lista" in texto() and "S/ 99.00" in texto(".entrega"), "el efectivo no se entrega al firmar")
    elif vista == "firma-gerente":
        espera("Raúl" in texto(".dialog h2"), "firma alguien a quien no le alcanza su límite")
    elif vista == "tarjeta-no-paso":
        acc("otro-medio")
        espera("Transfiere S/ 3 599.00" in texto(), "no pasa a transferencia")
        acc("no-paso")
        espera(page.locator(".dialog [data-acc='otro-medio']").count() == 0, "ofrece efectivo que no hay")
    elif vista == "cambiar":
        acc("igual")
        espera("Escanea su serie" in texto(), "deja llevar un equipo sin leer su serie")
        acc("lee-nuevo")
        espera("No paga nada" in texto(), "uno igual no sale sin costo")
        acc("quitar-nuevo")
        acc("buscar-nuevo")
        page.click("[data-nuevo='nano']")
        espera("S/ 90.00" in texto(".saldo") and "Por Yape o Plin" in texto(".saldo"), "no dice cuánto se devuelve")
    elif vista == "cambiar-falta":
        espera(rojos() == ["Elige cómo paga."], "cambia sin saber cómo paga")
        chip("Efectivo")
        acc("cambiar")
        page.click("[data-quien='Diego Ramos']")
        pin()
        espera("Patricia" in texto(".dialog h2") and "Monitor LG" in texto(".dialog"), "tras el vendedor no firma quien autoriza (RF-SEC-13)")
        pin()
        espera("Cambio listo" in texto() and "S/ 360.00" in texto(".entrega"), "no dice cuánto recibir")
        espera("08/03/2028" in texto(), "no dice la garantía del producto nuevo (RN-03)")
    elif vista == "anular-falta":
        espera(rojos() == ["Elige un motivo."] and page.locator(".dialog .falta:visible").count() == 1, "anula sin motivo o no lo dice en la ventana")
        espera(page.locator("[data-linea][aria-pressed='true']").count() == 0 and "¿Qué devuelve?" in texto(), "al anular se marca la venta de atrás")
        chip("Salió dos veces")
        acc("anulada")
        espera("anular la venta" in texto(".dialog"), "la firma no dice que se anula")
        pin()
        acc("hecho")
        espera("Venta anulada" in texto() and "Nota de crédito" in texto(), "la anulación no genera nota de crédito (RN-07)")
    elif vista == "anular-sin-efectivo":
        tocar_apagado(page, "[data-acc='anulada']", fallas)
        espera(rojos() == ["En la caja solo hay S/ 412.00."], "anula sin tener el efectivo")
        acc("transferir")
        acc("anulada")
        espera("por transferencia" in texto(".dialog"), "la firma no dice cómo vuelve el dinero")
    elif vista == "ya-devuelto":
        espera(page.locator("[data-linea='1']").is_disabled() and page.locator("[data-acc='anular']").count() == 0, "deja devolver dos veces")
    elif vista in ("fuera-de-plazo", "otra-tienda", "ya-anulada"):
        espera(page.locator("[data-linea]:not(:disabled)").count() == 0, "deja devolver una venta que no se puede")
    elif vista == "sin-internet":
        espera(page.locator("[data-acc='escanea']").count() == 0, "deja devolver sin internet (RF-OFF-08)")
    else:
        return
    page.goto(url)


def verificar_separacion(page, fallas):
    """CU-23, RN-34, RN-36 a 38, RF-SEC-13: solo sale el equipo guardado, se descuenta el adelanto y firma quien atendió."""
    if "pos-cobro-separacion.html" not in page.url:
        return
    vista = page.locator(".screen").get_attribute("data-vista")

    def espera(condicion, mensaje):
        if not condicion:
            fallas.append(f"separación: {mensaje}")

    def texto(sel=".esc2"):
        return page.locator(sel).inner_text().replace("\u00a0", " ")

    def rojos():
        return [x.replace("\u00a0", " ") for x in page.locator(".falta:visible").all_inner_texts()]

    def hay(acc):
        return page.locator(f"[data-acc='{acc}']").count() > 0

    def acc(a):
        page.click(f"[data-acc='{a}']")

    def pin(n="123456"):
        page.keyboard.type(n)

    espera(page.locator(".mueve .sigue:visible").count() <= 1, "hay más de un botón principal")
    espera(page.locator("button:disabled:visible").count() == 0, "hay un botón apagado")
    if vista == "lista":
        filas = page.locator("[data-sep]")
        espera(filas.count() == 6 and "Julio" in filas.first.inner_text() and "Vence hoy" in filas.first.inner_text(), "lo que vence antes no va primero")
        for tab, n in (("tienda", 4), ("confirmar", 1), ("vencida", 1)):
            page.click(f"[data-tab='{tab}']")
            espera(filas.count() == n, f"la lista «{tab}» no muestra {n}")
        espera("S/ 359.80" in texto(".seps li") and "Devolver" in texto(".seps li"), "la vencida no dice cuánto se devuelve")
        for q in ("SEP-2027-000118", "72841903", "987120455", "rosa"):
            page.fill("#q", q)
            espera(filas.count() == 1 and "Rosa" in texto(".seps"), f"no encuentra con {q}")
        # de principio a fin: elegir, leer el IMEI, pagar en efectivo y PIN de quien atendió
        filas.first.locator("button").click()
        espera("S/ 2 879.20" in texto("[data-abajo]"), "no descuenta el adelanto (RN-37)")
        espera(page.locator("[data-medio]").count() == 0, "deja cobrar sin leer el IMEI (RN-01)")
        acc("lee")
        page.click("[data-da='300000']")
        espera("Diego, pon tu PIN" in texto(), "no sale elegido el vendedor del lead (RN-34)")
        espera("Entrega" not in texto(), "entrega sin el PIN del vendedor (RF-SEC-13)")
        pin()
        espera("S/ 120.80" in texto("[data-vuelto]") and "Boleta" in texto(".hoy"), "no dice el vuelto o no sale la boleta")
        espera("719.80" in texto(".sumas") and "2 879.20" in texto(".sumas") and "3 599.00" in texto("[data-abajo]"), "la boleta no suma el adelanto y lo pagado")
        espera("08/03/2028" in texto(), "no dice la garantía (RN-03)")
        acc("enviar")
        espera("Enviado" in texto(".hechos") and not hay("enviar"), "no confirma el envío")
        acc("a-lista")
        acc("escanea")
        espera("DNI: debe ser el 72841903" in texto() and "Cobra S/ 2 879.20" in texto("h1"), "al escanear la caja no pide el DNI o no pasa a cobrar")
    elif vista == "buscar-nada":
        espera("No tiene nada separado" in texto(), "no dice que no la encontró")
    elif vista == "equipo-otro":
        espera("4882" in texto(), "no dice en qué termina el IMEI guardado")
    elif vista == "efectivo-otro":
        for _ in range(4):
            page.keyboard.press("Backspace")
        pin("1000")
        acc("recibir")
        espera("Faltan S/ 1 879.20" in texto("h1"), "pagar una parte en efectivo no deja el resto por cobrar")
        espera(hay("sin-pagos"), "con efectivo no deja empezar el pago otra vez")
    elif vista == "tarjeta":
        acc("entro")
        espera("pon tu PIN" in texto(), "tras la tarjeta no pide el PIN")
        espera(not hay("sin-pagos"), "deja borrar un cobro de tarjeta que ya pasó")
    elif vista == "una-parte":
        acc("recibir")
        espera("S/ 500.00" in texto(".hace"), "el QR no lleva el monto elegido")
        acc("entro")
        espera("Faltan S/ 2 379.20" in texto("h1") and not hay("sin-pagos"), "no resta la parte pagada o deja borrarla")
        espera(not hay("agregar") and not hay("devuelve"), "deja agregar o cancelar con un pago ya hecho")
    elif vista == "una-parte-falta":
        espera(rojos() == ["Escribe cuánto paga."], f"sin monto avisa {rojos()}")
        pin("9")
        espera(rojos() == [], "el rojo no se quita al escribir")
        pin("000")
        tocar_apagado(page, "[data-acc='recibir']", fallas)
        espera(rojos() == ["Solo falta pagar S/ 2 879.20."], "deja cobrar de más por Yape")
    elif vista == "agregar-falta":
        espera(rojos() == ["Elige un producto o escanéalo."], f"sin producto avisa {rojos()}")
        page.click("[data-mas='mica']")
        espera(rojos() == [], "el rojo no se quita al elegir")
        acc("agregado")
        espera("S/ 2 914.20" in texto("[data-abajo]") and "S/ 2 914.20" in texto("h1"), "no suma el producto a lo que falta")
        page.click("[data-saca='mica']")
        espera("S/ 2 879.20" in texto("[data-abajo]"), "no deja quitar el producto")
        acc("agregar")
        page.click("[data-modo='false']")
        page.click("[data-mas='mica']")
        acc("agregado")
        espera("S/ 2 879.20" in texto("[data-abajo]") and "en otra venta" in texto(".hoy"), "en otra venta cambia el cobro de la separación")
        page.click("[data-da='287920']")
        pin()
        espera("Cobrar lo demás" in texto(), "tras entregar no pasa a la otra venta")
    elif vista == "vendedor":
        page.click("[data-quien='Andrea Quispe']")
        pin("000000")
        espera("Andrea, pon tu PIN" in texto() and "Quedan 4 intentos" in texto(), "no cambia de persona o no avisa el PIN incorrecto")
    elif vista == "listo-factura":
        espera("Factura" in texto(".hoy") and "RUC" in texto(".hoy"), "a una empresa no le sale factura")
    elif vista == "ya-no":
        espera("S/ 719.80" in texto(".dialog") and "Yape o Plin" in texto(".dialog"), "no dice cuánto se devuelve ni por dónde (RN-36)")
        espera("Patricia" in texto(".dialog h2"), "no firma quien alcanza el límite")
        pin("000000")
        espera("Quedan 4 intentos" in texto(".dialog"), "no avisa el PIN incorrecto")
        pin()
        espera("Devuelve S/ 719.80" in texto() and "Falta pagar" not in texto(), "tras la firma no pide enviar el dinero")
        acc("transferir")
        espera("Haz una transferencia" in texto(), "no pasa a transferencia")
        acc("devuelto")
        espera("Separación cancelada" in texto() and "Nota de crédito" in texto(".hoy"), "la cancelación no deja nota de crédito (RN-07)")
    elif vista == "ya-no-favor":
        pin()
        espera("Le queda a favor" in texto(".hoy") and "S/ 1 059.80" in texto("[data-abajo]"), "no deja el saldo a favor que aceptó (RN-36)")
    elif vista == "vencida":
        espera(not hay("lee"), "deja cobrar una separación vencida (RN-38)")
        acc("devuelve")
        pin()
        acc("devuelto")
        espera("Adelanto devuelto" in texto(), "no termina de devolver el adelanto")
    elif vista == "otra-tienda":
        espera(not hay("lee") and not hay("de-aqui"), "deja cobrar un equipo que no está aquí")
        espera("Hasta el 09/03" in texto(), "recogerlo allá no guarda su fecha límite")
        acc("trasladar")
        espera("Traslado pedido a Miraflores" in texto() and "Llega mañana, 09/03" in texto(), "no pide el traslado o no dice cuándo llega (RF-INV-06)")
        espera("Sofía lo recoge hasta el 10/03" in texto(), "el traslado no le deja un día desde que llega (RN-38)")
    elif vista == "traslado-cancelado":
        espera(not hay("lee") and "se canceló" in texto("h1"), "deja cobrar un equipo que ya no llega")
        espera(page.locator(".hechos li").count() == 3 and hay("trasladar") and hay("enviar") and hay("devuelve"), "no deja elegir otro igual, recogerlo allá o su adelanto (RN-36)")
        acc("trasladar")
        espera("Traslado pedido a San Isidro" in texto() and "Raúl lo recoge hasta el 10/03" in texto() and "Está en San Isidro" in texto(".hoy"), "no pide el traslado de otro igual")
        acc("a-lista")
        page.click("[data-tab='tienda']")
        espera("Raúl" in page.locator("[data-sep]").first.inner_text() and "Se canceló su traslado" in page.locator("[data-sep]").first.inner_text(), "el traslado cancelado no va primero")
        ines = page.locator("[data-sep]", has_text="Inés").inner_text().replace("\u00a0", " ")
        espera("S/ 1 059.80" in ines and "Por devolver" in ines and "No hay otro" in ines, "la lista no dice que a Inés se le devuelve todo")
        page.locator("[data-sep]").first.click()
        acc("devuelve")
        espera("Se devuelve todo" in texto(".dialog") and "a favor" not in texto(".dialog"), "aceptó saldo a favor y no se le devuelve todo (RN-36)")
        pin()
        ade = page.evaluate("Math.round(PRODUCTOS.find((p) => p.id === 'ip15').v[0].pub * 20 / 100)")
        espera(f"S/ {ade / 100:.2f}" in texto("h1"), "no devuelve el adelanto completo")
        acc("devuelto")
        espera("Adelanto devuelto" in texto() and "a favor" not in texto(), "no termina de devolver el adelanto")
    elif vista == "traslado-sin-otro":
        espera(not hay("lee") and not hay("trasladar") and "no hay otro igual" in texto(), "ofrece un equipo que no hay")
        espera("Falta pagar" not in texto(".hoy") and "S/ 1 059.80" in texto("[data-abajo]"), "pide pagar un equipo que no hay")
        acc("devuelve")
        pin()
        acc("devuelto")
        espera("Adelanto devuelto" in texto(), "no termina de devolver el adelanto")
    elif vista == "otra-tienda-hay":
        espera(not hay("lee") and not hay("trasladar"), "habiendo uno igual aquí, ofrece traerlo de otra tienda")
        acc("de-aqui")
        espera("5020" not in texto(".hoy"), "dice el IMEI antes de leerlo")
        acc("lee")
        espera("5020" in texto(".hoy") and "S/ 2 879.20" in texto("[data-abajo]"), "no cobra el equipo de esta tienda con el mismo precio")
        page.click("[data-da='287920']")
        espera("si atendiste a Teresa" in texto(), "sale elegido un vendedor que no está en esta tienda")
    elif vista in ("por-confirmar", "ya-entregada"):
        espera(not hay("lee") and not hay("devuelve"), "deja cobrar una separación que no se puede")
    elif vista == "sin-internet":
        espera(hay("lee") and not hay("devuelve"), "sin internet no deja cobrar o deja devolver dinero (RF-OFF-08)")
    elif vista == "sin-internet-cobrar":
        espera(texto(".medl").count("Se revisa después") == 2 and not hay("devuelve"), "no avisa qué pagos se revisan después o deja devolver")
    elif vista == "sin-internet-listo":
        espera("vuelva internet" in texto() and not hay("enviar"), "sin internet ofrece enviar la boleta")


def verificar_reparacion(page, fallas):
    """RF-SRV-07, CU-14, RF-WAR-09, RF-SEC-13: se cobra lo que entregó el taller, con su precio, y solo un producto pide PIN."""
    if "pos-cobro-reparacion.html" not in page.url:
        return
    url, vista = page.url, page.locator(".screen").get_attribute("data-vista")

    def espera(condicion, mensaje):
        if not condicion:
            fallas.append(f"reparación: {mensaje}")

    def texto(sel=".esc2"):
        return page.locator(sel).inner_text().replace("\u00a0", " ")

    def rojos():
        return [x.replace("\u00a0", " ") for x in page.locator(".falta:visible").all_inner_texts()]

    def hay(acc):
        return page.locator(f"[data-acc='{acc}']").count() > 0

    def acc(a):
        page.click(f"[data-acc='{a}']")

    espera(page.locator(".mueve .sigue:visible").count() <= 1, "hay más de un botón principal")
    espera(page.locator("button:disabled:visible").count() == 0, "hay un botón apagado")
    if vista == "lista":
        filas = page.locator("[data-orden]")
        espera(filas.count() == 5 and "Hugo" in filas.first.inner_text() and "Hace 9 días" in filas.last.inner_text(), "lo que acaba de entregar el taller no va primero")
        page.click("[data-tab='taller']")
        espera(filas.count() == 4 and page.locator(".seps .btn--cobra").count() == 0, "deja cobrar lo que sigue en el taller")
        for q in ("OS-2027-0395", "919 554 370", "hugo", "motorola"):
            page.fill("#q", q)
            espera(filas.count() == 1 and "Hugo" in texto(".seps"), f"no encuentra con {q}")
        # de principio a fin: elegir, cobrar en efectivo y entregar, sin PIN porque no hay producto
        filas.first.locator("button").click()
        espera("Cobra S/ 180.00" in texto("h1") and "120.00" in texto(".llevas") and "60.00" in texto(".llevas"), "no suma repuestos y mano de obra")
        espera("370" in texto(".mueve .baja"), "no dice cómo reconocer al cliente")
        page.click("[data-da='20000']")
        espera("S/ 20.00" in texto("[data-vuelto]") and "Boleta" in texto(".hoy"), "no dice el vuelto, no sale la boleta o pide un PIN de más")
        espera("08/09/2027" in texto(".hechos"), "la garantía de la reparación no es de 90 días (RF-WAR-09)")
        espera("su cargador y funda" in texto(".hechos"), "no recuerda entregar lo que dejó el cliente")
        acc("enviar")
        espera("Enviado" in texto(".hechos") and not hay("enviar"), "no confirma el envío")
        acc("termina")
        espera(filas.count() == 4 and "Hugo" not in texto(".seps"), "la reparación pagada sigue por cobrar")
        page.fill("#q", "hugo")
        espera("Ya se pagó" in texto(".seps") and page.locator(".seps .btn--cobra").count() == 0, "deja cobrar dos veces")
    elif vista == "buscar-nada":
        espera("No tiene nada en reparación" in texto(), "no dice que no la encontró")
    elif vista == "efectivo-otro":
        for _ in range(3):
            page.keyboard.press("Backspace")
        page.keyboard.type("100")
        acc("recibir")
        espera("Faltan S/ 80.00" in texto("h1") and hay("sin-pagos"), "pagar una parte no deja el resto por cobrar")
        espera(not hay("agregar") and not hay("factura"), "deja cambiar la cuenta con un pago ya hecho")
    elif vista == "una-parte":
        acc("recibir")
        acc("entro")
        espera("Faltan S/ 80.00" in texto("h1") and not hay("sin-pagos"), "no resta la parte pagada o deja borrarla")
    elif vista == "una-parte-falta":
        espera(rojos() == ["Escribe cuánto paga."], "no dice que falta el monto")
        page.keyboard.type("999")
        tocar_apagado(page, "[data-acc='recibir']", fallas)
        espera(rojos() == ["Solo falta pagar S/ 180.00."], "deja cobrar de más con Yape")
    elif vista == "tarjeta":
        acc("entro")
        espera("Entrega el equipo" in texto("h1") and not hay("sin-pagos"), "tras la tarjeta no pasa a entregar")
    elif vista == "dni":
        espera("S/ 700.00" in texto() and not page.locator("[data-medio]").count(), "deja cobrar más de S/ 700 sin DNI")
        page.keyboard.type("1236")
        espera("Cobra S/ 800.00" in texto("h1") and "DNI 45871236" in texto(".hoy"), "con el DNI completo no pasa a cobrar")
    elif vista == "factura":
        page.keyboard.type("20999000127")
        espera("Cobra S/ 420.00" in texto("h1") and "RUC 20999000127" in texto(".hoy"), "con el RUC de un cliente no pasa a cobrar")
        acc("boleta")
        espera("RUC" not in texto(".hoy"), "no deja volver a la boleta")
    elif vista == "factura-mal":
        espera("mal escrito" in texto(".pide") and not page.locator("[data-medio]").count(), "acepta un RUC mal escrito")
    elif vista == "factura-nueva-falta":
        espera(rojos() == ["Escribe la razón social.", "Escribe la dirección."], "no marca lo que falta de la empresa")
        page.fill("[data-emp='n']", "Librería Sol E.I.R.L.")
        page.fill("[data-emp='dir']", "Av. Sol 120, Lima")
        espera(rojos() == [], "lo rojo no se va al escribir")
        acc("guarda-empresa")
        espera("Librería Sol" in texto(".hoy") and "RUC 20999000208" in texto(".hoy") and "Cobra" in texto("h1"), "no guarda la empresa nueva")
    elif vista == "agregar-falta":
        espera(rojos() == ["Elige un producto o escanéalo."], "no dice que falta elegir el producto")
        page.click("[data-mas='cable']")
        acc("agregado")
        espera("Cobra S/ 219.00" in texto("h1"), "no suma el producto")
        page.click("[data-da='21900']")
        espera("¿Quién vendió" in texto("h1") and "Entrega" not in texto(), "entrega un producto sin saber quién lo vendió (RF-SEC-13)")
        page.keyboard.type("1")
        espera("Primero toca quién vendió." in texto(".pide"), "no dice que falta elegir quién vendió")
        page.click("[data-quien='Andrea Quispe']")
        page.keyboard.type("000000")
        espera("PIN incorrecto" in texto(".pide"), "acepta un PIN incorrecto")
        page.keyboard.type("123456")
        espera("Entrega el equipo" in texto("h1") and "Cable" in texto(".hechos"), "con el PIN no pasa a entregar todo")
    elif vista == "agregado":
        page.click("[data-saca='cable']")
        espera("Cobra S/ 180.00" in texto("h1"), "no deja quitar el producto")
    elif vista == "listo-factura":
        espera("Factura F001" in texto(".hoy") and "Factura por WhatsApp" in texto(".hechos"), "no sale la factura")
    elif vista in ("falta-traer", "en-reparacion", "espera-respuesta", "en-garantia", "ya-cobrada"):
        espera(page.locator("[data-medio], .btn--cobra").count() == 0, "deja cobrar una reparación que no toca")
    elif vista == "sin-internet-cobrar":
        espera(page.locator(".medl small", has_text="Se revisa después").count() == 2, "sin internet no avisa que el pago se revisa después")
    elif vista == "sin-internet-listo":
        espera("se enviará sola" in texto(".hechos") and not hay("enviar"), "sin internet ofrece enviar por WhatsApp")
    else:
        return
    page.goto(url)


def verificar_por_revisar(page, fallas):
    """CU-02 (4a y 4b), CU-12, RN-02, RN-22 y RN-38: ninguna venta se pierde y cada choque se decide con el PIN de quien tiene el permiso."""
    if "pos-por-revisar.html" not in page.url:
        return
    vista = page.locator(".screen").get_attribute("data-vista")

    def espera(condicion, mensaje):
        if not condicion:
            fallas.append(f"por revisar: {mensaje}")

    def texto(sel=".esc2"):
        return page.locator(sel).inner_text().replace("\u00a0", " ")

    def acc(a):
        page.click(f"[data-acc='{a}']")

    def abre(caso):
        page.click(f"[data-caso='{caso}'] button")

    espera(page.locator(".sigue:visible").count() <= 1, "hay más de un botón principal")
    espera(page.locator("button:disabled:visible").count() == 0, "hay un botón apagado")
    if vista == "enviando":
        espera(page.locator(".va--si").count() == 2 and "Van 2 de 5" in texto(), "no dice cuántas van")
        espera(page.locator(".va--si").last.evaluate("e => e.closest('li').innerText.includes('09:40')"), "no envía primero la más antigua")
        espera(page.locator("[data-acc='a-lista']").count() == 0, "deja revisar antes de terminar de enviar")
    elif vista == "enviadas-revisar":
        espera(page.locator(".va--rev").count() == 2 and "Las 5 ya están guardadas" in texto(), "no dice que ninguna venta se perdió (RF-OFF-04)")
        acc("a-lista")
        espera(page.locator("[data-caso]").count() == 5, "no lleva a la lista")
    elif vista == "lista":
        espera(page.locator("[data-caso]").count() == 5 and page.locator("[data-caso='quien']").count() == 0, "la atribución sale para decidir en la tienda (FR-011)")
        # sin PIN no se decide nada; lo de gerencia solo se mira
        abre("imei")
        espera("Patricia, pon tu PIN" in texto(".dialog"), "deja revisar sin PIN")
        page.keyboard.type("000000")
        espera("Quedan 4 intentos" in texto(".dialog"), "no avisa que el PIN está mal")
        page.keyboard.type("123456")
        # de principio a fin, los cinco casos seguidos y con un solo PIN
        espera(page.locator("[data-falta]").count() == 3 and "Mismo IMEI" in texto(".choque"), "no pregunta cuál falta")
        page.click("[data-falta='1']")
        espera("Marco se llevó el 2041" in texto(), "no propone la segunda venta")
        acc("cambiar")
        espera("Rosa se llevó el 2041" in texto(), "no deja decir que fue el otro cliente")
        acc("corregido")
        espera("356938 07 425204 1" in texto() and "Rosa tiene garantía" in texto(), "la garantía no pasa al IMEI correcto")
        espera(page.locator(".vale--no").count() == 0, "corregir el IMEI anula una venta")
        acc("siguiente")
        espera(page.locator(".dialog").count() == 0 and "JBL" in texto(".choque"), "vuelve a pedir el PIN en cada caso")
        page.click("[data-falta='no']")
        page.click("[data-anula='0']")
        acc("devolver")
        espera("Devuelve S/ 189.00 a Bruno" in texto() and "B101-00000418" in texto(), "no anula la boleta elegida (RN-07)")
        acc("devuelto")
        espera(page.locator(".vale--no").count() == 1 and "Caja 1" in texto(".vale--no"), "no marca la venta anulada")
        acc("siguiente")
        page.keyboard.type("3")
        acc("contado")
        espera("Quedan 3" in texto() and "aprueba" in texto(), "el conteo no pasa por aprobación (RF-INV-07)")
        acc("siguiente")
        acc("guardar")
        espera("K815" in texto() and "sigue igual" in texto(), "no guarda otro para la separación (RN-38)")
        acc("siguiente")
        espera(page.locator("[data-acc='guardar']").count() == 0, "ofrece guardar uno que no hay")
        acc("trasladar")
        espera("Ya no queda nada" in texto() and page.locator("[data-acc='siguiente']").count() == 0, "no avisa que se terminó")
        acc("a-lista")
        espera("No hay nada por revisar" in texto(), "la lista no queda vacía")
        page.click("[data-tab='hechas']")
        espera(page.locator("[data-caso]").count() == 5 and texto(".seps").count("Patricia, hoy") == 5, "no queda quién decidió")
        abre("imei")
        espera("Rosa tiene garantía" in texto(), "lo resuelto cambia al volver a verlo")
    elif vista == "lista-gerencia":
        abre("quien")
        espera(page.locator(".dialog").count() == 0 and "Raúl decide quién vendió" in texto(), "no dice quién lo decide")
        espera("Todavía no hay comisión" in texto() and "ya está guardada" in texto(), "no explica la comisión en espera (RN-22)")
        espera(page.locator(".mueve button").count() == 1, "deja decidir la atribución en la caja (CU-17)")
    elif vista == "sin-internet":
        espera(page.locator("[data-caso]").count() == 0 and "se envían solas" in texto(), "deja revisar sin internet")
    elif vista == "pin":
        page.keyboard.press("Escape")
        espera(page.locator(".dialog").count() == 0 and page.locator(".seps").count() == 1, "Escape no cierra el PIN")
    elif vista == "imei-corregir":
        page.click(".btn--wsp")
        espera("Enviado" in texto(), "no confirma que pidió la foto")
        acc("al-caso")
        page.click("[data-falta='no']")
        acc("devolver")
        espera("Anula el cobro en el terminal" in texto(), "la tarjeta no se devuelve por el terminal")
    elif vista == "doble-devolver":
        acc("transferir")
        espera("Pídele a Bruno su número de cuenta" in texto(), "no deja devolver por transferencia")
        acc("devuelto")
        espera("Transferencia" in texto(), "no dice por dónde devolvió")
    elif vista == "contar-falta":
        espera(page.locator(".falta:visible").all_inner_texts() == ["Escribe cuántos quedan. Si no hay, pon 0."], "no dice qué falta (RNF-29)")
        espera(min(t.bounding_box()["width"] for t in page.locator("[data-tecla]").all()) >= 80, "el teclado sale aplastado")
        espera(page.locator("[data-campo='n']").evaluate("e => e === document.activeElement"), "el cursor no va a lo que falta")
        aviso, teclas = page.locator(".falta:visible").bounding_box(), page.locator(".tecl").bounding_box()
        espera(aviso["x"] + aviso["width"] <= teclas["x"], "el aviso se mete en el teclado")
        page.keyboard.type("0")
        espera(page.locator(".falta:visible").count() == 0, "el rojo no se quita al corregir")
        acc("contado")
        espera("No queda ninguno" in texto(), "no acepta cero")
    elif vista == "separado":
        acc("devolver")
        espera("Devuelve S/ 109.80 a Hugo" in texto(), "no devuelve todo el adelanto")
        acc("devuelto")
        espera("Hugo" in texto(".vale--no") and "Elsa" not in texto(".vale--no"), "anula la venta en vez de la separación")


def verificar_personal(page, fallas):
    """CU-15, RF-REM-01 y 02: colaboradores, sueldo vigente e historial (RN-13), calculadora, permisos (RNF-20) y campos en rojo (RNF-29)."""
    if "web-personal.html" not in page.url:
        return
    url, vista = page.url, page.locator(".screen").get_attribute("data-vista")

    def espera(condicion, mensaje):
        if not condicion:
            fallas.append(f"personal: {mensaje}")

    def texto(sel=".side"):
        return page.locator(sel).inner_text().replace("\u00a0", " ")

    def rojos():
        return page.locator(".falta:visible").all_inner_texts()

    def hay(sel):
        return page.locator(sel).count()

    def elegir(nombre, valor):
        page.locator(f"[name={nombre}][value='{valor}']").check(force=True)

    def mover(barra, valor):
        page.eval_on_selector(barra, "(b, v) => { b.value = v; b.dispatchEvent(new Event('input', { bubbles: true })) }", valor)

    espera(hay(".screen .btn--pri:visible") <= 1 or hay(".scrim:visible"), "hay más de un botón principal")
    espera(hay(".screen button:disabled") == 0, "hay un botón apagado")
    if vista != "historial":
        espera("mínimo" not in texto(".screen"), "habla del sueldo mínimo, que la tienda no completa")
    if vista == "colaboradores":
        espera(hay("[data-g]") == 9 and "Rocío Salazar" in page.locator("[data-g]").first.inner_text(), "no salen los 9, primero a quien le falta algo")
        espera("S/ 768.00" in texto(), "la comisión del mes no es el 2 % de 38 400")
        for filtro, n in (("sueldo", 1), ("vender", 2), ("fuera", 1), ("", 9)):
            page.click(f"[data-f='{filtro}']")
            espera(hay("[data-g]") == n, f"el filtro {filtro or 'todos'} no muestra {n}")
        page.fill("#q", "46120957")
        espera(hay("[data-g]") == 1 and "Diego Ramos" in texto(), "no encuentra por DNI")
        page.click("[data-historial]")
        espera(hay(".pasado li") == 3 and "30 sep 2026" in texto(".dialog"), "el historial no cierra el sueldo anterior el día previo")
        page.keyboard.press("Escape")
        espera(page.evaluate("'historial' in document.activeElement.dataset"), "al cerrar, el cursor no vuelve al botón")
    elif vista == "una-tienda":
        espera(hay("[data-g]") == 3, "Miraflores no muestra a sus 3")
    elif vista == "cambio-programado":
        espera("S/ 1 300.00" in texto() and "Desde el 1 mar 2027" in texto(), "no separa el sueldo de ahora del que viene")
        page.click("[data-editar]")
        elegir("tipo", "FIJO")
        page.fill("#base", "1300.00")
        espera(not page.locator("#desde").is_visible(), "pregunta la fecha sin cambiar el sueldo")
        page.click("[data-guardar]")
        espera("Se queda con su sueldo" in texto(".hecho") and "mar 2027" not in texto(), "volver al sueldo de ahora no quita el cambio")
    elif vista == "gerente":
        espera(hay("[data-editar], [data-salida], [data-nuevo]") == 0 and hay("[data-historial]") == 1, "el gerente no queda solo en mirar")
    elif vista == "ya-no-trabaja":
        espera(hay("[data-editar], [data-salida]") == 0, "deja cambiar a quien ya salió")
    elif vista == "datos-recursos-humanos":
        espera(hay("#base, #pct, [name=tipo]") == 0 and "lo cambia el administrador" in texto(".screen"), "recursos humanos puede cambiar el sueldo")
        page.fill("#nom", "Diego Ramos Soto")
        page.click("[data-guardar]")
        page.click("[data-historial]")
        espera(hay(".pasado li") == 3 and "Diego Ramos Soto" in texto(".dialog"), "cambiar los datos toca el sueldo")
    elif vista == "cambiar":
        mover("#b-ven", 60000)
        espera(texto("[data-total]") == "S/ 2 400.00", "con 60 000 de ventas no gana 2 400 (ejemplo de la especificación)")
        mover("#b-base", 1500)
        mover("#b-pct", 3)
        espera(page.input_value("#base") == "1500.00" and page.input_value("#pct") == "3", "la barra no cambia el número")
        espera(texto("[data-total]") == "S/ 3 300.00" and "S/ 900.00 más que ahora" in texto("#proy"), "no compara con su sueldo de ahora")
        page.focus("#b-ven")
        page.keyboard.press("ArrowRight")
        espera(texto("[data-ven]") == "S/ 60 100", "la barra no se mueve con el teclado")
        page.fill("#base", "1200")
        page.fill("#pct", "2")
        page.click("[data-guardar]")
        page.click("[data-historial]")
        espera(hay(".pasado li") == 3, "guardar el mismo sueldo agrega otro al historial")
    elif vista == "vende-poco":
        espera(texto("[data-total]") == "S/ 600.00", "con pocas ventas suma algo a su comisión")
    elif vista == "sueldo-falta":
        espera(len(rojos()) == 2, f"fijo más comisión no pide las dos cosas: {rojos()}")
        page.fill("#base", "1200")
        espera(len(rojos()) == 1, "al corregir el sueldo no se quita el rojo")
        page.fill("#pct", "1,5")
        page.click("[data-guardar]")
        espera("Cambios guardados" in texto(".hecho") and "más 1.5 %" in texto(), "no guarda el primer sueldo")
    elif vista == "mes-pagado":
        espera(rojos() == ["Enero ya se pagó. Elige otro día."], f"el mes pagado avisa {rojos()}")
        page.fill("#fecha", "2027-02-10")
        espera(rojos() == [], "una fecha buena sigue en rojo")
    elif vista == "guardado":
        espera("S/ 1 200.00" in texto() and "Desde el 1 mar 2027" in texto() and "S/ 1 300.00" in texto(), "el cambio no espera a su fecha")
    elif vista == "nuevo-falta":
        espera(len(rojos()) == 4, f"no marca los 4 datos: {rojos()}")
        espera(page.evaluate("document.activeElement.id") == "nom", "el cursor no va al primer campo")
        page.fill("#doc", "46120957")
        espera("Es de Diego Ramos." in rojos(), "acepta un DNI repetido")
        espera(page.evaluate("(() => { const d = document.querySelector('.det--datos'); return d.scrollHeight <= d.clientHeight })()"), "con todo en rojo hay que bajar")
    elif vista == "nuevo-lleno":
        page.fill("#entro", "2027-01-11")
        espera("Desde el 1 feb 2027" in texto("#desde"), "ofrece empezar en un mes ya pagado")
        page.click("[data-guardar]")
        espera(hay("[data-g]") == 10 and "S/ 1 200.00" in texto() and "Desde el 1 feb 2027" in texto(), "no crea a la persona con su sueldo de una vez")
        espera("lo crea el administrador" in texto(), "no avisa que todavía no puede vender (RF-REM-01)")
    elif vista == "nuevo-guardado":
        espera(hay("[data-g]") == 10 and "Falta su sueldo" in texto(".hecho"), "no deja el sueldo para después")
    elif vista == "salida-falta":
        espera(rojos() == ["Elige la fecha."], f"sin fecha avisa {rojos()}")
        page.fill("#sale", "2027-02-28")
        espera(rojos() == [], "una fecha buena sigue en rojo")
        page.click("#dlg [data-ok]")
        espera("Salida de Diego Ramos guardada" in texto(".hecho") and hay("[data-g]") == 2, "no guarda la salida")
    page.goto(url)


def verificar_panel_marketing(page, fallas):
    """CU-22, RF-MKT-02 y RF-MKT-15: las cuentas se rehacen aquí desde los datos y se comparan con lo que dice la pantalla."""
    if "web-panel-marketing.html" not in page.url:
        return
    vista = page.locator(".screen").get_attribute("data-vista")
    MES = ("2027-02-07", "2027-03-08")

    def espera(condicion, mensaje):
        if not condicion:
            fallas.append(f"panel de marketing: {mensaje}")

    def texto(sel=".screen"):
        return page.locator(sel).inner_text().replace("\u00a0", " ")

    def hay(sel):
        return page.locator(sel).count()

    def rojos():
        return page.locator(".falta:visible").all_inner_texts()

    def foco():
        return page.evaluate("document.activeElement.id")

    def soles(centimos, decimales=True):
        t = f"{centimos / 100:,.2f}" if decimales else f"{int(centimos / 100 + 0.5):,}"
        return "S/ " + t.replace(",", " ")

    def datos(desde, hasta, **filtros):
        xs = page.evaluate("PERSONAS_MKT.map((x) => ({ ...x, dia: isoDe(x.d) }))")
        # Los envíos a grupos (CU-24) van juntos en una fila; la primera versión no los tiene
        es = lambda x, k, v: x["c"].startswith("envio-") if (k, v) == ("c", "ENVIOS") else x[k] == v
        xs = [x for x in xs if not (vista.startswith("primera-version") and x["c"].startswith("envio-"))]
        return [x for x in xs if desde <= x["dia"] <= hasta and x["est"] != "DESCARTADO" and all(es(x, k, v) for k, v in filtros.items())]

    def ventas(xs):
        return [x for x in xs if x["paso"] == 4 and not x["dev"]]

    menu = page.locator("#riel [data-nombre]").evaluate_all("(xs) => xs.map((x) => x.dataset.nombre)")
    marketing = [x for x in menu if x in ("Campañas", "Leads", "Contactos", "Resultados")]
    espera(marketing == (["Resultados"] if vista == "gerente" else ["Campañas", "Leads", "Contactos", "Resultados"]), f"el menú de marketing muestra {marketing}")

    def fila(clave):
        return f"#filas > [data-fila='{clave}']"

    def escribe(campo, valor):
        """Como una persona: borra, escribe y pasa al siguiente campo."""
        page.click(campo)
        page.keyboard.press("Control+A")
        page.keyboard.press("Delete")
        page.keyboard.type(valor)
        page.keyboard.press("Tab")

    def cuadra(desde, hasta, **filtros):
        """El resumen de arriba, en la lista o en la ficha."""
        xs, v = datos(desde, hasta, **filtros), ventas(datos(desde, hasta, **filtros))
        espera(texto(".codigo__label") == f"{len(v)} {'venta' if len(v) == 1 else 'ventas'}", f"{filtros or 'todo'}: no cuadra cuántas ventas")
        espera(f"De {len(xs)} persona" in texto(".codigo__nota"), f"{filtros or 'todo'}: no cuadra cuántas personas escribieron")
        espera(f"Vendiste\n{soles(sum(x['monto'] for x in v), False)}" in texto(".ident .datos"), f"{filtros or 'todo'}: no cuadra lo vendido")

    def cuadran_filas(dimension, desde, hasta, **filtros):
        """Cada fila de la lista contra los datos, y todas juntas contra el total."""
        total = 0
        for li in page.locator("#filas > li").all():
            clave = li.get_attribute("data-fila")
            xs = datos(desde, hasta, **{**filtros, dimension: clave})
            v, t = ventas(xs), li.inner_text().replace("\u00a0", " ")
            total += len(xs)
            espera(f"{len(xs)} persona" in t and (f"{len(v)} compr" in t if v else "Nadie compró" in t), f"no cuadra la fila «{clave or 'sin'}»")
            espera(soles(sum(x["monto"] for x in v), False) in t, f"no cuadra lo vendido en la fila «{clave or 'sin'}»")
        espera(total == len(datos(desde, hasta, **filtros)), "la lista no suma lo mismo que el total")

    def cuadra_camino(**filtros):
        xs = datos(*MES, **filtros)
        pasos = [len(xs), len([x for x in xs if x["paso"] >= 3]), len(ventas(xs))]
        espera([int(n) for n in page.locator(".mk-pasos b").all_inner_texts()] == pasos, f"{filtros or 'todo'}: no cuadra el camino hasta la venta")
        pie = texto(".mk-pie") if hay(".mk-pie") else ""
        for estado, palabra in (("ABIERTO", "sigue"), ("SEPARADO", "separ")):
            n = len([x for x in xs if x["est"] == estado])
            espera((f"{n} {palabra}" in pie) if n else (palabra not in pie), f"{filtros or 'todo'}: no cuadra cuántas personas quedan en camino")

    espera(hay(".screen button:disabled") == 0, "hay un botón apagado")
    espera(page.evaluate("document.querySelector('#main').scrollWidth <= document.querySelector('#main').clientWidth"), "algo se sale por la derecha")
    # Pocos datos a la vez: lo pidió el dueño al revisar la pantalla (2026-12-23)
    espera(hay(".ident .datos dd") <= 3, "el resumen tiene más de tres datos")
    espera(hay(".mk-ficha .bloque") in (0, 2) and hay(".mk-pasos li") in (0, 3), "la ficha tiene más de dos partes o más de tres pasos")
    if hay("#filas"):
        espera(page.evaluate("(() => { const t = document.querySelector('#filas'); return t.scrollHeight <= t.clientHeight + 1 })()"), "la lista no entra completa")
    if hay(".mk-ficha"):
        espera(page.evaluate("[...document.querySelectorAll('.bloque')].every((b) => b.scrollHeight <= b.clientHeight + 1 && b.scrollWidth <= b.clientWidth + 8)"), "la ficha no entra completa")
    if hay("#dlg:visible"):
        espera(page.evaluate("document.querySelector('#main').inert && document.querySelector('#dlg').contains(document.activeElement)"), "el cursor puede salir de la ventana")

    if vista == "resultados":
        cuadra(*MES)
        cuadran_filas("c", *MES)
        # Sin nada anotado del Mes gamer, su costo no se inventa ni entra al total
        con = [x for x in datos(*MES) if x["c"] and x["c"] != "GAMER-MAR27"]
        gasto = page.evaluate("""() => { const D = 864e5, d = (s) => Date.parse(s) / D, a = d('2027-02-07'), b = d('2027-03-08');
            return GASTOS.reduce((t, [, , x, y, m]) => t + m * Math.max(0, Math.min(b, d(y)) - Math.max(a, d(x)) + 1) / (d(y) - d(x) + 1), 0) }""")
        t = texto(".ident .datos")
        espera(f"Gastaste, sin Mes gamer\n{soles(gasto, False)}" in t and f"Costó cada venta\n{soles(gasto / len(ventas(con)))}" in t, "no cuadra el gasto o lo que costó cada venta")
        espera(hay(".pildora--ya[data-gasto]") == 1 and hay(fila("GAMER-MAR27") + " [data-gasto]") == 1, "no pide el gasto que falta en su fila")
        espera(texto(fila("")).count("S/") == 1, "a quien llegó sin anuncio le pone un costo")
        espera(hay("[data-tab='t'] .mk-ojo") == 1 and hay(".mk-ojo") == 1, "no avisa que una sucursal demora")
        # Las barras se comparan entre sí: el largo es cuántas personas, lo pintado cuántas compraron
        largos = page.evaluate("[...document.querySelectorAll('#filas .barra')].map((b) => b.offsetWidth)")
        n = [len(datos(*MES, c=c)) for c in page.evaluate("[...document.querySelectorAll('#filas > li')].map((l) => l.dataset.fila)")]
        espera(all(abs(w / largos[0] - x / n[0]) < 0.01 for w, x in zip(largos, n)), "el largo de las barras no corresponde a cuántas personas")
        # Los envíos a grupos ocupan una sola fila
        espera(hay("#filas [data-id='ENVIOS']") == 1 and hay("#filas [data-id^='envio-']") == 0, "los envíos a grupos no van juntos en una fila")
        # Abrir una fila y volver deja el cursor donde estaba
        page.click("[data-id='VERANO27']")
        espera(texto("h1") == "Liquidación de verano", "al tocar una campaña no abre su ficha")
        cuadra(*MES, c="VERANO27")
        page.click("[data-volver]")
        espera(page.evaluate("document.activeElement.dataset.id") == "VERANO27", "al volver, el cursor no queda en la campaña")
        page.click("[data-tab='k']")
        cuadran_filas("k", *MES)
        page.click("[data-tab='t']")
        cuadran_filas("t", *MES)
        page.click("[data-per='7']")
        cuadra("2027-03-02", "2027-03-08")
        page.click(".ident [data-abre]")
        espera(texto("h1") == "Todos los resultados", "«Ver detalle» no abre el detalle de todo")
        page.click("[data-exportar]")
        espera("sin nombres ni teléfonos" in texto("#aviso"), "la descarga no dice que va sin datos personales")
    elif vista in ("siete-dias", "este-mes", "febrero", "gerente"):
        fechas = {"siete-dias": ("2027-03-02", "2027-03-08"), "este-mes": ("2027-03-01", "2027-03-08"), "febrero": ("2027-02-01", "2027-02-28")}.get(vista, MES)
        cuadra(*fechas)
        cuadran_filas("c", *fechas)
        if vista == "gerente":
            espera(hay("[data-gasto]") == 0 and hay("a[href='web-leads.html']") == 0 and "Falta gasto" in texto(fila("GAMER-MAR27")), "el gerente no queda solo en mirar")
            page.click("[data-id='ENVIOS']")
            page.click("[data-id='envio-1']")
            espera(hay(".head a, .head [data-gasto]") == 0, "el gerente puede entrar al grupo o tocar su gasto")
            page.click("[data-volver]")
            page.click("[data-volver]")
            page.click("[data-tab='t']")
            page.click("[data-id='SIS']")
            espera(hay(".head a") == 0, "el gerente puede repartir leads desde la ficha")
    elif vista == "por-sucursal":
        cuadran_filas("t", *MES)
        espera(hay("#filas [data-abre]") == 3 and "Sin sucursal todavía" in texto(fila("")), "no separa a quien todavía no tiene sucursal")
        espera("Falta gasto" in texto(fila("CEN")), "Centro muestra un costo sin tener todo su gasto")
        espera(hay("#filas .pildora--ya") == 1 and "22 min" in texto(fila("SIS")), "no marca la sucursal que demora")
    elif vista == "por-canal":
        cuadran_filas("k", *MES)
    elif vista == "una-sucursal":
        cuadra(*MES, t="SIS")
        cuadran_filas("c", *MES, t="SIS")
        espera("Solo San Isidro" in texto(".head") and hay(".filtro--con") == 1 and "Su parte del gasto" in texto(".ident"), "no se nota que hay un filtro puesto")
        page.click("[data-id='VERANO27']")
        cuadra(*MES, c="VERANO27", t="SIS")
        espera("San Isidro" in texto(".head"), "la ficha no dice que sigue el filtro")
    elif vista == "filtrar":
        # Cada cambio se aplica al momento, sin botón y sin cerrar el filtro
        page.select_option("#f-canal", "ig")
        cuadra(*MES, k="ig")
        page.select_option("#f-suc", "MIR")
        cuadra(*MES, k="ig", t="MIR")
        espera(page.evaluate("document.querySelector('#filtro').open") and "Solo Instagram, Miraflores" in texto(".head"), "al elegir se cierra el filtro o no dice qué está puesto")
        escribe("#f-de", "")
        espera(rojos() == ["Pon desde qué día."], "no pide el primer día")
        escribe("#f-de", "31/02/2027")
        espera(rojos() == ["Escríbela así: 07/03/2027."], "acepta un día que no existe")
        cuadra(*MES, k="ig", t="MIR")
        escribe("#f-de", "01/02/2027")
        espera(foco() == "f-a" and rojos() == [], "al corregir la fecha se pierde el cursor o sigue el rojo")
        escribe("#f-a", "28/02/2027")
        cuadra("2027-02-01", "2027-02-28", k="ig", t="MIR")
        espera("1 al 28 feb" in texto(".head .segmentos"), "no dice qué fechas están puestas")
        page.keyboard.press("Escape")
        espera(not page.evaluate("document.querySelector('#filtro').open") and page.evaluate("document.activeElement.tagName") == "SUMMARY", "Escape no cierra el filtro")
        page.click("#filtro summary")
        page.click("[data-limpiar]")
        cuadra(*MES)
    elif vista == "filtrar-mal":
        espera(rojos() == ["Ese día todavía no llega.", "Tiene que ser después del primer día."], "no marca las dos fechas")
        cuadra(*MES)
    elif vista.startswith("detalle"):
        filtros = {"detalle-campana": {"c": "VERANO27"}, "detalle-falta-gasto": {"c": "GAMER-MAR27"}, "detalle-sin-campana": {"c": ""}, "detalle-canal": {"k": "wsp"}, "detalle-sucursal": {"t": "SIS"}}.get(vista, {})
        cuadra(*MES, **filtros)
        cuadra_camino(**filtros)
        if hay(".mk-tabla"):
            filas = [[int(n) for n in f.locator("span[role='cell']").all_inner_texts()] for f in page.locator(".mk-tabla .utm__row:not(.utm__row--head)").all()]
            espera([sum(c) for c in zip(*filas)] == [len(datos(*MES, **filtros)), len(ventas(datos(*MES, **filtros)))], "la tabla de la ficha no suma lo mismo que el total")
        if vista == "detalle":
            espera("Plazo, 15 min" in texto(".mk-h2") and hay(".mk-esperas .tarde") == 1, "no compara la espera con el plazo")
        elif vista == "detalle-sucursal":
            espera(page.locator(".head a").get_attribute("href") == "web-leads.html" and "Responde en\n22 min" in texto(".ident"), "no dice que demora o no lleva a repartir los leads")
        elif vista == "detalle-sin-campana":
            espera(hay(".ident .datos dd") == 1, "a quien llegó sin anuncio le pone un costo")
        elif vista == "detalle-falta-gasto":
            espera("Gastaste\nFalta anotar" in texto(".ident") and hay(".ident .datos dd") == 2, "muestra un costo sin tener el gasto")
            page.click(".head [data-gasto]")
            espera(page.input_value("#g-camp") == "GAMER-MAR27", "no propone la campaña de la ficha")
            page.keyboard.press("Escape")
            espera(hay("#dlg:visible") == 0 and page.evaluate("'gasto' in document.activeElement.dataset"), "al cerrar, el cursor no vuelve al botón")
    elif vista == "envios":
        cuadra(*MES, c="ENVIOS")
        cuadra_camino(c="ENVIOS")
        # Lo mismo que se ve en Contactos: a cuántos llegó, cuántos escribieron y cuántos compraron
        usos = {f"envio-{u['id']}": u for u in page.evaluate("USOS")}
        filas = page.locator(".mk-tabla--env .utm__row:not(.utm__row--head)").all()
        for f in filas:
            clave, n = f.locator("button").get_attribute("data-id"), [int(x) for x in f.locator("span[role='cell']").all_inner_texts()]
            espera(n == [usos[clave][k] for k in ("personas", "escribio", "compro")], f"{clave} no dice lo mismo que Contactos")
            espera(len(datos("2027-01-01", "2027-03-08", c=clave)) == usos[clave]["escribio"], f"{clave} no tiene a todos los que escribieron")
        espera(len(filas) == len([u for u in usos.values() if u["d"] < 30]), "falta un envío de estas fechas")
        gasto = sum(usos[k]["personas"] * 26 for k in usos if usos[k]["tipo"] == "wsp" and usos[k]["d"] < 30) + 37500
        espera(f"Gastaste\n{soles(gasto, False)}" in texto(".ident") and f"Costó cada venta\n{soles(gasto / len(ventas(datos(*MES, c='ENVIOS'))))}" in texto(".ident"), "no cuadra lo que costaron los envíos")
        page.click("[data-id='envio-3']")
        espera(texto("h1") == "Vieron Apple y no compraron" and "ya llegó a tienda" in texto(".globo"), "al tocar un envío no abre su ficha")
        page.click("[data-volver]")
        espera(texto("h1") == "Envíos a grupos" and page.evaluate("document.activeElement.dataset.id") == "envio-3", "al volver no queda en el envío que se miró")
        # Si a los anuncios les falta un día, se pide ahí mismo y no se inventa el costo
        page.evaluate("GASTOS.filter((g) => g[0] === 'envio-1').forEach((g) => GASTOS.splice(GASTOS.indexOf(g), 1))")
        page.click("[data-volver]")
        espera(texto("h1") == "Resultados" and "Anotar gasto" in texto(fila("ENVIOS")), "la fila no pide el gasto de los anuncios")
        page.click("[data-id='ENVIOS']")
        espera("Gastaste, sin unos anuncios" in texto(".ident"), "no dice que falta el gasto de los anuncios")
        page.click(".head [data-gasto]")
        espera(page.input_value("#g-camp") == "envio-1" and "24 feb al 7 mar, falta anotar" in texto("#g-que option:checked"), "no propone los anuncios que faltan")
        espera(page.locator("#g-camp option").all_inner_texts()[-1] == "Anuncios, Vieron Apple y no compraron" and page.locator("#g-camp option").count() == 6, "pide a mano el gasto de los mensajes de WhatsApp")
    elif vista in ("envio", "envio-anuncios"):
        clave = {"envio": "envio-3", "envio-anuncios": "envio-1"}[vista]
        uso = page.evaluate("(n) => USOS.find((u) => `envio-${u.id}` === n)", clave)
        cuadra(*MES, c=clave)
        espera([int(n) for n in page.locator(".mk-pasos b").all_inner_texts()] == [uso["personas"], uso["escribio"], uso["compro"]], "el camino no compara a cuántos llegó con cuántos escribieron y compraron")
        espera(hay(".head [data-gasto]") == (1 if vista == "envio-anuncios" else 0), "pide a mano el gasto de WhatsApp o no deja corregir el de los anuncios")
        page.click(".head a")
        page.wait_for_selector(".screen[data-vista='grupo']")
        espera(page.locator("h1").inner_text() == "Vieron Apple y no compraron", "«Ver el grupo» no abre ese grupo")
    elif vista == "anotar-gasto":
        espera("5 al 7 mar, falta anotar" in texto("#g-que option:checked") and hay("#de") == 0 and foco() == "g-tik", "no propone los días que faltan con el cursor en el monto")
        page.fill("#g-tik", "abc")
        page.fill("#g-ig", "0")
        tocar_apagado(page, "#dlg [data-ok]", fallas)
        espera(rojos() == ["Escribe solo el monto, como 120.50."], "acepta letras o rechaza el cero")
        page.fill("#g-tik", "80.50")
        espera("S/ 80.50" in texto(".mk-suma"), "no suma mientras escribes")
        page.select_option("#g-que", "otras")
        espera(foco() == "de" and page.input_value("#g-tik") == "80.50", "al cambiar las fechas borra los montos")
        page.fill("#de", "05/03/2027")
        page.fill("#a", "08/03/2027")
        tocar_apagado(page, "#dlg [data-ok]", fallas)
        espera(rojos() == ["La campaña corrió hasta el 7 mar."], "acepta días fuera de la campaña")
        page.select_option("#g-que", "falta")
        page.click("#dlg [data-ok]")
        espera("Gasto anotado: S/ 80.50" in texto("#aviso") and hay("#filas [data-gasto]") == 0 and "sin Mes gamer" not in texto(".ident"), "después de anotar sigue pidiendo el gasto")
        espera("S/ 80.50" in texto(fila("GAMER-MAR27")), "la fila no muestra lo que costó su venta")
    elif vista == "anotar-gasto-otras-fechas":
        tocar_apagado(page, "#dlg [data-ok]", fallas)
        espera(rojos()[:2] == ["Pon desde qué día.", "Pon hasta qué día."] and len(rojos()) == 5 and foco() == "de", "no marca todo lo que falta")
    elif vista == "anotar-gasto-falta":
        espera(rojos() == ["Pon el monto. Si no gastaste, pon 0."] * 2 and foco() == "g-tik", "no marca los dos montos vacíos")
    elif vista == "anotar-gasto-repetido":
        espera(rojos() == ["Ya está anotado del 1 al 7 mar."], "deja anotar dos veces los mismos días")
        page.select_option("#g-que", "0")
        espera("Corregir gasto" in texto("#dlg h2") and page.input_value("#g-wsp") == "310.00", "no abre lo ya anotado para corregirlo")
    elif vista == "gasto-anotado":
        espera(aviso_libre(page), "el aviso no va abajo al centro, tapa un botón o no se va solo")
    elif vista == "corregir-gasto":
        antes = page.evaluate("GASTOS.length")
        page.fill("#g-wsp", "400")
        page.click("#dlg [data-ok]")
        espera("Gasto corregido: S/ 745.00" in texto("#aviso") and page.evaluate("GASTOS.length") == antes, "corregir suma otro gasto en vez de cambiarlo")
    elif vista == "sin-personas":
        page.click(".vacio [data-limpiar]")
        cuadra(*MES)
    elif vista.startswith("primera-version"):
        espera(not re.search(r"compr|[Gg]ast|Vendiste|[Cc]ost|venta|S/", texto("#main")), "la primera versión promete algo que llega en el Sprint 10")
        n = len(datos(*MES))
        espera(texto(".codigo__label") == f"{n} personas" and f"Unas {round(n / 30)}" in texto(".ident"), "no cuadra cuántas personas escribieron")
        espera(sum(int(x) for x in re.findall(r"(\d+) personas", texto("#filas"))) == n and hay("#filas button") == 0, "la lista no suma lo mismo que el total")


def verificar_contactos(page, fallas):
    """CU-24, RF-MKT-21 a 24, RN-39 y RN-40: la clasificación y las cuentas se rehacen aquí desde la historia de cada persona."""
    if "web-contactos-segmentos.html" not in page.url:
        return
    vista = page.locator(".screen").get_attribute("data-vista")
    TIPO = {"NUEVO": "Nuevos", "RECURRENTE": "Volvieron a escribir", "CLIENTE": "Clientes", "CLIENTE_FRECUENTE": "Frecuentes", "INACTIVO": "Ausentes"}

    def espera(condicion, mensaje):
        if not condicion:
            fallas.append(f"contactos: {mensaje}")

    def texto(sel=".screen"):
        return page.locator(sel).inner_text().replace("\u00a0", " ")

    def hay(sel):
        return page.locator(sel).count()

    def rojos():
        return page.locator(".falta:visible").all_inner_texts()

    def foco():
        return page.evaluate("document.activeElement.id || document.activeElement.name || ''")

    def miles(n):
        return f"{n:,}".replace(",", " ")

    def gente(n):
        return f"{miles(n)} {'persona' if n == 1 else 'personas'}"

    def todos():
        """Cada persona con su tipo según RN-40, sin usar la clasificación de la página."""
        xs = page.evaluate("""CONTACTOS.map((x) => ({ id: x.id, n: x.n, tel: x.tel, suc: x.suc, vend: x.vend, doc: x.doc, mail: x.mail, promo: x.promo !== null, anun: x.anun !== null, semana: x.semana, abierto: x.abierto,
            h: x.h.map((e) => ({ d: e.d, que: e.que, monto: e.monto, hasta: e.hasta, marca: e.p.marca, gusto: gustoDe(e.p), prod: e.p.n })) }))""")
        for x in xs:
            compras = [e for e in x["h"] if e["que"] == "compra"]
            del_anio = [e for e in compras if e["d"] <= 365]
            separo = next((e for e in x["h"] if e["que"] == "sep"), None)
            recogio = separo and any(e["d"] <= separo["d"] for e in compras)
            x["ult"], x["n12"], x["monto"] = min(e["d"] for e in x["h"]), len(del_anio), sum(e["monto"] for e in del_anio)
            x["compra"] = min((e["d"] for e in compras), default=None)
            x["tipo"] = ("INACTIVO" if x["ult"] > 180 else "CLIENTE_FRECUENTE" if len(del_anio) > 1 else "CLIENTE" if del_anio
                         else "RECURRENTE" if compras or len([e for e in x["h"] if e["que"] == "lead" and e["d"] <= 90]) > 1 else "NUEVO")
            x["etapa"] = "separo" if separo and not recogio and separo["hasta"] >= 0 else "vencio" if separo and not recogio else "abierto" if x["abierto"] else "compro" if compras else "cerro"
        return xs

    GRUPO = {
        "laptops": lambda x: x["tipo"] == "RECURRENTE" and any(e["gusto"] == "lap" for e in x["h"]) and (x["compra"] is None or x["compra"] > 60),
        "iphone": lambda x: x["compra"] is None and any(e["marca"] == "Apple" for e in x["h"]),
        "frecuentes": lambda x: x["tipo"] == "CLIENTE_FRECUENTE",
        "ausentes": lambda x: x["tipo"] == "INACTIVO",
        "audio": lambda x: any(e["gusto"] == "aud" for e in x["h"]),
    }

    def del_grupo(clave):
        return [x for x in todos() if GRUPO[clave](x)]

    def acepta(xs):
        return [x for x in xs if x["promo"]]

    def reciben(xs):
        return [x for x in acepta(xs) if x["semana"] < 2]

    def cuadran_tipos(xs):
        dice = " ".join(texto("#tipos").split())
        espera(f"Todos {miles(len(xs))}" in dice, "no cuadra cuántas personas hay")
        for clave, nombre in TIPO.items():
            espera(f"{nombre} {miles(len([x for x in xs if x['tipo'] == clave]))}" in dice, f"no cuadra cuántas personas hay en {nombre}")

    if vista not in ("error", "vacio", "grupos-vacio") and hay("#dlg:visible") == 0 and hay("#form") == 0:
        espera(page.evaluate("$('#riel .on').dataset.nombre") == "Contactos", "el menú no marca Contactos")
    if vista == "personas":
        xs = todos()
        cuadran_tipos(xs)
        espera(hay(".ct-tabla .fila") == 8 and f"{miles(len(xs))} personas" in texto(".foot"), "no muestra la primera página ni el total")
        volvio = page.evaluate("clasificar({ abierto: true, h: [{ d: 3, que: 'lead', p: PRODUCTOS[0] }, { d: 500, que: 'compra', p: PRODUCTOS[0], monto: 100 }] }).tipo")
        espera(volvio == "RECURRENTE", "quien compró hace más de un año y volvió a escribir no sale en «Volvieron a escribir»")
        espera(len({x["id"] for x in xs if x["vend"] == "" and x["id"].startswith("p")}) == 0, "hay personas sin vendedor")
        jose = next(x for x in xs if x["id"] == "jose")
        fila = page.locator(".fila", has_text="José Mamani").inner_text().replace("\u00a0", " ")
        espera(jose["tel"] in fila and "Mouse Logitech M185\n10 ago 2026" in fila and f"{jose['vend']}\nCentro" in fila, "la fila no dice celular, última compra y vendedor")
        espera("Sin compras" in page.locator(".fila", has_text="Luis Alvarado").inner_text(), "no dice quién no ha comprado")
        page.click("[data-tipo='RECURRENTE']")
        page.click("[data-tipo='']")
        page.click("[data-pag='1']")
        espera(hay(".ct-tabla .fila") == 8 and page.locator("[data-pag='-1']").is_enabled() and "Luis Alvarado" not in texto(".ct-tabla"), "no pasa a la página siguiente")
        page.click("[data-tipo='INACTIVO']")
        espera(set(page.locator(".ct-tabla .pildora").all_inner_texts()) == {"Ausente"} and gente(len([x for x in xs if x["tipo"] == "INACTIVO"])) in texto(".foot"), "al tocar Ausentes no salen solo ellos")
        page.click("[data-tipo='']")
        page.fill("#q", "986 304")
        espera("Luis Alvarado" in texto(".ct-tabla") and foco() == "q", "no busca por teléfono o se pierde el cursor")
        page.fill("#q", "motorola")
        moto = [x for x in xs if any("Motorola" in e["prod"] for e in x["h"])]
        espera(gente(len(moto)) in texto(".foot"), "no busca por producto")
        page.click(".ct-tabla .fila >> nth=0")
        espera(hay(".ct-hist li") > 0, "tocar la fila no abre la ficha")
        page.click("[data-volver]")
        espera(page.input_value("#q") == "motorola", "al volver se pierde la búsqueda")
        page.click("[data-tab='g']")
        espera(hay("#filas > li") == 6, "no pasa a Grupos")
    elif vista == "frecuentes":
        espera(set(page.locator(".ct-tabla .pildora").all_inner_texts()) == {"Frecuente"}, "salen personas de otro tipo")
        espera("Sin compras" not in texto(".ct-tabla"), "un frecuente sale sin compras")
    elif vista == "filtrar":
        page.select_option("#f-suc", "CEN")
        page.select_option("#f-etapa", "vencio")
        xs = [x for x in todos() if x["suc"] == "CEN" and x["etapa"] == "vencio"]
        cuadran_tipos(xs)
        espera(page.locator("#filtro").get_attribute("open") is not None and "No recogió, Centro" in texto("#puesto"), "el filtro se cierra solo o no dice qué está puesto")
        page.click("#f-limpiar")
        cuadran_tipos(todos())
    elif vista == "filtradas":
        cuadran_tipos([x for x in todos() if x["suc"] == "MIR" and x["promo"] and any(e["gusto"] == "lap" for e in x["h"])])
        espera("Miraflores, Acepta promociones" in texto("#puesto") and all("\nMiraflores" in t for t in page.locator(".fila").all_inner_texts()), "sale alguien de otra tienda o no dice el filtro puesto")
        page.click("#puesto [data-limpiar]")
        cuadran_tipos(todos())
    elif vista == "sin-resultados":
        page.click(".vacio [data-limpiar]")
        espera(hay(".ct-tabla .fila") == 8 and page.input_value("#q") == "", "no vuelve a mostrar a todos")
    elif vista == "persona":
        rosa = next(x for x in todos() if x["id"] == "rosa")
        espera(rosa["tipo"] == "CLIENTE_FRECUENTE" and f"S/ {rosa['monto'] / 100:.2f}" in texto(".ident"), "no cuadra lo que compró en 12 meses")
        espera("iPhone 15, recoge hasta el 10 mar" in texto(".ct-hist") and hay(".ct-hist li") == len(rosa["h"]), "la historia no tiene todo lo que hizo")
        espera(f"iPhone 15\nAdelantó S/ {round(page.evaluate("LEAD.rosa.v.pub") * .2) / 100:.2f}\nRecoge hasta\n10 mar" in texto(".ct-sep"), "no dice lo que separó, su adelanto o hasta cuándo lo recoge")
        espera("iPhone 15" not in texto(".ct-gustos"), "repite lo que separó en lo que le interesa")
        espera("DNI 45218903\nrosa.medina@correo.pe" in texto(".codigo__nota") and "Atiende en Centro\nDiego Ramos" in texto(".ident .datos"), "no dice documento, correo, vendedor o tienda")
        espera(page.locator(".head a.btn").get_attribute("href") == "web-leads.html?vista=lead&lead=rosa&yo=cmendoza", "«Abrir conversación» no lleva a su chat")
        espera(hay(".ct-permisos [data-permiso]:checked") == 2, "los dos permisos no van por separado")
        page.click("[data-permiso='anun']", force=True)
        page.click("#dlg [data-ok]")
        x = page.evaluate("({ p: CONTACTO.rosa.promo !== null, a: CONTACTO.rosa.anun !== null })")
        espera(x == {"p": True, "a": False}, "quitar los anuncios también quita las promociones")
        page.click(".ct-mas summary")
        page.click("[data-descargar]")
        espera("Rosa Medina" in texto("#aviso"), "no entrega el archivo con sus datos")
    elif vista == "persona-no-recogio":
        pub = page.evaluate("(() => { const n = $('#titulo').textContent, e = CONTACTOS.find((x) => x.n === n).sep; return e.p.v[0].pub; })()")
        espera(f"Adelantó S/ {round(pub * .2) / 100:.2f}" in texto(".ct-sep"), "el adelanto no es el 20 % del precio")
        espera("Venció" in texto(".ct-sep") and "No recogió" in texto(".ident .datos"), "no dice que venció lo que separó")
    elif vista == "persona-nueva":
        espera(hay(".ct-sep") == 0 and "Instagram" in texto(".codigo__nota"), "muestra una separación que no existe")
    elif vista == "persona-no-acepta":
        espera(hay("[data-permiso]") == 0 and "Puede aceptar cuando vuelva a escribir" in texto(".ct-permisos"), "deja aceptar por la persona o no dice cómo se acepta")
    elif vista == "dejar-de-escribir":
        page.keyboard.press("Escape")
        espera(page.locator("[data-permiso='promo']").is_checked() and page.evaluate("CONTACTO.rosa.promo !== null"), "cancelar igual quita el permiso")
        page.click("[data-permiso='promo']", force=True)
        page.click("#dlg [data-ok]")
        espera(page.evaluate("CONTACTO.rosa.promo === null") and "Dejó de aceptar promociones" in texto(".ct-hist") and hay("[data-permiso='promo']") == 0, "no deja de escribirle o no queda en su historia")
    elif vista == "corregir":
        page.fill("#c-tel", "98712045")
        tocar_apagado(page, "#dlg [data-ok]", fallas)
        espera(rojos() == ["Son 9 números y empieza con 9."] and foco() == "c-tel", "acepta un celular incompleto")
        page.fill("#c-tel", "987120456")
        page.fill("#c-doc", "4521890")
        page.fill("#c-mail", "rosa.medina")
        tocar_apagado(page, "#dlg [data-ok]", fallas)
        espera(rojos() == ["El DNI tiene 8 números y el RUC, 11.", "Escribe el correo completo, con @."] and foco() == "c-doc", "acepta un documento o un correo mal escrito")
        page.fill("#c-doc", next(x["doc"] for x in todos() if x["doc"] and x["id"] != "rosa"))
        page.fill("#c-mail", "")
        tocar_apagado(page, "#dlg [data-ok]", fallas)
        espera(len(rojos()) == 1 and rojos()[0].startswith("Ese documento es de "), "deja a dos personas con el mismo documento")
        page.fill("#c-doc", "10452189037")
        page.click("#dlg [data-ok]")
        espera(texto(".codigo__nota").strip() == "RUC 10452189037", "no guarda el documento o no deja quitar el correo")
        espera("987 120 456" in texto(".codigo__label") and hay("#dlg:visible") == 0, "no guarda el número corregido")
    elif vista == "corregir-falta":
        espera(rojos() == ["Pon su nombre.", "Ese número es de Luis Alvarado."] and foco() == "c-n", "no marca en rojo los dos campos")
    elif vista == "borrar-datos":
        antes = page.evaluate("CONTACTOS.length")
        page.click("#dlg .chips label:has-text('Otro')")
        tocar_apagado(page, "#dlg [data-ok]", fallas)
        espera(rojos() == ["Escribe el motivo."], "deja «Otro» sin escribir cuál")
        page.click("#dlg .chips label:has-text('Lo pidió')")
        page.click("#dlg [data-ok]")
        espera(page.evaluate("CONTACTOS.length") == antes - 1 and "Rosa Medina" not in texto(".ct-tabla"), "no borra a la persona")
    elif vista == "borrar-datos-falta":
        espera(rojos() == ["Elige un motivo."] and page.evaluate("CONTACTOS.some((x) => x.id === 'rosa')"), "borra sin motivo")
    elif vista == "grupos":
        for clave in GRUPO:
            xs, fila = del_grupo(clave), f"#filas > li:has([data-grupo='{clave}'])"
            espera(f"{gente(len(xs))}\n{miles(len(acepta(xs)))} aceptan" in texto(fila), f"no cuadra el grupo {clave}")
        anchos = page.evaluate("$$('.ct-pista').map((p) => [p.firstElementChild.getBoundingClientRect().width / p.getBoundingClientRect().width, delGrupo(GRUPOS[$$('.ct-pista').indexOf(p)]).length])")
        tope = max(n for _, n in anchos)
        espera(all(abs(w - max(.06, n / tope)) < .01 for w, n in anchos), "el largo de una barra no corresponde a sus personas")
        espera(hay("#filas [data-enviar]") == 6, "un grupo no tiene su botón Enviar")
        page.click("#filas > li >> nth=2")
        espera("Clientes frecuentes" in texto("#titulo"), "tocar la fila no abre el grupo")
    elif vista in ("grupo", "solo-mirar-grupo"):
        xs = del_grupo("iphone")
        espera(texto(".codigo__label") == gente(len(xs)), "no cuadra cuántas personas tiene el grupo")
        espera(texto(".ident .datos") == f"Aceptan promociones\n{len(acepta(xs))}\nAceptan anuncios\n{len([x for x in xs if x['anun']])}\nCon 2 mensajes esta semana\n{len([x for x in acepta(xs) if x['semana'] > 1])}", "no cuadran quienes aceptan")
        for u in page.evaluate("USOS"):
            espera(u["compro"] <= u["escribio"] <= u["personas"] and (u["tipo"] == "wsp" or u["personas"] >= 100), "un envío tiene más ventas que respuestas o un anuncio con menos de 100 personas")
        if vista == "grupo":
            espera(hay(".head [data-anuncios]") == 0, "ofrece anuncios donde ya están activos los dos")
            page.click("[data-personas]")
            espera(texto(".foot span >> nth=0") == gente(len(xs)) and "Vieron Apple y no compraron" in texto("#puesto"), "no lleva a las personas del grupo")
        else:
            espera(hay(".head button:not([data-volver])") == 0 and hay("[data-detener]") == 0, "sin permiso igual puede enviar, editar o detener")
    elif vista == "grupo-lista":
        espera(texto(".codigo__label") == "48 personas" and "Lista fija" in texto(".codigo__nota") and "Elegidas una por una" in texto(".ct-reglas"), "no dice que es una lista fija")
    elif vista == "eliminar-grupo":
        page.click("#dlg [data-ok]")
        espera(hay("#filas > li") == 5 and page.evaluate("CONTACTOS.length") > 3000, "no elimina el grupo o borra a sus personas")
    elif vista == "grupo-nuevo":
        EJ = {
            "No recogieron su separación": lambda x: x["etapa"] == "vencio",
            "Preguntaron y no compraron": lambda x: x["etapa"] == "cerro" and x["compra"] is None,
            "Buscan un celular": lambda x: x["compra"] is None and any(e["gusto"] == "cel" for e in x["h"]),
            "Nuevos de este mes": lambda x: x["tipo"] == "NUEVO" and min((e["d"] for e in x["h"] if e["que"] == "lead"), default=9999) <= 30,
            "Clientes sin comprar hace 60 días": lambda x: x["tipo"] in ("CLIENTE", "CLIENTE_FRECUENTE") and x["compra"] > 60,
            "Gastaron más de S/ 2 000": lambda x: x["monto"] > 200000,
        }
        xs = todos()
        for n, regla in EJ.items():
            espera(f"{n}\n{gente(len([x for x in xs if regla(x)]))}" in texto(".ct-ejs"), f"no cuadra el ejemplo {n}")
        page.click(".ct-ejs label >> nth=1")
        espera(page.input_value("#nombre") == "Preguntaron y no compraron", "el ejemplo no pone el nombre")
        page.click(".ct-ejs label >> nth=0")
        espera(page.input_value("#nombre") == "No recogieron su separación", "al cambiar de ejemplo no cambia el nombre")
        page.fill("#nombre", "Avisar que venció")
        page.click(".ct-ejs label >> nth=3")
        espera(page.input_value("#nombre") == "Avisar que venció", "el ejemplo pisa un nombre ya escrito")
        page.click(".ct-ejs label >> nth=0")
        page.click("#form [type='submit']")
        n = len([x for x in xs if x["etapa"] == "vencio"])
        espera(texto("#titulo") == "Avisar que venció" and texto(".codigo__label") == gente(n) and "No recogió" in texto(".ct-reglas"), "no guarda el grupo del ejemplo")
    elif vista == "grupo-nuevo-ejemplo":
        espera(texto("#lateral .ct-cifra") == gente(len([x for x in todos() if x["etapa"] == "vencio"])), "no cuadra a quiénes trae el ejemplo")
        page.click("[data-afinar]")
        espera(page.locator("[data-regla]:checked").count() == 1 and page.locator("[data-regla='etapa'][value='vencio']").is_checked(), "al cambiar condiciones no llegan las del ejemplo")
        page.click("#form [type='submit']")
        page.click("[data-volver]")
        page.click("[data-nuevo]")
        espera(hay(".ct-ejs label") == 5 and "No recogieron su separación" not in texto(".ct-ejs"), "ofrece un ejemplo que ya es un grupo")
    elif vista == "grupo-nuevo-condiciones":
        def cuantas():
            return texto("#lateral .ct-cifra")
        def cumple(x, tipos=()):
            return x["compra"] is None and min((e["d"] for e in x["h"] if e["que"] == "lead"), default=9999) <= 30 and any(e["gusto"] in ("lap", "mon") for e in x["h"]) and (not tipos or x["tipo"] in tipos)
        espera(cuantas() == gente(len([x for x in todos() if cumple(x)])), "no cuadra cuántas personas cumplen")
        page.click(".chips label:has-text('Volvieron a escribir')")
        xs = [x for x in todos() if cumple(x, ("RECURRENTE",))]
        espera(cuantas() == gente(len(xs)) and f"Aceptan promociones\n{len(acepta(xs))}" in texto("#lateral"), "al tocar una condición no cambia la cuenta")
        page.fill("#nombre", "clientes FRECUENTES")
        tocar_apagado(page, "#form [type='submit']", fallas)
        espera(rojos() == ["Ya hay un grupo con ese nombre."] and foco() == "nombre", "deja dos grupos con el mismo nombre")
        page.fill("#nombre", "Vuelta a clases")
        page.click("#form [type='submit']")
        espera(texto("#titulo") == "Vuelta a clases" and texto(".codigo__label") == gente(len(xs)) and "Todavía no les has escrito" in texto(".ct-dbody"), "no guarda el grupo")
        page.click("[data-volver]")
        espera(hay("#filas > li") == 7, "el grupo nuevo no sale en la lista")
    elif vista == "grupo-nuevo-falta":
        espera(rojos() == ["Ponle un nombre.", "Elige un ejemplo."] and foco() == "ej", "no marca lo que falta")
        page.click("label:has-text('Con condiciones')")
        tocar_apagado(page, "#form [type='submit']", fallas)
        espera(rojos() == ["Ponle un nombre.", "Elige al menos una condición."] and foco() == "nombre", "no marca lo que falta en las condiciones")
        page.click(".chips label:has-text('Celulares')")
        espera(rojos() == ["Ponle un nombre."], "la condición sigue en rojo después de elegirla")
    elif vista == "grupo-nuevo-nadie":
        espera(rojos() == ["Nadie cumple todo esto. Quita una condición."] and page.evaluate("GRUPOS.length") == 6, "guarda un grupo sin nadie")
    elif vista == "grupo-nuevo-lista":
        espera(hay("#dentro li") == 3 and hay("#hallados li") == 4 and texto("#lateral .ct-cifra") == "3 personas", "no muestra a los elegidos")
        page.click("#hallados [data-agregar] >> nth=0")
        page.click("#dentro [data-sacar='luis']")
        espera(hay("#dentro li") == 3 and "Luis Alvarado" not in texto("#dentro"), "no agrega o no quita personas")
        page.fill("#busca", "luis alv")
        page.keyboard.press("Enter")
        espera(hay("#dentro li") == 4 and hay("#form") == 1, "Enter no agrega a la persona o guarda antes de tiempo")
        page.click("#form [type='submit']")
        espera(texto(".codigo__label") == "4 personas" and "Lista fija" in texto(".codigo__nota"), "no guarda la lista")
    elif vista == "grupo-editar":
        page.click(".chips label:has-text('Volvieron a escribir')")
        page.click(".chips label:has-text('Clientes')")
        xs = [x for x in todos() if x["tipo"] == "CLIENTE" and any(e["gusto"] == "lap" for e in x["h"]) and x["compra"] > 60]
        espera(texto("#lateral .ct-cifra") == gente(len(xs)), "«No compra hace 60 días» no cuenta bien")
        page.click("label:has-text('Uno por uno')")
        tocar_apagado(page, "#form [type='submit']", fallas)
        espera(rojos() == ["Agrega al menos a una persona."] and foco() == "busca", "guarda una lista vacía")
        page.click("#form [data-volver]")
        espera("Volvieron por una laptop" in texto("#titulo") and texto(".codigo__label") == gente(len(del_grupo("laptops"))), "cancelar cambia el grupo")
    elif vista == "enviar-lista":
        n = len(reciben(del_grupo("ausentes")))
        espera(page.locator("[name='mensaje'][value='extranamos']").is_checked() and page.locator("[name='motivo'][value='Que vuelvan']").is_checked(), "no propone el mensaje que va con el grupo")
        page.click("#dlg [data-ok]")
        espera(hay("#filas > li") == 6 and "Hoy\nWhatsApp" in texto("#filas > li:has([data-grupo='ausentes'])") and texto("#aviso") == f"Mensaje enviado a {gente(n)}.", "no envía desde la lista o no se queda en ella")
        page.click("[data-enviar='ausentes']")
        espera(not page.locator("[name='mensaje'][value='extranamos']").is_checked(), "vuelve a proponer el mensaje que acaba de enviar")
        page.keyboard.press("Escape")
        espera(page.evaluate("document.activeElement.dataset.enviar") == "ausentes", "al cancelar se pierde el lugar en la lista")
    elif vista == "enviar":
        xs = del_grupo("iphone")
        n = len(reciben(xs))
        espera(f"Lo recibirán\n{n}\nNo aceptan promociones\n{len(xs) - len(acepta(xs))}\nCon 2 mensajes esta semana\n{len(acepta(xs)) - n}" in texto("#dlg .ct-kv"), "no cuadra quién lo recibe y quién no")
        espera(n + (len(xs) - len(acepta(xs))) + (len(acepta(xs)) - n) == len(xs) and texto("#dlg [data-ok]") == f"Enviar a {gente(n)}", "el botón no dice a cuántas personas")
        espera(page.locator("[name='mensaje'][value='doble']").is_disabled(), "deja enviar un mensaje que WhatsApp no aprobó")
        espera(page.locator("[name='mensaje'][value='especial']").is_checked(), "propone el mensaje que ya se les envió esta semana")
        page.click("#dlg .ops label:has-text('Ya llegó')")
        espera(page.locator("[name='motivo'][value='Recordatorio']").is_checked(), "el motivo no acompaña al mensaje")
        espera("Responde NO" in texto("#vista") and "{n}" not in texto("#vista"), "el mensaje no dice cómo dejar de recibirlos")
        page.click("#dlg .chips label:has-text('Promoción')")
        page.click("#dlg .ops label:has-text('Te esperamos')")
        espera(page.locator("[name='motivo'][value='Promoción']").is_checked(), "cambia un motivo que ya se eligió")
        antes = {x["id"]: x["semana"] for x in xs}
        page.click("#dlg [data-ok]")
        despues = {x["id"]: x["semana"] for x in del_grupo("iphone")}
        espera(sum(despues[k] - antes[k] for k in antes) == n and max(despues.values()) == 2 and all(despues[x["id"]] == x["semana"] for x in xs if not x["promo"]), "escribe a quien no acepta o pasa de dos por semana")
        page.click(".head [data-enviar]")
        page.click("#dlg .ops label:has-text('Ya llegó')")
        page.click("#dlg .chips label:has-text('Recordatorio')")
        n2 = len(reciben(del_grupo("iphone")))
        espera(texto("#dlg [data-ok]") == (f"Enviar a {gente(n2)}" if n2 else "Enviar"), "no vuelve a contar después de enviar")
        page.click("#dlg [data-ok]")
        if not n2:
            espera(rojos() == ["Esta semana nadie de este grupo puede recibirlo."], "envía a nadie sin avisar")
    elif vista == "enviar-falta":
        espera(rojos() == ["Escribe el motivo."] and foco() == "otro", "envía con «Otro» sin decir cuál")
    elif vista == "enviado":
        espera(texto(".ct-usos ul li >> nth=0").startswith("Ya llegó\nHoy") and re.search(r"Mensaje enviado a \d+ personas", texto("#aviso")), "el envío no queda en el grupo")
    elif vista == "enviar-no-aprobado":
        espera("No se envió a nadie" in texto(".banner"), "no avisa que el mensaje no salió")
        page.click(".banner [data-enviar]")
        espera(page.locator("[name='mensaje'][value='especial']").is_disabled(), "vuelve a ofrecer el mensaje no aprobado")
    elif vista == "anuncios":
        xs = [x for x in del_grupo("audio") if x["anun"]]
        espera(texto("#van") == gente(len(xs)), "no cuadra quiénes verán los anuncios")
        page.click("#sincompra")
        sin = len([x for x in xs if x["compra"] is None])
        espera(texto("#van") == gente(sin) and ("Faltan" in texto("#poco") if sin < 100 else texto("#poco") == ""), "no saca a quienes ya compraron")
    elif vista == "anuncios-falta":
        espera(rojos() == ["Elige dónde mostrarlos.", "Escribe el motivo."], "no pide dónde ni el motivo")
    elif vista == "anuncios-pocas":
        n = len([x for x in del_grupo("laptops") if x["anun"]])
        espera(f"Faltan {gente(100 - n)}." in texto("#poco"), "no dice cuántas personas faltan")
        page.click("#dlg .chips label:has-text('Promoción')")
        tocar_apagado(page, "#dlg [data-ok]", fallas)
        espera(hay(".ct-poco--mal[role='alert']") == 1 and hay("#dlg:visible") == 1, "deja mostrar anuncios con menos de 100 personas")
    elif vista == "anuncios-activos":
        espera("Activos desde hoy" in texto(".ct-usos") and hay("[data-detener]") == 1 and hay(".head [data-anuncios]") == 0, "los anuncios no quedan activos")
    elif vista == "detener-anuncios":
        page.click("#dlg [data-ok]")
        espera(hay("[data-detener]") == 0 and hay(".head [data-anuncios]") == 1, "no detiene los anuncios")
    elif vista == "solo-mirar":
        espera("45218903" not in texto() and "@" not in texto(), "sin permiso ve su documento o su correo")
        espera(texto(".codigo__label") == "987 ••• 455" and hay(".head button:not([data-volver])") == 0 and hay("[data-permiso]") == 0, "sin permiso ve el número completo o puede cambiar algo")
        page.click("[data-volver]")
        page.fill("#q", "987120455")
        espera("No hay nadie" in texto(), "sin permiso puede buscar por número")


def verificar_inventario(page, fallas):
    """RF-INV-03 a 07: saldos, costo con permiso (RF-CAT-11), conteo a ciegas y aprobación de otra persona (RN-26)."""
    if "-inventario.html" not in page.url:
        return
    url, vista = page.url, page.locator(".screen").get_attribute("data-vista")
    texto = page.locator(".screen").inner_text()

    def espera(condicion, mensaje):
        if not condicion:
            fallas.append(f"inventario: {mensaje}")

    if "app-inventario" in url:
        if vista in ("contar", "contar-cantidad", "contar-sin-internet"):
            espera("debe haber" not in texto, "al contar se ve lo que dice el sistema")
        if vista == "contar":
            page.click(".btn--pri")
            espera("Hay 2 diferencias" in page.locator(".screen").inner_text(), "el conteo no da 2 diferencias")
        elif vista == "contar-que":
            page.click("[data-cat=aud]")
            espera(page.locator(".btn--pri").is_disabled(), "deja terminar sin contar nada")
            for _ in range(2):
                page.click(".visor")
            page.click(".btn--pri")
            espera("Todo cuadra" in page.locator(".screen").inner_text(), "audio completo no cuadra")
        elif vista == "enviar-a":
            page.click("[data-a=SIS]")
            page.click(".visor")
            espera("San Isidro" in page.locator("h1").inner_text() and "1 producto" in page.locator(".btn--pri").inner_text(), "no envía a la tienda elegida")
        elif vista == "recibir-mitad":
            for _ in range(2):
                page.click(".visor")
            espera(page.locator(".btn--pri").inner_text() == "Recibir 4 productos", "recibir no completa el traslado")
        else:
            return
        page.goto(url)
        return
    if vista == "stock":
        for fila in page.locator(".stock__lista .stock__f").all():
            espera(sum(map(int, fila.locator(".num").all_inner_texts())) == int(fila.locator(".stock__tot").inner_text()), "el total no es la suma de las tiendas")
    if vista.startswith("producto") and page.locator("[data-mov]").count():
        cambios = [int(m.get_attribute("data-mov")) for m in page.locator("[data-mov]").all()][::-1]
        quedan = list(map(int, page.locator("[data-quedan]").all_inner_texts()))[::-1]
        espera(quedan == [sum(cambios[:i + 1]) for i in range(len(cambios))], "el saldo no sigue a los movimientos")
        espera(bool(page.locator("[data-costo]").count()) == (vista == "producto"), "el costo no respeta el permiso")
    if vista.startswith("conteos"):
        espera(bool(page.locator("[data-aprobar]").count()) == (vista not in ("conteos-almacenero", "conteos-cuadra")), "el botón de aprobar no respeta el permiso")
    if vista == "conteos":
        page.click("[data-aprobar]")
        espera(page.locator("[data-aprobar]").count() == 0 and page.locator(".segmentos b").inner_text() == "1", "aprobar no cierra el conteo")
        page.goto(url)
    elif vista == "ajuste-imei-malo":
        espera(page.locator(".aviso-campo:visible").all_inner_texts() == ["El IMEI tiene 15 números."] and not page.locator("[data-fin]").is_enabled(), "el IMEI incompleto no queda en rojo con el botón apagado")
        page.fill("#serie", "356845213304171")
        page.click("[data-fin]")
        espera(page.locator(".dialog").count() == 0, "rechaza un IMEI válido")
        page.goto(url)
    elif vista == "traslado-pedir":
        page.click("[data-pedir]")
        espera(page.locator("[data-est=SOLICITADA] .tras").count() == 2, "el pedido no aparece")
        page.goto(url)


def _campos_en_rojo(page):
    """Los campos marcados en rojo que tienen su frase a la vista (RNF-29)."""
    malos = page.locator("[aria-invalid=true]")
    return [c.get_attribute("data-campo") for c in malos.all() if page.locator(f"#falta-{c.get_attribute('data-campo')}").is_visible()]


def verificar_comisiones_web(page, fallas):
    """Comisiones: lo ganado, la meta, de dónde sale cada venta, las reglas con su ejemplo y quién ve qué."""
    if "web-comisiones.html" not in page.url:
        return
    vista = page.url.split("vista=")[-1]
    pantalla = page.locator(".screen")

    def espera(si, frase):
        if not si:
            fallas.append(f"{vista}: {frase}")

    def dinero(selector):
        return soles(page.locator(selector).first.inner_text())

    filas = page.locator(".cr-lista [data-g]")
    if filas.count():
        van = page.evaluate("[...document.querySelectorAll('.cr-lista [data-va]')].map((e) => Number(e.dataset.va))")
        espera(van == sorted(van, reverse=True), "la lista no empieza por quien va más cerca de su meta")
        if page.locator(".cr-res").count():
            total = round(sum(soles(t) for t in page.locator(".cr-lista .cr-gano").all_inner_texts()), 2)
            if vista != "mes-anterior":
                espera(abs(total - soles(page.locator(".cr-res dd").nth(1).inner_text())) < 0.01, "la suma de lo ganado no es el total de arriba")
        banderas = page.evaluate("[...document.querySelectorAll('.cr-carril')].map((e) => Math.round(e.getBoundingClientRect().width))")
        espera(len(set(banderas)) == 1, "la meta no está en la misma línea para todos")
    if page.locator(".cr-lin").count():                                # la suma de los productos, por su parte, es lo que gana
        suma = sum(Decimal(str(soles(t))) for t in page.locator(".cr-lin em").all_inner_texts())
        parte = Decimal("0.5") if page.locator(".cr-parte").count() and "la mitad" in page.locator(".cr-parte").inner_text() else Decimal(1)
        espera(abs(suma * parte - Decimal(str(dinero(".cr-abierta header .cr-gano")))) <= Decimal("0.02"), "los productos no suman lo que gana con la venta")

    if vista == "supervisor":
        tiendas = {t.split(", ")[-1] for t in page.locator(".cr-lista .cell-sub").all_inner_texts()}
        espera(tiendas == {"Miraflores"}, f"el supervisor ve otras tiendas: {tiendas} (RF-REM-12)")
        espera(page.locator("[data-pes], #tie").count() == 0, "el supervisor ve reglas u otras tiendas")
        espera("Sueldos" not in pantalla.inner_text(), "el supervisor ve cuánto cuestan los sueldos (RNF-20)")
    if vista == "recursos-humanos":
        espera(page.locator("[data-metas]").count() == 0, "Recursos humanos puede cambiar las metas")
        page.click("[data-pes='1']")
        espera(page.locator("[data-guardar], .cr-dist input, .cr-reg input").count() == 0, "Recursos humanos puede cambiar las reglas (RNF-20)")
    if vista == "gerente":
        espera(page.locator("[data-metas]").count() == 1, "el gerente no puede poner metas")
    if vista == "comisiones":
        antes = dinero(".cr-yo p b")
        page.locator("[data-g=aquispe]").press("Enter")
        espera(dinero(".cr-yo p b") != antes and "Llegó a su meta" in page.locator(".side").inner_text(), "con el teclado no se abre la ficha de otra persona")
        page.locator("[data-g=dramos]").click()
        suma = page.evaluate("cuentas('dramos', '2027-07').xs.filter((v) => !v.est || v.est === 'dev').reduce((s, v) => s + ganaVenta(v, 'dramos'), 0) / 100")
        espera(abs(suma - dinero(".cr-yo p b")) < 0.01, "lo ganado cuenta ventas sin confirmar (RN-22)")
        page.click("[data-pag='1']")
        espera(page.locator(".foot span").first.inner_text().startswith("6 a 10"), "no pasa de página")
        segunda = page.locator("[data-v]").nth(1).get_attribute("data-v")
        page.locator("[data-v]").nth(1).click()
        page.click("[data-salir]")
        espera(page.evaluate("document.activeElement.dataset.v") == segunda, "al cerrar la venta no vuelve a donde estaba")
        page.click("[data-f=dev]")
        espera(page.locator("[data-v]").count() == 1 and "−" in page.locator("[data-v] .cr-gano").inner_text(), "la devolución no resta (RN-16)")
        page.click("[data-f=dev]")
        espera(page.locator("[data-v]").count() == 5, "tocar otra vez el filtro no muestra todas")
        page.select_option("#tie", "MIR")
        espera(page.locator("[data-g]").count() == 2, "el filtro por tienda no deja solo la suya")
        page.select_option("#mes", "2027-08")
        espera("Todavía no hay ventas en agosto" in pantalla.inner_text(), "un mes sin ventas no lo dice")
    if vista == "venta":
        espera(dinero(".cr-abierta header .cr-gano") == 28.11, "la venta compartida no deja S/ 28.11 a cada uno (RN-13)")
    if vista == "venta-con-descuento":
        espera("la mitad por el descuento" in page.locator(".cr-side").inner_text(), "no dice que el descuento bajó la comisión (RF-REM-07)")
    if vista == "arreglo-en-garantia":
        espera(dinero(".cr-abierta header .cr-gano") == 15, "el arreglo en garantía no paga el monto fijo (RF-REM-06)")
    if vista == "metas":
        page.click("#dlg input[value='10']")
        espera(page.input_value("#m-dramos") == "66000" and page.input_value("#m-raguilar") == "", "un toque no sube todas las metas 10 %")
        page.click("#dlg [data-ok]")
        espera(page.evaluate("[METAS['2027-08'].dramos, METAS['2027-07'].dramos]") == [66000, 60000], "guardar las metas de agosto cambia las de julio")
    if vista == "metas-supervisor":
        espera(page.locator("#dlg .cr-metas li").count() == 2, "el supervisor pone metas de otras tiendas")
        page.click("#dlg [data-ok]")
        espera(page.evaluate("Object.keys(METAS['2027-08']).sort().join()") == "drojas,rsalazar", "el supervisor cambia metas de otras tiendas")
    if vista == "metas-mal":
        espera(_campos_en_rojo(page) == ["m-dramos"] and page.locator("#m-dramos").evaluate("(e) => e === document.activeElement"), "la meta mal escrita no queda en rojo con el cursor")
        page.fill("#m-dramos", "60 000")
        espera(not _campos_en_rojo(page), "el rojo no se quita al corregir")
    if vista == "metas-guardadas":
        espera("Metas de agosto guardadas" in page.locator("[role=status]").inner_text(), "no confirma que guardó las metas")
        espera(page.evaluate("METAS['2027-08'].raguilar") == 35000, "no guardó la meta nueva")
    if vista == "reglas":
        espera(dinero("[data-gana]") == 45.75, "el ejemplo no da 1.5 % de S/ 3 050")
        page.fill("#d0", "2")
        espera(dinero("[data-gana]") == 61 and "S/ 15.25 más que ahora" in page.locator("#prueba").inner_text().replace("\u00a0", " "), "el ejemplo no compara con las reglas de ahora")
        page.locator("#p-d").fill("20")
        espera(dinero("[data-gana]") == 24.4, "con 20 % de descuento no paga la mitad")
        page.click("#r-desc")
        espera(dinero("[data-gana]") == 48.8, "apagar la regla del descuento no cambia el ejemplo")
        page.click("[data-tramo]")
        tocar_apagado(page, "[data-guardar]", fallas)
        espera(_campos_en_rojo(page) == ["ta1", "tb1"], "un premio vacío no queda en rojo")
        page.click("[data-quitatramo]")
        page.click("[data-otro]")
        page.keyboard.press("Escape")
        espera(page.locator("#dlg").is_hidden() and page.locator("[data-otro]").evaluate("(e) => e === document.activeElement"), "Escape no cierra la ventana o pierde el lugar")
        page.click("[data-otro]")
        page.click("input[name=o-t][value=marca]")
        page.select_option("#o-cual", "Samsung")
        page.fill("#o-pct", "3")
        page.click("#dlg [data-ok]")
        page.click("[data-guardar]")
        texto = page.locator("#dlg").inner_text()
        espera(all(x in texto for x in ("Samsung: 3 %", "Celulares: de 1.5 % a 2 %", "El descuento ya no baja la comisión")), "al guardar no dice todo lo que cambia")
        page.click("#dlg [data-ok]")
        espera(page.evaluate("[REGLAS.length, reglaDe('2027-07-30').distintos[0][2], reglaDe('2027-08-01').distintos[0][2]]") == [3, 1.5, 2], "cambiar las reglas toca lo ya vendido (RN-14)")
    if vista == "reglas-falta":
        espera(_campos_en_rojo(page) == ["d0", "tope"] and page.locator("#dlg").is_hidden(), "deja guardar reglas con datos vacíos")
    if vista == "reglas-guardar-fecha-mal":
        espera(_campos_en_rojo(page) == ["g-dia"], "deja empezar las reglas en un día que ya pasó (RN-14)")
    if vista == "reglas-solo-mirar":
        espera(page.locator("[data-guardar], .cr-dist input, .cr-reg input").count() == 0, "quien solo mira puede cambiar las reglas")
    if vista == "error":
        page.click("[data-reintentar]")
        espera(page.locator("[data-g]").count() == 9, "volver a intentar no carga la lista")
    page.goto(page.url)
    page.wait_for_load_state("networkidle")


def verificar_app_comisiones(page, fallas):
    """Mis comisiones: el total es la suma de sus ventas confirmadas y es lo mismo que muestra la web."""
    if "app-comisiones.html" not in page.url:
        return
    vista = page.url.split("vista=")[-1] if "vista=" in page.url else "julio"

    def espera(si, frase):
        if not si:
            fallas.append(f"{vista}: {frase}")

    if vista == "julio":
        espera(soles(page.locator(".gano b").first.inner_text()) == page.evaluate("cuentas('dramos', '2027-07').gano") / 100, "lo ganado no es lo que muestra la web")
        filas = page.locator(".mv")
        espera(filas.count() == page.evaluate("cuentas('dramos', '2027-07').xs.length"), "no están todas sus ventas")
        suma = round(sum(soles(t) * (-1 if "−" in t else 1) for t in page.locator(".mv:not(.mv--espera):not(.mv--credito) .mv__amt").all_inner_texts()), 2)
        espera(abs(suma - soles(page.locator(".gano b").first.inner_text())) < 0.01, "las ventas confirmadas no suman lo ganado (RN-22)")
        filas.last.scroll_into_view_if_needed()
        ultima, cuerpo = filas.last.bounding_box(), page.locator(".cuerpo--lista").bounding_box()
        espera(ultima["y"] + ultima["height"] <= cuerpo["y"] + cuerpo["height"] + 1 and ultima["x"] + ultima["width"] <= 412, "no se llega a la última venta deslizando")
        filas.first.press("Enter")
        espera("B001-004512" in page.locator(".abierta").inner_text(), "tocar una venta no la abre")
        filas.first.press("Enter")
        espera(page.locator(".abierta").count() == 0, "tocarla otra vez no la cierra")
        page.click("[data-f=dev]")
        espera(filas.count() == 1, "el filtro no deja solo las devoluciones")
        page.select_option("#mes", "2027-06")
        espera("Ganaste en junio" in page.locator(".gano").inner_text(), "no cambia de mes")
    if vista == "venta":
        suma = sum(soles(t) for t in page.locator(".lin em").all_inner_texts())
        espera(abs(suma / 2 - 28.11) < 0.01 and soles(page.locator(".una--si .mv__amt").inner_text()) == 28.11, "la venta compartida no se reparte a la mitad")
    if vista == "sin-internet":
        espera("Sin internet" in page.locator("[role=status]").inner_text() and page.locator(".gano").count() == 1, "sin internet no muestra lo último guardado")
    page.goto(page.url)
    page.wait_for_load_state("networkidle")


def verificar_asistencia(page, fallas):
    """RF-ASI-05 a 08: lo pendiente primero, la marca no cambia, nadie resuelve sus días, sin sueldos (RNF-20) y campos en rojo (RNF-29)."""
    if "web-asistencia.html" not in page.url:
        return
    url, vista = page.url, page.locator(".screen").get_attribute("data-vista")

    def espera(si, frase):
        if not si:
            fallas.append(f"asistencia: {frase}")

    def texto(sel="#main"):
        return page.locator(sel).first.inner_text().replace("\u00a0", " ")

    def hay(sel):
        return page.locator(sel).count()

    def rojos():
        return page.locator(".falta:visible").all_inner_texts()

    def elige(nombre, valor):
        page.check(f"[name='{nombre}'][value='{valor}']", force=True)

    def pone(campo, valor):
        page.fill(f"#dlg input[data-campo='{campo}']", valor)

    def guarda():
        page.locator("#dlg [data-guardar]").click(force=True)  # apagado mientras falta algo, pero responde

    def abierta():
        return page.locator("#dlg").is_visible()

    def ir(otra):
        page.goto(url.replace(f"vista={vista}", f"vista={otra}"))

    def foco():
        return page.evaluate("JSON.stringify({ ...document.activeElement.dataset })")

    def cola():
        return [t.replace("\u00a0", " ") for t in page.locator(".cola__l > button").all_inner_texts()]

    # RNF-20: sin el permiso de cambiar el descuento no se ve ningún monto; con él, solo en el mes y en la ventana de esas líneas
    enciende = vista.startswith("soles-") or vista == "recursos-humanos-mes"
    con_soles = page.evaluate("permsDe(USUARIOS.find((x) => x.u === (document.querySelector('.screen').dataset.vista === 'recursos-humanos-mes' ? 'rmedina' : 'pleon'))).has('asistencia.soles')")
    espera(con_soles == enciende, "el permiso de ver montos no empieza apagado para la jefa")
    fuera = page.evaluate("""() => { const x = document.querySelector('.screen').cloneNode(true); x.querySelectorAll('.to--s, .so-v, .hecho').forEach((e) => e.remove()); return x.textContent; }""")
    espera("S/" not in (fuera if enciende else texto(".screen")), "se ve un monto fuera de lo que sale de la asistencia")
    espera(hay("button:disabled:not(.bola)") == 0, "hay un botón apagado")
    if abierta():
        espera(hay("#dlg .btn--pri") <= 1 and page.locator("#main").evaluate("x => x.inert"), "la ventana tiene más de un botón principal o deja tocar lo de atrás")
        caja = page.locator("#dlg .dialog").bounding_box()
        espera(caja["y"] >= 0 and caja["y"] + caja["height"] <= 900, "la ventana no cabe en la pantalla")
        page.keyboard.press("Escape")
        espera(not abierta() and not page.locator("#main").evaluate("x => x.inert"), "Escape no cierra la ventana")
        ir(vista)

    if vista == "hoy":
        espera([t.split("\n")[0] for t in cola()] == ["Diego", "Andrea", "Lucía", "Kevin"], "lo pendiente no sale de lo más nuevo a lo más viejo, o sale lo de Patricia")
        espera(hay(".li") == 6 and "Todavía no llega" in texto(".li:has-text('Marco')") and "Hoy descansa" in texto(".li:has-text('Kevin')"), "no dice quién falta y quién descansa")
        espera("Personal" not in texto("#riel") and hay("#riel a[href='web-personal.html']") == 0, "la jefa de tienda ve el módulo de sueldos")
        # Todo lo pendiente, de principio a fin
        page.click(".cola__l > button:has-text('Diego')")
        elige("hora", "suya")
        elige("mot", "Se olvidó")
        guarda()
        page.click(".cola__l > button:has-text('Andrea')")
        elige("que", "falta")
        guarda()
        page.click(".cola__l > button:has-text('Lucía')")
        elige("si", "No")
        elige("mot", "Otro motivo")
        guarda()
        espera(rojos() == ["Escribe el motivo."], "acepta «Otro motivo» sin escribirlo")
        pone("otro", "Esperó a su familia")
        guarda()
        page.click(".cola__l > button:has-text('Kevin')")
        elige("si", "Sí, trabajó")
        guarda()
        espera(rojos() == ["Elige una."], "no pregunta si le darán otro día libre")
        elige("libre", "Sí")
        guarda()
        espera(hay(".cola__l") == 0 and "Todo está resuelto" in texto(".cola") and "Ya le avisamos" in texto(".hecho"), "al resolver todo queda algo en la lista")
        # La marca queda como estaba y se ve quién puso la hora
        page.click("[data-ver='mes']")
        page.click("[data-abre='dramos 2027-02-20']")
        espera("No marcó: se olvidó. Lo puso Patricia el 22 de febrero" in texto("#dlg"), "no se ve que la hora se puso después ni quién la puso")
        page.click("#dlg [data-cerrar]")
        espera("dramos 2027-02-20" in foco(), "al cerrar, el cursor no vuelve al día")
        page.click("[data-abre='lvargas 2027-02-19']")
        espera("22:45" in texto("#dlg") and "Esperó a su familia" in texto("#dlg"), "se perdió la hora que marcó o el motivo")
    elif vista == "hoy-tarde":
        espera(texto().count("Ya se fue") == 3 and texto().count("En la tienda") == 2, "por la tarde no dice quién ya se fue")
    elif vista == "al-dia":
        espera("Todo está resuelto" in texto(".cola"), "sin pendientes no lo dice")
    elif vista == "vendio-sin-marcar":
        espera(cola()[0].startswith("Lucía\nVendió y no marcó su entrada"), "no avisa que alguien vendió sin marcar")
        page.click(".cola__l > button >> nth=0")
        elige("que", "vino")
        pone("e", "17:00")
        elige("mot", "Se olvidó")
        guarda()
        espera(rojos() == ["Esa hora todavía no llega."], "acepta una hora que todavía no llega")
        pone("e", "12:58")
        espera(rojos() == [], "el rojo no se va al corregir")
        guarda()
        espera("Entrada de Lucía guardada" in texto(".hecho") and "En la tienda" in texto(".li:has-text('Lucía')"), "no guarda la entrada de hoy")
    elif vista == "sin-internet":
        espera("sin internet desde las 15:10" in texto(".as-aviso"), "no avisa que pueden faltar marcas")
    elif vista == "dia-anterior":
        page.click("[data-dia='1']")
        espera("Sábado 20" in texto(".dia-t__c"), "no pasa al día siguiente")
        page.click("[data-hoy]")
        espera("Hoy" in texto(".dia-t__c") and hay("[data-dia='1']:disabled") == 1, "no vuelve a hoy o deja ver días que no llegan")
    elif vista == "no-abre":
        espera("Nadie trabaja este día" in texto(".dia-t"), "el domingo no dice que nadie trabaja")
    elif vista == "salida":
        espera("Su última venta fue a las 17:48" in texto("#dlg"), "no recuerda su última venta")
        guarda()
        espera(len(rojos()) == 2, "no marca los dos datos que faltan")
        elige("hora", "otra")
        for mala in ("", "25:00", "8:5", "tarde"):
            pone("s", mala)
            espera("Escríbela así: 9:05." in rojos(), f"acepta la hora «{mala}»")
        pone("s", "18:20")
        elige("mot", "Se olvidó")
        guarda()
        # 20 minutos después de su hora: la salida queda puesta, pero falta decir si los trabajó
        espera(cola()[0].startswith("Diego\nSe quedó 20 minutos más"), "al poner la salida, el tiempo de más se cuenta sin preguntar")
    elif vista == "salida-mal":
        espera(rojos() == ["Entró a las 8:57. La salida va después."], "acepta una salida antes de su entrada")
        pone("s", "18:14")
        guarda()
        espera(all("Diego" not in t for t in cola()), "14 minutos después de su hora ya cuentan como tiempo de más")
    elif vista == "no-marco-falta":
        espera(rojos() == ["Elige una."] and '"que"' not in foco(), "no marca que falta elegir")
        elige("que", "permiso")
        espera(rojos() == ["Elige una."], "no pide si el permiso se paga")
        elige("pago", "No")
        guarda()
        page.click("[data-ver='mes']")
        page.click("[data-abre='aquispe 2027-02-19']")
        espera("Permiso, no se le paga" in texto("#dlg"), "no guarda si el permiso se paga")
    elif vista == "de-mas":
        espera("Su salida era a las 22:00 y marcó a las 22:45" in texto("#dlg"), "no dice cuánto se quedó")
    elif vista == "hora-del-equipo":
        elige("hora", "suya")
        guarda()
        page.click("[data-ver='mes']")
        page.click("[data-abre='mhuaman 2027-02-18']")
        espera("15:58" in texto("#dlg") and "Marcó 16:07" in texto("#dlg") and "tarde" not in texto("#dlg"), "la hora corregida no reemplaza a la mala o borra la que marcó")
    elif vista == "todavia-no-llega":
        espera(hay("#dlg [value='falta']") == 0, "deja poner una falta antes de que termine el día")
    elif vista == "su-dia-corregido":
        espera("No marcó: se olvidó. Lo puso Patricia el 4 de febrero" in texto("#dlg"), "no dice quién corrigió ni por qué")
    elif vista == "corregir":
        espera(page.locator("#dlg input[data-campo='e']").input_value() == "9:11", "no trae la hora que marcó")
        guarda()
        espera(rojos() == ["Elige uno."], "deja corregir sin motivo")
        pone("e", "9:05")
        elige("mot", "Falló el equipo")
        guarda()
        page.click("[data-ver='mes']")
        espera("A su hora" in (page.locator("[data-abre='dramos 2027-02-09']").get_attribute("aria-label") or ""), "llegar a las 9:05 cuenta como tarde")
    elif vista == "mi-dia":
        espera(hay("#dlg [data-guardar], #dlg [data-corregir]") == 0 and "Tus días los revisa recursos humanos" in texto("#dlg"), "la jefa puede resolver sus propios días")
    elif vista == "mes":
        espera(hay("[data-revisar]") == 0 and hay("[data-bajar]") == 0, "deja revisar un mes que no termina, o descargar sin permiso")
        espera(hay(".ca--por button") == 5 and "8 min" in texto("tbody tr:has-text('Andrea')").split("\t")[-3:][0], "el mes no cuenta los pendientes o no resta lo perdonado")
        espera(hay(".ca--per button") == 1, "no se nota el día con perdón")
        espera("S/" not in texto(".screen") and hay("[data-soles]") == 0, "la jefa ve montos sin que se lo enciendan (RNF-20)")
        # 11 minutos tarde y 9 minutos tarde: los de 5 o menos no se cuentan
        minutos = [int(n) for n in page.locator("tbody .ca--tarde i").all_inner_texts()]
        espera(sorted(minutos) == [9, 11, 18] and min(minutos) > 5, "los minutos tarde no coinciden con las marcas")
    elif vista == "mes-falta":
        espera(hay("#dlg [data-si]") == 0 and "Falta resolver 5 días" in texto("#dlg") and hay("#dlg .cola__l > button") == 4, "deja dar por revisado con días pendientes")
        page.click("#dlg .cola__l > button >> nth=0")
        espera("¿A qué hora se fue Diego?" in texto("#dlg"), "desde la lista no se llega al día")
    elif vista == "mes-listo":
        page.click("#dlg [data-si]")
        espera(hay("[data-revisar]") == 0 and "Lo revisó Patricia el 1 de marzo" in texto(".mes"), "no queda dicho quién revisó el mes")
        page.click("[data-abre='dramos 2027-02-09']")
        page.click("#dlg [data-corregir]")
        elige("mot", "Se olvidó")
        guarda()
        espera(hay("[data-revisar]") == 1 and "otra vez por revisar" in texto(".hecho"), "corregir un mes revisado no pide revisarlo otra vez")
    elif vista == "mes-pagado-corregir":
        elige("mot", "Falló el equipo")
        guarda()
        espera(hay("[data-revisar]") == 0 and "Lo revisó Patricia" in texto(".mes"), "corregir un mes pagado lo vuelve a abrir")
    elif vista == "recursos-humanos":
        espera(any(t.startswith("Patricia") for t in cola()) and any("Miraflores" in t for t in cola()), "recursos humanos no ve los días de la jefa o de otras tiendas")
        page.click(".cola__l > button:has-text('Patricia')")
        espera(hay("#dlg [data-guardar]") == 1, "recursos humanos no puede resolver el día de la jefa")
        page.keyboard.press("Escape")
        page.select_option("#tie", "MIR")
        espera(hay(".li") == 3 and len(cola()) == 1, "el filtro por tienda no filtra")
    elif vista == "solo-mirar":
        espera(hay(".cola") == 0, "quien solo mira ve lo que otros deben resolver")
        page.click(".li:has-text('Marco')")
        espera(hay("#dlg [data-guardar], #dlg [data-corregir]") == 0, "quien solo mira puede corregir")
    elif vista == "error":
        page.click("[data-reintentar]")
        espera(hay(".li") == 6, "volver a intentar no carga el día")
    # ---------- Perdonar (RF-ASI-11) ----------
    elif vista == "su-dia":
        espera(hay("#dlg [data-perdonar]") == 0, "la jefa puede perdonar sin que se lo enciendan")
    elif vista == "perdonar":
        espera("hasta 60 minutos" in texto("#tope") and page.locator("#dlg [data-guardar]").get_attribute("aria-disabled") == "true", "no dice su tope o deja guardar sin responder")
        guarda()
        espera(rojos() == ["Elige una.", "Elige uno."], f"no marca lo que falta: {rojos()}")
        elige("cuanto", "parte")
        elige("mot", "Avisó a tiempo")
        for mala in ("", "0", "11", "dos"):
            pone("min", mala)
            guarda()
            espera(rojos() == ["Escribe de 1 a 10."], f"acepta perdonar «{mala}» minutos")
        pone("min", "4")
        espera(rojos() == [] and "4 de 60 minutos" in texto("#tope"), "no suma lo que se está perdonando")
        guarda()
        page.click("[data-ver='mes']")
        espera("7 min" in texto("tbody tr:has-text('Diego')"), "el mes no resta lo perdonado")
        page.click("[data-abre='dramos 2027-02-09']")
        espera(all(t in texto("#dlg") for t in ("9:11", "11 minutos tarde", "4 minutos", "7 minutos", "Avisó a tiempo. Patricia, 22 de febrero")), "no se ve lo que pasó, lo perdonado y lo que cuenta")
        page.click("#dlg [data-quitar]")
        espera("11 min" in texto("tbody tr:has-text('Diego')") and "Se quitó el perdón" in texto(".hecho"), "quitar el perdón no vuelve a contar los minutos")
        # Corregido el día, el perdón se revisa
        page.click("[data-abre='dramos 2027-02-09']")
        page.click("#dlg [data-perdonar]")
        elige("cuanto", "todo")
        elige("mot", "Fue por la tienda")
        guarda()
        page.click("[data-abre='dramos 2027-02-09']")
        page.click("#dlg [data-corregir]")
        pone("e", "9:20")
        elige("mot", "Falló el equipo")
        guarda()
        page.click("[data-ver='dia']")
        espera(any("Su día cambió" in t for t in cola()), "al corregir el día, el perdón no queda por revisar")
    elif vista == "perdonar-pasa":
        espera("Lo aprobará recursos humanos" in texto("#tope") and texto("#dlg [data-guardar]") == "Pedir aprobación", "perdonar una falta no pasa del tope de 60")
        guarda()
        page.click("[data-ver='mes']")
        espera("4 horas" not in texto() and hay(".ca--per button") == 1, "lo pedido ya cuenta antes de que lo aprueben")
        page.click("[data-abre='mhuaman 2027-02-04']")
        espera("Falta que lo aprueben" in texto("#dlg"), "no dice que falta aprobarlo")
    elif vista == "perdon-aprobar":
        espera("Lo pide Patricia" in texto("#dlg"), "no dice quién lo pide")
        elige("si", "No")
        guarda()
        espera(rojos() == ["Elige uno."], "deja no aprobar sin motivo")
        elige("si", "Sí")
        guarda()
        espera(all("Marco" not in t for t in cola()), "lo aprobado sigue por resolver")
        page.click("[data-ver='mes']")
        page.click("[data-abre='mhuaman 2027-02-04']")
        espera("Faltó" in texto("#dlg") and "Se le perdonó" in texto("#dlg") and "Rosa" in texto("#dlg"), "la falta perdonada no sigue señalada en su día")
    elif vista == "soles-mes":                              # RF-REM-19: solo lo que sale de la asistencia, nunca el sueldo
        montos = [t.replace("\u00a0", " ") for t in page.locator("[data-soles]").all_inner_texts()]
        espera(montos == ["S/ 0.00", "−S/ 0.92", "−S/ 44.77", "S/ 6.51", "S/ 0.00"], f"los montos no son los de las reglas: {montos}")
        espera(hay("[data-soles='pleon']") == 0, "la jefa puede cambiar lo suyo")
        page.click("[data-soles='mhuaman']")
        espera("gana solo comisión" in texto("#dlg") and hay("#dlg [data-linea]") == 0, "descuenta a quien gana solo comisión")
        page.keyboard.press("Escape")
        espera(page.evaluate("document.activeElement.dataset.soles") == "mhuaman", "el cursor no vuelve al monto")
        page.click("[data-mes='-1']")
        page.locator("[data-soles]").first.click()
        espera(hay("#dlg [data-linea]") == 0, "deja cambiar un mes que ya se pagó")
    elif vista == "soles-persona":
        page.click("[data-linea='falta']")
        tocar_apagado(page, "[data-guardar-soles]", fallas)
        espera(rojos() == ["Elige una.", "Elige uno."], "guarda sin monto o sin motivo")
        page.check("#dlg [value='parte']", force=True)
        for malo in ("", "0", "44.77", "50", "abc", "1.234"):
            page.fill("#dlg [data-campo='monto']", malo)
            espera("Escribe menos de S/ 44.77." in [t.replace("\u00a0", " ") for t in rojos()], f"acepta descontar «{malo}»")
        page.check("#dlg [value='nada']", force=True)
        page.check("#dlg [value='Avisó a tiempo']", force=True)
        page.click("[data-guardar-soles]")
        espera("no se le descontará nada" in texto(".hecho") and "S/ 0.00" in texto("[data-soles='ktorres']").replace("\u00a0", " "), "no descontar nada no queda en cero")
        page.click("[data-soles='ktorres']")
        espera(all(t in texto("#dlg").replace("\u00a0", " ") for t in ("Se calculó −S/ 44.77", "Avisó a tiempo. Patricia, 22 de febrero")), "se pierde lo calculado, el motivo o quién lo cambió")
        page.click("[data-linea='falta']")
        page.click("[data-quitar-soles]")
        espera("−S/ 44.77" in texto("[data-soles='ktorres']").replace("\u00a0", " "), "quitar el cambio no vuelve a lo calculado")
    elif vista == "soles-extra":
        page.fill("#dlg [data-campo='monto']", "5")
        tocar_apagado(page, "[data-guardar-soles]", fallas)
        espera([t.replace("\u00a0", " ") for t in rojos()] == ["Escribe más de S/ 6.51."], "deja pagar menos de las horas extra aprobadas")
    elif vista == "soles-por-revisar":
        espera("Su asistencia cambió" in texto("#dlg") and texto("#dlg [data-linea]") == "Revisar", "un cambio viejo no queda por revisar")
    elif vista == "reloj-traido":
        espera(all("Pedro" not in t for t in cola()), "después de traer las marcas del reloj, Pedro sigue por resolver")
    elif vista == "perdon-no-aprobado":
        espera("No se perdonó" in texto("#dlg") and "No avisó. Rosa" in texto("#dlg"), "no dice quién no lo aprobó ni por qué")
    elif vista == "mes-pagado":
        page.click("[data-abre='dramos 2027-01-14']")
        espera(hay("#dlg [data-perdonar], #dlg [data-quitar]") == 0, "deja cambiar el perdón de un mes pagado")
    if vista == "mi-dia":
        ir("perdonar")
        page.keyboard.press("Escape")
        page.click("[data-ver='mes']")
        page.click("[data-abre='pleon 2027-02-17']")
        espera(hay("#dlg [data-perdonar]") == 0, "alguien puede perdonarse a sí mismo")
    ir(vista)


def verificar_formas_de_marcar(page, fallas):
    """RF-ASI-04: el equipo de la tienda no se apaga, la tarjeta es de una sola persona y la huella pide confirmar tres cosas."""
    if "web-formas-de-marcar.html" not in page.url:
        return
    vista = page.locator(".screen").get_attribute("data-vista")

    def espera(si, frase):
        if not si:
            fallas.append(f"con qué se marca: {frase}")

    def texto(sel="#main"):
        return page.locator(sel).first.inner_text().replace("\u00a0", " ")

    def hay(sel):
        return page.locator(sel).count()

    if vista != "error":
        espera(hay(".fm") == 4 and hay("[data-forma]") == 3 and "Siempre encendido" in texto(".fm"), "el equipo de la tienda se puede apagar")
        espera(page.locator(".det").evaluate("x => x.scrollHeight <= x.clientHeight + 1"), "lo de la tienda no cabe")
    if vista == "miraflores":
        page.click("[data-t='SIS']")
        page.click("[data-forma='tarjetas']")
        espera("ya se puede usar el lector de tarjetas" in texto(".hecho"), "no dice qué se encendió")
        page.click("[data-volver]")
        espera(not page.locator("[data-forma='tarjetas']").is_checked(), "deshacer no lo apaga")
    elif vista == "sin-responder":
        espera("se marca en el equipo de la tienda" in texto(".fm__mal") and "hoy a las 9:12" in texto(".fm__mal"), "no dice desde cuándo falla ni con qué se marca")
    elif vista == "tarjetas":
        page.click("[data-registra='rsalazar']")
        page.click("[data-leyo]")
        espera("Rocío ya puede marcar" in texto("#dlg") and hay("[data-registra]") == 0, "no registra la tarjeta")
        page.click("[data-quita='phuaman']")
        page.keyboard.press("Escape")
        espera("2 de 3 personas" in texto(".det") and "tarjetas" in page.evaluate("Object.keys(document.activeElement.dataset).join()"), "no cuenta las tarjetas o pierde el lugar")
    elif vista == "tarjeta-de-otra-persona":
        espera("ya es de Pedro Huamán" in texto("#dlg"), "una tarjeta sirve para dos personas")
    elif vista == "huella":
        tocar_apagado(page, "#dlg [data-ok]", fallas)
        espera("Confirma las tres" in texto("#dlg"), "no dice qué falta confirmar")
        for i in range(3):
            page.locator("[data-confirma]").nth(i).check()
        page.wait_for_timeout(30)
        page.click("#dlg [data-ok]")
        espera(page.locator("[data-huella]").is_checked(), "con las tres cosas no se enciende")
    page.goto(page.url)


def verificar_marcas_reloj(page, fallas):
    """RF-ASI-04 (diseno.md §4.2): nada se guarda sin confirmar, no se repite y un código tiene una sola persona."""
    if "web-marcas-reloj.html" not in page.url:
        return
    vista = page.locator(".screen").get_attribute("data-vista")

    def espera(si, frase):
        if not si:
            fallas.append(f"marcas de un reloj: {frase}")

    def texto(sel="#main"):
        return page.locator(sel).first.inner_text().replace("\u00a0", " ")

    def cuantas():
        return [int(t) for t in page.locator(".grupos b").all_inner_texts()]

    if vista == "elegir":
        page.click("[data-archivo]")
        espera(cuantas() == [22, 2, 10, 1], f"no reparte bien lo que trae: {cuantas()}")
        espera(page.locator(".mr tbody tr").count() * 2 == 22, "la lista no suma las marcas nuevas")
        page.click("[data-g='sin']")
        page.check("[name='une'][value='rsalazar']", force=True)
        espera(cuantas() == [32, 2, 0, 1] and "Guardar 32 marcas" in texto(".head"), "unir el código con su persona no suma sus marcas")
        page.click("[data-guardar]")
        espera("32 marcas guardadas" in texto() and "sin guardar" not in texto(), "no dice cuántas guardó")
    elif vista == "guardado":
        espera("Quedaron 10 sin guardar" in texto(), "no avisa lo que quedó sin guardar")
    elif vista == "repetido":
        espera(cuantas()[0] == 0 and page.locator("[data-guardar]").count() == 0, "deja guardar dos veces el mismo archivo")
    elif vista == "sin-reloj":
        espera(page.locator("[data-archivo]").count() == 0, "pide un archivo sin tener reloj")
    page.goto(page.url)


def verificar_horarios(page, fallas):
    """RF-ASI-01 y 07: el horario anterior queda guardado, nadie anota sus permisos, sin la enfermedad ni montos, y campos en rojo (RNF-29)."""
    if "web-horarios.html" not in page.url:
        return
    url, vista = page.url, page.locator(".screen").get_attribute("data-vista")

    def espera(si, frase):
        if not si:
            fallas.append(f"horarios: {frase}")

    def texto(sel="#main"):
        return page.locator(sel).first.inner_text().replace("\u00a0", " ")

    def hay(sel):
        return page.locator(sel).count()

    def rojos():
        return page.locator(".falta:visible").all_inner_texts()

    def elige(nombre, valor):
        page.check(f"[name='{nombre}'][value='{valor}']", force=True)

    def guarda():
        page.click("#dlg [data-guardar]")

    def abierta():
        return page.locator("#dlg").is_visible()

    def ir(otra):
        page.goto(url.replace(f"vista={vista}", f"vista={otra}"))

    def fila(u):
        return " ".join(page.locator(f"tr:has([data-h='{u}'])").inner_text().split())

    def foco():
        return page.evaluate("JSON.stringify({ ...document.activeElement.dataset })")

    espera("S/" not in texto(".screen"), "se ve un monto: esta pantalla solo muestra días y horas")
    espera(hay("button:disabled:not(.bola):not(.cal button):not(.dias button)") == 0, "hay un botón apagado")
    if vista != "error":
        espera(page.locator("#main nav [aria-current]").count() == 1, "no se sabe en qué parte de Asistencia estamos")
    if abierta():
        espera(hay("#dlg .btn--pri") <= 1 and page.locator("#main").evaluate("x => x.inert"), "la ventana tiene más de un botón principal o deja tocar lo de atrás")
        caja = page.locator("#dlg .dialog").bounding_box()
        espera(caja["y"] >= 0 and caja["y"] + caja["height"] <= 900, "la ventana no cabe en la pantalla")
    else:
        for sel in (".sem", ".anio", ".pl"):
            if hay(sel):
                espera(page.locator(sel).evaluate("x => x.scrollHeight <= x.clientHeight + 1") or vista == "horario-guardado", f"{sel} queda cortado")

    if vista == "horarios":
        espera(hay(".sem tbody [data-h]") == 9, f"no están las nueve personas: {hay('.sem tbody [data-h]')}")
        espera("9:00 a 18:00" in fila("aquispe") and fila("aquispe").count("9:00") == 1, "los días iguales no van en una sola barra")
        espera("Permiso" in fila("ktorres"), "el permiso no se ve en la semana")
        page.click("[data-sem='1']")
        espera("Semana del 1 al 7 de marzo" in texto() and "Falta su horario" in fila("nmendoza"), "la persona nueva sin horario no se nota")
        espera("solo esta semana" in fila("lvargas") and "Vacaciones" in fila("jramos"), "no se ve el cambio de una semana o las vacaciones")
        page.click("[data-sem='1']")
        espera("13:00 a 22:00" in fila("lvargas"), "el cambio de una semana se quedó para siempre")
        page.click("[data-esta]")
        espera("Esta semana" in texto(), "no vuelve a esta semana")
        page.select_option("#tie", "MIR")
        espera(hay(".sem tbody [data-h]") == 3 and "Andrea" not in texto(".sem"), "la tienda no filtra")
        page.click("[data-ver='permisos']")
        espera(hay(".pb") == 1 and hay("[data-ver='permisos'][aria-current]") == 1, "la tienda elegida no sigue en los permisos")
        page.click("[data-ver='feriados']")
        espera(hay(".fd") == 16 and hay("#tie") == 0, "los feriados son de todas las tiendas")
    elif vista == "horarios-feriado":
        espera("Jueves Santo" in texto(".sem thead") and "Feriado" in fila("aquispe"), "el feriado no se ve en la semana")
    elif vista == "horario":
        espera("mañana, martes 23 de febrero" in texto("#dlg"), "no dice desde cuándo empieza")
        tocar_apagado(page, "#dlg [data-guardar]", fallas)
        espera(rojos() == ["Elige una."], f"no pide hasta cuándo: {rojos()}")
        page.fill("#dlg [data-campo='s']", "17:00")
        espera("42 horas a la semana" in texto("#dlg") and texto("#dlg .dias").count("a 17:00") == 6, "la hora no se pone en toda la semana")
        page.click("[data-t='5']")
        espera("sábado" in texto("#dlg .hv__f"), "tocar un día no lo elige solo a él")
        elige("va", "No")
        espera("35 horas" in texto("#dlg") and hay("#dlg [data-campo='e']") == 0, "el día no queda como descanso")
        elige("vale", "siempre")
        guarda()
        espera("Vale desde el martes 23 de febrero" in texto(".hecho") and not abierta(), "no se guardó el horario")
        espera("aquispe" in foco(), "al guardar se pierde el lugar")
        espera("9:00 a 18:00 9:00 a 17:00" in fila("aquispe"), f"lo que ya pasó también cambió: {fila('aquispe')}")
        page.click("[data-sem='-1']")
        espera("17:00" not in fila("aquispe"), "la semana anterior cambió")
        page.click("[data-h='aquispe']")
        page.click("[data-antes]")
        espera(hay(".antes li") == 3 and "Desde el 4 de enero de 2027" in texto(".antes"), "el horario anterior no quedó guardado")
        page.click("[data-volver]")
        espera("antes" in foco(), "al volver no queda en su botón")
        page.keyboard.press("Escape")
        espera(not abierta(), "Escape no cierra")
    elif vista == "horario-otra-tienda":
        elige("vale", "siempre")
        guarda()
        espera("en Miraflores" in fila("dramos"), "no se ve en qué tienda trabaja esos días")
    elif vista == "horario-solo-semana":
        guarda()
        espera("solo por esa semana" in texto(".hecho") and "9:00 a 18:00" in fila("lvargas"), "no se guardó solo esa semana")
        page.click("[data-sem='1']")
        espera("13:00 a 22:00" in fila("lvargas"), "el cambio siguió después de esa semana")
    elif vista == "horario-esta-semana":
        espera(page.locator("[data-t='0']").is_disabled() and page.locator("[data-t='1']").is_enabled(), "deja cambiar un día que ya pasó")
    elif vista == "horarios-pasada":
        page.click("[data-h='aquispe']")
        espera("mañana, martes 23" in texto("#dlg") and "Solo esta semana" in texto("#dlg"), "deja cambiar una semana que ya pasó")
    elif vista == "horario-muchas-horas":
        espera("60 horas a la semana" in texto("#dlg") and "Pasa de 48" in texto("#dlg"), "no avisa que pasa de 48 horas")
    elif vista == "horario-mal":
        espera("Entra a las 9:00. La salida va después." in rojos() and hay(".dias .mal") == 1, f"no dice qué está mal: {rojos()}")
        page.fill("#dlg [data-campo='s']", "14:00")
        espera(rojos() == ["Elige una."] and hay(".dias .mal") == 0, "lo corregido sigue en rojo")
        page.fill("#dlg [data-campo='s']", "7:00")
        page.click("[data-t='0']")
        page.click("[data-t='5']")
        tocar_apagado(page, "#dlg [data-guardar]", fallas)
        espera(hay("[data-toda][aria-pressed='true']") == 1 and any("va después" in x for x in rojos()), "el error de otro día queda escondido")
    elif vista == "horario-nuevo":
        espera("Horario de Nadia" in texto("#dlg") and "lunes 1 de marzo" in texto("#dlg") and hay("[data-antes]") == 0, "el primer horario no empieza el día que entra")
        page.fill("#dlg [data-campo='e']", "10:00")
        page.fill("#dlg [data-campo='s']", "19:00")
        guarda()
        espera("10:00 a 19:00" in fila("nmendoza") and hay(".falta-h") == 0, "sigue el aviso de que falta su horario")
    elif vista == "horario-nuevo-falta":
        espera(rojos() == ["Escríbela así: 9:00.", "Escríbela así: 18:00."], f"no dice qué falta: {rojos()}")
        for i in range(6):
            page.click(f"[data-t='{i}']")
        elige("va", "No")
        tocar_apagado(page, "#dlg [data-guardar]", fallas)
        espera("Elige al menos un día de trabajo." in rojos(), "deja un horario sin días de trabajo")
    elif vista == "horario-no-marca":
        tocar_apagado(page, "#dlg [data-guardar]", fallas)
        espera(rojos() == ["Elige uno."], "no pide el motivo de no marcar")
        elige("mot", "Trabaja fuera de la tienda")
        guarda()
        espera("No marca asistencia" in fila("nmendoza"), "no se ve que no marca")
    elif vista == "permisos":
        espera(hay(".pb") == 4 and hay(".pl__f") == 4, "no están los cuatro permisos")
        page.click("[data-cinco='-1']")
        espera("Descanso médico" in texto(".pl"), "no se ven los que ya pasaron")
        page.click("[data-nuevo]")
        page.select_option("[data-campo='quien']", "ktorres")
        elige("que", "vacaciones")
        page.click("[data-cal='1']")
        page.click("[data-c='2027-03-08']")
        espera("toca también el último" in texto(".pv__c"), "no dice que falta el último día")
        page.click("[data-c='2027-03-14']")
        espera("7 días, del 8 al 14 de marzo. Vuelve el martes 16 de marzo." in texto(".pv__c"), f"los días o la vuelta están mal: {texto('.pv__t')}")
        guarda()
        espera("Vacaciones de Kevin guardadas" in texto(".hecho") and hay(".pb[aria-label^='Vacaciones de Kevin']") == 1, "no se guardaron las vacaciones o no se ven")
        page.click("[data-ver='horarios']")
        page.click("[data-sem='1']")
        page.click("[data-sem='1']")
        espera("Vacaciones" in fila("ktorres"), "las vacaciones no llegan al horario")
    elif vista == "permiso-falta":
        espera(rojos() == ["Toca los días en el calendario.", "Elige a la persona.", "Elige una."], f"no dice todo lo que falta: {rojos()}")
        page.click("[data-c='2027-02-26']")
        espera("Toca los días en el calendario." not in rojos(), "lo corregido sigue en rojo")
        elige("que", "permiso")
        tocar_apagado(page, "#dlg [data-guardar]", fallas)
        espera("Elige uno." in rojos(), "el permiso no pide su motivo")
    elif vista == "permiso-medico":
        espera(hay("#dlg input[type='text']") == 0 and hay("#dlg textarea") == 0 and hay("[name='mot']") == 0, "pide escribir la enfermedad")
        espera(hay("[name='pago']") == 0, "pregunta si se paga un descanso médico")
        guarda()
        espera("Descanso médico de Pedro guardado, jueves 18 de febrero" in texto(".hecho"), "no se guardó el descanso médico")
    elif vista == "permiso-se-cruza":
        espera("Del 15 al 22 de marzo también falta Diego." in texto("#dlg"), "no avisa que falta otra persona")
        guarda()
        espera(not abierta(), "el aviso no deja guardar")
    elif vista == "permiso-ya-tiene":
        espera(rojos() == ["Diego ya tiene vacaciones del 15 al 29 de marzo."], f"deja dos permisos el mismo día: {rojos()}")
        espera("2027-03-18" in foco(), "el cursor no va al día que falla")
    elif vista == "permiso-vino":
        espera(rojos() == ["Andrea vino el lunes 22 de febrero. Ese día no puede ir."], f"deja un permiso en un día trabajado: {rojos()}")
    elif vista == "permiso":
        espera(all(x in texto("#dlg") for x in ("Del 1 al 15 de marzo", "Martes 16 de marzo", "Rosa Medina")), "faltan datos del permiso")
    elif vista == "permiso-cambiar":
        page.click("[data-c='2027-03-15']")
        page.click("[data-c='2027-03-21']")
        guarda()
        espera("del 15 al 21 de marzo" in texto(".hecho") and hay(".pb") == 4, "no se cambiaron las fechas")
    elif vista == "permiso-anular":
        tocar_apagado(page, "#dlg [data-guardar]", fallas)
        espera(rojos() == ["Elige uno."], "anula sin motivo")
        elige("mot", "Se anotó por error")
        guarda()
        espera("Permiso de Kevin anulado" in texto(".hecho") and hay(".pb") == 3, "no se anuló")
    elif vista == "permiso-mes-pagado":
        espera("Enero ya se pagó: el cambio irá en el pago de febrero." in texto("#dlg"), "no avisa que el mes ya se pagó")
    elif vista == "feriados":
        espera(hay(".fd") == 16 and hay(".anio section") == 12 and hay(".fd--ya button") == 0, "no están los feriados del año")
        page.click("[data-anio='1']")
        espera("2028" in texto() and "Jueves Santo" in texto(".anio section:nth-child(4)"), "Semana Santa no se mueve con el año")
    elif vista == "feriado-falta":
        espera(rojos() == ["Toca el día en el calendario.", "Escribe el nombre."], f"no dice qué falta: {rojos()}")
        espera(page.locator("[data-c='2027-02-22']").is_disabled(), "deja poner un feriado en un día que ya pasó")
    elif vista == "feriado-nuevo":
        guarda()
        espera("Feriado por elecciones" in texto(".anio section:nth-child(4)") and hay(".fd") == 17, "no se agregó el feriado")
    elif vista == "feriado-quitar":
        guarda()
        espera("ya no es feriado" in texto(".hecho") and hay(".fd") == 15, "no se quitó el feriado")
    elif vista == "jefa-horarios":
        espera(hay(".sem tbody [data-h]") == 6 and hay(".sem__s") == 0 and hay("#tie") == 0, "la jefa ve otras tiendas")
        page.click("[data-h='aquispe']")
        espera(hay("#dlg input") == 0 and "recursos humanos" in texto("#dlg"), "la jefa puede cambiar horarios")
    elif vista == "jefa-permiso-nuevo":
        nombres = page.locator("[data-campo='quien'] option").all_inner_texts()
        espera("Patricia León" not in nombres and len(nombres) == 6, f"la jefa puede darse un permiso o ve a otra tienda: {nombres}")
    elif vista == "jefa-mi-permiso":
        espera(hay("[data-cambiar], [data-anular]") == 0 and "Tus permisos los ve recursos humanos." in texto("#dlg"), "la jefa puede cambiar su propio permiso")
    elif vista == "jefa-feriados":
        espera(hay("[data-feriado]") == 0 and hay("button.fd") == 0, "la jefa puede cambiar los feriados")
    elif vista == "error":
        page.click("[data-reintentar]")
        espera(hay(".sem tbody [data-h]") == 9, "volver a intentar no carga")
    if page.locator(".screen").get_attribute("data-vista") != vista or page.url != url:
        ir(vista)


def verificar_tiendas(page, fallas):
    """RF-INV-01: tiendas y sus almacenes; tienda nueva en una pantalla, nada se borra (RN-27), permisos (RN-23) y campos en rojo (RNF-29)."""
    if "web-tiendas.html" not in page.url:
        return
    url, vista = page.url, page.locator(".screen").get_attribute("data-vista")

    def espera(si, frase):
        if not si:
            fallas.append(f"tiendas: {frase}")

    def texto(sel=".det"):
        return page.locator(sel).inner_text().replace("\u00a0", " ")

    def rojos():
        return page.locator(".falta:visible").all_inner_texts()

    def hay(sel):
        return page.locator(sel).count()

    def foco():
        return page.evaluate("document.activeElement.id || JSON.stringify({ ...document.activeElement.dataset })")

    def ir(otra):
        page.goto(url.replace(f"vista={vista}", f"vista={otra}"))

    espera(hay(".main .btn--pri:visible") <= 1, "hay más de un botón principal")
    espera(hay(".screen button:disabled") == 0, "hay un botón apagado")
    pie = page.locator(".pie")
    if pie.count():
        caja, det = pie.bounding_box(), page.locator(".det").bounding_box()
        espera(caja["y"] + caja["height"] <= det["y"] + det["height"], "el botón del final queda cortado")

    if vista == "tiendas":
        espera(hay("[data-g]") == 4 and "Surquillo" in page.locator("[data-g]").last.inner_text(), "no salen las 4 tiendas, la cerrada al final")
        espera(hay(".alms li") == 3 and "Domingo, 11:00 a 20:00" in texto() and "4 personas" in texto(), "faltan almacenes, horario o personas de Miraflores")
        # Lo de tienda y depósito es lo mismo que cuenta Inventario
        suma = page.evaluate("VARIANTES.reduce((s, x) => s + hay(x, 'MIR'), 0)")
        nums = [int(n) for n in page.locator(".alms .num b").all_inner_texts()]
        espera(nums[0] + nums[1] == suma, "tienda más depósito no suma lo que dice Inventario")
        page.click("[data-g='CEN']")
        espera(hay(".alms li") == 4 and "Domingo, no abre" in texto() and "CEN" in foco(), "al elegir Centro no cambia la ficha")
        page.click("[data-almacen='cen-d']")
        page.fill("#alm", "Sótano")
        page.click("#dlg [data-ok]")
        espera("Sótano" in texto() and "cen-d" in foco(), "no cambia el nombre del almacén")
        page.click("[data-agregar]")
        page.keyboard.press("Escape")
        espera(not page.locator("#dlg").is_visible() and "agregar" in foco(), "al cerrar la ventana, el cursor no vuelve al botón")
    elif vista == "sin-uso":
        espera("Sin uso desde el 30 nov 2026" in texto() and "2 almacenes" in page.locator("[data-g='SIS']").inner_text(), "el almacén sin uso cuenta como usado")
        page.click("[data-usar]")
        espera("Sin uso" not in texto() and "3 almacenes" in page.locator("[data-g='SIS']").inner_text(), "no se puede volver a usar el almacén")
    elif vista == "cerrada":
        espera("Terminó el contrato" in texto() and hay(".alms") == 0 and hay("[data-editar]") == 0 and hay("[data-abrir]") == 1, "la tienda cerrada deja cambiar o no dice por qué cerró")
    elif vista == "solo-mirar":
        espera(hay(".main button:not([data-g])") == 0 and hay(".alms li") == 3, "quien solo mira encuentra botones para cambiar")
    elif vista == "vacio":
        espera(hay("[data-nueva]") == 1 and "Todavía no hay tiendas" in texto(".vacio"), "sin tiendas no ofrece agregar la primera")
        page.click("[data-nueva]")
        espera(foco() == "nom", "no abre la tienda nueva")
    elif vista == "error":
        page.click("[data-reintentar]")
        espera(hay("[data-g]") == 4, "volver a intentar no carga las tiendas")
    elif vista == "nueva":
        tocar_apagado(page, "[data-guardar]", fallas)
        espera(len(rojos()) == 3 and foco() == "nom", "no marca los tres datos que faltan")
        page.fill("#nom", "miraflóres")
        espera(any("Ya hay una tienda Miraflores" in r for r in rojos()), "acepta un nombre repetido con otra tilde")
        page.fill("#nom", "Los Olivos")
        espera(page.locator("#letrero text").text_content() == "Los Olivos", "el letrero no muestra el nombre")
        page.fill("#dir", "Av. Alfredo Mendiola 3698")
        page.fill("#tel", "986 412 740")
        espera(rojos() == [], "el rojo no se va al corregir")
        for dia in (0, 1):
            page.uncheck(f"[data-dia='{dia}']")
        tocar_apagado(page, "[data-guardar]", fallas)
        espera(rojos() == ["Elige al menos un día."] and '"dia":"0"' in foco(), "deja guardar una tienda que nunca abre")
        page.check("[data-dia='2']")
        page.check("[data-con='MERMAS']")
        page.click("[data-guardar]")
        espera(hay(".alms li") == 3 and "Mermas" in texto() and "Lunes a sábado, no abre" in texto(), "la tienda nueva no sale con sus almacenes y su horario")
        espera("Nadie todavía" in texto() and "quién trabaja ahí" in texto(".hecho") and hay(".hecho a[href='web-usuarios.html']") == 1, "no avisa que falta elegir personas")
        espera(page.locator("[data-g]").last.get_attribute("data-g") == "SUR", "la tienda nueva sale después de la cerrada")
    elif vista == "nueva-repetida":
        espera(rojos() == ["Surquillo ya existe, pero está cerrada."] and foco() == "nom", "no dice que esa tienda existe y está cerrada")
    elif vista == "cambiar":
        espera(hay("[data-con]") == 0 and page.locator("#nom").input_value() == "Miraflores", "al cambiar datos vuelve a pedir los almacenes")
        page.click("[data-guardar]")
        espera("Cambios guardados" in texto(".hecho"), "su propio nombre sale como repetido")
    elif vista == "cambiar-falta":
        espera(len(rojos()) == 2 and any("cerrar después de abrir" in r for r in rojos()) and foco() == "tel", "no marca el teléfono y la hora")
        page.click("[data-salir]")
        espera("986 412 705" in texto() and "Domingo, 11:00 a 20:00" in texto(), "volver sin guardar cambió los datos")
    elif vista == "cambiar-guardado":
        espera("Todos los días, 10:00 a 21:00" in texto(), "no junta los días con el mismo horario")
    elif vista == "almacen-nuevo":
        page.check("[name='tipo'][value='DEPOSITO']", force=True)
        espera(page.locator("#alm").input_value() == "Depósito 2", "no propone un nombre libre")
        page.fill("#alm", "Sótano")
        page.check("[name='tipo'][value='MERMAS']", force=True)
        espera(page.locator("#alm").input_value() == "Sótano", "borra el nombre que se escribió")
        page.click("#dlg [data-ok]")
        espera("Sótano" in texto() and "Dañado o perdido" in texto(), "no agrega el almacén")
    elif vista == "almacen-falta":
        espera(len(rojos()) == 2, "no marca el tipo y el nombre")
    elif vista == "almacen-repetido":
        espera(rojos() == ["Ya hay un almacén Depósito en esta tienda."], "acepta dos almacenes con el mismo nombre")
    elif vista == "almacen-cambiar":
        espera("21 unidades" in texto("#dlg") and hay("[data-quitar]") == 0, "deja de usar un almacén con productos")
    elif vista == "almacen-vacio":
        espera(hay("[data-quitar]") == 1, "no deja quitar un almacén vacío")
    elif vista == "almacen-tienda":
        espera(hay("[data-quitar]") == 0 and "No se puede quitar" in texto("#dlg"), "deja quitar el almacén Tienda")
    elif vista == "almacen-quitado":
        espera("Sin uso desde el 22 feb 2027" in texto() and hay(".alms li") == 4, "el almacén quitado desaparece")
    elif vista == "cerrar-pendiente":
        espera(page.locator(".queda b").all_inner_texts() == ["94", "3", "1", "2", "3"] and hay("#dlg [data-ok]") == 0, "deja cerrar una tienda con cosas por terminar")
    elif vista == "cerrar":
        espera("Las 2 personas" in texto("#dlg"), "no dice a cuántas personas afecta")
        page.check("[name='motivo'][value='Otro motivo']", force=True)
        tocar_apagado(page, "#dlg [data-ok]", fallas)
        espera(rojos() == ["Escribe el motivo."] and foco() == "cual", "no pide cuál es el otro motivo")
        page.fill("#cual", "Obra en la calle")
        page.click("#dlg [data-ok]")
        espera("Obra en la calle" in texto() and "Cerrada desde el 22 feb 2027" in texto(), "no guarda el motivo del cierre")
        page.click("[data-g='MIR']")
        page.click("[data-g='SIS']")
        page.click("[data-abrir]")
        espera(hay(".alms li") == 3 and "2 personas" in texto(), "al abrirla otra vez pierde sus almacenes o su gente")
    elif vista == "cerrar-falta":
        espera(rojos() == ["Elige uno."], "deja cerrar sin motivo")
    if vista == "nueva-llena":
        ir("tiendas")
        page.evaluate("LOCALES.splice(1)")
        page.click("[data-g='CEN']")
        page.click("[data-cerrar-tienda]")
        espera("única tienda abierta" in texto("#dlg") and hay("#dlg [data-ok]") == 0, "deja cerrar la única tienda")


def verificar_auditoria(page, fallas):
    """RF-SEC-10 y RNF-10: quién, qué, cuándo, desde qué equipo, antes y después; solo se mira y avisa si un registro cambió."""
    if "web-auditoria.html" not in page.url:
        return
    url, vista = page.url, page.locator(".screen").get_attribute("data-vista")
    filas = page.locator("[data-r]")

    def espera(si, frase):
        if not si:
            fallas.append(f"auditoría: {frase}")

    def texto(sel):
        return page.locator(sel).inner_text().replace("\u00a0", " ")

    def rojos():
        return page.locator(".falta:visible").all_inner_texts()

    def elige(menu, opcion):
        page.click(f'[data-menu="{menu}"]')
        page.click(f'.au-menu [data-v="{opcion}"]')

    def dias():
        return page.locator('[data-menu="dia"]').inner_text().strip()

    botones = " ".join(page.locator("#main button").all_inner_texts()).lower()
    espera(not any(x in botones for x in ("editar", "borrar", "eliminar", "corregir")), "deja cambiar o borrar lo registrado (RNF-10)")
    if filas.count():
        ficha = texto(".au-ficha")
        espera(all(x in ficha for x in ("Quién", "Cuándo")), "la ficha no dice quién o cuándo")
        espera("Desde" in ficha or "El sistema" in ficha, "la ficha no dice desde qué equipo")
        horas = page.evaluate("[...document.querySelectorAll('.au-lista time')].map((x) => x.textContent)")
        espera(page.locator(".au-dia").count() > 1 or horas == sorted(horas, reverse=True), "lo más reciente no va primero")
        espera(page.locator(".foot").count() == 0 or page.evaluate("(() => { const l = document.querySelector('.au-lista'); return l.scrollHeight <= l.clientHeight + 1; })()"), "la lista tapa el cambio de página")
    if vista == "inicio":
        espera(filas.count() == 8 and "de 22" in texto(".foot"), "no muestra los últimos 7 días")
        espera(all(x in texto(".au-ficha") for x in ("S/ 899.00", "S/ 791.12", "Cliente frecuente", "Patricia León", "Tablet de la caja 2")), "la ficha no da el antes, el después, el motivo, quién autorizó y el equipo")
        page.click("[data-pag='1']")
        espera(texto(".foot").startswith("9 a 16"), "no pasa de página")
        page.focus("[data-r] >> nth=2")
        page.keyboard.press("Enter")
        espera(filas.nth(2).get_attribute("aria-pressed") == "true", "no se elige con el teclado")
        espera("Revisado hoy a las 02:00" in texto(".au-bien"), "no dice cuándo se revisó (RNF-10)")
        elige("tie", "MIR")
        elige("dia", "hoy")
        espera("No pasó nada" in texto("#zona"), "no dice que no hubo nada")
        page.click('[data-quita="tie"]')
        espera(filas.count() == 5 and dias() == "Hoy", "Hoy no filtra o la equis no quita la tienda")
        page.click("[data-todo]") if page.locator("[data-todo]").count() else elige("dia", "semana")
        page.fill("#q", "galaxy a55")
        espera(filas.count() == 3 and dias() == "Cualquier día", "buscar no mira todos los días")
        page.fill("#q", "lucia vargas")
        espera(filas.count() == 2, "no encuentra a la persona sin tilde")
        page.fill("#q", "")
        espera(dias() == "Últimos 7 días" and "de 22" in texto(".foot"), "al borrar la búsqueda no vuelve a los 7 días")
        elige("hizo", "productos")
        page.locator("[data-r]", has_text="Cambió un precio").click()
        page.click("[data-historia]")
        espera(filas.count() == 3 and "Creó un producto" in texto(".au-lista") and "S/ 1 549.00 a S/ 1 499.00" in texto(".au-lista"), "no cuenta toda la historia del producto")
        page.click("[data-soltar]")
        page.click("[data-persona]")
        espera(filas.count() == 4 and all("Elena" in x for x in filas.all_inner_texts()), "no sigue a la persona")
        espera("Elena Paredes" in texto('[data-menu="quien"]'), "el filtro no dice a quién se sigue")
    elif vista.startswith("menu-"):
        nums = [int(x.split()[0]) for x in page.locator(".au-menu .au-op > b").all_inner_texts()]
        if vista == "menu-que-hizo":
            areas = [int(x.split()[0]) for x in page.locator(".au-op--area > b").all_inner_texts()]
            espera(sum(areas) == 22 and sum(nums) == 44, "los números de Qué hizo no suman el total")
            page.click('.au-menu [data-v="Precios"]')
            espera(filas.count() == 1, "elegir Precios no filtra")
        elif vista == "menu-persona":
            espera(sum(nums) == 22 and nums == sorted(nums, reverse=True), "los números de Persona no suman o no van de más a menos")
        elif vista == "menu-equipo":
            espera(sum(nums) == 21, "los números de Equipo no suman (el sistema no usa equipo)")
        page.goto(url)
        for boton in page.locator(".au-menu .au-op[data-v]").all()[:3]:
            valor, n = boton.get_attribute("data-v"), int(boton.locator("b").inner_text().split()[0]) if boton.locator("b").count() else -1
            boton.click()
            pie = texto(".foot span >> nth=0")
            espera(n == -1 or pie.split(" de ")[-1].split()[0] == str(n), f"el menú dice {n} en {valor} y la lista muestra {pie}")
            page.goto(url)
        page.keyboard.press("Escape")
        espera(page.locator(".au-menu").count() == 0, "Escape no cierra el menú")
    elif vista == "ventas":
        espera(page.locator(".au-lista .au-ico:not(.au-ico--ventas)").count() == 0, "mezcla otras áreas")
    elif vista == "descuentos":
        espera(filas.count() == 2 and all("descuento" in x for x in filas.all_inner_texts()), "mezcla otras acciones")
    elif vista == "un-equipo":
        espera(filas.count() == 4, "no filtra por equipo")
    elif vista == "varios-filtros":
        espera(filas.count() == 2 and page.locator(".au-f--on").count() == 3, "no junta los filtros")
        page.click('[data-menu="quien"]')
        espera(page.locator('.au-menu [data-v="lvargas"]').count() == 1, "el menú esconde a las otras personas")
    elif vista == "no-se-permitio":
        espera(filas.count() == 3 == page.locator(".au-no").count(), "mezcla lo que sí se permitió")
        espera(page.locator(".au-nega", has_text="No se permitió").count() == 1 and page.locator(".au-cambio").count() == 0, "no dice por qué no se permitió")
        page.click("#no")
        espera("de 22" in texto(".foot"), "el interruptor no se apaga")
    elif vista == "sueldo":
        espera("S/" not in texto(".au-ficha") and "permiso en Personal" in texto(".au-ficha"), "muestra el monto del sueldo")
    elif vista == "sin-internet":
        espera("llegó a las 15:20" in texto(".au-ficha"), "no dice que se hizo sin internet")
    elif vista == "el-sistema":
        espera("El sistema" in texto(".au-ficha") and page.locator("[data-persona]").count() == 0, "no dice que lo hizo el sistema")
    elif vista == "fechas":
        page.keyboard.press("Escape")
        espera(page.locator("#dlg").is_hidden() and dias() == "Últimos 7 días", "Escape no deja todo como estaba")
        elige("dia", "otro")
        espera(page.locator("#dlg").is_visible(), "no deja elegir fechas")
    elif vista == "fechas-falta":
        espera(rojos() == ["Elige desde qué día.", "Elige hasta qué día."], "no marca las fechas que faltan")
    elif vista == "fechas-mal":
        espera(rojos() == ["Es antes del primer día."], "acepta las fechas al revés")
        page.fill("#hasta", "2027-06-09")
        espera(rojos() == [], "lo rojo no se va al corregir")
        page.click("#dlg [data-ok]")
        espera(dias() == "8 jun a 9 jun", "no dice qué fechas se ven")
    elif vista == "fechas-elegidas":
        espera(filas.count() == 6, "no respeta las fechas elegidas")
    elif vista == "descargar":
        d = texto("#dlg")
        espera("22" in d and "todas las tiendas" in d and page.locator(".au-antes li").count() == 3, "no dice qué baja o quién bajó antes")
        page.check('[value="PDF"]')
        page.click("#dlg [data-ok]")
        espera(".pdf con 22 registros" in texto(".hecho"), "no baja en PDF")
        espera("Descargó la auditoría" in filas.first.inner_text() and "Nuria" in filas.first.inner_text(), "la descarga no queda anotada")
    elif vista == "descargar-filtrado":
        espera(all(x in texto(".au-lleva") for x in ("5", "Ventas y caja", "Centro")), "no dice con qué filtros baja")
    elif vista == "descargar-nada":
        espera(rojos() == ["No hay registros. Elige otros días o quita un filtro."], "deja bajar un archivo vacío")
    elif vista == "descargado":
        espera(".xlsx con 6 registros" in texto(".hecho") and "Quedó anotado" in texto(".hecho"), "no dice qué se descargó o que quedó anotado")
    elif vista == "no-cuadra":
        if not page.locator(".au-roto", has_text="Alguien cambió un registro").count():
            fallas.append("auditoría: no avisa que un registro cambió (RNF-10)")
            return
        espera(all(x in texto(".au-roto") for x in ("Día del Padre", "S/ 1 200.00", "S/ 900.00")), "el aviso no dice cuál, qué decía y qué dice")
        espera(page.locator(".au-bien").count() == 0, "dice que nada cambió junto al aviso rojo")
        page.click("[data-roto]")
        espera("Fue cambiado" in page.locator(".table__row--sel").inner_text(), "no lleva al registro cambiado")
    elif vista == "registro-cambiado":
        espera("S/ 900.00" in texto(".au-mal"), "la ficha no dice qué cambió")
        espera(page.evaluate("(() => { const f = document.querySelector('.au-ficha'); return f.scrollHeight <= f.clientHeight + 1; })()"), "la ficha no entra entera")
    elif vista == "no-cargo":
        page.click("[data-reintentar]")
        espera(filas.count() == 8, "no vuelve a cargar")
    elif vista == "solo-mirar":
        espera(page.locator("[data-baja]").count() == 0, "deja descargar sin permiso")
    else:
        return
    page.goto(url)


def verificar_finanzas(page, fallas):
    """Finanzas: vencimientos, pagos y cobros, entradas y salidas por tienda y el archivo del contador."""
    if "web-finanzas.html" not in page.url:
        return
    vista = page.url.split("vista=")[-1]

    def espera(si, frase):
        if not si:
            fallas.append(f"{vista}: {frase}")

    def aviso():
        return page.locator(".hecho").inner_text().replace("\u00a0", " ")

    if page.locator(".fi-suma").count() and page.locator("#dlg").is_hidden():
        todo = soles(page.locator(".fi-suma b").inner_text())
        espera(abs(todo - sum(soles(t) for t in page.locator(".fi-plazo b").all_inner_texts())) < 0.01, "los plazos no suman el total")
        espera(abs(todo - sum(soles(t) for t in page.locator(".fi-monto").all_inner_texts())) < 0.01, "la lista no suma el total")
        dias = page.evaluate("[...document.querySelectorAll('[data-c]')].map((e) => CUENTAS[e.dataset.c].vence)")
        espera(dias == sorted(dias), "la lista no empieza por lo que vence primero (RF-FIN-01)")
        amarillos = page.locator(".fi-lista .pildora--ya").all_inner_texts()
        espera(all(t.startswith("Venció") or t == "Vence hoy" for t in amarillos), "el amarillo marca algo que no urge")
    if vista == "debemos":
        page.click("input[name=f-como][value=Efectivo]")
        page.click("[data-directo]")
        espera(page.evaluate("CUENTAS.find((c) => c.doc === 'F032-0048817').pagos") == [["2027-07-30", 849600, "Efectivo"]], "pagar de un toque no anota el monto completo, hoy y cómo")
        page.click("[data-deshacer]")
        espera(page.locator("[data-c]").count() == 9 and page.evaluate("CUENTAS.find((c) => c.doc === 'F032-0048817').pagos.length") == 0, "deshacer no devuelve la cuenta a la lista")
        page.click("[data-pago]")
        page.fill("#p-monto", "")
        tocar_apagado(page, "#dlg [data-ok]", fallas)
        espera(_campos_en_rojo(page) == ["p-monto"], "deja anotar un pago sin monto")
        page.keyboard.press("Escape")
        espera(page.locator("#dlg").is_hidden(), "la ventana no se cierra con Escape")
    if vista == "pago-de-mas":
        espera(_campos_en_rojo(page) == ["p-monto"], "deja pagar más de lo que falta")
    if vista == "pago-fecha-mal":
        espera(_campos_en_rojo(page) == ["p-dia"], "deja anotar un pago en un día que no llega")
    if vista == "pagado":
        espera("Pago de S/ 8 496.00 a Deltron." in aviso() and page.locator("[data-c]").count() == 8, "lo pagado sigue en la lista")
    if vista == "pago-en-parte-guardado":
        espera("Faltan S/ 4 496.00" in aviso(), "no dice cuánto falta después de pagar una parte")
        page.click("[data-tab=flujo]")
        espera(page.evaluate("movimientos('2027-07').filter((m) => m.quien === 'Deltron' && m.f === '2027-07-30').map((m) => m.monto)") == [400000], "el pago no entra a las salidas (RF-FIN-02)")
    if vista == "cobrado":
        espera("Andrea ya ganó S/ 196.54" in aviso(), "al cobrar no dice que el vendedor ya ganó (RF-REM-07)")
        espera(page.evaluate("cuentas('aquispe', '2027-07').espera") == 0, "la comisión sigue por confirmar después de cobrar")
        page.click("[data-deshacer]")
        espera(page.evaluate("cuentas('aquispe', '2027-07').espera") == 19654, "deshacer el cobro no devuelve la comisión a por confirmar")
    if page.locator(".fi-flujo").count() and page.locator("#dlg").is_hidden():
        neto = 0
        for fila in page.locator(".fi-tienda:not(.fi-tienda--todas)").all():
            entro, salio = [soles(t) for t in fila.locator("em").all_inner_texts()]
            quedo = soles(fila.locator(".fi-quedo b").inner_text()) * (-1 if "Faltó" in fila.inner_text() else 1)
            espera(abs(entro - salio - quedo) <= 1, f"lo que quedó no es lo que entró menos lo que salió: {fila.inner_text()!r}")
            neto += quedo
        espera(abs(neto - soles(page.locator(".fi-tienda--todas .fi-quedo b").inner_text())) <= 3, "las tiendas no suman el total")
        for bloque in page.locator(".fi-lin").all():
            espera(abs(soles(bloque.locator("h3 b").inner_text()) - sum(soles(t) for t in bloque.locator("em").all_inner_texts())) <= 6, "las líneas no suman su total")
    if vista == "entro-y-salio":
        page.locator("[data-st=SIS]").press("Enter")
        espera(page.locator(".fi-side h2").inner_text() == "San Isidro", "con el teclado no se elige la tienda")
        page.click("[data-linea=alquiler]")
        espera("S/ 4 100.00" in page.locator("#dlg").inner_text().replace("\u00a0", " "), "no abre los movimientos de la línea")
    if vista == "gasto":
        page.click("input[name=g-que][value=alquiler]")
        espera(page.input_value("#g-quien") != "", "no propone a quién se le pagó la última vez")
        page.click("input[name=g-como][value='Todavía no']")
        espera(page.locator("#g-dia").is_visible(), "si todavía no se paga, no pregunta hasta cuándo")
    if vista == "gasto-falta":
        espera(_campos_en_rojo(page) == ["g-que", "g-quien", "g-monto", "g-tie"], f"no marca todo lo que falta: {_campos_en_rojo(page)}")
    if vista == "gasto-guardado":
        espera(page.locator("[data-c]").count() == 8 and page.locator(".foot").is_visible(), "con diez cuentas no pasa a dos páginas")
        espera("Vence el 6 ago" in aviso() and page.locator(".fi-quien h2").inner_text() == "Agua de Lima", "el gasto por pagar no queda en la lista")
    if vista == "archivo-nada":
        espera(page.locator("#falta-a-que").is_visible(), "deja descargar un archivo sin nada")
    if vista == "archivo":
        page.click("[data-csv]")
        espera(".csv" in aviso(), "Descargar CSV no baja un CSV")
        page.click("[data-archivo]")
        page.click("input[name=a-mes][value=Julio]")
        espera("Julio todavía no termina" in page.locator("#dlg").inner_text(), "no avisa que el mes sigue abierto")
    if vista == "solo-mirar":
        espera(page.locator("[data-pago], [data-directo], [data-gasto], [data-archivo]").count() == 0, "quien solo mira puede anotar o descargar")
    page.goto(page.url)
    page.wait_for_load_state("networkidle")


def verificar_sueldos(page, fallas):
    """Pago de sueldos: cada total sale de sus partes, los ajustes, los tres pasos y lo que ya no se cambia."""
    if "web-sueldos.html" not in page.url:
        return
    vista = page.url.split("vista=")[-1]

    def espera(si, frase):
        if not si:
            fallas.append(f"{vista}: {frase}")

    def aviso():
        return page.locator(".hecho").inner_text().replace("\u00a0", " ")

    def total():
        return soles(page.locator(".su-suma > b").inner_text())

    if page.locator(".su-boleta").count():
        partes = sum((-1 if "−" in t else 1) * soles(t) for t in page.locator(".su-boleta b").all_inner_texts() if t != "Sin monto")
        espera(abs(partes - soles(page.locator(".su-total b").inner_text())) < 0.01, "las partes no suman lo que se le paga (RF-REM-08)")
        espera("mínimo" not in page.locator(".su-ficha").inner_text().lower(), "la ficha habla de completar hasta el sueldo mínimo (RN-19)")
    if vista == "julio":
        suma = sum(int(f.get_attribute("data-pago")) for f in page.locator("[data-g]").all())
        page.click("[data-pag='1']")
        suma += sum(int(f.get_attribute("data-pago")) for f in page.locator("[data-g]").all())
        espera(abs(suma / 100 - total()) < 0.01, "la lista no suma el total")
        page.click("[data-pag='-1']")
        page.focus("[data-g=bsalcedo]")
        page.keyboard.press("Enter")
        espera(page.locator(".su-yo h2").inner_text() == "Bruno Salcedo", "la fila no se abre con el teclado")
        espera(page.locator("[data-aprobar], [data-cerrar-mes]").count() == 0, "recursos humanos puede aprobar lo que prepara (CU-16)")
    if vista == "entro-a-mitad":
        espera(page.evaluate("(() => { const q = pagoDe(PAGOS.find((x) => x.id === 'raguilar'), '2027-07'); return q.fijo === Math.round(113000 * 13 / 30); })()"), "el sueldo fijo no va por los días que trabajó (RN-18)")
    if vista == "mes-anterior":
        espera(page.evaluate("pagosDe('2027-06').reduce((s, q) => s + q.pago, 0) === (18200 * 100) + VENDEDORES.reduce((s, q) => s + cuentas(q.id, '2027-06').gano, 0)"), "junio no coincide con lo que Finanzas anotó")
        espera(page.locator("[data-ajuste], [data-quita], [data-enviar]").count() == 0, "un mes cerrado se puede cambiar (CU-16)")
    if vista == "una-venta":
        filas = page.locator(".cr-lin em").all_inner_texts()
        espera(len(filas) == 3 and soles(page.locator(".cr-abierta header b").inner_text()) == 28.11, "no se llega hasta la venta y su cálculo (RNF-19)")
        page.click("[data-salir]")
        page.click("[data-salir]")
        espera(page.locator(".su-boleta").count() == 1, "volver no regresa a su pago")
    if vista == "sumar":
        antes = page.locator("#a-queda").inner_text()
        page.fill("#a-monto", "150")
        espera(soles(page.locator("#a-queda").inner_text()) - soles(antes) == 150, "el total no cambia mientras se escribe")
        page.check("#dlg [value=Otro]", force=True)
        tocar_apagado(page, "#dlg [data-ok]", fallas)
        espera(_campos_en_rojo(page) == ["a-otro"], "deja «Otro» sin decir cuál (RF-REM-09)")
        page.keyboard.press("Escape")
        espera(page.locator("#dlg").is_hidden(), "la ventana no se cierra con Escape")
    if vista == "ajuste-falta":
        espera(_campos_en_rojo(page) == ["a-monto", "a-mot"], "no marca el monto y el motivo que faltan (RNF-29)")
    if vista == "descontar-de-mas":
        espera(_campos_en_rojo(page) == ["a-monto"], "deja descontar más de lo que gana")
    if vista == "ajuste-guardado":
        con = total()
        espera("Se suman S/ 150.00 a Kevin." in aviso(), "no dice qué se sumó")
        page.click("[data-deshacer]")
        espera(abs(con - total() - 150) < 0.01, "deshacer no quita el ajuste")
    if vista == "con-ajuste":
        con = total()
        page.click("[data-quita]")
        espera(abs(con - total() - 80) < 0.01 and page.locator("[data-deshacer]").count() == 1, "quitar un ajuste no baja el total o no se puede deshacer")
    if vista == "enviar":
        espera(page.locator(".su-faltan li").count() == 2 and "agosto" in page.locator("#dlg").inner_text(), "no avisa qué ventas sin internet faltan (CU-16, 2a)")
    if vista == "enviado":
        espera("Enviado a Raúl" in aviso() and page.locator("[data-ajuste]").count() == 0, "se puede cambiar lo que gerencia está revisando")
        page.click("[data-deshacer]")
        espera(page.locator("[data-enviar]").count() == 1, "deshacer no lo trae de vuelta")
    if vista == "gerente":
        espera(page.locator("[data-ajuste], [data-quita]").count() == 0, "el gerente cambia montos que solo debe aprobar")
        page.click("[data-aprobar]")
        espera("Aprobado" in aviso() and page.locator("[data-deshacer]").count() == 1, "aprobar no es de un toque con deshacer")
    if vista == "devolver-falta":
        espera(_campos_en_rojo(page) == ["d-que"], "deja devolver sin decir qué revisar (CU-16, 4a)")
    if vista == "devuelto":
        espera("Raúl pide revisar" in page.locator(".su-aviso").inner_text() and page.locator("[data-enviar]").count() == 1, "recursos humanos no ve el comentario o no puede reenviar")
    if vista == "cerrado":
        espera("sueldos-julio-2027.xlsx" in aviso() and page.locator("[data-ajuste], [data-deshacer], [data-enviar]").count() == 0, "lo cerrado se puede cambiar o no se descarga (RF-REM-10)")
    if vista == "administrador":
        espera(page.locator("[data-enviar], [data-aprobar], [data-devolver], [data-cerrar-mes], [data-ajuste]").count() == 0, "el administrador puede mover el pago de sueldos")
    if vista == "contador":
        espera(page.locator("[data-bajar]").count() == 1 and page.locator("[data-ajuste]").count() == 0, "el contador no descarga o puede cambiar montos")
    pedro = "pagoDe(PAGOS.find((x) => x.id === 'phuaman'), '2027-07')"
    if vista == "con-descuentos":
        espera(soles(page.locator(".su-total b").inner_text()) == 1267.60 and page.evaluate(pedro + ".bruto") == 146760, "no da lo del ejemplo del diseño de asistencia (RF-REM-15 a 19)")
        espera("antes de AFP u ONP" in page.locator(".su-ficha").inner_text(), "no aclara que falta AFP u ONP (RN-19)")
        espera(page.locator(".su-men").count() > 1 and "200.00" in page.locator(".su-boleta").inner_text(), "no se ve la cuota del adelanto o lo descontado")
    if vista == "tardanzas":
        espera(page.locator(".su-dias .su-dia").count() == 3 and page.locator(".su-dias").inner_text().count("min") == 3, "las tardanzas no dicen el día y los minutos (RNF-19)")
    if vista == "perdonar":
        espera(soles(page.locator("#p-queda").inner_text()) == 0, "perdonar todo no deja el descuento en cero")
        tocar_apagado(page, "#dlg [data-ok]", fallas)
        espera(_campos_en_rojo(page) == ["p-mot"], "deja perdonar sin motivo")
        page.check("#dlg [value=Otro]", force=True)
        tocar_apagado(page, "#dlg [data-ok]", fallas)
        espera(_campos_en_rojo(page) == ["p-otro"], "deja «Otro» sin decir cuál")
    if vista == "perdonar-falta":
        espera(_campos_en_rojo(page) == ["p-mot", "p-n"] or _campos_en_rojo(page) == ["p-n", "p-mot"], "deja perdonar más minutos de los que llegó tarde")
    if vista == "perdonado":
        espera(page.evaluate(pedro + ".pago") == 126969 and "−S/ 2.08" in page.locator(".su-perdon").inner_text().replace("\u00a0", " "), "perdonar 20 minutos no da lo del ejemplo del diseño")
        espera("Rosa Medina" in page.locator(".su-perdon").inner_text(), "no queda quién perdonó")
        page.click("[data-deshacer]")
        espera(page.evaluate(pedro + ".pago") == 126760, "deshacer no quita el perdón")
    if vista == "falta-perdonada":
        espera(page.evaluate(pedro + ".pago") == 126760 + 5167, "perdonar la falta no devuelve el día y su descanso")
    if vista == "gerente-perdonado":
        espera("Rosa Medina" in page.locator(".su-perdon").inner_text() and page.locator("[data-perdonar], [data-noperdonar]").count() == 0, "el gerente no ve quién perdonó o puede cambiarlo")
    if vista == "sin-monto":
        espera("Sin monto" in page.locator(".su-ficha").inner_text() and page.locator("[data-monto]").count() == 1, "las horas extra de quien gana solo comisión no piden su monto")
    if vista == "poner-monto-falta":
        espera(sorted(_campos_en_rojo(page)) == ["m-n", "m-por"], "deja poner el monto sin decir cuánto y cómo se calculó")
        page.fill("#m-n", "25")
        page.fill("#m-por", "Dos horas de la sucursal")
        antes = total()
        page.click("#dlg [data-ok]")
        espera(abs(total() - antes - 25) < 0.01, "el monto puesto a mano no se suma")
    if vista == "falta-revisar":
        page.click("[data-enviar]")
        espera(page.locator("#dlg .su-faltan li").count() == 2 and page.locator("#dlg [data-ok]").count() == 0, "deja enviar el mes con una tienda sin revisar o un monto pendiente")
        espera("San Isidro" in page.locator("#dlg").inner_text() and "Marco" in page.locator("#dlg").inner_text(), "no dice qué falta para enviar")
    if vista == "a-mano":
        espera(page.evaluate("pagosDe('2027-07').every((q) => !q.cuota && !q.asi.length)"), "antes de octubre se descuenta solo y a mano a la vez")
    if vista == "sumar":
        page.click("[data-ajuste]")
        page.check("#dlg [value=Descontar]", force=True)
        espera("Tardanzas" not in page.locator("#dlg").inner_text() and "Adelanto" not in page.locator("#dlg").inner_text(), "se puede descontar a mano lo que ya se descuenta solo")


def verificar_reglas_asistencia(page, fallas):
    """Reglas de asistencia: mes de 30 o días reales con su ejemplo, desde qué mes empiezan y quién las cambia (RF-REM-15 a 17)."""
    if "web-sueldos-reglas.html" not in page.url:
        return
    vista = page.url.split("vista=")[-1]

    def espera(si, frase):
        if not si:
            fallas.append(f"{vista}: {frase}")

    def gana():
        return [soles(t) for t in page.locator("#prueba tfoot td").all_inner_texts()]

    if vista == "reglas":
        espera(gana() == [1467.60, 1468.65], "el ejemplo no da lo del diseño en julio (§4.4)")
        page.select_option("#ej", "2027-09")
        espera(len(set(gana())) == 1 and "da igual" in page.locator("#prueba").inner_text(), "un mes de 30 días no da lo mismo en las dos formas")
        page.fill("#r-tolera", "10")
        espera("−S/ 3.33" in page.locator("#prueba").inner_text().replace("\u00a0", " "), "cambiar la tolerancia no cambia el ejemplo")
        page.focus("[name=dias]:checked")
        page.keyboard.press("ArrowRight")
        espera(page.locator("[name=dias][value=mes]").is_checked() and page.locator("thead .su-on").inner_text() == "Entre 30", "no se elige con el teclado")
        espera(page.locator(".cr-cual a").count() == 2, "no se puede pasar a las reglas de comisiones")
    if vista == "febrero":
        espera(gana() == [1467.60, 1465.29], "el ejemplo no da lo del diseño en febrero (§4.4)")
    if vista == "falta":
        espera(sorted(_campos_en_rojo(page)) == ["cuota", "extra", "h2", "tolera"] and page.locator("#dlg").is_hidden(), "no marca todo lo que falta, o deja pagar menos del 25 % por horas extra (RNF-29)")
    if vista == "guardar":
        espera(page.locator("#dlg [value=Agosto]").is_checked() and "cerrados no cambian" in page.locator("#dlg").inner_text(), "no dice desde qué mes empieza ni que lo cerrado no cambia")
    if vista == "guardado":
        espera("Empieza en agosto" in page.locator(".hecho").inner_text() and page.evaluate("reglaAsi('2027-07').dias === 30 && reglaAsi('2027-08').dias === 'mes'"), "la regla nueva cambia un mes anterior")
        page.click("[data-deshacer]")
        espera(page.evaluate("reglaAsi('2027-08').dias === 30") and page.locator("[name=dias][value='30']").is_checked(), "deshacer no deja las reglas de antes")
    if vista == "julio-enviado":
        espera(page.locator("#dlg [name=g-mes]").count() == 2 and "Julio" not in " ".join(page.locator("#dlg [role=radiogroup]").all_inner_texts()), "deja cambiar un mes que ya se envió")
    if vista == "sin-cambios":
        espera(page.locator("#dlg").is_hidden() and "No cambiaste nada" in page.locator(".hecho").inner_text(), "guarda reglas iguales")
    if vista == "solo-mirar":
        espera(page.locator("[data-guardar], [data-r]").count() == 0 and page.locator("[name=dias]:enabled").count() == 0, "recursos humanos cambia reglas que solo cambia el administrador")


def verificar_reportes(page, fallas):
    """Reportes: los totales salen de las ventas, la ganancia solo para quien puede verla y las entradas y salidas cuadran."""
    if "web-reportes.html" not in page.url:
        return
    vista = page.url.split("vista=")[-1]

    def espera(si, frase):
        if not si:
            fallas.append(f"{vista}: {frase}")

    grande = page.locator(".re-num__g dd")
    if page.locator(".re-siete").count():
        va = soles(grande.inner_text())
        espera(abs(va - soles(page.locator(".re-siete [aria-pressed=true] b").inner_text())) < 1, "el día elegido no coincide con lo vendido")
        if page.locator(".re-tiendas").count() and "de-una-tienda" not in vista and vista != "dia-sin-ventas":
            espera(abs(va - sum(soles(t) for t in page.locator(".re-tiendas b").all_inner_texts())) <= 2, "las tiendas no suman lo del día")
        altos = page.evaluate("[...document.querySelectorAll('.re-siete button')].map((b) => [b.querySelector('i').offsetHeight, vendidoDe(HECHAS.filter((v) => v.f === b.dataset.dia))])")
        if vista == "hoy":
            tope = max(altos, key=lambda x: x[1])
            espera(all(abs(h / tope[0] - v / tope[1]) < 0.02 for h, v in altos), "el alto de las barras no corresponde a lo vendido")
            page.click("[data-dia='2027-07-19']")
            espera("Ayer vendimos" in page.locator(".re-num").inner_text() and soles(grande.inner_text()) == 13268, "tocar otro día no lo muestra ahí mismo")
    if page.locator(".re-mes").count():
        espera(abs(soles(grande.inner_text()) - sum(soles(b.get_attribute("aria-label").split(", ")[-1]) for b in page.locator("[data-col]:not(:disabled)").all())) < 20, "los días no suman lo del mes")
    if vista == "ventas":
        espera(abs(soles(grande.inner_text()) - sum(soles(t) for t in page.locator(".re-de em").all_inner_texts())) < 6, "las categorías no suman lo vendido")
        page.hover("[data-col='2027-07-08']")
        espera(page.locator("#dice").is_visible() and "8 jul" in page.locator("#dice").inner_text(), "pasar por un día no dice cuánto se vendió")
        page.click("[data-col='2027-07-08']")
        espera("El 8 jul vendimos" in page.locator(".re-num").inner_text(), "tocar un día no abre su detalle")
    if vista == "mercaderia":
        espera(page.evaluate("SKU.every((x) => kardexDe(x).every((m, i, xs) => i + 1 === xs.length || m.queda - m.c === xs[i + 1].queda))"), "las entradas y salidas no cuadran con lo que queda (RF-INV-05)")
        espera(soles(grande.inner_text()) == page.evaluate("Math.round(SKU.reduce((s, x) => s + cuantoHay(x) * x.costo, 0) / 100)"), "el valor de la mercadería no es existencias por costo")
        page.focus("[data-p='MBA-M3-13']")
        page.keyboard.press("Enter")
        espera("MacBook" in page.locator(".re-prod").inner_text(), "la fila no se abre con el teclado")
    if vista == "no-se-vende":
        espera(page.evaluate("SKU.filter(quieto).every((x) => dia(DIA_R) - dia(x.ultima) > 90)") and page.locator("[data-p]").count() == 3, "«No se vende» no son más de 90 días (RN-42)")
    if vista.startswith("jefe-de-tienda"):
        texto = page.locator("#main").inner_text()
        espera("Ganancia" not in texto and "Cuesta" not in texto and "Vale" not in texto, "el jefe de tienda ve costos o ganancia")
        espera(page.locator("#tie").count() == 0, "el jefe de tienda ve otras tiendas")
    if vista == "descargado":
        espera("ventas-julio-2027.xlsx" in page.locator(".hecho").inner_text(), "la descarga no dice qué archivo bajó")


def verificar_app_reportes(page, fallas):
    """La app del gerente: el día, cómo cerraría el mes frente a la meta y la compra en borrador (CU-13)."""
    if "app-proyecciones.html" not in page.url or "vista=" not in page.url:
        return
    vista = page.url.split("vista=")[-1]

    def espera(si, frase):
        if not si:
            fallas.append(f"{vista}: {frase}")

    if vista == "hoy":
        espera(soles(page.locator(".grande").inner_text()) == 7606, "el día no coincide con el de la web (RF-REP-02)")
        espera("menos que ayer a esta hora" in page.locator(".rp-ayer").inner_text() and "Ganancia" in page.locator(".rp-gano").inner_text(), "no compara con ayer o no dice la ganancia")
        for ver in ("tiendas", "gente"):
            page.click(f"[data-ve={ver}]")
            espera(abs(sum(soles(t) for t in page.locator(".rp-fila em").all_inner_texts()) - 7606) <= 3, f"la lista de {ver} no suma lo del día")
        espera(page.locator(".rp-filas").count() == 1, "se apilan las listas en vez de ver una a la vez")
    if vista == "hoy-pagos":
        espera(page.evaluate("pagaron(delDia('', DIA_R)).reduce((s, x) => s + x.v, 0) === delDia('', DIA_R).filter((v) => v.est !== 'credito').reduce((s, v) => s + conIgvR(v), 0)"), "los pagos no suman lo que pagaron los clientes")
        espera("con IGV" in page.locator(".rp-bloque").inner_text() and page.locator(".pie").count() == 0, "no aclara que los pagos van con IGV")
    if vista == "sin-ver-ganancia":
        espera("Ganancia" not in page.locator(".screen").inner_text(), "se ve la ganancia sin tener el permiso")
        page.click("[data-p=mes]")
        page.click("[data-ve=reponer]")
        espera("Costaría" not in page.locator(".screen").inner_text(), "se ven los costos sin tener el permiso")
    if vista == "mes":
        espera(page.evaluate("(() => { const p = proyeccion(), d = porDia(); return d.hace * 11 >= p.meta - p.va && (d.hace - 1) * 11 < p.meta - p.va; })()"), "lo que hay que vender al día no llega a la meta")
        espera(page.locator(".rp-fila--meta").count() == 3 and abs(sum(soles(t) for t in page.locator(".rp-fila em").all_inner_texts()) - soles(page.locator(".grande").inner_text())) <= 3, "las tiendas no suman cómo cerraría el mes")
    if vista == "no-se-vende":
        espera(page.evaluate("parado().every((q) => quieto(q.x) && q.hay > 0)") and page.locator(".rp-fila").count() == page.evaluate("parado().length"), "la lista de lo que no se vende no coincide con la web")
    if vista == "reponer":
        antes = soles(page.locator(".rp-pide p b").inner_text())
        espera(page.evaluate("(() => { const p = proyeccion(); return p.semanas.reduce((s, x) => s + x.va, 0) === p.va && Math.abs(p.semanas.reduce((s, x) => s + x.falta, 0) - p.falta) < 500; })()"), "las semanas no suman la proyección (RF-REP-03)")
        espera(page.evaluate("reponer().every((x) => x.dias < 14 && x.pedir === Math.ceil(ritmo(x, x.t) * 30) - cuantoHay(x, x.t))"), "lo sugerido no sigue la fórmula de reposición")
        page.uncheck("[data-k] >> nth=0")
        espera("8 productos" in page.locator("[data-crear]").inner_text(), "apagar un producto no lo saca de la compra")
        espera(soles(page.locator(".rp-pide p b").inner_text()) < antes, "apagar un producto no baja lo que costaría")
        page.click("[data-crear]")
        espera(page.locator("[data-k]").count() == 1, "la compra se lleva un producto apagado")
        page.click("[data-deshacer]")
        espera(page.locator("[data-k]").count() == 9, "deshacer no devuelve la lista")
    if vista == "compra-creada":
        espera("en borrador" in page.locator(".rp-nota--bien").inner_text() and "revisa antes de pedir" in page.locator(".rp-nota--bien").inner_text(), "no aclara que Compras la revisa (RN-42)")
    if vista == "compra-nada":
        espera("Prende al menos un producto." in page.locator(".rp-falta").inner_text(), "crear sin productos no dice qué falta (RNF-29)")
    if vista == "compra-sin-internet":
        espera("Necesitas internet" in page.locator(".rp-falta").inner_text() and page.locator(".rp-nota--bien").count() == 0, "crea la compra sin internet")


def verificar_comision(page, fallas):
    """El aviso de comisión coincide con la última venta confirmada."""
    if page.locator(".toast b").count() == 0:
        return
    aviso = page.locator(".toast b").inner_text()
    fila = page.locator(".mv:not(.mv--espera):not(.mv--credito):not(.mv--dev) .mv__amt").first.inner_text()
    if abs(soles(aviso.split("con")[0]) - soles(fila)) > 0.01:
        fallas.append(f"aviso de comisión ({aviso}) no coincide con su última venta ({fila})")


def verificar_enlaces(page, fallas):
    """De la venta se llega a lo demás de la caja y se vuelve; Campañas y Leads abren las cuatro pantallas de marketing."""
    archivo, q = urlsplit(page.url).path.rsplit("/", 1)[-1], parse_qs(urlsplit(page.url).query)
    vista = q.get("vista", [""])[0]
    aqui = page.url
    if archivo == "pos-venta.html":
        lleva = page.locator("[data-total]").count()
        if page.locator("[data-acc='otras']").count() != (0 if lleva else 1):
            fallas.append("«Más» solo se ofrece sin una venta empezada")
        if vista in ("inicio", "sin-internet"):
            page.click("[data-acc='otras']")
            rutas = page.locator("#otras a").evaluate_all("(xs) => xs.map((x) => x.href)")
            if [urlsplit(r).path.rsplit("/", 1)[-1] for r in rutas] != ["pos-cobro-separacion.html", "pos-cobro-reparacion.html", "pos-devolucion.html", "pos-por-revisar.html", "pos-caja.html"]:
                fallas.append(f"«Más» lleva a {rutas}")
            page.keyboard.press("Escape")
            if page.locator("#otras").is_visible() or page.evaluate("document.activeElement.dataset.acc") != "otras":
                fallas.append("Escape no cierra «Más» o el cursor no vuelve a su botón")
            for r in rutas:
                page.goto(r)
                pedida, real = parse_qs(urlsplit(r).query).get("vista", [""])[0], page.locator(".screen").get_attribute("data-vista")
                if pedida and pedida != real:
                    fallas.append(f"{r} abre la vista {real}")
                if vista == "inicio":
                    page.locator("[data-acc='vender']").first.click()
                    page.wait_for_url("**/pos-venta.html*")
    elif archivo in ("web-campanas.html", "web-leads.html") and vista in ("lista", "lista-supervisor", "lista-supervisora", "lista-vendedor"):
        menu = page.locator(".riel [data-nombre]").evaluate_all("(xs) => xs.filter((x) => ['Campañas', 'Leads', 'Contactos', 'Resultados'].includes(x.dataset.nombre)).map((x) => [x.dataset.nombre, x.href])")
        esperado = ["Leads"] if vista == "lista-vendedor" else ["Campañas", "Leads", "Contactos", "Resultados"]
        if [n for n, _ in menu] != esperado:
            fallas.append(f"el menú de marketing muestra {[n for n, _ in menu]}")
        for n, ruta in menu:
            page.goto(ruta)
            if page.locator(".riel .on").get_attribute("data-nombre") != n:
                fallas.append(f"«{n}» no abre su pantalla: {ruta}")
        page.goto(aqui)
        if archivo == "web-campanas.html":
            # Los envíos son los mismos que se ven en Contactos y en Resultados
            aca = page.evaluate("({ m: ENVIOS.mensajes, a: ENVIOS.anuncios })")
            otra = page.context.browser.new_page()
            otra.goto(aqui.split("web-campanas.html")[0] + "web-panel-marketing.html")
            alla = otra.evaluate("""(() => { const f = (u) => isoDe(dia(HOY_MKT) - u.d), t = (k) => USOS.filter((u) => u.tipo === k).map(f).sort(); return { m: t('wsp'), a: t('red')[0] }; })()""")
            otra.close()
            if aca != alla:
                fallas.append(f"los envíos no son los de Contactos: {aca} y {alla}")
            if page.locator("[data-envios]").count() != 1 or page.locator(".env").count() != len(aca["m"]):
                fallas.append("los envíos a grupos no van en una sola fila, con una raya por mensaje")
            page.locator("#f-estado label").nth(1).click()
            if page.locator("[data-envios]").count():
                fallas.append("los envíos a grupos no tienen estado y salen en «Activas»")
            page.goto(aqui)
            page.fill("#f-q", "envios")
            if page.locator("[data-envios]").count() != 1 or page.locator(".crono__f").count() != 1:
                fallas.append("buscar «envios» no encuentra los envíos a grupos")
            if page.locator("#filas").evaluate("(x) => x.scrollHeight > x.clientHeight + 1"):
                fallas.append("la lista de campañas no cabe")
            page.goto(aqui)
            page.click("[data-envios] a")
            if page.locator(".screen").get_attribute("data-vista") != "envios":
                fallas.append("los envíos a grupos no abren Resultados")
    else:
        return
    page.goto(aqui)


def verificar_campanas(page, fallas):
    """Campañas (MKT-01): código en el enlace de WhatsApp, utm_campaign en minúsculas y acciones según estado y permiso."""
    pantalla = page.locator(".screen")
    if "web-campanas.html" not in page.url or pantalla.get_attribute("data-vista") is None:
        return
    perfil = pantalla.get_attribute("data-perfil")
    visibles = {b.get_attribute("data-accion") for b in page.locator(".screen [data-accion]:visible").all()}
    if perfil == "supervisor":
        crear = page.locator('.screen [data-perm="campaign:create"]:visible').count()
        if visibles or crear:
            fallas.append(f"la supervisora con solo campaign:view ve acciones {sorted(visibles)} o crear ({crear}) (MKT-01-E22)")
    if pantalla.get_attribute("data-pane") != "detalle":
        return
    codigo = page.locator("[data-campana]").get_attribute("data-campana")
    estado = pantalla.get_attribute("data-estado")
    cabecera = {b.get_attribute("data-accion") for b in page.locator("#det-acciones [data-accion]:visible").all()}
    esperado = ACCIONES_CAMPANA[estado] if perfil == "marketing" else set()
    if cabecera != esperado:
        fallas.append(f"acciones en {estado}: {sorted(cabecera)}, se esperan {sorted(esperado)}")
    enlace = page.locator("#wa-link").inner_text()
    partes = urlsplit(enlace)
    texto = parse_qs(partes.query).get("text", [""])[0]
    if partes.scheme != "https" or partes.netloc != "wa.me" or not re.fullmatch(r"/\d{8,15}", partes.path):
        fallas.append(f"enlace de WhatsApp mal formado: {enlace}")
    if not re.search(rf"(?<![A-Za-z0-9-]){re.escape(codigo)}(?![A-Za-z0-9-])", texto, re.I):
        fallas.append(f"el mensaje del enlace no incluye {codigo}: «{texto}» (MKT-01-E7, E8)")
    if texto != page.locator("#wa-msg").input_value():
        fallas.append("el enlace de WhatsApp no corresponde al mensaje prellenado")
    for valor in page.locator("[data-utm-campaign]").all_inner_texts():
        if valor != codigo.lower():
            fallas.append(f"utm_campaign «{valor}», se espera el código en minúsculas «{codigo.lower()}» (MKT-01-E9)")
    con_utm = parse_qs(urlsplit(page.locator("#gen-link").inner_text()).query)
    if con_utm.get("utm_campaign") != [codigo.lower()] or "ref" not in con_utm:
        fallas.append(f"enlace con UTM sin utm_campaign={codigo.lower()} o sin los parámetros previos (MKT-01-E10)")
    for monto in page.locator(".soles").all_inner_texts():
        if not re.fullmatch(r"S/ \d{1,3}( \d{3})*\.\d{2}", monto):
            fallas.append(f"monto con formato distinto de «S/ 3 000.00»: «{monto}»")


def verificar_stock(page, fallas):
    """Stock mínimo (CU-25): disponible, avisos, orden de Stock bajo, plazo de Sin movimiento y permisos."""
    if "web-stock-minimo.html" not in page.url:
        return
    pantalla = page.locator(".screen")
    perfil, pane = pantalla.get_attribute("data-perfil"), pantalla.get_attribute("data-pane")
    editar = page.locator('.screen [data-perm="stock_minimum:edit"]:visible').count()
    if perfil != "comprador" and editar:
        fallas.append(f"el perfil {perfil} sin stock_minimum:edit ve controles para editar (CU-25-E2)")
    if perfil == "supervisora" and page.locator('.screen [data-perm="stock_minimum:view"]:visible').count():
        fallas.append("la supervisora sin stock_minimum:view ve Stock mínimo en el menú")
    cortados = page.evaluate("""() => [...document.querySelectorAll('.screen .side, .screen .table')]
        .filter((el) => el.offsetParent && el.scrollHeight > el.clientHeight + 1)
        .map((el) => `${el.className} (${el.scrollHeight - el.clientHeight}px)`)""")
    fallas += [f"contenido cortado en {c}" for c in cortados]
    if pane == "minimos":
        for fila in page.locator("#m-filas [data-sku]").all():
            disp, minimo, estado = fila.get_attribute("data-disp"), fila.get_attribute("data-min"), fila.get_attribute("data-estado")
            bajo = minimo not in ("", "0") and int(disp) <= int(minimo)
            if estado == "aviso" and not bajo:
                fallas.append(f"{fila.get_attribute('data-sku')}: aviso abierto con disponible {disp} sobre el mínimo {minimo} (RN-41)")
            if estado == "sobre" and bajo:
                fallas.append(f"{fila.get_attribute('data-sku')}: disponible {disp} en el mínimo {minimo} sin aviso abierto (RN-41)")
        if page.locator("#s-calc").count() and page.locator("#s-calc").is_visible():
            partes = [int(t.replace("−", "-")) for t in page.locator("#s-calc [data-suma]").all_inner_texts()]
            total = int(page.locator("#s-calc [data-total]").inner_text())
            if sum(partes) != total:
                fallas.append(f"desglose del disponible suma {sum(partes)}, se muestra {total} (FR-003)")
    if pane == "bajo":
        faltantes = []
        for fila in page.locator("#b-filas [data-sku]").all():
            disp, minimo, falta = (int(fila.get_attribute(a)) for a in ("data-disp", "data-min", "data-faltan"))
            if disp > minimo or falta != minimo - disp + 1:
                fallas.append(f"{fila.get_attribute('data-sku')}: disponible {disp}, mínimo {minimo}, faltan {falta} (CU-25-E23)")
            faltantes.append(falta)
        if faltantes != sorted(faltantes, reverse=True):
            fallas.append(f"Stock bajo no está ordenado de mayor a menor faltante: {faltantes} (FR-010)")
    if pane == "quietos":
        from datetime import date
        hoy = date.fromisoformat(pantalla.get_attribute("data-hoy"))
        plazo = int(pantalla.get_attribute("data-plazo"))
        for fila in page.locator("#q-filas [data-ultimo]").all():
            dias = (hoy - date.fromisoformat(fila.get_attribute("data-ultimo"))).days
            if dias != int(fila.get_attribute("data-dias")) or dias <= plazo:
                fallas.append(f"fila con último movimiento {fila.get_attribute('data-ultimo')}: {fila.get_attribute('data-dias')} días, plazo {plazo} (FR-012)")


def verificar_acceso(page, fallas):
    """Acceso y permisos: ingreso (CU-08), autorización de supervisor (CU-09) y perfiles (CU-19)."""
    archivo = urlsplit(page.url).path.rsplit("/", 1)[-1]
    if archivo not in VISTAS_ACCESO:
        return
    pedida = parse_qs(urlsplit(page.url).query)["vista"][0]
    vista = page.locator(".screen").get_attribute("data-vista")
    if vista != pedida:
        fallas.append(f"se abrió la vista {vista}, se pidió {pedida}")
    cortados = page.evaluate("""() => [...document.querySelectorAll('.screen .side, .screen .table, .screen .mods, .screen .det, .screen .cuenta__izq')]
        .filter((el) => el.offsetParent && el.scrollHeight > el.clientHeight + 1)
        .map((el) => `${el.className} (${el.scrollHeight - el.clientHeight}px)`)""")
    fallas += [f"contenido cortado en {c}" for c in cortados]
    tecnicas = TECNICAS.findall(page.locator(".screen").inner_text())
    if tecnicas:
        fallas.append(f"usa palabras técnicas: {sorted(set(tecnicas))}")
    if archivo == "web-acceso.html":
        marcas = [r.get_attribute("data-marcas") for r in page.locator(".tiempo:visible").all()]
        esperado = ["30"] if vista in ("mfa-codigo", "mfa-error", "sesion-vencida") else []
        if marcas != esperado:
            fallas.append(f"regla de tiempo con marcas {marcas}, se espera {esperado} (30 s del código, 30 min de sesión)")
        if vista in ("contrasena-nueva", "contrasena-cambiar"):
            for clave, vale in (("gato-27", False), ("gatos-27", True), *((("atorres-27", False),) if vista == "contrasena-cambiar" else ())):
                page.fill("#n1", clave)
                page.fill("#n2", clave)
                page.wait_for_timeout(30)
                if page.locator("#n-ok").is_enabled() != vale:
                    fallas.append(f"contraseña de {len(clave)} caracteres: se espera {'aceptarla' if vale else 'rechazarla'} (mínimo 8, RF-SEC-09)")
            page.fill("#n2", "")
        if vista in ("sin-acceso", "sin-perfil"):
            if page.locator(".screen .table:visible").count():
                fallas.append("la pantalla sin acceso muestra datos (RF-SEC-16)")
            menu = page.locator("#riel [data-nombre]:not(.riel__marca, .riel__yo)").evaluate_all("(xs) => xs.map((x) => x.dataset.nombre)")
            esperado = ["Inicio", "Inventario", "Compras"] if vista == "sin-acceso" else []
            if menu != esperado:
                fallas.append(f"menú {menu}, se espera {esperado} (RN-23)")
    if archivo == "web-perfiles.html" and page.locator(".screen").get_attribute("data-pane") == "editar":
        verificar_editor_perfil(page, vista, fallas)
    if "designada" in vista or vista == "editar-solo-ver":
        verificar_designada(page, archivo, vista, fallas)
    if vista == "ver-como":
        verificar_ver_como(page, fallas)
    for pagina, selector in (("lista", '[data-activo="cajero"]'), ("usuarios", "[data-cuenta]"), ("dispositivo-quitar", "[data-equipo]")):
        if vista == pagina:
            verificar_apagado(page, selector, fallas)
    if vista == "usuario-datos":
        verificar_corregir_datos(page, fallas)
    if vista == "pin":
        verificar_mi_cuenta(page, vista, fallas)
    if archivo in ("web-acceso.html", "web-mi-cuenta.html") and re.search(r"7 días|Recordar este equipo|No pedirlo", page.locator(".screen").inner_text()):
        fallas.append("ofrece no pedir el código por unos días (CU-08-E56)")
    if vista == "cuenta" and page.locator("#codigo").is_enabled():
        fallas.append("se puede apagar el código del celular que el perfil exige (RF-SEC-02)")


def verificar_designada(page, archivo, vista, fallas):
    """Persona designada: solo su sucursal, solo lo que ella tiene y nunca su propia cuenta (RN-28; CU-19-E45, E48 y E49)."""
    pantalla = page.locator(".screen")
    menu = page.locator("#riel [data-nombre]").evaluate_all("(xs) => xs.map((x) => x.dataset.nombre)")
    if not {"Usuarios", "Perfiles y permisos"} <= set(menu):
        fallas.append(f"a la persona designada le falta Usuarios o Perfiles en su menú: {menu} (CU-19-E45)")
    if archivo == "web-usuarios.html":
        ajenos = page.evaluate("""() => [...document.querySelectorAll('#filas [data-u]')].map((f) => f.dataset.u)
            .filter((u) => !USUARIOS.find((x) => x.u === u).asig.some(([, s]) => s === '*' || s.includes('MIR')))""")
        if ajenos:
            fallas.append(f"la persona designada ve a gente de otra sucursal: {ajenos} (CU-19-E49)")
        for selector in ("[data-cuenta]", "#cerrar-ses", '[data-abrir="temporal"]', '[data-abrir="celular"]', '[data-abrir="datos"]', "#crear"):
            if pantalla.locator(f"{selector}:visible").count():
                fallas.append(f"la persona designada ve {selector} (CU-19-E49)")
        if vista == "usuarios-designada":
            page.locator('[data-u="atorres"]').click()
            if pantalla.locator('[data-abrir="asignar"]').count():
                fallas.append("la persona designada puede cambiar sus propios perfiles (CU-19-E50)")
            page.locator('[data-u="ltorres"]').click()
        else:
            de_mas = page.evaluate("() => [...document.querySelectorAll('[data-perfil]:enabled')].map((o) => o.dataset.perfil).filter((p) => superaA(YO, PERFIL[p]))")
            if de_mas:
                fallas.append(f"la persona designada puede asignar perfiles que la superan: {de_mas} (CU-19-E48)")
            verificar_asignar_zona(page, fallas)
    if vista == "editar-solo-ver" and page.locator(".pane--editar :is(.tog, .niveles [aria-checked=\"false\"], .lim input):enabled").count():
        fallas.append("se puede cambiar un perfil que la persona designada solo debe mirar (CU-19-E48)")
    if vista == "lista-designada" and page.locator("#filas .tog:enabled").count():
        fallas.append("la persona designada puede apagar perfiles sin ese permiso (RN-28)")


def tocar_apagado(page, boton, fallas):
    """El botón debe verse apagado porque algo falta; aun así se puede tocar para que diga qué (docs/04, regla 8)."""
    page.wait_for_timeout(30)                               # el botón se actualiza justo después del cambio
    if page.locator(boton).get_attribute("aria-disabled") != "true":
        fallas.append(f"{boton} sigue encendido aunque falta algo (docs/04, regla 8)")
    page.locator(boton).click(force=True)


def guarda_con_aviso(page, aviso, fallas, boton="#dlg [data-ok]"):
    """Con algo pendiente el botón está apagado; al tocarlo, el campo queda en rojo y dice qué falta (docs/04, regla 8)."""
    tocar_apagado(page, boton, fallas)
    avisos = page.locator(".screen .aviso-campo:visible").all_inner_texts()
    if avisos != [aviso]:
        fallas.append(f"al tocar el botón apagado se espera «{aviso}» y sale {avisos}")


MAL_ESCRITO = {"correo": "ana@", "celular": "812345678", "dni": "1234", "usuario": "ana torres", "nombre": "Ana", "titulo": "---", "documento": "12", "direccion": "Jr"}


def caja_de_campos(page):
    """La ventana o el formulario que depende de sus campos, y su botón."""
    caja = page.locator(".screen .dialog:visible")
    if not caja.count():
        caja = page.locator(":is(form, section):visible:has([data-revisa])")
    if not caja.count() or not caja.last.locator(":is([data-pide], [data-formato]):visible").count():
        return None, None
    return caja.last, caja.last.locator("[data-ok], [data-revisa], #dlg-ok").first


def verificar_campos_en_rojo(page, fallas):
    """Regla 8 de «Formas suaves»: el botón sigue apagado mientras algo falta, y al tocarlo se marca cada campo vacío."""
    page.goto(page.url)
    page.wait_for_load_state("networkidle")
    caja, boton = caja_de_campos(page)
    if not caja:
        return
    antes = page.url
    if caja.locator(".aviso-campo:visible").count():
        fallas.append("el rojo sale antes de que la persona escriba o toque el botón (docs/04, regla 8)")
    # Cada formato: el rojo sale al dejar el campo, con el botón apagado, y se quita al corregir
    for campo in caja.locator("[data-formato]:visible").all():
        formato, bien, ya_mal = campo.get_attribute("data-formato"), campo.input_value(), campo.get_attribute("aria-invalid") == "true"
        campo.fill(MAL_ESCRITO[formato])
        if not ya_mal and campo.get_attribute("aria-invalid") == "true":
            fallas.append(f"{formato}: el rojo sale mientras todavía se escribe (docs/04, regla 8)")
        campo.press("Tab")
        if campo.get_attribute("aria-invalid") != "true" or not caja.locator(".aviso-campo:visible").count() or boton.is_enabled():
            fallas.append(f"{formato} mal escrito: no queda en rojo con su regla o el botón no se apaga (docs/04, regla 8)")
        campo.fill(bien)
        if bien and campo.get_attribute("aria-invalid") == "true":
            fallas.append(f"{formato}: el rojo no se quita al corregir (docs/04, regla 8)")
    if not caja.locator("[data-pide]:visible").count():
        page.goto(antes)
        page.wait_for_load_state("networkidle")
        return
    caja.evaluate("""(d) => d.querySelectorAll('[data-pide]').forEach((c) => {
        const xs = c.matches('input, textarea, select') ? [c] : [...c.querySelectorAll('input')];
        xs.forEach((x) => { if (/radio|checkbox/.test(x.type)) x.checked = false; else x.value = ''; });
        c.dispatchEvent(new Event('input', { bubbles: true }));
    })""")
    page.wait_for_timeout(30)
    if boton.is_enabled():
        fallas.append("el botón está encendido con campos vacíos (docs/04, regla 8)")
    boton.click(force=True)
    if page.url != antes or not boton.is_visible():
        fallas.append("guarda con campos vacíos (docs/04, regla 8)")
    else:
        general = caja.locator(".aviso-campo:visible:has(+ .dialog__acts)").count() > 0        # «no cambiaste nada» va solo
        mal = [] if general else caja.evaluate("""(d) => [...d.querySelectorAll('[data-pide]')].filter((c) => c.offsetParent)
            .filter((c) => { const a = document.getElementById((c.getAttribute('aria-describedby') || '').split(' ').pop());
                return c.getAttribute('aria-invalid') !== 'true' || !a || a.textContent !== c.dataset.pide || !a.offsetParent; }).map((c) => c.dataset.pide)""")
        if mal:
            fallas.append(f"campos vacíos que no se marcan en rojo con su frase: {mal}")
        foco = general or caja.evaluate("""(d) => { const c = [...d.querySelectorAll('[data-pide]')].find((x) => x.offsetParent);
            return c === document.activeElement || c.contains(document.activeElement); }""")
        if not foco:
            fallas.append("el cursor no va al primer campo que falta")
        cortado = page.evaluate("""() => { const r = [...document.querySelectorAll('.screen .dialog')].find((x) => x.offsetParent);
            return r ? r.getBoundingClientRect().bottom > document.querySelector('.screen').getBoundingClientRect().bottom + 1 || r.getBoundingClientRect().top < document.querySelector('.screen').getBoundingClientRect().top - 1 : false; }""")
        if cortado:
            fallas.append("con los avisos, la ventana se sale de la pantalla")
    page.goto(antes)
    page.wait_for_load_state("networkidle")


JS_FRASE_CAMPO = """(c) => { if (c.getAttribute('aria-invalid') !== 'true') return '';
  const xs = [...(c.getAttribute('aria-describedby') || '').split(' ').filter(Boolean).map((i) => document.getElementById(i)),
    ...(((c.matches('[data-campo]') ? null : c.closest('[data-campo]')) || c.closest('.campo') || c.closest('label, span'))?.querySelectorAll('.campo__error, .error, .aviso-campo, .falta[role="alert"]') || [])];
  const a = xs.find((x) => x && x.offsetParent && /campo__error|error|aviso-campo|falta/.test(x.className) && x.textContent.trim()); return a ? a.textContent.trim() : 'en rojo sin frase'; }"""


def con_regla(page, campo, casos, fallas, boton="#dlg [data-ok]", frase_en=None):
    """Cada valor deja el campo con su frase y el botón apagado; '' = está bien y el botón se enciende."""
    for valor, frase in casos:
        ya_mal = page.locator(campo).get_attribute("aria-invalid") == "true"
        page.locator(campo).fill(valor)
        page.wait_for_timeout(20)
        if not ya_mal and page.locator(campo).get_attribute("aria-invalid") == "true":
            fallas.append(f"{campo} «{valor[:40]}»: el rojo sale mientras todavía se escribe (docs/04, regla 8)")
        page.locator(campo).press("Tab")
        page.wait_for_timeout(60)
        sale = page.locator(campo).evaluate(JS_FRASE_CAMPO) if not frase_en else page.locator(frase_en).inner_text() if page.locator(frase_en).is_visible() else ""
        sale = sale.replace("\u00a0", " ").replace("\u202f", " ")   # los montos llevan espacios que no se parten
        if sale != frase or page.locator(boton).is_enabled() != (not frase):
            fallas.append(f"{campo} «{valor[:40]}»: se espera «{frase}» y sale «{sale}», botón {'encendido' if page.locator(boton).is_enabled() else 'apagado'}")


CORTO_CORREO, NUEVE = "Escribe el correo completo, como ana@ejemplo.pe.", "El celular tiene 9 números y empieza con 9."
REGLAS_CAMPOS = {                                           # archivo y vista: campo y sus casos; el último siempre está bien
    ("web-usuarios.html", "usuario-nuevo"): [
        ("#nu-nombre", [("", "Escribe su nombre y apellido."), ("Rocío", "Escribe el nombre y el apellido."), ("Rocío 2", "Usa solo letras."), ("Rocío Salinas", "")]),
        ("#nu-usuario", [("", "Escribe el usuario."), ("ab", "Usa 3 letras o más."), ("rocío s", "Usa letras sin tilde, números, punto o guion, sin espacios."), ("ATORRES", "Ese usuario ya es de Ana Torres."), ("rsalinas", "")]),
        ("#nu-correo", [("rocio@", CORTO_CORREO), ("", ""), ("rocio@ejemplo.pe", "")])],
    ("web-usuarios.html", "dispositivo-nuevo"): [("#eq-nombre", [("", "Escribe el nombre del equipo."), ("--", "Escribe un nombre con letras."), ("caja 1", "Ya hay un equipo con ese nombre en San Isidro."), ("Caja 2", "")])],
    ("web-perfiles.html", "nuevo"): [("#p-nombre", [("", "Escribe el nombre del perfil."), ("administrador", "Ya existe el perfil Administrador."), ("Almacén de noche", "")])],
    ("web-catalogo.html", "garantia-editar"): [
        ("#g-t", [("25", "Escribe de 0 a 24 meses."), ("doce", "Escribe de 0 a 24 meses."), ("12", "")]),
        ("#g-f", [("61", "Escribe de 0 a 60 meses."), ("12", "")]), ("#g-d", [("0", "Escribe de 1 a 90 días."), ("91", "Escribe de 1 a 90 días."), ("30", "")])],
    ("web-catalogo.html", "marcas"): [("#n-mar", [("samsung", "Ya existe Samsung."), ("", "Escribe el nombre."), ("Sony", "")])],
    ("web-catalogo.html", "categoria-nueva"): [("#n-cat", [("", "Escribe el nombre."), ("CELULARES", "Ya existe Celulares."), ("Relojes", "")])],
    ("web-catalogo.html", "editar-variantes"): [
        ('[data-v="0.sku"]', [("", "Falta el código."), ("IP 15", "Solo letras, números y guion."), ("IP15-NUEVO", "")], "#guardar"),
        ('[data-v="0.ean"]', [("1234", "Revisa los números."), ("", "")], "#guardar")],
    ("web-acceso.html", "contrasena-cambiar"): [
        ("#n1", [("corta", "Usa 8 caracteres o más."), ("atorres-27", "No incluyas tu usuario.")], "#n-ok")],
    ("app-acceso.html", "contrasena-cambiar"): [
        ("#n1", [("corta", "Usa 8 caracteres o más."), ("dramos-27", "No incluyas tu usuario.")], "#n-ok")],
    ("web-mi-cuenta.html", "pin"): [("#c1", [("12", "Escribe 6 números."), ("123456", "No uses números seguidos ni repetidos."), ("111111", "No uses números seguidos ni repetidos.")])],
    ("web-acceso.html", "contrasena-nueva"): [("#n1", [("corta", "Usa 8 caracteres o más."), ("", "Escribe tu contraseña nueva.")], "#n-ok")],
    ("web-campanas.html", "nueva"): [
        ("#c-nombre", [("", "Escribe el nombre de la campaña."), ("Vuelta a clases 2027", "")], "#form-guardar"),
        ("#c-presupuesto", [("mil", "Escribe un monto en soles, por ejemplo 3 000.00."), ("-5", "No puede ser negativo."), ("", ""), ("3 000.00", "")], "#form-guardar"),
        ("#c-url", [("facebook.com", "Debe empezar con https://"), ("https://www.facebook.com/x", "")], "#form-guardar"),
        ("#c-fin", [("31/02/2027", "Escribe las dos fechas así: 31/03/2027."), ("28/02/2027", "El fin no puede ser antes del inicio."), ("31/03/2027", "")], "#form-guardar"),
        ("#c-codigo", [("ab", "Usa de 4 a 20 letras sin tilde ni ñ, números o guion."), ("VERANO27", 'VERANO27 ya es de "Liquidación de verano".'), ("CLASES27", "")], "#form-guardar", "#code-repetido-txt")],
    ("web-campanas.html", "detalle"): [("#wa-msg", [("Hola", "Falta el código CLASES27."), ("", "Escribe el mensaje."), ("Hola, quiero CLASES27", "")], "#wa-guardar")],
    ("web-stock-minimo.html", "minimos"): [("#s-min", [("-1", "Escribe un número entero de 0 o más."), ("2.5", "Escribe un número entero de 0 o más."), ("7", "")], '#s-form [type="submit"]')],
    ("web-inventario.html", "ajuste-imei-malo"): [("#serie", [("", "Escribe el IMEI."), ("35684521330417", "El IMEI tiene 15 números."), ("35684521330417X", "Usa solo números."), ("356845213304172", "Ese IMEI está mal escrito, revísalo.")], "[data-fin]")],
    ("web-leads.html", "exportar"): [("#dlg textarea, #dlg input", [("x", ""), ("", "Escribe el motivo."), ("Reporte", "")])],
    ("pos-venta.html", "cliente-nuevo"): [("[data-campo=n]", [("Ana", "Escribe el nombre y el apellido."), ("Ana 5", "Usa solo letras."), ("Ana Ríos", "")], ".sigue")],
    ("pos-venta.html", "factura-nueva"): [("[data-campo=n]", [("---", "Escribe un nombre con letras.")], ".sigue"), ("[data-campo=dir]", [("Jr", "Escribe la calle y el número.")], ".sigue")],
    ("app-acceso.html", "login"): [('[autocomplete="username"]', [("d ramos", "Usa letras sin tilde, números, punto o guion, sin espacios.")], "[data-revisa]:visible")],
    ("web-tiendas.html", "nueva-llena"): [
        ("#nom", [("", "Escribe el nombre de la tienda."), ("Los Olivos", "")], "[data-guardar]"),
        ("#tel", [("98641", "Escribe 9 números si es celular, o 7 si es fijo."), ("986412740", "")], "[data-guardar]")],
    ("web-personal.html", "nuevo-lleno"): [("#nom", [("Bruno", "Escribe también el apellido."), ("Bruno Salcedo", "")], "[data-guardar]")],
    ("web-compras.html", "nueva-llena"): [("#c-0", [("", "Escribe cuántas unidades quieres."), ("5", "")], "[data-enviar]", "#falta-lin")],
    ("web-comisiones.html", "metas"): [("#m-dramos", [("60 mil", "Escribe solo números, por ejemplo 60000."), ("60000", "")])],
    ("web-contactos-segmentos.html", "corregir"): [("#c-n", [("", "Pon su nombre."), ("Rosa Medina", "")])],
    ("web-finanzas.html", "otro-monto"): [("#p-monto", [("9000", "Es más de lo que falta: S/ 8 496.00."), ("4000", "")])],
    ("web-sueldos-reglas.html", "dias-del-mes"): [("#r-tolera", [("", "Escribe de 0 a 60 minutos."), ("10", "")], "[data-guardar]")],
    ("web-horarios.html", "horario-solo-semana"): [("[data-campo=s]", [("8:00", "Entra a las 9:00. La salida va después."), ("18:00", "")], "#dlg [data-guardar]")],
    ("web-servicio.html", "presupuesto"): [("[data-campo=mano]", [("sesenta", "Escribe el precio con números."), ("60", "")], "[data-sigue]")],
    ("app-recepcion.html", "escribir"): [("#imei", [("35210411870009", "Son 15 números, escribiste 14.")], "[data-agregar]")],
    ("app-mis-leads.html", "lead-separar"): [("#dni", [("1234567", "El DNI tiene 8 números."), ("", "Escribe el DNI."), ("45123780", "")])],
}


def verificar_reglas_campos(page, fallas):
    """Cada campo dice la regla que no cumple y el botón se enciende solo cuando todas se cumplen (RNF-29; docs/04, regla 8)."""
    u = urlsplit(page.url)
    vista = (parse_qs(u.query).get("vista") or [""])[0]
    casos = REGLAS_CAMPOS.get((u.path.rsplit("/", 1)[-1], vista))
    if not casos:
        return
    page.goto(page.url)
    page.wait_for_load_state("networkidle")
    if vista == "marcas":
        page.locator('[data-abrir="marca"]').click()
    if vista == "usuario-nuevo":                           # empieza vacía: lo demás queda lleno para que el botón dependa solo de cada campo
        page.fill("#nu-nombre", "Rocío Salinas")
        page.fill("#nu-usuario", "rsalinas")
        page.select_option("#nu-perfil", "cajero")
        page.check("[data-suc=CEN]", force=True)
    for campo, xs, *resto in casos:
        con_regla(page, campo, xs, fallas, *resto)
    page.goto(page.url)
    page.wait_for_load_state("networkidle")


# Pantallas que dicen lo que falta con una lista (taller.js, esperar) o con vigilar: el botón y sus faltas van juntos
CON_BOTON_APAGADO = (
    "web-adelantos", "web-asistencia", "web-auditoria", "web-comisiones", "web-compras", "web-contactos-segmentos", "web-finanzas", "web-garantias",
    "web-horarios", "web-panel-marketing", "web-personal", "web-servicio", "web-sueldos", "web-sueldos-reglas", "web-tiendas",
    "app-recepcion", "pos-caja", "pos-devolucion", "pos-cobro-separacion", "pos-cobro-reparacion", "pos-por-revisar")
JS_BOTON_Y_ROJO = """() => { const v = (e) => e.offsetParent !== null, raiz = [...document.querySelectorAll('.screen .dialog')].filter(v).pop() || document.querySelector('.screen');
  document.querySelectorAll('[data-boton-prueba]').forEach((b) => b.removeAttribute('data-boton-prueba'));
  const b = ['.sigue', '[data-ok]', '[data-guardar], [data-enviar], [data-sigue], [data-guardar-dano], [type="submit"]', '.btn--pri'].map((s) => [...raiz.querySelectorAll(s)].find(v)).find(Boolean);
  if (b) b.dataset.botonPrueba = '';
  return { apagado: !!b && b.getAttribute('aria-disabled') === 'true', hay: !!b, texto: b ? b.textContent.trim() : '',
    rojos: [...raiz.querySelectorAll('.falta[role="alert"], .aviso-campo, .ct-poco--mal')].filter((x) => v(x) && x.textContent.trim() && !x.closest('#filtro')).map((x) => x.textContent.trim()) }; }"""


def verificar_boton_apagado(page, fallas):
    """Regla 8: el botón está apagado cuando algo falta, y solo entonces; al tocarlo apagado dice qué, y encendido no reclama nada (RNF-29)."""
    archivo = urlsplit(page.url).path.rsplit("/", 1)[-1].removesuffix(".html")
    if archivo not in CON_BOTON_APAGADO:
        return
    page.goto(page.url)
    page.wait_for_load_state("networkidle")
    page.wait_for_timeout(40)
    url, antes = page.url, page.evaluate(JS_BOTON_Y_ROJO)
    if not antes["hay"]:
        return
    if antes["rojos"] and not antes["apagado"]:
        fallas.append(f"«{antes['texto']}» está encendido con campos en rojo: {antes['rojos']} (docs/04, regla 8)")
    page.locator("[data-boton-prueba]").click(force=True)
    page.wait_for_timeout(40)
    page.wait_for_load_state("load")
    if page.url == url:
        despues = page.evaluate(JS_BOTON_Y_ROJO)
        if antes["apagado"] and not despues["rojos"]:
            fallas.append(f"«{antes['texto']}» está apagado y al tocarlo no dice qué falta (docs/04, regla 8)")
        if despues["rojos"] and not antes["apagado"]:
            fallas.append(f"«{antes['texto']}» estaba encendido y al tocarlo reclama: {despues['rojos']} (docs/04, regla 8)")
    elif antes["apagado"]:
        fallas.append(f"«{antes['texto']}» está apagado y aun así avanza (docs/04, regla 8)")
    page.goto(url)
    page.wait_for_load_state("networkidle")


def radio(nombre, valor):
    return ("marca", f'[name="{nombre}"][value="{valor}"]', "")


def pon(campo, valor):
    return ("escribe", campo, valor)


def toca(sel):
    return ("toca", sel, "")


def quita(sel):
    """Primer paso de una vista que ya viene llena: se quita lo elegido o lo escrito."""
    return ("quita", sel, "")


# Lo que se llena, paso a paso: el botón sigue apagado y sin rojos hasta el último paso, y ahí se enciende
SE_ENCIENDE = {
    ("web-auditoria.html", "fechas"): [pon("#desde", ""), pon("#desde", "2027-06-02")],
    ("web-comisiones.html", "reglas-agregar"): [("elige", "#o-cual", ""), pon("#o-pct", "2")],
    ("web-compras.html", "no-aprobar"): [pon("#motivo", "Está más caro que la vez pasada")],
    ("web-compras.html", "proveedor-nuevo"): [pon("#p-n", "Distribuidora Sur"), pon("#p-ruc", "20512345674"), pon("#p-c", "Marta Ruiz"), pon("#p-tel", "987654321"), radio("p-pago", "15 días"), radio("p-gar", "6 meses")],
    ("web-contactos-segmentos.html", "borrar-datos"): [radio("motivo", "Otro"), pon("#otro", "Lo pidió por carta")],
    ("web-finanzas.html", "gasto"): [radio("g-que", "luz"), pon("#g-quien", "Luz del Sur"), pon("#g-monto", "120.50"), radio("g-tie", "Centro")],
    ("web-garantias.html", "reclamo"): [toca("#golpes"), radio("falla", "No carga"), toca(".fotos__mas"), radio("quiere", "Llevárselo sin reparar")],
    ("web-horarios.html", "horario-nuevo"): [pon("[data-campo=e]", "9:00"), pon("[data-campo=s]", "18:00")],
    ("web-horarios.html", "permiso-anular"): [radio("mot", "Otro motivo"), pon("[data-campo=otro]", "Volvió antes")],
    ("web-panel-marketing.html", "anotar-gasto"): [pon("#g-tik", "96.00"), pon("#g-ig", "0")],
    ("web-personal.html", "salida"): [pon("#sale", "2027-02-22")],
    ("web-servicio.html", "respuesta"): [radio("resp", "Acepta"), radio("via", "Firma aquí"), toca("[data-firma]")],
    ("web-sueldos.html", "sumar"): [pon("#a-monto", "150"), radio("a-mot", "Bono")],
    ("web-sueldos.html", "devolver"): [pon("#d-que", "Revisar las horas extra")],
    ("web-tiendas.html", "nueva"): [pon("#nom", "Los Olivos"), pon("#dir", "Av. Alfredo Mendiola 3698"), pon("#tel", "986412740")],
    ("web-tiendas.html", "cerrar"): [radio("motivo", "Otro motivo"), pon("#cual", "Se inundó el local")],
    ("app-recepcion.html", "escribir"): [pon("#imei", "352104118700099")],
    ("app-recepcion.html", "danado"): [radio("que", "Golpeado"), toca(".fotos__mas")],
    ("pos-caja.html", "mi-caja"): [toca('[data-tecla="2"]'), toca('[data-tecla="5"]'), radio("por", "Movilidad")],
    ("pos-caja.html", "cerrar"): [toca('[data-tecla="3"]')],
    ("pos-devolucion.html", "elegido"): [radio("est0", "Abierto"), radio("por", "Cambió de idea"), toca('[data-da="dinero"]')],
    ("pos-cobro-separacion.html", "agregar"): [quita('[data-mas="magsafe"]'), toca('[data-mas="mica"]')],
    ("pos-cobro-reparacion.html", "factura-nueva"): [pon("[data-campo=n]", "Clínica Vida SAC"), pon("[data-campo=dir]", "Av. Brasil 1200")],
    ("pos-por-revisar.html", "contar"): [quita('[data-tecla="b"]'), toca('[data-tecla="4"]')],
    ("web-usuarios.html", "usuario-nuevo"): [pon("#nu-nombre", "Rocío Salinas"), pon("#nu-usuario", "rsalinas"), ("elige", "#nu-perfil", ""), ("marca", "[data-suc=CEN]", "")],
    ("app-acceso.html", "registrar"): [pon(f"[data-v=registrar] .cod input:nth-child({n})", c) for n, c in enumerate("K7M492QX", 1)],
    ("web-usuarios.html", "usuario-celular"): [("marca", "#ce-visto", ""), pon("[data-motivo]", "Perdió su celular")],
}


def recorrido_ingreso(page, espera):
    """P-01: quien entra con su código llega a su inicio, con su nombre y solo sus módulos."""
    page.fill("#usuario", "phuaman")
    page.fill("#clave", "Prueba-2027")
    page.click("[data-paso=login] [data-revisa]")
    page.wait_for_selector("[data-paso=codigo] [data-revisa]")
    for n, d in ((5, "2"), (6, "7")):
        page.fill(f"[data-paso=codigo] .codigo input:nth-child({n})", d)
    page.click("[data-paso=codigo] [data-revisa]")
    page.wait_for_selector("#i-hola:visible")
    espera(_texto(page, "#i-hola") == "Hola, Pedro" and "Sin acceso" not in _texto(page, ".erp"), "P-01: con el código correcto no llega a su inicio")
    espera(page.locator("#i-mods a").all_inner_texts() == ["Inventario", "Compras"], "P-01: el inicio no muestra solo sus módulos (RN-23)")


def recorrido_equipo(page, espera):
    """P-02: el código del equipo se escribe, y solo completo deja seguir."""
    page.locator("[data-v=registrar] .cod input").first.focus()
    page.keyboard.type("k7m4-92qx")
    espera(page.evaluate("[...document.querySelectorAll('[data-v=registrar] .cod input')].map((x) => x.value).join('')") == "K7M492QX", "P-02: las casillas del código no se llenan")
    page.click("[data-v=registrar] [data-revisa]")
    page.wait_for_selector("[data-v=por-aprobar]:visible")


def recorrido_celular(page, espera):
    """CU-08-E9: el celular se registra a nombre de alguien que trabaja en la sucursal elegida."""
    nombres = lambda: page.locator("#eq-persona option").all_inner_texts()
    espera("Diego Ramos" in nombres() and "Jorge Ramos" not in nombres(), "CU-08-E9: ofrece a personas de otra sucursal")
    page.select_option("#eq-persona", "dramos")
    espera(page.input_value("#eq-nombre") == "Celular de Diego Ramos", "CU-08-E9: no propone el nombre del celular")
    page.select_option("#eq-tienda", "MIR")
    espera("Jorge Ramos" in nombres() and "Diego Ramos" not in nombres(), "CU-08-E9: al cambiar de sucursal no cambian las personas")
    espera(page.input_value("#eq-persona") == "" and page.locator("#dlg [data-ok]").get_attribute("aria-disabled") == "true", "CU-08-E9: deja seguir sin elegir a la persona")


def recorrido_rechazar(page, espera):
    """CU-08-E5: rechazar desde la ventana de las palabras deja el equipo sin acceso y dice quién lo hizo."""
    espera(_texto(page, "#dlg .secreto") == _texto(page, "#d-ficha .secreto"), "CU-08-E3: la ventana y la ficha muestran palabras distintas")
    page.click("#dlg [data-decidir=sin]")
    ficha = _texto(page, "#d-ficha")
    espera("Sin acceso" in ficha and "Lo rechazó" in ficha and "Elena Paredes" in ficha, "CU-08-E5: la ficha no dice quién lo rechazó")


def recorrido_quitado(page, espera):
    """CU-08-E22 y FR-007: la ficha dice por qué, quién y cuándo se quitó, y ya no ofrece el interruptor."""
    ficha = _texto(page, "#d-ficha")
    for dato in ("Motivo", "Se lo robaron en el paradero", "Lo quitó", "Elena Paredes, 19/02 09:20", "Lo aprobó", "Generó el código", "regístralo de nuevo"):
        espera(dato in ficha, f"CU-08-E22: la ficha del equipo quitado no dice «{dato}»")
    espera(page.locator("#d-ficha .tog").count() == 0, "un equipo quitado todavía muestra «Puede usarse»")


def recorrido_cerrada(page, espera):
    """CU-08-E63 y FR-007: el equipo de una sucursal cerrada sigue en la lista, no se usa ni se aprueba, y se puede quitar."""
    fila, ficha = page.locator('[data-d="caja1sur"]'), page.locator("#d-ficha")
    espera(fila.locator(".cerrada").inner_text() == "Sucursal cerrada" and page.locator("#d-filas .cerrada").count() == 1, "CU-08-E63: la lista no marca solo la sucursal cerrada")
    espera(ficha.locator(".cerrada").count() == 1 and ficha.locator(".tog, [data-decidir]").count() == 0, "CU-08-E63: la ficha no lleva la marca, o deja usar o aprobar el equipo")
    for otro in page.locator("#d-filas [data-d]").evaluate_all("(xs) => xs.map((x) => x.dataset.d)"):
        page.click(f'[data-d="{otro}"]')
        espera("Generó el código" in _texto(page, "#d-ficha"), f"FR-007: la ficha de {otro} no dice quién generó el código")
    page.click('[data-abrir="equipo"]')
    espera("Surquillo" not in page.locator("#eq-tienda option").all_inner_texts(), "CU-08-E63: deja generar un código para una sucursal cerrada")
    page.click("#dlg [data-cerrar]")
    fila.click()
    ficha.locator('[data-abrir="quitar"]').click()
    page.fill("#dlg [data-motivo]", "Se vendió")
    page.click("#dlg [data-ok]")
    espera("Sin acceso" in _texto(page, "#d-ficha") and "Se vendió" in _texto(page, "#d-ficha") and ficha.locator(".cerrada").count() == 1, "CU-08-E63: no se puede quitar el equipo, o pierde la marca")
    espera("de nuevo" not in _texto(page, "#d-ficha"), "CU-08-E63: invita a registrarlo otra vez en una sucursal cerrada")


def recorrido_quitar(page, espera):
    """CU-08-E19 y E22: el motivo escrito llega tal cual a la ficha, también uno de 300 letras."""
    largo = ("Se perdió en el traslado <b>a la tienda</b> y nadie lo encontró. " * 6)[:299] + "."
    page.fill("#dlg [data-motivo]", largo)
    page.click("#dlg [data-ok]")
    espera(page.locator("#d-ficha .porque p").inner_text() == largo, "CU-08-E22: el motivo escrito no llega a la ficha")
    espera("Elena Paredes, 22/02 10:20" in _texto(page, "#d-ficha"), "CU-08-E22: la ficha no dice quién lo quitó y cuándo")
    espera(page.evaluate("(() => { const f = document.querySelector('#d-ficha'); return f.scrollWidth <= f.clientWidth; })()"), "un motivo largo se sale de la ficha")
    espera(page.evaluate("document.activeElement.dataset.d") == "caja2mir", "al quitar un equipo se pierde el lugar con el teclado")


def recorrido_sin_conexion(page, espera):
    """El código escrito no se pierde sin internet y se puede enviar otra vez (CU-08-E8)."""
    espera(page.evaluate("[...document.querySelectorAll('[data-v=sin-conexion] .cod input')].map((x) => x.value).join('')") == "K7M492QX", "sin internet se pierde el código escrito")
    page.click("[data-v=sin-conexion] [data-revisa]")
    page.wait_for_selector("[data-v=por-aprobar]:visible")


def recorrido_no_entra(equipo, titulo):
    """CU-08-E15 y E16: dice por qué no entra, en qué equipo está, y vuelve a pedir usuario y contraseña."""
    def recorrido(page, espera):
        vista = page.locator(".p:visible")
        espera(vista.locator(".p__device").inner_text() == equipo, "CU-08: el aviso no dice qué equipo es")
        espera(vista.locator("h1").inner_text() == titulo, "CU-08: el aviso no dice por qué no entra")
        espera(vista.locator("p").count() == 1, "FR-010: el aviso explica más de una frase")
        vista.locator(".btn--pri").click()
        page.wait_for_selector("[data-v=login]:visible")
    return recorrido


def recorrido_hora(page, espera):
    """La hora incorrecta se ve en el aviso igual que en la barra del teléfono, y se puede comprobar otra vez."""
    barra = page.evaluate("getComputedStyle(document.querySelector('.status span'), '::after').content").strip('"')
    espera(page.locator(".reloj-eq b").inner_text() == barra, "el aviso y la barra del teléfono muestran horas distintas")
    espera(page.locator(".p:visible .btn").all_inner_texts() == ["Abrir ajustes", "Comprobar ahora"], "la hora incorrecta no ofrece ajustes y comprobar")
    page.click(".p:visible .btn--sec")
    page.wait_for_selector("[data-v=login]:visible")


def _pin(page, numeros):
    for n in numeros:
        page.click(f".keys:visible [data-n='{n}']")
    page.wait_for_timeout(240)


def recorrido_crear_pin(page, espera):
    """P-03: el PIN se escribe, no puede ser fácil y se repite (RF-SEC-21)."""
    puestos = lambda: page.locator(".dots:visible .on").count()
    _pin(page, "12")
    page.click(".keys:visible [data-n=b]")
    espera(puestos() == 1, "P-03: las teclas no escriben o no borran")
    _pin(page, "23456")
    espera("seguidos o repetidos" in _texto(page, ".p:visible"), "P-03: acepta un PIN con números seguidos")
    _pin(page, "482915")
    espera("Repite tu PIN" in _texto(page, ".p:visible"), "P-03: no pide repetir el PIN")
    _pin(page, "482916")
    espera("No coinciden" in _texto(page, ".p:visible"), "P-03: acepta dos PIN distintos")
    page.keyboard.type("482915")
    page.wait_for_timeout(240)
    page.keyboard.type("482915")
    page.wait_for_selector("[data-v=pin-listo]:visible")


def recorrido_pin_turno(page, espera):
    """P-03: el PIN de turno cuenta los intentos, se bloquea al quinto y deja cambiar de persona."""
    _pin(page, "000000")
    espera("quedan 4 intentos" in _texto(page, ".p"), "P-03: no cuenta el PIN incorrecto")
    page.click("[data-otro-pin]")
    page.click("[data-quien='Diego Ramos']")
    espera("Hola, Diego" in _texto(page, ".p"), "P-03: «No soy Lucía» no deja elegir a otra persona")
    for _ in range(5):
        _pin(page, "000000")
    espera("se bloqueó" in _texto(page, ".p") and page.locator(".key").count() == 0, "P-03: no se bloquea al quinto intento")
    page.reload()
    _pin(page, "482915")
    espera("Listo, Lucía" in _texto(page, ".p"), "P-03: el PIN correcto no abre el turno")


def recorrido_usuario_nuevo(page, espera):
    """P-04: la persona creada aparece en la lista y la contraseña lleva su nombre."""
    espera(page.input_value("#nu-nombre") == "" and page.locator("#dlg [data-suc]:checked").count() == 0, "P-04: la ventana ya viene llena")
    page.fill("#nu-nombre", "Zoila Prado")
    page.fill("#nu-usuario", "zprado")
    page.select_option("#nu-perfil", "cajero")
    page.check("[data-suc=CEN]", force=True)
    page.wait_for_timeout(40)
    page.click("#dlg [data-ok]")
    espera("Contraseña de Zoila" in _texto(page, "#dlg"), "P-04: la contraseña sale con otro nombre")
    page.click("#dlg [data-cerrar]")
    espera("Zoila Prado" in _texto(page, "#filas .table__row--sel") and "Centro" in _texto(page, "#ficha"), "P-04: la persona creada no aparece en la lista")


def recorrido_asignar(page, espera):
    """P-05: quitar y agregar un perfil se ve en la ficha; no se puede dejar a nadie sin perfil."""
    page.fill("#q", "Lucía Vargas")
    page.click("#filas .table__row")
    page.click("#ficha [data-abrir=asignar]")
    page.fill("#dlg [data-motivo]", "Cambió de puesto")
    page.wait_for_timeout(40)
    espera(page.locator("#dlg [data-ok][aria-disabled=true]").count() == 1, "P-05: deja guardar sin cambiar nada")
    page.click("[data-quita=cajero]")
    page.click("[data-quita=vendedor]")
    page.wait_for_timeout(40)
    espera(page.locator("#dlg [data-ok][aria-disabled=true]").count() == 1, "P-05: deja a la persona sin ningún perfil")
    page.click("[data-quita=vendedor]")
    page.wait_for_timeout(40)
    page.click("#dlg [data-ok]")
    espera(page.evaluate("USUARIOS.find((x) => x.u === 'lvargas').asig.map(([p]) => p).join()") == "vendedor" and "Cajero" not in _texto(page, "#ficha .asig"), "P-05: «Quitar» no quita el perfil")
    espera(aviso_libre(page), "P-05: no avisa que se guardó, o el aviso tapa algo")
    page.click("#ficha [data-abrir=asignar]")
    page.select_option("#as-perfil", "tecnico")
    page.fill("#dlg [data-motivo]", "Apoya en el taller")
    page.wait_for_timeout(40)
    page.click("#dlg [data-ok]")
    espera("Técnico" in _texto(page, "#ficha .asig"), "P-05: el perfil agregado no se ve")


def recorrido_perfil(page, espera):
    """P-06: lo guardado queda, también al ir al historial; y al recargar se empieza de cero."""
    page.click("#filas [data-perfil=cajero] a")
    page.wait_for_selector(".pane--editar [data-lim='0']")
    page.fill("[data-lim='0']", "10")
    page.locator("[data-lim='0']").blur()
    page.click("#revisar")
    page.fill("#dlg [data-motivo]", "Campaña escolar")
    page.wait_for_timeout(40)
    page.click("#dlg [data-ok]")
    espera(_texto(page, "#cambios") == "Sin cambios" and page.input_value("[data-lim='0']") == "10", "P-06: guarda y sigue diciendo que hay cambios sin guardar")
    espera(aviso_libre(page), "P-06: no avisa que se guardó, o el aviso tapa algo")
    page.click("#ed-hist")
    page.wait_for_selector("#h-filas [data-h]")
    espera("de 5 % a 10 %" in _texto(page, "#h-filas") and "Campaña escolar" in _texto(page, "#h-filas"), "P-06: el cambio no queda en el historial")
    page.reload()
    espera("Campaña escolar" not in _texto(page, "#h-filas"), "P-06: al recargar no se empieza de cero")


def recorrido_perfil_nuevo(page, espera):
    """P-06: el perfil creado se abre con lo que se copió."""
    page.fill("#p-nombre", "Caja de noche")
    page.select_option("#p-de", "cajero")
    page.wait_for_timeout(40)
    page.click("#dlg [data-ok]")
    page.wait_for_selector(".pane--editar #ed-n")
    espera(_texto(page, "#ed-n") == "Caja de noche" and page.evaluate("P.size === PERFIL.cajero.perms.size"), "P-06: el perfil nuevo no se crea")


def recorrido_designar(page, espera):
    """P-06: la persona designada aparece en la lista."""
    page.fill("#dlg [data-motivo]", "Organiza los turnos")
    page.wait_for_timeout(40)
    page.click("#dlg [data-ok]")
    espera("Hugo Salas" in _texto(page, "#d-filas") and aviso_libre(page), "P-06: la persona designada no aparece")


def recorrido_imei(page, espera):
    """P-07: queda el IMEI que se escribió, y no se acepta dos veces."""
    for _ in range(2):
        page.fill("#imei", "352104118700099")
        page.wait_for_timeout(40)
        page.click("[data-agregar]")
        espera(_texto(page, ".leido b").replace(" ", "") == "352104118700099", "P-07: agrega un IMEI distinto del que se escribió")
        if page.locator(".dialog").count():
            break
        page.click("[data-pane=escribir]")
    espera("Ya leíste este equipo" in _texto(page, ".screen") and _texto(page, "[data-van]") == "3", "P-07: acepta dos veces el mismo IMEI")


def recorrido_sin_internet(page, espera):
    """P-08: la venta hecha sin internet entra a la cola."""
    page.click("[data-medio=efe]")
    page.locator("[data-da]").first.click()
    page.click("[data-quien=dramos]")
    for n in "482915":
        page.keyboard.press(n)
    page.click("[data-acc=confirmar]")
    espera("6 ventas por enviar" in _texto(page, ".cab"), "P-08: la venta sin internet no se suma a las que faltan enviar")
    page.click("[data-acc=cola]")
    espera(page.locator("#cola .fila-b").count() == 6 and "iPhone 15" in page.locator("#cola .fila-b").first.inner_text() and "411 ventas más" in _texto(page, "#cola"), "P-08: la venta nueva no está en la lista")


def recorrido_conteos(page, espera):
    """P-09: al abrir otro conteo sigue lo que ya se aprobó."""
    page.click("[data-rev=CO-0018]")
    page.click("[data-aprobar]")
    page.click("[data-rev=AJ-0007]")
    espera(page.evaluate("document.activeElement.dataset.rev") == "AJ-0007" and page.locator("[data-aprobar=AJ-0007]").count() == 1, "P-09: no abre el otro ajuste")
    page.click("[data-rev=CO-0018]")
    espera(page.locator("[data-aprobar]").count() == 0, "P-09: se pierde el conteo aprobado al abrir otro")


def recorrido_compra(page, espera):
    """P-10: enviar la compra no deja un error en la página (lo mira verificar_recorridos)."""
    page.click("[data-enviar]")
    page.wait_for_timeout(100)
    espera("enviada para aprobar" in _texto(page, ".hecho"), "P-10: la compra no se envía")


def recorrido_stock_igual(page, espera):
    """P-11: Stock mínimo dice lo mismo que Inventario, con la misma fecha."""
    minimo = page.evaluate("Object.fromEntries(Object.entries(STOCK).map(([s, xs]) => [s, Object.fromEntries(xs.map((p) => [p.sku, p.tienda + p.deposito]))]))")
    hoy = page.locator(".screen").get_attribute("data-hoy")
    page.goto(page.url.split("web-stock-minimo")[0] + "web-inventario.html")
    tiene = page.evaluate("Object.fromEntries(['MIR', 'SIS'].map((t) => [t, Object.fromEntries(VARIANTES.map((x) => [x.sku, hay(x, t)]))]))")
    otras = [(s, k, n, tiene[s].get(k)) for s, xs in minimo.items() for k, n in xs.items() if tiene[s].get(k) != n]
    espera(hoy == "2027-02-22" and not otras, f"P-11: Stock mínimo no coincide con Inventario: {hoy}, {otras}")


def recorrido_lector(page, espera):
    """P-12: el lector lee productos distintos, con serie y sin serie."""
    leidos = []
    for _ in range(3):
        page.click("[data-acc=lee]")
        if page.locator("[data-acc=lee-imei]").count():
            page.click("[data-acc=lee-imei]")
        leidos.append(page.locator("[data-producto]").get_attribute("data-producto"))
        page.click("[data-acc=quitar]")
    espera(leidos[0] == "ip15" and len(set(leidos)) == 3, f"P-12: el lector siempre lee lo mismo: {leidos}")


def recorrido_desde_cero(page, espera):
    """P-13: enviar y recibir empiezan sin nada leído."""
    boton = page.locator(".pie .btn--pri")
    total = page.locator(".marca--si").count()
    espera(total == 0 and boton.is_disabled() and _texto(page, ".pie .btn--pri").startswith("Escanea"), "P-13: la lista ya empieza con productos leídos")
    page.click(".visor")
    espera(page.locator(".marca--si, .marca:has-text('1/')").count() == 1, "P-13: leer el primero no lo marca")


def recorrido_imprimir(page, espera):
    """P-14: imprimir el cierre dice qué está pasando."""
    page.click("[data-acc=imprimir]")
    espera("El cierre se está imprimiendo" in _texto(page, ".hecho"), "P-14: «Imprimir» no hace nada")


def recorrido_mi_cuenta(page, espera):
    """P-15: guardar el PIN o la contraseña lo dice. CU-08-E35 y FR-020: la contraseña se escribe en la página de ingreso y vuelve."""
    page.click("[data-abrir=pin]")
    for campo, v in (("#c0", "actual-1"), ("#c1", "482915"), ("#c2", "482915")):
        page.fill(campo, v)
    page.wait_for_timeout(40)
    page.click("#dlg [data-ok]")
    espera("PIN guardado" in _texto(page, ".hecho") and "hoy" in _texto(page, "[data-ult=pin]") and aviso_libre(page), "P-15: no dice que se guardó (pin)")
    page.click("[data-ingreso=contrasena-actual]")
    page.wait_for_selector("[data-paso=actual]:visible")
    espera(_texto(page, "#q-quien") == "Ana Torres", "FR-019: no dice de quién es la contraseña")
    page.click("[data-paso=actual] [data-volver]")
    page.wait_for_selector("#sesiones")
    espera(page.locator("[data-cerrar-ses]").count() == 1 and page.locator(".hecho").count() == 0, "CU-08-E35: cancelar cambia algo")
    page.click("[data-ingreso=contrasena-actual]")
    _escribir_contrasena(page)
    espera("Contraseña guardada" in _texto(page, ".hecho") and "La cambiaste hoy" in _texto(page, "#entrar") and aviso_libre(page), "P-15: no dice que se guardó (contraseña)")
    espera(page.locator("[data-cerrar-ses]").count() == 0 and "Este equipo, ahora" in _texto(page, "#sesiones"), "FR-023: cambiar la contraseña no cierra las otras sesiones")


def _escribir_contrasena(page):
    """Los dos pasos de la página de ingreso de la web: la actual y la nueva."""
    page.wait_for_selector("[data-paso=actual]:visible")
    page.fill("#actual", "actual-1")
    page.click("[data-paso=actual] [data-revisa]")
    page.wait_for_selector("[data-paso=nueva]:visible")
    for campo in ("#n1", "#n2"):
        page.fill(campo, "Prueba-2027")
    page.click("#n-ok")
    page.wait_for_selector("#sesiones")


def _poner_codigo(page):
    page.locator("[data-paso=enrolar] .codigo input").first.focus()
    page.keyboard.type("408172")
    page.click("#conectar")
    page.wait_for_selector("#sesiones")


def recorrido_cambiar_celular(page, espera):
    """CU-08-E38 y E39: un código del anterior, conectar el nuevo y se cierran las otras sesiones; cancelar no cambia nada."""
    for termina in (False, True):
        if not page.locator("#dlg").is_visible():
            page.click("[data-abrir=celular]")
        page.fill("#c0", "408172")
        page.click("#dlg [data-ok]")
        page.wait_for_selector("[data-paso=enrolar]:visible")
        espera("El anterior sirve hasta que conectes este" in _texto(page, "[data-paso=enrolar]"), "CU-08-E39: no dice que el anterior sigue sirviendo")
        if termina:
            _poner_codigo(page)
        else:
            page.click("[data-paso=enrolar] [data-volver]")
            page.wait_for_selector("#sesiones")
        espera(("Conectado hoy" in _texto(page, "#entrar")) == termina and page.locator("[data-cerrar-ses]").count() == (0 if termina else 1), "CU-08-E38 o E39: el celular o las sesiones no quedan como deben")


def recorrido_encender(page, espera):
    """CU-08-E40: encender lleva a conectar el celular; si cancela, sigue apagado; apagar pide un código."""
    page.click("#codigo")
    page.wait_for_selector("[data-paso=enrolar]:visible")
    page.click("[data-paso=enrolar] [data-volver]")
    page.wait_for_selector("#codigo")
    espera(not page.is_checked("#codigo"), "CU-08-E40: queda encendido sin conectar el celular")
    page.click("#codigo")
    page.wait_for_selector("[data-paso=enrolar]:visible")
    _poner_codigo(page)
    espera(page.is_checked("#codigo") and "Conectado hoy" in _texto(page, "#entrar"), "CU-08-E40: no queda encendido")
    page.click("#codigo")
    espera(page.locator("#dlg").is_visible() and page.is_checked("#codigo"), "CU-08-E40: se apaga sin pedir un código")
    page.click("#dlg [data-cerrar]")
    espera(page.is_checked("#codigo"), "CU-08-E40: cancelar lo apaga")
    page.click("#codigo")
    page.fill("#c0", "408172")
    page.click("#dlg [data-ok]")
    espera(not page.is_checked("#codigo") and "Celular para el código" not in _texto(page, "#entrar") and "Código apagado" in _texto(page, ".hecho"), "CU-08-E40: con un código bueno no se apaga")
    espera(page.evaluate("document.activeElement.id") == "codigo", "al apagarlo se pierde el lugar con el teclado")


def recorrido_contrasena_app(page, espera):
    """CU-08-E42 y FR-020: en la app la contraseña se cambia en la página de ingreso y se vuelve a Mi cuenta."""
    page.click("#cambiar")
    page.wait_for_selector("[data-v=contrasena-actual]:visible")
    page.fill("#actual", "actual-1")
    page.click("[data-v=contrasena-actual] [data-revisa]")
    page.wait_for_selector("[data-v=contrasena-cambiar]:visible")
    for campo in ("#n1", "#n2"):
        page.fill(campo, "Prueba-2027")
    page.click("#n-ok")
    page.wait_for_selector("#cambiar")
    espera("Contraseña guardada" in _texto(page, ".hecho"), "CU-08-E42: no dice que se guardó")


def recorrido_cuenta_sin_internet(page, espera):
    espera(page.locator("#cambiar").is_disabled() and "Necesitas internet" in _texto(page, "#cambiar"), "CU-08-E42: no dice que cambiar la contraseña necesita internet")
    espera("Diego Ramos, vendedor en Centro" in page.locator(".screen").inner_text(), "CU-08-E42: sin internet no muestra la cuenta")


def recorrido_olvide(volver):
    """CU-08-E57: sin correo, dice a quién pedir la contraseña temporal; no pide el usuario ni ofrece el enlace."""
    def recorrido(page, espera):
        pantalla = page.locator(".screen")
        espera("Pide a tu administrador una contraseña temporal" in pantalla.inner_text() and "Enviar enlace" not in pantalla.inner_text(), "CU-08-E57: no dice qué hacer, o ofrece el enlace sin correo")
        espera(page.locator(".screen input:visible").count() == 0, "CU-08-E57: pide el usuario sin necesitarlo")
        page.click('[data-ir="login"]:visible')
        page.wait_for_selector(volver)
        page.locator(".screen").get_by_text("Olvidé mi contraseña").click()
        page.wait_for_url("**vista=olvide")
    return recorrido


def recorrido_revisar(destino):
    """CU-08-E59: el aviso de equipo nuevo lleva a la pregunta."""
    def recorrido(page, espera):
        aviso = page.locator(".banner--ate:visible")
        espera(aviso.count() == 1 and "equipo nuevo" in aviso.inner_text() and aviso.locator("button").count() == 0, "CU-08-E59: no avisa, o deja quitar el aviso sin revisarlo")
        aviso.get_by_text("Revisar").click()
        page.wait_for_selector(destino)
    return recorrido


def recorrido_fui_yo(page, espera):
    """CU-08-E59 y E61: contestar «Sí» quita el aviso y deja la sesión en la lista."""
    espera(page.locator("#avisar").count() == 0, "CU-08-E61: muestra «Avisarme por correo» sin correo")
    espera("hoy 22/02 a las 10:12" in _texto(page, ".nuevo") and "Chrome en Android" in _texto(page, ".nuevo"), "CU-08-E59: el aviso no dice desde dónde y cuándo")
    page.click("[data-fui]")
    espera(page.locator(".nuevo").count() == 0 and "Chrome en Android" in _texto(page, "#sesiones") and aviso_libre(page), "CU-08-E60: el aviso sigue o la sesión desaparece")
    espera(page.evaluate("document.activeElement.getAttribute('aria-label')") == "Cerrar Chrome en Android", "al contestar se pierde el lugar con el teclado")


def recorrido_no_fui_yo(page, espera):
    """CU-08-E59 y FR-023: «No fui yo» lleva a cambiar la contraseña y cierra las demás sesiones."""
    page.click("#dlg [data-cerrar]")
    espera(page.locator(".nuevo").count() == 1, "CU-08-E59: cancelar quita el aviso")
    page.click('[data-abrir="nofui"]')
    page.click("#dlg [data-ok]")
    page.click("[data-paso=actual] [data-volver]")
    page.wait_for_selector(".nuevo")
    page.click('[data-abrir="nofui"]')
    page.click("#dlg [data-ok]")
    _escribir_contrasena(page)
    espera(page.locator(".nuevo, [data-cerrar-ses]").count() == 0 and "Este equipo, ahora" in _texto(page, "#sesiones"), "FR-023: cambiar la contraseña no cierra las otras sesiones")


def recorrido_ahi(page, espera):
    """CU-08-E60: desde el equipo nuevo el aviso se ve, pero no se contesta."""
    espera("Confírmalo desde un equipo que ya usabas" in _texto(page, ".nuevo") and page.locator(".nuevo button, .nuevo a").count() == 0, "CU-08-E60: el equipo nuevo puede quitar su propio aviso")


def recorrido_no_fui_app(page, espera):
    page.locator("[data-v=equipo-nuevo]").get_by_text("No fui yo").click()
    page.locator("[data-v=equipo-nuevo-no] .btn--pri").click()
    page.wait_for_selector("[data-v=contrasena-actual]:visible")
    page.locator("[data-v=contrasena-actual] [data-volver]").click()
    page.wait_for_selector("[data-v=equipo-nuevo]:visible")


# Las 15 fallas que se corrigieron antes de las sesiones en tienda (docs/levantamiento/05-pruebas-en-tienda). verificar_recorridos también mira los errores de la página
RECORRIDOS = {
    ("web-acceso.html", "login"): recorrido_ingreso,
    ("web-acceso.html", "olvide"): recorrido_olvide("[data-paso=login]:visible"),
    ("app-acceso.html", "olvide"): recorrido_olvide("[data-v=login]:visible"),
    ("web-acceso.html", "inicio-equipo-nuevo"): recorrido_revisar("[data-fui]"),
    ("app-mis-leads.html", "inicio-equipo-nuevo"): recorrido_revisar("[data-v=equipo-nuevo]:visible"),
    ("web-mi-cuenta.html", "equipo-nuevo"): recorrido_fui_yo,
    ("web-mi-cuenta.html", "equipo-nuevo-no"): recorrido_no_fui_yo,
    ("web-mi-cuenta.html", "equipo-nuevo-ahi"): recorrido_ahi,
    ("app-acceso.html", "equipo-nuevo"): recorrido_no_fui_app,
    ("web-mi-cuenta.html", "celular"): recorrido_cambiar_celular,
    ("web-mi-cuenta.html", "codigo-apagado"): recorrido_encender,
    ("app-acceso.html", "mi-cuenta"): recorrido_contrasena_app,
    ("app-acceso.html", "cuenta-sin-internet"): recorrido_cuenta_sin_internet,
    ("app-acceso.html", "registrar"): recorrido_equipo,
    ("app-acceso.html", "sin-conexion"): recorrido_sin_conexion,
    ("app-acceso.html", "otra-sucursal"): recorrido_no_entra("Caja 1, Centro", "No trabajas en esta sucursal"),
    ("app-acceso.html", "otra-persona"): recorrido_no_entra("Celular de Jorge Ramos, Miraflores", "Este teléfono es de otra persona"),
    ("app-acceso.html", "sucursal-cerrada"): recorrido_no_entra("Caja 1, San Isidro", "Esta sucursal está cerrada"),
    ("app-acceso.html", "hora"): recorrido_hora,
    ("app-acceso.html", "crear-pin"): recorrido_crear_pin,
    ("web-usuarios.html", "dispositivo-persona"): recorrido_celular,
    ("web-usuarios.html", "dispositivo-registrado"): recorrido_rechazar,
    ("web-usuarios.html", "dispositivo-quitado"): recorrido_quitado,
    ("web-usuarios.html", "dispositivo-cerrada"): recorrido_cerrada,
    ("web-usuarios.html", "dispositivo-quitar"): recorrido_quitar,
    ("app-pin.html", ""): recorrido_pin_turno,
    ("web-usuarios.html", "usuario-nuevo"): recorrido_usuario_nuevo,
    ("web-usuarios.html", "usuarios"): recorrido_asignar,
    ("web-perfiles.html", "lista"): recorrido_perfil,
    ("web-perfiles.html", "nuevo"): recorrido_perfil_nuevo,
    ("web-perfiles.html", "designar"): recorrido_designar,
    ("app-recepcion.html", "escribir"): recorrido_imei,
    ("pos-venta.html", "sin-internet-pago"): recorrido_sin_internet,
    ("web-inventario.html", "conteos"): recorrido_conteos,
    ("web-compras.html", "nueva-llena"): recorrido_compra,
    ("web-stock-minimo.html", "minimos"): recorrido_stock_igual,
    ("pos-venta.html", "inicio"): recorrido_lector,
    ("app-inventario.html", "enviar"): recorrido_desde_cero,
    ("app-inventario.html", "recibir"): recorrido_desde_cero,
    ("pos-caja.html", "cerrar-listo"): recorrido_imprimir,
    ("web-mi-cuenta.html", "cuenta"): recorrido_mi_cuenta,
}


def verificar_recorridos(page, fallas):
    """Lo que hace la persona de punta a punta, sin errores en la consola."""
    u = urlsplit(page.url)
    paso = RECORRIDOS.get((u.path.rsplit("/", 1)[-1], (parse_qs(u.query).get("vista") or [""])[0]))
    if not paso:
        return
    url, errores = page.url, []
    page.goto(url)
    page.wait_for_load_state("networkidle")
    page.on("pageerror", lambda e: errores.append(str(e)))
    try:
        paso(page, lambda ok, texto: None if ok else fallas.append(texto))
    except Exception as e:                                 # un paso que no se puede dar es una falla de esa pantalla, no de la suite
        fallas.append(f"{paso.__name__}: el recorrido se detuvo: {' '.join(str(e).split())[:300]}")
    fallas += [f"{paso.__name__}: error en la página: {e}" for e in errores]
    page.goto(url)
    page.wait_for_load_state("networkidle")


def verificar_se_enciende(page, fallas):
    """Regla 8: mientras se llena por primera vez nada sale en rojo, y el botón se enciende recién con lo último que faltaba (RNF-29)."""
    u = urlsplit(page.url)
    pasos = SE_ENCIENDE.get((u.path.rsplit("/", 1)[-1], (parse_qs(u.query).get("vista") or [""])[0]))
    if not pasos:
        return
    page.goto(page.url)
    page.wait_for_load_state("networkidle")
    llena = pasos[0][0] == "quita" or pasos[0] == ("escribe", pasos[0][1], "")   # la vista ya viene llena: el botón empieza encendido
    for i, (que, sel, valor) in enumerate(pasos):
        if i or not llena:
            page.wait_for_timeout(40)
            estado = page.evaluate(JS_BOTON_Y_ROJO)
            if not estado["apagado"]:
                fallas.append(f"«{estado['texto']}» está encendido antes de {que} {sel} (docs/04, regla 8)")
            if estado["rojos"] and not llena:
                fallas.append(f"sale en rojo {estado['rojos']} antes de {que} {sel}, sin haberlo dejado mal ni tocar el botón (docs/04, regla 8)")
        x = page.locator(f".screen {sel}").last
        if que == "escribe":
            x.fill(valor)
        elif que == "elige":
            x.select_option(index=1)
        elif que == "marca":
            x.check(force=True)
        else:
            x.click()
    page.wait_for_timeout(40)
    estado = page.evaluate(JS_BOTON_Y_ROJO)
    if estado["apagado"] or estado["rojos"]:
        fallas.append(f"con todo lleno, «{estado['texto']}» sigue {'apagado' if estado['apagado'] else 'encendido'} y en rojo queda {estado['rojos']} (docs/04, regla 8)")
    page.goto(page.url)
    page.wait_for_load_state("networkidle")


def verificar_corregir_datos(page, fallas):
    """Corregir datos: campos completos, avisos por campo y motivo obligatorio (CU-19-E25, FR-016 y FR-036)."""
    if [page.locator(s).input_value() for s in ("#da-nombre", "#da-correo")] != ["Jorge Ramos", "jramos@ejemplo.pe"]:
        fallas.append("Corregir datos no trae los datos de la persona (FR-016)")
    guarda_con_aviso(page, "Cambia el nombre o el correo para guardar.", fallas)
    page.locator("#da-correo").fill("jorge.ramos")
    page.locator("#dlg .motivos label", has_text="Estaba mal escrito").click()
    guarda_con_aviso(page, "Escribe el correo completo, como ana@ejemplo.pe.", fallas)
    page.locator("#da-correo").fill("jorge.ramos@ejemplo.pe")
    page.locator("#dlg .motivos label", has_text="Otro").click()
    guarda_con_aviso(page, "Escribe el motivo.", fallas)
    page.locator("#mo-otro").fill("Usa otro correo")
    page.locator("#dlg [data-ok]").click()
    if page.locator("#dlg").is_visible() or page.evaluate("() => correoDe(persona())") != "jorge.ramos@ejemplo.pe":
        fallas.append("Corregir datos no guarda con todo completo (CU-19-E25)")
    page.reload()


def verificar_asignar_zona(page, fallas):
    """Asignar en su sucursal: interruptores, a qué entrará y motivo obligatorio (CU-19-E49, FR-034 y FR-036)."""
    guarda_con_aviso(page, "Enciende o apaga un perfil para guardar.", fallas)
    page.locator('[data-perfil="supervisor"]').uncheck()
    if page.locator("#as-efecto").inner_text() != "Lucía no podrá entrar a nada en Miraflores.":
        fallas.append("no avisa que la persona se queda sin acceso en la sucursal")
    page.locator('[data-perfil="cajamir"]').check()
    if page.locator("#as-efecto").inner_text() != "Entrará a Ventas y Cajas.":
        fallas.append(f"el efecto no corresponde a los perfiles encendidos: {page.locator('#as-efecto').inner_text()}")
    guarda_con_aviso(page, "Elige un motivo.", fallas)
    page.locator("#dlg .motivos label", has_text="Cambió de puesto").click()
    page.locator("#dlg [data-ok]").click()
    if page.locator("#dlg").is_visible() or page.evaluate("() => JSON.stringify(persona().asig)") != '[["cajamir","MIR"]]':
        fallas.append("los perfiles no se guardan solo en su sucursal (FR-034)")
    page.reload()


def verificar_editor_perfil(page, vista, fallas):
    """Editor por módulo: separación de funciones, delegación, resumen, niveles y regla de Ver. Deja la página como estaba."""
    marcado = lambda k: page.evaluate("(k) => P.has(k)", k)
    choca = any(marcado(a) and marcado(b) for a, b in (
        ("compras.crear", "compras.aprobar"), ("inventario.crear", "inventario.aprobar"), ("personal.preparar", "personal.aprobar")))
    if bool(page.locator("[data-choque]").count()) != choca:
        fallas.append("el aviso de separación de funciones no corresponde a los permisos marcados (RN-26)")
    if vista == "editar-designada":
        demas = []
        for modulo in page.locator("[data-sel]").evaluate_all("(xs) => xs.map((x) => x.dataset.sel)"):
            page.locator(f'[data-sel="{modulo}"]').click()
            demas += page.evaluate("""() => [...document.querySelectorAll('.tog[data-k]:enabled')].map((e) => e.dataset.k)
                .filter((k) => !MIOS.has(k) || k.startsWith('perfiles.'))""")
            for nivel in page.locator("[data-nivel]:enabled").evaluate_all("(xs) => xs.map((x) => x.dataset.nivel)"):
                antes = page.evaluate("() => [...P]")
                page.locator(f'[data-nivel="{nivel}"]').click()
                demas += page.evaluate("(antes) => [...P].filter((k) => !antes.includes(k) && !MIOS.has(k))", antes)
                page.evaluate("(antes) => { P = new Set(antes); pintarEditor(); }", antes)
        page.locator('[data-sel="ventas"]').click()
        if demas:
            fallas.append(f"la persona designada puede dar permisos que no tiene o designar: {demas} (RN-28)")
        if page.locator(".screen [data-activo]").is_enabled():
            fallas.append("la persona designada puede desactivar un perfil sin ese permiso (RN-28)")
    if vista == "editar-perdonar":                          # RF-ASI-11: propone 60, se apaga con su permiso y quien aprueba no lleva tope
        tope = lambda: page.evaluate("LIM[4]")
        k = '[data-k="asistencia.perdonar"]'
        if tope() != 60 or page.evaluate("PERFIL.supervisor.perms.has('asistencia.perdonar') || PERFIL.jefe.perms.has('asistencia.perdonar')"):
            fallas.append("perdonar no empieza apagado o no propone 60 minutos (diseno.md §5.5)")
        page.locator(k).uncheck()
        if tope() != 0 or page.locator('[data-lim="4"]').count():
            fallas.append("apagado perdonar, sigue su tope")
        page.locator('[data-k="asistencia.tope"]').check()
        if page.evaluate("LIM[4] === Infinity") is not True or "Sin tope" not in page.locator("#det").inner_text():
            fallas.append("quien aprueba lleva tope (diseno.md §5.5)")
        page.locator('[data-k="asistencia.tope"]').uncheck()
        page.locator(k).check()
    if vista == "editar-soles" and not (page.locator("[data-soles]").count() and page.locator("[data-mfa]").count()):
        fallas.append("encender el ajuste en soles no advierte ni pide el código del celular (RNF-20)")
    if vista == "resumen":
        cambios = page.evaluate("() => ganados().length + perdidos().length + limCambiados().length")
        if page.locator("[data-cambio]").count() != cambios:
            fallas.append(f"el resumen lista {page.locator('[data-cambio]').count()} cambios, hay {cambios} (RF-SEC-17)")
    if vista == "editar":
        page.locator('[data-sel="servicio"]').click()
        page.locator('[data-k="servicio.crear"]').check()
        if not page.locator('[data-k="servicio.ver"]').is_checked():
            fallas.append("marcar Crear no marca Ver (RN-24)")
        page.locator('[data-k="servicio.ver"]').uncheck()
        if marcado("servicio.crear"):
            fallas.append("quitar Ver deja otras acciones marcadas (RN-24)")
        for nivel, cuantos in (("todo", page.locator(".tog[data-k]").count()), ("ver", 1), ("nada", 0)):
            page.locator(f'[data-nivel="{nivel}"]').click()
            if page.locator(".tog[data-k]:checked").count() != cuantos:
                fallas.append(f"el nivel {nivel} no deja {cuantos} acciones marcadas (RF-SEC-19)")
        page.locator('[data-sel="ventas"]').click()


def verificar_ver_como(page, fallas):
    """El menú y los botones de la vista previa son los del perfil, con los cambios sin guardar (RF-SEC-19)."""
    menu = page.locator("#riel [data-mod]").evaluate_all("(xs) => xs.map((x) => x.dataset.mod)")
    if menu != page.evaluate("() => modulosDe(P).map((m) => m.id)"):
        fallas.append(f"ver como este perfil muestra un menú distinto al del perfil: {menu}")
    for modulo in menu:
        page.locator(f'#riel [data-mod="{modulo}"]').click()
        botones = page.locator("[data-boton]").all_inner_texts()
        esperado = page.evaluate("(id) => todas(MOD[id]).filter((a) => a !== 'ver' && P.has(`${id}.${a}`)).map((a) => textoAccion(MOD[id], a))", modulo)
        if botones != esperado:
            fallas.append(f"ver como este perfil, {modulo}: botones {botones}, se esperan {esperado}")
    page.locator('#riel [data-mod="clientes"]').click()


def verificar_apagado(page, selector, fallas):
    """Apagar un perfil, un usuario o un equipo pide motivo: el interruptor sigue encendido y no se puede confirmar sin él."""
    if page.locator("#dlg").is_visible():
        page.locator("#dlg [data-cerrar]").click()
        abierto = True
    else:
        abierto = False
    page.locator(selector).click()
    if not page.locator(selector).is_checked():
        fallas.append(f"{selector} se apaga sin motivo (RF-SEC-17)")
    guarda_con_aviso(page, "Escribe el motivo.", fallas)
    if not page.locator(selector).is_checked() or not page.locator("#dlg").is_visible():
        fallas.append(f"{selector} se apaga sin motivo (RF-SEC-17)")
    if not abierto:
        page.locator("#dlg [data-cerrar]").click()


def verificar_mi_cuenta(page, vista, fallas):
    """Mi cuenta: PIN de 6 números que no sean seguidos ni repetidos (RF-SEC-21)."""
    casos = {"pin": (("123456", False), ("777777", False), ("40817", False), ("408172", True))}[vista]
    page.fill("#c0", "actual")
    for valor, vale in casos:
        page.fill("#c1", valor)
        page.fill("#c2", valor)
        page.wait_for_timeout(30)
        if page.locator("#dlg [data-ok]").is_enabled() != vale:
            fallas.append(f"{vista} «{valor}»: se espera {'aceptar' if vale else 'rechazar'}")
    for campo in ("#c0", "#c1", "#c2"):
        page.fill(campo, "")


def verificar_catalogo(page, fallas):
    """Catálogo (RF-CAT-01 a 12): etiqueta, códigos de barras, precios, ganancia, garantías, importación y permisos."""
    if "web-catalogo.html" not in page.url:
        return
    vista = page.locator(".screen").get_attribute("data-vista")
    if vista != parse_qs(urlsplit(page.url).query)["vista"][0]:
        fallas.append(f"se abrió la vista {vista}")
    fallas += [f"contenido cortado en {c}" for c in page.evaluate(
        """() => [...document.querySelectorAll('.screen .side, .screen .table, .screen .det, .screen .arbol, .screen .lado, .screen .nada')]
        .filter((el) => el.offsetParent && (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1)).map((el) => el.className)""")]
    chicos = page.evaluate("""() => [...document.querySelectorAll('.main *, #dlg *')].filter((el) => el.offsetParent && !el.closest('.sr')
        && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(el).fontSize) < 15)
        .map((el) => el.textContent.trim())""")
    fallas += [f"texto de menos de 15 px: «{t}»" for t in chicos[:5]]
    textos = page.locator(".screen").inner_text()
    if TECNICAS.search(textos) or re.search(r"\b(SKU|EAN|undefined|NaN|null)\b", textos):
        fallas.append("usa palabras técnicas o un dato sin valor")
    for etiqueta in page.locator("[data-etiqueta]:visible").all():
        codigo = etiqueta.locator(".etq__c span").first.inner_text()
        publico = page.evaluate("(c) => [...(cfg.pane === 'editar' ? D.v : []), ...PRODUCTOS.flatMap((p) => p.v)].find((v) => v.sku === c)?.pub", codigo)
        if not publico:
            if etiqueta.locator(".etq__p").inner_text() != "Sin precio":
                fallas.append(f"la etiqueta de {codigo} sin precio no lo dice")
        elif codigo and round(soles(etiqueta.locator(".etq__p").inner_text()) * 100) != publico:
            fallas.append(f"la etiqueta de {codigo} no muestra el precio Público (RF-CAT-05)")
    if vista == "lista":
        malos = [e for e in page.evaluate("() => PRODUCTOS.flatMap((p) => p.v.map((v) => v.ean))")
                 if len(e) != 13 or sum(int(d) * (3 if i % 2 else 1) for i, d in enumerate(e)) % 10]
        if malos:
            fallas.append(f"códigos de barras con dígito de control incorrecto: {malos}")
        for texto, esperado in (("2001000316762", "IP15-256-AZ"), ("IP15-256-NG", "IP15-256-NG"), ("iphone azul", "IP15-128-AZ")):
            page.fill("#q", texto)
            if page.locator("#filas .fila").count() != 1 or esperado not in page.locator("#filas").inner_text():
                fallas.append(f"buscar «{texto}» no encuentra solo {esperado} (RF-CAT-08)")
        page.fill("#q", "")
        for producto, meses in (("ta800", 6), ("magsafe", 12), ("a55", 12), ("cable", 3), ("go4", 6)):
            tienda = page.evaluate("(id) => garantiaDe(PRODUCTOS.find((p) => p.id === id)).tienda", producto)
            if tienda != meses:
                fallas.append(f"garantía de {producto}: {tienda} meses, se esperan {meses} (producto, marca, categoría)")
        page.locator('[data-activo="ip15"]').click()
        if not page.locator('[data-activo="ip15"]').is_checked() or not page.locator("#dlg").is_visible():
            fallas.append("un producto se desactiva sin confirmar")
        else:
            page.locator("#dlg [data-cerrar]").click()
    if vista in ("desactivar", "garantia-editar", "precios-lista", "eliminar"):
        if not page.locator("#dlg [data-porque]").is_visible() or not page.locator("#dlg [data-ok]").is_enabled():
            fallas.append("el motivo debe ofrecerse y ser opcional (RF-CAT-12)")
    if vista == "lista-comprador":
        if page.locator(".pane--lista .tabs a").all_inner_texts() != ["Productos", "Categorías", "Marcas"] or page.get_by_text("Dar permisos").count():
            fallas.append("el Comprador ve precios, garantías o permisos sin esa facultad (RN-23)")
        page.locator("#f-ina").check()
        if page.locator("[data-eliminado]").count() or page.locator('[data-activo="s24"]').count() != 1:
            fallas.append("el Comprador ve los eliminados sin esa facultad, o no ve los inactivos (RF-CAT-E38)")
    if vista == "lista-eliminados":
        verificar_eliminados(page, fallas)
    if vista == "nuevo-valor":
        verificar_valor_nuevo(page, fallas)
    if vista == "editar-dato-nuevo":
        verificar_dato_con_stock(page, fallas)
    if vista == "categoria-dato":
        verificar_dato_nuevo(page, fallas)
    if vista == "editar-comprador":
        if page.locator("#det input").count() or re.search("costo|ganas", page.locator("#det").inner_text(), re.I):
            fallas.append("el Comprador edita precios o ve costos sin esa facultad (RF-CAT-11)")
    if vista == "editar-stock":
        for fila in page.locator("[data-st]").all():
            *tiendas, total = (int(n) for n in fila.locator(".uni").all_inner_texts())
            if sum(tiendas) != total:
                fallas.append(f"stock por tienda {tiendas} no suma {total}")
    if vista == "nuevo":
        verificar_pasos(page, fallas)
    if vista == "garantias":
        page.locator('[data-alarga="g2"]').click()
        if not page.locator('[data-alarga="g2"]').is_checked() or not page.locator("#dlg [data-porque]").is_visible():
            fallas.append("la garantía cambia desde la lista sin confirmar")
        else:
            page.locator("#dlg [data-cerrar]").click()
    if vista == "lista-consulta":
        editar = page.locator(".main .tog:visible:not(#f-ina), .main [data-pide]:visible, .main [data-ficha]:visible, .main .btn--pri:visible").count()
        if editar or page.locator(".pane--lista .tabs a").all_inner_texts() != ["Productos"]:
            fallas.append("quien solo consulta ve controles para editar (RN-23)")
    if vista == "editar":
        if page.locator("#guardar").is_enabled():
            fallas.append("se puede guardar sin cambios")
        page.locator('[data-parte="variantes"]').click()
        azul = page.locator('[data-eje="color"][data-val="Azul"]')
        azul.uncheck()
        if page.locator("[data-var]").count() != 4 or page.locator("[data-va]:checked").count() != 2:
            fallas.append("quitar un color debe apagar sus variantes, no borrarlas (RN-27)")
        azul.check()
        if page.locator("[data-va]:checked").count() != 4 or page.locator("#cambios").inner_text() != "Sin cambios":
            fallas.append("volver a encender un color no devuelve sus variantes")
        page.locator('[data-parte="precios"]').click()
        page.fill('[data-v="0.pub"]', "3 450.50")
        if soles(page.locator(".etq__p").inner_text()) != 3450.5:
            fallas.append("la etiqueta no cambia al escribir el precio")
        page.locator("#descartar").click()
        page.locator('[data-parte="datos"]').click()
    if vista == "editar-errores" and (page.locator("#det .error:visible").count() != 3):
        fallas.append("los códigos repetidos o inválidos deben avisar junto al campo e impedir guardar (RNF-29)")
    if vista == "editar-errores":
        tocar_apagado(page, "#guardar", fallas)
        if parse_qs(urlsplit(page.url).query)["vista"][0] != vista or page.evaluate("() => document.activeElement.getAttribute('aria-invalid')") != "true":
            fallas.append("se guarda un producto con códigos en rojo (docs/04, regla 8)")
    if vista == "precios":
        cambio = Decimal(page.evaluate("() => CAMBIO")) / 1000
        for campo in page.locator('[data-pre$=".may"]').all():
            dolares = Decimal(re.sub(r"\s", "", campo.input_value()))
            esperado = (dolares * cambio * Decimal("1.18")).quantize(Decimal("0.01"), ROUND_HALF_UP)
            visto = campo.evaluate("(el) => el.nextElementSibling.textContent")
            if not dolares:
                continue
            if Decimal(re.sub(r"[^\d.]", "", visto)) != esperado:
                fallas.append(f"US$ {dolares} a {cambio} con IGV es S/ {esperado}, se muestra {visto} (RN-12)")
        if page.locator("#p-filas .table__row").first.locator(".in--falta").count() != 1:
            fallas.append("el producto que espera su precio no aparece primero")
        campo = page.locator('[data-pre="1.pub"]')
        for valor, vale in (("3 550.00", True), ("caro", False), ("0", False), ("3 599.00", False)):
            campo.fill(valor)
            if page.locator("#p-guardar").is_enabled() != vale:                                # el último es el de antes: no hay nada que guardar
                fallas.append(f"precio «{valor}»: se espera {'poder' if vale else 'no poder'} guardar")
            if valor in ("caro", "0"):
                tocar_apagado(page, "#p-guardar", fallas)
                if campo.get_attribute("aria-invalid") != "true" or campo.input_value() != valor:
                    fallas.append(f"precio «{valor}»: al tocar el botón apagado no queda en rojo")
    if vista in ("precios-ganancia", "precios-aplicado"):
        cambio = Decimal(page.evaluate("() => CAMBIO")) / 1000
        for campo in page.locator("[data-pre]").all():
            i, lista = campo.get_attribute("data-pre").split(".")
            costo = Decimal(page.evaluate("(i) => TODAS[i].v.costo", int(i))) / 100
            precio = Decimal(re.sub(r"\s", "", campo.input_value()))
            if not costo or not precio:
                continue
            neto = precio * cambio if lista == "may" else precio / Decimal("1.18")
            gana = neto.quantize(Decimal("0.01"), ROUND_HALF_UP) - costo
            esperado = f"{'Ganas' if gana >= 0 else 'Pierdes'} S/ {abs(gana):.2f}"
            visto = campo.evaluate("(el) => el.nextElementSibling.textContent")
            if visto.split(" (")[0].replace("\u00a0", " ") != esperado:
                fallas.append(f"{precio} con costo {costo}: se espera «{esperado}», se muestra «{visto}» (RF-CAT-11)")
    if vista == "precios-aplicado":
        pares = page.evaluate("() => TODAS.filter((t) => t.v.pub !== t.o.pub).map((t) => [t.p.cat, t.o.pub, t.v.pub])")
        if len(pares) != 7 or any(c != "cel" or Decimal(b) / 100 != (Decimal(a) * 85 / 10000).quantize(Decimal(1), ROUND_HALF_UP) for c, a, b in pares):
            fallas.append(f"bajar 15 % los celulares da {pares} (RF-CAT-10)")
        if not page.locator("#p-porque").is_visible() or not page.locator("#p-guardar").is_enabled():
            fallas.append("el motivo debe ofrecerse al guardar precios y ser opcional (RF-CAT-12)")
    if vista == "precios-porcentaje":
        for valor, vale in (("0", False), ("51", False), ("diez", False), ("7.5", True), ("5", True)):
            page.fill("#pc", valor)
            page.wait_for_timeout(30)
            if page.locator("#dlg [data-ok]").is_enabled() != vale:
                fallas.append(f"porcentaje «{valor}»: se espera {'aceptar' if vale else 'rechazar'} (RF-CAT-10)")
    if vista in ("importar-revision", "importar-comprador"):
        listos, mal = (int(n) for n in re.findall(r"\d+", page.locator("#imp h2").inner_text()))
        if listos + mal != page.evaluate("() => TOTAL") or page.locator("[data-mal]").count() != mal:
            fallas.append(f"importar: {listos} listos y {mal} por corregir no suman el total o faltan filas (RF-CAT-09)")
        aviso = page.get_by_text("Los precios del archivo no se cargarán").count()
        precios = [f for f in page.locator("[data-mal]").all_inner_texts() if "precio" in f.lower()]
        if (aviso, len(precios)) != ((1, 0) if vista == "importar-comprador" else (0, 2)):
            fallas.append(f"importar: aviso de precios {aviso} y {len(precios)} filas con error de precio (RF-CAT-E43)")


def verificar_eliminados(page, fallas):
    """Un producto eliminado se ve al final con «Ver inactivos» y, al recuperarlo, vuelve inactivo (RF-CAT-E38)."""
    inicio = page.url
    if "Galaxy A35" not in page.locator("#filas > *").last.inner_text() or page.locator("[data-eliminado] .tog").count():
        fallas.append("el producto eliminado no está al final o se puede activar sin recuperarlo")
    page.fill("#q", "a35")
    if page.locator("#pie").inner_text() != "1 eliminado" or page.locator("#ficha").is_visible():
        fallas.append("buscar un producto eliminado muestra la ficha de otro")
    page.fill("#q", "")
    page.locator("#f-ina").uncheck()
    if page.locator("[data-eliminado]").count():
        fallas.append("los eliminados se ven con «Ver inactivos» apagado")
    page.locator("#f-ina").check()
    page.locator('[data-recupera="a35"]').click()
    if page.locator("[data-eliminado]").count() or page.locator('[data-activo="a35"]').is_checked():
        fallas.append("un producto recuperado debe volver inactivo")
    page.goto(inicio)
    page.wait_for_load_state("networkidle")


def verificar_valor_nuevo(page, fallas):
    """Agregar opciones en un solo modal, con una pestaña por dato, y usarlas al momento (RF-CAT-E13, FR-003)."""
    inicio = page.url
    modal, agregar, abrir = page.get_by_role("dialog"), page.locator("#dlg [data-ok]"), page.locator('[data-abrir="opciones"]')
    encendido = lambda x: page.locator(f'[data-eje][data-val="{x}"]').is_checked()
    if page.locator(".ejes h3").all_inner_texts() != ["Almacenamiento", "Color", "Memoria"]:
        fallas.append("el paso de variantes no muestra los tres datos de Celulares (FR-003)")
    if page.get_by_role("tab").all_inner_texts() != ["Almacenamiento", "Color", "Memoria"] or page.locator("#det #mas").count() or abrir.count() != 1:
        fallas.append("agregar opciones debe ser un solo modal con una pestaña por dato")
    page.get_by_role("tab", name="Memoria").click()
    if page.locator(".puestas b").all_inner_texts() != ["1 TB", "Blanco"]:
        fallas.append("al cambiar de pestaña se pierde lo escrito")
    agregar.click()
    codigos = page.locator('[data-v$=".sku"]').evaluate_all("(xs) => xs.map((x) => x.value)")
    if modal.count() or not encendido("1 TB") or not encendido("Blanco") or len(codigos) != 6 or not any("-1TB-" in c for c in codigos):
        fallas.append(f"agregar «1 TB» y «Blanco» da los códigos {codigos} (RF-CAT-E13)")
    abrir.click()
    page.keyboard.press("Escape")
    if modal.count() or not abrir.evaluate("(e) => e === document.activeElement"):
        fallas.append("Escape no cierra el modal o no vuelve a «Agregar opciones»")
    abrir.click()
    guarda_con_aviso(page, "Escribe el nombre.", fallas)
    page.get_by_role("tab", name="Almacenamiento").focus()
    page.keyboard.press("ArrowRight")
    if page.get_by_role("tab", name="Color").get_attribute("aria-selected") != "true":
        fallas.append("las pestañas no se recorren con las flechas del teclado")
    page.fill("#mas", "negro")
    page.keyboard.press("Enter")
    if page.locator("#dlg .aviso-campo:visible").all_inner_texts() != ["Negro ya está encendido."]:
        fallas.append("no avisa que la opción ya está encendida")
    page.fill("#mas", " AZUL ")
    page.keyboard.press("Enter")
    page.fill("#mas", "Gris")
    page.keyboard.press("Enter")
    page.get_by_label("Quitar Gris").click()
    page.keyboard.press("Enter")
    if modal.count() or page.locator('[data-eje="color"]').count() != 5 or not encendido("Azul"):
        fallas.append("agregar una opción que ya existe la repite en lugar de encenderla")
    page.goto(inicio)
    page.wait_for_load_state("networkidle")


def verificar_dato_con_stock(page, fallas):
    """Agregar o quitar un dato completo cambia el nombre de las variantes y no las apaga (RF-CAT-E59 y E60)."""
    inicio = page.url
    leer = lambda: page.evaluate("() => D.v.map((v) => [v.k, v.activa, v.sku, v.ean, v.pub, ...v.st])")
    antes = page.evaluate("() => ORIG.v.map((v) => [`${v.k} 8 GB`, true, v.sku, v.ean, v.pub, ...v.st])")
    memoria = lambda x: page.locator(f'[data-eje="ram"][data-val="{x}"]')
    aviso = page.locator("[data-aviso-dato]")
    if leer() != antes or aviso.inner_text() != "Tus variantes pasan a ser 8 GB y conservan su stock.":
        fallas.append(f"agregar «8 GB» no conserva las variantes y su stock: {leer()} (RF-CAT-E59)")
    memoria("12 GB").check()
    if len(leer()) != 8 or [v for v in leer() if v[0].endswith(" 8 GB")] != antes:
        fallas.append("un segundo valor debe agregar variantes sin tocar las que ya existen (RF-CAT-E59)")
    memoria("12 GB").uncheck()
    memoria("8 GB").uncheck()
    if page.locator("#cambios").inner_text() != "Sin cambios" or aviso.count():
        fallas.append("apagar el dato recién agregado no vuelve al inicio")
    page.goto(inicio.replace("editar-dato-nuevo", "editar&producto=a55"))
    page.locator('[data-parte="variantes"]').click()
    guardada = leer()[0]
    page.locator('[data-eje="alm"][data-val="256 GB"]').uncheck()
    if leer() != [["", *guardada[1:]]]:
        fallas.append(f"quitar el único valor apaga la variante con su stock: {leer()} (RF-CAT-E60)")
    page.goto(inicio)
    page.wait_for_load_state("networkidle")


def verificar_dato_nuevo(page, fallas):
    """Agregar un dato a la categoría; cada una pide hasta tres (FR-003)."""
    inicio = page.url
    page.locator("#mas").press("Enter")
    if page.get_by_role("dialog").count():
        fallas.append("Enter no agrega el dato o vuelve a abrir el modal")
    nuevo = page.locator("#c-pide .perm", has_text="Resolución").locator(".tog")
    if not nuevo.is_checked() or not page.locator("#c-guardar").is_enabled():
        fallas.append("el dato agregado no queda encendido y listo para guardar")
    page.locator('[data-atr="color"]').check()
    if page.locator("[data-atr]:not(:checked):enabled").count():
        fallas.append("una categoría deja pedir más de tres datos (FR-003)")
    page.locator('[data-abrir="dato"]').click()
    page.fill("#mas", "memoria")
    guarda_con_aviso(page, "Ya está en la lista.", fallas)
    page.goto(inicio)
    page.wait_for_load_state("networkidle")


def verificar_pasos(page, fallas):
    """Crear producto paso a paso: no avanza con errores y termina en la confirmación. Vuelve al primer paso."""
    inicio = page.url
    titulo = lambda: page.locator("#det h2").inner_text()
    siguiente = page.locator('[data-paso="1"]')
    page.locator('[data-hoja="dif"]').click()
    if page.locator('[data-serie="serie"]').get_attribute("aria-checked") != "true":
        fallas.append("al elegir Audífonos no se propone el control por serie")
    tocar_apagado(page, '[data-paso="1"]', fallas)
    if titulo() != "¿Cómo se llama?" or page.locator("#det .error:visible").count() != 2:
        fallas.append("se avanza sin nombre ni marca (RNF-29)")
    page.fill('[data-f="n"]', "JBL Tune 720BT")
    page.select_option('[data-f="marca"]', "JBL")
    siguiente.click()
    if page.input_value('[data-v="0.sku"]') != "T720BT":
        fallas.append("no se propone un código para el producto nuevo")
    siguiente.click()
    tocar_apagado(page, '[data-paso="1"]', fallas)
    if titulo() != "¿A cuánto se vende?":
        fallas.append("se avanza sin precio (RNF-29)")
    page.fill('[data-v="0.pub"]', "299")
    if page.input_value('[data-v="0.web"]') != "299.00":
        fallas.append("el precio web no empieza igual al público")
    siguiente.click()
    siguiente.click()
    page.wait_for_url("**vista=nuevo-listo")
    page.goto(inicio)
    page.wait_for_load_state("networkidle")


def verificar_leads(page, fallas):
    """Bandeja de leads (RF-MKT-08 a 11 y 18 a 20): orden, permisos, ventana de 24 horas y adelantos."""
    if "web-leads.html" not in page.url:
        return
    vista = page.locator(".screen").get_attribute("data-vista")
    if vista != parse_qs(urlsplit(page.url).query)["vista"][0]:
        fallas.append(f"se abrió la vista {vista}")
    fallas += [f"contenido cortado en {c}" for c in page.evaluate(
        """() => [...document.querySelectorAll('.screen .side, .screen .panel, .screen .table, .screen .charla, .screen .nada, .screen .sub, .screen .dijo, .screen .datos dd, .screen .tiempos, .screen .captura, .screen h1')]
        .filter((el) => el.offsetParent && (el.scrollHeight > el.clientHeight + 2 || el.scrollWidth > el.clientWidth + 1)).map((el) => `${el.className}: ${el.textContent.trim().slice(0, 40)}`)""")]
    chicos = page.evaluate("""() => [...document.querySelectorAll('.main *, #dlg *')].filter((el) => el.offsetParent && !el.closest('.sr')
        && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(el).fontSize) < 15)
        .map((el) => el.textContent.trim())""")
    fallas += [f"texto de menos de 15 px: «{t}»" for t in chicos[:5]]
    textos = page.locator(".screen").inner_text()
    if TECNICAS.search(textos) or re.search(r"\b(SLA|webhook|plantilla|undefined|NaN|null)\b", textos):
        fallas.append("usa palabras técnicas o un dato sin valor")
    ids = lambda: page.locator("#filas [data-lead]:visible").evaluate_all("(xs) => xs.map((x) => x.dataset.lead)")
    de = lambda campo: page.evaluate("([xs, c]) => xs.map((x) => LEAD[x][c])", [ids(), campo])
    if vista == "lista":
        orden = page.evaluate("(xs) => xs.map((x) => [LEAD[x].int === 'pri' ? 0 : 1, faltan(LEAD[x])])", ids())
        if orden != sorted(orden) or orden[0][0]:
            fallas.append("no va primero quien separó y luego a quien le queda menos tiempo (RF-MKT-20)")
        for texto, esperado in (("macbook", ["sofia"]), ("943 160", ["julia"]), ("tello", ["omar"])):
            page.fill("#q", texto)
            if ids() != esperado:
                fallas.append(f"buscar «{texto}» da {ids()}, se espera {esperado}")
        page.fill("#q", "")
        page.select_option("#f-suc", "MIR")
        if set(de("suc")) != {"MIR"}:
            fallas.append("el filtro de sucursal no filtra")
        page.select_option("#f-suc", "")
        for tipo, valor in (("canal", "msg"), ("camp", "CLASES27"), ("int", "tib"), ("vend", "Valeria Soto")):
            page.click("#filtrar")
            if tipo in ("canal", "int"):
                page.click(f'[data-ficha="{tipo}"][value="{valor}"]')
            else:
                page.select_option(f'[data-filtro="{tipo}"]', valor)
            page.click("#dlg [data-ok]")
            if set(de(tipo)) != {valor}:
                fallas.append(f"el filtro {tipo} no filtra (RF-MKT-11)")
            page.click("#filtrar")
            page.click("#sin-filtros")
        page.mouse.move(0, 0)
        page.reload()
        page.wait_for_load_state("networkidle")
    if vista == "lista-vendedor" and (set(de("vend")) != {"Diego Ramos"} or page.locator("[data-abre=repartir]:visible, #exportar:visible").count()):
        fallas.append("el vendedor ve leads de otros o acciones que no tiene (lead:view:self)")
    if vista == "lista-supervisora" and (set(de("suc")) != {"MIR"} or page.locator("#exportar:visible, #minutos:visible").count()):
        fallas.append("la supervisora ve otra sucursal, puede exportar o cambiar los minutos (RN-23, lead_rule:edit)")
    if vista == "lista-supervisora" and "Nadie confirmó el pago de Hugo Salas" not in page.locator("#avisos").inner_text():
        fallas.append("la supervisora no recibe el aviso de un pago sin confirmar (RN-36)")
    if vista == "lead-reasignado" and "luis" in ids():
        fallas.append("el lead reasignado sigue en la lista del vendedor (CU-21 3a)")
    if vista == "exportar":
        guarda_con_aviso(page, "Escribe el motivo.", fallas)
    if page.locator(".screen").get_attribute("data-pane") == "lead":
        puede_escribir = page.locator("#texto, #enviar, #tomar").count() > 0
        if puede_escribir != (vista in ("lead", "lead-prioritario", "lead-atencion", "lead-24h", "lead-devolver", "lead-no-compro")):
            fallas.append("puede responder quien no atiende el lead, o no puede quien sí (RN-32, RN-33)")
        if vista == "lead-24h" and page.locator("#texto").count():
            fallas.append("deja escribir un texto libre después de 24 horas (RN-33)")
    if vista == "lead-prioritario":
        precio, adelanto, saldo = (soles(page.locator(s).inner_text().replace("S/", "")) for s in (".pide__p", "[data-adelanto]", "[data-saldo]"))
        if abs(adelanto - precio * 0.2) > 0.01 or abs(adelanto + saldo - precio) > 0.01:
            fallas.append(f"adelanto {adelanto} y saldo {saldo} no salen de {precio} (RN-36)")
    if vista == "lead-no-compro":
        guarda_con_aviso(page, "Elige un motivo.", fallas)
        page.locator("#dlg .ops label", has_text="Otro motivo").click()
        guarda_con_aviso(page, "Escribe el motivo.", fallas)
    if vista in ("lead", "lead-prioritario", "lead-supervisora"):
        verificar_flujo_lead(page, vista, fallas)
    if vista == "adelantos":
        for _ in range(3):
            if page.locator("#confirmar").count():
                fallas.append("se confirma un adelanto sin responder las tres preguntas")
            page.click('[data-paso="1"]')
        page.click("#confirmar")
        if page.locator("#a-filas [data-lead]").count() != 2 or page.evaluate("LEAD.nadia.est") != "SEPARADO":
            fallas.append("confirmar el adelanto no separa el producto (CU-23)")
        page.reload()
        page.wait_for_load_state("networkidle")
    if vista == "adelanto-tarde":
        page.click("[data-abre=rechazar]")
        if "vuelve a la venta" not in page.locator("#dlg").inner_text() or "Sigue guardado" not in page.locator("#a-ficha").inner_text():
            fallas.append("pasadas las 2 horas no dice que sigue guardado o qué pasa al rechazar (CU-23 5b)")
        page.click("#dlg [data-cerrar]")
    if vista == "adelanto-propio" and page.locator("#confirmar, [data-paso], [data-abre=rechazar]").count():
        fallas.append("se puede confirmar o rechazar el adelanto del propio lead (RN-37)")
    if vista == "tiempos-error":
        tocar_apagado(page, "#t-guardar", fallas)
        if not page.locator("[data-min][aria-invalid]").count() or page.locator("#t-avisos").get_by_text("Minutos guardados").count():
            fallas.append("se guardan minutos fuera de rango (RF-MKT-10)")
    if vista == "tiempos":
        verificar_minutos(page, fallas)


def verificar_app_leads(page, fallas):
    """Mis leads en la app (RF-MKT-12, CU-21): orden, privacidad del aviso, sin internet, 24 horas y vínculo con la venta."""
    if "app-mis-leads.html" not in page.url:
        return
    inicio = page.url
    vista = page.locator(".screen").get_attribute("data-vista")
    if vista != parse_qs(urlsplit(inicio).query)["vista"][0]:
        fallas.append(f"se abrió la vista {vista}")
    cortes = ".screen .uno, .screen .siguen, .screen .turno, .screen .tira, .screen .listas button, .screen .tres button, .screen .datos dd, .screen h1, .screen b, .screen .dialog, .screen .cob, .screen .uno .btn, .screen .filas b, .screen .menu a"
    fallas += [f"contenido cortado en {c}" for c in page.evaluate(
        """(s) => [...document.querySelectorAll(s)].filter((el) => el.offsetParent && (el.scrollHeight > el.clientHeight + 4 && getComputedStyle(el).display !== 'inline' && !['B', 'H1'].includes(el.tagName) || el.scrollWidth > el.clientWidth + 1 && el.clientWidth))
        .map((el) => `${el.tagName} ${el.className}: ${el.textContent.trim().slice(0, 40)}`)""", cortes)]
    chicos = page.evaluate("""() => [...document.querySelectorAll('.screen *')].filter((el) => el.getClientRects().length && !el.closest('.sr')
        && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(el).fontSize) < 15).map((el) => el.textContent.trim())""")
    fallas += [f"texto de menos de 15 px: «{t}»" for t in chicos[:5]]
    toques = page.evaluate("""() => [...document.querySelectorAll('.screen a, .screen button, .screen textarea, .screen .ops label')]
        .filter((el) => el.offsetParent && !el.matches('.link') && (el.getBoundingClientRect().height < 44 || el.getBoundingClientRect().width < 44)).map((el) => el.textContent.trim() || el.ariaLabel)""")
    fallas += [f"botón de menos de 44 px: «{t}»" for t in toques]
    textos = page.locator(".screen").inner_text()
    if TECNICAS.search(textos) or re.search(r"\b(SLA|webhook|plantilla|undefined|NaN|null)\b", textos):
        fallas.append("usa palabras técnicas o un dato sin valor")
    vende = "LEADS.filter((l) => l.fin && l.fin[1] === 'Boleta B001-00013094').map((l) => l.id).join()"
    caras = lambda: page.locator(".siguen [data-foco]").evaluate_all("(xs) => xs.map((x) => x.dataset.foco)")
    frente = lambda: page.locator(".uno").get_attribute("data-cliente")
    if vista in ("aviso", "aviso-recojo") and re.search(r"\d{3} \d{3} \d{3}|Medina|Alvarado|descuento|S/", textos):
        fallas.append("el aviso en la pantalla bloqueada muestra teléfono, apellido, monto o el mensaje del cliente")
    if vista == "aviso-responder":
        page.click("[data-lista=espero]")
        if "Enviado a Luis" not in page.locator(".not").inner_text():
            fallas.append("la respuesta lista no se envía desde el aviso")
        page.click("#a-deshacer")
        guarda_con_aviso(page, "Escribe un mensaje.", fallas, "#a-enviar")
        page.fill("#a-texto", "Sí, pasa hoy")
        page.click("#a-enviar")
        if "Sí, pasa hoy" not in page.locator(".not").inner_text():
            fallas.append("el mensaje escrito no se envía desde el aviso")
    if vista == "inicio":
        if page.evaluate("(xs) => xs.some((x) => LEAD[x].vend !== 'Diego Ramos' || LEAD[x].fin)", [frente(), *caras()]):
            fallas.append("muestra leads de otros vendedores o cerrados (lead:view:self)")
        if [frente(), *caras()[:2]] != ["rosa", "luis", "julia"]:
            fallas.append("no va primero quien separó, luego a quien le queda menos tiempo y luego quien escribió (RF-MKT-20)")
        page.click('.siguen [data-foco="julia"]')
        if frente() != "julia" or "julia" in caras() or "rosa" not in caras():
            fallas.append("tocar una cara no pone a ese cliente delante")
        page.click(".uno .btn--pri")
        page.wait_for_load_state("networkidle")
        if page.locator(".cab h1").inner_text() != "Julia Ccori":
            fallas.append("«Responder» no abre la conversación de ese cliente")
        page.goto(inicio)
        page.wait_for_load_state("networkidle")
        if "128 GB negro" not in page.locator(".uno").inner_text():
            fallas.append("el inicio no dice qué modelo quiere el cliente")
        page.click('.uno [aria-label="Llamar a Rosa Medina"]')
        page.wait_for_load_state("networkidle")
        if "Llamaste a Rosa" not in page.locator("#charla").inner_text() or page.evaluate("!!L.espera"):
            fallas.append("llamar desde el inicio no toma el lead, o no queda en la conversación (RN-32)")
        page.goto(inicio)
        page.wait_for_load_state("networkidle")
        page.click('.siguen [data-foco="ines"]')
        if page.locator('.uno [aria-label^="Llamar"]').count():
            fallas.append("el inicio deja llamar a quien no aceptó, pasadas 24 horas (RN-33)")
    if vista == "inicio-paso-a-otro" and "luis" in [frente(), *caras()]:
        fallas.append("el lead reasignado sigue con el vendedor (CU-21 3a)")
    if vista == "inicio-sin-internet":
        if page.locator(".uno .btn--pri").inner_text() != "Ver conversación":
            fallas.append("sin internet ofrece responder")
        page.click(".uno .btn--pri")
        page.wait_for_load_state("networkidle")
        if page.locator(".cab h1").inner_text() != "Rosa Medina" or page.locator("[data-lista]:enabled, #enviar:enabled").count() or page.locator("#texto").input_value():
            fallas.append("sin internet deja enviar, o mezcla el mensaje de otro cliente")
    if vista == "lead":
        page.click("#todo")
        if "soy el asistente automático" not in page.locator("#charla").inner_text():
            fallas.append("no se puede ver toda la conversación")
        if page.locator("#tomar").count() or page.locator(".aviso-campo:visible").count():
            fallas.append("pide tomar el lead antes de responder")
        guarda_con_aviso(page, "Escribe un mensaje.", fallas, "#enviar")
        page.click("[data-lista=precio]")
        if page.evaluate("[L.est, !L.espera].join()") != "EN_ATENCION,true" or "4\u00a0199.00" not in page.locator(".m--v").last.inner_text():
            fallas.append("responder no toma el lead, o no envía el precio del sistema (RN-32)")
        page.click("#deshacer")
        if page.evaluate("[L.est, !L.espera].join()") != "ASIGNADO,false" or page.locator(".m--v").count():
            fallas.append("«Deshacer» no deja el lead como estaba")
        page.click("#llamar")
        if page.evaluate("L.est") != "EN_ATENCION" or "Llamaste a Luis" not in page.locator("#charla").inner_text():
            fallas.append("llamar no toma el lead, o no queda en la conversación (RN-32)")
        page.fill("#texto", "Hola <b>Luis</b>, te espero hoy")
        page.click("#enviar")
        if "Hola <b>Luis</b>, te espero hoy" not in page.locator(".m--v").last.inner_text():
            fallas.append("el mensaje enviado no aparece tal cual en la conversación")
        page.click("[data-abre=datos]")
        page.click("#dlg [data-abre=devolver]")
        page.click("#dlg [data-ok]")
        if page.evaluate("[L.est, mios().includes(L)].join()") != "EN_CONVERSACION,false" or page.locator("#texto, #llamar").count():
            fallas.append("al devolver el lead, el bot no retoma la conversación (RN-32)")
        if "Diego, " not in page.locator(".m--v").last.inner_text():
            fallas.append("al devolver el lead se pierde quién escribió cada mensaje")
    if vista == "lead-separo":
        page.click("[data-lista=saldo]")
        page.click("[data-abre=datos]")
        if page.evaluate("L.est") != "SEPARADO" or page.locator("#dlg [data-abre]").count():
            fallas.append("al responder a quien separó, el lead pierde su estado o se deja cerrar (RN-35)")
        page.click("#dlg [data-cerrar]")
        page.click("[data-abre=enviar]")
        if page.locator("#dlg [data-abre=separar]").count():
            fallas.append("deja separar dos veces el mismo equipo")
    if vista == "lead-foto":
        page.click("#dlg [data-ok]")
        if not page.locator(".m--v .foto").count():
            fallas.append("la foto no aparece en la conversación")
    if vista == "lead-separar":
        page.fill("#dni", "4512378")
        guarda_con_aviso(page, "El DNI tiene 8 números.", fallas)
        if page.locator("[data-adelanto]").inner_text().replace("\u00a0", " ") != "S/ 109.80":
            fallas.append("el adelanto no es el 20 % del precio (RN-36)")
        page.fill("#dni", "45123780")
        page.click("#dlg [data-ok]")
        if page.evaluate("[L.est, !!L.sep, L.pide].join()") != "EN_ATENCION,false,12:20" or page.locator(".tira .btn").count():
            fallas.append("el equipo queda separado sin que otra persona confirme el pago (RN-37)")
    if vista == "lead-sin-internet" and (page.locator("#enviar, [data-lista]").first.is_enabled() or page.locator("#enviar").is_enabled() or not page.locator("#texto").input_value()):
        fallas.append("sin internet deja enviar, o pierde el mensaje escrito")
    if vista.startswith("lead-24h"):
        permiso = vista == "lead-24h"
        if page.locator("#texto, [data-lista]").count() or (page.locator("[data-plantilla]").count() > 0) != permiso or (page.locator("#llamar").count() > 0) != permiso:
            fallas.append("pasadas 24 horas deja escribir libre, o escribir o llamar a quien no aceptó (RN-33)")
        if permiso:
            page.click("[data-plantilla='0']")
            if page.locator("[data-plantilla]").count() or not page.locator("#deshacer").count():
                fallas.append("el mensaje aprobado no se envía con un toque, o no se puede deshacer")
    if vista == "lead-no-compro":
        guarda_con_aviso(page, "Elige un motivo.", fallas)
        page.click("#dlg .ops label:last-child")
        guarda_con_aviso(page, "Escribe el motivo.", fallas)
    # Formas suaves (docs/04): el modelo exacto no se esconde, el amarillo es solo para lo urgente y un estado lleva su palabra
    if vista.startswith("cobro") or page.locator(".tira").count():
        modelo = page.evaluate("((l) => nombreV(l.p, l.v))(L || C)")
        if modelo not in page.locator(".cob, .tira").first.inner_text():
            fallas.append(f"no dice el modelo exacto que se cobra: {modelo}")
    if vista == "inicio-paso-a-otro" and page.locator(".banner--ate").count():
        fallas.append("avisa en amarillo algo que ya no es urgente")
    if vista in ("inicio-te-escribio", "inicio-al-dia") and "Separó" not in page.locator('.siguen [data-foco="rosa"]').inner_text():
        fallas.append("en la lista, quien ya separó solo lleva un dibujo")
    if vista == "cobro-saldo" and page.locator("[data-total]").inner_text().replace("\u00a0", " ") != "S/ 2 879.20":
        fallas.append("a quien ya separó no le cobra el saldo (CU-23)")
    if vista in ("cobro", "cobro-reconocido", "cobro-duda"):
        if vista == "cobro-duda":
            page.click("#si")
        page.click("#pagar")
        if page.evaluate(vende) != "julia" or page.evaluate("LEAD.julia.est") != "GANADO":
            fallas.append("la venta no queda vinculada a un solo lead (RN-34)")
        if vista != "cobro":
            page.goto(inicio)
            page.wait_for_load_state("networkidle")
            page.click("#no")
            if page.evaluate(vende) or "Venta lista" not in page.locator(".screen").inner_text():
                fallas.append("decir que no es ese cliente vincula la venta o no deja vender (RN-34)")
    page.mouse.move(0, 0)
    page.goto(inicio)
    page.wait_for_load_state("networkidle")


def verificar_minutos(page, fallas):
    """Minutos para responder (RF-MKT-10, RF-MKT-20): rango, tope de quien ya separó, por tienda y descartar."""
    minutos = lambda: page.evaluate("MIN")
    guardar = page.locator("#t-guardar")
    if guardar.is_enabled():
        fallas.append("deja guardar minutos sin cambios")
    for valor, vale in (("4", False), ("5", True), ("60", True), ("61", False), ("", False), ("12", True)):
        page.fill('[data-min="CEN 0"]', valor)
        if guardar.is_enabled() != vale:
            fallas.append(f"{valor or 'vacío'} minutos {'se rechaza' if vale else 'se acepta'} (entre 5 y 60)")
    page.fill('[data-min="CEN 1"]', "13")
    page.locator('[data-min="CEN 1"]').press("Tab")
    page.wait_for_timeout(60)
    if guardar.is_enabled() or not page.locator('[data-min="CEN 1"][aria-invalid]').count():
        fallas.append("quien ya separó puede esperar más que los demás (RF-MKT-20)")
    page.fill('[data-min="CEN 1"]', "3")
    page.uncheck("#igual")
    page.click('[data-mas="MIR 0 1"]')
    if minutos() != {"CEN": [12, 3], "MIR": [17, 3], "SIS": [12, 3]}:
        fallas.append(f"los minutos por tienda no se guardan aparte: {minutos()}")
    page.click("#t-descartar")
    if minutos() != {s: [15, 5] for s in ("CEN", "MIR", "SIS")} or guardar.is_enabled():
        fallas.append("descartar no devuelve los minutos guardados")
    page.reload()
    page.wait_for_load_state("networkidle")


def verificar_flujo_lead(page, vista, fallas):
    """Tomar, responder, devolver al bot y pasar a otro vendedor. Vuelve a la vista inicial."""
    inicio = page.url
    estado = lambda: page.locator("#c-est").inner_text()
    if vista == "lead":
        page.click("#tomar")
        if estado() != "En atención":
            fallas.append("al tomar el lead no queda en atención (RN-35)")
        guarda_con_aviso(page, "Escribe un mensaje.", fallas, "#enviar")
        page.fill("#texto", "Hola <b>Luis</b>, te espero hoy")
        page.click("#enviar")
        if "Hola <b>Luis</b>, te espero hoy" not in page.locator(".m--v").last.inner_text():
            fallas.append("el mensaje enviado no aparece tal cual en la conversación")
        page.click("[data-abre=devolver]")
        page.click("#dlg [data-ok]")
        if estado() != "Con el bot" or page.locator("#texto").count():
            fallas.append("al devolver el lead, el bot no retoma la conversación (RN-32)")
    elif vista == "lead-prioritario":
        page.click("#tomar")
        if estado() != "Separó" or not page.locator("#texto").count():
            fallas.append("al tomar un lead que separó, pierde su estado o no deja responder (RN-35)")
    else:
        page.click("[data-abre=repartir]")
        page.click("#dlg [data-ok]")
        if "Mateo Cruz debe responder" not in page.locator("#turno").inner_text():
            fallas.append("pasar el lead a otro vendedor no cambia quién responde (RF-MKT-10)")
    page.goto(inicio)
    page.wait_for_load_state("networkidle")


def verificar_venta(page, fallas):
    """Venta completa en la caja (CU-01, CU-02, CU-03, CU-09, CU-17): montos, descuentos, cliente, pago, PIN de cada vendedor, sin internet y 5 toques o menos (RNF-12)."""
    if "pos-venta.html" not in page.url:
        return
    vista = parse_qs(urlsplit(page.url).query)["vista"][0]
    cortes = ".screen .bol__t, .screen .fila-b, .screen .opc, .screen .btn, .screen .pega, .screen .medios button, .screen .billes button, .screen .foto, .screen .foto b, .screen .foto small, .screen .esc2, .screen .cuerpo, .screen .dialog, .screen .cta, .screen .cami, .screen .cami ol, .screen .pap__p, .screen .cab, .screen .tot, .screen .monto, .screen h1, .screen .esc2 b"
    fallas += [f"contenido cortado en {c}" for c in page.evaluate(
        """(s) => [...document.querySelectorAll(s)].filter((el) => el.offsetParent && (el.scrollHeight > el.clientHeight + 4 && !el.matches('b, h1, .tot') || el.scrollWidth > el.clientWidth + 1 && el.clientWidth && !el.matches('.cami, .cami ol, .foto')))
        .map((el) => `${el.tagName} ${el.className}: ${el.textContent.trim().slice(0, 40)}`)""", cortes)]
    chicos = page.evaluate("""() => [...document.querySelectorAll('.screen *')].filter((el) => el.getClientRects().length && !el.closest('.sr, svg')
        && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(el).fontSize) < 16).map((el) => el.textContent.trim())""")
    fallas += [f"texto de menos de 16 px: «{t}»" for t in chicos[:5]]
    toques = page.evaluate("""() => [...document.querySelectorAll('.screen button')].filter((el) => el.offsetParent && (el.getBoundingClientRect().height < 44 || el.getBoundingClientRect().width < 44)).map((el) => el.textContent.trim() || el.ariaLabel)""")
    fallas += [f"botón de menos de 44 px: «{t}»" for t in toques]
    fallas += [f"letra que se lee mal: {c}" for c in page.evaluate("""() => {
        const rgb = (c) => (c.match(/[\\d.]+/g) || []).map(Number), luz = (c) => c.slice(0, 3).map((x) => (x /= 255) <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4).reduce((s, x, i) => s + x * [.2126, .7152, .0722][i], 0);
        const fondo = (el) => { for (; el; el = el.parentElement) { const c = rgb(getComputedStyle(el).backgroundColor); if (c.length === 3 || c[3] === 1) return c; } return [255, 255, 255]; };
        return [...document.querySelectorAll('.screen *')].filter((el) => el.getClientRects().length && !el.closest('.sr, svg, :disabled') && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())).map((el) => {
            const s = getComputedStyle(el), a = luz(rgb(s.color)), b = luz(fondo(el)), k = (Math.max(a, b) + .05) / (Math.min(a, b) + .05), px = parseFloat(s.fontSize);
            return k < (px >= 24 || px >= 18.66 && s.fontWeight >= 700 ? 3 : 4.5) ? `«${el.textContent.trim().slice(0, 30)}» ${k.toFixed(1)}` : '';
        }).filter(Boolean); }""")[:5]]
    textos = page.locator(".screen").inner_text()
    if TECNICAS.search(textos) or re.search(r"\b(OSE|padrón|reserva|undefined|NaN|null)\b", textos):
        fallas.append("usa palabras técnicas o un dato sin valor")

    def cuadra(donde):
        if not page.locator("[data-total]").count():
            return 0
        total = round(soles(page.locator("[data-total]").text_content()) * 100)
        lineas = sum(round(soles(x) * 100) for x in page.locator("[data-linea]").all_text_contents())
        igv = round(soles(page.locator("[data-igv]").text_content()) * 100)
        if total != lineas or igv != total - int(total / 1.18 + 0.5):
            fallas.append(f"{donde}: las líneas suman {lineas}, el total es {total} y el IGV {igv} (céntimos)")
        return total

    acc = lambda a: page.click(f'.screen [data-acc="{a}"]')
    h1 = lambda: page.locator(".esc2 h1").inner_text().replace("\u00a0", " ")
    paso = lambda: page.evaluate("[V.paso, V.sub].join()")
    confirma = lambda: page.locator('[data-acc="confirmar"]:enabled').count()

    def teclas(n):
        for d in str(n):
            page.click(f'[data-tecla="{d}"]')

    cuadra(vista)
    camino = page.evaluate("[ORDEN.indexOf(V.paso), [...document.querySelectorAll('.cami li')].map((li) => li.textContent.trim()), [...document.querySelectorAll('.cami li.ahora')].length, PASOS[V.paso][0], document.querySelectorAll('.pap__p').length]")
    va, siguen, ahora, nombre, hechos = camino
    if ahora != 1 or (siguen[0] if siguen else "") != nombre or siguen[-1] != "Entrega" or hechos < va:
        fallas.append(f"la boleta no muestra lo hecho, un solo paso actual y lo que falta: {camino}")
    if page.locator(".esc2 h1").count() > 1:
        fallas.append("hay más de una pregunta en la pantalla")
    if vista == "inicio":                                    # venta típica: 5 toques sin contar el PIN ni el documento
        acc("lee")
        acc("lee-imei")
        page.evaluate("agregar('magsafe')")
        if cuadra("venta típica") != 368800:
            fallas.append("el iPhone con su funda no suma S/ 3 688.00")
        acc("cobrar")                                        # toque 1
        if paso() != "cliente,":
            fallas.append("una boleta de más de S/ 700 no pide el cliente (CU-01)")
        teclas(45871236)
        page.click("[data-medio=efe]")                       # toque 2
        page.locator("[data-da]").nth(2).click()             # toque 3
        if confirma():
            fallas.append("deja confirmar la venta sin vendedor (RN-20)")
        page.click("[data-quien=dramos]")                    # toque 4
        teclas(123456)
        acc("confirmar")                                     # toque 5
        if h1() != "Entrega el vuelto" or soles(page.locator("[data-vuelto]").inner_text()) != 12:
            fallas.append("la venta típica no termina con su vuelto en 5 toques (RNF-12)")
        if "Diego ganó" not in page.locator(".cami").inner_text():
            fallas.append("no avisa al vendedor lo que ganó (RF-REM-14)")
        page.wait_for_function("!document.querySelector('.gano')", timeout=10000)
        acc("nueva")
        page.evaluate("agregar('magsafe')")
        acc("cobrar")
        if paso() != "pago,":
            fallas.append("una boleta de hasta S/ 700 pide el cliente")
    if vista == "imei-otra-tienda" and page.locator("[data-linea]").count():
        fallas.append("agrega un equipo que es de otra tienda")
    if vista == "boleta":
        page.click('.hoja [data-foco="0"]')
        if page.locator("#hoja").is_visible() or page.locator(".empaque").get_attribute("data-producto") != "ip15":
            fallas.append("tocar un producto en la boleta no lo pone delante")
        acc("ver")
        page.click("#hoja [data-acc=cerrar]")
        cerro = page.locator("#hoja").is_hidden()
        acc("ver")
        page.keyboard.press("Escape")
        if not cerro or page.locator("#hoja").is_visible():
            fallas.append("la boleta no se cierra con su botón o con Escape")
    if vista == "buscar":
        page.fill("#q", "iphone")
        page.locator("[data-elige]:enabled").first.click()
        if not paso().endswith("imei"):
            fallas.append("un celular entra a la venta sin escanear su IMEI (CU-01)")
    if vista == "producto-muchos":
        page.locator(".pap__x [data-foco]").first.click()
        if page.locator(".empaque").get_attribute("data-producto") != "cable" or "Y 3 productos más" not in page.locator(".pap").inner_text():
            fallas.append("tocar un producto en el papel no lo pone delante")
    if vista == "producto-cantidad":
        acc("mas")
        if page.locator("[data-cant]").inner_text() != "2" or cuadra("cantidad") != 377700:
            fallas.append("cambiar la cantidad no cambia el total")
    if vista == "descuento":
        page.click("[data-mueve='1']")
        if page.locator(".sigue").inner_text() != "Pedir aprobación" or page.locator("#pct").inner_text() != "6 %":
            fallas.append("pasar del 5 % no pide aprobación (RF-SEC-05)")
        page.locator("#regla").fill("30")
        page.click("[data-mueve='1']")
        if page.locator("#pct").inner_text() != "30 %":
            fallas.append("deja dar más descuento que el máximo del gerente")
        page.click('[data-pct="5"]')
        if soles(page.locator("#queda").inner_text()) != 3419:
            fallas.append("la regla no dice en cuánto queda el producto")
        acc("dar-pct")
        if cuadra("descuento") != 341900 + 8900:
            fallas.append("el 5 % no se aplica al momento con el permiso de la cajera")
        acc("cobrar")
        if paso() != "cliente,":
            fallas.append("después de un descuento no sigue con el cliente")
        sueltos = page.evaluate("PRODUCTOS.flatMap((p) => p.v).filter((v) => v.pub).flatMap((v) => [1, 3, 5, 7, 12, 15, 30].map((n) => conPct({ v, q: 1 }, n))).filter((x) => x % 100).length")
        if sueltos:
            fallas.append(f"{sueltos} descuentos dejan céntimos sueltos (RF-POS-04)")
    if vista == "descuento-supervisor":
        page.keyboard.press("Backspace")
        page.keyboard.type("00")
        if page.evaluate("V.teclas") != "12300":
            fallas.append("el teclado físico no borra ni escribe el PIN")
        page.click('[data-jefe="1"]')
        if h1() != "Raúl, pon tu PIN" or page.evaluate("V.teclas"):
            fallas.append("no se puede elegir a otro supervisor, o hereda lo escrito por el primero")
        teclas("000000")
        if not paso().endswith("supervisor") or "PIN incorrecto" not in page.locator(".pide").inner_text():
            fallas.append("un PIN incorrecto aprueba el descuento")
        teclas(123456)
        if cuadra("descuento aprobado") != 316700 + 8900 or "aprobó Raúl Benavides" not in page.locator(".pega").inner_text():
            fallas.append("el supervisor no puede aprobar el 12 %")
    if vista == "descuento-pin-mal":
        for _ in range(4):
            teclas("000000")
        if "Llama a otro supervisor" not in page.locator(".esc2").inner_text() or cuadra("supervisor sin intentos") != 368800:
            fallas.append("cinco PIN fallidos del supervisor no lo dicen, o dan el descuento")
    if vista == "descuento-gerente":
        if page.locator('[data-jefe="0"]').is_enabled() or h1() != "Raúl, pon tu PIN":
            fallas.append("la jefa de tienda puede aprobar más de su 15 %")
        acc("bajar")
        if h1() != "Patricia, pon tu PIN":
            fallas.append("bajar a 15 % no pasa a la jefa de tienda")
        acc("fotocheck-jefe")
        if cuadra("fotocheck") != 305900 + 8900:
            fallas.append("el fotocheck del supervisor no aprueba el descuento (RF-SEC-06)")
    if vista == "voz":
        acc("deshacer")
        if cuadra("voz") != 368800:
            fallas.append("«Deshacer» no quita lo que se agregó hablando")
    if vista == "borrar-venta":
        page.click("#dlg [data-ok]")
        if cuadra("venta borrada") or h1() != "Escanea el producto":
            fallas.append("borrar la venta no la deja vacía")
    if vista == "cliente":
        if page.locator(".sigue").count():
            fallas.append("deja seguir sin cliente en una boleta de más de S/ 700")
        acc("camara")
        acc("a-cliente")
        if paso() != "cliente,":
            fallas.append("de la cámara no se vuelve a escribir el DNI")
        teclas(45871236)
        if paso() != "pago," or "María Huamán Rojas" not in page.locator(".bol").text_content():
            fallas.append("escribir el DNI de un cliente conocido no lo reconoce")
    if vista == "cliente-camara":
        acc("lee-dni")
        if paso() != "pago," or "María Huamán" not in page.locator(".cami").inner_text():
            fallas.append("la cámara no reconoce al cliente")
    if vista in ("cliente-nuevo", "factura-nueva"):
        tocar_apagado(page, ".sigue", fallas)
        faltan = page.locator(".aviso-campo:visible").all_inner_texts()
        if faltan != (["Escribe el nombre completo."] if vista == "cliente-nuevo" else ["Escribe la razón social.", "Escribe la dirección."]):
            fallas.append(f"al seguir sin nombre no dice qué falta: {faltan}")
        page.fill("[data-campo=n]", "Ana <b>Ríos</b>" if vista == "factura-nueva" else "Ana Ríos")
        if vista == "factura-nueva":
            page.fill("[data-campo=dir]", "Jr. Lampa 100, Lima")
        page.click(".sigue")
        if paso() != "pago," or ("Ana <b>Ríos</b>" if vista == "factura-nueva" else "Ana Ríos") not in page.locator(".bol__c").text_content():
            fallas.append("el cliente nuevo no queda en el comprobante")
    if vista == "factura-ruc-mal":
        if "mal escrito" not in page.locator(".pide").inner_text() or page.locator(".sigue").count():
            fallas.append("acepta un RUC mal escrito (ADR-017)")
        page.click('[data-tecla="b"]')
        teclas(7)
        if paso() != "pago," or "Factura" not in page.locator(".bol__h").text_content():
            fallas.append("un RUC bien escrito no sigue a la factura")
    if vista == "pago-dos-medios":
        page.click("[data-medio=tar]")
        if soles(page.locator(".apar__t").text_content()) != 2688:
            fallas.append("el segundo pago no cobra justo lo que falta")
        acc("entro")
        if paso() != "vendedor," or page.evaluate("recibido()") != 368800:
            fallas.append("dos pagos no completan la venta (RF-POS-05)")
        page.click("[data-paso=productos]")
        if page.locator("#dlg").is_hidden():
            fallas.append("deja cambiar una venta con la tarjeta ya cobrada")
    if vista == "pago-efectivo-otro":
        acc("recibir")
        if h1() != "Faltan S/ 2 688.00":
            fallas.append("recibir menos efectivo no pide el resto (RF-POS-05)")
    if vista == "pago-tarjeta":
        acc("parte")
        teclas(4000)
        tocar_apagado(page, ".sigue", fallas)
        if not page.locator(".monto--mal").count() or page.locator(".monto").inner_text().split("\n")[-1] != "Pon menos que el total":
            fallas.append("deja pagar una parte mayor que el total")
        page.click('[data-tecla="b"]')
        acc("parte-ok")
        acc("entro")
        if h1() != "Faltan S/ 3 288.00":
            fallas.append("pagar una parte con tarjeta no pide el resto")
    if vista == "vendedor-pin-mal":
        for _ in range(4):
            teclas("000000")
        if h1() != "Diego no puede poner su PIN" or confirma():
            fallas.append("cinco PIN fallidos no bloquean al vendedor (RF-SEC-14)")
    if vista == "vendedor-desbloquear":
        teclas("000000")
        if not paso().endswith("soltar"):
            fallas.append("un PIN incorrecto desbloquea al vendedor")
        teclas(123456)
        if h1() != "Marco, pon tu PIN" or confirma():
            fallas.append("el supervisor no desbloquea al vendedor, o su PIN vale por el del vendedor (RF-SEC-14)")
    if vista == "vendedor-listo":
        acc("otro")
        if page.locator("[data-quien=dramos]").count():
            fallas.append("ofrece dos veces al mismo vendedor")
        page.click("[data-quien=aquispe]")
        if confirma():
            fallas.append("deja confirmar mientras falta el PIN del segundo vendedor (RF-SEC-13)")
        teclas(123456)
        if page.locator("[data-parte]").all_inner_texts() != ["50 %", "50 %"]:
            fallas.append("dos vendedores no empiezan a medias")
        acc("ver")
        page.click('.hoja [data-foco="1"]')
        acc("cobrar")
        if paso() != "vendedor," or page.evaluate("V.vend.length") or confirma():
            fallas.append("volver a los productos no pide el PIN otra vez (CU-17)")
    if vista == "vendedor-dos":
        page.locator("#parte").fill("70")
        if page.locator("[data-parte]").all_inner_texts() != ["70 %", "30 %"]:
            fallas.append("el reparto de la comisión no suma 100 %")
    if vista == "vendedor-lead":
        acc("lead-si")
        if not confirma() or page.evaluate("V.lead") != "julia":
            fallas.append("responder por el lead no deja confirmar (RN-34)")
    red = {"sin-internet": "Sin internet, puedes seguir vendiendo", "sin-internet-sin-boletas": "Sin internet", "volvio-internet": "Volvió internet, enviando 5 ventas"}.get(vista, "Sin internet, puedes seguir vendiendo" if vista.startswith("sin-internet") else "En línea")
    if red not in page.locator(".cab").inner_text() or page.locator(".cab--no").count() != vista.startswith("sin-internet"):
        fallas.append("la barra no dice si hay internet (RF-OFF-01)")
    if vista == "sin-internet":                              # la misma venta, sin internet (CU-02)
        page.evaluate("agregar('magsafe')")
        acc("cobrar")
        page.click("[data-medio=qr]")
        acc("entro")
        if confirma():
            fallas.append("sin internet deja confirmar sin vendedor (RN-20)")
        page.click("[data-quien=dramos]")
        teclas(123456)
        acc("confirmar")
        if "Diego ganaría" not in page.locator(".cami").inner_text() or "B901-" not in page.locator("#hoja .bol__h").text_content() or page.locator('[data-acc="enviar"]').count():
            fallas.append("la venta sin internet no usa su serie, promete la comisión o deja enviar el comprobante (CU-02)")
    if vista == "sin-internet-por-enviar":
        if page.locator("#cola .fila-b").count() != 5:
            fallas.append("no muestra las 5 ventas por enviar (RF-OFF-06)")
        page.keyboard.press("Escape")
        if page.locator("#cola").is_visible():
            fallas.append("las ventas por enviar no se cierran con Escape")
    if vista == "sin-internet-pago" and page.locator(".medios small").all_inner_texts() != ["Se revisa después"] * 2:
        fallas.append("sin internet no avisa que Yape y transferencia se revisan después")
    if vista == "sin-internet-sin-boletas" and page.locator(".esc2 button").count():
        fallas.append("deja vender sin boletas disponibles (CU-02, 3a)")
    if vista == "listo":
        acc("correo")
        guarda_con_aviso(page, "Escribe el correo.", fallas)
        page.fill("#destino", "maria")
        guarda_con_aviso(page, "Escribe el correo completo, como ana@ejemplo.pe.", fallas)
        page.fill("#destino", "maria@ejemplo.pe")
        page.click("#dlg [data-ok]")
        if "maria@ejemplo.pe" not in page.locator(".esc2").inner_text():
            fallas.append("no dice a dónde se envió el comprobante")
    page.goto(page.url)
    page.wait_for_load_state("networkidle")


def verificar_marcar(page, fallas):
    """RF-ASI-02 y 03, JOR-06: tres pasos, entrada y salida solas, su propio límite de PIN y sin internet no se pierde nada."""
    if not re.search(r"/(pos|app)-marcar\.html", page.url):
        return
    vista = page.locator(".screen").get_attribute("data-vista")

    def espera(condicion, mensaje):
        if not condicion:
            fallas.append(f"marcar: {mensaje}")

    def texto(sel=".mc"):
        return page.locator(sel).inner_text().replace("\u00a0", " ")

    def paso():
        return page.locator(".screen").get_attribute("data-paso")

    def acc(a):
        page.click(f"[data-acc='{a}']")

    espera(page.locator(".btn--pri:visible").count() <= 1, "hay más de un botón principal")
    espera(page.locator("button:disabled").count() == 0, "hay un botón apagado")
    espera(not re.search(r"\b(tablet|dispositivo maestro|marcación|tardanza)\b", texto(), re.I), "usa palabras que no son de la tienda")
    espera("S/" not in texto(), "muestra soles (RNF-20)")
    chicos = page.evaluate("() => [...document.querySelectorAll('.screen button, .screen a.btn')].filter(e => { const r = e.getBoundingClientRect(); return r.width < 48 || r.height < 48; }).map(e => e.textContent.trim() || e.ariaLabel)")
    espera(not chicos, f"botones chicos para el dedo: {chicos}")
    tapado = page.evaluate("() => { const xs = [...document.querySelectorAll('.gente .foto, .acts .btn, .tecl button')].map(e => e.getBoundingClientRect()); return xs.some((a, i) => xs.slice(i + 1).some(b => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1)); }")
    espera(not tapado, "hay fotos o botones montados")
    if vista == "inicio":
        # de principio a fin: dos toques y el PIN; la primera marca es la entrada
        acc("quien")
        page.click("[data-yo='dramos']")
        page.keyboard.type("123456")
        espera(paso() == "listo" and "Hola, Diego" in texto() and "8:58" in texto("strong"), "no marca con dos toques y el PIN")
        espera("Entrada" in texto(".fin__q") and "Tu salida es a las 18:00" in texto(), "la primera marca no es la entrada")
        acc("inicio")
        acc("quien")
        espera("Ya entró" in texto("[data-yo='dramos']"), "la lista no dice que ya entró")
        # otra vez al minuto: no crea otra marca ni la vuelve salida
        page.click("[data-yo='dramos']")
        for n in "123456":
            page.click(f"[data-tecla='{n}']")
        espera("ya marcaste" in texto() and "Entrada" in texto(".fin__q"), "marcar dos veces seguidas la vuelve salida")
        espera(page.locator(".fin__c--va").count() == 1, "no se cierra sola")
        page.wait_for_function("document.querySelector('.screen').dataset.paso === 'inicio'", timeout=8000)
    elif vista == "quien":
        espera(page.locator("[data-yo]").count() == 5, "faltan personas de hoy")
        espera(not re.search(r"\d:\d\d", texto(".gente")), "la lista muestra a todos la hora de los demás")
        acc("otros")
        espera("Hoy descansa" in texto("[data-yo='ktorres']") and "Hoy en Miraflores" in texto("[data-yo='rsalazar']"), "no deja marcar a quien hoy no le toca aquí")
        page.click("[data-yo='rsalazar']")
        page.keyboard.type("123456")
        espera("te tocaba Miraflores" in texto(), "no dice que le tocaba otra tienda")
    elif vista == "fotocheck":
        acc("leyo")
        espera(paso() == "pin" and "Diego, pon tu PIN" in texto(), "el fotocheck marca sin PIN")
    elif vista == "fotocheck-no":
        espera("no es de esta tienda" in texto("[role='alert']"), "no dice por qué no lee el fotocheck")
        acc("quien")
        espera(paso() == "quien", "no deja buscar la foto")
    elif vista == "pin":
        espera(page.locator(".ptos .on").count() == 4 and "1234" not in texto(".solo"), "muestra el PIN")
        page.click("[data-tecla='b']")
        espera(page.locator(".ptos .on").count() == 3, "no borra")
    elif vista == "pin-mal":
        for quedan in ("3 intentos", "2 intentos", "1 intento"):
            page.keyboard.type("000000")
            espera(quedan in texto("[role='alert']"), f"no dice que quedan {quedan}")
        page.keyboard.type("000000")
        espera(paso() == "no" and "sí puedes vender" in texto() and "Patricia que anote tu entrada" in texto(), "a los 5 fallos no bloquea solo marcar")
        acc("inicio")
        acc("quien")
        espera("Ya entró" not in texto("[data-yo='dramos']"), "marca aunque el PIN esté mal")
    elif vista == "sin-pin":
        espera("todavía no tienes PIN" in texto() and page.locator("[data-tecla]").count() == 0, "pide un PIN a quien no tiene")
    elif vista == "entrada-tarde":
        espera("12 minutos después de tu hora" in texto(), "cuenta mal los minutos")
    elif vista == "pregunta":
        # tres horas antes de su salida: no se marca sin preguntar
        espera("¿ya te vas?" in texto() and "El refrigerio no se marca" in texto(), "marca la salida al ir a almorzar")
        acc("inicio")
        acc("quien")
        espera("Ya entró" in texto("[data-yo='dramos']"), "«Todavía no» marcó la salida")
        page.click("[data-yo='dramos']")
        page.keyboard.type("123456")
        acc("salgo")
        espera("Salida" in texto(".fin__q") and "13:05" in texto("strong"), "no marca la salida cuando la confirma")
    elif vista == "salida":
        espera("8 horas y 6 minutos" in texto() and page.locator(".fin--sale").count() == 1, "suma mal el día o no cambia de color")
        espera("de 9:00 a 18:00" in page.locator(".yo").get_attribute("aria-label"), "el reloj no se puede leer sin verlo")
    elif vista == "salida-de-mas":
        espera("40 minutos después" in texto() and "Patricia lo revisará" in texto(), "no dice quién revisa el tiempo de más")
    elif vista == "sin-internet":
        page.click("[data-yo='lvargas']")
        page.keyboard.type("123456")
        espera("Se envía sola cuando vuelva internet" in texto(), "sin internet no deja marcar o no lo dice")
    elif vista == "sin-internet-tope":
        espera(page.locator("[data-yo]").count() == 0 and "Lo que ya marcaron está guardado" in texto(), "pasadas las 72 horas sigue marcando")
        acc("red")
        espera(page.locator("[data-yo]").count() == 5, "no vuelve a marcar cuando hay internet")
    page.goto(page.url)
    page.wait_for_load_state("networkidle")


def verificar_menu_app(page, fallas):
    """El menú de la app: todos los módulos entran en el ancho del celular y «Asistencia» está en las pantallas de quien marca (RF-ASI-09)."""
    menu = page.locator(".screen nav.menu[aria-label='Módulos']")
    if menu.count() == 0:
        return
    r = menu.evaluate("""(m) => { const c = m.getBoundingClientRect(), xs = [...m.children].map((e) => e.getBoundingClientRect());
        return { chicos: xs.filter((x) => x.width < 48 || x.height < 48).length, fuera: xs.some((x) => x.left < c.left - .5 || x.right > c.right + .5), encima: xs.some((x, i) => i && x.left < xs[i - 1].right - .5) }; }""")
    if r["chicos"] or r["fuera"] or r["encima"]:
        fallas.append(f"menú de la app: no entra bien en el ancho {r}")
    # La gerencia no marca: su menú de reportes no la lleva
    if "app-proyecciones.html" not in page.url and menu.locator("a[href='app-mi-asistencia.html']").count() != 1:
        fallas.append("menú de la app: falta «Asistencia»")


def verificar_mi_asistencia(page, fallas):
    """RF-ASI-09: cada quien ve solo lo suyo, en minutos y sin soles, con las mismas cuentas que la web, y no puede cambiar nada."""
    if "app-mi-asistencia.html" not in page.url:
        return
    vista = page.locator(".screen").get_attribute("data-vista")

    def espera(condicion, mensaje):
        if not condicion:
            fallas.append(f"mi asistencia: {mensaje}")

    def texto(sel=".app"):
        return page.locator(sel).first.inner_text().replace("\u00a0", " ")

    def dia(f):
        page.click(f".cal [data-abre='{f}']")
        return texto(".dialog")

    todo = texto(".screen")
    espera("S/" not in todo, "muestra soles (RNF-20)")
    espera(not re.search(r"\b(tablet|dispositivo maestro|marcación|tardanza|undefined|null|NaN)\b", todo, re.I), "usa palabras que no son de la tienda")
    espera(page.locator(".screen button:disabled").count() == 0, "hay un botón apagado")
    espera(page.locator(".screen input, .screen textarea").count() == 0, "deja cambiar algo: es solo para mirar")
    chicos = page.evaluate("() => [...document.querySelectorAll('.screen button, .screen a, .screen select')].filter(e => { const r = e.getBoundingClientRect(); return r.width < 48 || r.height < 48; }).map(e => e.textContent.trim() || e.ariaLabel)")
    espera(not chicos, f"botones chicos para el dedo: {chicos}")
    sin_nombre = page.evaluate("() => [...document.querySelectorAll('.cal button')].filter(e => !/: .+/.test(e.ariaLabel)).length")
    espera(sin_nombre == 0, "hay días que no se entienden sin ver el color")
    if vista.startswith("dia-") or vista == "jefa":
        caja = page.locator(".dialog").bounding_box()
        espera(caja["y"] >= 40 and page.locator(".dialog").evaluate("e => e.scrollHeight <= e.clientHeight + 1"), "la ventana del día no entra en la pantalla")
        espera(page.evaluate("document.activeElement.id") == "dia-t", "el lector de pantalla no va a la ventana")
    if vista == "hoy":
        espera("Hoy entraste a las" in texto(".hoy") and "8:58" in texto(".hoy") and "Sales a las 18:00" in texto(".hoy"), "no dice si su marca de hoy quedó")
        espera(page.locator(".cal button").count() == 28, "no están todos los días del mes")
        espera("20" in page.locator(".dias li").first.inner_text(), "lo que se está revisando no va primero")
        espera("Vacaciones" in texto(".dias >> nth=1") and "Del 15 al 29 de marzo" in texto(".dias >> nth=1"), "no dice sus vacaciones que vienen")
        espera("11 minutos tarde" in texto(".van") and "Sin faltas" in texto(".van"), "cuenta mal el mes")
        ultima, cuerpo = page.locator(".dias li").last, page.locator(".cuerpo")
        ultima.scroll_into_view_if_needed()
        a, b = ultima.bounding_box(), cuerpo.bounding_box()
        espera(a["y"] + a["height"] <= b["y"] + b["height"] + 1, "no se llega al final deslizando")
        espera("Llegaste a tu hora" in dia("2027-02-18"), "un día normal no lo dice")
        page.keyboard.press("Escape")
        espera(page.locator("#dlg").is_hidden() and page.evaluate("document.activeElement.dataset.abre") == "2027-02-18", "Escape no cierra o pierde el lugar")
        page.locator(".dias button").first.press("Enter")
        espera("17:48" in texto(".dialog") and "avísale a Patricia" in texto(".dialog"), "no recuerda su última venta ni a quién avisar")
        page.mouse.click(200, 60)
        espera(page.locator("#dlg").is_hidden(), "tocar fuera no cierra")
        page.select_option("#mes", "2027-01")
        espera("Enero ya se pagó" in texto() and page.locator(".cal button").count() == 31, "no cambia de mes")
        # Las mismas cuentas que la web: la casilla de cada persona y cada día de febrero
        cuentas = """(app) => { const lee = DIAS.lector(EL_DIA, RELOJ.h('16:20')); return Object.keys(HORARIO).map((u) => { const c = COLABORADORES.find((x) => x.id === u); return [u, Array.from({ length: 28 }, (_, i) => DIAS.tipo(lee(c, `2027-02-${String(i + 1).padStart(2, '0')}`)))]; }); }"""
        mios = {u: ks for u, ks in page.evaluate(cuentas)}
        otra = page.context.browser.new_page()
        otra.goto(page.url.split("/app/")[0] + "/web/web-asistencia.html?vista=recursos-humanos-mes")
        otra.wait_for_load_state("networkidle")
        en_web = otra.evaluate("() => Object.fromEntries([...document.querySelectorAll('.mes tbody tr:not(.mes__s)')].map((tr) => [tr.querySelector('th').textContent.trim(), [...tr.querySelectorAll('.ca')].map((x) => x.className.match(/ca--(\\w+)/)[1])]))")
        nombres = page.evaluate("Object.fromEntries(COLABORADORES.map((c) => [c.id, c.n.split(' ')[0]]))")
        espera(len(en_web) == len(mios) and all(en_web.get(nombres[u]) == ks for u, ks in mios.items()), "no muestra lo mismo que la web")
        otra.close()
    elif vista == "hoy-antes":
        espera("Hoy entras a las" in texto(".hoy") and "9:00" in texto(".hoy"), "antes de entrar no dice su horario")
    elif vista == "hoy-tarde":
        espera("14 minutos tarde" in texto(".hoy").lower(), "no dice sus minutos de hoy")
    elif vista == "hoy-sin-marca":
        espera("Todavía no marcas" in texto(".hoy") and "16:00" in texto(".hoy"), "no avisa que falta marcar")
    elif vista == "hoy-equipo-sin-internet":
        espera("llegará sola" in texto(".hoy") and "Todavía no marcas" not in texto(".hoy"), "culpa a la persona cuando el equipo está sin internet")
    elif vista == "hoy-salio":
        espera("18:03" in texto(".hoy") and page.locator(".hoy--sale").count() == 1, "no muestra su salida")
    elif vista == "hoy-descansa":
        espera("Hoy descansas" in texto(".hoy") and "Vuelves mañana a las 10:00" in texto(".hoy"), "no dice cuándo vuelve")
    elif vista == "hoy-vacaciones":
        espera("Estás de vacaciones" in texto(".hoy") and "30 de marzo" in texto(".hoy") and page.locator(".cal .dd--vacaciones").count() == 15, "no muestra sus vacaciones")
        espera(page.locator(".dias li").count() == 1, "repite las vacaciones cada día")
    elif vista == "todo-bien":
        espera("siempre a tu hora" in texto(".bien"), "un mes sin nada distinto queda vacío")
    elif vista == "dia-tarde":
        espera("Llegaste 11 minutos tarde" in texto(".dialog") and "9:11" in texto(".dialog"), "cuenta mal la tardanza")
    elif vista == "dia-perdonado":
        espera("9:18" in texto(".dialog") and "18 minutos tarde" in texto(".dialog") and "10 minutos" in texto(".dialog") and "8 minutos" in texto(".dialog").split("Cuentan")[1], "no se ve lo que marcó, lo perdonado y lo que cuenta (RF-ASI-11)")
        espera("Rosa" in texto(".dialog") and "«Paro de transporte»" in texto(".dialog"), "no dice quién perdonó ni por qué")
        espera("8 minutos tarde, sin los 10 que te perdonaron" in texto(".van"), "el mes no resta lo perdonado")
    elif vista == "dia-perdonado-todo":
        espera("Ninguno" in texto(".dialog") and "pago siguiente" in texto(".dialog"), "no dice que no cuenta o que el mes ya se pagó")
    elif vista == "dia-corregido":
        espera("No la marcaste" in texto(".dialog") and "La puso Patricia el 4 de febrero" in texto(".dialog") and "«Se olvidó»" in texto(".dialog"), "no dice quién corrigió, cuándo y por qué (RF-ASI-06)")
        espera(page.locator(".cal [data-abre='2027-02-03'] .dd__c").count() == 1, "el día corregido se ve igual que los demás")
    elif vista == "dia-extra-espera":
        espera("Patricia dirá si son horas extra" in texto(".dias") and "Todavía no cuenta" in texto(".dialog"), "da por hecho el tiempo de más")
        espera("1 hora extra" in texto(".van") and "45" not in texto(".van"), "suma horas que nadie aprobó")
    elif vista == "dia-extra-no":
        espera("No cuentan" in texto(".dialog") and "«Se quedó por su cuenta»" in texto(".dialog"), "no dice por qué no cuentan (RF-ASI-08)")
    elif vista == "dia-falta":
        espera("Cuenta como falta" in texto(".dias") and "1 falta" in texto(".van"), "no cuenta la falta")
    elif vista == "dia-falta-perdonada":
        espera("Te perdonaron la falta" in texto(".dias") and "Sin faltas" in texto(".van"), "la falta perdonada sigue contando")
    elif vista == "dia-permiso-sin-pago":
        espera("Permiso sin pago" in texto(".dialog") and "No se te paga" in texto(".dialog"), "no dice que no se paga")
    elif vista == "dia-medico":
        espera("Descanso médico" in texto(".dialog") and "Motivo" not in texto(".dialog"), "muestra un motivo en un descanso médico (Ley 29733)")
        espera("Se te paga" in texto(".dialog"), "no dice que se paga")
    elif vista == "jefa":
        espera("avísale a recursos humanos" in texto(".dialog") and "Patricia" not in texto(".dialog"), "los días de la jefa los revisaría ella misma")
    elif vista == "sin-internet":
        espera("Así estaba hoy a las 13:20" in texto("[role=status]") and page.locator(".cal").count() == 1, "sin internet no muestra lo último guardado")
    elif vista == "error":
        page.click("[data-reintentar]")
        espera(page.locator(".cal").count() == 1, "volver a intentar no carga")
    page.goto(page.url)
    page.wait_for_load_state("networkidle")


def nombre_captura(archivo: str) -> str:
    """web-campanas.html?vista=detalle → web-campanas--detalle.png"""
    base, _, consulta = archivo.partition("?")
    nombre = base.removesuffix(".html")
    return f"{nombre}--{consulta.split('=', 1)[-1]}.png" if consulta else f"{nombre}.png"


def _de_vista(page, fallas):
    vista = page.locator(".screen").get_attribute("data-vista")

    def espera(si, frase):
        if not si:
            fallas.append(f"{vista}: {frase}")
    return vista, espera


def _texto(page, sel):
    return page.locator(sel).first.inner_text().replace("\u00a0", " ")


def verificar_adelantos(page, fallas):
    """RF-REM-17: autorización firmada, quién aprueba, cómo se entrega, cuotas y tope."""
    if "web-adelantos.html" not in page.url:
        return
    vista, espera = _de_vista(page, fallas)
    rojo = lambda: _campos_en_rojo(page)
    apagado = lambda: page.locator("#dlg [data-ok][aria-disabled=true], #dlg [data-sigue][aria-disabled=true]").count() == 1
    # Regla 8 de docs/04: apagado hasta completar, sin rojo hasta que lo toquen
    if vista in ("nuevo", "nuevo-buscar", "nuevo-firma", "no-aprobar", "anular", "entregar"):
        espera(apagado() and rojo() == [], "el botón no espera apagado o marca en rojo antes de tiempo")
    if vista in ("nuevo-cuanto", "entregar-caja"):
        page.wait_for_timeout(50)
        espera(not apagado(), "todo está completo y el botón sigue apagado")
    if vista == "nuevo":
        page.check("#dlg [name=n-q][value=ktorres]", force=True)
        page.wait_for_timeout(50)
        espera(not apagado() and rojo() == [], "elegir a la persona no enciende el botón")
        page.click("[data-sigue]")
        page.fill("#n-monto", "abc")
        page.check("#dlg [name=n-cuotas][value='2']", force=True)
        page.wait_for_timeout(120)
        espera(apagado() and rojo() == ["n-monto"], "un monto mal escrito no sale en rojo al dejarlo")
        page.fill("#n-monto", "300")
        page.wait_for_timeout(50)
        espera(not apagado() and rojo() == [], "corregir el monto no enciende el botón")
    if vista == "entregar":
        page.fill("#e-op", "00429107")
        page.wait_for_timeout(50)
        espera(not apagado(), "el número de operación no enciende el botón")
    if vista == "anular":
        page.check("#dlg [name=an-mot][value=Otro]", force=True)
        page.wait_for_timeout(50)
        espera(apagado() and rojo() == [], "«Otro» sin escribir enciende el botón")
        page.fill("#an-mot-otro", "Cambió de idea")
        page.wait_for_timeout(50)
        espera(not apagado(), "el motivo escrito no enciende el botón")
    if vista == "adelantos":
        espera(page.locator("[data-si], [data-no]").count() == 0, "recursos humanos aprueba lo que registró (RN-26)")
        espera(page.evaluate("ADELANTOS.filter((a) => a.est === 'descuenta').every((a) => { const c = CUOTAS['2027-07'][a.q]; return c.total === a.monto && c.de === a.n && c.monto === talonario(a).find((x) => x.e === 'va').monto; })"), "las cuotas no son las que descuenta Sueldos")
        espera(page.evaluate("[[100000, 3], [10, 3], [45000, 6]].every(([m, n]) => partir(m, n).reduce((s, x) => s + x, 0) === m)"), "las cuotas no suman el adelanto")
        espera(soles(_texto(page, ".ad-cab b")) == 850, "lo que falta devolver no suma")
        page.focus("[data-a=a4]")
        page.keyboard.press("Enter")
        espera(_texto(page, ".su-yo h2") == "Pedro Huamán", "la fila no se abre con el teclado")
        page.click("[data-nuevo]")
        page.keyboard.press("Escape")
        espera(page.locator("#dlg").is_hidden() and page.evaluate("document.activeElement.hasAttribute('data-nuevo')"), "Escape no cierra o pierde el foco")
    if vista == "no-entro-toda":
        espera(page.evaluate("(() => { const a = ADELANTOS.find((x) => x.id === 'a4'), xs = talonario(a), q = pagoDe(PAGOS.find((x) => x.id === a.q), '2027-07'); return xs[0].monto === q.cuota && q.cuota <= q.bruto / 2 && q.cuota < 20000 && xs.reduce((s, x) => s + x.monto, 0) === a.monto; })()"), "la cuota pasa de la mitad o se pierde lo que no entró")
    if vista == "nuevo-quien-falta":
        espera(rojo() == ["n-q"], "deja seguir sin decir para quién")
    if vista == "nuevo-cuanto-falta":
        espera(rojo() == ["n-monto", "n-cuotas"], "no marca el monto y las cuotas que faltan (RNF-29)")
    if vista == "nuevo-pasa-el-tope":
        espera(rojo() == ["n-cuotas"], "deja una cuota mayor que el tope")
        page.check("#dlg [name=n-cuotas][value='3']", force=True)
        espera(rojo() == [], "tres cuotas de S/ 500 sí entran y sigue en rojo")
        page.click("[data-sigue]")
        espera("paso 3" in _texto(page, ".ad-paso"), "no pasa al paso 3")
    if vista == "nuevo-firma-falta":
        espera(rojo() == ["n-foto"], "deja guardar sin la autorización firmada")
        espera(page.evaluate("document.activeElement.hasAttribute('data-foto')"), "el cursor no va a la foto que falta")
        page.click("[data-foto]")
        page.click("[data-sigue]")
        espera(page.locator("#dlg").is_hidden() and "Kevin Torres" in _texto(page, ".su-yo") and "Por aprobar" in _texto(page, ".ad-lista"), "no queda por aprobar")
    if vista == "gerente":
        espera(page.locator("[data-nuevo], [data-anular], [data-entregar]").count() == 0, "el gerente registra o entrega")
        page.click("[data-si]")
        espera("Aprobado" in _texto(page, ".hecho") and page.locator("[data-entregar]").count() == 0, "aprobar no lo pasa a por entregar")
        page.click("[data-deshacer]")
        espera(page.locator("[data-si]").count() == 1, "deshacer no lo regresa")
    if vista == "no-aprobar-falta":
        espera(rojo() == ["no-mot"], "deja no aprobar sin motivo")
    if vista == "entregar-falta":
        espera(rojo() == ["e-op"], "deja entregar sin el número de operación")
    if vista == "mandado-a-caja":
        espera("Centro" in _texto(page, ".hecho") and page.evaluate("ADELANTOS.find((a) => a.id === 'a2').est === 'caja' && debeDe(ADELANTOS.find((a) => a.id === 'a2')) === 0"), "se descuenta antes de que lo reciba")
        page.click("[data-sacar]")
        espera(page.locator("[data-entregar]").count() == 1, "no se puede quitar de la caja")
    if vista == "entregado":
        espera("00429107" in _texto(page, ".ad-pasos") and page.locator("[data-anular]").count() == 0, "no guarda la operación o se anula ya entregado")
    if vista == "contador":
        espera(page.locator("[data-nuevo], [data-anular], [data-entregar], [data-si]").count() == 0, "quien solo mira puede cambiar")


def verificar_quincena(page, fallas):
    """H-23: apagada mientras nadie la encienda, cada persona puede no recibirla y a fin de mes se resta solo lo pagado."""
    if "web-sueldos" not in page.url:
        return
    vista, espera = _de_vista(page, fallas)
    if vista == "mes-siguiente":
        espera("recién empieza" in _texto(page, "#main") and page.evaluate("reglaAsi('2027-08').quincena === 0"), "la quincena viene encendida")
    if vista == "quincena" and "reglas" not in page.url:
        antes = soles(_texto(page, ".su-suma b"))
        espera(page.locator("[data-q=aquispe]").count() == 0, "da quincena a quien gana solo comisión")
        page.uncheck("[data-q=dramos]")
        espera(antes - soles(_texto(page, ".su-suma b")) == 480, "apagar a una persona no baja el total")
        page.click("[data-pagarq]")
        espera(page.locator("[data-q], [data-pagarq]").count() == 0 and page.evaluate("QUINCENAS['2027-08'].dramos === 0 && QUINCENAS['2027-08'].phuaman === 60000"), "se paga dos veces o a quien no la quiso")
        page.click("[data-deshacer]")
        espera(page.locator("[data-pagarq]").count() == 1, "deshacer no la regresa")
    if vista == "con-quincena":
        espera(soles(_texto(page, ".su-total b")) == 667.60 and page.evaluate("pagosDe('2027-07').every((q) => q.pago >= 0) && pagoDe(PAGOS.find((q) => q.id === 'phuaman'), '2027-07').bruto === 146760"), "no resta la quincena, o cambia lo que ganó")
        espera(page.evaluate("pagoDe(PAGOS.find((q) => q.id === 'raguilar'), '2027-07').quincena === 0"), "da quincena a quien entró después del 15")
    if vista == "quincena-falta":
        espera(_campos_en_rojo(page) == ["pct"], "deja encenderla sin decir cuánto")
    if vista == "quincena-guardada":
        espera(page.evaluate("reglaAsi('2027-07').quincena === 0 && reglaAsi('2027-08').quincena === 40"), "cambia un mes anterior")


def verificar_adelanto_caja(page, fallas):
    """H-22: firma quien recibe, sale una sola vez y no con menos dinero, sin internet o a uno mismo."""
    if "pos-caja.html" not in page.url:
        return
    vista, espera = _de_vista(page, fallas)
    if vista == "mi-caja":
        espera(page.locator(".adel").count() == 0, "ofrece un adelanto que no hay")
    if vista == "adelanto":
        page.click(".adel")
        for _ in range(6):
            page.keyboard.press("0")
        espera("PIN incorrecto" in _texto(page, ".pide"), "acepta un PIN malo")
        for n in "123456":
            page.keyboard.press(n)
        espera("Entrega S/ 300.00 a Diego" in _texto(page, ".hecho") and page.locator(".adel").count() == 0, "no se entrega o se puede entregar otra vez")
        espera("Salió S/ 300.00" in _texto(page, ".hoy"), "no queda en los movimientos de la caja")
        page.click("[data-acc=cerrar]")
        page.click("[data-foco='20000']")
        for _ in "11":
            page.keyboard.press("1")
        page.click(".sigue")
        espera("salieron S/ 340.00" in _texto(page, ".pagos"), "el cierre no cuenta lo entregado")
    if vista in ("adelanto-no-alcanza", "adelanto-es-mio", "adelanto-sin-internet"):
        page.click("[data-acc=cerrar-dlg]")
        page.click(".adel")
        espera(page.locator(".dialog .ptos").count() == 0 and page.locator(".dialog").count() == 1, "deja entregarlo")


def main() -> int:
    sys.stdout.reconfigure(encoding="utf-8")
    mal_ubicados = fuera_de_lugar()
    if mal_ubicados:
        print("Prototipos fuera de su carpeta (ver prototipos-v2/README.md):")
        for f in mal_ubicados:
            print(f"    - {f}")
        return 1
    CAPTURAS.mkdir(parents=True, exist_ok=True)
    servidor = None
    base_url = os.environ.get("BASE_URL", "").rstrip("/")
    if not base_url:
        servidor, base_url = levantar_servidor()
    resultados = {}
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        for archivo, (ancho, alto) in PANTALLAS.items():
            fallas = []
            page = browser.new_page(viewport={"width": ancho, "height": alto})
            errores_consola = []
            page.on("console", lambda m: m.type == "error" and errores_consola.append(m.text))
            page.on("pageerror", lambda e: errores_consola.append(str(e)))
            recursos_fallidos = []
            page.on(
                "requestfailed",
                lambda r: not any(h in r.url for h in EXTERNOS_TOLERADOS) and recursos_fallidos.append(r.url),
            )
            page.on(
                "response",
                lambda r: r.status >= 400 and not any(h in r.url for h in EXTERNOS_TOLERADOS)
                and recursos_fallidos.append(f"{r.status} {r.url}"),
            )

            page.goto(f"{base_url}/{carpeta(archivo)}/{archivo}")
            try:
                page.wait_for_load_state("networkidle", timeout=15000)
            except Exception:
                pass  # sin internet las fuentes pueden no terminar; se sigue con lo cargado

            caja = page.locator(".screen").bounding_box()
            if not caja or (round(caja["width"]), round(caja["height"])) != (ancho, alto):
                fallas.append(f"tamaño de pantalla {caja and (round(caja['width']), round(caja['height']))}, se espera {ancho}x{alto}")

            fallas += [f"error de consola: {e}" for e in errores_consola if "mcp.figma.com" not in e]
            fallas += [f"recurso no cargó: {u}" for u in recursos_fallidos]
            fallas += [f"se sale de la pantalla: {d}" for d in page.evaluate(JS_DESBORDES)]
            fallas += [f"texto recortado: «{t}»" for t in page.evaluate(JS_TEXTO_RECORTADO)]
            fallas += [f"texto en mayúsculas forzadas: «{t}»" for t in page.evaluate(JS_MAYUSCULAS)]

            texto = page.locator(".screen").inner_text()
            for signo, motivo in PROHIBIDOS.items():
                if signo in texto:
                    fallas.append(f"usa «{signo}» ({motivo})")

            verificar_regla(page, fallas)
            verificar_garantia_app(page, fallas)
            verificar_garantias_web(page, fallas)
            verificar_servicio_web(page, fallas)
            verificar_compras(page, fallas)
            verificar_caja(page, fallas)
            verificar_devolucion(page, fallas)
            verificar_separacion(page, fallas)
            verificar_reparacion(page, fallas)
            verificar_por_revisar(page, fallas)
            verificar_marcar(page, fallas)
            verificar_menu_app(page, fallas)
            verificar_mi_asistencia(page, fallas)
            verificar_personal(page, fallas)
            verificar_panel_marketing(page, fallas)
            verificar_contactos(page, fallas)
            verificar_inventario(page, fallas)
            verificar_comisiones_web(page, fallas)
            verificar_app_comisiones(page, fallas)
            verificar_finanzas(page, fallas)
            verificar_sueldos(page, fallas)
            verificar_reglas_asistencia(page, fallas)
            verificar_adelantos(page, fallas)
            verificar_quincena(page, fallas)
            verificar_adelanto_caja(page, fallas)
            verificar_reportes(page, fallas)
            verificar_app_reportes(page, fallas)
            verificar_auditoria(page, fallas)
            verificar_tiendas(page, fallas)
            verificar_asistencia(page, fallas)
            verificar_horarios(page, fallas)
            verificar_formas_de_marcar(page, fallas)
            verificar_marcas_reloj(page, fallas)
            verificar_comision(page, fallas)
            verificar_campanas(page, fallas)
            verificar_stock(page, fallas)
            verificar_acceso(page, fallas)
            verificar_catalogo(page, fallas)
            verificar_leads(page, fallas)
            verificar_app_leads(page, fallas)
            verificar_venta(page, fallas)
            verificar_enlaces(page, fallas)

            page.locator(".screen").screenshot(path=str(CAPTURAS / nombre_captura(archivo)))
            verificar_campos_en_rojo(page, fallas)
            verificar_reglas_campos(page, fallas)
            verificar_boton_apagado(page, fallas)
            verificar_se_enciende(page, fallas)
            verificar_recorridos(page, fallas)
            page.close()
            resultados[archivo] = fallas
        browser.close()
    if servidor:
        servidor.shutdown()

    total_fallas = 0
    for archivo, fallas in resultados.items():
        estado = "OK" if not fallas else f"{len(fallas)} falla(s)"
        print(f"{archivo:46} {estado}")
        for f in fallas:
            print(f"    - {f}")
        total_fallas += len(fallas)
    print(f"\nCapturas en {CAPTURAS}")
    return 1 if total_fallas else 0


if __name__ == "__main__":
    sys.exit(main())
