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

### `docs/01-especificacion-tecnica.md` (703 líneas)

| Líneas | Sección |
|---|---|
| 12–76 | 1. Introducción |
| 14–16 |   1.1 Propósito |
| 17–19 |   1.2 Alcance |
| 20–31 |   1.3 Decisiones fijadas por el negocio |
| 32–76 |   1.4 Glosario |
| 77–104 | 2. Descripción general |
| 79–96 |   2.1 Actores |
| 97–104 |   2.2 Supuestos y restricciones |
| 105–327 | 3. Requisitos funcionales |
| 109–132 |   3.1 Identidad, seguridad y auditoría (SEC) |
| 133–145 |   3.2 Catálogo y precios (CAT) |
| 146–160 |   3.3 Inventario (INV) |
| 161–172 |   3.4 Compras y recepción (PUR) |
| 173–188 |   3.5 Clientes, ventas y POS (POS) |
| 189–204 |   3.6 Garantías (WAR) — seguimiento de plazos |
| 205–215 |   3.7 Servicio técnico (SRV) |
| 216–229 |   3.8 Resiliencia ante desconexión (OFF) |
| 230–244 |   3.9 Comandos de voz en el POS (VOZ) |
| 245–255 |   3.10 Finanzas, reportes y proyecciones (FIN/REP) |
| 256–283 |   3.11 Personal y remuneraciones (REM) |
| 284–315 |   3.12 Marketing y leads por canal con bots de IA (MKT) — str… |
| 316–327 |   3.13 Fases posteriores (resumen) |
| 328–363 | 4. Requisitos no funcionales |
| 364–540 | 5. Casos de uso |
| 368–377 |   CU-01 Vender en el POS (en línea) |
| 378–387 |   CU-02 Vender en modo contingencia |
| 388–395 |   CU-03 Venta por comandos de voz |
| 396–398 |   CU-04 Recibir mercadería con series |
| 399–401 |   CU-05 Consultar garantía |
| 402–404 |   CU-06 Registrar reclamo de garantía |
| 405–407 |   CU-07 Actualización diaria de estados de garantía |
| 408–410 |   CU-08 Iniciar sesión y autorizar |
| 411–413 |   CU-09 Autorización de supervisor |
| 414–416 |   CU-10 Abrir y cerrar caja |
| 417–419 |   CU-11 Transferir y contar inventario |
| 420–422 |   CU-12 Resolver conflictos de sincronización |
| 423–425 |   CU-13 Consultar proyecciones en la app |
| 426–428 |   CU-14 Gestionar orden de servicio |
| 429–438 |   CU-15 Configurar el esquema de remuneración |
| 439–449 |   CU-16 Liquidar remuneraciones del periodo |
| 450–459 |   CU-17 Autenticar al vendedor de la venta |
| 460–468 |   CU-18 Consultar mis comisiones |
| 469–478 |   CU-19 Administrar perfiles y permisos |
| 479–488 |   CU-20 Atender un lead con el bot de IA |
| 489–498 |   CU-21 Tomar, atender y convertir un lead |
| 499–508 |   CU-22 Gestionar una campaña y medir sus resultados |
| 509–518 |   CU-23 Separar un producto con adelanto desde el bot |
| 519–528 |   CU-24 Segmentar contactos y hacer remarketing |
| 529–540 |   CU-25 Gestionar el stock mínimo y atender los avisos de sto… |
| 541–589 | 6. Reglas de negocio |
| 590–682 | 7. Plan de entregas, prioridades y calendario |
| 592–602 |   7.1 Fases (prioridad: sistema interno primero) |
| 603–643 |   7.2 Calendario detallado |
| 644–667 |   7.2.1 Stream H: marketing y leads con bots de IA (paralelo… |
| 668–677 |   7.3 Hitos y criterios de aceptación de la Fase 1 |
| 678–682 |   7.4 Definición de terminado |
| 683–703 | 8. Matriz de trazabilidad (extracto) |

### `docs/02-diseno-sistema.md` (768 líneas)

| Líneas | Sección |
|---|---|
| 12–48 | 1. Vista general |
| 40–48 |   1.1 Principios |
| 49–194 | 2. Backend |
| 51–86 |   2.1 Módulos (Spring Modulith) |
| 87–98 |   2.2 Estructura interna de un módulo |
| 99–128 |   2.3 Eventos de dominio principales |
| 129–194 |   2.4 Persistencia |
| 195–283 | 3. Capa de seguridad: autenticación y autorización |
| 199–212 |   3.1 Autenticación |
| 213–248 |   3.2 Autorización |
| 249–272 |   3.3 Autenticación del vendedor en cada venta |
| 273–283 |   3.4 Protección de datos y plataforma |
| 284–350 | 4. Plan de resiliencia ante desconexión de internet |
| 286–294 |   4.1 Niveles de defensa |
| 295–312 |   4.2 Qué funciona sin conexión |
| 313–315 |   4.3 Por qué el riesgo de doble venta es bajo |
| 316–338 |   4.4 Protocolo de sincronización |
| 339–343 |   4.5 Numeración de contingencia |
| 344–350 |   4.6 Pruebas de resiliencia |
| 351–386 | 5. Motor de garantías |
| 355–361 |   5.1 Tipos |
| 362–379 |   5.2 Cálculo |
| 380–386 |   5.3 Consulta, listados y panel (solo lectura) |
| 387–458 | 6. Motor de remuneraciones (sueldo fijo, por porcentaje o m… |
| 391–399 |   6.1 Esquemas |
| 400–419 |   6.2 Políticas de comisión |
| 420–439 |   6.3 Devengo (al confirmar la venta) |
| 440–449 |   6.4 Liquidación del periodo |
| 450–458 |   6.5 Pantallas |
| 459–501 | 7. Comandos de voz en el POS |
| 463–478 |   7.1 Arquitectura en la app |
| 479–493 |   7.2 Gramática inicial |
| 494–501 |   7.3 UX y privacidad |
| 502–525 | 8. App Kotlin (POS, inventario, proyecciones) |
| 526–544 | 9. Web Angular (ERP / back-office) |
| 545–563 | 10. Integraciones |
| 564–610 | 11. Despliegue, operación y calidad |
| 581–590 |   11.1 Buenas prácticas de código (RNF-23, RNF-24) |
| 591–610 |   11.2 Validación en dos capas (RNF-29) |
| 611–634 | 12. Registro de decisiones (ADRs en docs/adr/) |
| 635–732 | 13. Marketing y leads con bots de IA (stream H, ADR-016) |
| 639–661 |   13.1 Piezas |
| 662–668 |   13.2 Flujo de un mensaje |
| 669–676 |   13.3 Bot: salvaguardas y evaluación |
| 677–681 |   13.4 Asignación y SLA |
| 682–687 |   13.5 Atribución |
| 688–695 |   13.6 Pantallas |
| 696–703 |   13.7 Proyección: canal web y tienda física (fuera del MVP) |
| 704–712 |   13.8 Seguridad, privacidad y costos |
| 713–721 |   13.9 Separaciones con adelanto (CU-23) |
| 722–732 |   13.10 Contactos, clasificación y remarketing (CU-24) |
| 733–768 | 14. Stock mínimo, avisos de stock bajo y sugerencias (RF-IN… |
| 736–740 |   14.1 Mínimo y disponible |
| 741–747 |   14.2 Detección y aviso |
| 748–751 |   14.3 Push y resumen diario (notifications) |
| 752–762 |   14.4 Sugerencias (reports, RF-INV-11) |
| 763–765 |   14.5 Sin movimiento |
| 766–768 |   14.6 Pantallas y contratos |

### `docs/03-plan-orquestacion.md` (344 líneas)

| Líneas | Sección |
|---|---|
| 11–22 | 1. Idea central |
| 23–62 | 2. Estructura del repositorio (monorepo) |
| 63–116 | 3. Flujos de trabajo paralelos (workstreams) |
| 76–87 |   3.1 Ritmo dentro de un sprint |
| 88–116 |   3.2 Camino crítico de la Fase 1 |
| 117–166 | 4. Definición de "historia lista para agente" |
| 150–166 |   4.1 Especificación en el repositorio con Spec Kit (ADR-013) |
| 167–289 | 5. Agentes y herramientas |
| 169–187 |   5.1 Subagentes especializados (.claude/agents/) |
| 188–205 |   5.2 Comandos/skills de andamiaje |
| 206–214 |   5.3 Hooks y guardas automáticas (.claude/settings.json + CI) |
| 215–225 |   5.3.1 Versionado y commits |
| 226–230 |   5.3.2 Avisos |
| 231–238 |   5.4 Servidores MCP útiles para el desarrollo |
| 239–263 |   5.5 Orquestación de sesiones paralelas |
| 264–289 |   5.6 Pruebas de navegador con Playwright (Python) |
| 290–305 | 6. Aceleradores técnicos |
| 306–318 | 7. Plan de arranque (Sprints 1–2) |
| 319–332 | 8. Métricas de la orquestación |
| 333–344 | 9. Riesgos de acelerar con agentes y cómo controlarlos |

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

## IDs definidos en `docs/01-especificacion-tecnica.md` (241)

Para leer la definición: `Read` en la línea indicada (una fila de tabla o el título del CU).


### RF-SEC

| ID | Línea | Resumen |
|---|---|---|
| RF-SEC-01 | 112 | Iniciar sesión con usuario y contraseña mediante OpenID Con… |
| RF-SEC-02 | 113 | MFA obligatorio (TOTP) para todo usuario con un perfil que… |
| RF-SEC-03 | 114 | Perfiles configurables: el Administrador (o quien él design… |
| RF-SEC-04 | 115 | Restringir datos por sucursal: un usuario solo ve/opera las… |
| RF-SEC-05 | 116 | Límites por monto: descuento máximo, anulación y devolución… |
| RF-SEC-06 | 117 | Autorización de supervisor en el POS mediante PIN o escaneo… |
| RF-SEC-07 | 118 | Registrar y aprobar dispositivos POS; revocar un dispositiv… |
| RF-SEC-08 | 119 | Desbloqueo del POS con PIN personal tras un inicio de sesió… |
| RF-SEC-09 | 120 | Bloqueo de cuenta por intentos fallidos y política de contr… |
| RF-SEC-10 | 121 | Registro de auditoría inmutable de operaciones sensibles (q… |
| RF-SEC-11 | 122 | Cerrar sesiones activas de un usuario (al despedirlo o perd… |
| RF-SEC-12 | 123 | Cuentas de servicio para integraciones (client credentials)… |
| RF-SEC-13 | 124 | Autenticación del vendedor en cada venta: antes de confirma… |
| RF-SEC-14 | 125 | Bloquear al vendedor en el dispositivo tras 5 PIN fallidos… |
| RF-SEC-15 | 126 | Módulos y acciones por perfil: en cada perfil, el Administr… |
| RF-SEC-16 | 127 | Interfaz según permisos: la web y la app muestran en el men… |
| RF-SEC-17 | 128 | Cambios sin desplegar y auditados: crear, cambiar o asignar… |
| RF-SEC-18 | 129 | Salvaguardas: siempre queda al menos un usuario activo con… |
| RF-SEC-19 | 130 | Ayudas para el Administrador: matriz de módulos × acciones… |
| RF-SEC-20 | 131 | Designar quién más administra perfiles: el Administrador pu… |

### RF-CAT

| ID | Línea | Resumen |
|---|---|---|
| RF-CAT-01 | 136 | Gestionar categorías jerárquicas, marcas y atributos por ca… |
| RF-CAT-02 | 137 | Gestionar productos con variantes, imágenes, código de barr… |
| RF-CAT-03 | 138 | Indicar el modo de seguimiento del producto: sin serie, ser… |
| RF-CAT-04 | 139 | Definir la política de garantía por producto, marca o categ… |
| RF-CAT-05 | 140 | Listas de precios (público, mayorista, web) en PEN o USD, c… |
| RF-CAT-06 | 141 | Tipo de cambio diario registrado y usado en ventas en USD. |
| RF-CAT-07 | 142 | Afectación tributaria por producto (gravado, exonerado, ina… |
| RF-CAT-08 | 143 | Búsqueda por texto, código de barras, SKU y atributos. |
| RF-CAT-09 | 144 | Importación masiva de productos desde Excel/CSV con validac… |

### RF-INV

| ID | Línea | Resumen |
|---|---|---|
| RF-INV-01 | 149 | Gestionar sucursales y almacenes (tienda, depósito, servici… |
| RF-INV-02 | 150 | Registrar unidades serializadas con estado (DISPONIBLE, RES… |
| RF-INV-03 | 151 | Validar formato de IMEI (15 dígitos, Luhn) y unicidad de se… |
| RF-INV-04 | 152 | Registrar movimientos (entrada, salida, ajuste, transferenc… |
| RF-INV-05 | 153 | Kárdex valorizado por producto y almacén (costo promedio po… |
| RF-INV-06 | 154 | Transferencias entre almacenes con estados (SOLICITADA, EN_… |
| RF-INV-07 | 155 | Conteos cíclicos y totales con app (escaneo), diferencias y… |
| RF-INV-08 | 156 | Reservas con vencimiento automático: una reserva para una v… |
| RF-INV-09 | 157 | Stock mínimo y avisos de stock bajo: stock mínimo por produ… |
| RF-INV-10 | 158 | Consultar historial completo de una unidad por serie/IMEI (… |
| RF-INV-11 | 159 | Sugerencias según las ventas: con la venta promedio de los… |

### RF-PUR

| ID | Línea | Resumen |
|---|---|---|
| RF-PUR-01 | 164 | Gestionar proveedores (RUC, contactos, condiciones de pago… |
| RF-PUR-02 | 165 | Registrar cotizaciones y compararlas. |
| RF-PUR-03 | 166 | Crear órdenes de compra con estados y aprobación por monto. |
| RF-PUR-04 | 167 | Recibir mercadería total o parcial contra una OC. |
| RF-PUR-05 | 168 | Capturar series/IMEI por escáner (app) durante la recepción… |
| RF-PUR-06 | 169 | Registrar diferencias (faltantes, sobrantes, dañados). |
| RF-PUR-07 | 170 | Iniciar la garantía de proveedor de cada unidad recibida. |
| RF-PUR-08 | 171 | Registrar la factura del proveedor y generar la cuenta por… |

### RF-POS

| ID | Línea | Resumen |
|---|---|---|
| RF-POS-01 | 176 | Registrar clientes (DNI/RUC/CE) escribiendo los datos con v… |
| RF-POS-02 | 177 | Abrir y cerrar caja con arqueo y diferencias. |
| RF-POS-03 | 178 | Vender desde la app Kotlin: buscar o escanear, agregar, exi… |
| RF-POS-04 | 179 | Aplicar descuentos según los límites del perfil (RF-SEC-05). |
| RF-POS-05 | 180 | Pagos mixtos: efectivo, tarjeta (terminal externo), transfe… |
| RF-POS-06 | 181 | Cotizaciones y separación de productos (reserva). |
| RF-POS-07 | 182 | Imprimir ticket en impresora térmica Bluetooth/red y enviar… |
| RF-POS-08 | 183 | Emitir boleta y factura electrónica firmadas con el certifi… |
| RF-POS-09 | 184 | Devoluciones y cambios con nota de crédito; la unidad vuelv… |
| RF-POS-10 | 185 | Anular venta dentro de los plazos permitidos con autorizaci… |
| RF-POS-11 | 186 | Operar en modo contingencia sin internet (ver §3.8). |
| RF-POS-12 | 187 | Comandos de voz en el POS (ver §3.9). |

### RF-WAR

| ID | Línea | Resumen |
|---|---|---|
| RF-WAR-01 | 192 | Al vender una unidad, crear automáticamente su garantía de… |
| RF-WAR-02 | 193 | Guardar la política aplicada como copia (si la política cam… |
| RF-WAR-03 | 194 | Calcular el estado: VIGENTE, POR_VENCER (≤ 30 días, configu… |
| RF-WAR-04 | 195 | Consultar la garantía por serie, IMEI, número de comprobant… |
| RF-WAR-05 | 196 | Registrar reclamos de garantía que generan una orden de ser… |
| RF-WAR-06 | 197 | Extender el fin de la garantía por los días que el equipo e… |
| RF-WAR-07 | 198 | Al reemplazar una unidad, transferir la garantía restante (… |
| RF-WAR-08 | 199 | Seguimiento de la garantía del proveedor para gestionar el… |
| RF-WAR-09 | 200 | Garantía de reparación (p. ej. 90 días) sobre el trabajo y… |
| RF-WAR-10 | 201 | Proceso diario que recalcula estados para las consultas, li… |
| RF-WAR-11 | 202 | Panel de garantías: por vencer, en reclamo, tiempo promedio… |
| RF-WAR-12 | 203 | El cliente consulta su garantía en la web con su comprobant… |

### RF-SRV

| ID | Línea | Resumen |
|---|---|---|
| RF-SRV-01 | 208 | Crear orden de servicio con datos del equipo, falla reporta… |
| RF-SRV-02 | 209 | Estados: RECIBIDO → DIAGNÓSTICO → PRESUPUESTO → APROBADO/RE… |
| RF-SRV-03 | 210 | Determinar automáticamente si la orden está cubierta por ga… |
| RF-SRV-04 | 211 | Presupuesto y aprobación del cliente (firma en pantalla o m… |
| RF-SRV-05 | 212 | Consumir repuestos desde el almacén de servicio técnico. |
| RF-SRV-06 | 213 | Notificar al cliente cambios de estado. |
| RF-SRV-07 | 214 | Cobrar el servicio desde el POS. |

### RF-OFF

| ID | Línea | Resumen |
|---|---|---|
| RF-OFF-01 | 219 | Detectar pérdida de conexión y pasar a modo contingencia, m… |
| RF-OFF-02 | 220 | Mantener en el dispositivo catálogo, precios, clientes frec… |
| RF-OFF-03 | 221 | Vender sin conexión: productos no serializados y unidades s… |
| RF-OFF-04 | 222 | Emitir comprobantes de contingencia con numeración de un bl… |
| RF-OFF-05 | 223 | Pagos sin conexión: efectivo y tarjeta con terminal autónom… |
| RF-OFF-06 | 224 | Cola local persistente de operaciones con clave de idempote… |
| RF-OFF-07 | 225 | Resolver conflictos (p. ej. unidad vendida dos veces) en un… |
| RF-OFF-08 | 226 | Limitar el modo contingencia: duración máxima de sesión (12… |
| RF-OFF-09 | 227 | Conteos de inventario y recepciones sin conexión, sincroniz… |
| RF-OFF-10 | 228 | Consultar garantías desde la caché local de la sucursal. |

### RF-VOZ

| ID | Línea | Resumen |
|---|---|---|
| RF-VOZ-01 | 233 | Activar la voz con botón de "pulsar para hablar" (nunca esc… |
| RF-VOZ-02 | 234 | Buscar productos por voz ("buscar iPhone 15 de 128"). |
| RF-VOZ-03 | 235 | Agregar al carrito por voz con cantidad ("agrega dos cargad… |
| RF-VOZ-04 | 236 | Consultar stock y precio ("¿cuántos Galaxy A55 hay?"). |
| RF-VOZ-05 | 237 | Consultar garantía ("garantía de la serie …" o "del IMEI …"… |
| RF-VOZ-06 | 238 | Quitar ítems, cambiar cantidad, vaciar carrito. |
| RF-VOZ-07 | 239 | Iniciar cobro y elegir medio de pago ("cobrar en efectivo")… |
| RF-VOZ-08 | 240 | Descuentos por voz solo dentro del límite del perfil y con… |
| RF-VOZ-09 | 241 | Mostrar la transcripción y la interpretación antes de ejecu… |
| RF-VOZ-10 | 242 | Funcionar sin conexión con reconocimiento en el dispositivo… |
| RF-VOZ-11 | 243 | Comandos conversacionales abiertos con asistente IA (requie… |

### RF-FIN

| ID | Línea | Resumen |
|---|---|---|
| RF-FIN-01 | 248 | Cuentas por cobrar y por pagar con vencimientos. |
| RF-FIN-02 | 249 | Ingresos y egresos de caja; flujo de caja por sucursal. |
| RF-FIN-03 | 250 | Exportar asientos/ventas/compras en formato para el softwar… |

### RF-REP

| ID | Línea | Resumen |
|---|---|---|
| RF-REP-01 | 251 | Reportes de ventas, márgenes, inventario valorizado, rotaci… |
| RF-REP-02 | 252 | Panel gerencial web y móvil (ventas del día, ticket promedi… |
| RF-REP-03 | 253 | Proyecciones básicas en la app: ventas proyectadas del mes… |
| RF-REP-04 | 254 | Predicción de demanda con modelos estadísticos/ML y explica… |

### RF-REM

| ID | Línea | Resumen |
|---|---|---|
| RF-REM-01 | 267 | Registrar colaboradores: documento, nombre, sucursal, cargo… |
| RF-REM-02 | 268 | Asignar a cada colaborador un esquema de remuneración (FIJO… |
| RF-REM-03 | 269 | Atribuir cada venta a uno o más vendedores con porcentaje d… |
| RF-REM-04 | 270 | Configurar políticas de comisión versionadas según las polí… |
| RF-REM-05 | 271 | Calcular la comisión al confirmar cada venta (las de contin… |
| RF-REM-06 | 272 | Comisión de técnicos sobre la mano de obra cobrada en órden… |
| RF-REM-07 | 273 | Reglas de la política: productos o categorías sin comisión… |
| RF-REM-08 | 274 | Liquidar por periodo (mensual por defecto; quincenal config… |
| RF-REM-09 | 275 | Garantizar el mínimo legal: si un colaborador con esquema P… |
| RF-REM-10 | 276 | Exportar la liquidación (CSV/Excel) con detalle por colabor… |
| RF-REM-11 | 277 | Comisión ganada individual (app): tras autenticarse, cada v… |
| RF-REM-12 | 278 | Comisión ganada individual (web): tabla por vendedor con ve… |
| RF-REM-13 | 279 | Simular una política nueva sobre las ventas de un periodo a… |
| RF-REM-14 | 280 | Comisión por venta: al confirmarse cada venta, el sistema i… |

### RF-MKT

| ID | Línea | Resumen |
|---|---|---|
| RF-MKT-01 | 289 | Campañas: crear, editar, pausar y cerrar campañas con objet… |
| RF-MKT-02 | 290 | Registrar la inversión de cada campaña por canal y periodo… |
| RF-MKT-03 | 291 | WhatsApp Business (Cloud API): recibir los mensajes por un… |
| RF-MKT-04 | 292 | Meta: recibir los mensajes de Facebook Messenger e Instagra… |
| RF-MKT-05 | 293 | TikTok: recibir los leads de los formularios de TikTok Lead… |
| RF-MKT-06 | 294 | Atribución del lead a canal y campaña: por la referencia de… |
| RF-MKT-07 | 295 | Bot de IA, respuestas: responder en español (Perú), en el c… |
| RF-MKT-08 | 296 | Bot de IA, calificación: obtener en la conversación el prod… |
| RF-MKT-09 | 297 | Derivación a un vendedor: cuando el cliente lo pide, cuando… |
| RF-MKT-10 | 298 | Asignación: repartir los leads entre los vendedores de la s… |
| RF-MKT-11 | 299 | Bandeja de leads (web): lista con filtros por estado, canal… |
| RF-MKT-12 | 300 | "Mis leads" en la app: el vendedor ve y atiende sus leads a… |
| RF-MKT-13 | 301 | Conversión y atribución a la venta: al confirmarse una vent… |
| RF-MKT-14 | 302 | Seguimiento: enviar mensajes de seguimiento con plantillas… |
| RF-MKT-15 | 303 | Panel de marketing: leads por canal y campaña, embudo por e… |
| RF-MKT-16 | 304 | Configuración del bot sin programar: tono, mensaje de bienv… |
| RF-MKT-17 | 305 | Proyección, canal web y tienda física (fuera del MVP): form… |
| RF-MKT-18 | 306 | Separación por el bot: a pedido del lead, el bot solicita u… |
| RF-MKT-19 | 307 | Confirmación del adelanto: el pago se verifica por la pasar… |
| RF-MKT-20 | 308 | Prioridad por separación: un lead con separación confirmada… |
| RF-MKT-21 | 309 | Perfil de contacto: guardar a toda persona que escribe, dej… |
| RF-MKT-22 | 310 | Clasificación de contactos: clasificar de forma automática… |
| RF-MKT-23 | 311 | Segmentos: crear segmentos dinámicos por reglas combinables… |
| RF-MKT-24 | 312 | Activación de remarketing: enviar campañas de WhatsApp con… |

### RNF

| ID | Línea | Resumen |
|---|---|---|
| RNF-01 | 332 | Rendimiento API: p95 < 300 ms en consultas de catálogo, sto… |
| RNF-02 | 333 | Rendimiento POS: Agregar ítem por escaneo < 300 ms; venta c… |
| RNF-03 | 334 | Voz: Transcripción + interpretación < 1,5 s; precisión de i… |
| RNF-04 | 335 | Disponibilidad: 99,5 % mensual del backend en horario comer… |
| RNF-05 | 336 | Continuidad: Las sucursales venden hasta 72 h sin conexión… |
| RNF-06 | 337 | Integridad: Cero ventas duplicadas por reintentos (idempote… |
| RNF-07 | 338 | Respaldo: RPO ≤ 15 min (WAL/PITR), RTO ≤ 4 h; prueba de res… |
| RNF-08 | 339 | Seguridad: Cumplir OWASP ASVS 4.x nivel 2; TLS 1.2+; datos… |
| RNF-09 | 340 | Sesiones: Web: inactividad 30 min; POS: sesión de turno máx… |
| RNF-10 | 341 | Auditoría: Registros de auditoría inalterables (encadenados… |
| RNF-11 | 342 | Privacidad: Cumplir la Ley 29733 y su reglamento (consentim… |
| RNF-12 | 343 | Usabilidad: Venta típica en ≤ 5 toques sin contar el PIN de… |
| RNF-13 | 344 | Accesibilidad: Web WCAG 2.2 AA; app con tamaños táctiles ≥… |
| RNF-14 | 345 | Compatibilidad: Web: últimas 2 versiones de Chrome, Edge y… |
| RNF-15 | 346 | Mantenibilidad: Cobertura de pruebas ≥ 80 % en dominio/apli… |
| RNF-16 | 347 | Observabilidad: Trazas, métricas y logs correlacionados (Op… |
| RNF-17 | 348 | Escalabilidad: Soportar 10 sucursales, 50 dispositivos POS… |
| RNF-18 | 349 | Localización: Español (Perú), zona horaria America/Lima, mo… |
| RNF-19 | 350 | Exactitud de remuneraciones: Comisiones exactas al céntimo… |
| RNF-20 | 351 | Confidencialidad de remuneraciones: Sueldos y comisiones so… |
| RNF-21 | 352 | Autenticación del vendedor: Paso de autenticación ≤ 4 s con… |
| RNF-22 | 353 | Autorización: El 100 % de los casos de uso y endpoints decl… |
| RNF-23 | 354 | Componentes reutilizables: Toda pantalla web se arma con la… |
| RNF-24 | 355 | Buenas prácticas de código: Principios SOLID y código limpi… |
| RNF-25 | 356 | Tiempo de respuesta del bot: El webhook acusa recibo en ≤ 2… |
| RNF-26 | 357 | Calidad del bot: En el conjunto de evaluación de 200 conver… |
| RNF-27 | 358 | Privacidad, seguridad y costo del canal: Ley 29733: aviso d… |
| RNF-28 | 359 | Separaciones con adelanto: Verificación del adelanto ≤ 15 m… |
| RNF-29 | 360 | Validación en dos capas: Todo dato que entra al sistema se… |

### CU

| ID | Línea | Resumen |
|---|---|---|
| CU-01 | 368 | Vender en el POS (en línea) |
| CU-02 | 378 | Vender en modo contingencia |
| CU-03 | 388 | Venta por comandos de voz |
| CU-04 | 396 | Recibir mercadería con series |
| CU-05 | 399 | Consultar garantía |
| CU-06 | 402 | Registrar reclamo de garantía |
| CU-07 | 405 | Actualización diaria de estados de garantía |
| CU-08 | 408 | Iniciar sesión y autorizar |
| CU-09 | 411 | Autorización de supervisor |
| CU-10 | 414 | Abrir y cerrar caja |
| CU-11 | 417 | Transferir y contar inventario |
| CU-12 | 420 | Resolver conflictos de sincronización |
| CU-13 | 423 | Consultar proyecciones en la app |
| CU-14 | 426 | Gestionar orden de servicio |
| CU-15 | 429 | Configurar el esquema de remuneración |
| CU-16 | 439 | Liquidar remuneraciones del periodo |
| CU-17 | 450 | Autenticar al vendedor de la venta |
| CU-18 | 460 | Consultar mis comisiones |
| CU-19 | 469 | Administrar perfiles y permisos |
| CU-20 | 479 | Atender un lead con el bot de IA |
| CU-21 | 489 | Tomar, atender y convertir un lead |
| CU-22 | 499 | Gestionar una campaña y medir sus resultados |
| CU-23 | 509 | Separar un producto con adelanto desde el bot |
| CU-24 | 519 | Segmentar contactos y hacer remarketing |
| CU-25 | 529 | Gestionar el stock mínimo y atender los avisos de stock bajo |

### RN

| ID | Línea | Resumen |
|---|---|---|
| RN-01 | 545 | Una unidad serializada solo puede estar en una venta confir… |
| RN-02 | 546 | El stock no serializado no puede quedar negativo en línea… |
| RN-03 | 547 | La garantía de venta inicia en la fecha de entrega al clien… |
| RN-04 | 548 | Si "extender por reparación" está activo, el fin de la gara… |
| RN-05 | 549 | Una garantía POR_VENCER es la que tiene ≤ 30 días restantes… |
| RN-06 | 550 | Descuentos > límite del perfil requieren autorización de un… |
| RN-07 | 551 | Las devoluciones generan nota de crédito; nunca se elimina… |
| RN-08 | 552 | Cada dispositivo POS recibe bloques de numeración de contin… |
| RN-09 | 553 | Los comandos de voz nunca confirman un pago, una anulación… |
| RN-10 | 554 | Toda operación de escritura del POS lleva una clave de idem… |
| RN-11 | 555 | El costo de una unidad serializada es el de su recepción; p… |
| RN-12 | 556 | Los precios en USD se convierten con el tipo de cambio del… |
| RN-13 | 557 | Cada colaborador tiene un solo esquema de remuneración vige… |
| RN-14 | 558 | La comisión se calcula con la política vigente en la fecha… |
| RN-15 | 559 | La base comisionable por defecto es la venta neta sin IGV y… |
| RN-16 | 560 | Una devolución o anulación revierte la comisión en el perio… |
| RN-17 | 561 | El reparto de una venta entre vendedores suma 100 %. |
| RN-18 | 562 | El sueldo fijo se prorratea por días calendario trabajados… |
| RN-19 | 563 | Si el bruto de un colaborador con jornada completa es menor… |
| RN-20 | 564 | Ninguna venta se confirma sin la autenticación de cada vend… |
| RN-21 | 565 | Solo genera comisión el vendedor autenticado en la venta. U… |
| RN-22 | 566 | La comisión "ganada" incluye solo ventas confirmadas por el… |
| RN-23 | 567 | Denegación por defecto: un usuario solo usa los módulos y a… |
| RN-24 | 568 | "Ver" es requisito de cualquier otra acción del mismo módul… |
| RN-25 | 569 | Siempre hay al menos un usuario activo con acceso a Adminis… |
| RN-26 | 570 | Separación de funciones: al guardar un perfil que combina a… |
| RN-27 | 571 | "Eliminar" solo aplica a registros maestros sin movimientos… |
| RN-28 | 572 | Sin escalada de privilegios: quien administra perfiles por… |
| RN-29 | 573 | Un contacto (teléfono en formato E.164 o el identificador d… |
| RN-30 | 574 | El bot nunca ofrece descuentos ni promete precios distintos… |
| RN-31 | 575 | El bot se identifica como asistente automático en el primer… |
| RN-32 | 576 | Cuando un vendedor toma una conversación, el bot deja de re… |
| RN-33 | 577 | Los mensajes de seguimiento fuera de la ventana de 24 h de… |
| RN-34 | 578 | Una venta se atribuye como máximo a un lead y a la campaña… |
| RN-35 | 579 | Estados del lead: NUEVO → EN_CONVERSACION (bot) → CALIFICAD… |
| RN-36 | 580 | Política de separación (parámetros por categoría): adelanto… |
| RN-37 | 581 | Una separación se confirma solo con pago verificado por la… |
| RN-38 | 582 | Mientras la separación está vigente, el precio queda congel… |
| RN-39 | 583 | Remarketing solo a contactos con consentimiento de remarket… |
| RN-40 | 584 | Recurrencia del contacto: NUEVO (un solo lead, sin compras)… |
| RN-41 | 585 | Aviso de stock bajo: se abre cuando el disponible de un pro… |
| RN-42 | 586 | Las sugerencias de mínimo, reposición y descarte (RF-INV-11… |

## ADR en `docs/adr/`

| Archivo | Título |
|---|---|
| `docs/adr/ADR-001-monolito-modular-spring-modulith.md` | ADR-001 Monolito modular con Spring Modulith y arquitectura… |
| `docs/adr/ADR-002-angular-web.md` | ADR-002 Angular para la web: ERP de back-office y, en la Fa… |
| `docs/adr/ADR-003-kotlin-compose-app.md` | ADR-003 App nativa en Kotlin con Jetpack Compose para POS… |
| `docs/adr/ADR-004-keycloak-bff.md` | ADR-004 Keycloak como proveedor de identidad; patrón BFF pa… |
| `docs/adr/ADR-005-offline-first-operaciones-idempotentes.md` | ADR-005 App offline-first con sincronización por operacione… |
| `docs/adr/ADR-006-voz-gramatica-local.md` | ADR-006 Comandos de voz con reconocimiento solo en el dispo… |
| `docs/adr/ADR-007-ose-pse-contingencia.md` | ADR-007 Comprobantes electrónicos firmados en el backend co… |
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
