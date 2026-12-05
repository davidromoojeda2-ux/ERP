# Índice de la especificación (generado)

> Generado por `python tools/docs/generar_indice.py`. No lo edites a mano.
> Compruébalo con `--check` antes de cerrar una historia que toque `docs/`.

## Cómo usarlo (agentes)

No leas este índice completo ni los documentos completos:

1. **Un ID conocido** (RF, RNF, CU, RN): `Grep "| RF-SEC-13 |" docs/indice-spec.md` → te da la línea; luego `Read` del documento con `offset` = esa línea y `limit` ≈ 5 (o el rango del CU en el mapa de secciones).
2. **Un tema** (módulo, sección del diseño): lee solo el *Mapa de secciones* (hasta el título «IDs definidos», unas 150 líneas) y después `Read` con el rango de líneas de la sección.
3. Si la línea no coincide con lo que esperas, el índice está viejo: ejecuta `python tools/docs/generar_indice.py` y repite.
4. Lee un documento completo solo para auditar su coherencia (`revisar-consistencia`).

## Mapa de secciones

### `docs/01-especificacion-tecnica.md` (687 líneas)

| Líneas | Sección |
|---|---|
| 12–75 | 1. Introducción |
| 14–16 |   1.1 Propósito |
| 17–19 |   1.2 Alcance |
| 20–31 |   1.3 Decisiones fijadas por el negocio |
| 32–75 |   1.4 Glosario |
| 76–103 | 2. Descripción general |
| 78–95 |   2.1 Actores |
| 96–103 |   2.2 Supuestos y restricciones |
| 104–325 | 3. Requisitos funcionales |
| 108–131 |   3.1 Identidad, seguridad y auditoría (SEC) |
| 132–144 |   3.2 Catálogo y precios (CAT) |
| 145–158 |   3.3 Inventario (INV) |
| 159–170 |   3.4 Compras y recepción (PUR) |
| 171–186 |   3.5 Clientes, ventas y POS (POS) |
| 187–202 |   3.6 Garantías (WAR) — seguimiento de plazos |
| 203–213 |   3.7 Servicio técnico (SRV) |
| 214–227 |   3.8 Resiliencia ante desconexión (OFF) |
| 228–242 |   3.9 Comandos de voz en el POS (VOZ) |
| 243–253 |   3.10 Finanzas, reportes y proyecciones (FIN/REP) |
| 254–281 |   3.11 Personal y remuneraciones (REM) |
| 282–313 |   3.12 Marketing y leads por canal con bots de IA (MKT) — str… |
| 314–325 |   3.13 Fases posteriores (resumen) |
| 326–360 | 4. Requisitos no funcionales |
| 361–527 | 5. Casos de uso |
| 365–374 |   CU-01 Vender en el POS (en línea) |
| 375–384 |   CU-02 Vender en modo contingencia |
| 385–392 |   CU-03 Venta por comandos de voz |
| 393–395 |   CU-04 Recibir mercadería con series |
| 396–398 |   CU-05 Consultar garantía |
| 399–401 |   CU-06 Registrar reclamo de garantía |
| 402–404 |   CU-07 Actualización diaria de estados de garantía |
| 405–407 |   CU-08 Iniciar sesión y autorizar |
| 408–410 |   CU-09 Autorización de supervisor |
| 411–413 |   CU-10 Abrir y cerrar caja |
| 414–416 |   CU-11 Transferir y contar inventario |
| 417–419 |   CU-12 Resolver conflictos de sincronización |
| 420–422 |   CU-13 Consultar proyecciones en la app |
| 423–425 |   CU-14 Gestionar orden de servicio |
| 426–435 |   CU-15 Configurar el esquema de remuneración |
| 436–446 |   CU-16 Liquidar remuneraciones del periodo |
| 447–456 |   CU-17 Autenticar al vendedor de la venta |
| 457–465 |   CU-18 Consultar mis comisiones |
| 466–475 |   CU-19 Administrar perfiles y permisos |
| 476–485 |   CU-20 Atender un lead con el bot de IA |
| 486–495 |   CU-21 Tomar, atender y convertir un lead |
| 496–505 |   CU-22 Gestionar una campaña y medir sus resultados |
| 506–515 |   CU-23 Separar un producto con adelanto desde el bot |
| 516–527 |   CU-24 Segmentar contactos y hacer remarketing |
| 528–574 | 6. Reglas de negocio |
| 575–667 | 7. Plan de entregas, prioridades y calendario |
| 577–587 |   7.1 Fases (prioridad: sistema interno primero) |
| 588–628 |   7.2 Calendario detallado |
| 629–652 |   7.2.1 Stream H: marketing y leads con bots de IA (paralelo… |
| 653–662 |   7.3 Hitos y criterios de aceptación de la Fase 1 |
| 663–667 |   7.4 Definición de terminado |
| 668–687 | 8. Matriz de trazabilidad (extracto) |

### `docs/02-diseno-sistema.md` (700 líneas)

| Líneas | Sección |
|---|---|
| 12–48 | 1. Vista general |
| 40–48 |   1.1 Principios |
| 49–184 | 2. Backend |
| 51–85 |   2.1 Módulos (Spring Modulith) |
| 86–97 |   2.2 Estructura interna de un módulo |
| 98–124 |   2.3 Eventos de dominio principales |
| 125–184 |   2.4 Persistencia |
| 185–273 | 3. Capa de seguridad: autenticación y autorización |
| 189–202 |   3.1 Autenticación |
| 203–238 |   3.2 Autorización |
| 239–262 |   3.3 Autenticación del vendedor en cada venta |
| 263–273 |   3.4 Protección de datos y plataforma |
| 274–340 | 4. Plan de resiliencia ante desconexión de internet |
| 276–284 |   4.1 Niveles de defensa |
| 285–302 |   4.2 Qué funciona sin conexión |
| 303–305 |   4.3 Por qué el riesgo de doble venta es bajo |
| 306–328 |   4.4 Protocolo de sincronización |
| 329–333 |   4.5 Numeración de contingencia |
| 334–340 |   4.6 Pruebas de resiliencia |
| 341–376 | 5. Motor de garantías |
| 345–351 |   5.1 Tipos |
| 352–369 |   5.2 Cálculo |
| 370–376 |   5.3 Consulta, listados y panel (solo lectura) |
| 377–448 | 6. Motor de remuneraciones (sueldo fijo, por porcentaje o m… |
| 381–389 |   6.1 Esquemas |
| 390–409 |   6.2 Políticas de comisión |
| 410–429 |   6.3 Devengo (al confirmar la venta) |
| 430–439 |   6.4 Liquidación del periodo |
| 440–448 |   6.5 Pantallas |
| 449–491 | 7. Comandos de voz en el POS |
| 453–468 |   7.1 Arquitectura en la app |
| 469–483 |   7.2 Gramática inicial |
| 484–491 |   7.3 UX y privacidad |
| 492–514 | 8. App Kotlin (POS, inventario, proyecciones) |
| 515–533 | 9. Web Angular (ERP / back-office) |
| 534–552 | 10. Integraciones |
| 553–581 | 11. Despliegue, operación y calidad |
| 570–581 |   11.1 Buenas prácticas de código (RNF-23, RNF-24) |
| 582–605 | 12. Registro de decisiones (ADRs en docs/adr/) |
| 606–700 | 13. Marketing y leads con bots de IA (stream H, ADR-016) |
| 610–632 |   13.1 Piezas |
| 633–639 |   13.2 Flujo de un mensaje |
| 640–647 |   13.3 Bot: salvaguardas y evaluación |
| 648–652 |   13.4 Asignación y SLA |
| 653–658 |   13.5 Atribución |
| 659–666 |   13.6 Pantallas |
| 667–674 |   13.7 Proyección: canal web y tienda física (fuera del MVP) |
| 675–683 |   13.8 Seguridad, privacidad y costos |
| 684–692 |   13.9 Separaciones con adelanto (CU-23) |
| 693–700 |   13.10 Contactos, clasificación y remarketing (CU-24) |

### `docs/03-plan-orquestacion.md` (342 líneas)

| Líneas | Sección |
|---|---|
| 11–22 | 1. Idea central |
| 23–62 | 2. Estructura del repositorio (monorepo) |
| 63–115 | 3. Flujos de trabajo paralelos (workstreams) |
| 76–87 |   3.1 Ritmo dentro de un sprint |
| 88–115 |   3.2 Camino crítico de la Fase 1 |
| 116–164 | 4. Definición de "historia lista para agente" |
| 148–164 |   4.1 Especificación en el repositorio con Spec Kit (ADR-013) |
| 165–287 | 5. Agentes y herramientas |
| 167–185 |   5.1 Subagentes especializados (.claude/agents/) |
| 186–203 |   5.2 Comandos/skills de andamiaje |
| 204–212 |   5.3 Hooks y guardas automáticas (.claude/settings.json + CI) |
| 213–223 |   5.3.1 Versionado y commits |
| 224–228 |   5.3.2 Avisos |
| 229–236 |   5.4 Servidores MCP útiles para el desarrollo |
| 237–261 |   5.5 Orquestación de sesiones paralelas |
| 262–287 |   5.6 Pruebas de navegador con Playwright (Python) |
| 288–303 | 6. Aceleradores técnicos |
| 304–316 | 7. Plan de arranque (Sprints 1–2) |
| 317–330 | 8. Métricas de la orquestación |
| 331–342 | 9. Riesgos de acelerar con agentes y cómo controlarlos |

### `docs/04-direccion-visual-v2.md` (79 líneas)

| Líneas | Sección |
|---|---|
| 10–14 | Brief |
| 15–17 | Por qué cambiar la v1 |
| 18–20 | Concepto: el mundo de la etiqueta técnica |
| 21–39 | Tokens |
| 40–66 | Layout |
| 67–73 | Principios |
| 74–79 | Revisión frente al brief (antes de construir) |

## IDs definidos en `docs/01-especificacion-tecnica.md` (236)

Para leer la definición: `Read` en la línea indicada (una fila de tabla o el título del CU).


### RF-SEC

| ID | Línea | Resumen |
|---|---|---|
| RF-SEC-01 | 111 | Iniciar sesión con usuario y contraseña mediante OpenID Con… |
| RF-SEC-02 | 112 | MFA obligatorio (TOTP) para todo usuario con un perfil que… |
| RF-SEC-03 | 113 | Perfiles configurables: el Administrador (o quien él design… |
| RF-SEC-04 | 114 | Restringir datos por sucursal: un usuario solo ve/opera las… |
| RF-SEC-05 | 115 | Límites por monto: descuento máximo, anulación y devolución… |
| RF-SEC-06 | 116 | Autorización de supervisor en el POS mediante PIN o escaneo… |
| RF-SEC-07 | 117 | Registrar y aprobar dispositivos POS; revocar un dispositiv… |
| RF-SEC-08 | 118 | Desbloqueo del POS con PIN personal tras un inicio de sesió… |
| RF-SEC-09 | 119 | Bloqueo de cuenta por intentos fallidos y política de contr… |
| RF-SEC-10 | 120 | Registro de auditoría inmutable de operaciones sensibles (q… |
| RF-SEC-11 | 121 | Cerrar sesiones activas de un usuario (al despedirlo o perd… |
| RF-SEC-12 | 122 | Cuentas de servicio para integraciones (client credentials)… |
| RF-SEC-13 | 123 | Autenticación del vendedor en cada venta: antes de confirma… |
| RF-SEC-14 | 124 | Bloquear al vendedor en el dispositivo tras 5 PIN fallidos… |
| RF-SEC-15 | 125 | Módulos y acciones por perfil: en cada perfil, el Administr… |
| RF-SEC-16 | 126 | Interfaz según permisos: la web y la app muestran en el men… |
| RF-SEC-17 | 127 | Cambios sin desplegar y auditados: crear, cambiar o asignar… |
| RF-SEC-18 | 128 | Salvaguardas: siempre queda al menos un usuario activo con… |
| RF-SEC-19 | 129 | Ayudas para el Administrador: matriz de módulos × acciones… |
| RF-SEC-20 | 130 | Designar quién más administra perfiles: el Administrador pu… |

### RF-CAT

| ID | Línea | Resumen |
|---|---|---|
| RF-CAT-01 | 135 | Gestionar categorías jerárquicas, marcas y atributos por ca… |
| RF-CAT-02 | 136 | Gestionar productos con variantes, imágenes, código de barr… |
| RF-CAT-03 | 137 | Indicar el modo de seguimiento del producto: sin serie, ser… |
| RF-CAT-04 | 138 | Definir la política de garantía por producto, marca o categ… |
| RF-CAT-05 | 139 | Listas de precios (público, mayorista, web) en PEN o USD, c… |
| RF-CAT-06 | 140 | Tipo de cambio diario registrado y usado en ventas en USD. |
| RF-CAT-07 | 141 | Afectación tributaria por producto (gravado, exonerado, ina… |
| RF-CAT-08 | 142 | Búsqueda por texto, código de barras, SKU y atributos. |
| RF-CAT-09 | 143 | Importación masiva de productos desde Excel/CSV con validac… |

### RF-INV

| ID | Línea | Resumen |
|---|---|---|
| RF-INV-01 | 148 | Gestionar sucursales y almacenes (tienda, depósito, servici… |
| RF-INV-02 | 149 | Registrar unidades serializadas con estado (DISPONIBLE, RES… |
| RF-INV-03 | 150 | Validar formato de IMEI (15 dígitos, Luhn) y unicidad de se… |
| RF-INV-04 | 151 | Registrar movimientos (entrada, salida, ajuste, transferenc… |
| RF-INV-05 | 152 | Kárdex valorizado por producto y almacén (costo promedio po… |
| RF-INV-06 | 153 | Transferencias entre almacenes con estados (SOLICITADA, EN_… |
| RF-INV-07 | 154 | Conteos cíclicos y totales con app (escaneo), diferencias y… |
| RF-INV-08 | 155 | Reservas con vencimiento automático: una reserva para una v… |
| RF-INV-09 | 156 | Alertas de stock mínimo y de unidades sin movimiento (> N d… |
| RF-INV-10 | 157 | Consultar historial completo de una unidad por serie/IMEI (… |

### RF-PUR

| ID | Línea | Resumen |
|---|---|---|
| RF-PUR-01 | 162 | Gestionar proveedores (RUC, contactos, condiciones de pago… |
| RF-PUR-02 | 163 | Registrar cotizaciones y compararlas. |
| RF-PUR-03 | 164 | Crear órdenes de compra con estados y aprobación por monto. |
| RF-PUR-04 | 165 | Recibir mercadería total o parcial contra una OC. |
| RF-PUR-05 | 166 | Capturar series/IMEI por escáner (app) durante la recepción… |
| RF-PUR-06 | 167 | Registrar diferencias (faltantes, sobrantes, dañados). |
| RF-PUR-07 | 168 | Iniciar la garantía de proveedor de cada unidad recibida. |
| RF-PUR-08 | 169 | Registrar la factura del proveedor y generar la cuenta por… |

### RF-POS

| ID | Línea | Resumen |
|---|---|---|
| RF-POS-01 | 174 | Registrar clientes (DNI/RUC/CE) escribiendo los datos con v… |
| RF-POS-02 | 175 | Abrir y cerrar caja con arqueo y diferencias. |
| RF-POS-03 | 176 | Vender desde la app Kotlin: buscar o escanear, agregar, exi… |
| RF-POS-04 | 177 | Aplicar descuentos según los límites del perfil (RF-SEC-05). |
| RF-POS-05 | 178 | Pagos mixtos: efectivo, tarjeta (terminal externo), transfe… |
| RF-POS-06 | 179 | Cotizaciones y separación de productos (reserva). |
| RF-POS-07 | 180 | Imprimir ticket en impresora térmica Bluetooth/red y enviar… |
| RF-POS-08 | 181 | Emitir boleta y factura electrónica vía OSE/PSE. |
| RF-POS-09 | 182 | Devoluciones y cambios con nota de crédito; la unidad vuelv… |
| RF-POS-10 | 183 | Anular venta dentro de los plazos permitidos con autorizaci… |
| RF-POS-11 | 184 | Operar en modo contingencia sin internet (ver §3.8). |
| RF-POS-12 | 185 | Comandos de voz en el POS (ver §3.9). |

### RF-WAR

| ID | Línea | Resumen |
|---|---|---|
| RF-WAR-01 | 190 | Al vender una unidad, crear automáticamente su garantía de… |
| RF-WAR-02 | 191 | Guardar la política aplicada como copia (si la política cam… |
| RF-WAR-03 | 192 | Calcular el estado: VIGENTE, POR_VENCER (≤ 30 días, configu… |
| RF-WAR-04 | 193 | Consultar la garantía por serie, IMEI, número de comprobant… |
| RF-WAR-05 | 194 | Registrar reclamos de garantía que generan una orden de ser… |
| RF-WAR-06 | 195 | Extender el fin de la garantía por los días que el equipo e… |
| RF-WAR-07 | 196 | Al reemplazar una unidad, transferir la garantía restante (… |
| RF-WAR-08 | 197 | Seguimiento de la garantía del proveedor para gestionar el… |
| RF-WAR-09 | 198 | Garantía de reparación (p. ej. 90 días) sobre el trabajo y… |
| RF-WAR-10 | 199 | Proceso diario que recalcula estados para las consultas, li… |
| RF-WAR-11 | 200 | Panel de garantías: por vencer, en reclamo, tiempo promedio… |
| RF-WAR-12 | 201 | El cliente consulta su garantía en la web con su comprobant… |

### RF-SRV

| ID | Línea | Resumen |
|---|---|---|
| RF-SRV-01 | 206 | Crear orden de servicio con datos del equipo, falla reporta… |
| RF-SRV-02 | 207 | Estados: RECIBIDO → DIAGNÓSTICO → PRESUPUESTO → APROBADO/RE… |
| RF-SRV-03 | 208 | Determinar automáticamente si la orden está cubierta por ga… |
| RF-SRV-04 | 209 | Presupuesto y aprobación del cliente (firma en pantalla o m… |
| RF-SRV-05 | 210 | Consumir repuestos desde el almacén de servicio técnico. |
| RF-SRV-06 | 211 | Notificar al cliente cambios de estado. |
| RF-SRV-07 | 212 | Cobrar el servicio desde el POS. |

### RF-OFF

| ID | Línea | Resumen |
|---|---|---|
| RF-OFF-01 | 217 | Detectar pérdida de conexión y pasar a modo contingencia, m… |
| RF-OFF-02 | 218 | Mantener en el dispositivo catálogo, precios, clientes frec… |
| RF-OFF-03 | 219 | Vender sin conexión: productos no serializados y unidades s… |
| RF-OFF-04 | 220 | Emitir comprobantes de contingencia con numeración de un bl… |
| RF-OFF-05 | 221 | Pagos sin conexión: efectivo y tarjeta con terminal autónom… |
| RF-OFF-06 | 222 | Cola local persistente de operaciones con clave de idempote… |
| RF-OFF-07 | 223 | Resolver conflictos (p. ej. unidad vendida dos veces) en un… |
| RF-OFF-08 | 224 | Limitar el modo contingencia: duración máxima de sesión (12… |
| RF-OFF-09 | 225 | Conteos de inventario y recepciones sin conexión, sincroniz… |
| RF-OFF-10 | 226 | Consultar garantías desde la caché local de la sucursal. |

### RF-VOZ

| ID | Línea | Resumen |
|---|---|---|
| RF-VOZ-01 | 231 | Activar la voz con botón de "pulsar para hablar" (nunca esc… |
| RF-VOZ-02 | 232 | Buscar productos por voz ("buscar iPhone 15 de 128"). |
| RF-VOZ-03 | 233 | Agregar al carrito por voz con cantidad ("agrega dos cargad… |
| RF-VOZ-04 | 234 | Consultar stock y precio ("¿cuántos Galaxy A55 hay?"). |
| RF-VOZ-05 | 235 | Consultar garantía ("garantía de la serie …" o "del IMEI …"… |
| RF-VOZ-06 | 236 | Quitar ítems, cambiar cantidad, vaciar carrito. |
| RF-VOZ-07 | 237 | Iniciar cobro y elegir medio de pago ("cobrar en efectivo")… |
| RF-VOZ-08 | 238 | Descuentos por voz solo dentro del límite del perfil y con… |
| RF-VOZ-09 | 239 | Mostrar la transcripción y la interpretación antes de ejecu… |
| RF-VOZ-10 | 240 | Funcionar sin conexión con reconocimiento en el dispositivo… |
| RF-VOZ-11 | 241 | Comandos conversacionales abiertos con asistente IA (requie… |

### RF-FIN

| ID | Línea | Resumen |
|---|---|---|
| RF-FIN-01 | 246 | Cuentas por cobrar y por pagar con vencimientos. |
| RF-FIN-02 | 247 | Ingresos y egresos de caja; flujo de caja por sucursal. |
| RF-FIN-03 | 248 | Exportar asientos/ventas/compras en formato para el softwar… |

### RF-REP

| ID | Línea | Resumen |
|---|---|---|
| RF-REP-01 | 249 | Reportes de ventas, márgenes, inventario valorizado, rotaci… |
| RF-REP-02 | 250 | Panel gerencial web y móvil (ventas del día, ticket promedi… |
| RF-REP-03 | 251 | Proyecciones básicas en la app: ventas proyectadas del mes… |
| RF-REP-04 | 252 | Predicción de demanda con modelos estadísticos/ML y explica… |

### RF-REM

| ID | Línea | Resumen |
|---|---|---|
| RF-REM-01 | 265 | Registrar colaboradores: documento, nombre, sucursal, cargo… |
| RF-REM-02 | 266 | Asignar a cada colaborador un esquema de remuneración (FIJO… |
| RF-REM-03 | 267 | Atribuir cada venta a uno o más vendedores con porcentaje d… |
| RF-REM-04 | 268 | Configurar políticas de comisión versionadas según las polí… |
| RF-REM-05 | 269 | Calcular la comisión al confirmar cada venta (las de contin… |
| RF-REM-06 | 270 | Comisión de técnicos sobre la mano de obra cobrada en órden… |
| RF-REM-07 | 271 | Reglas de la política: productos o categorías sin comisión… |
| RF-REM-08 | 272 | Liquidar por periodo (mensual por defecto; quincenal config… |
| RF-REM-09 | 273 | Garantizar el mínimo legal: si un colaborador con esquema P… |
| RF-REM-10 | 274 | Exportar la liquidación (CSV/Excel) con detalle por colabor… |
| RF-REM-11 | 275 | Comisión ganada individual (app): tras autenticarse, cada v… |
| RF-REM-12 | 276 | Comisión ganada individual (web): tabla por vendedor con ve… |
| RF-REM-13 | 277 | Simular una política nueva sobre las ventas de un periodo a… |
| RF-REM-14 | 278 | Comisión por venta: al confirmarse cada venta, el sistema i… |

### RF-MKT

| ID | Línea | Resumen |
|---|---|---|
| RF-MKT-01 | 287 | Campañas: crear, editar, pausar y cerrar campañas con objet… |
| RF-MKT-02 | 288 | Registrar la inversión de cada campaña por canal y periodo… |
| RF-MKT-03 | 289 | WhatsApp Business (Cloud API): recibir los mensajes por un… |
| RF-MKT-04 | 290 | Meta: recibir los mensajes de Facebook Messenger e Instagra… |
| RF-MKT-05 | 291 | TikTok: recibir los leads de los formularios de TikTok Lead… |
| RF-MKT-06 | 292 | Atribución del lead a canal y campaña: por la referencia de… |
| RF-MKT-07 | 293 | Bot de IA, respuestas: responder en español (Perú), en el c… |
| RF-MKT-08 | 294 | Bot de IA, calificación: obtener en la conversación el prod… |
| RF-MKT-09 | 295 | Derivación a un vendedor: cuando el cliente lo pide, cuando… |
| RF-MKT-10 | 296 | Asignación: repartir los leads entre los vendedores de la s… |
| RF-MKT-11 | 297 | Bandeja de leads (web): lista con filtros por estado, canal… |
| RF-MKT-12 | 298 | "Mis leads" en la app: el vendedor ve y atiende sus leads a… |
| RF-MKT-13 | 299 | Conversión y atribución a la venta: al confirmarse una vent… |
| RF-MKT-14 | 300 | Seguimiento: enviar mensajes de seguimiento con plantillas… |
| RF-MKT-15 | 301 | Panel de marketing: leads por canal y campaña, embudo por e… |
| RF-MKT-16 | 302 | Configuración del bot sin programar: tono, mensaje de bienv… |
| RF-MKT-17 | 303 | Proyección, canal web y tienda física (fuera del MVP): form… |
| RF-MKT-18 | 304 | Separación por el bot: a pedido del lead, el bot solicita u… |
| RF-MKT-19 | 305 | Confirmación del adelanto: el pago se verifica por la pasar… |
| RF-MKT-20 | 306 | Prioridad por separación: un lead con separación confirmada… |
| RF-MKT-21 | 307 | Perfil de contacto: guardar a toda persona que escribe, dej… |
| RF-MKT-22 | 308 | Clasificación de contactos: clasificar de forma automática… |
| RF-MKT-23 | 309 | Segmentos: crear segmentos dinámicos por reglas combinables… |
| RF-MKT-24 | 310 | Activación de remarketing: enviar campañas de WhatsApp con… |

### RNF

| ID | Línea | Resumen |
|---|---|---|
| RNF-01 | 330 | Rendimiento API: p95 < 300 ms en consultas de catálogo, sto… |
| RNF-02 | 331 | Rendimiento POS: Agregar ítem por escaneo < 300 ms; venta c… |
| RNF-03 | 332 | Voz: Transcripción + interpretación < 1,5 s; precisión de i… |
| RNF-04 | 333 | Disponibilidad: 99,5 % mensual del backend en horario comer… |
| RNF-05 | 334 | Continuidad: Las sucursales venden hasta 72 h sin conexión… |
| RNF-06 | 335 | Integridad: Cero ventas duplicadas por reintentos (idempote… |
| RNF-07 | 336 | Respaldo: RPO ≤ 15 min (WAL/PITR), RTO ≤ 4 h; prueba de res… |
| RNF-08 | 337 | Seguridad: Cumplir OWASP ASVS 4.x nivel 2; TLS 1.2+; datos… |
| RNF-09 | 338 | Sesiones: Web: inactividad 30 min; POS: sesión de turno máx… |
| RNF-10 | 339 | Auditoría: Registros de auditoría inalterables (encadenados… |
| RNF-11 | 340 | Privacidad: Cumplir la Ley 29733 y su reglamento (consentim… |
| RNF-12 | 341 | Usabilidad: Venta típica en ≤ 5 toques sin contar el PIN de… |
| RNF-13 | 342 | Accesibilidad: Web WCAG 2.2 AA; app con tamaños táctiles ≥… |
| RNF-14 | 343 | Compatibilidad: Web: últimas 2 versiones de Chrome, Edge y… |
| RNF-15 | 344 | Mantenibilidad: Cobertura de pruebas ≥ 80 % en dominio/apli… |
| RNF-16 | 345 | Observabilidad: Trazas, métricas y logs correlacionados (Op… |
| RNF-17 | 346 | Escalabilidad: Soportar 10 sucursales, 50 dispositivos POS… |
| RNF-18 | 347 | Localización: Español (Perú), zona horaria America/Lima, mo… |
| RNF-19 | 348 | Exactitud de remuneraciones: Comisiones exactas al céntimo… |
| RNF-20 | 349 | Confidencialidad de remuneraciones: Sueldos y comisiones so… |
| RNF-21 | 350 | Autenticación del vendedor: Paso de autenticación ≤ 4 s con… |
| RNF-22 | 351 | Autorización: El 100 % de los casos de uso y endpoints decl… |
| RNF-23 | 352 | Componentes reutilizables: Toda pantalla web se arma con la… |
| RNF-24 | 353 | Buenas prácticas de código: Principios SOLID y código limpi… |
| RNF-25 | 354 | Tiempo de respuesta del bot: El webhook acusa recibo en ≤ 2… |
| RNF-26 | 355 | Calidad del bot: En el conjunto de evaluación de 200 conver… |
| RNF-27 | 356 | Privacidad, seguridad y costo del canal: Ley 29733: aviso d… |
| RNF-28 | 357 | Separaciones con adelanto: Verificación del adelanto ≤ 15 m… |

### CU

| ID | Línea | Resumen |
|---|---|---|
| CU-01 | 365 | Vender en el POS (en línea) |
| CU-02 | 375 | Vender en modo contingencia |
| CU-03 | 385 | Venta por comandos de voz |
| CU-04 | 393 | Recibir mercadería con series |
| CU-05 | 396 | Consultar garantía |
| CU-06 | 399 | Registrar reclamo de garantía |
| CU-07 | 402 | Actualización diaria de estados de garantía |
| CU-08 | 405 | Iniciar sesión y autorizar |
| CU-09 | 408 | Autorización de supervisor |
| CU-10 | 411 | Abrir y cerrar caja |
| CU-11 | 414 | Transferir y contar inventario |
| CU-12 | 417 | Resolver conflictos de sincronización |
| CU-13 | 420 | Consultar proyecciones en la app |
| CU-14 | 423 | Gestionar orden de servicio |
| CU-15 | 426 | Configurar el esquema de remuneración |
| CU-16 | 436 | Liquidar remuneraciones del periodo |
| CU-17 | 447 | Autenticar al vendedor de la venta |
| CU-18 | 457 | Consultar mis comisiones |
| CU-19 | 466 | Administrar perfiles y permisos |
| CU-20 | 476 | Atender un lead con el bot de IA |
| CU-21 | 486 | Tomar, atender y convertir un lead |
| CU-22 | 496 | Gestionar una campaña y medir sus resultados |
| CU-23 | 506 | Separar un producto con adelanto desde el bot |
| CU-24 | 516 | Segmentar contactos y hacer remarketing |

### RN

| ID | Línea | Resumen |
|---|---|---|
| RN-01 | 532 | Una unidad serializada solo puede estar en una venta confir… |
| RN-02 | 533 | El stock no serializado no puede quedar negativo en línea… |
| RN-03 | 534 | La garantía de venta inicia en la fecha de entrega al clien… |
| RN-04 | 535 | Si "extender por reparación" está activo, el fin de la gara… |
| RN-05 | 536 | Una garantía POR_VENCER es la que tiene ≤ 30 días restantes… |
| RN-06 | 537 | Descuentos > límite del perfil requieren autorización de un… |
| RN-07 | 538 | Las devoluciones generan nota de crédito; nunca se elimina… |
| RN-08 | 539 | Cada dispositivo POS recibe bloques de numeración de contin… |
| RN-09 | 540 | Los comandos de voz nunca confirman un pago, una anulación… |
| RN-10 | 541 | Toda operación de escritura del POS lleva una clave de idem… |
| RN-11 | 542 | El costo de una unidad serializada es el de su recepción; p… |
| RN-12 | 543 | Los precios en USD se convierten con el tipo de cambio del… |
| RN-13 | 544 | Cada colaborador tiene un solo esquema de remuneración vige… |
| RN-14 | 545 | La comisión se calcula con la política vigente en la fecha… |
| RN-15 | 546 | La base comisionable por defecto es la venta neta sin IGV y… |
| RN-16 | 547 | Una devolución o anulación revierte la comisión en el perio… |
| RN-17 | 548 | El reparto de una venta entre vendedores suma 100 %. |
| RN-18 | 549 | El sueldo fijo se prorratea por días calendario trabajados… |
| RN-19 | 550 | Si el bruto de un colaborador con jornada completa es menor… |
| RN-20 | 551 | Ninguna venta se confirma sin la autenticación de cada vend… |
| RN-21 | 552 | Solo genera comisión el vendedor autenticado en la venta. U… |
| RN-22 | 553 | La comisión "ganada" incluye solo ventas confirmadas por el… |
| RN-23 | 554 | Denegación por defecto: un usuario solo usa los módulos y a… |
| RN-24 | 555 | "Ver" es requisito de cualquier otra acción del mismo módul… |
| RN-25 | 556 | Siempre hay al menos un usuario activo con acceso a Adminis… |
| RN-26 | 557 | Separación de funciones: al guardar un perfil que combina a… |
| RN-27 | 558 | "Eliminar" solo aplica a registros maestros sin movimientos… |
| RN-28 | 559 | Sin escalada de privilegios: quien administra perfiles por… |
| RN-29 | 560 | Un contacto (teléfono en formato E.164 o el identificador d… |
| RN-30 | 561 | El bot nunca ofrece descuentos ni promete precios distintos… |
| RN-31 | 562 | El bot se identifica como asistente automático en el primer… |
| RN-32 | 563 | Cuando un vendedor toma una conversación, el bot deja de re… |
| RN-33 | 564 | Los mensajes de seguimiento fuera de la ventana de 24 h de… |
| RN-34 | 565 | Una venta se atribuye como máximo a un lead y a la campaña… |
| RN-35 | 566 | Estados del lead: NUEVO → EN_CONVERSACION (bot) → CALIFICAD… |
| RN-36 | 567 | Política de separación (parámetros por categoría): adelanto… |
| RN-37 | 568 | Una separación se confirma solo con pago verificado por la… |
| RN-38 | 569 | Mientras la separación está vigente, el precio queda congel… |
| RN-39 | 570 | Remarketing solo a contactos con consentimiento de remarket… |
| RN-40 | 571 | Recurrencia del contacto: NUEVO (un solo lead, sin compras)… |

## ADR en `docs/adr/`

| Archivo | Título |
|---|---|
| `docs/adr/ADR-001-monolito-modular-spring-modulith.md` | ADR-001 Monolito modular con Spring Modulith y arquitectura… |
| `docs/adr/ADR-002-angular-web.md` | ADR-002 Angular para la web: ERP de back-office y, en la Fa… |
| `docs/adr/ADR-003-kotlin-compose-app.md` | ADR-003 App nativa en Kotlin con Jetpack Compose para POS… |
| `docs/adr/ADR-004-keycloak-bff.md` | ADR-004 Keycloak como proveedor de identidad; patrón BFF pa… |
| `docs/adr/ADR-005-offline-first-operaciones-idempotentes.md` | ADR-005 App offline-first con sincronización por operacione… |
| `docs/adr/ADR-006-voz-gramatica-local.md` | ADR-006 Comandos de voz con reconocimiento solo en el dispo… |
| `docs/adr/ADR-007-ose-pse-contingencia.md` | ADR-007 Proveedor de comprobantes electrónicos (OSE/PSE) y… |
| `docs/adr/ADR-008-angular-material-libreria-ui.md` | ADR-008 Angular Material y Angular CDK como kit de componen… |
| `docs/adr/ADR-009-esquema-por-modulo-postgresql.md` | ADR-009 Un esquema de PostgreSQL por módulo, con índices ob… |
| `docs/adr/ADR-010-estado-garantia-calculado-materializado.md` | ADR-010 Estado de la garantía calculado al leer y materiali… |
| `docs/adr/ADR-011-remuneraciones-esquemas-politicas.md` | ADR-011 Remuneraciones: esquemas fijo, porcentaje o mixto… |
| `docs/adr/ADR-012-autenticacion-vendedor-cada-venta.md` | ADR-012 Autenticación del vendedor en cada venta con PIN pr… |
| `docs/adr/ADR-013-spec-driven-development-spec-kit.md` | ADR-013 Desarrollo guiado por especificaciones con GitHub S… |
| `docs/adr/ADR-014-perfiles-configurables.md` | ADR-014 Perfiles configurables con permisos por módulo y ac… |
| `docs/adr/ADR-015-despliegue-nube-dokploy.md` | ADR-015 Despliegue en la nube con Dokploy y balanceo; la ti… |
| `docs/adr/ADR-016-marketing-leads-bots-ia.md` | ADR-016 Módulo marketing: campañas, leads por canal con bot… |
| `docs/adr/ADR-017-identificacion-cliente-sin-consulta-externa.md` | ADR-017 Identificación del cliente sin consulta externa: va… |
| `docs/adr/ADR-018-waf-coraza-traefik.md` | ADR-018 WAF gratuito en Traefik: plugin Coraza con el OWASP… |
