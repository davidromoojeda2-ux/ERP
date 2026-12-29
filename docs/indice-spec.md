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

### `docs/01-especificacion-tecnica.md` (782 líneas)

| Líneas | Sección |
|---|---|
| 12–77 | 1. Introducción |
| 14–16 |   1.1 Propósito |
| 17–19 |   1.2 Alcance |
| 20–31 |   1.3 Decisiones fijadas por el negocio |
| 32–77 |   1.4 Glosario |
| 78–105 | 2. Descripción general |
| 80–97 |   2.1 Actores |
| 98–105 |   2.2 Supuestos y restricciones |
| 106–362 | 3. Requisitos funcionales |
| 110–135 |   3.1 Identidad, seguridad y auditoría (SEC) |
| 136–151 |   3.2 Catálogo y precios (CAT) |
| 152–166 |   3.3 Inventario (INV) |
| 167–178 |   3.4 Compras y recepción (PUR) |
| 179–194 |   3.5 Clientes, ventas y POS (POS) |
| 195–210 |   3.6 Garantías (WAR) — seguimiento de plazos |
| 211–221 |   3.7 Servicio técnico (SRV) |
| 222–235 |   3.8 Resiliencia ante desconexión (OFF) |
| 236–250 |   3.9 Comandos de voz en el POS (VOZ) |
| 251–261 |   3.10 Finanzas, reportes y proyecciones (FIN/REP) |
| 262–289 |   3.11 Personal y remuneraciones (REM) |
| 290–321 |   3.12 Marketing y leads por canal con bots de IA (MKT) — str… |
| 322–331 |   3.13 Fases posteriores (resumen) |
| 332–345 |   3.14 Lectura con la cámara y documentos (DOC), Fase 2 |
| 346–362 |   3.15 Paquetes y licencia de la instalación (LIC) |
| 363–399 | 4. Requisitos no funcionales |
| 400–604 | 5. Casos de uso |
| 404–413 |   CU-01 Vender en el POS (en línea) |
| 414–423 |   CU-02 Vender en modo contingencia |
| 424–431 |   CU-03 Venta por comandos de voz |
| 432–434 |   CU-04 Recibir mercadería con series |
| 435–437 |   CU-05 Consultar garantía |
| 438–440 |   CU-06 Registrar reclamo de garantía |
| 441–443 |   CU-07 Actualización diaria de estados de garantía |
| 444–446 |   CU-08 Iniciar sesión y autorizar |
| 447–449 |   CU-09 Autorización de supervisor |
| 450–452 |   CU-10 Abrir y cerrar caja |
| 453–455 |   CU-11 Transferir y contar inventario |
| 456–465 |   CU-12 Resolver conflictos de sincronización |
| 466–468 |   CU-13 Consultar proyecciones en la app |
| 469–482 |   CU-14 Gestionar orden de servicio |
| 483–492 |   CU-15 Configurar el esquema de remuneración |
| 493–503 |   CU-16 Liquidar remuneraciones del periodo |
| 504–513 |   CU-17 Autenticar al vendedor de la venta |
| 514–522 |   CU-18 Consultar mis comisiones |
| 523–532 |   CU-19 Administrar perfiles y permisos |
| 533–542 |   CU-20 Atender un lead con el bot de IA |
| 543–552 |   CU-21 Tomar, atender y convertir un lead |
| 553–562 |   CU-22 Gestionar una campaña y medir sus resultados |
| 563–572 |   CU-23 Separar un producto con adelanto desde el bot |
| 573–582 |   CU-24 Segmentar contactos y hacer remarketing |
| 583–592 |   CU-25 Gestionar el stock mínimo y atender los avisos de sto… |
| 593–604 |   CU-26 Identificar o registrar un producto con la cámara |
| 605–656 | 6. Reglas de negocio |
| 657–750 | 7. Plan de entregas, prioridades y calendario |
| 659–669 |   7.1 Fases (prioridad: sistema interno primero) |
| 670–710 |   7.2 Calendario detallado |
| 711–735 |   7.2.1 Stream H: marketing y leads con bots de IA (paralelo… |
| 736–745 |   7.3 Hitos y criterios de aceptación de la Fase 1 |
| 746–750 |   7.4 Definición de terminado |
| 751–782 | 8. Matriz de trazabilidad (extracto) |

### `docs/02-diseno-sistema.md` (880 líneas)

| Líneas | Sección |
|---|---|
| 12–48 | 1. Vista general |
| 40–48 |   1.1 Principios |
| 49–257 | 2. Backend |
| 51–114 |   2.1 Módulos (Spring Modulith) |
| 115–142 |   2.2 Estructura interna de un módulo |
| 143–179 |   2.3 Eventos de dominio principales |
| 180–257 |   2.4 Persistencia |
| 258–361 | 3. Capa de seguridad: autenticación y autorización |
| 262–280 |   3.1 Autenticación |
| 281–324 |   3.2 Autorización |
| 325–348 |   3.3 Autenticación del vendedor en cada venta |
| 349–361 |   3.4 Protección de datos y plataforma |
| 362–431 | 4. Plan de resiliencia ante desconexión de internet |
| 364–372 |   4.1 Niveles de defensa |
| 373–391 |   4.2 Qué funciona sin conexión |
| 392–394 |   4.3 Por qué el riesgo de doble venta es bajo |
| 395–419 |   4.4 Protocolo de sincronización |
| 420–424 |   4.5 Numeración de contingencia |
| 425–431 |   4.6 Pruebas de resiliencia |
| 432–467 | 5. Motor de garantías |
| 436–442 |   5.1 Tipos |
| 443–460 |   5.2 Cálculo |
| 461–467 |   5.3 Consulta, listados y panel (solo lectura) |
| 468–545 | 6. Motor de remuneraciones (sueldo fijo, por porcentaje o m… |
| 472–482 |   6.1 Esquemas |
| 483–502 |   6.2 Políticas de comisión |
| 503–522 |   6.3 Devengo (al confirmar la venta) |
| 523–535 |   6.4 Liquidación del periodo |
| 536–545 |   6.5 Pantallas |
| 546–588 | 7. Comandos de voz en el POS |
| 550–565 |   7.1 Arquitectura en la app |
| 566–580 |   7.2 Gramática inicial |
| 581–588 |   7.3 UX y privacidad |
| 589–613 | 8. App Kotlin (POS, inventario, proyecciones) |
| 614–634 | 9. Web Angular (ERP / back-office) |
| 635–654 | 10. Integraciones |
| 655–706 | 11. Despliegue, operación y calidad |
| 673–685 |   11.1 Buenas prácticas de código (RNF-23, RNF-24) |
| 686–706 |   11.2 Validación en dos capas (RNF-29) |
| 707–740 | 12. Registro de decisiones (ADRs en docs/adr/) |
| 741–844 | 13. Marketing y leads con bots de IA (stream H, ADR-016) |
| 745–768 |   13.1 Piezas |
| 769–775 |   13.2 Flujo de un mensaje |
| 776–783 |   13.3 Bot: salvaguardas y evaluación |
| 784–788 |   13.4 Asignación y SLA |
| 789–795 |   13.5 Atribución |
| 796–804 |   13.6 Pantallas |
| 805–812 |   13.7 Proyección: canal web y tienda física (fuera del MVP) |
| 813–822 |   13.8 Seguridad, privacidad y costos |
| 823–833 |   13.9 Separaciones con adelanto (CU-23) |
| 834–844 |   13.10 Contactos, clasificación y remarketing (CU-24) |
| 845–880 | 14. Stock mínimo, avisos de stock bajo y sugerencias (RF-IN… |
| 848–852 |   14.1 Mínimo y disponible |
| 853–859 |   14.2 Detección y aviso |
| 860–863 |   14.3 Push y resumen diario (notifications) |
| 864–874 |   14.4 Sugerencias (reports, RF-INV-11) |
| 875–877 |   14.5 Sin movimiento |
| 878–880 |   14.6 Pantallas y contratos |

### `docs/03-plan-orquestacion.md` (380 líneas)

| Líneas | Sección |
|---|---|
| 11–22 | 1. Idea central |
| 23–66 | 2. Estructura de los repositorios |
| 67–149 | 3. Flujos de trabajo paralelos (workstreams) |
| 80–91 |   3.1 Ritmo dentro de un sprint |
| 92–119 |   3.2 Camino crítico de la Fase 1 |
| 120–149 |   3.3 Orden de los prototipos para ERP 1.0 |
| 150–199 | 4. Definición de "historia lista para agente" |
| 183–199 |   4.1 Especificación en el repositorio con Spec Kit (ADR-013) |
| 200–325 | 5. Agentes y herramientas |
| 202–220 |   5.1 Subagentes especializados (.claude/agents/) |
| 221–238 |   5.2 Comandos/skills de andamiaje |
| 239–247 |   5.3 Hooks y guardas automáticas (.claude/settings.json + CI) |
| 248–259 |   5.3.1 Versionado y commits |
| 260–264 |   5.3.2 Avisos |
| 265–272 |   5.4 Servidores MCP útiles para el desarrollo |
| 273–299 |   5.5 Orquestación de sesiones paralelas |
| 300–325 |   5.6 Pruebas de navegador con Playwright (Python) |
| 326–341 | 6. Aceleradores técnicos |
| 342–354 | 7. Plan de arranque (Sprints 1–2) |
| 355–368 | 8. Métricas de la orquestación |
| 369–380 | 9. Riesgos de acelerar con agentes y cómo controlarlos |

### `docs/04-direccion-visual-v2.md` (211 líneas)

| Líneas | Sección |
|---|---|
| 10–14 | Brief |
| 15–17 | Por qué cambiar la v1 |
| 18–20 | Concepto: el mundo de la etiqueta técnica |
| 21–30 | Marca (2.6, aprobada el 2026-12-21) |
| 31–88 | Tokens |
| 55–88 |   Jerarquía del color (2.8, aprobada el 2026-12-26) |
| 89–172 | Formas suaves (2.4, aprobadas el 2026-12-08) |
| 173–198 | Layout |
| 199–205 | Principios |
| 206–211 | Revisión frente al brief (antes de construir) |

## IDs definidos en `docs/01-especificacion-tecnica.md` (268)

Para leer la definición: `Read` en la línea indicada (una fila de tabla o el título del CU).


### RF-SEC

| ID | Línea | Resumen |
|---|---|---|
| RF-SEC-01 | 113 | Iniciar sesión con usuario y contraseña mediante OpenID Con… |
| RF-SEC-02 | 114 | MFA obligatorio (TOTP) para todo usuario con un perfil que… |
| RF-SEC-03 | 115 | Perfiles configurables: el Administrador (o quien él design… |
| RF-SEC-04 | 116 | Restringir datos por sucursal: un usuario solo ve/opera las… |
| RF-SEC-05 | 117 | Límites por monto: descuento máximo, anulación y devolución… |
| RF-SEC-06 | 118 | Autorización de supervisor en el POS mediante PIN o escaneo… |
| RF-SEC-07 | 119 | Registrar y aprobar dispositivos POS; revocar un dispositiv… |
| RF-SEC-08 | 120 | Desbloqueo del POS con PIN personal tras un inicio de sesió… |
| RF-SEC-09 | 121 | Bloqueo de cuenta por intentos fallidos y política de contr… |
| RF-SEC-10 | 122 | Registro de auditoría inmutable de operaciones sensibles (q… |
| RF-SEC-11 | 123 | Cerrar sesiones activas de un usuario (al despedirlo o perd… |
| RF-SEC-12 | 124 | Cuentas de servicio para integraciones (client credentials)… |
| RF-SEC-13 | 125 | Autenticación del vendedor en cada venta: antes de confirma… |
| RF-SEC-14 | 126 | Bloquear al vendedor en el dispositivo tras 5 PIN fallidos… |
| RF-SEC-15 | 127 | Módulos y acciones por perfil: en cada perfil, el Administr… |
| RF-SEC-16 | 128 | Interfaz según permisos: la web y la app muestran en el men… |
| RF-SEC-17 | 129 | Cambios sin desplegar y auditados: crear, cambiar o asignar… |
| RF-SEC-18 | 130 | Salvaguardas: siempre queda al menos un usuario activo con… |
| RF-SEC-19 | 131 | Ayudas para el Administrador: edición de un módulo a la vez… |
| RF-SEC-20 | 132 | Designar quién más administra perfiles: el Administrador pu… |
| RF-SEC-21 | 133 | Mi cuenta: cada usuario, en la web y en la app, cambia su c… |
| RF-SEC-22 | 134 | Recuperar la contraseña: quien la olvidó pide una temporal… |

### RF-CAT

| ID | Línea | Resumen |
|---|---|---|
| RF-CAT-01 | 139 | Gestionar categorías jerárquicas, marcas y atributos por ca… |
| RF-CAT-02 | 140 | Gestionar productos con variantes, imágenes, código de barr… |
| RF-CAT-03 | 141 | Indicar el modo de seguimiento del producto: sin serie, ser… |
| RF-CAT-04 | 142 | Definir la política de garantía por producto, marca o categ… |
| RF-CAT-05 | 143 | Listas de precios (público, mayorista, web) en PEN o USD, c… |
| RF-CAT-06 | 144 | Tipo de cambio diario registrado y usado en ventas en USD. |
| RF-CAT-07 | 145 | Afectación tributaria por producto (gravado, exonerado, ina… |
| RF-CAT-08 | 146 | Búsqueda por texto, código de barras, SKU y atributos. |
| RF-CAT-09 | 147 | Importación masiva de productos desde Excel/CSV con validac… |
| RF-CAT-10 | 148 | Cambiar precios por porcentaje: subir o bajar hasta 50 % lo… |
| RF-CAT-11 | 149 | Ver el costo (RN-11) y la ganancia sin IGV de cada precio c… |
| RF-CAT-12 | 150 | El Administrador y el Comprador llevan el catálogo. El Comp… |

### RF-INV

| ID | Línea | Resumen |
|---|---|---|
| RF-INV-01 | 155 | Gestionar sucursales y almacenes (tienda, depósito, servici… |
| RF-INV-02 | 156 | Registrar unidades serializadas con estado (DISPONIBLE, RES… |
| RF-INV-03 | 157 | Validar formato de IMEI (15 dígitos, Luhn) y unicidad de se… |
| RF-INV-04 | 158 | Registrar movimientos (entrada, salida, ajuste, transferenc… |
| RF-INV-05 | 159 | Kárdex valorizado por producto y almacén (costo promedio po… |
| RF-INV-06 | 160 | Transferencias entre almacenes con estados (SOLICITADA, EN_… |
| RF-INV-07 | 161 | Conteos cíclicos y totales con app (escaneo), diferencias y… |
| RF-INV-08 | 162 | Reservas con vencimiento automático: una reserva para una v… |
| RF-INV-09 | 163 | Stock mínimo y avisos de stock bajo: stock mínimo por produ… |
| RF-INV-10 | 164 | Consultar historial completo de una unidad por serie/IMEI (… |
| RF-INV-11 | 165 | Sugerencias según las ventas: con la venta promedio de los… |

### RF-PUR

| ID | Línea | Resumen |
|---|---|---|
| RF-PUR-01 | 170 | Gestionar proveedores (RUC, contactos, condiciones de pago… |
| RF-PUR-02 | 171 | Registrar cotizaciones y compararlas. |
| RF-PUR-03 | 172 | Crear órdenes de compra con estados y aprobación por monto. |
| RF-PUR-04 | 173 | Recibir mercadería total o parcial contra una OC. |
| RF-PUR-05 | 174 | Capturar series/IMEI por escáner (app) durante la recepción… |
| RF-PUR-06 | 175 | Registrar diferencias (faltantes, sobrantes, dañados). |
| RF-PUR-07 | 176 | Iniciar la garantía de proveedor de cada unidad recibida. |
| RF-PUR-08 | 177 | Registrar la factura del proveedor y generar la cuenta por… |

### RF-POS

| ID | Línea | Resumen |
|---|---|---|
| RF-POS-01 | 182 | Registrar clientes (DNI/RUC/CE) escribiendo los datos con v… |
| RF-POS-02 | 183 | Abrir y cerrar caja con arqueo y diferencias. |
| RF-POS-03 | 184 | Vender desde la app Kotlin: buscar o escanear, agregar, exi… |
| RF-POS-04 | 185 | Aplicar descuentos según los límites del perfil (RF-SEC-05)… |
| RF-POS-05 | 186 | Pagos mixtos: efectivo, tarjeta (terminal externo), transfe… |
| RF-POS-06 | 187 | Cotizaciones y separación de productos (reserva). |
| RF-POS-07 | 188 | Imprimir ticket en impresora térmica Bluetooth/red y enviar… |
| RF-POS-08 | 189 | Emitir boleta y factura electrónica firmadas con el certifi… |
| RF-POS-09 | 190 | Devoluciones y cambios con nota de crédito; la unidad vuelv… |
| RF-POS-10 | 191 | Anular una venta completa solo el mismo día de la venta (Am… |
| RF-POS-11 | 192 | Operar en modo contingencia sin internet (ver §3.8). |
| RF-POS-12 | 193 | Comandos de voz en el POS (ver §3.9). |

### RF-WAR

| ID | Línea | Resumen |
|---|---|---|
| RF-WAR-01 | 198 | Al vender una unidad, crear automáticamente su garantía de… |
| RF-WAR-02 | 199 | Guardar la política aplicada como copia (si la política cam… |
| RF-WAR-03 | 200 | Calcular el estado: VIGENTE, POR_VENCER (≤ 30 días, configu… |
| RF-WAR-04 | 201 | Consultar la garantía por serie, IMEI, número de comprobant… |
| RF-WAR-05 | 202 | Registrar reclamos de garantía que generan una orden de ser… |
| RF-WAR-06 | 203 | Extender el fin de la garantía por los días que el equipo e… |
| RF-WAR-07 | 204 | Al reemplazar una unidad, transferir la garantía restante (… |
| RF-WAR-08 | 205 | Seguimiento de la garantía del proveedor para gestionar el… |
| RF-WAR-09 | 206 | Garantía de reparación (p. ej. 90 días) sobre el trabajo y… |
| RF-WAR-10 | 207 | Proceso diario que recalcula estados para las consultas, li… |
| RF-WAR-11 | 208 | Panel de garantías: por vencer, en reclamo, tiempo promedio… |
| RF-WAR-12 | 209 | El cliente consulta su garantía en la web con su comprobant… |

### RF-SRV

| ID | Línea | Resumen |
|---|---|---|
| RF-SRV-01 | 214 | Crear orden de servicio con datos del equipo, falla reporta… |
| RF-SRV-02 | 215 | Estados: RECIBIDO → DIAGNÓSTICO → PRESUPUESTO → APROBADO/RE… |
| RF-SRV-03 | 216 | Determinar automáticamente si la orden está cubierta por ga… |
| RF-SRV-04 | 217 | Presupuesto y aprobación del cliente (firma en pantalla o m… |
| RF-SRV-05 | 218 | Consumir repuestos desde el almacén de servicio técnico. |
| RF-SRV-06 | 219 | Notificar al cliente cambios de estado. |
| RF-SRV-07 | 220 | Cobrar el servicio desde el POS: la caja ve las reparacione… |

### RF-OFF

| ID | Línea | Resumen |
|---|---|---|
| RF-OFF-01 | 225 | Detectar pérdida de conexión y pasar a modo contingencia, m… |
| RF-OFF-02 | 226 | Mantener en el dispositivo catálogo, precios, clientes frec… |
| RF-OFF-03 | 227 | Vender sin conexión: productos no serializados y unidades s… |
| RF-OFF-04 | 228 | Emitir comprobantes de contingencia con numeración de un bl… |
| RF-OFF-05 | 229 | Pagos sin conexión: efectivo y tarjeta con terminal autónom… |
| RF-OFF-06 | 230 | Cola local persistente de operaciones con clave de idempote… |
| RF-OFF-07 | 231 | Resolver conflictos (p. ej. unidad vendida dos veces) en un… |
| RF-OFF-08 | 232 | Limitar el modo contingencia: duración máxima de sesión (12… |
| RF-OFF-09 | 233 | Conteos de inventario y recepciones sin conexión, sincroniz… |
| RF-OFF-10 | 234 | Consultar garantías desde la caché local de la sucursal. |

### RF-VOZ

| ID | Línea | Resumen |
|---|---|---|
| RF-VOZ-01 | 239 | Activar la voz con botón de "pulsar para hablar" (nunca esc… |
| RF-VOZ-02 | 240 | Buscar productos por voz ("buscar iPhone 15 de 128"). |
| RF-VOZ-03 | 241 | Agregar al carrito por voz con cantidad ("agrega dos cargad… |
| RF-VOZ-04 | 242 | Consultar stock y precio ("¿cuántos Galaxy A55 hay?"). |
| RF-VOZ-05 | 243 | Consultar garantía ("garantía de la serie …" o "del IMEI …"… |
| RF-VOZ-06 | 244 | Quitar ítems, cambiar cantidad, vaciar carrito. |
| RF-VOZ-07 | 245 | Iniciar cobro y elegir medio de pago ("cobrar en efectivo")… |
| RF-VOZ-08 | 246 | Descuentos por voz solo dentro del límite del perfil y con… |
| RF-VOZ-09 | 247 | Mostrar la transcripción y la interpretación antes de ejecu… |
| RF-VOZ-10 | 248 | Funcionar sin conexión con reconocimiento en el dispositivo… |
| RF-VOZ-11 | 249 | Comandos conversacionales abiertos con asistente IA (requie… |

### RF-FIN

| ID | Línea | Resumen |
|---|---|---|
| RF-FIN-01 | 254 | Cuentas por cobrar y por pagar con vencimientos. El Contado… |
| RF-FIN-02 | 255 | Ingresos y egresos de caja; flujo de caja por sucursal. |
| RF-FIN-03 | 256 | Exportar asientos/ventas/compras en formato para el softwar… |

### RF-REP

| ID | Línea | Resumen |
|---|---|---|
| RF-REP-01 | 257 | Reportes de ventas, márgenes, inventario valorizado, rotaci… |
| RF-REP-02 | 258 | Panel gerencial web y móvil: ventas del día, frente a ayer… |
| RF-REP-03 | 259 | Proyecciones básicas en la app: ventas proyectadas del mes… |
| RF-REP-04 | 260 | Predicción de demanda con modelos estadísticos/ML y explica… |

### RF-REM

| ID | Línea | Resumen |
|---|---|---|
| RF-REM-01 | 273 | Registrar colaboradores: documento, nombre, sucursal, cargo… |
| RF-REM-02 | 274 | Asignar a cada colaborador un esquema de remuneración (FIJO… |
| RF-REM-03 | 275 | Atribuir cada venta a uno o más vendedores con porcentaje d… |
| RF-REM-04 | 276 | Configurar (el Administrador) políticas de comisión version… |
| RF-REM-05 | 277 | Calcular la comisión al confirmar cada venta (las de contin… |
| RF-REM-06 | 278 | Comisión de técnicos sobre la mano de obra cobrada en órden… |
| RF-REM-07 | 279 | Reglas de la política: productos o categorías sin comisión… |
| RF-REM-08 | 280 | Liquidar por periodo (mensual por defecto; quincenal config… |
| RF-REM-09 | 281 | Complemento a la RMV como parámetro, apagado por decisión d… |
| RF-REM-10 | 282 | Exportar la liquidación (CSV/Excel) con detalle por colabor… |
| RF-REM-11 | 283 | Comisión ganada individual (app): tras autenticarse, cada v… |
| RF-REM-12 | 284 | Comisión ganada individual (web): tabla por vendedor con ve… |
| RF-REM-13 | 285 | Simular una política nueva sobre las ventas de un periodo a… |
| RF-REM-14 | 286 | Comisión por venta: al confirmarse cada venta, el sistema i… |

### RF-MKT

| ID | Línea | Resumen |
|---|---|---|
| RF-MKT-01 | 295 | Campañas: crear, editar, pausar y cerrar campañas con objet… |
| RF-MKT-02 | 296 | Registrar la inversión de cada campaña por canal y periodo… |
| RF-MKT-03 | 297 | WhatsApp Business (Cloud API): recibir los mensajes por un… |
| RF-MKT-04 | 298 | Meta: recibir los mensajes de Facebook Messenger e Instagra… |
| RF-MKT-05 | 299 | TikTok: recibir los leads de los formularios de TikTok Lead… |
| RF-MKT-06 | 300 | Atribución del lead a canal y campaña: por la referencia de… |
| RF-MKT-07 | 301 | Bot de IA, respuestas: responder en español (Perú), en el c… |
| RF-MKT-08 | 302 | Bot de IA, calificación: obtener en la conversación el prod… |
| RF-MKT-09 | 303 | Derivación a un vendedor: cuando el cliente lo pide, cuando… |
| RF-MKT-10 | 304 | Asignación: repartir los leads entre los vendedores de la s… |
| RF-MKT-11 | 305 | Bandeja de leads (web): lista con filtros por estado, canal… |
| RF-MKT-12 | 306 | "Mis leads" en la app: el vendedor ve un cliente a la vez… |
| RF-MKT-13 | 307 | Conversión y atribución a la venta: al confirmarse una vent… |
| RF-MKT-14 | 308 | Seguimiento: enviar mensajes de seguimiento con plantillas… |
| RF-MKT-15 | 309 | Panel de marketing: leads por canal y campaña, embudo por e… |
| RF-MKT-16 | 310 | Configuración del bot sin programar: tono, mensaje de bienv… |
| RF-MKT-17 | 311 | Proyección, canal web y tienda física (fuera del MVP): form… |
| RF-MKT-18 | 312 | Separación por el bot: a pedido del lead, el bot solicita u… |
| RF-MKT-19 | 313 | Confirmación del adelanto: el pago se verifica por la pasar… |
| RF-MKT-20 | 314 | Prioridad por separación: un lead con separación confirmada… |
| RF-MKT-21 | 315 | Perfil de contacto: guardar a toda persona que escribe, dej… |
| RF-MKT-22 | 316 | Clasificación de contactos: clasificar de forma automática… |
| RF-MKT-23 | 317 | Segmentos: crear segmentos dinámicos por reglas combinables… |
| RF-MKT-24 | 318 | Activación de remarketing: enviar campañas de WhatsApp con… |

### RF-DOC

| ID | Línea | Resumen |
|---|---|---|
| RF-DOC-01 | 337 | La app debe leer con la cámara el IMEI, la serie o el códig… |
| RF-DOC-02 | 338 | Con el dato leído, el sistema debe buscar en este orden: un… |
| RF-DOC-03 | 339 | El sistema debe validar lo leído como si se hubiera escrito… |
| RF-DOC-04 | 340 | Al registrar un producto nuevo, el sistema debe rellenar lo… |
| RF-DOC-05 | 341 | Antes de guardar, el sistema debe mostrar todos los campos… |
| RF-DOC-06 | 342 | El sistema debe leer documentos de compra (factura, boleta… |
| RF-DOC-07 | 343 | El sistema debe registrar en auditoría quién confirmó, cuán… |
| RF-DOC-08 | 344 | El sistema debe leer el XML de la factura electrónica del p… |

### RF-LIC

| ID | Línea | Resumen |
|---|---|---|
| RF-LIC-01 | 351 | El proveedor debe poder decidir qué paquetes tiene cada ins… |
| RF-LIC-02 | 352 | El sistema debe permitir una acción solo si su paquete está… |
| RF-LIC-03 | 353 | Un módulo no contratado no debe verse en ninguna parte del… |
| RF-LIC-04 | 354 | Quitar un paquete no debe borrar datos ni lo asignado a los… |
| RF-LIC-05 | 355 | Los procesos automáticos y los mensajes externos deben resp… |
| RF-LIC-06 | 356 | Los paquetes, sus vencimientos y el máximo de sucursales de… |
| RF-LIC-07 | 357 | El sistema debe impedir crear o reactivar sucursales por en… |
| RF-LIC-08 | 358 | Al vencer un paquete, el sistema debe pasarlo por gracia, s… |
| RF-LIC-09 | 359 | La app debe respetar los paquetes también sin internet. Lo… |

### RNF

| ID | Línea | Resumen |
|---|---|---|
| RNF-01 | 367 | Rendimiento API: p95 < 300 ms en consultas de catálogo, sto… |
| RNF-02 | 368 | Rendimiento POS: Agregar ítem por escaneo < 300 ms; venta c… |
| RNF-03 | 369 | Voz: Transcripción + interpretación < 1,5 s; precisión de i… |
| RNF-04 | 370 | Disponibilidad: 99,5 % mensual del backend en horario comer… |
| RNF-05 | 371 | Continuidad: Las sucursales venden hasta 72 h sin conexión… |
| RNF-06 | 372 | Integridad: Cero ventas duplicadas por reintentos (idempote… |
| RNF-07 | 373 | Respaldo: RPO ≤ 15 min (WAL/PITR), RTO ≤ 4 h; prueba de res… |
| RNF-08 | 374 | Seguridad: Cumplir OWASP ASVS 4.x nivel 2; TLS 1.2+; datos… |
| RNF-09 | 375 | Sesiones: Web: inactividad 30 min; POS: sesión de turno máx… |
| RNF-10 | 376 | Auditoría: Registros de auditoría inalterables (encadenados… |
| RNF-11 | 377 | Privacidad: Cumplir la Ley 29733 y su reglamento (consentim… |
| RNF-12 | 378 | Usabilidad: Venta típica en ≤ 5 toques sin contar el PIN de… |
| RNF-13 | 379 | Accesibilidad: Web WCAG 2.2 AA; app con tamaños táctiles ≥… |
| RNF-14 | 380 | Compatibilidad: Web: últimas 2 versiones de Chrome, Edge y… |
| RNF-15 | 381 | Mantenibilidad: Cobertura de pruebas ≥ 80 % en dominio/apli… |
| RNF-16 | 382 | Observabilidad: Trazas, métricas y logs correlacionados (Op… |
| RNF-17 | 383 | Escalabilidad: Soportar 10 sucursales, 50 dispositivos POS… |
| RNF-18 | 384 | Localización: Español (Perú), zona horaria America/Lima, mo… |
| RNF-19 | 385 | Exactitud de remuneraciones: Comisiones exactas al céntimo… |
| RNF-20 | 386 | Confidencialidad de remuneraciones: Sueldos y comisiones so… |
| RNF-21 | 387 | Autenticación del vendedor: Paso de autenticación ≤ 4 s con… |
| RNF-22 | 388 | Autorización: El 100 % de los casos de uso y endpoints decl… |
| RNF-23 | 389 | Componentes reutilizables: Toda pantalla web se arma con la… |
| RNF-24 | 390 | Buenas prácticas de código: Principios SOLID y código limpi… |
| RNF-25 | 391 | Tiempo de respuesta del bot: El webhook acusa recibo en ≤ 2… |
| RNF-26 | 392 | Calidad del bot: En el conjunto de evaluación de 200 conver… |
| RNF-27 | 393 | Privacidad, seguridad y costo del canal: Ley 29733: aviso d… |
| RNF-28 | 394 | Separaciones con adelanto: Verificación del adelanto ≤ 15 m… |
| RNF-29 | 395 | Validación en dos capas: Todo dato que entra al sistema se… |
| RNF-30 | 396 | Avisos de resultado: Lo que ya se hizo se cuenta en un avis… |

### CU

| ID | Línea | Resumen |
|---|---|---|
| CU-01 | 404 | Vender en el POS (en línea) |
| CU-02 | 414 | Vender en modo contingencia |
| CU-03 | 424 | Venta por comandos de voz |
| CU-04 | 432 | Recibir mercadería con series |
| CU-05 | 435 | Consultar garantía |
| CU-06 | 438 | Registrar reclamo de garantía |
| CU-07 | 441 | Actualización diaria de estados de garantía |
| CU-08 | 444 | Iniciar sesión y autorizar |
| CU-09 | 447 | Autorización de supervisor |
| CU-10 | 450 | Abrir y cerrar caja |
| CU-11 | 453 | Transferir y contar inventario |
| CU-12 | 456 | Resolver conflictos de sincronización |
| CU-13 | 466 | Consultar proyecciones en la app |
| CU-14 | 469 | Gestionar orden de servicio |
| CU-15 | 483 | Configurar el esquema de remuneración |
| CU-16 | 493 | Liquidar remuneraciones del periodo |
| CU-17 | 504 | Autenticar al vendedor de la venta |
| CU-18 | 514 | Consultar mis comisiones |
| CU-19 | 523 | Administrar perfiles y permisos |
| CU-20 | 533 | Atender un lead con el bot de IA |
| CU-21 | 543 | Tomar, atender y convertir un lead |
| CU-22 | 553 | Gestionar una campaña y medir sus resultados |
| CU-23 | 563 | Separar un producto con adelanto desde el bot |
| CU-24 | 573 | Segmentar contactos y hacer remarketing |
| CU-25 | 583 | Gestionar el stock mínimo y atender los avisos de stock bajo |
| CU-26 | 593 | Identificar o registrar un producto con la cámara |

### RN

| ID | Línea | Resumen |
|---|---|---|
| RN-01 | 609 | Una unidad serializada solo puede estar en una venta confir… |
| RN-02 | 610 | El stock no serializado no puede quedar negativo en línea… |
| RN-03 | 611 | La garantía de venta inicia en la fecha de entrega al clien… |
| RN-04 | 612 | Si "extender por reparación" está activo, el fin de la gara… |
| RN-05 | 613 | Una garantía POR_VENCER es la que tiene ≤ 30 días restantes… |
| RN-06 | 614 | Descuentos > límite del perfil requieren autorización de un… |
| RN-07 | 615 | Las devoluciones generan nota de crédito; nunca se elimina… |
| RN-08 | 616 | Cada dispositivo POS recibe bloques de numeración de contin… |
| RN-09 | 617 | Los comandos de voz nunca confirman un pago, una anulación… |
| RN-10 | 618 | Toda operación de escritura del POS lleva una clave de idem… |
| RN-11 | 619 | El costo de una unidad serializada es el de su recepción; p… |
| RN-12 | 620 | Los precios en USD se convierten con el tipo de cambio del… |
| RN-13 | 621 | Cada colaborador tiene un solo esquema de remuneración vige… |
| RN-14 | 622 | La comisión se calcula con el porcentaje y la política vige… |
| RN-15 | 623 | La base comisionable por defecto es la venta neta sin IGV y… |
| RN-16 | 624 | Una devolución o anulación revierte la comisión en el perio… |
| RN-17 | 625 | El reparto de una venta entre vendedores suma 100 %. |
| RN-18 | 626 | El sueldo fijo se prorratea por días calendario trabajados… |
| RN-19 | 627 | Se paga lo que resulta del esquema aunque quede por debajo… |
| RN-20 | 628 | Ninguna venta se confirma sin la autenticación de cada vend… |
| RN-21 | 629 | Solo genera comisión el vendedor autenticado en la venta. U… |
| RN-22 | 630 | La comisión "ganada" incluye solo ventas confirmadas por el… |
| RN-23 | 631 | Denegación por defecto: un usuario solo usa los módulos y a… |
| RN-24 | 632 | "Ver" es requisito de cualquier otra acción del mismo módul… |
| RN-25 | 633 | Siempre hay al menos un usuario activo con acceso a Adminis… |
| RN-26 | 634 | Separación de funciones: al guardar un perfil que combina a… |
| RN-27 | 635 | "Eliminar" solo aplica a registros maestros sin movimientos… |
| RN-28 | 636 | Sin escalada de privilegios: quien administra perfiles por… |
| RN-29 | 637 | Un contacto (teléfono en formato E.164 o el identificador d… |
| RN-30 | 638 | El bot nunca ofrece descuentos ni promete precios distintos… |
| RN-31 | 639 | El bot se identifica como asistente automático en el primer… |
| RN-32 | 640 | Un vendedor toma la conversación al enviar un mensaje o una… |
| RN-33 | 641 | Los mensajes de seguimiento fuera de la ventana de 24 h de… |
| RN-34 | 642 | Una venta se atribuye como máximo a un lead y a la campaña… |
| RN-35 | 643 | Estados del lead: NUEVO → EN_CONVERSACION (bot) → CALIFICAD… |
| RN-36 | 644 | Política de separación (parámetros por categoría): adelanto… |
| RN-37 | 645 | Una separación se confirma solo con pago verificado por la… |
| RN-38 | 646 | Mientras la separación está vigente, el precio queda congel… |
| RN-39 | 647 | Remarketing solo a contactos con consentimiento de remarket… |
| RN-40 | 648 | Recurrencia del contacto: NUEVO (un solo lead, sin compras)… |
| RN-41 | 649 | Aviso de stock bajo: se abre cuando el disponible de un pro… |
| RN-42 | 650 | Las sugerencias de mínimo, reposición y descarte (RF-INV-11… |
| RN-43 | 651 | Ningún dato leído por la cámara o desde un documento crea n… |
| RN-44 | 652 | El costo de un documento de compra nunca se usa como precio… |
| RN-45 | 653 | La marca y el modelo deducidos de un IMEI nuevo son una sug… |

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
| `docs/adr/ADR-019-tres-repositorios.md` | ADR-019 Tres repositorios en una misma carpeta de trabajo… |
| `docs/adr/ADR-020-estilos-propios-cdk.md` | ADR-020 Estilos propios con los tokens v2 y Angular CDK en… |
| `docs/adr/ADR-021-pnpm.md` | ADR-021 pnpm como único gestor de paquetes de Node |
| `docs/adr/ADR-022-almacenamiento-archivos.md` | ADR-022 Archivos en Backblaze B2, con SeaweedFS en desarrol… |
| `docs/adr/ADR-023-maven-lombok-backend.md` | ADR-023 Maven como herramienta de construcción del backend… |
| `docs/adr/ADR-024-proteccion-registro-cambios.md` | ADR-024 Protección del registro de cambios: punto de contro… |
| `docs/adr/ADR-025-rama-develop.md` | ADR-025 Rama develop para integrar cada historia y main sol… |
| `docs/adr/ADR-026-integracion-automatica-develop.md` | ADR-026 Integración automática en develop de los PR no crít… |
| `docs/adr/ADR-027-modulo-workforce.md` | ADR-027 Módulo workforce, dueño del colaborador, su horario… |
| `docs/adr/ADR-028-licencias-por-paquete.md` | ADR-028 Una instalación por cliente, un solo programa y una… |
