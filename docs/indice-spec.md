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

### `docs/01-especificacion-tecnica.md` (541 líneas)

| Líneas | Sección |
|---|---|
| 12–61 | 1. Introducción |
| 14–16 |   1.1 Propósito |
| 17–19 |   1.2 Alcance |
| 20–30 |   1.3 Decisiones fijadas por el negocio |
| 31–61 |   1.4 Glosario |
| 62–87 | 2. Descripción general |
| 64–79 |   2.1 Actores |
| 80–87 |   2.2 Supuestos y restricciones |
| 88–277 | 3. Requisitos funcionales |
| 92–115 |   3.1 Identidad, seguridad y auditoría (SEC) |
| 116–128 |   3.2 Catálogo y precios (CAT) |
| 129–142 |   3.3 Inventario (INV) |
| 143–154 |   3.4 Compras y recepción (PUR) |
| 155–170 |   3.5 Clientes, ventas y POS (POS) |
| 171–186 |   3.6 Garantías (WAR) — seguimiento de plazos |
| 187–197 |   3.7 Servicio técnico (SRV) |
| 198–211 |   3.8 Resiliencia ante desconexión (OFF) |
| 212–226 |   3.9 Comandos de voz en el POS (VOZ) |
| 227–237 |   3.10 Finanzas, reportes y proyecciones (FIN/REP) |
| 238–265 |   3.11 Personal y remuneraciones (REM) |
| 266–277 |   3.12 Fases posteriores (resumen) |
| 278–308 | 4. Requisitos no funcionales |
| 309–425 | 5. Casos de uso |
| 313–322 |   CU-01 Vender en el POS (en línea) |
| 323–332 |   CU-02 Vender en modo contingencia |
| 333–340 |   CU-03 Venta por comandos de voz |
| 341–343 |   CU-04 Recibir mercadería con series |
| 344–346 |   CU-05 Consultar garantía |
| 347–349 |   CU-06 Registrar reclamo de garantía |
| 350–352 |   CU-07 Alertas diarias de garantías |
| 353–355 |   CU-08 Iniciar sesión y autorizar |
| 356–358 |   CU-09 Autorización de supervisor |
| 359–361 |   CU-10 Abrir y cerrar caja |
| 362–364 |   CU-11 Transferir y contar inventario |
| 365–367 |   CU-12 Resolver conflictos de sincronización |
| 368–370 |   CU-13 Consultar proyecciones en la app |
| 371–373 |   CU-14 Gestionar orden de servicio |
| 374–383 |   CU-15 Configurar el esquema de remuneración |
| 384–394 |   CU-16 Liquidar remuneraciones del periodo |
| 395–404 |   CU-17 Autenticar al vendedor de la venta |
| 405–413 |   CU-18 Consultar mis comisiones |
| 414–425 |   CU-19 Administrar perfiles y permisos |
| 426–460 | 6. Reglas de negocio |
| 461–526 | 7. Plan de entregas, prioridades y calendario |
| 463–472 |   7.1 Fases (prioridad: sistema interno primero) |
| 473–513 |   7.2 Calendario detallado |
| 514–521 |   7.3 Hitos y criterios de aceptación de la Fase 1 |
| 522–526 |   7.4 Definición de terminado |
| 527–541 | 8. Matriz de trazabilidad (extracto) |

### `docs/02-diseno-sistema.md` (550 líneas)

| Líneas | Sección |
|---|---|
| 12–48 | 1. Vista general |
| 40–48 |   1.1 Principios |
| 49–153 | 2. Backend |
| 51–82 |   2.1 Módulos (Spring Modulith) |
| 83–94 |   2.2 Estructura interna de un módulo |
| 95–112 |   2.3 Eventos de dominio principales |
| 113–153 |   2.4 Persistencia |
| 154–237 | 3. Capa de seguridad: autenticación y autorización |
| 158–169 |   3.1 Autenticación |
| 170–204 |   3.2 Autorización |
| 205–226 |   3.3 Autenticación del vendedor en cada venta |
| 227–237 |   3.4 Protección de datos y plataforma |
| 238–301 | 4. Plan de resiliencia ante desconexión de internet |
| 240–248 |   4.1 Niveles de defensa |
| 249–266 |   4.2 Qué funciona sin conexión |
| 267–269 |   4.3 Por qué el riesgo de doble venta es bajo |
| 270–289 |   4.4 Protocolo de sincronización |
| 290–294 |   4.5 Numeración de contingencia |
| 295–301 |   4.6 Pruebas de resiliencia |
| 302–333 | 5. Motor de garantías |
| 306–312 |   5.1 Tipos |
| 313–326 |   5.2 Cálculo |
| 327–333 |   5.3 Alertas |
| 334–405 | 6. Motor de remuneraciones (sueldo fijo, por porcentaje o m… |
| 338–346 |   6.1 Esquemas |
| 347–366 |   6.2 Políticas de comisión |
| 367–386 |   6.3 Devengo (al confirmar la venta) |
| 387–396 |   6.4 Liquidación del periodo |
| 397–405 |   6.5 Pantallas |
| 406–448 | 7. Comandos de voz en el POS |
| 410–425 |   7.1 Arquitectura en la app |
| 426–440 |   7.2 Gramática inicial |
| 441–448 |   7.3 UX y privacidad |
| 449–471 | 8. App Kotlin (POS, inventario, proyecciones) |
| 472–490 | 9. Web Angular (ERP / back-office) |
| 491–503 | 10. Integraciones |
| 504–532 | 11. Despliegue, operación y calidad |
| 521–532 |   11.1 Buenas prácticas de código (RNF-23, RNF-24) |
| 533–550 | 12. Registro de decisiones (ADRs a redactar en docs/adr/) |

### `docs/03-plan-orquestacion.md` (331 líneas)

| Líneas | Sección |
|---|---|
| 11–22 | 1. Idea central |
| 23–62 | 2. Estructura del repositorio (monorepo) |
| 63–106 | 3. Flujos de trabajo paralelos (workstreams) |
| 75–86 |   3.1 Ritmo dentro de un sprint |
| 87–106 |   3.2 Camino crítico de la Fase 1 |
| 107–155 | 4. Definición de "historia lista para agente" |
| 139–155 |   4.1 Especificación en el repositorio con Spec Kit (ADR-013) |
| 156–278 | 5. Agentes y herramientas |
| 158–176 |   5.1 Subagentes especializados (.claude/agents/) |
| 177–194 |   5.2 Comandos/skills de andamiaje |
| 195–203 |   5.3 Hooks y guardas automáticas (.claude/settings.json + CI) |
| 204–214 |   5.3.1 Versionado y commits |
| 215–219 |   5.3.2 Avisos |
| 220–227 |   5.4 Servidores MCP útiles para el desarrollo |
| 228–252 |   5.5 Orquestación de sesiones paralelas |
| 253–278 |   5.6 Pruebas de navegador con Playwright (Python) |
| 279–294 | 6. Aceleradores técnicos |
| 295–307 | 7. Plan de arranque (Sprints 1–2) |
| 308–321 | 8. Métricas de la orquestación |
| 322–331 | 9. Riesgos de acelerar con agentes y cómo controlarlos |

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

## IDs definidos en `docs/01-especificacion-tecnica.md` (191)

Para leer la definición: `Read` en la línea indicada (una fila de tabla o el título del CU).


### RF-SEC

| ID | Línea | Resumen |
|---|---|---|
| RF-SEC-01 | 95 | Iniciar sesión con usuario y contraseña mediante OpenID Con… |
| RF-SEC-02 | 96 | MFA obligatorio (TOTP) para todo usuario con un perfil que… |
| RF-SEC-03 | 97 | Perfiles configurables: el Administrador (o quien él design… |
| RF-SEC-04 | 98 | Restringir datos por sucursal: un usuario solo ve/opera las… |
| RF-SEC-05 | 99 | Límites por monto: descuento máximo, anulación y devolución… |
| RF-SEC-06 | 100 | Autorización de supervisor en el POS mediante PIN o escaneo… |
| RF-SEC-07 | 101 | Registrar y aprobar dispositivos POS; revocar un dispositiv… |
| RF-SEC-08 | 102 | Desbloqueo del POS con PIN personal tras un inicio de sesió… |
| RF-SEC-09 | 103 | Bloqueo de cuenta por intentos fallidos y política de contr… |
| RF-SEC-10 | 104 | Registro de auditoría inmutable de operaciones sensibles (q… |
| RF-SEC-11 | 105 | Cerrar sesiones activas de un usuario (al despedirlo o perd… |
| RF-SEC-12 | 106 | Cuentas de servicio para integraciones (client credentials)… |
| RF-SEC-13 | 107 | Autenticación del vendedor en cada venta: antes de confirma… |
| RF-SEC-14 | 108 | Bloquear al vendedor en el dispositivo tras 5 PIN fallidos… |
| RF-SEC-15 | 109 | Módulos y acciones por perfil: en cada perfil, el Administr… |
| RF-SEC-16 | 110 | Interfaz según permisos: la web y la app muestran en el men… |
| RF-SEC-17 | 111 | Cambios sin desplegar y auditados: crear, cambiar o asignar… |
| RF-SEC-18 | 112 | Salvaguardas: siempre queda al menos un usuario activo con… |
| RF-SEC-19 | 113 | Ayudas para el Administrador: matriz de módulos × acciones… |
| RF-SEC-20 | 114 | Designar quién más administra perfiles: el Administrador pu… |

### RF-CAT

| ID | Línea | Resumen |
|---|---|---|
| RF-CAT-01 | 119 | Gestionar categorías jerárquicas, marcas y atributos por ca… |
| RF-CAT-02 | 120 | Gestionar productos con variantes, imágenes, código de barr… |
| RF-CAT-03 | 121 | Indicar el modo de seguimiento del producto: sin serie, ser… |
| RF-CAT-04 | 122 | Definir la política de garantía por producto, marca o categ… |
| RF-CAT-05 | 123 | Listas de precios (público, mayorista, web) en PEN o USD, c… |
| RF-CAT-06 | 124 | Tipo de cambio diario registrado y usado en ventas en USD. |
| RF-CAT-07 | 125 | Afectación tributaria por producto (gravado, exonerado, ina… |
| RF-CAT-08 | 126 | Búsqueda por texto, código de barras, SKU y atributos. |
| RF-CAT-09 | 127 | Importación masiva de productos desde Excel/CSV con validac… |

### RF-INV

| ID | Línea | Resumen |
|---|---|---|
| RF-INV-01 | 132 | Gestionar sucursales y almacenes (tienda, depósito, servici… |
| RF-INV-02 | 133 | Registrar unidades serializadas con estado (DISPONIBLE, RES… |
| RF-INV-03 | 134 | Validar formato de IMEI (15 dígitos, Luhn) y unicidad de se… |
| RF-INV-04 | 135 | Registrar movimientos (entrada, salida, ajuste, transferenc… |
| RF-INV-05 | 136 | Kárdex valorizado por producto y almacén (costo promedio po… |
| RF-INV-06 | 137 | Transferencias entre almacenes con estados (SOLICITADA, EN_… |
| RF-INV-07 | 138 | Conteos cíclicos y totales con app (escaneo), diferencias y… |
| RF-INV-08 | 139 | Reservas con vencimiento automático: una reserva para una v… |
| RF-INV-09 | 140 | Alertas de stock mínimo y de unidades sin movimiento (> N d… |
| RF-INV-10 | 141 | Consultar historial completo de una unidad por serie/IMEI (… |

### RF-PUR

| ID | Línea | Resumen |
|---|---|---|
| RF-PUR-01 | 146 | Gestionar proveedores (RUC, contactos, condiciones de pago… |
| RF-PUR-02 | 147 | Registrar cotizaciones y compararlas. |
| RF-PUR-03 | 148 | Crear órdenes de compra con estados y aprobación por monto. |
| RF-PUR-04 | 149 | Recibir mercadería total o parcial contra una OC. |
| RF-PUR-05 | 150 | Capturar series/IMEI por escáner (app) durante la recepción… |
| RF-PUR-06 | 151 | Registrar diferencias (faltantes, sobrantes, dañados). |
| RF-PUR-07 | 152 | Iniciar la garantía de proveedor de cada unidad recibida. |
| RF-PUR-08 | 153 | Registrar la factura del proveedor y generar la cuenta por… |

### RF-POS

| ID | Línea | Resumen |
|---|---|---|
| RF-POS-01 | 158 | Registrar clientes (DNI/RUC/CE) con validación de formato… |
| RF-POS-02 | 159 | Abrir y cerrar caja con arqueo y diferencias. |
| RF-POS-03 | 160 | Vender desde la app Kotlin: buscar o escanear, agregar, exi… |
| RF-POS-04 | 161 | Aplicar descuentos según los límites del perfil (RF-SEC-05). |
| RF-POS-05 | 162 | Pagos mixtos: efectivo, tarjeta (terminal externo), transfe… |
| RF-POS-06 | 163 | Cotizaciones y separación de productos (reserva). |
| RF-POS-07 | 164 | Imprimir ticket en impresora térmica Bluetooth/red y enviar… |
| RF-POS-08 | 165 | Emitir boleta y factura electrónica vía OSE/PSE. |
| RF-POS-09 | 166 | Devoluciones y cambios con nota de crédito; la unidad vuelv… |
| RF-POS-10 | 167 | Anular venta dentro de los plazos permitidos con autorizaci… |
| RF-POS-11 | 168 | Operar en modo contingencia sin internet (ver §3.8). |
| RF-POS-12 | 169 | Comandos de voz en el POS (ver §3.9). |

### RF-WAR

| ID | Línea | Resumen |
|---|---|---|
| RF-WAR-01 | 174 | Al vender una unidad, crear automáticamente su garantía de… |
| RF-WAR-02 | 175 | Guardar la política aplicada como copia (si la política cam… |
| RF-WAR-03 | 176 | Calcular el estado: VIGENTE, POR_VENCER (≤ 30 días, configu… |
| RF-WAR-04 | 177 | Consultar la garantía por serie, IMEI, número de comprobant… |
| RF-WAR-05 | 178 | Registrar reclamos de garantía que generan una orden de ser… |
| RF-WAR-06 | 179 | Extender el fin de la garantía por los días que el equipo e… |
| RF-WAR-07 | 180 | Al reemplazar una unidad, transferir la garantía restante (… |
| RF-WAR-08 | 181 | Seguimiento de la garantía del proveedor y alerta antes de… |
| RF-WAR-09 | 182 | Garantía de reparación (p. ej. 90 días) sobre el trabajo y… |
| RF-WAR-10 | 183 | Proceso diario que recalcula estados y genera alertas inter… |
| RF-WAR-11 | 184 | Panel de garantías: por vencer, en reclamo, tiempo promedio… |
| RF-WAR-12 | 185 | El cliente consulta su garantía en la web con su comprobant… |

### RF-SRV

| ID | Línea | Resumen |
|---|---|---|
| RF-SRV-01 | 190 | Crear orden de servicio con datos del equipo, falla reporta… |
| RF-SRV-02 | 191 | Estados: RECIBIDO → DIAGNÓSTICO → PRESUPUESTO → APROBADO/RE… |
| RF-SRV-03 | 192 | Determinar automáticamente si la orden está cubierta por ga… |
| RF-SRV-04 | 193 | Presupuesto y aprobación del cliente (firma en pantalla o m… |
| RF-SRV-05 | 194 | Consumir repuestos desde el almacén de servicio técnico. |
| RF-SRV-06 | 195 | Notificar al cliente cambios de estado. |
| RF-SRV-07 | 196 | Cobrar el servicio desde el POS. |

### RF-OFF

| ID | Línea | Resumen |
|---|---|---|
| RF-OFF-01 | 201 | Detectar pérdida de conexión y pasar a modo contingencia, m… |
| RF-OFF-02 | 202 | Mantener en el dispositivo catálogo, precios, clientes frec… |
| RF-OFF-03 | 203 | Vender sin conexión: productos no serializados y unidades s… |
| RF-OFF-04 | 204 | Emitir comprobantes de contingencia con numeración de un bl… |
| RF-OFF-05 | 205 | Pagos sin conexión: efectivo y tarjeta con terminal autónom… |
| RF-OFF-06 | 206 | Cola local persistente de operaciones con clave de idempote… |
| RF-OFF-07 | 207 | Resolver conflictos (p. ej. unidad vendida dos veces) en un… |
| RF-OFF-08 | 208 | Limitar el modo contingencia: duración máxima de sesión (12… |
| RF-OFF-09 | 209 | Conteos de inventario y recepciones sin conexión, sincroniz… |
| RF-OFF-10 | 210 | Consultar garantías desde la caché local de la sucursal. |

### RF-VOZ

| ID | Línea | Resumen |
|---|---|---|
| RF-VOZ-01 | 215 | Activar la voz con botón de "pulsar para hablar" (nunca esc… |
| RF-VOZ-02 | 216 | Buscar productos por voz ("buscar iPhone 15 de 128"). |
| RF-VOZ-03 | 217 | Agregar al carrito por voz con cantidad ("agrega dos cargad… |
| RF-VOZ-04 | 218 | Consultar stock y precio ("¿cuántos Galaxy A55 hay?"). |
| RF-VOZ-05 | 219 | Consultar garantía ("garantía de la serie …" o "del IMEI …"… |
| RF-VOZ-06 | 220 | Quitar ítems, cambiar cantidad, vaciar carrito. |
| RF-VOZ-07 | 221 | Iniciar cobro y elegir medio de pago ("cobrar en efectivo")… |
| RF-VOZ-08 | 222 | Descuentos por voz solo dentro del límite del perfil y con… |
| RF-VOZ-09 | 223 | Mostrar la transcripción y la interpretación antes de ejecu… |
| RF-VOZ-10 | 224 | Funcionar sin conexión con reconocimiento en el dispositivo… |
| RF-VOZ-11 | 225 | Comandos conversacionales abiertos con asistente IA (requie… |

### RF-FIN

| ID | Línea | Resumen |
|---|---|---|
| RF-FIN-01 | 230 | Cuentas por cobrar y por pagar con vencimientos. |
| RF-FIN-02 | 231 | Ingresos y egresos de caja; flujo de caja por sucursal. |
| RF-FIN-03 | 232 | Exportar asientos/ventas/compras en formato para el softwar… |

### RF-REP

| ID | Línea | Resumen |
|---|---|---|
| RF-REP-01 | 233 | Reportes de ventas, márgenes, inventario valorizado, rotaci… |
| RF-REP-02 | 234 | Panel gerencial web y móvil (ventas del día, ticket promedi… |
| RF-REP-03 | 235 | Proyecciones básicas en la app: ventas proyectadas del mes… |
| RF-REP-04 | 236 | Predicción de demanda con modelos estadísticos/ML y explica… |

### RF-REM

| ID | Línea | Resumen |
|---|---|---|
| RF-REM-01 | 249 | Registrar colaboradores: documento, nombre, sucursal, cargo… |
| RF-REM-02 | 250 | Asignar a cada colaborador un esquema de remuneración (FIJO… |
| RF-REM-03 | 251 | Atribuir cada venta a uno o más vendedores con porcentaje d… |
| RF-REM-04 | 252 | Configurar políticas de comisión versionadas según las polí… |
| RF-REM-05 | 253 | Calcular la comisión al confirmar cada venta (las de contin… |
| RF-REM-06 | 254 | Comisión de técnicos sobre la mano de obra cobrada en órden… |
| RF-REM-07 | 255 | Reglas de la política: productos o categorías sin comisión… |
| RF-REM-08 | 256 | Liquidar por periodo (mensual por defecto; quincenal config… |
| RF-REM-09 | 257 | Garantizar el mínimo legal: si un colaborador con esquema P… |
| RF-REM-10 | 258 | Exportar la liquidación (CSV/Excel) con detalle por colabor… |
| RF-REM-11 | 259 | Comisión ganada individual (app): tras autenticarse, cada v… |
| RF-REM-12 | 260 | Comisión ganada individual (web): tabla por vendedor con ve… |
| RF-REM-13 | 261 | Simular una política nueva sobre las ventas de un periodo a… |
| RF-REM-14 | 262 | Comisión por venta: al confirmarse cada venta, el sistema i… |

### RNF

| ID | Línea | Resumen |
|---|---|---|
| RNF-01 | 282 | Rendimiento API: p95 < 300 ms en consultas de catálogo, sto… |
| RNF-02 | 283 | Rendimiento POS: Agregar ítem por escaneo < 300 ms; venta c… |
| RNF-03 | 284 | Voz: Transcripción + interpretación < 1,5 s; precisión de i… |
| RNF-04 | 285 | Disponibilidad: 99,5 % mensual del backend en horario comer… |
| RNF-05 | 286 | Continuidad: Las sucursales venden hasta 72 h sin conexión… |
| RNF-06 | 287 | Integridad: Cero ventas duplicadas por reintentos (idempote… |
| RNF-07 | 288 | Respaldo: RPO ≤ 15 min (WAL/PITR), RTO ≤ 4 h; prueba de res… |
| RNF-08 | 289 | Seguridad: Cumplir OWASP ASVS 4.x nivel 2; TLS 1.2+; datos… |
| RNF-09 | 290 | Sesiones: Web: inactividad 30 min; POS: sesión de turno máx… |
| RNF-10 | 291 | Auditoría: Registros de auditoría inalterables (encadenados… |
| RNF-11 | 292 | Privacidad: Cumplir la Ley 29733 y su reglamento (consentim… |
| RNF-12 | 293 | Usabilidad: Venta típica en ≤ 5 toques sin contar el PIN de… |
| RNF-13 | 294 | Accesibilidad: Web WCAG 2.2 AA; app con tamaños táctiles ≥… |
| RNF-14 | 295 | Compatibilidad: Web: últimas 2 versiones de Chrome, Edge y… |
| RNF-15 | 296 | Mantenibilidad: Cobertura de pruebas ≥ 80 % en dominio/apli… |
| RNF-16 | 297 | Observabilidad: Trazas, métricas y logs correlacionados (Op… |
| RNF-17 | 298 | Escalabilidad: Soportar 10 sucursales, 50 dispositivos POS… |
| RNF-18 | 299 | Localización: Español (Perú), zona horaria America/Lima, mo… |
| RNF-19 | 300 | Exactitud de remuneraciones: Comisiones exactas al céntimo… |
| RNF-20 | 301 | Confidencialidad de remuneraciones: Sueldos y comisiones so… |
| RNF-21 | 302 | Autenticación del vendedor: Paso de autenticación ≤ 4 s con… |
| RNF-22 | 303 | Autorización: El 100 % de los casos de uso y endpoints decl… |
| RNF-23 | 304 | Componentes reutilizables: Toda pantalla web se arma con la… |
| RNF-24 | 305 | Buenas prácticas de código: Principios SOLID y código limpi… |

### CU

| ID | Línea | Resumen |
|---|---|---|
| CU-01 | 313 | Vender en el POS (en línea) |
| CU-02 | 323 | Vender en modo contingencia |
| CU-03 | 333 | Venta por comandos de voz |
| CU-04 | 341 | Recibir mercadería con series |
| CU-05 | 344 | Consultar garantía |
| CU-06 | 347 | Registrar reclamo de garantía |
| CU-07 | 350 | Alertas diarias de garantías |
| CU-08 | 353 | Iniciar sesión y autorizar |
| CU-09 | 356 | Autorización de supervisor |
| CU-10 | 359 | Abrir y cerrar caja |
| CU-11 | 362 | Transferir y contar inventario |
| CU-12 | 365 | Resolver conflictos de sincronización |
| CU-13 | 368 | Consultar proyecciones en la app |
| CU-14 | 371 | Gestionar orden de servicio |
| CU-15 | 374 | Configurar el esquema de remuneración |
| CU-16 | 384 | Liquidar remuneraciones del periodo |
| CU-17 | 395 | Autenticar al vendedor de la venta |
| CU-18 | 405 | Consultar mis comisiones |
| CU-19 | 414 | Administrar perfiles y permisos |

### RN

| ID | Línea | Resumen |
|---|---|---|
| RN-01 | 430 | Una unidad serializada solo puede estar en una venta confir… |
| RN-02 | 431 | El stock no serializado no puede quedar negativo en línea… |
| RN-03 | 432 | La garantía de venta inicia en la fecha de entrega al clien… |
| RN-04 | 433 | Si "extender por reparación" está activo, el fin de la gara… |
| RN-05 | 434 | Una garantía POR_VENCER es la que tiene ≤ 30 días restantes… |
| RN-06 | 435 | Descuentos > límite del perfil requieren autorización de un… |
| RN-07 | 436 | Las devoluciones generan nota de crédito; nunca se elimina… |
| RN-08 | 437 | Cada dispositivo POS recibe bloques de numeración de contin… |
| RN-09 | 438 | Los comandos de voz nunca confirman un pago, una anulación… |
| RN-10 | 439 | Toda operación de escritura del POS lleva una clave de idem… |
| RN-11 | 440 | El costo de una unidad serializada es el de su recepción; p… |
| RN-12 | 441 | Los precios en USD se convierten con el tipo de cambio del… |
| RN-13 | 442 | Cada colaborador tiene un solo esquema de remuneración vige… |
| RN-14 | 443 | La comisión se calcula con la política vigente en la fecha… |
| RN-15 | 444 | La base comisionable por defecto es la venta neta sin IGV y… |
| RN-16 | 445 | Una devolución o anulación revierte la comisión en el perio… |
| RN-17 | 446 | El reparto de una venta entre vendedores suma 100 %. |
| RN-18 | 447 | El sueldo fijo se prorratea por días calendario trabajados… |
| RN-19 | 448 | Si el bruto de un colaborador con jornada completa es menor… |
| RN-20 | 449 | Ninguna venta se confirma sin la autenticación de cada vend… |
| RN-21 | 450 | Solo genera comisión el vendedor autenticado en la venta. U… |
| RN-22 | 451 | La comisión "ganada" incluye solo ventas confirmadas por el… |
| RN-23 | 452 | Denegación por defecto: un usuario solo usa los módulos y a… |
| RN-24 | 453 | "Ver" es requisito de cualquier otra acción del mismo módul… |
| RN-25 | 454 | Siempre hay al menos un usuario activo con acceso a Adminis… |
| RN-26 | 455 | Separación de funciones: al guardar un perfil que combina a… |
| RN-27 | 456 | "Eliminar" solo aplica a registros maestros sin movimientos… |
| RN-28 | 457 | Sin escalada de privilegios: quien administra perfiles por… |

## ADR en `docs/adr/`

| Archivo | Título |
|---|---|
| `docs/adr/ADR-013-spec-driven-development-spec-kit.md` | ADR-013 Desarrollo guiado por especificaciones con GitHub S… |
| `docs/adr/ADR-014-perfiles-configurables.md` | ADR-014 Perfiles configurables con permisos por módulo y ac… |
| `docs/adr/ADR-015-despliegue-nube-dokploy.md` | ADR-015 Despliegue en la nube con Dokploy y balanceo; la ti… |
