# ADR-027 Módulo `workforce`, dueño del colaborador, su horario y su asistencia; `compensation` solo calcula y paga

| Campo | Valor |
|---|---|
| Estado | **Aceptada** el 2026-12-23 por la persona responsable del proyecto (H-18), que ya había aprobado el diseño del que sale (H-17) |
| Fecha | 2026-12-23 |
| Requisitos | RF-REM-01, RNF-10, RNF-11, RNF-20, RNF-24, CU-15; RF-ASI-01 a 11 (provisionales, en [diseno.md](../levantamiento/03-asistencia-adelantos/diseno.md) §3) |
| Relacionados | Precisa ADR-011: el colaborador deja de ser de `compensation` y lo demás sigue igual. ADR-001 (orden de módulos), ADR-005 (sin internet), ADR-009 (esquema por módulo), ADR-012 (PIN), ADR-014 (permisos) |

## Contexto
El ERP va a registrar horarios, marcas, permisos y horas extra, y a llevarlos solos a la liquidación. Hay que decidir qué módulo es dueño de esos datos y del colaborador, que hoy `docs/02` §2.4 pone en `compensation`.

- **Confidencialidad.** El supervisor ve minutos y días de su gente, pero no sueldos (RNF-20). Son dos públicos distintos sobre las mismas personas.
- **Orden de módulos.** La venta recibe el `userId` de quien se autenticó (`specs/001`) y guarda su `employee_id` en `sales.sale_seller`. Para pasar de uno a otro, `sales` (nivel 6) tendría que llamar a `compensation` (nivel 11), y `docs/02` §2.1 no deja llamar hacia arriba. El problema existe aunque no hubiera asistencia.
- **Sin internet.** Las marcas entran por `sync`, firmadas por el dispositivo, y deben guardarse aunque Sueldos no tenga nada configurado.
- **Momento.** Hoy el backend solo tiene `shared`, `identity`, `audit` y `channels`. El colaborador nace en el Sprint 9 (26/04/2027). Moverlo después obliga a migrar tablas, contrato y app.

Si no se decide, el Sprint 9 crea al colaborador dentro de `compensation`, y la venta y la asistencia quedan dependiendo del módulo de sueldos.

## Opciones
| Opción | A favor | En contra | Costo / riesgo |
|---|---|---|---|
| A. Todo dentro de `compensation` | Ningún módulo nuevo; una sola ficha | Mezcla lo que ve un supervisor con lo confidencial; `sales` sigue sin poder consultar al colaborador; el módulo de sueldos crece con marcas, horarios y periféricos | Alto: una consulta mal filtrada muestra sueldos |
| B. `workforce` sin el colaborador; `compensation` le presta el dato con una interfaz invertida | No mueve al colaborador; sin ciclo, porque §2.1 permite invertir la dependencia | Marcar depende de que Sueldos responda; `sales` necesita otra interfaz igual; el dueño real del dato queda en el último nivel | Medio: una excepción por cada módulo que lo necesite |
| C. El colaborador en `identity` y la asistencia en `workforce` | Nivel 2: todos pueden consultarlo; ya está construido | Mezcla quién puede entrar al sistema con quién trabaja en la tienda. Un colaborador puede no tener usuario. Documento, cargo e ingreso no son datos de acceso, y `identity` es ruta crítica (ADR-026) | Medio: agranda el módulo más delicado |
| **D. `workforce` con el colaborador, su horario y su asistencia** | Cada dato con un solo dueño; sueldos aislados; `sales`, `sync` y `compensation` lo consultan sin romper el orden | Un módulo más; la ficha que junta datos y sueldo guarda en dos módulos | Bajo hoy; alto si se hace después del Sprint 9 |

## Decisión
Se elige **D**. Se crea `workforce` en el **nivel 3** de `docs/02` §2.1, junto a `pricing`, `customers` y `payments`. Solo depende de `shared` y de `identity`.

| Módulo | Es dueño de |
|---|---|
| `identity` | Usuario, PIN, perfiles, límites, sucursales y dispositivos, como hoy |
| **`workforce`** | Colaborador, horarios, feriados, marcas, correcciones, días, permisos, horas extra, ajustes de tiempo, revisión del mes, periféricos y regla de tolerancia |
| `compensation` | Esquemas, políticas, comisiones, reglas de pago, líneas de asistencia en soles y sus ajustes, adelantos de sueldo y liquidación |

1. **`workforce` no conoce el dinero.** Entrega minutos, días y horas aprobadas; `compensation` los convierte en soles. Por eso la tolerancia vive en `workforce` y los días del mes y las tasas, en `compensation`.
2. **Quién llama a quién.** `sales`, `sync` y `compensation` usan `WorkforceApi`. `workforce` escucha `SellerVerified` para avisar de una venta sin entrada marcada. Hacia arriba solo publica eventos: `AttendanceCorrected`, `AbsenceDetected` y `AttendanceAdjusted`.
3. **La venta** pasa del usuario al colaborador con `WorkforceApi` y guarda el `employee_id`, como ya prevé `sale_seller`.
4. **La ficha con datos y sueldo** (CU-15) se guarda en una sola transacción: el caso de uso es de `compensation` y registra al colaborador con `WorkforceApi`, igual que `sales` mueve el stock con `InventoryApi`. Cada módulo revisa su propio permiso.
5. **Datos.** Esquema `workforce`. Los demás módulos guardan el `employee_id` sin clave foránea (ADR-009). Las marcas y sus correcciones solo se insertan, y un disparador impide cambiarlas o borrarlas, como en `audit_entry`.

**No decide** cómo se entrega el PIN a quien no vende ni a los dispositivos maestros. Eso precisa ADR-012 y se resuelve en JOR-03, con `security-reviewer`.

## Cómo se comprueba
| Regla | Prueba automática | Historia |
|---|---|---|
| `workforce` está en el nivel 3 y no usa a `compensation` | `ModuleOrderTest` y `ApplicationModules.verify()` | JOR-02 |
| `workforce` no maneja dinero | Regla de ArchUnit: ninguna clase del módulo usa `Money` | JOR-02 |
| Nadie lee tablas de otro módulo | `CrossSchemaArchTest` | JOR-02 |
| Una marca no se cambia ni se borra | Prueba con la base real: la base rechaza ambos intentos | JOR-05 |
| Marcar no depende de Sueldos ni de internet | Se marca sin ningún esquema de sueldo; 72 h sin conexión, 0 marcas perdidas o repetidas | JOR-05 y JOR-06 |
| El supervisor no ve soles | Con el perfil inicial, ninguna respuesta trae montos | JOR-09 y JOR-11 |

## Consecuencias
- **Más fácil:** dar asistencia a un supervisor sin exponer sueldos; atribuir la venta sin saltarse el orden de módulos; construir asistencia y sueldos en paralelo.
- **Más difícil:** la liquidación consulta otro módulo por cada mes; sin clave foránea, `compensation` valida al colaborador por la API; la ficha de CU-15 necesita coordinar dos módulos.
- **Vigilar:** que `WorkforceApi` no crezca sin control, porque la usan varios módulos; que ningún dato de `workforce` deje deducir el sueldo. Un descanso médico es dato de salud (Ley 29733): JOR-07 define qué se guarda y quién lo ve.
- **Revisar** al cerrar el Sprint 9, cuando el colaborador ya exista, y si algún día la planilla completa entra al ERP (Fase 4).

**Cambió al aceptarlo:**
- `docs/02`: `workforce` en la lista y en el nivel 3 de §2.1, con sus reglas, y `workforce.employee` en lugar de `compensation.employee` en §2.4.
- Diagramas `02-componentes`, `04-clases-dominio` y `20-componentes-asistencia`, que suma la consulta de `sales`.
- El plan de asistencia: JOR-02 suma la consulta de la venta, y P-1 está hecho.
- El código no cambia todavía: `ModuleOrderTest` y el módulo llegan con JOR-02.
