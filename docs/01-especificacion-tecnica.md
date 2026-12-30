# Especificación técnica — Plataforma TechStore

| Campo | Valor |
|---|---|
| Versión | 1.7.39 (reemplaza el plan v1.1 e incorpora el análisis del plan v1.1, hoy en el historial de git; añade personal y remuneraciones, autenticación del vendedor en cada venta, comisión individual visible, perfiles configurables con delegación (CU-19), componentes reutilizables y buenas prácticas (RNF-22..24); en 1.5.1, vencimiento de la reserva de 15 min en RF-INV-08; en 1.6, marketing y leads por canal con bots de IA adelantado a la Fase 1 en el stream H, con separaciones con adelanto y remarketing por segmentos (§3.12, CU-20..24, ADR-016); en 1.7, RF-MKT-17 vuelve a su orden numérico en §3.12; en 1.7.1, RF-POS-01 sin consulta a padrón externo y con lectura del DNI con la cámara (ADR-017); en 1.7.2, el Sprint 1 del stream H fija el presupuesto del LLM, con Claude como proveedor, y tramita un solo número de WhatsApp Business para el bot y los avisos transaccionales (ADR-016); en 1.7.3, Java 25 (LTS) en el backend (§1.3); en 1.7.4, garantías de solo lectura, sin avisos al cliente ni alertas internas (RF-WAR-08, RF-WAR-10, CU-07, ADR-010) y límite global de 8 PIN de vendedor fallidos en 24 h (RF-SEC-14, CU-01, CU-17, ADR-012); en 1.7.5, stock mínimo por producto y sucursal con avisos de stock bajo (push y resumen diario por correo) y sugerencias de mínimo, reposición y descarte según las ventas (RF-INV-09, RF-INV-11, CU-25, RN-41, RN-42); en 1.7.6, validación de datos en dos capas: la web y la app validan para responder al instante y el servidor revalida todo (RNF-29); en 1.7.7, comprobantes firmados con el certificado de TechStore y enviados a una OSE, construidos con un modelo genérico hasta elegirla (RF-POS-08, §2.1, §2.2, §7.2, ADR-007); en 1.7.8, la salida a producción del Sprint 14 requiere los dos servidores de producción con la réplica de PostgreSQL probados (§7.2, ADR-015); en 1.7.9, contraseña de 8 caracteres como mínimo, equipo recordado por 7 días, perfiles editados por módulo con niveles e interruptores, «ver como este perfil», historial de cambios y Mi cuenta (RF-SEC-02, RF-SEC-09, RF-SEC-19, RF-SEC-21, CU-19); en 1.7.10, cambio de precios por porcentaje, costo y ganancia, y facultades del catálogo que el Administrador da al Comprador (RF-CAT-10..12); en 1.7.11, minutos para la primera respuesta configurables por sucursal y separación pagada que sigue guardada hasta verificar el pago, y el supervisor o Marketing pasan a un vendedor un lead que sigue con el bot (RF-MKT-09, RF-MKT-10, RF-MKT-19, RF-MKT-20, CU-20, CU-23, RN-36); en 1.7.12, tres repositorios en el Sprint 2 (ADR-019); en 1.7.13, «Mis leads» con un cliente a la vez: responder, enviar una foto o llamar ya toma el lead, respuestas listas, separación pedida por el vendedor, aviso de recojo a las 10:00 del día anterior y cobro que reconoce al cliente (RF-MKT-12, RF-MKT-18, RF-MKT-20, CU-21, CU-23, RN-32..34); en 1.7.14, el descuento deja el precio en soles enteros (RF-POS-04) y los 5 toques de la venta típica no cuentan el documento del cliente (RNF-12); en 1.7.15, el motivo en RF-SEC-17, Marketing entre los perfiles iniciales de RF-SEC-03 y dos precisiones en RN-28, según la especificación 007; en 1.7.16, construcción del backend con Maven y uso de Lombok en §1.3, ADR-023; en 1.7.17, el análisis del plan v1.1 sale de `docs/` y queda en el historial de git; en 1.7.18, lectura con la cámara y documentos de compra para la Fase 2: RF-DOC-01..08, CU-26 y RN-43..45; en 1.7.19, solo el Administrador cambia montos y porcentajes, porcentaje propio por colaborador con proyección al configurarlo, y el complemento a la RMV queda apagado por decisión del negocio (RF-REM-02, RF-REM-04, RF-REM-08, RF-REM-09, RNF-20, CU-15, CU-16, RN-13, RN-19); en 1.7.20, otro producto al cobrar una separación y recojo según la tienda donde está el equipo (CU-23); en 1.7.21, cómo se resuelve cada choque de las ventas sin internet (CU-12, CU-23 9f, RN-36); en 1.7.22, el panel de marketing con pocos datos por vista, qué ve el gerente y cómo se reparte la inversión entre sucursales (RF-MKT-02, RF-MKT-15, CU-22); en 1.7.23, qué muestran los contactos y los segmentos, quién ve sus datos y el tipo de quien compró hace más de un año (RF-MKT-21, 23 y 24, CU-24, RN-39, RN-40); en 1.7.24, plazos y tienda para devolver y anular (RF-POS-09, RF-POS-10) y fecha límite de una separación con traslado (CU-23 9e, RN-38); en 1.7.25, quién pone las metas de venta, qué cuenta como comisión pendiente y quién anota o solo mira en Finanzas (RF-REM-04, RF-REM-11, RF-REM-12, RF-FIN-01); en 1.7.26, los envíos a grupos dentro del panel y el gasto de WhatsApp puesto por el sistema (RF-MKT-02, RF-MKT-15, RF-MKT-24, CU-22 3a); en 1.7.27, qué elige el cliente si se cancela el traslado de su separación (CU-23 9g, RN-36, RN-38); en 1.7.28, cómo se cobra una reparación en la caja y por qué no lleva vendedor (RF-SRV-07, CU-14, RN-20); en 1.7.29, cómo se consulta la auditoría en la web (RF-SEC-10); en 1.7.30, qué ve el gerente en la app y quién ve costos y ganancia (RF-REP-01 a 03, CU-13), y qué frena el envío de los sueldos (CU-16); en 1.7.31, datos de cada sucursal, cuándo se deja de usar un almacén y cuándo se cierra una sucursal (RF-INV-01, RF-MKT-07); en 1.7.32, paquetes contratados y licencia de cada instalación (§3.15, RF-LIC-01 a 09, ADR-028); en 1.7.33, WhatsApp es la única red de ERP 1.0 y Messenger, Instagram y TikTok se conectan después (§3.12, §7.2.1, ADR-016); en 1.7.34, el nombre de un perfil no cuenta como mostrar un módulo no contratado (RF-LIC-03); en 1.7.35, avisos de resultado y «Deshacer» (RNF-30); en 1.7.36, aviso de separación de funciones también al juntar perfiles distintos en una persona, RN-26 y CU-19 7b; en 1.7.37, vender sin internet no tiene monto máximo (RF-OFF-08); en 1.7.38, el correo es opcional, el código del celular se pide en cada ingreso y se agrega recuperar la contraseña (RF-SEC-02, RF-SEC-21, RF-SEC-22, RF-INV-09, CU-08, CU-25); en 1.7.39, de quién es cada equipo y quién entra en él (RF-SEC-07)) |
| Fecha | 29 de diciembre de 2026 |
| Estado | Borrador para validación con el negocio |
| Documentos relacionados | `02-diseno-sistema.md`, `03-plan-orquestacion.md`, `uml/` |

---

## 1. Introducción

### 1.1 Propósito
Definir qué debe hacer la plataforma TechStore, con qué calidad y en qué orden se construirá. Sirve de contrato entre negocio, desarrollo y QA.

### 1.2 Alcance
Plataforma para una tienda de celulares, computadoras, componentes y accesorios con servicio técnico. **Prioridad: el sistema interno** (ERP web + app Android para POS, inventario y proyecciones). El e-commerce se entrega en una fase posterior.

### 1.3 Decisiones fijadas por el negocio
| Decisión | Valor |
|---|---|
| Capa visual web | **Angular + TypeScript** (back-office/ERP y, más adelante, tienda en línea con Angular SSR) |
| App móvil | **Kotlin nativo (Android) + Jetpack Compose**: POS, inventario y proyecciones |
| Backend | Java 25 (LTS) + Spring Boot + Spring Modulith, construido con Maven y Lombok (ADR-023), arquitectura hexagonal |
| Base de datos | PostgreSQL (+ pgvector en la fase de IA) |
| Seguridad | Capa dedicada de autenticación y autorización (Keycloak + Spring Security) |
| Requisitos especiales | Seguimiento de plazos de garantía, operación ante caída de internet, comandos de voz en el POS |
| Remuneración del personal | Cada colaborador tiene un **esquema de sueldo**: **fijo**, **por porcentaje** (comisión) o **mixto** (fijo + comisión), según las políticas del negocio. Las políticas se configuran en el ERP sin programar (ver §3.11) |
| Marketing y leads | **Prioridad desde los primeros sprints** (stream paralelo H, Sprints 1–14): campañas y leads por WhatsApp, atendidos por bots de IA que **califican, derivan y ayudan a separar productos con adelanto** (el adelanto da prioridad de seguimiento). Todos los contactos se guardan y se clasifican para **remarketing**. Messenger, Instagram y TikTok se conectan al terminar ERP 1.0. El canal web y la tienda física quedan proyectados (ver §3.12, ADR-016) |

### 1.4 Glosario
| Término | Definición |
|---|---|
| Producto | Artículo del catálogo (p. ej. "iPhone 15 128 GB Negro"). |
| SKU | Código único de un producto o variante vendible. |
| Unidad serializada | Ejemplar físico identificado por número de serie y/o IMEI. |
| Existencia | Cantidad de un SKU en un almacén. |
| Reserva | Bloqueo temporal de unidades o cantidad para una venta en curso; vence a los 15 min (parámetro, RF-INV-08). |
| Stock mínimo | Cantidad fijada por producto y sucursal; cuando el disponible de la sucursal la alcanza, se avisa de stock bajo (RF-INV-09, RN-41). La fija una persona; el sistema puede sugerirla según las ventas (RF-INV-11). |
| Kárdex | Registro valorizado y cronológico de entradas y salidas por producto. |
| Garantía de venta | Cobertura que la tienda otorga al cliente sobre una unidad vendida. |
| Garantía de proveedor | Cobertura que el proveedor/fabricante otorga a la tienda sobre una unidad comprada. |
| Garantía de reparación | Cobertura sobre un trabajo de servicio técnico realizado. |
| RMA | Devolución de una unidad defectuosa al proveedor. |
| Modo contingencia | Operación del POS sin conexión al servidor central. |
| Dispositivo POS | Teléfono, tablet o terminal Android registrado que ejecuta la app Kotlin. |
| OCR | Lectura del texto impreso a partir de una imagen de la cámara. Lo leído es una propuesta hasta que una persona lo confirma (RN-43). |
| Colaborador | Persona que trabaja en la tienda (vendedor, cajero, técnico, almacenero…); puede o no tener usuario en el sistema. |
| Esquema de remuneración | Forma de pago de un colaborador con fecha de vigencia: `FIJO`, `PORCENTAJE` o `MIXTO`. |
| Sueldo fijo | Monto mensual (base) que no depende de las ventas. |
| Comisión | Monto variable: porcentaje sobre la base comisionable de las ventas u órdenes de servicio atribuidas al colaborador. |
| Base comisionable | Monto sobre el que se aplica el porcentaje: venta neta sin IGV o margen bruto, según la política. |
| Política de comisión | Reglas versionadas del negocio: base, tasas por categoría, marca o producto, tramos por meta, exclusiones y topes. |
| Liquidación | Cálculo cerrado de un periodo (mes o quincena): fijo + comisiones − reversiones = bruto a pagar, más ajustes con motivo. |
| RMV | Remuneración mínima vital vigente en Perú (parámetro del sistema, no un valor fijo en el código). |
| Autenticación del vendedor | Verificación, en cada venta, de que el vendedor a quien se atribuye la venta está presente y la acepta (PIN de vendedor o biometría en su propio dispositivo). Vale solo para esa venta. |
| Comisión ganada | Comisión de ventas confirmadas por el servidor, ya descontadas las reversiones. Las ventas de contingencia aún no sincronizadas se muestran aparte como comisión pendiente. |
| Perfil | Conjunto de módulos y acciones permitidas, con sus límites por monto, que el Administrador define y asigna a usuarios por sucursal (reemplaza al término "rol" de versiones anteriores). |
| Módulo (de la interfaz) | Área funcional del ERP o de la app que aparece en el menú: Catálogo, Inventario, Compras, Ventas y POS, Caja, Garantías, Servicio técnico, Finanzas, Personal y remuneraciones, Marketing, Reportes, Auditoría, Administración. |
| Campaña | Acción de marketing con objetivo, fechas, canales, presupuesto, productos o categorías promocionados y un código propio para atribuir leads y ventas. |
| Canal (de marketing) | Medio por el que llega un lead: WhatsApp, Messenger, Instagram, formulario Meta Lead Ads, TikTok y, más adelante, web y tienda física. |
| Lead | Persona interesada que contactó a la tienda por un canal y todavía no compró. Tiene canal y campaña de origen, conversación, calificación, estado y vendedor asignado. |
| Bot de IA | Asistente automático que conversa con el lead en su canal, responde con datos del ERP, lo califica, le ayuda a solicitar una separación con adelanto y lo deriva a un vendedor. No ofrece descuentos, no confirma pagos, no recibe datos de tarjeta y no cierra ventas. |
| Calificación del lead | Resultado del bot: producto de interés, presupuesto, urgencia, sucursal preferida y forma de pago, con un puntaje `CALIENTE`, `TIBIO` o `FRIO` y su motivo. Un lead con separación confirmada pasa a `PRIORITARIO`. |
| Derivación | Paso de una conversación del bot a un vendedor. Desde ese momento el bot deja de responder en ella. |
| Atribución | Vínculo entre una venta confirmada, el lead que la originó y la campaña de origen de ese lead. |
| Separación | Compromiso de compra de un producto en una sucursal, asegurado con un adelanto: congela el precio de lista y reserva la unidad hasta su vencimiento. Termina en venta, vencimiento o cancelación. |
| Adelanto | Pago a cuenta de una separación (anticipo, en términos de SUNAT). Genera su propio comprobante y se descuenta en el comprobante de la venta. |
| Contacto (de marketing) | Persona única detrás de uno o varios leads, canales y compras: guarda su historial de interacciones, intereses, consentimientos y clasificación. |
| Recurrencia | Clasificación del contacto según cuántas veces vuelve a escribir o a comprar: `NUEVO`, `RECURRENTE`, `CLIENTE`, `CLIENTE_FRECUENTE` o `INACTIVO` (RN-40). |
| Segmento | Grupo de contactos definido por reglas (recurrencia, intereses, estado, canal, fechas, compras) o por una lista fija, que se usa para remarketing. |
| Remarketing | Volver a contactar a un segmento con consentimiento: plantillas de WhatsApp o audiencias personalizadas en Meta y TikTok. |
| Acción | Operación que un perfil puede hacer dentro de un módulo: ver, crear, editar, eliminar, anular, aprobar, exportar, imprimir o una propia del módulo (aplicar descuento, abrir caja, resolver conflicto…). Se guarda como permiso `recurso:acción`. |

---

## 2. Descripción general

### 2.1 Actores
| Actor | Canal | Descripción |
|---|---|---|
| Administrador del sistema | Web | Configura usuarios, perfiles (qué módulos ve cada uno y qué acciones puede hacer en ellos), sucursales, parámetros y dispositivos. |
| Gerente | Web, app | Consulta indicadores, proyecciones y finanzas; pone las metas de venta; aprueba excepciones. |
| Supervisor de tienda | App, web | Abre/cierra caja, autoriza descuentos y anulaciones, y pone las metas de venta de su sucursal. |
| Cajero / vendedor | App (POS) | Vende, cobra, emite comprobantes, usa comandos de voz. Se autentica en cada venta que se le atribuye y consulta la comisión que ganó, venta por venta, si su esquema es por porcentaje o mixto. |
| Responsable de personal (RR. HH.) | Web | Registra colaboradores y prepara la liquidación del periodo. Ve los sueldos y comisiones, pero no cambia montos ni porcentajes: eso lo hace el Administrador (CU-15). |
| Almacenero | App, web | Recibe mercadería, escanea series, transfiere, cuenta inventario. |
| Técnico | Web, app | Gestiona órdenes de servicio y reclamos de garantía. |
| Comprador | Web | Gestiona proveedores, cotizaciones y órdenes de compra. |
| Contador | Web | Consulta finanzas, exporta información contable y la liquidación de remuneraciones para la planilla. |
| Auditor | Web | Consulta auditoría en modo lectura. |
| Responsable de marketing | Web | Crea campañas, registra la inversión, configura el bot, reparte leads entre sucursales y mide resultados por canal y campaña. |
| Cliente | Presencial (fase 1), web (fase 3) | Compra, consulta garantías y estado de reparaciones. |
| Lead (cliente potencial) | WhatsApp (ERP 1.0); Messenger, Instagram y TikTok (después de ERP 1.0); web y tienda física (proyección) | Pregunta por productos, precios y stock; conversa con el bot y luego con un vendedor. |
| Sistemas externos | API | OSE (comprobantes), pasarela de pago, proveedor LLM/OCR, Meta (WhatsApp Cloud API, Messenger, Instagram, Lead Ads), TikTok for Business. |

### 2.2 Supuestos y restricciones
- Operación en Perú (comprobantes electrónicos SUNAT vía OSE, moneda PEN y USD, IGV). **Validar las reglas tributarias con un contador antes del Sprint 10; las de comprobantes (plazos, resúmenes, bajas y contingencia) pueden llegar después, antes de integrar la OSE real (ADR-007).**
- Equipo de referencia: 1 PO, 2 backend, 1 frontend Angular, 1 Android Kotlin, 1 QA/DevOps compartido; aceleración con agentes de IA (ver `03-plan-orquestacion.md`). El calendario debe recalcularse con la velocidad real medida en los Sprints 2–4.
- Los dispositivos POS son Android 10+; el reconocimiento de voz sin conexión requiere Android 13+ con el paquete de idioma español descargado.
- Backend centralizado en la nube (VPS/Linux + Docker); las sucursales pueden perder internet.

---

## 3. Requisitos funcionales

Prioridad **MoSCoW**: **M** = debe (MVP), **S** = debería, **C** = podría, **W** = no en esta versión. "Sprint" indica dónde se implementa (ver §7).

### 3.1 Identidad, seguridad y auditoría (SEC)
| ID | Requisito | Prio | Sprint |
|---|---|---|---|
| RF-SEC-01 | Iniciar sesión con usuario y contraseña mediante OpenID Connect (Keycloak). | M | 3 |
| RF-SEC-02 | MFA obligatorio (TOTP) para todo usuario con un perfil que incluya acciones sensibles (RF-SEC-18), como Administrador, Gerente y Contador; opcional para el resto. El código se pide en cada ingreso, en la web y en la app, sin opción de omitirlo por unos días. | M | 3 |
| RF-SEC-03 | **Perfiles configurables:** el Administrador (o quien él designe, RF-SEC-20) crea, edita, duplica y desactiva perfiles desde el módulo **Administración › Perfiles y permisos** (CU-19), y los asigna a cada usuario por sucursal. Un usuario puede tener más de un perfil. El sistema trae perfiles iniciales (Administrador, Gerente, Supervisor, Cajero, Vendedor, Almacenero, Técnico, Comprador, Contador, RR. HH., Auditor y Marketing) que sirven de plantilla. | M | 3 |
| RF-SEC-04 | Restringir datos por sucursal: un usuario solo ve/opera las sucursales asignadas. | M | 3 |
| RF-SEC-05 | Límites por monto: descuento máximo, anulación y devolución según el perfil (los fija el Administrador en CU-19); si se excede, pedir autorización de supervisor. | M | 9 |
| RF-SEC-06 | Autorización de supervisor en el POS mediante PIN o escaneo de QR del supervisor. En línea desde el Sprint 9; en modo contingencia desde el Sprint 12, con RF-OFF. | M | 9 |
| RF-SEC-07 | Registrar y aprobar dispositivos POS; revocar un dispositivo de forma remota. Cada equipo es de una sucursal (caja o depósito) o de una persona (su celular): en el de una sucursal entra quien trabaja en ella; en el de una persona, solo esa persona. Se registra con un código de un solo uso de 15 minutos y no da acceso a ningún dato hasta que alguien con permiso lo aprueba. | M | 3 |
| RF-SEC-08 | Desbloqueo del POS con PIN personal tras un inicio de sesión completo reciente (sesión de turno). | M | 9 |
| RF-SEC-09 | Bloqueo de cuenta por intentos fallidos y política de contraseñas: 8 caracteres como mínimo y sin el nombre de usuario. | M | 3 |
| RF-SEC-10 | Registro de auditoría inmutable de operaciones sensibles (quién, qué, cuándo, desde qué dispositivo, antes/después). Se consulta en la web, solo para mirar: por días, persona, qué hizo, tienda, equipo, documento o producto, con un filtro para lo que no se permitió; cada filtro dice cuántos registros hay de cada opción. Muestra también el motivo, quién autorizó y, si se hizo sin internet, a qué hora llegó. Los montos de sueldos no se muestran. Descargar (Excel o PDF) pide su propio permiso, muestra las últimas descargas y también queda registrado. La pantalla dice cuándo fue la última revisión diaria y, si un registro fue alterado, cuál es, qué decía y qué dice ahora. | M | 3 |
| RF-SEC-11 | Cerrar sesiones activas de un usuario (al despedirlo o perder un dispositivo). | M | 3 |
| RF-SEC-12 | Cuentas de servicio para integraciones (client credentials) con alcances mínimos. | S | 10 |
| RF-SEC-13 | **Autenticación del vendedor en cada venta:** antes de confirmar el cobro, cada vendedor al que se atribuye la venta se identifica (elige su nombre o escanea su fotocheck QR) e ingresa su PIN de vendedor; en su propio teléfono puede usar huella o rostro. Se exige aunque el vendedor sea el mismo usuario que tiene abierta la caja. En línea desde el Sprint 9; en contingencia (verificación local y constancia firmada) desde el Sprint 12, con RF-OFF. | M | 9 |
| RF-SEC-14 | Bloquear al vendedor en el dispositivo tras 5 PIN fallidos seguidos; lo desbloquea un supervisor (CU-09) o el propio vendedor con un inicio de sesión completo. Además, 8 PIN fallidos en 24 h sumando todos los dispositivos lo bloquean en todos; ese bloqueo solo lo levanta el propio vendedor con un inicio de sesión completo (ADR-012). Cada intento queda auditado. | M | 9 |
| RF-SEC-15 | **Módulos y acciones por perfil:** en cada perfil, el Administrador marca a qué módulos accede y, dentro de cada módulo, qué acciones puede hacer: ver, crear, editar, eliminar, anular, aprobar, exportar, imprimir y las acciones propias del módulo. Lo que no está marcado está prohibido (denegación por defecto, RN-23). | M | 3 |
| RF-SEC-16 | **Interfaz según permisos:** la web y la app muestran en el menú solo los módulos del perfil y en cada pantalla solo los botones de las acciones permitidas. Si un usuario abre una dirección sin permiso, ve "Sin acceso" y ningún dato. El servidor valida el permiso y la sucursal en cada solicitud y en cada operación sincronizada; ocultar en la interfaz no reemplaza esa validación. | M | 3 |
| RF-SEC-17 | **Cambios sin desplegar y auditados:** crear, cambiar o asignar un perfil no exige desplegar. El cambio rige en ≤ 60 s en la web y en la siguiente sincronización en la app. Cada cambio queda en la auditoría con el antes y el después, y el perfil guarda su número de versión. El motivo es obligatorio al editar, desactivar, asignar o designar; crear y reactivar no lo piden. | M | 3 |
| RF-SEC-18 | **Salvaguardas:** siempre queda al menos un usuario activo con acceso a Administración; nadie puede quitarse a sí mismo ese acceso; un perfil con usuarios asignados se desactiva, no se elimina; los perfiles iniciales se pueden duplicar pero no eliminar. Las acciones de Administración, Personal y remuneraciones, Finanzas y Auditoría son **sensibles**: exigen MFA a quien las recibe (RF-SEC-02). | M | 3 |
| RF-SEC-19 | **Ayudas para el Administrador:** edición de un módulo a la vez, con nivel (sin acceso, solo ver, todo o a medida) y un interruptor por acción; comparación de dos perfiles; resumen de cambios antes de guardar (qué se gana, qué se pierde y cuántos usuarios se afectan); «ver como este perfil», que muestra el menú y los botones resultantes antes de guardar; historial de cambios por perfil y por usuario (quién, cuándo, qué cambió y por qué), y aviso de separación de funciones (RN-26). | S | 3 |
| RF-SEC-20 | **Designar quién más administra perfiles:** el Administrador puede designar a otros usuarios para crear, editar, duplicar, desactivar y asignar perfiles, en todas o solo en algunas sucursales. Lo hace dándoles las acciones del módulo Administración › Perfiles y permisos. La acción "designar administradores de perfiles" es solo del Administrador y no se puede delegar. Un designado nunca otorga más de lo que él mismo tiene (RN-28). El Administrador ve la lista de designados y puede retirar la designación en cualquier momento; lo que ya hicieron se conserva y queda auditado con su nombre. | M | 3 |
| RF-SEC-21 | **Mi cuenta:** cada usuario, en la web y en la app, cambia su contraseña y su PIN sin pedir ayuda. En la web también cambia el celular de su código, ve y cierra sus sesiones, y se entera dentro del ERP cuando entran desde un equipo nuevo; si el correo está configurado, elige si también lo recibe por correo; en la app activa la huella o el rostro para confirmar sus ventas (RF-SEC-13). Ve sus perfiles y límites, pero no los cambia. No puede apagar el código del celular si su perfil lo exige (RF-SEC-02). | S | 3 (PIN y huella o rostro, 9) |
| RF-SEC-22 | **Recuperar la contraseña:** quien la olvidó pide una temporal a su Administrador. Si el correo está configurado, también puede pedir un enlace de un solo uso, que vence a los 30 minutos y llega a su correo registrado. El correo es opcional: sin él, el ERP funciona con sus propios medios. | M | 3 |

### 3.2 Catálogo y precios (CAT)
| ID | Requisito | Prio | Sprint |
|---|---|---|---|
| RF-CAT-01 | Gestionar categorías jerárquicas, marcas y atributos por categoría (RAM, almacenamiento, color…). | M | 4 |
| RF-CAT-02 | Gestionar productos con variantes, imágenes, código de barras y SKU. | M | 4 |
| RF-CAT-03 | Indicar el modo de seguimiento del producto: sin serie, serie o IMEI (1 o 2). | M | 4 |
| RF-CAT-04 | Definir la política de garantía por producto, marca o categoría (meses de tienda y meses de fabricante). | M | 4 |
| RF-CAT-05 | Listas de precios (público, mayorista, web) en PEN o USD, con o sin IGV. | M | 4 |
| RF-CAT-06 | Tipo de cambio diario registrado y usado en ventas en USD. | M | 4 |
| RF-CAT-07 | Afectación tributaria por producto (gravado, exonerado, inafecto). | M | 4 |
| RF-CAT-08 | Búsqueda por texto, código de barras, SKU y atributos. | M | 4 |
| RF-CAT-09 | Importación masiva de productos desde Excel/CSV con validación. | S | 4 |
| RF-CAT-10 | Cambiar precios por porcentaje: subir o bajar hasta 50 % los precios de una lista, por categoría o marca, con redondeo opcional a enteros. Los cambios se revisan en la tabla y nada se aplica hasta guardar. | S | 4 |
| RF-CAT-11 | Ver el costo (RN-11) y la ganancia sin IGV de cada precio con un permiso propio, y marcar los precios que quedan por debajo del costo. La ficha del producto muestra el stock por sucursal, solo de lectura. | S | 5 |
| RF-CAT-12 | El Administrador y el Comprador llevan el catálogo. El Comprador crea y edita productos; cambiar precios, ver costos, cambiar garantías y eliminar son facultades que le da el Administrador (CU-19). Un producto sin precio no se vende. El historial guarda quién y cuándo, y un motivo opcional al cambiar precios o garantías y al desactivar o eliminar un producto. | M | 4 |

### 3.3 Inventario (INV)
| ID | Requisito | Prio | Sprint |
|---|---|---|---|
| RF-INV-01 | Gestionar sucursales y almacenes (tienda, depósito, servicio técnico, mermas). Cada sucursal guarda nombre único, dirección, teléfono y horario (lunes a viernes, sábado y domingo); el bot y las respuestas listas del vendedor dan a los clientes los de su sucursal. Toda sucursal tiene al menos un almacén de tienda, que no se quita; los demás se agregan cuando hacen falta, con nombre único en la sucursal. Nada se borra (RN-27): un almacén se deja de usar solo si está vacío, y una sucursal se cierra, con motivo, solo cuando no le quedan productos, traslados sin terminar, cajas abiertas, separaciones por recoger ni reparaciones por entregar, y nunca si es la única abierta. En una sucursal cerrada no se vende ni se guarda stock y las personas asignadas dejan de entrar a ella; su historial se sigue consultando y se puede abrir otra vez, igual que un almacén sin uso. Consultar pide `config:view` y cambiar pide `config:edit`; cada cambio queda auditado. | M | 5 |
| RF-INV-02 | Registrar unidades serializadas con estado (`DISPONIBLE, RESERVADO, VENDIDO, EN_SERVICIO, EN_RMA, DEVUELTO, BAJA`). | M | 5 |
| RF-INV-03 | Validar formato de IMEI (15 dígitos, Luhn) y unicidad de series/IMEI. | M | 5 |
| RF-INV-04 | Registrar movimientos (entrada, salida, ajuste, transferencia) con motivo y documento origen. | M | 5 |
| RF-INV-05 | Kárdex valorizado por producto y almacén (costo promedio ponderado; costo específico para serializados). | M | 5 |
| RF-INV-06 | Transferencias entre almacenes con estados (`SOLICITADA, EN_TRÁNSITO, RECIBIDA`). | M | 6 |
| RF-INV-07 | Conteos cíclicos y totales con app (escaneo), diferencias y ajuste aprobado. | M | 6 |
| RF-INV-08 | Reservas con vencimiento automático: una reserva para una venta en curso vence a los 15 min (parámetro) y libera la unidad o la cantidad. Las separaciones tienen su propia vigencia (RF-POS-06). | M | 6 |
| RF-INV-09 | **Stock mínimo y avisos de stock bajo:** stock mínimo por producto y sucursal, que fija quien tenga `stock_minimum:edit`. Cuando el disponible de la sucursal llega al mínimo, push en la app a quienes tengan `stock_alert:receive` en esa sucursal, una vez por caída (RN-41), y, si el correo está configurado, resumen diario por correo a las 08:00. Listados de solo lectura de stock bajo y de unidades sin movimiento por más de 90 días (parámetro), estos últimos sin avisos. | S | 6 |
| RF-INV-10 | Consultar historial completo de una unidad por serie/IMEI (compra, venta, servicio, garantía). | M | 6 |
| RF-INV-11 | **Sugerencias según las ventas:** con la venta promedio de los últimos 90 días (parámetro), el sistema sugiere al responsable de cada sucursal el mínimo de cada producto, la cantidad a reponer y los productos sin ventas que conviene dejar de reponer (descarte). Decide una persona: aplicar el mínimo, crear un borrador de orden de compra o dejar de reponer el producto en esa sucursal (RN-42). Usa el mismo cálculo que las proyecciones de RF-REP-03. | S | 14 |

### 3.4 Compras y recepción (PUR)
| ID | Requisito | Prio | Sprint |
|---|---|---|---|
| RF-PUR-01 | Gestionar proveedores (RUC, contactos, condiciones de pago, garantía que otorgan). | M | 7 |
| RF-PUR-02 | Registrar cotizaciones y compararlas. | S | 7 |
| RF-PUR-03 | Crear órdenes de compra con estados y aprobación por monto. | M | 7 |
| RF-PUR-04 | Recibir mercadería total o parcial contra una OC. | M | 8 |
| RF-PUR-05 | Capturar series/IMEI por escáner (app) durante la recepción, en lote. | M | 8 |
| RF-PUR-06 | Registrar diferencias (faltantes, sobrantes, dañados). | M | 8 |
| RF-PUR-07 | Iniciar la garantía de proveedor de cada unidad recibida. | M | 8 |
| RF-PUR-08 | Registrar la factura del proveedor y generar la cuenta por pagar. | M | 8 |

### 3.5 Clientes, ventas y POS (POS)
| ID | Requisito | Prio | Sprint |
|---|---|---|---|
| RF-POS-01 | Registrar clientes (DNI/RUC/CE) escribiendo los datos con validación de formato (dígito verificador del RUC) o, en la app, leyendo el DNI físico con la cámara de la tablet sin conexión; sin consulta a servicios externos de padrón (ADR-017). | M | 9 |
| RF-POS-02 | Abrir y cerrar caja con arqueo y diferencias. | M | 9 |
| RF-POS-03 | Vender desde la app Kotlin: buscar o escanear, agregar, exigir escaneo de serie en productos serializados. | M | 9 |
| RF-POS-04 | Aplicar descuentos según los límites del perfil (RF-SEC-05). El precio con descuento de cada línea queda en soles enteros, al sol más cercano, con cualquier medio de pago; el límite se compara con el porcentaje pedido. | M | 9 |
| RF-POS-05 | Pagos mixtos: efectivo, tarjeta (terminal externo), transferencia y billeteras QR. | M | 9 |
| RF-POS-06 | Cotizaciones y separación de productos (reserva). | S | 9 |
| RF-POS-07 | Imprimir ticket en impresora térmica Bluetooth/red y enviar comprobante por correo/WhatsApp. | M | 10 |
| RF-POS-08 | Emitir boleta y factura electrónica firmadas con el certificado de TechStore y enviadas a una OSE (ADR-007). | M | 10 |
| RF-POS-09 | Devoluciones y cambios con nota de crédito; la unidad vuelve a inventario con estado según inspección. Se aceptan hasta 7 días calendario después de la compra y solo en la sucursal donde se compró. Un producto fallado va por garantía, también después de ese plazo. | M | 10 |
| RF-POS-10 | Anular una venta completa solo el mismo día de la venta (America/Lima) y con autorización; desde el día siguiente se hace como devolución (RF-POS-09). La venta repetida que se descubre al sincronizar se anula aunque sea otro día (CU-12, 3b). | M | 10 |
| RF-POS-11 | Operar en **modo contingencia** sin internet (ver §3.8). | M | 12 |
| RF-POS-12 | **Comandos de voz** en el POS (ver §3.9). | M | 13 |

### 3.6 Garantías (WAR) — seguimiento de plazos
| ID | Requisito | Prio | Sprint |
|---|---|---|---|
| RF-WAR-01 | Al vender una unidad, crear automáticamente su garantía de venta con inicio = fecha de entrega y fin = inicio + meses de la política vigente. | M | 11 |
| RF-WAR-02 | Guardar la política aplicada como copia (si la política cambia después, la garantía no cambia). | M | 11 |
| RF-WAR-03 | Calcular el estado: `VIGENTE`, `POR_VENCER` (≤ 30 días, configurable), `VENCIDA`, `EN_RECLAMO`, `ANULADA`. | M | 11 |
| RF-WAR-04 | Consultar la garantía por serie, IMEI, número de comprobante, DNI/RUC o teléfono del cliente, mostrando días restantes. | M | 11 |
| RF-WAR-05 | Registrar reclamos de garantía que generan una orden de servicio vinculada. | M | 11 |
| RF-WAR-06 | Extender el fin de la garantía por los días que el equipo estuvo en reparación (configurable sí/no). | S | 11 |
| RF-WAR-07 | Al reemplazar una unidad, transferir la garantía restante (o reiniciarla según política). | S | 11 |
| RF-WAR-08 | Seguimiento de la garantía del proveedor para gestionar el RMA a tiempo: consulta y listado de las garantías de proveedor por vencer, de solo lectura y sin alertas (ADR-010). | M | 11 |
| RF-WAR-09 | Garantía de reparación (p. ej. 90 días) sobre el trabajo y repuestos de una orden de servicio. | M | 11 |
| RF-WAR-10 | Proceso diario que recalcula estados para las consultas, listados y paneles. No genera alertas internas ni avisos al cliente (ADR-010). | M | 11 |
| RF-WAR-11 | Panel de garantías: por vencer, en reclamo, tiempo promedio de resolución, tasa de fallas por marca/modelo. | S | 14 |
| RF-WAR-12 | El cliente consulta su garantía en la web con su comprobante. | C | 25 |

### 3.7 Servicio técnico (SRV)
| ID | Requisito | Prio | Sprint |
|---|---|---|---|
| RF-SRV-01 | Crear orden de servicio con datos del equipo, falla reportada, accesorios entregados y fotos. | M | 11 |
| RF-SRV-02 | Estados: `RECIBIDO → DIAGNÓSTICO → PRESUPUESTO → APROBADO/RECHAZADO → EN_REPARACIÓN → LISTO → ENTREGADO` (+ `EN_RMA`). | M | 11 |
| RF-SRV-03 | Determinar automáticamente si la orden está cubierta por garantía. | M | 11 |
| RF-SRV-04 | Presupuesto y aprobación del cliente (firma en pantalla o mensaje). | M | 11 |
| RF-SRV-05 | Consumir repuestos desde el almacén de servicio técnico. | M | 11 |
| RF-SRV-06 | Notificar al cliente cambios de estado. | S | 11 |
| RF-SRV-07 | Cobrar el servicio desde el POS: la caja ve las reparaciones que el taller ya entregó, con sus repuestos y su mano de obra; no cambia el precio y puede agregar productos en el mismo cobro. | M | 11 |

### 3.8 Resiliencia ante desconexión (OFF)
| ID | Requisito | Prio | Sprint |
|---|---|---|---|
| RF-OFF-01 | Detectar pérdida de conexión y pasar a modo contingencia, mostrándolo claramente en pantalla. | M | 12 |
| RF-OFF-02 | Mantener en el dispositivo catálogo, precios, clientes frecuentes, unidades serializadas de la sucursal y políticas de garantía (sincronizados cada ≤ 15 min mientras hay conexión). | M | 12 |
| RF-OFF-03 | Vender sin conexión: productos no serializados y unidades serializadas que estén en la sucursal con estado `DISPONIBLE` en la caché local. | M | 12 |
| RF-OFF-04 | Emitir comprobantes de contingencia con numeración de un bloque reservado por dispositivo, enviándolos a la OSE al reconectar dentro del plazo legal. | M | 12 |
| RF-OFF-05 | Pagos sin conexión: efectivo y tarjeta con terminal autónomo; billeteras QR quedan "pendientes de verificación". | M | 12 |
| RF-OFF-06 | Cola local persistente de operaciones con clave de idempotencia; sincronización automática al reconectar. | M | 12 |
| RF-OFF-07 | Resolver conflictos (p. ej. unidad vendida dos veces) en una bandeja de conflictos para el supervisor. | M | 12 |
| RF-OFF-08 | Limitar el modo contingencia: duración máxima de sesión (12 h) y operaciones permitidas (sin anulaciones ni cambios de precio). No hay monto máximo por venta ni por sesión. | M | 12 |
| RF-OFF-09 | Conteos de inventario y recepciones sin conexión, sincronizados después. | S | 12 |
| RF-OFF-10 | Consultar garantías desde la caché local de la sucursal. | S | 12 |

### 3.9 Comandos de voz en el POS (VOZ)
| ID | Requisito | Prio | Sprint |
|---|---|---|---|
| RF-VOZ-01 | Activar la voz con botón de "pulsar para hablar" (nunca escucha permanente). | M | 13 |
| RF-VOZ-02 | Buscar productos por voz ("buscar iPhone 15 de 128"). | M | 13 |
| RF-VOZ-03 | Agregar al carrito por voz con cantidad ("agrega dos cargadores tipo C"). | M | 13 |
| RF-VOZ-04 | Consultar stock y precio ("¿cuántos Galaxy A55 hay?"). | M | 13 |
| RF-VOZ-05 | Consultar garantía ("garantía de la serie …" o "del IMEI …"). | S | 13 |
| RF-VOZ-06 | Quitar ítems, cambiar cantidad, vaciar carrito. | M | 13 |
| RF-VOZ-07 | Iniciar cobro y elegir medio de pago ("cobrar en efectivo"); **la confirmación final siempre es táctil**. | M | 13 |
| RF-VOZ-08 | Descuentos por voz solo dentro del límite del perfil y con confirmación táctil. | S | 13 |
| RF-VOZ-09 | Mostrar la transcripción y la interpretación antes de ejecutar; permitir corregir. | M | 13 |
| RF-VOZ-10 | Funcionar sin conexión con reconocimiento en el dispositivo y gramática local. | S | 13 |
| RF-VOZ-11 | Comandos conversacionales abiertos con asistente IA (requiere conexión). | C | 19 |

### 3.10 Finanzas, reportes y proyecciones (FIN/REP)
| ID | Requisito | Prio | Sprint |
|---|---|---|---|
| RF-FIN-01 | Cuentas por cobrar y por pagar con vencimientos. El Contador anota pagos, cobros y gastos; el Gerente solo los consulta. | M | 13 |
| RF-FIN-02 | Ingresos y egresos de caja; flujo de caja por sucursal. | M | 13 |
| RF-FIN-03 | Exportar asientos/ventas/compras en formato para el software contable. | M | 13 |
| RF-REP-01 | Reportes de ventas, márgenes, inventario valorizado, rotación y kárdex. Los costos y la ganancia solo los ve quien tiene ese permiso, aparte del de ver reportes. | M | 14 |
| RF-REP-02 | Panel gerencial web y móvil: ventas del día, frente a ayer a la misma hora, ganancia (con su permiso), promedio por venta, y el detalle por sucursal, vendedor, medio de pago y producto. | M | 14 |
| RF-REP-03 | **Proyecciones básicas en la app**: ventas proyectadas del mes y de cada sucursal frente a su meta, cuánto hay que vender por día para llegar, productos sin ventas en más de 90 días, días de cobertura de stock y sugerencia de reposición (promedio móvil / estacionalidad simple; el mismo cálculo de RF-INV-11). | M | 14 |
| RF-REP-04 | Predicción de demanda con modelos estadísticos/ML y explicación asistida por IA. | S | 20 |

### 3.11 Personal y remuneraciones (REM)
El negocio decide cómo paga a cada colaborador. El sistema no impone un modelo: registra el esquema de cada persona y calcula su remuneración con la política vigente.

| Esquema | Cómo se calcula | Ejemplo |
|---|---|---|
| `FIJO` | Sueldo base mensual, prorrateado por días si ingresa o cesa a mitad del periodo | Almacenero: S/ 1 500 al mes |
| `PORCENTAJE` | Solo comisión: % de la base comisionable de sus ventas u órdenes de servicio | Vendedor: 4 % de sus ventas netas sin IGV |
| `MIXTO` | Sueldo base + comisión | Vendedor: S/ 1 200 + 2 % de sus ventas; con ventas de S/ 60 000 cobra S/ 1 200 + S/ 1 200 = S/ 2 400 |

| ID | Requisito | Prio | Sprint |
|---|---|---|---|
| RF-REM-01 | Registrar colaboradores: documento, nombre, sucursal, cargo, fecha de ingreso y cese, y vínculo con su usuario del sistema. Todo colaborador que vende debe tener usuario, PIN de vendedor y fotocheck QR para poder autenticarse en las ventas. | M | 9 |
| RF-REM-02 | Asignar a cada colaborador un esquema de remuneración (`FIJO`, `PORCENTAJE` o `MIXTO`) con fecha de vigencia, sueldo base (si aplica), porcentaje de comisión y de qué se calcula, ventas o mano de obra (si aplica); conservar el historial de cambios. Solo el Administrador cambia montos y porcentajes, con una proyección de cuánto ganaría según lo que venda. | M | 9 |
| RF-REM-03 | Atribuir cada venta a uno o más vendedores con porcentaje de reparto (suma 100 %). **Solo se atribuye a vendedores que se autenticaron en esa misma venta (RF-SEC-13)**; no hay vendedor por defecto. Corregir la atribución de una venta confirmada requiere autorización de gerencia, notifica a los vendedores afectados y queda auditado. | M | 9 |
| RF-REM-04 | Configurar (el Administrador) políticas de comisión versionadas según las políticas del negocio: base comisionable (venta neta sin IGV o margen bruto), tasa general, tasas por categoría, marca o producto, tramos escalonados por cumplimiento de meta y tope opcional. La meta de venta es de cada vendedor y de cada mes: el Administrador y el Gerente ponen las de todas las sucursales, y el Supervisor, las de la suya. | M | 13 |
| RF-REM-05 | Calcular la comisión al confirmar cada venta (las de contingencia, al sincronizarse) con la política vigente en la fecha de la venta, y revertirla en proporción ante devoluciones, notas de crédito o anulaciones. | M | 13 |
| RF-REM-06 | Comisión de técnicos sobre la mano de obra cobrada en órdenes de servicio; las reparaciones en garantía comisionan según la política (monto fijo por reparación o nada). | S | 13 |
| RF-REM-07 | Reglas de la política: productos o categorías sin comisión, menor tasa si el descuento supera un límite y ventas al crédito que comisionan recién al cobrarse (configurable). | S | 13 |
| RF-REM-08 | Liquidar por periodo (mensual por defecto; quincenal configurable): sueldo fijo prorrateado + comisiones − reversiones = bruto, más ajustes con motivo. Flujo: abierto, en revisión, aprobado por gerencia y cerrado. Un periodo cerrado no se modifica; los ajustes posteriores van al siguiente. | M | 14 |
| RF-REM-09 | Complemento a la RMV como parámetro, **apagado** por decisión del negocio (2026-12-22): si un colaborador con esquema `PORCENTAJE` o `MIXTO` queda por debajo de la RMV, se le paga lo que resulte y no se agrega nada. Un contador o abogado laboral debe confirmar si la norma lo permite antes de la primera liquidación; si corresponde pagarlo, se enciende el parámetro. | M | 14 |
| RF-REM-10 | Exportar la liquidación (CSV/Excel) con detalle por colaborador para el software de planillas o el contador. | M | 14 |
| RF-REM-11 | **Comisión ganada individual (app):** tras autenticarse, cada vendedor ve en "Mis comisiones" el total ganado en el periodo, el detalle venta por venta (fecha, comprobante, base, tasa, monto y reversiones), la comisión pendiente (ventas aún no sincronizadas o al crédito sin cobrar) y su avance de meta. Solo ve lo suyo. | M | 13 |
| RF-REM-12 | **Comisión ganada individual (web):** tabla por vendedor con ventas, comisión ganada, reversiones, pendiente y avance de meta, con detalle por venta; el supervisor ve su sucursal y RR. HH. y gerencia, todas. Incluye el costo de personal sobre ventas, que el Supervisor no ve (RNF-20). | M | 13 |
| RF-REM-13 | Simular una política nueva sobre las ventas de un periodo anterior antes de activarla. | C | 20 |
| RF-REM-14 | **Comisión por venta:** al confirmarse cada venta, el sistema informa a cada vendedor autenticado el monto que ganó con ella (en su teléfono si tiene la app; en la caja compartida, en un aviso discreto que se cierra solo y que la política puede ocultar). En contingencia se muestra como estimado hasta sincronizar. | M | 13 |

**Fuera de alcance de la Fase 1:** la planilla legal completa (descuentos AFP/ONP, EsSalud, CTS, gratificaciones, boletas de pago y PLAME). El ERP entrega el bruto calculado; la planilla se procesa en el software de planillas o con el contador.

### 3.12 Marketing y leads por canal con bots de IA (MKT) — stream H, prioridad temprana
Se construye en paralelo a la Fase 1 (ADR-016). La columna "Sprint" indica el sprint del stream H.

| ID | Requisito | Prioridad | Sprint |
|---|---|---|---|
| RF-MKT-01 | **Campañas:** crear, editar, pausar y cerrar campañas con objetivo, fechas, canales, sucursales, productos o categorías promocionados, presupuesto y un código de campaña único (para anuncios, mensajes prellenados y UTM). | M | 3 |
| RF-MKT-02 | Registrar la inversión de cada campaña por canal y periodo (en soles) para calcular el costo por venta. Si la campaña atiende varias sucursales, la inversión se reparte según cuántas personas escribieron a cada una, sin contar a quien todavía no tiene sucursal. Mientras falte registrar algún día ya pasado, el costo de esa campaña no se muestra ni entra al total. La inversión de un envío de WhatsApp la registra el sistema: mensajes enviados por el precio de cada mensaje, que es un parámetro. La de los anuncios a un segmento se registra a mano, como en las demás campañas. | S | 10 |
| RF-MKT-03 | **WhatsApp Business (Cloud API):** recibir los mensajes por un webhook con firma verificada, crear o actualizar el lead del número y guardar la conversación. Responder dentro de la ventana de 24 h. | M | 4 |
| RF-MKT-04 | **Meta:** recibir los mensajes de Facebook Messenger e Instagram Direct y los formularios de Meta Lead Ads, y crear o actualizar el lead. | M | Tras ERP 1.0 |
| RF-MKT-05 | **TikTok:** recibir los leads de los formularios de TikTok Lead Generation. Si la API de mensajería de TikTok está disponible en Perú, recibir y responder también los mensajes directos. | M (formularios), S (mensajes) | Tras ERP 1.0 |
| RF-MKT-06 | **Atribución del lead a canal y campaña:** por la referencia del anuncio de clic a WhatsApp o Messenger, por el formulario de origen, por el código de campaña presente en el mensaje o por UTM. Sin señal, el lead queda como "orgánico" del canal. La atribución por formulario llega con las demás redes, después de ERP 1.0. | M | 6 |
| RF-MKT-07 | **Bot de IA, respuestas:** responder en español (Perú), en el canal del lead, preguntas de productos, características, precios de lista, stock por sucursal, horario y dirección de cada sucursal (RF-INV-01), medios de pago aceptados y políticas de garantía, **solo con datos que devuelvan las herramientas del ERP**. Sin dato, deriva. | M | 5 (stock: 9) |
| RF-MKT-08 | **Bot de IA, calificación:** obtener en la conversación el producto de interés, el presupuesto, la urgencia, la sucursal preferida y la forma de pago, y asignar un puntaje `CALIENTE`, `TIBIO` o `FRIO` con su motivo visible para el vendedor. | M | 5 |
| RF-MKT-09 | **Derivación a un vendedor:** cuando el cliente lo pide, cuando la confianza del bot es baja, cuando el tema está fuera de alcance (reclamo, descuento, cambio de precio, pago con tarjeta), cuando el lead es `CALIENTE` o `PRIORITARIO`, o cuando el supervisor de la sucursal o Marketing (`lead:assign`) pasan a un vendedor un lead que sigue con el bot. El bot avisa al cliente y deja de responder en esa conversación. | M | 5 |
| RF-MKT-10 | **Asignación:** repartir los leads entre los vendedores de la sucursal según reglas configurables (rotación, categoría, carga y horario), con un plazo máximo para la primera respuesta humana (SLA): por defecto 15 min, configurable por sucursal entre 5 y 60 por quien tenga `lead_rule:edit`. El cambio vale para los leads que se asignen desde ese momento y queda en el historial con quién, cuándo y motivo opcional. Si el plazo vence, el lead se reasigna y se avisa al supervisor. | M | 7 |
| RF-MKT-11 | **Bandeja de leads (web):** lista con filtros por estado, canal, campaña, sucursal, vendedor, puntaje y fecha; ficha con la conversación completa, la calificación, el historial de estados y la respuesta del vendedor desde el ERP. | M | 3 (lista), 7 (respuesta) |
| RF-MKT-12 | **"Mis leads" en la app:** el vendedor ve un cliente a la vez, empezando por el más urgente, y pasa a otro con un toque. Responde escribiendo, con respuestas listas (precio con stock o saldo, dirección, horario y "te espero") o con una foto, desde la conversación o desde el aviso del celular; llama al cliente que dio su teléfono; pide una separación (RF-MKT-18), y vende desde la conversación con el cliente y el producto ya puestos. En la caja, el POS reconoce al cliente y vincula la venta (RN-34). Sin internet se lee lo último que llegó y se puede llamar, pero no se responde; el texto escrito no se pierde. | S | 9 (separar: 11) |
| RF-MKT-13 | **Conversión y atribución a la venta:** al confirmarse una venta vinculada a un lead (de forma explícita o por coincidencia de teléfono o documento del cliente dentro de la ventana de atribución), el lead pasa a `GANADO` y la venta queda atribuida a su campaña. Un lead se cierra como `PERDIDO` con un motivo de una lista. | M | 9 |
| RF-MKT-14 | **Seguimiento:** enviar mensajes de seguimiento con plantillas aprobadas de WhatsApp solo a leads con consentimiento de marketing; recordar al vendedor los leads sin respuesta. | S | 11 |
| RF-MKT-15 | **Panel de marketing:** leads por canal y campaña, embudo por estado, tasa de conversión, tiempo de primera respuesta (bot y humano), porcentaje de derivación, costo por venta y ventas atribuidas, por sucursal y periodo. Muestra pocos datos a la vez: el resumen lleva hasta tres y el resto está en la ficha de cada campaña, canal o sucursal. El costo por lead no se muestra (decisión del negocio, 23/12/2026). La primera versión, para el piloto H-M1, solo cuenta personas por campaña, canal y sucursal. Los envíos de WhatsApp y los anuncios a segmentos (RF-MKT-24) entran a los totales y se ven en una sola fila, «Envíos a grupos», que abre la lista de envíos y la ficha de cada uno. | M | 10 (primera versión: 6) |
| RF-MKT-16 | **Configuración del bot sin programar:** tono, mensaje de bienvenida y aviso de privacidad, horario de atención humana, temas permitidos, respuestas fijas (preguntas frecuentes), umbral de derivación y presupuesto mensual de IA. Configuración versionada y auditada. | S | 11 |
| RF-MKT-17 | **Proyección, canal web y tienda física (fuera del MVP):** formulario y chat en la tienda en línea con el mismo bot, y registro del lead por el vendedor en la app o por QR en la tienda. Diseño y calendario en `docs/02` §13.7. | C | 15–16 (tienda), 23–25 (web) |
| RF-MKT-18 | **Separación por el bot:** a pedido del lead, el bot solicita una separación del producto en una sucursal mediante la API de ventas: muestra el precio de lista, el adelanto mínimo calculado por la política, la vigencia y las condiciones de devolución del adelanto, y envía las instrucciones de pago (QR de Yape o Plin, cuenta para transferencia o enlace de pago de la pasarela cuando esté contratada). El monto lo calcula el ERP, nunca el modelo. El vendedor que atiende el lead también puede pedirla desde "Mis leads" (`separation:request`), con las mismas condiciones. | M | 7 (solicitud), 11 (adelanto) |
| RF-MKT-19 | **Confirmación del adelanto:** el pago se verifica por la pasarela (enlace de pago) o por un usuario con `separation:confirm_payment` que revisa el comprobante de la billetera o la transferencia que el lead envía por el chat. Al confirmarse, se emite el comprobante del adelanto, se reserva la unidad hasta el vencimiento y el bot avisa al cliente. Si el lead ya envió su comprobante y nadie lo verifica dentro del bloqueo para pagar, la unidad sigue guardada y se avisa al supervisor (RN-36). | M | 11 |
| RF-MKT-20 | **Prioridad por separación:** un lead con separación confirmada pasa a `PRIORITARIO`: va primero en la bandeja y en "Mis leads", tiene un SLA más corto (por defecto 5 min en horario de atención, configurable por sucursal y nunca mayor que el de los demás leads) y genera un recordatorio al vendedor y otro al cliente, a las 10:00 del día anterior al vencimiento. Con separación solicitada y pendiente de pago, el lead es `CALIENTE`. | M | 7 (solicitud), 11 |
| RF-MKT-21 | **Perfil de contacto:** guardar a toda persona que escribe, deja un formulario o compra como un contacto único (fusionando canales por teléfono o documento) con su historial de leads, conversaciones, separaciones, compras, intereses y consentimientos. La lista muestra celular, última compra y quién lo atendió; la ficha, además, la separación vigente o vencida, el documento, el correo y el acceso a su conversación. Dos contactos no comparten celular ni documento. Quien solo puede ver contactos recibe el celular tapado, sin documento ni correo. | M | 8 |
| RF-MKT-22 | **Clasificación de contactos:** clasificar de forma automática y diaria a cada contacto por recurrencia (RN-40), intereses (categorías, marcas y productos consultados, extraídos de las conversaciones), etapa (lead abierto, separación vigente, separación vencida, comprador) y valor (recencia, frecuencia y monto de compra). | M | 8 (recurrencia), 10 (intereses y valor) |
| RF-MKT-23 | **Segmentos:** crear segmentos dinámicos por reglas combinables sobre la clasificación (por ejemplo "consultó iPhone en 30 días y no compró", "separación vencida", "cliente frecuente inactivo 90 días") y listas fijas; ver el tamaño del segmento y cuántos tienen consentimiento. Un segmento nuevo puede empezar con un ejemplo que ya trae nombre y reglas. En pantalla se llaman «grupos». | M | 10 |
| RF-MKT-24 | **Activación de remarketing:** enviar campañas de WhatsApp con plantilla aprobada a un segmento (solo contactos con consentimiento vigente, con tope de frecuencia) y sincronizar segmentos como audiencias personalizadas de Meta y TikTok con teléfonos y correos cifrados con SHA-256, incluidas las audiencias de exclusión (quienes ya compraron). Cada envío o sincronización se registra como una campaña de remarketing para medir sus leads y ventas; en el panel se ve a cuántos llegó, cuántos escribieron y cuántos compraron, con las mismas cifras que en Contactos. Al enviar se proponen la plantilla y el motivo, que se pueden cambiar; no se propone una plantilla enviada al mismo segmento en los últimos 14 días. Las audiencias de Meta y TikTok llegan después de ERP 1.0. | M | 12 |

**Fuera de alcance del stream H:** publicación orgánica de contenido y calendario editorial (Fase 4), compra y gestión de anuncios desde el ERP, bots que ofrecen descuentos, confirman pagos o reciben datos de tarjeta, separaciones sin adelanto verificado, envíos masivos sin consentimiento y CRM avanzado (oportunidades B2B, pronóstico comercial).

### 3.13 Fases posteriores (resumen)
| Área | Requisitos clave | Fase |
|---|---|---|
| Documentos, OCR, extracción | Captura con cámara (app), OCR, validación humana, vinculación a recepción (RF-DOC-01..08, §3.14). | 2 |
| RAG y asistente interno | KB interna con permisos, tool calling sobre casos de uso del ERP, voz conversacional. | 2 |
| E-commerce | Catálogo, búsqueda, carrito, checkout, pasarela, reservas omnicanal, recojo en tienda. | 3 |
| MCP | Servidor MCP de solo lectura para agentes externos (productos, disponibilidad, políticas). | 3 |
| Marketing de contenido y agentes | Publicación orgánica en redes sobre las cuentas ya conectadas en el stream H, calendario, IA de contenido, agentes con aprobación humana. (Campañas y leads con bots de IA se adelantan a la Fase 1, §3.12.) | 4 |
| Planilla completa (opcional) | Boletas de pago, aportes y PLAME a partir de la liquidación del ERP, o integración con un software de planillas. | 4, a evaluar |

### 3.14 Lectura con la cámara y documentos (DOC), Fase 2
Aprobados el 2026-12-22 ([levantamiento 02](levantamiento/02-lectura-ocr-productos/validacion.md)). El motor de lectura se decide en un ADR antes del Sprint 16. El escaneo de códigos de barras de la Fase 1 (RF-PUR-05, RF-INV-07, RF-POS-03) no cambia.

| ID | Requisito | Prio | Sprint |
|---|---|---|---|
| RF-DOC-01 | La app debe leer con la cámara el IMEI, la serie o el código del producto: primero el código de barras y, si falta o no se puede leer, el texto impreso (OCR). La lectura ocurre en el dispositivo y sin conexión, y siempre se puede escribir a mano. La foto de la etiqueta no se guarda. | S | 16 |
| RF-DOC-02 | Con el dato leído, el sistema debe buscar en este orden: unidad registrada, código de barras o código de la variante, y marca y modelo. Si hay una coincidencia, muestra el producto; si hay varias, la persona elige; si no hay, ofrece registrar uno nuevo a quien tenga permiso. | S | 16 |
| RF-DOC-03 | El sistema debe validar lo leído como si se hubiera escrito: IMEI de 15 dígitos con Luhn y serie o IMEI sin repetir (RF-INV-03). Una serie leída como texto se muestra junto a su imagen para que la persona la compare. | S | 16 |
| RF-DOC-04 | Al registrar un producto nuevo, el sistema debe rellenar los campos que reconozca en la etiqueta o caja: marca, modelo, atributos de la categoría (color, memoria), código de barras, y serie o IMEI. Lo que no reconozca o lea con duda queda marcado para completar; nunca se inventa un valor. | S | 17 |
| RF-DOC-05 | Antes de guardar, el sistema debe mostrar todos los campos leídos, editables, y un botón «Confirmar y guardar». Al pulsarlo, los campos obligatorios vacíos o inválidos se marcan en rojo con su frase y no se guarda nada hasta corregirlos. | S | 16 |
| RF-DOC-06 | El sistema debe leer documentos de compra (factura, boleta o guía) y extraer proveedor, RUC, número, fecha, productos, cantidades, costos y series si aparecen; compararlos con la orden de compra y mostrar las diferencias antes de confirmar. La foto del documento se guarda como sustento; el plazo está por validar con el contador. | S | 17 |
| RF-DOC-07 | El sistema debe registrar en auditoría quién confirmó, cuándo, desde qué dispositivo, y qué campos se leyeron, se corrigieron o se escribieron a mano. | S | 16 |
| RF-DOC-08 | El sistema debe leer el XML de la factura electrónica del proveedor cuando exista, y usar el OCR solo si no lo hay. | S | 17 |

### 3.15 Paquetes y licencia de la instalación (LIC)
Aprobados el 2026-12-23 ([plan](levantamiento/04-licencias-por-paquete/plan.md), ADR-028). Cada cliente tiene su propia instalación. «Proveedor» es quien vende y administra el software.

| ID | Requisito | Prio | Sprint |
|---|---|---|---|
| RF-LIC-01 | El proveedor debe poder decidir qué paquetes tiene cada instalación. El paquete Básico siempre está incluido. | M | 3 |
| RF-LIC-02 | El sistema debe permitir una acción solo si su paquete está contratado y el perfil de la persona la permite. Rige también para el Administrador, y el servidor lo valida en cada solicitud. | M | 3 |
| RF-LIC-03 | Un módulo no contratado no debe verse en ninguna parte del sistema, tampoco para el Administrador: ni en el menú, ni en los perfiles, ni en avisos o mensajes. El nombre de un perfil no cuenta, aunque coincida con el de un módulo («Marketing»). Su dirección se comporta como una que no existe. Lo que la auditoría ya guardó de ese módulo se conserva, pero su consulta no lo muestra mientras no esté contratado. | M | 3 |
| RF-LIC-04 | Quitar un paquete no debe borrar datos ni lo asignado a los perfiles; al volver a contratarlo, cada perfil recupera lo que tenía. | M | 3 |
| RF-LIC-05 | Los procesos automáticos y los mensajes externos deben respetar los paquetes: cada proceso define si, sin su paquete, sigue registrando o se detiene. | M | 4 |
| RF-LIC-06 | Los paquetes, sus vencimientos y el máximo de sucursales deben venir en una licencia firmada, que se carga sin reiniciar y queda en la auditoría. Una licencia alterada, de otra instalación o anterior a la vigente se rechaza. | M | 5 |
| RF-LIC-07 | El sistema debe impedir crear o reactivar sucursales por encima del máximo de la licencia, sin cerrar las que ya existen. | M | 5 |
| RF-LIC-08 | Al vencer un paquete, el sistema debe pasarlo por gracia, solo lectura y apagado, con aviso al Administrador. El Básico no se corta solo. | S | 9 |
| RF-LIC-09 | La app debe respetar los paquetes también sin internet. Lo hecho antes del corte se acepta al sincronizar. | M | 12 |

---

## 4. Requisitos no funcionales

| ID | Atributo | Requisito medible |
|---|---|---|
| RNF-01 | Rendimiento API | p95 < 300 ms en consultas de catálogo, stock y garantía con 50 usuarios concurrentes. |
| RNF-02 | Rendimiento POS | Agregar ítem por escaneo < 300 ms; venta completa (cobrar → ticket) < 2 s en línea y < 1 s en contingencia. |
| RNF-03 | Voz | Transcripción + interpretación < 1,5 s; precisión de intención ≥ 95 % en el conjunto de prueba de 200 frases. |
| RNF-04 | Disponibilidad | 99,5 % mensual del backend en horario comercial (9:00–21:00). |
| RNF-05 | Continuidad | Las sucursales venden hasta **72 h** sin conexión; sincronización de 500 operaciones < 2 min al reconectar. |
| RNF-06 | Integridad | Cero ventas duplicadas por reintentos (idempotencia); cero unidades serializadas vendidas dos veces en línea. |
| RNF-07 | Respaldo | RPO ≤ 15 min (WAL/PITR), RTO ≤ 4 h; prueba de restauración mensual documentada. |
| RNF-08 | Seguridad | Cumplir OWASP ASVS 4.x nivel 2; TLS 1.2+; datos sensibles cifrados en reposo; secretos fuera del código. |
| RNF-09 | Sesiones | Web: inactividad 30 min; POS: sesión de turno máx. 12 h con desbloqueo por PIN. |
| RNF-10 | Auditoría | Registros de auditoría inalterables (encadenados por hash) y retenidos ≥ 5 años. |
| RNF-11 | Privacidad | Cumplir la Ley 29733 y su reglamento (consentimiento, finalidad, derechos ARCO). |
| RNF-12 | Usabilidad | Venta típica en ≤ 5 toques sin contar el PIN del vendedor ni el documento del cliente; un cajero nuevo opera solo tras ≤ 2 h de capacitación (SUS ≥ 75). |
| RNF-13 | Accesibilidad | Web WCAG 2.2 AA; app con tamaños táctiles ≥ 48 dp y soporte de TalkBack en flujos principales. |
| RNF-14 | Compatibilidad | Web: últimas 2 versiones de Chrome, Edge y Firefox; app: Android 10+ (voz offline Android 13+). |
| RNF-15 | Mantenibilidad | Cobertura de pruebas ≥ 80 % en dominio/aplicación; límites de módulos verificados en CI. |
| RNF-16 | Observabilidad | Trazas, métricas y logs correlacionados (OpenTelemetry); alertas de errores y de cola de sincronización. |
| RNF-17 | Escalabilidad | Soportar 10 sucursales, 50 dispositivos POS y 200 000 unidades serializadas sin cambiar la arquitectura. |
| RNF-18 | Localización | Español (Perú), zona horaria America/Lima, montos con 2 decimales y redondeo según norma. |
| RNF-19 | Exactitud de remuneraciones | Comisiones exactas al céntimo y reproducibles: recalcular un periodo con los mismos datos da el mismo resultado. Cada importe se puede rastrear hasta la venta, la política y la versión usadas. |
| RNF-20 | Confidencialidad de remuneraciones | Sueldos y comisiones solo visibles para quien tenga en su perfil los permisos de remuneraciones (por defecto Administrador, RR. HH., Gerente y Contador); cada colaborador ve solo lo suyo. Cambiar montos y porcentajes exige un permiso propio que, por defecto, solo tiene el Administrador. Todo cambio de esquema o política queda auditado. |
| RNF-21 | Autenticación del vendedor | Paso de autenticación ≤ 4 s con PIN y ≤ 2 s con biometría (p95); verificación local en contingencia ≤ 500 ms. El PIN no se muestra en pantalla, no se dicta por voz y no viaja ni se guarda en claro. |
| RNF-22 | Autorización | El 100 % de los casos de uso y endpoints declara su permiso; una prueba automática falla si alguno no lo hace. La verificación de permiso suma ≤ 5 ms (p95) por solicitud. Un cambio de perfil rige en ≤ 60 s en la web y en la siguiente sincronización en la app. |
| RNF-23 | Componentes reutilizables | Toda pantalla web se arma con la librería compartida `ui` y toda pantalla de la app con el módulo `:core:designsystem`, ambos con los tokens de la dirección visual v2. Una pieza que aparece en dos o más pantallas pasa a la librería; una pantalla no copia ni reimplementa un componente que ya existe. Cero colores, tipografías ni espaciados literales fuera de los tokens (regla de lint). Cada componente compartido tiene catálogo visual (Storybook o Compose Preview), pruebas propias y cumple RNF-13. |
| RNF-24 | Buenas prácticas de código | Principios SOLID y código limpio; nombres del dominio según el glosario; formato automático; análisis estático sin errores ni advertencias nuevas; complejidad ciclomática ≤ 10 por método; duplicación ≤ 3 %; sin código muerto ni `TODO` sin issue; sin secretos ni datos personales en código o logs; dependencias sin vulnerabilidades altas o críticas; revisión de una persona en cada PR. Todo se verifica en CI. |
| RNF-25 | Tiempo de respuesta del bot | El webhook acusa recibo en ≤ 2 s y procesa de forma asíncrona. Primera respuesta del bot ≤ 10 s (p95) desde que llega el mensaje. El bot atiende 24/7 con disponibilidad del 99 % mensual; fuera del horario de atención humana informa cuándo responderá un vendedor. La primera respuesta humana a un lead derivado llega dentro del SLA de la sucursal (por defecto 15 min en horario de atención). |
| RNF-26 | Calidad del bot | En el conjunto de evaluación de 200 conversaciones: ≥ 90 % de respuestas correctas, ≥ 95 % de derivaciones correctas, cero precios o stock que no vengan de una herramienta del ERP y cero ofertas de descuento, reserva o pago. La evaluación corre en CI ante cada cambio de configuración, prompt o modelo. |
| RNF-27 | Privacidad, seguridad y costo del canal | Ley 29733: aviso de privacidad y de asistente automático en el primer mensaje; consentimiento de marketing separado y revocable con "BAJA"; datos de leads sin conversión anonimizados a los 12 meses (parámetro). Firma de cada webhook verificada; tokens de Meta y TikTok fuera del repositorio y rotados; conversaciones sin datos de tarjeta. Presupuesto mensual de IA y de plantillas con alerta al 80 %; al 100 % el bot pasa a respuestas fijas y deriva. Remarketing: banco de datos de contactos inscrito ante la Autoridad Nacional de Protección de Datos Personales; consentimiento específico para remarketing y para la transferencia a Meta y TikTok (flujo transfronterizo); audiencias solo con datos cifrados con SHA-256 y solo de contactos con consentimiento; una revocación sale de todas las audiencias en la siguiente sincronización (≤ 24 h). |
| RNF-28 | Separaciones con adelanto | Verificación del adelanto ≤ 15 min (p90) en horario de atención; cero separaciones confirmadas sin pago verificado; cero unidades serializadas separadas o vendidas dos veces (RN-01); el comprobante del adelanto se emite al confirmar el pago. |
| RNF-29 | Validación en dos capas | Todo dato que entra al sistema se valida en el cliente y otra vez en el servidor. La web (formulario) y la app (antes de guardar una operación sincronizable) validan obligatorios, formato, rangos, longitudes y dígitos verificadores (RUC, DNI, IMEI) para avisar al instante junto al campo, sin ir al servidor; esa validación ayuda al usuario y nunca es la autoridad. El servidor revalida el 100 % de las solicitudes y de las operaciones sincronizadas: la forma del dato según el contrato, las reglas del negocio en el dominio y el permiso y la sucursal en la aplicación; la base de datos defiende las RN críticas con restricciones. Lo que depende de datos que el cliente no tiene o pueden cambiar (stock disponible, código único, permiso vigente) lo decide solo el servidor. Las reglas de forma se escriben una vez en el contrato y de ahí salen el servidor y los clientes; los validadores propios dan el mismo resultado en las tres plataformas. Un dato inválido recibe `422` con un `code` estable y la lista de errores por campo, que la interfaz muestra junto a cada campo. Medible: cada operación de escritura tiene una prueba que envía datos inválidos directo a la API, sin pasar por un cliente, y espera el rechazo con el campo correcto; cero diferencias entre plataformas en los casos de prueba compartidos de los validadores; ninguna regla existe solo en el cliente. |
| RNF-30 | Avisos de resultado | Lo que ya se hizo se cuenta en un aviso flotante que se va solo: uno a la vez, con una frase y, como mucho, un botón. Sale en la web, la app y la caja, y se omite si la pantalla ya muestra el resultado. Dura 6 segundos, o 10 si lleva botón; no se va mientras tenga encima el mouse o el teclado, y el lector de pantalla lo lee. «Deshacer» solo se ofrece si la especificación de esa función lo permite y el servidor lo hace con sus permisos y su auditoría; nunca es el único camino para corregir, y no se ofrece al anular una venta u otro documento, cambiar permisos ni dar de baja a alguien. Un error, un dato mal escrito, una falta de permiso, una pregunta previa o la falta de internet no van en este aviso: se quedan a la vista (`docs/04`, «Formas suaves», regla 9). |

---

## 5. Casos de uso

Diagrama: `uml/01-casos-de-uso.puml`. Se detallan los críticos; el resto sigue la misma plantilla en el backlog.

### CU-01 Vender en el POS (en línea)
| Campo | Detalle |
|---|---|
| Actor | Cajero (secundario: Supervisor, OSE) |
| Precondición | Caja abierta; dispositivo registrado; sesión de turno activa. |
| Flujo principal | 1. El cajero escanea o busca un producto (táctil o voz). 2. Si es serializado, el sistema pide escanear la serie/IMEI y valida que esté `DISPONIBLE` en la sucursal; la reserva. 3. Repite por cada ítem. 4. Identifica al cliente (opcional para boleta bajo el monto mínimo). 5. Elige medio(s) de pago. 6. **Cada vendedor de la venta se autentica (CU-17)**; si son varios, se indica el reparto. 7. Confirma (táctil). 8. El sistema registra la venta con sus vendedores autenticados, descuenta inventario, crea garantías, calcula la comisión de cada vendedor, emite el comprobante y lo imprime. 9. Cada vendedor ve la comisión que ganó con esa venta (RF-REM-14). |
| Alternos | 2a. Unidad no disponible → mensaje y sugerencia de otra unidad. 4a. Descuento sobre el límite → autorización de supervisor (CU-09). 6a. PIN incorrecto → reintento; al quinto fallo, vendedor bloqueado en el dispositivo; al octavo en 24 h entre todos, bloqueado en todos (RF-SEC-14). 6b. Sin vendedor autenticado → no se puede confirmar. 8a. OSE no responde → comprobante queda pendiente de envío; la venta se confirma. |
| Postcondición | Venta `CONFIRMADA`, kárdex actualizado, garantías `VIGENTE`, auditoría registrada. |
| Requisitos | RF-POS-03..08, RF-WAR-01, RF-SEC-13, RF-REM-03, RF-REM-14, RNF-02, RNF-06, RNF-21 |

### CU-02 Vender en modo contingencia
| Campo | Detalle |
|---|---|
| Actor | Cajero |
| Precondición | Catálogo y unidades sincronizados en las últimas 72 h; sesión de turno vigente; bloque de numeración de contingencia disponible. |
| Flujo principal | 1. El sistema detecta la falta de conexión y muestra la banda "Contingencia". 2. Igual a CU-01 pasos 1–7 usando datos locales; el PIN del vendedor se verifica contra el verificador local y el dispositivo firma la constancia. 3. El dispositivo asigna número del bloque reservado, genera el comprobante, imprime y guarda la operación en la cola local con clave de idempotencia. 4. Al reconectar, la cola se envía en orden; el servidor confirma cada operación. |
| Alternos | 3a. Bloque de numeración agotado → solo ventas con ticket interno "pendiente de comprobante" (si la normativa lo permite) o detener ventas. 4a. Conflicto (unidad ya vendida) → operación a la bandeja de conflictos (CU-12). 4b. El vendedor estaba inactivo o fuera de la sucursal en la fecha de la venta → venta aplicada, atribución a la bandeja de conflictos y sin comisión hasta resolverla. |
| Postcondición | Ventas sincronizadas y comprobantes enviados a la OSE. |
| Requisitos | RF-OFF-01..08, RNF-05 |

### CU-03 Venta por comandos de voz
| Campo | Detalle |
|---|---|
| Actor | Cajero |
| Flujo principal | 1. Mantiene pulsado el botón de micrófono y habla ("agrega dos fundas iPhone 15"). 2. El sistema transcribe en el dispositivo. 3. El intérprete identifica intención (`AGREGAR`), cantidad (2) y producto (búsqueda difusa). 4. Muestra transcripción + interpretación + producto encontrado. 5. Si hay un solo candidato con confianza alta, lo agrega y muestra "deshacer"; si hay varios, muestra opciones para tocar. |
| Alternos | 3a. Intención no reconocida → "No entendí, ¿puedes repetir?". 3b. Comando sensible (cobrar, descuento) → requiere confirmación táctil. 3c. La autenticación del vendedor nunca se hace por voz: el PIN se teclea. |
| Requisitos | RF-VOZ-01..10, RNF-03 |

### CU-04 Recibir mercadería con series
Actor: Almacenero. Flujo: selecciona OC → escanea cada caja/unidad (series/IMEI en lote) → el sistema valida formato, duplicados y cantidades → registra diferencias → confirma → crea unidades `DISPONIBLE`, kárdex, garantía de proveedor y cuenta por pagar. Alternos: serie duplicada, cantidad mayor a la OC (requiere aprobación), unidad dañada (`BAJA`/RMA). Requisitos: RF-PUR-04..08, RF-INV-02..05.

### CU-05 Consultar garantía
Actor: Cajero o Técnico (fase 3: Cliente). Flujo: ingresa o escanea serie/IMEI/comprobante, o lo dicta por voz → el sistema muestra producto, cliente, fecha de venta, política, fecha de fin, **días restantes** y estado (semáforo) → historial de reclamos. Requisitos: RF-WAR-03, RF-WAR-04.

### CU-06 Registrar reclamo de garantía
Actor: Técnico. Flujo: consulta la garantía (CU-05) → si está `VIGENTE`/`POR_VENCER`, crea orden de servicio cubierta → la garantía pasa a `EN_RECLAMO` y la unidad a `EN_SERVICIO` → al entregar, la garantía vuelve a `VIGENTE` con fin extendido por los días en reparación (si aplica). Alternos: garantía vencida → orden de servicio con presupuesto; falla por mal uso → reclamo rechazado con evidencia (fotos). Si se requiere, inicia RMA al proveedor verificando su garantía (RF-WAR-08).

### CU-07 Actualización diaria de estados de garantía
Actor: Sistema (tarea programada 02:00). Flujo: recalcula estados → refresca el panel de garantías → publica métricas. No genera alertas ni avisos: las garantías de proveedor por vencer se consultan en su listado (RF-WAR-08, ADR-010).

### CU-08 Iniciar sesión y autorizar
Actor: Cualquier usuario. Flujo web: Angular → BFF → Keycloak (código + PKCE) → MFA si el perfil lo exige → sesión con cookie segura. Flujo app: AppAuth (código + PKCE) → tokens en Android Keystore → PIN de turno. Quien olvidó su contraseña pide una temporal a su Administrador o, si el correo está configurado, un enlace (RF-SEC-22). Cada solicitud se autoriza por permiso, sucursal y límite. Ver `uml/12-secuencia-autenticacion.puml`.

### CU-09 Autorización de supervisor
Actor: Cajero + Supervisor. Flujo: el sistema detecta acción sobre el límite → muestra "requiere autorización" → el supervisor ingresa su PIN o escanea su QR personal en el dispositivo → se valida (en línea contra el servidor; en contingencia contra el verificador local firmado) → se registra en auditoría con ambos usuarios.

### CU-10 Abrir y cerrar caja
Apertura con monto inicial; cierre con arqueo por medio de pago, diferencias y firma del supervisor; en contingencia el cierre queda provisional hasta sincronizar.

### CU-11 Transferir y contar inventario
Transferencia: origen crea, despacha (unidades `EN_TRÁNSITO`), destino escanea y recibe. Conteo: app escanea, compara con teórico, diferencias a aprobación de ajuste.

### CU-12 Resolver conflictos de sincronización
| Campo | Detalle |
|---|---|
| Actor | Supervisor, o cualquier usuario con `conflict:resolve` en la sucursal |
| Precondición | La caja volvió a tener internet y envió sus ventas (CU-02, paso 4). Todas están registradas: una venta cobrada no se rechaza. |
| Flujo principal | 1. Abre la bandeja en la caja y ve cada conflicto: qué pasó, las operaciones y las cajas. 2. Se identifica con su PIN una sola vez; vale para todos los conflictos hasta que se vuelve a vender en esa caja. 3. Elige la resolución que corresponde (alternos). 4. Queda auditado quién decidió, qué y cuándo. |
| Alternos | 3a. Mismo IMEI o serie en dos ventas: busca en la tienda qué unidad igual falta. Si falta una, se escaneó mal: se corrige la unidad de la venta que corresponde, su garantía pasa al IMEI o serie correcto y las dos ventas quedan. 3b. Mismo IMEI o serie y no falta ninguna unidad: se cobró dos veces; elige qué venta se anula, con nota de crédito (RN-07) y devolución por el medio con que se pagó. 3c. Se vendió más de lo que había de un producto sin serie (RN-02): cuenta lo que queda y la diferencia va a un ajuste aprobado (RF-INV-07); las ventas quedan. 3d. Se vendió la unidad de una separación (RN-38): la venta queda y la separación se resuelve según CU-23, 9f. 3e. La atribución de un vendedor no pasó la revalidación (CU-02, 4b): no se decide en la caja; la resuelve gerencia (CU-17) y mientras tanto no hay comisión. |
| Postcondición | Cada venta con su unidad correcta o anulada con nota de crédito, diferencias de stock en un ajuste por aprobar y decisión auditada. |
| Requisitos | RF-OFF-06, RF-OFF-07, RF-INV-07, RN-01, RN-02, RN-07, RN-22, RN-38 |

### CU-13 Consultar proyecciones en la app
Actor: Gerente. Flujo: abre "Reportes" y elige "Este mes" → ve cómo cerraría el mes frente a la meta, por sucursal y por semana, y cuánto hay que vender por día → ve qué se acaba en menos de 14 días, cuánto pedir y cuánto costaría → puede crear un borrador de OC por proveedor desde la sugerencia; Compras lo revisa y decide (RN-42). Sin internet ve lo último que se guardó y no crea borradores.

### CU-14 Gestionar orden de servicio
Actor: Técnico. Ver estados en RF-SRV-02 y `uml/09-estado-orden-servicio.puml`.

Cobro y entrega en la caja (RF-SRV-07):

| Campo | Detalle |
|---|---|
| Actor | Cajero (secundario: Técnico) |
| Precondición | Caja abierta; reparación terminada y entregada por el taller a la caja, con todo lo que dejó el cliente. |
| Flujo principal | 1. Busca la reparación por celular, nombre o número de orden, o escanea la orden. 2. El sistema muestra el equipo, lo que se hizo, los repuestos, la mano de obra y lo que dejó el cliente. 3. Reconoce al cliente por su celular. 4. Cobra con uno o más medios de pago. 5. El sistema emite la boleta o la factura, cierra la orden y crea la garantía de la reparación (RF-WAR-09). 6. Entrega el equipo, lo que dejó el cliente y su vuelto. |
| Alternos | 1a. Aún está en reparación, falta que el cliente acepte el precio o sigue en el taller: se ve cómo va, sin cobrar. 1b. La cubre la garantía: no paga y se la entregan en el taller. 1c. Ya se pagó: no se cobra otra vez. 4a. El total pasa de S/ 700.00: la boleta pide el DNI antes de cobrar. 4b. Quiere factura: ingresa el RUC; si es una empresa nueva, también su razón social y su dirección. 4c. Lleva también un producto: se suma al mismo cobro y quien lo vendió pone su PIN (CU-17). 4d. Sin internet: se cobran las reparaciones que ya estaban en la lista; el pago con Yape, Plin o transferencia se revisa después y el comprobante se envía solo al volver internet. |
| Postcondición | Orden `ENTREGADO`, venta y comprobante registrados, garantía de reparación vigente y comisión del técnico calculada sobre la mano de obra. |
| Requisitos | RF-SRV-07, RF-WAR-09, RF-REM-06, RF-SEC-13, RN-20 |

### CU-15 Configurar el esquema de remuneración
| Campo | Detalle |
|---|---|
| Actor | Administrador (el responsable de personal registra al colaborador y consulta) |
| Precondición | Colaborador registrado, o en la misma pantalla al registrarlo. |
| Flujo principal | 1. Abre la ficha del colaborador. 2. Elige el tipo de sueldo: fijo, por porcentaje o mixto. 3. Según el tipo, ingresa el sueldo base, el porcentaje de comisión (de ventas o de mano de obra) o ambos; el sistema muestra en un gráfico cuánto ganaría según lo que venda y lo compara con el sueldo vigente. 4. Si el sueldo cambió, indica la fecha de inicio de vigencia. 5. El sistema valida (fijo exige base, porcentaje exige porcentaje, mixto exige ambos) y cierra la vigencia del esquema anterior. |
| Alternos | 4a. Fecha dentro de un periodo cerrado: se rechaza. 5a. Los montos son iguales a los vigentes: no se crea otro esquema; si había un cambio programado, se quita. |
| Postcondición | Esquema vigente, historial conservado y cambio auditado. |
| Requisitos | RF-REM-01, RF-REM-02, RNF-20 |

### CU-16 Liquidar remuneraciones del periodo
| Campo | Detalle |
|---|---|
| Actor | Responsable de personal (secundario: Gerente, Contador) |
| Precondición | Periodo abierto; ventas del periodo sincronizadas (sin operaciones pendientes en dispositivos). |
| Flujo principal | 1. Abre la liquidación del periodo. 2. El sistema calcula por colaborador: fijo prorrateado, comisiones devengadas y reversiones por devoluciones; no agrega complemento a la RMV (RN-19). 3. Revisa el detalle venta por venta y registra ajustes manuales con motivo. 4. Envía a revisión. 5. El gerente aprueba. 6. Se cierra el periodo y se exporta para planillas. |
| Alternos | 2a. Hay dispositivos con ventas sin sincronizar: aviso; se puede esperar o liquidar y llevar la diferencia al periodo siguiente. 4a. Falta revisar la asistencia de una sucursal o poner un monto: no se envía y el sistema dice cuál falta (desde el cierre de octubre de 2027, ADR-027). 5a. El gerente observa: escribe qué revisar y vuelve a revisión. |
| Postcondición | Periodo cerrado e inmutable; exportación generada; evento para finanzas. |
| Requisitos | RF-REM-05, RF-REM-08..10, RNF-19 |
| Diagrama | `uml/13-actividad-liquidacion.puml` |

### CU-17 Autenticar al vendedor de la venta
| Campo | Detalle |
|---|---|
| Actor | Vendedor (secundario: Cajero, Supervisor) |
| Precondición | Carrito con ítems y medio de pago elegido; el vendedor tiene usuario activo asignado a la sucursal. |
| Flujo principal | 1. Al pulsar Cobrar, el POS muestra "¿Quién vendió?". 2. El vendedor toca su nombre en la lista de la sucursal o escanea su fotocheck QR. 3. Ingresa su PIN de vendedor (o usa huella o rostro si la venta se hace en su propio teléfono). 4. El sistema verifica (en línea contra el servidor; en contingencia contra el verificador local) y muestra su nombre con una marca de verificado. 5. Si hay otro vendedor, se repite y se fija el reparto (por defecto, partes iguales). 6. Se habilita Confirmar. |
| Alternos | 3a. PIN incorrecto: reintento; al quinto fallo, bloqueo en el dispositivo; al octavo en 24 h entre todos los dispositivos, bloqueo en todos, que solo levanta el propio vendedor con un inicio de sesión completo (RF-SEC-14). 4a. Vendedor inactivo, cesado o de otra sucursal: rechazado. 4b. Pasan más de 5 minutos o cambia el carrito: la autenticación caduca y se repite. |
| Postcondición | La venta lleva una constancia de un solo uso por vendedor (quién, método, hora y dispositivo, firmada por el dispositivo), registrada en la auditoría. |
| Requisitos | RF-SEC-13, RF-SEC-14, RF-REM-03, RNF-21 |

### CU-18 Consultar mis comisiones
| Campo | Detalle |
|---|---|
| Actor | Vendedor |
| Precondición | Esquema `PORCENTAJE` o `MIXTO` vigente. |
| Flujo principal | 1. Abre "Mis comisiones" en la app (en la caja compartida, previa autenticación con su PIN; la vista se cierra sola a los 30 s). 2. Ve el total ganado en el periodo, la comisión pendiente de sincronizar, las reversiones y el avance de meta. 3. Toca una venta y ve comprobante, base, tasa y monto. |
| Alternos | 1a. Sin conexión: muestra la última cifra confirmada con su hora y las ventas locales como estimadas. |
| Requisitos | RF-REM-11, RF-REM-14, RNF-20 |

### CU-19 Administrar perfiles y permisos
| Campo | Detalle |
|---|---|
| Actor | Administrador del sistema (secundario: usuario designado para administrar perfiles, RF-SEC-20) |
| Precondición | Sesión web con MFA y permiso para crear o editar perfiles (Administración › Perfiles y permisos). |
| Flujo principal | 1. Abre Administración › Perfiles y permisos y ve los perfiles con su estado y número de usuarios. 2. Crea un perfil o duplica uno existente; le da nombre y descripción. 3. Elige un módulo y su nivel (sin acceso, solo ver o todo) o enciende solo algunas acciones; repite con los demás módulos. 4. Fija los límites por monto del perfil: descuento máximo, anulación, devolución y aprobación de órdenes de compra. 5. Si quiere, abre «Ver como este perfil»; luego revisa el resumen de cambios. 6. Guarda con un motivo. 7. En Administración › Usuarios asigna el perfil a uno o más usuarios, sucursal por sucursal. 8. El sistema aplica el cambio sin desplegar y lo registra en la auditoría. |
| Alternos | 3a. Marca una acción sin "ver" en el mismo módulo: el sistema marca "ver" (RN-24). 3b. La combinación es incompatible (p. ej. crear y aprobar órdenes de compra): advertencia de separación de funciones; puede guardar indicando el motivo (RN-26). 6a. El cambio dejaría el sistema sin administradores o le quita al propio administrador el acceso a Administración: rechazado (RN-25). 6b. Otro administrador cambió el perfil mientras tanto: aviso de conflicto; recarga y vuelve a aplicar sus cambios. 7a. El perfil tiene acciones sensibles y el usuario no tiene MFA: se le exigirá configurarlo en su próximo inicio de sesión. 7b. El perfil, junto con otro que el usuario tiene en la misma sucursal, reúne acciones incompatibles: advertencia de separación de funciones; puede guardar indicando el motivo (RN-26). 9. **Designar administradores de perfiles (solo el Administrador):** en Administración › Perfiles y permisos › Designados elige un usuario, las acciones que le delega (crear, editar, desactivar o asignar perfiles) y las sucursales; guarda con un motivo. El designado recibe un aviso y desde ese momento ve el módulo con esas acciones; el Administrador puede retirar la designación en la misma pantalla. 9a. Un designado intenta otorgar un permiso o límite que él no tiene, editar un perfil que incluye permisos que él no tiene, asignar perfiles fuera de sus sucursales, cambiar sus propios perfiles o designar a otra persona: rechazado con el motivo (RN-28). |
| Postcondición | Perfil guardado con nueva versión; los usuarios afectados ven el menú y las acciones nuevas en ≤ 60 s (web) o en la siguiente sincronización (app); cambio auditado con antes, después y motivo. |
| Requisitos | RF-SEC-02, RF-SEC-03, RF-SEC-04, RF-SEC-05, RF-SEC-10, RF-SEC-15..20, RN-23..28, RNF-22 |

### CU-20 Atender un lead con el bot de IA
| Campo | Detalle |
|---|---|
| Actor | Lead (cliente potencial); secundario: bot de IA |
| Precondición | Canal conectado y aprobado (WhatsApp, Messenger, Instagram o TikTok); bot activo con una configuración publicada. |
| Flujo principal | 1. El lead escribe al número o a la cuenta de la tienda, a menudo desde un anuncio. 2. El sistema valida la firma del webhook, identifica el contacto, crea el lead (o agrega el mensaje a su lead abierto, RN-29) y lo atribuye al canal y a la campaña (RF-MKT-06). 3. El bot saluda, se presenta como asistente automático y muestra el aviso de privacidad (RN-31). 4. El bot responde las preguntas consultando catálogo, precios, stock y políticas por las herramientas del ERP (RN-30). 5. En la conversación obtiene los datos de calificación y asigna un puntaje (RF-MKT-08). 6. Ofrece el consentimiento para recibir novedades y lo registra si el lead acepta. 7. Deriva el lead: lo deja `CALIFICADO` y la asignación lo entrega a un vendedor (CU-21). |
| Alternos | 4a. La herramienta no devuelve el dato (producto sin stock en el ERP, precio no publicado): el bot lo dice y deriva. 4b. Piden descuento, cambio de precio, pago con tarjeta por el chat, reclamo o garantía de una unidad concreta: el bot explica que lo verá un vendedor y deriva (RF-MKT-09). 4e. El lead quiere asegurar el producto: el bot inicia una separación con adelanto (CU-23). 4c. El lead pide hablar con una persona: deriva de inmediato. 4d. Baja confianza en la intención o la respuesta: deriva. 5a. Lead `CALIENTE`: deriva con prioridad y avisa al vendedor. 5b. El supervisor de la sucursal o Marketing pasan el lead a un vendedor antes de que el bot lo derive (`lead:assign`). 6a. El lead escribe "BAJA": se revoca el consentimiento y no recibe seguimiento (RN-33). 7a. Fuera del horario de atención humana: informa a qué hora responderá un vendedor. 7b. Spam o insultos repetidos: el lead pasa a `DESCARTADO` y la conversación se cierra. 7c. Presupuesto de IA agotado: el bot solo envía respuestas fijas y deriva todo (RNF-27). |
| Postcondición | Lead registrado con canal, campaña, conversación, calificación y consentimiento; eventos `LeadCaptured` y `LeadQualified` publicados. |
| Requisitos | RF-MKT-03..09, RF-MKT-18, RF-MKT-21, RN-29..32, RNF-25..27 |

### CU-21 Tomar, atender y convertir un lead
| Campo | Detalle |
|---|---|
| Actor | Vendedor; secundario: supervisor de tienda |
| Precondición | Lead derivado y asignado al vendedor (RF-MKT-10); permiso `lead:attend`. |
| Flujo principal | 1. El vendedor recibe el aviso del lead asignado. Con el celular bloqueado muestra solo el nombre de pila, el producto y los minutos que tiene; el mensaje se ve y se responde al desbloquearlo. 2. Abre la ficha en la bandeja web o en "Mis leads" (app) y ve la conversación y la calificación. 3. Responde al cliente desde el ERP por el mismo canal, le envía una foto o lo llama: con eso toma la conversación, el lead pasa a `EN_ATENCION` y el bot deja de responder (RN-32). En la web puede tomarla antes de responder. 4. Sigue la conversación. Lo que se envía con un toque (respuesta lista o plantilla) sale a los 5 segundos y mientras tanto se puede deshacer. 5. El cliente visita la tienda o confirma la compra; el vendedor vende desde la conversación, o el POS reconoce al cliente en la caja y vincula la venta (RN-34). 6. Al confirmarse la venta, el lead pasa a `GANADO` y la venta queda atribuida a la campaña. |
| Alternos | 3a. El plazo de primera respuesta vence: el lead se reasigna a otro vendedor y se avisa al supervisor (RF-MKT-10). 3b. Sin internet: no se envía nada y el texto escrito se conserva; una llamada queda anotada, pero no toma el lead. 4a. Fuera de la ventana de 24 h de WhatsApp: solo se puede enviar una plantilla aprobada o llamar, y solo si el lead dio su consentimiento (RN-33). 4b. El cliente quiere asegurar el producto: el vendedor pide la separación (CU-23). 5a. El cliente no compra: el vendedor cierra el lead como `PERDIDO` con un motivo (precio, sin stock, compró en otro lugar, sin respuesta…). 5b. El vendedor devuelve la conversación al bot (consulta resuelta sin compra inmediata). 6a. La venta se anula o se devuelve: la atribución se mantiene y el panel la descuenta como devuelta; el lead no se reabre. |
| Postcondición | Lead `GANADO` o `PERDIDO` con motivo; `LeadConverted` o `LeadLost` publicados; acción auditada. La comisión del vendedor no cambia por la atribución (RN-21). |
| Requisitos | RF-MKT-09..13, RF-MKT-18, RN-32..35, RNF-25 |

### CU-22 Gestionar una campaña y medir sus resultados
| Campo | Detalle |
|---|---|
| Actor | Responsable de marketing; secundario: gerente |
| Precondición | Sesión web con permisos `campaign:*` y `marketing_report:read`. Con solo `marketing_report:read` (el gerente) se ve y se exporta el panel, sin registrar inversión ni repartir leads. |
| Flujo principal | 1. Crea la campaña con objetivo, fechas, canales, sucursales, productos o categorías y presupuesto; el sistema genera el código de campaña y los enlaces de clic a WhatsApp con mensaje prellenado y UTM. 2. Usa esos enlaces y códigos en los anuncios de Meta y TikTok. 3. Registra la inversión por canal y periodo. 4. Durante la campaña revisa en el panel los leads por canal, el embudo, los tiempos de respuesta y la derivación. 5. Al cierre ve las ventas atribuidas, la tasa de conversión y el costo por venta, y exporta el resultado, sin nombres ni teléfonos. |
| Alternos | 1a. El código ya existe: el sistema propone otro. 3a. La campaña es un envío de WhatsApp a un segmento (CU-24): el sistema registra su inversión y no se pide a mano (RF-MKT-02). 4a. Una sucursal no responde dentro del SLA: el panel la marca y el responsable reparte los leads a otra sucursal. 5a. Exportar leads con datos personales exige `lead:export` (sensible, con MFA) y queda auditado. |
| Postcondición | Campaña con resultados trazables hasta cada lead y cada venta. |
| Requisitos | RF-MKT-01, RF-MKT-02, RF-MKT-06, RF-MKT-15, RF-MKT-16, RN-34 |

### CU-23 Separar un producto con adelanto desde el bot
| Campo | Detalle |
|---|---|
| Actor | Lead (cliente potencial); secundarios: bot de IA, cajero o vendedor que verifica el pago, pasarela de pago |
| Precondición | Lead en conversación con el bot (CU-20); producto con precio de lista publicado y stock en la sucursal elegida; política de separación vigente. |
| Flujo principal | 1. El lead pide asegurar un producto. 2. El bot confirma el producto, la sucursal y los datos mínimos (nombre y documento para el comprobante) y llama a la herramienta `requestSeparation`. 3. El ERP crea la separación `PENDIENTE_PAGO` con precio congelado, adelanto mínimo, vigencia y un bloqueo corto de la unidad mientras se paga (por defecto 2 h), y devuelve las instrucciones de pago. 4. El bot muestra precio, adelanto, vigencia y condiciones de devolución del adelanto, y envía las instrucciones de pago. 5. El lead paga y envía el comprobante de la billetera o de la transferencia por el chat (o paga en el enlace de la pasarela). 6. Un usuario con `separation:confirm_payment` verifica el pago desde la bandeja (o la pasarela lo confirma por webhook). 7. La separación pasa a `CONFIRMADA`: se emite el comprobante del adelanto, la unidad queda reservada hasta el vencimiento y el lead pasa a `SEPARADO` y `PRIORITARIO` (RF-MKT-20). 8. El bot confirma al cliente con el código de separación, la sucursal y la fecha límite. 9. El cliente recoge en tienda; en el POS el cajero busca la separación por código y cobra el saldo; la venta descuenta el adelanto y la separación pasa a `COMPLETADA`. |
| Alternos | 1a. El vendedor que atiende el lead la pide desde "Mis leads" con el documento del cliente (`separation:request`): el ERP envía por el chat el mismo mensaje con precio, adelanto, vigencia, condiciones e instrucciones de pago, y sigue en el paso 5. 3a. Sin stock en la sucursal: el bot ofrece otras sucursales con stock o deriva. 3b. Producto sin precio publicado o fuera de la política (por ejemplo, de pedido especial): deriva. 5a. El lead no paga ni envía su comprobante dentro del bloqueo corto: la separación pasa a `EXPIRADA_SIN_PAGO` y se libera la unidad. 5b. El lead envió su comprobante a tiempo y nadie lo verificó dentro del bloqueo: la separación sigue `PENDIENTE_PAGO`, la unidad sigue guardada y se avisa al supervisor; si después el pago se rechaza, pasa a `EXPIRADA_SIN_PAGO` y se libera la unidad. 6a. El pago no coincide (monto, titular o fecha): el verificador lo rechaza con un motivo y el bot pide revisarlo; no se confirma nada. 6b. El lead envía datos de tarjeta por el chat: el bot no los usa, los oculta en la bandeja y le pide pagar por los medios indicados. 9a. Vence sin recoger: la separación pasa a `VENCIDA`, se libera la unidad, se aplica la condición de devolución aceptada y el contacto entra al segmento "separación vencida". 9b. El cliente cancela: `CANCELADA`, con devolución según la condición aceptada y aprobación de un usuario con `separation:refund`. 9c. El cliente lleva otro producto: quien cobra elige si va en el mismo cobro, con un solo comprobante, o en otra venta con el suyo; el precio congelado y el adelanto solo valen para lo separado. 9d. El equipo está en otra sucursal y aquí hay uno igual (misma variante): se entrega el de aquí al precio congelado, la reserva pasa a esa unidad y la de la otra sucursal vuelve a la venta. 9e. El equipo está en otra sucursal y aquí no hay uno igual: se pide la transferencia (RF-INV-06) y la separación se cobra aquí al recibirlo; mientras llega no vence y, si hace falta, la fecha límite se alarga y se avisa al cliente (RN-38). En 9d y 9e el cliente también puede recogerlo donde está. 9f. La unidad separada se vendió sin internet a otra persona (CU-12, 3d): se guarda otra igual de la sucursal, se pide la transferencia como en 9e o, si el cliente ya no lo quiere, se cancela y se devuelve todo el adelanto (RN-36). 9g. El traslado se cancela (la unidad se dañó, se perdió o no está): la caja se lo dice al cliente y él elige traer otra unidad igual, recogerla en la sucursal donde hay o recibir todo su adelanto, siempre al precio congelado. Si ninguna sucursal tiene otra igual, solo queda devolverle todo. |
| Postcondición | Separación con adelanto verificado, comprobante del adelanto emitido, unidad reservada y lead priorizado; eventos `SeparationConfirmed` y, al final, `SeparationCompleted`, `SeparationExpired` o `SeparationCancelled`. |
| Requisitos | RF-MKT-18..20, RF-INV-06, RN-36..38, RNF-28 |

### CU-24 Segmentar contactos y hacer remarketing
| Campo | Detalle |
|---|---|
| Actor | Responsable de marketing |
| Precondición | Permisos `contact:view` y `segment:*`, y `remarketing:send` o `audience:sync` (sensibles, con MFA) para activar. Corregir los datos de un contacto exige `contact:edit`; borrarlos, `contact:delete` (sensible). |
| Flujo principal | 1. Abre Marketing › Contactos y ve a los contactos con su recurrencia, intereses, etapa y valor. 2. Crea un segmento desde un ejemplo, con reglas o eligiendo personas (por ejemplo, `RECURRENTE` + interés "laptops gamer" + sin compra en 60 días). 3. El sistema muestra cuántos contactos cumplen y cuántos tienen consentimiento de remarketing. 4. Elige la activación: campaña de WhatsApp con una plantilla aprobada o audiencia en Meta o TikTok (con su audiencia de exclusión). 5. Confirma con un motivo; el sistema crea la campaña de remarketing con su código, envía o sincroniza solo a contactos con consentimiento y respeta el tope de frecuencia (RN-39). 6. Las respuestas crean leads nuevos atribuidos a esa campaña (RN-35) y el panel muestra sus resultados. |
| Alternos | 3a. Menos de 100 contactos con consentimiento: Meta y TikTok no aceptan la audiencia; el sistema lo advierte. 5a. Un contacto revocó el consentimiento: queda fuera del envío y sale de las audiencias en la siguiente sincronización. 5b. Plantilla rechazada por Meta: no se envía y se avisa al responsable. |
| Postcondición | Envío o audiencia registrados como campaña, auditados y medibles hasta las ventas. |
| Requisitos | RF-MKT-21..24, RN-39, RN-40, RNF-27 |

### CU-25 Gestionar el stock mínimo y atender los avisos de stock bajo
| Campo | Detalle |
|---|---|
| Actor | Responsable de reposición de la sucursal (quien tenga `stock_minimum:edit`, por ejemplo el comprador); secundarios: quienes reciben los avisos (`stock_alert:receive`, por ejemplo el supervisor) y el Sistema (planificador) |
| Precondición | Sesión web con `stock_minimum:edit` en la sucursal. Para el push, la app con sesión en un dispositivo registrado. |
| Flujo principal | 1. El responsable abre Inventario › Stock mínimo de su sucursal y ve, por producto, el disponible, el mínimo vigente, la venta promedio diaria y la sugerencia del sistema (RF-INV-11). 2. Fija o ajusta el mínimo, o aplica el sugerido; el cambio queda auditado. 3. Una venta, transferencia, ajuste o separación deja el disponible de un producto en el mínimo o por debajo: el sistema abre un aviso de stock bajo y envía un push a quienes tengan `stock_alert:receive` en la sucursal (RN-41). 4. A las 08:00, si el correo está configurado, el sistema envía por correo el resumen diario con los productos bajo el mínimo y, al responsable, las sugerencias pendientes. 5. El responsable abre el listado "Stock bajo", ve la cantidad sugerida a reponer y crea un borrador de orden de compra (`po:create`). 6. Al recibir la mercadería, el disponible supera el mínimo y el aviso se cierra solo. 7. En el listado "Sin movimiento" consulta las unidades y productos que llevan más de 90 días sin moverse (solo lectura). |
| Alternos | 3a. El producto ya tiene un aviso abierto: no se repite el push (RN-41). 3b. El aviso se abre fuera del horario de push (08:00 a 21:00, parámetro): el push sale a las 08:00. 3c. El movimiento llega desde una caja sin conexión: el aviso se evalúa al sincronizar. 5a. El producto no tuvo ventas en 90 días: la sugerencia es "dejar de reponer"; si el responsable la acepta, el producto deja de generar avisos y sugerencias de reposición en esa sucursal (RN-42). 5b. El responsable no está de acuerdo con una sugerencia: la ignora y nada cambia. |
| Postcondición | Mínimos vigentes y auditados; cada caída bajo el mínimo avisada una sola vez; cada decisión sobre una sugerencia tomada por una persona. |
| Requisitos | RF-INV-09, RF-INV-11, RF-REP-03, RN-41, RN-42 |

### CU-26 Identificar o registrar un producto con la cámara
| Campo | Detalle |
|---|---|
| Actor | Almacenero o Comprador; el Cajero, solo para identificar |
| Precondición | Sesión iniciada en la app. Para registrar unidades o productos, el permiso de esa acción (`product:create` para un producto nuevo). |
| Flujo principal | 1. La persona apunta la cámara a la etiqueta, la caja o la pantalla del equipo. 2. La app lee el código de barras o, si no puede, el texto. 3. El sistema valida el dato y busca el producto. 4. Si la unidad ya está registrada, muestra el producto, su estado y su historial (RF-INV-10), y termina. 5. Si es una unidad nueva de un producto conocido, propone la variante y rellena la serie o los IMEI. 6. La persona revisa, corrige y pulsa «Confirmar y guardar». 7. El servidor vuelve a validar, guarda y deja constancia en auditoría. |
| Alternos | 2a. No se puede leer: ofrece repetir o escribir a mano. 3a. IMEI inválido: avisa y no continúa con ese dato. 3b. Varias coincidencias: la persona elige. 5a. El producto no está en el catálogo: con `product:create`, abre el registro con los campos reconocidos ya llenos; sin ese permiso, avisa que lo debe crear quien lo tenga. 6a. Faltan datos: los marca en rojo con su frase y no guarda. 6b. La persona cancela: no se guarda nada. |
| Postcondición | Producto identificado o registrado por una persona con permiso. Las unidades nuevas entran al stock por una recepción (CU-04) o un ajuste aprobado (RF-INV-04, RF-INV-07), con su documento de origen en el kárdex. |
| Requisitos | RF-DOC-01..05, RF-DOC-07, RF-INV-02, RF-INV-03, RF-INV-10, RF-CAT-02, RNF-29, RN-43..45 |

---

## 6. Reglas de negocio

| ID | Regla |
|---|---|
| RN-01 | Una unidad serializada solo puede estar en una venta confirmada a la vez. |
| RN-02 | El stock no serializado no puede quedar negativo en línea; en contingencia se permite y se reporta. |
| RN-03 | La garantía de venta inicia en la fecha de entrega al cliente; su duración es la de la política vigente al momento de la venta. |
| RN-04 | Si "extender por reparación" está activo, el fin de la garantía se mueve tantos días como la unidad estuvo `EN_SERVICIO` por reclamo. |
| RN-05 | Una garantía `POR_VENCER` es la que tiene ≤ 30 días restantes (parámetro). |
| RN-06 | Descuentos > límite del perfil requieren autorización de un usuario con límite suficiente. |
| RN-07 | Las devoluciones generan nota de crédito; nunca se elimina un comprobante. |
| RN-08 | Cada dispositivo POS recibe bloques de numeración de contingencia exclusivos; un número no se reutiliza. |
| RN-09 | Los comandos de voz nunca confirman un pago, una anulación ni un descuento sin confirmación táctil. |
| RN-10 | Toda operación de escritura del POS lleva una clave de idempotencia generada en el dispositivo (UUIDv7). |
| RN-11 | El costo de una unidad serializada es el de su recepción; para no serializados, el costo promedio ponderado del almacén. |
| RN-12 | Los precios en USD se convierten con el tipo de cambio del día de la venta y se guardan ambos montos. |
| RN-13 | Cada colaborador tiene un solo esquema de remuneración vigente por fecha; `FIJO` exige sueldo base, `PORCENTAJE` exige porcentaje de comisión y `MIXTO` exige ambos. La política de comisión es opcional y agrega tasas por producto, marca o categoría, tramos y tope. |
| RN-14 | La comisión se calcula con el porcentaje y la política vigentes en la fecha de la venta (se guarda una copia), no con los vigentes al liquidar. |
| RN-15 | La base comisionable por defecto es la venta neta sin IGV y después de descuentos; la política puede cambiarla a margen bruto (venta neta − costo de la unidad). |
| RN-16 | Una devolución o anulación revierte la comisión en el periodo en que ocurre; nunca reabre un periodo cerrado. |
| RN-17 | El reparto de una venta entre vendedores suma 100 %. |
| RN-18 | El sueldo fijo se prorratea por días calendario trabajados cuando el colaborador ingresa o cesa dentro del periodo. |
| RN-19 | Se paga lo que resulta del esquema aunque quede por debajo de la RMV: la tienda no agrega un complemento (decisión del negocio del 2026-12-22, por validar con asesoría laboral antes de la primera liquidación). El complemento existe como parámetro apagado (RF-REM-09). |
| RN-20 | Ninguna venta se confirma sin la autenticación de cada vendedor al que se atribuye. Cada autenticación vale para una sola venta y caduca a los 5 minutos o si cambia el carrito. Lo que se cobra por una reparación (repuestos y mano de obra) no se atribuye a ningún vendedor ni pide su PIN: la mano de obra comisiona al técnico (RF-REM-06). Si en ese cobro se agrega un producto, el producto sí lo exige. |
| RN-21 | Solo genera comisión el vendedor autenticado en la venta. Una corrección posterior de la atribución requiere autorización de gerencia y mueve la comisión en el periodo actual. |
| RN-22 | La comisión "ganada" incluye solo ventas confirmadas por el servidor; las de contingencia se muestran como "pendiente" hasta sincronizar. |
| RN-23 | Denegación por defecto: un usuario solo usa los módulos y acciones que algún perfil suyo permite en la sucursal donde opera. Si tiene varios perfiles, sus permisos se suman y, en cada límite por monto, rige el mayor. |
| RN-24 | "Ver" es requisito de cualquier otra acción del mismo módulo: nadie edita, elimina o aprueba lo que no puede ver. |
| RN-25 | Siempre hay al menos un usuario activo con acceso a Administración y nadie puede quitarse ese acceso a sí mismo. Un perfil con usuarios asignados se desactiva, no se elimina. |
| RN-26 | Separación de funciones: al guardar un perfil que combina acciones incompatibles (crear y aprobar la misma orden de compra; preparar y aprobar la liquidación; registrar y aprobar un ajuste de inventario), el sistema advierte y pide un motivo. Lo mismo al asignar perfiles a una persona, si perfiles distintos juntan esas acciones en una misma sucursal. Aun con ambas acciones, nadie aprueba una operación que él mismo creó. |
| RN-27 | "Eliminar" solo aplica a registros maestros sin movimientos (borrado lógico, recuperable y auditado). Los documentos con efecto contable, tributario o de inventario no se eliminan: se anulan o se revierten (RN-07). |
| RN-28 | Sin escalada de privilegios: quien administra perfiles por designación solo otorga permisos y límites que él mismo tiene en esa sucursal, solo asigna perfiles en sus sucursales, no edita perfiles que incluyen permisos que él no tiene, no cambia sus propios perfiles ni asignaciones, no edita ni desactiva un perfil que usan personas de otras sucursales y no designa a otros. Designar administradores de perfiles es exclusivo del Administrador, y también manejar la cuenta (datos, contraseña, celular, sesiones, bloqueo y baja) de quien tiene acciones sensibles (RF-SEC-18). |
| RN-29 | Un contacto (teléfono en formato E.164 o el identificador de la cuenta en el canal) tiene como máximo un lead abierto. Un mensaje nuevo de ese contacto se agrega a su lead abierto. Si el mismo teléfono aparece en otro canal, los leads se fusionan y se conserva el canal y la campaña del primer contacto. |
| RN-30 | El bot nunca ofrece descuentos ni promete precios distintos a la lista vigente, nunca da por confirmado un pago y nunca pide ni usa datos de tarjeta. Solo puede solicitar separaciones por la herramienta del ERP, que fija el precio, el adelanto y la vigencia. Todo precio, stock, monto o plazo que menciona viene de una herramienta del ERP en esa conversación, con la hora de la consulta. Si no tiene el dato, deriva. |
| RN-31 | El bot se identifica como asistente automático en el primer mensaje e informa la finalidad del tratamiento de datos (Ley 29733). El lead puede pedir hablar con una persona en cualquier momento. |
| RN-32 | Un vendedor toma la conversación al enviar un mensaje o una foto, al llamar al cliente con conexión o, en la web, con "Tomar conversación". Desde ese momento el bot deja de responder en ella hasta que el vendedor la devuelva o cierre el lead. Deshacer un envío antes de que salga deja el lead como estaba, con el mismo plazo. |
| RN-33 | Los mensajes de seguimiento fuera de la ventana de 24 h de WhatsApp solo se envían con plantilla aprobada y consentimiento de marketing vigente. Sin ese consentimiento, tampoco se llama al lead desde la app. "BAJA" o "STOP" revoca el consentimiento al instante, en cualquier canal. |
| RN-34 | Una venta se atribuye como máximo a un lead y a la campaña de origen de ese lead. La vinculación explícita manda: vender desde la conversación, o lo que el vendedor responda en la caja. Sin ella, se vincula por teléfono o documento del cliente si la venta ocurre dentro de los 30 días (parámetro) desde el último mensaje del lead. Si no coincide ninguno y un lead abierto del vendedor pidió un producto del carrito en ese plazo, el POS pregunta una sola vez por el más reciente. Si el vendedor dice que no es ese cliente, la venta queda sin lead. La atribución no cambia la comisión del vendedor (RN-21). |
| RN-35 | Estados del lead: `NUEVO` → `EN_CONVERSACION` (bot) → `CALIFICADO` → `ASIGNADO` → `EN_ATENCION` → `GANADO` o `PERDIDO` (con motivo); `DESCARTADO` para spam. Con una separación confirmada el lead pasa a `SEPARADO` (desde cualquier estado abierto) y de ahí a `GANADO` al completarse; si la separación vence o se cancela, vuelve a `EN_ATENCION`. Un lead `GANADO`, `PERDIDO` o `DESCARTADO` no se reabre: un mensaje nuevo de ese contacto crea otro lead. |
| RN-36 | Política de separación (parámetros por categoría): adelanto mínimo (por defecto 20 % del precio de lista), vigencia (por defecto 3 días calendario), bloqueo de la unidad mientras se paga (por defecto 2 h; si el comprobante llegó a tiempo, la unidad sigue guardada hasta que una persona lo verifique) y condición de devolución del adelanto si la separación vence o se cancela (devolución total o saldo a favor). La condición se muestra y se acepta antes del pago (Ley 29571) y queda guardada en la separación. Si la tienda vendió a otra persona lo que estaba separado, se devuelve todo el adelanto, aunque la condición aceptada fuera saldo a favor. Lo mismo si se cancela el traslado de su unidad y el cliente no acepta otra igual o no elige a tiempo. |
| RN-37 | Una separación se confirma solo con pago verificado por la pasarela o por una persona con `separation:confirm_payment`, y quien verifica no puede ser el vendedor asignado al lead (RN-26). El adelanto genera su comprobante al confirmarse y la venta final lo descuenta. Un contacto tiene como máximo 2 separaciones vigentes (parámetro). |
| RN-38 | Mientras la separación está vigente, el precio queda congelado y la unidad reservada no se vende a otro cliente; la separación caduca a las 23:59 (America/Lima) del último día de vigencia. Si se pidió el traslado de la unidad desde otra sucursal, no caduca mientras llega, y el cliente tiene al menos hasta las 23:59 del día siguiente a su recepción; si su fecha límite es posterior, se mantiene. Si el traslado se cancela, el mismo plazo se cuenta desde la cancelación. |
| RN-39 | Remarketing solo a contactos con consentimiento de remarketing vigente. Tope de frecuencia: 2 mensajes de remarketing por contacto por semana (parámetro), sumando todas las campañas. Las audiencias de Meta y TikTok se envían solo con datos cifrados con SHA-256 y se actualizan a diario, quitando a quien revocó. Quitar el consentimiento es inmediato; volver a darlo solo lo hace la persona, cuando escribe. |
| RN-40 | Recurrencia del contacto: `NUEVO` (un solo lead, sin compras); `RECURRENTE` (2 o más leads o conversaciones en 90 días, sin compras en 12 meses, o quien compró hace más de 12 meses y volvió a escribir); `CLIENTE` (1 compra en 12 meses); `CLIENTE_FRECUENTE` (2 o más compras en 12 meses); `INACTIVO` (sin interacción ni compra en 180 días). Los umbrales son parámetros; la clasificación se recalcula a diario y ante cada lead o venta. |
| RN-41 | Aviso de stock bajo: se abre cuando el disponible de un producto en la sucursal (existencia de los almacenes de tienda y depósito menos las unidades separadas; las reservas de carrito de 15 min no cuentan) llega al mínimo o baja de él, y se cierra cuando lo supera. Cada aviso envía un solo push; no se repite hasta cerrarse y volver a abrirse. Solo generan avisos los productos con mínimo mayor que 0 y con reposición activa en la sucursal. |
| RN-42 | Las sugerencias de mínimo, reposición y descarte (RF-INV-11) nunca cambian datos por sí solas: aplicar el mínimo, crear el borrador de orden de compra o dejar de reponer lo decide una persona con permiso, y la decisión queda auditada. No se sugiere dejar de reponer un producto que lleva menos de 90 días en la sucursal. |
| RN-43 | Ningún dato leído por la cámara o desde un documento crea ni cambia productos, unidades, stock o cuentas por pagar hasta que una persona con el permiso de esa acción lo confirme. |
| RN-44 | El costo de un documento de compra nunca se usa como precio de venta. Un producto creado por lectura queda sin precio y no se vende hasta que alguien con `price:edit` lo fije (RF-CAT-12). |
| RN-45 | La marca y el modelo deducidos de un IMEI nuevo son una sugerencia: la variante (color, memoria) la elige o confirma la persona. |

---

## 7. Plan de entregas, prioridades y calendario

### 7.1 Fases (prioridad: sistema interno primero)
| Fase | Sprints | Fechas | Versión | Resultado |
|---|---|---|---|---|
| 1. Núcleo operativo interno | 1–14 | 04/01/2027 – 16/07/2027 | ERP 1.0 | ERP web Angular + app Kotlin POS/inventario, garantías, contingencia, voz, proyecciones básicas |
| 1H. Marketing y leads (stream paralelo H) | 1–14 | 04/01/2027 – 16/07/2027 | Piloto en S6; completo con ERP 1.0 | Campañas, leads por WhatsApp, bots de IA que califican, derivan y ayudan a separar con adelanto, asignación a vendedores, atribución a ventas, contactos clasificados, remarketing y panel (§3.12, §7.2.1) |
| 2. Inteligencia interna | 15–21 | 19/07/2027 – 22/10/2027 | 2.0 | Documentos, OCR, RAG interno, asistente, predicción de demanda |
| 3. Canal digital | 22–27 | 25/10/2027 – 14/01/2028 | 3.0 | E-commerce Angular SSR, pagos en línea, omnicanal, servidor MCP |
| 4. Inteligencia comercial | 28–33 | 17/01/2028 – 07/04/2028 | 4.0 | Marketing de contenido (publicación orgánica), agentes, analítica avanzada |

Sprints de 2 semanas (lunes a viernes de la semana siguiente). Total: 33 sprints ≈ 66 semanas. El stream H comparte los sprints de la Fase 1 con capacidad propia (ADR-016).

### 7.2 Calendario detallado
| Sprint | Fechas | Objetivo | Entregables clave | Prioridad |
|---|---|---|---|---|
| 1 | 04/01 – 15/01/2027 | Descubrimiento y diseño | Procesos actuales, personas, prototipos Figma validados, ADRs, backlog priorizado, NFR acordados | M |
| 2 | 18/01 – 29/01 | Fundaciones | Repositorios base, web y app (ADR-019), CI/CD con puertas de calidad (lint, análisis estático, duplicación, dependencias), Docker, entornos dev/staging, Spring Modulith, shell Angular con librería `ui`, shell Kotlin con `:core:designsystem`, tokens v2, contratos OpenAPI, observabilidad | M |
| 3 | 01/02 – 12/02 | Seguridad | Keycloak, BFF web, AppAuth en app, perfiles configurables por módulo y acción + sucursal (Administración › Perfiles y permisos), menú y acciones según permisos, MFA, registro de dispositivos, auditoría con hash | M |
| 4 | 15/02 – 26/02 | Catálogo y precios | Categorías, atributos, productos, variantes, seguimiento serie/IMEI, políticas de garantía, listas de precios, impuestos | M |
| 5 | 01/03 – 12/03 | Inventario I | Almacenes, unidades serializadas, movimientos, kárdex valorizado | M |
| 6 | 15/03 – 26/03 | Inventario II + app | Transferencias, conteos con escáner (Kotlin), reservas, stock mínimo y avisos de stock bajo (RF-INV-09), historial de unidad *(Semana Santa: capacidad −20 %)* | M |
| 7 | 29/03 – 09/04 | Compras | Proveedores, cotizaciones, OC con aprobación | M |
| 8 | 12/04 – 23/04 | Recepción | Recepción con escaneo en lote, diferencias, garantía de proveedor, CxP | M |
| 9 | 26/04 – 07/05 | POS en línea | Clientes, caja, venta en app Kotlin, descuentos con límites, autorización de supervisor, pagos mixtos; colaboradores, esquema de sueldo (fijo, porcentaje o mixto), autenticación del vendedor en cada venta (en línea) | M |
| 10 | 10/05 – 21/05 | Comprobantes | Boleta y factura con el modelo genérico (XML firmado en el backend con certificado de prueba y OSE simulada), impresión térmica, devoluciones y notas de crédito | M |
| 11 | 24/05 – 04/06 | Garantías y servicio técnico | Garantías automáticas con plazos y estados, actualización diaria de estados, reclamos, órdenes de servicio, garantía de proveedor y de reparación | M |
| 12 | 07/06 – 18/06 | Resiliencia offline | Caché local, cola de sincronización, numeración de contingencia, autenticación del vendedor y autorización de supervisor sin conexión, bandeja de conflictos, pruebas de corte de red | M |
| 13 | 21/06 – 02/07 | Voz + finanzas + comisiones | Comandos de voz en POS, CxC/CxP, caja, exportación contable, políticas de comisión, cálculo por venta y comisión ganada individual (app "Mis comisiones" y tabla web por vendedor) | M |
| 14 | 05/07 – 16/07 | Reportes y salida a producción | Reportes, panel gerencial, proyecciones en app con sugerencias de mínimo, reposición y descarte (RF-INV-11), liquidación de remuneraciones y exportación para planillas, migración de datos, capacitación, go-live → **ERP 1.0**; requiere la OSE real integrada y probada (ADR-007) y los dos servidores de producción con la réplica de PostgreSQL probados con un simulacro de caída (ADR-015) | M |
| 15 | 19/07 – 30/07 | Estabilización + documentos | Soporte post-salida (hypercare) y gestión documental; leads de tienda física (proyección del stream H, §7.2.1) *(Fiestas Patrias: capacidad −20 %)* | S |
| 16 | 02/08 – 13/08 | Escáner documental | Captura con cámara en Kotlin, corrección de imagen, OCR; identificar productos por IMEI, serie o código, con confirmación (RF-DOC-01..03, 05 y 07; primera parte de CU-26) | S |
| 17 | 16/08 – 27/08 | Extracción | Extracción de campos, comparación con OC, validación humana; campos rellenados al registrar un producto nuevo y lectura del XML de la factura (RF-DOC-04, 06 y 08; completa CU-26) | S |
| 18 | 30/08 – 10/09 | RAG interno | pgvector, ingesta, recuperación híbrida con permisos | S |
| 19 | 13/09 – 24/09 | Asistente interno | Tool calling sobre casos de uso, voz conversacional (RF-VOZ-11) | S |
| 20 | 27/09 – 08/10 | Predicción de demanda | Modelos estadísticos, reposición sugerida, proyecciones avanzadas en app | S |
| 21 | 11/10 – 22/10 | Estabilización → **2.0** | Evaluación RAG, costos IA, seguridad | S |
| 22 | 25/10 – 05/11 | API pública + MCP | API storefront, servidor MCP de solo lectura | S |
| 23 | 08/11 – 19/11 | Tienda I | Angular SSR: catálogo, búsqueda, fichas, SEO, schema.org | S |
| 24 | 22/11 – 03/12 | Tienda II | Carrito, checkout, pasarela con webhooks verificados | S |
| 25 | 06/12 – 17/12 | Omnicanal | Reservas web, recojo en tienda, devoluciones, consulta de garantía por cliente | S |
| 26 | 20/12 – 31/12 | Capacidad reducida (fiestas) | Corrección de defectos, rendimiento, RAG público | C |
| 27 | 03/01 – 14/01/2028 | Estabilización → **3.0** | Pruebas de carga, seguridad, lanzamiento web | S |
| 28 | 17/01 – 28/01 | Redes sociales | Publicación orgánica sobre las cuentas ya conectadas en el stream H (sin repetir la conexión ni la revisión de apps) | C |
| 29 | 31/01 – 11/02 | Calendario e IA de contenido | Publicaciones, borradores generados, aprobación | C |
| 30 | 14/02 – 25/02 | Publicación y métricas | APIs sociales, estadísticas | C |
| 31 | 28/02 – 10/03 | Agentes | Agentes de inventario, compras, ventas y marketing con aprobación humana | C |
| 32 | 13/03 – 24/03 | Analítica avanzada | Paneles, CQRS ligero; MCP App opcional | C |
| 33 | 27/03 – 07/04 | Integración final → **4.0** | Pruebas integrales, seguridad, despliegue | C |

> **Carga de remuneraciones:** los Sprints 9, 13 y 14 crecen. Lo imprescindible desde el primer día es la autenticación del vendedor en cada venta y el esquema de cada colaborador (Sprint 9). Con eso, el cálculo y la liquidación pueden pasar al Sprint 15 sin perder datos, siempre que estén listos antes del cierre de julio de 2027, el primer periodo tras la salida.

> **Riesgo de calendario:** el go-live (Sprint 14) cae justo antes de Fiestas Patrias, temporada de alta venta. Alternativa recomendada: salida por módulos (inventario y compras en Sprint 8, POS en Sprint 12 en una sucursal piloto) y congelar cambios del 20/07 al 31/07.

### 7.2.1 Stream H: marketing y leads con bots de IA (paralelo a la Fase 1, prioridad M)
Capacidad propia: una persona (full stack) con los agentes `backend-implementer` y `angular-implementer`; `android-implementer` solo en el Sprint 9, coordinado con el stream D. El stream H consume las API públicas que entregan los demás streams y no les quita capacidad (ADR-016).

| Sprint | Fechas | Objetivo | Entregables clave | Depende de |
|---|---|---|---|---|
| 1 | 04/01 – 15/01/2027 | Descubrimiento y trámites | Embudo actual, canales y volumen de mensajes, KPIs de marketing; **verificación del negocio en Meta, número de WhatsApp Business (uno solo para el bot y los avisos transaccionales) y app de Meta con la mensajería de WhatsApp enviada a revisión**; presupuesto mensual del LLM (Claude, API de Anthropic); ADR-016 aceptado | — |
| 2 | 18/01 – 29/01 | Fundaciones del módulo | Módulo `marketing` (andamiaje), contratos de webhooks y eventos (`LeadCaptured`…), simulador de webhooks en `contracts/mocks`, sandbox de WhatsApp Cloud API, puertos `ConversationGateway` y `LeadAssistant` | S2 Fundaciones |
| 3 | 01/02 – 12/02 | Campañas y bandeja | Campañas con código y enlaces de clic a WhatsApp (RF-MKT-01), modelo del lead y sus estados, bandeja de leads web en modo lectura, permisos de Marketing en el catálogo y plantilla de perfil MARKETING | S3 Seguridad |
| 4 | 15/02 – 26/02 | WhatsApp entrante | Webhook firmado e idempotente, lead por número, conversación, aviso de privacidad y consentimiento, respuestas fijas sin IA (RF-MKT-03) | S4 Catálogo (contrato) |
| 5 | 01/03 – 12/03 | Bot de IA v1 | Bot en WhatsApp con herramientas de catálogo y precios, calificación, derivación y filtro de salida (RF-MKT-07..09); **importación temprana del catálogo y las listas de precios**; evaluación con 100 conversaciones | S4 Catálogo |
| 6 | 15/03 – 26/03 | Atribución y piloto → **H-M1** | Atribución por anuncio de clic a WhatsApp y por código (RF-MKT-06); primera versión del panel (RF-MKT-15); **piloto con una campaña real por WhatsApp** *(Semana Santa: capacidad −20 %)* | Producción habilitada para `marketing` (stream A) |
| 7 | 29/03 – 09/04 | Asignación, SLA y solicitud de separación | Reglas de asignación por sucursal, SLA de primera respuesta, reasignación, avisos al vendedor y respuesta desde la bandeja (RF-MKT-10, RF-MKT-11); el bot registra la solicitud de separación sin pago y el lead sube a `CALIENTE` con prioridad en la bandeja (RF-MKT-18, RF-MKT-20) | S3 (usuarios y sucursales) |
| 8 | 12/04 – 23/04 | Contactos | Fusión de leads repetidos (RN-29), perfil de contacto único y clasificación por recurrencia (RF-MKT-21, RF-MKT-22, RN-40) | — |
| 9 | 26/04 – 07/05 | Conversión | "Mis leads" en la app, vínculo lead–venta en el POS, atribución por `SaleConfirmed` (RF-MKT-12, RF-MKT-13); stock por sucursal en el bot donde el inventario ya opera | S9 POS, H2 inventario |
| 10 | 10/05 – 21/05 | Panel y segmentos | Embudo, conversión, tiempos, costo por venta, inversión por campaña (RF-MKT-02, RF-MKT-15); intereses y valor del contacto, segmentos dinámicos y listas (RF-MKT-22, RF-MKT-23) | S9 |
| 11 | 24/05 – 04/06 | Separación con adelanto y seguimiento | Separación completa: instrucciones de pago, verificación del adelanto, comprobante del adelanto, reserva hasta el vencimiento, cobro del saldo en el POS, vencimiento y devolución (RF-MKT-18..20, CU-23); plantillas de WhatsApp con consentimiento y recordatorios (RF-MKT-14) | S6 reservas, S9 pagos, S10 comprobantes |
| 12 | 07/06 – 18/06 | Calidad del bot y remarketing → **H-M2** | Evaluación con 200 conversaciones en CI (RNF-26), incluidas las separaciones; carga de webhooks; presupuesto de IA con cortes (RNF-27); campañas de WhatsApp a segmentos (RF-MKT-24, CU-24) | Plantillas de WhatsApp aprobadas |
| 13 | 21/06 – 02/07 | Privacidad, seguridad y configuración | Derechos ARCO sobre contactos y leads, retención y anonimización, inscripción del banco de datos, revisión de `security-reviewer`, rotación de tokens; configuración del bot sin programar y versionada (RF-MKT-16) | — |
| 14 | 05/07 – 16/07 | Salida con ERP 1.0 | Capacitación de vendedores en la bandeja y en "Mis leads", todas las sucursales conectadas, panel en la revisión gerencial | S14 Go-live |
| Tras ERP 1.0 | Por fijar | Las demás redes | Trámites de Messenger, Instagram, Meta Lead Ads y TikTok for Business; al aprobarse, su conexión (RF-MKT-04, RF-MKT-05), la atribución por formulario (RF-MKT-06), la fusión de leads entre canales (RN-29) y las audiencias de Meta y TikTok (RF-MKT-24) | S14 Go-live, apps aprobadas |
| 15–16 | 19/07 – 13/08 | Proyección: tienda física | Registro del lead por el vendedor en la app y QR en tienda hacia WhatsApp con código de sucursal (`docs/02` §13.7) | Stream H estable |
| 23–25 | 08/11 – 17/12 | Proyección: canal web | Formulario de contacto y chat web con el mismo bot en la tienda Angular SSR, atribución por UTM y vínculo con pedidos web (`docs/02` §13.7) | Fase 3 (tienda) |

> **Riesgo del stream H:** WhatsApp Business también exige que Meta verifique el negocio y revise la app, lo que puede tardar de 2 a 6 semanas. Es el principal riesgo de H-M1 y por eso ese trámite se envía en el Sprint 1. Los de Messenger, Instagram y TikTok se envían al terminar ERP 1.0 (decisión del negocio, 26/12/2026) y no frenan ningún hito. Si el stream H se atrasa, se mueven sus hitos, nunca el camino crítico del POS.

### 7.3 Hitos y criterios de aceptación de la Fase 1
| Hito | Fecha | Criterio |
|---|---|---|
| H1 Esqueleto andante | 29/01/2027 | Un usuario inicia sesión en web y app y ve datos desde la API en staging. (Al cierre del Sprint 3, además, solo ve los módulos y acciones de su perfil.) |
| H-M1 Bot de leads en piloto | 26/03/2027 | Una campaña real recibe leads por WhatsApp; el bot responde con el catálogo y los precios importados, califica y deriva; los vendedores atienden desde la bandeja web; el panel cuenta leads por canal y campaña. |
| H2 Inventario operativo | 23/04/2027 | Recepción con series desde la app y kárdex correcto. Piloto interno de inventario. |
| H-M2 Leads con atribución | 18/06/2027 | Leads de WhatsApp asignados por sucursal con SLA; al menos una venta del POS atribuida a su campaña; una separación con adelanto verificado que termina en venta; una campaña de WhatsApp enviada a un segmento; el bot pasa la evaluación de 200 conversaciones (RNF-26). |
| H3 POS piloto | 18/06/2027 | Una sucursal vende con comprobante electrónico, incluido un corte de internet simulado de 4 h. |
| H4 ERP 1.0 | 16/07/2027 | Flujo completo: proveedor → OC → recepción con IMEI → venta POS (incluida una por voz) → comprobante → garantía con días restantes → reclamo → orden de servicio → reportes → liquidación de un vendedor con sueldo mixto y otro por porcentaje, incluida una devolución. Cada venta del recorrido exige el PIN de su vendedor y cada uno ve su comisión ganada. Una de las ventas nace de un lead de WhatsApp atendido por el bot y queda atribuida a su campaña. |

### 7.4 Definición de terminado
Criterios de aceptación cumplidos · pruebas automatizadas (unitarias + integración; E2E en flujos críticos) · revisión de código (humana, aun si el código lo generó un agente) · verificación de módulos y análisis estático en verde (RNF-24) · pantallas armadas con los componentes compartidos (RNF-23) · validación en el cliente y en el servidor con errores por campo (RNF-29) · permisos y auditoría aplicados, con menú y acciones según el perfil · documentación de API actualizada · desplegado en staging · demo en la Review.

---

## 8. Matriz de trazabilidad (extracto)
| Caso de uso | Requisitos | Diagramas | Prototipo Figma |
|---|---|---|---|
| CU-01 | RF-POS-03..08, RF-WAR-01, RF-SEC-13, RF-REM-03 | `05-secuencia-venta-pos` | `pos-venta.html`, la venta completa (62 vistas; aprobado el 2026-12-08, por capturar). Reemplaza a [POS, venta con voz](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=13-2) |
| CU-02 | RF-OFF-* | `06-secuencia-sincronizacion-offline`, `11-actividad-contingencia` | Las vistas sin internet de `pos-venta.html` (aprobado el 2026-12-08, por capturar). Reemplazan a [POS, contingencia](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=14-2) |
| CU-03 | RF-VOZ-* | `07-secuencia-comando-voz` | Las vistas de voz de `pos-venta.html` (aprobado el 2026-12-08, por capturar). Reemplazan a [POS, venta con voz](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=13-2) |
| CU-05/06/07 | RF-WAR-* | `08-estado-garantia` | [Web, garantías](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=11-2), [App, consulta de garantía](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=16-2) |
| CU-08/09 | RF-SEC-* | `12-secuencia-autenticacion` | [App, PIN de turno](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=15-2); aprobados el 2026-12-15 y por capturar: `web-acceso.html`, `web-usuarios.html`, `web-mi-cuenta.html`, `app-acceso.html` y la nueva versión de `app-pin.html`. La autorización del supervisor va en `pos-venta.html` (aprobado el 2026-12-08, por capturar) |
| CU-12 | RF-OFF-06, RF-OFF-07, RF-INV-07, RN-01, RN-02, RN-07, RN-22, RN-38 | `06-secuencia-sincronizacion-offline` | Caja, ventas por revisar: `pos-por-revisar.html` (31 vistas; aprobado el 2026-12-22, por capturar en Figma) |
| CU-13 | RF-REP-02, RF-REP-03 | — | `app-proyecciones.html` (18 vistas; aprobado el 2026-12-23, por capturar), que reemplaza a [App, proyecciones](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=17-2) |
| CU-14 | RF-SRV-* | `09-estado-orden-servicio` | [Web, servicio técnico](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=12-2) (`web-servicio.html`). Caja, cobro de una reparación: `pos-cobro-reparacion.html` (aprobado el 2026-12-23, por capturar en Figma) |
| CU-17/18 | RF-SEC-13, RF-SEC-14, RF-REM-03, RF-REM-11, RF-REM-14 | `05-secuencia-venta-pos`, `06-secuencia-sincronizacion-offline` | Los pasos del vendedor en `pos-venta.html` (aprobado el 2026-12-08, por capturar), que reemplazan a [POS, ¿Quién vendió?](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=18-2); `app-comisiones.html` (13 vistas), que reemplaza a [App, mis comisiones](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=19-2) (aprobado el 2026-12-23, por capturar) |
| CU-19 | RF-SEC-02..05, RF-SEC-15..20, RN-23..28, RNF-22 | `01-casos-de-uso` | Aprobados el 2026-12-15 y por capturar: `web-perfiles.html` (17 vistas) y `web-usuarios.html` |
| CU-15 | RF-REM-01, RF-REM-02 | `04-clases-dominio` | `web-personal.html` (28 vistas; aprobado el 2026-12-22, por capturar) |
| CU-16 | RF-REM-* | `04-clases-dominio`, `13-actividad-liquidacion` | `web-sueldos.html` (49 vistas) y `web-sueldos-reglas.html` (11 vistas), aprobados el 2026-12-23 y por capturar |
| CU-20 | RF-MKT-03..09, RN-29..32, RNF-25..27 | `15-secuencia-lead-bot`, `16-estado-lead` | [Web, bandeja de leads](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=119-2) (aprobado el 2026-12-07; las 38 vistas, en `docs/README.md`) |
| CU-21 | RF-MKT-09..13, RN-32..35 | `15-secuencia-lead-bot`, `16-estado-lead` | [Web, conversación con el lead](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=131-2) y [App, Mis leads](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=161-2) (aprobados el 2026-12-07; las 27 vistas de la app, en `docs/README.md`) |
| CU-22 | RF-MKT-01, RF-MKT-02, RF-MKT-06, RF-MKT-15, RF-MKT-16 | `02-componentes` | [Web, campañas](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=23-2) (`web-campanas.html`, MKT-01; aprobado el 2026-12-04; las 18 vistas, en `docs/README.md`), `web-panel-marketing.html` (31 vistas; aprobado el 2026-12-23, por capturar) |
| CU-23 | RF-MKT-18..20, RF-INV-06, RN-36..38, RNF-28 | `17-estado-separacion`, `16-estado-lead` | [Web, adelantos por confirmar](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=145-2) (aprobado el 2026-12-07). Caja, cobro de una separación: `pos-cobro-separacion.html` (aprobado el 2026-12-22, por capturar en Figma; las tres vistas del traslado cancelado, el 2026-12-23) |
| CU-24 | RF-MKT-21..24, RN-39, RN-40 | `02-componentes` | `web-contactos-segmentos.html` (41 vistas) y los envíos en `web-panel-marketing.html` (aprobados el 2026-12-23, por capturar) |
| CU-25 | RF-INV-09, RF-INV-11, RF-REP-03, RN-41, RN-42 | `18-secuencia-stock-bajo`, `01-casos-de-uso` | [Web, stock mínimo](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=43-2) (`web-stock-minimo.html`, CU-25, Sprint 6; aprobado el 2026-12-05; las 13 vistas, en `docs/README.md`) |
| CU-26 | RF-DOC-01..05, RF-DOC-07, RN-43..45 | Pendiente (Fase 2) | Pendiente (Fase 2) |
| Documentos de compra (sin CU propio) | RF-DOC-06, RF-DOC-08, RN-43, RN-44 | Pendiente (Fase 2) | Pendiente (Fase 2) |
| Catálogo (sin CU propio) | RF-CAT-01..12, RF-WAR-02, RN-12, RN-27 | `04-clases-dominio` | [Web, catálogo y precios](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=72-2) (aprobado el 2026-12-07; las 40 vistas, en `docs/README.md`). Spec 004, aprobada el 2026-12-07 |
| Comisiones, metas y reglas (sin CU propio) | RF-REM-04..07, RF-REM-12, RN-13..17, RN-22 | `04-clases-dominio` | `web-comisiones.html` (36 vistas; aprobado el 2026-12-23, por capturar) |
| Sucursales y almacenes (sin CU propio) | RF-INV-01, RN-27, RN-41 | `04-clases-dominio` | `web-tiendas.html` (28 vistas; aprobado el 2026-12-23, por capturar) |
| Auditoría (sin CU propio) | RF-SEC-10, RNF-10 | — | `web-auditoria.html` (38 vistas; aprobado el 2026-12-23, por capturar) |
| Reportes (sin CU propio) | RF-REP-01, RF-REP-02 | — | `web-reportes.html` (24 vistas; aprobado el 2026-12-23, por capturar) |
| Finanzas (sin CU propio) | RF-FIN-01..03 | — | `web-finanzas.html` (28 vistas; aprobado el 2026-12-23, por capturar) |
| Paquetes contratados (sin CU propio) | RF-LIC-01..09 | — | Sin pantalla propia en la Fase 1; `specs/008-rf-lic-01-paquetes` |

Prototipos **v2** (vigentes): archivo de Figma "TechStore – Prototipos Fase 1" (https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4). Fuente HTML/CSS en `prototipos-v2/`; dirección visual en [04-direccion-visual-v2.md](04-direccion-visual-v2.md). Las páginas **Sistema de diseño** y **Prototipos** conservan la v1 como antecedente.
