# Plan de trabajo: asistencia, descuentos y adelantos de sueldo

> **Para quien lo ejecute:** cada historia de este plan se hace con `/historia` y Spec Kit (ADR-013): `spec.md` aprobado por una persona, plan, tareas y código. Aquí se decide qué historias hay, en qué orden y cómo se sabe que están listas. Los nombres de clases, tablas y contratos se fijan en el plan de cada historia.

| Campo | Valor |
|---|---|
| Meta | Que las faltas, tardanzas, horas extra y cuotas de adelantos lleguen solas a la liquidación desde el cierre de octubre de 2027 |
| Diseño | [diseno.md](diseno.md), aprobado el 2026-12-23 (H-17) |
| Forma | Módulo nuevo `workforce` (colaboradores, horarios, marcas); `compensation` calcula y descuenta. La app marca y envía por `/sync/operations` |
| Fecha | 2026-12-23 |

## 1. Reglas que valen para todas las historias
- Dinero con `BigDecimal`; cada línea se redondea a 2 decimales, mitad hacia arriba. Zona `America/Lima`.
- Una marca nunca se cambia ni se borra. Las correcciones y los ajustes son registros aparte.
- `workforce` no lee nada de `compensation`. `compensation` consulta a `WorkforceApi`.
- Valores iniciales, todos parámetros con fecha de inicio: tolerancia de 5 minutos, horas extra desde 15 minutos, tope de ajuste de 60 minutos por persona y mes, cuotas de hasta 50 % del bruto, mes de 30 días.
- Valores fijos: 72 h sin internet; desfase de hora de 5 minutos; dos marcas en menos de 2 minutos cuentan como una; 5 PIN fallidos por dispositivo maestro y 8 en 24 h en todos; registros guardados 5 años.
- El supervisor no ve soles, salvo que el Administrador le encienda `attendance_pay:adjust`.
- Nadie resuelve, ajusta ni aprueba lo suyo.
- `workforce`, `compensation` y `contracts/` admiten una sola rama a la vez, y hay como máximo dos historias en curso (`CLAUDE.md`).

## 2. Preparación (sin código)
| Paso | Resultado | Quién | Hasta |
|---|---|---|---|
| P-1 | [ADR-027](../../adr/ADR-027-modulo-workforce.md): módulo `workforce` y el colaborador fuera de `compensation`, con `docs/02` §2.1 y §2.4 y los diagramas 02, 04 y 20 | `arquitecto`; lo aceptó la persona responsable | **Hecho el 2026-12-23** (H-18) |
| P-2 | Cuestionario del contador respondido | Contador | Enero de 2027 |
| P-3 | Entrevistas a RR. HH. y supervisores, y observación en tienda | Persona del equipo | Enero de 2027 |
| P-4 | Requisitos en `docs/01`: RF-ASI-01 a 11, RF-REM-15 a 19, casos de uso desde CU-27, reglas desde RN-46, glosario y calendario de los Sprints 16 en adelante | `analista-requisitos` | 26/03/2027, antes del Sprint 7 |
| P-5 | Prototipos de marcar, asistencia, horarios y permisos: **aprobados el 2026-12-23** (`pos-marcar.html`, `app-marcar.html`, `web-asistencia.html` y `web-horarios.html`) | `ux-designer` | 30/07/2027 |
| P-6 | Prototipos de reglas, líneas automáticas, ajustes, adelantos y «Mi asistencia». Reglas, líneas automáticas y ajustes, **aprobados el 2026-12-23** con el prototipo de Sueldos (`web-sueldos.html` y `web-sueldos-reglas.html`); adelantos (`web-adelantos.html`) y «Mi asistencia» (`app-mi-asistencia.html`), **aprobados el 2026-12-26**; perdonar tiempo, cambiar el descuento, importar del reloj, sus permisos y los periféricos por tienda, dibujados el 2026-12-26 y por aprobar | `ux-designer` | 13/08/2027 |

**Sin P-2 no se cierra JOR-01**, y sin JOR-01 no hay cálculo. Es la dependencia que más pesa.

## 3. Historias
Cada historia usa la rama `feat/jor-NN-<slug>`. La letra **B** es la base (backend y contrato), **W** la web y **A** la app.

### Etapa 1. Dentro de los sprints de ERP 1.0
| Historia | Dónde | Depende de | Cubre | Sprint |
|---|---|---|---|---|
| **JOR-01** Fórmulas de asistencia | B, `compensation`, solo dominio | P-2, P-4 | RF-REM-15 y 16 (cálculo) | 7 |
| **JOR-02** El colaborador nace en `workforce` | B, junto con CU-15 | P-1 | RF-REM-01, `marks_attendance` | 9 |
| **JOR-03** PIN para todo el personal | B, `identity` | CU-17 | RF-ASI-02 (PIN) | 9 |

**Están listas cuando**
- **JOR-01:** cumple las tres columnas de `diseno.md` §5.3 al céntimo (1 267.60, 1 268.65 y 1 265.29), y las tablas del contador. Los descuentos nunca superan el fijo; sin ningún día pagado, el resultado es 0 y no un monto negativo. Etiqueta `pair`.
- **JOR-02:** `ApplicationModules.verify()` y `ModuleOrderTest` pasan con `workforce` en el nivel 3, y ningún otro módulo guarda datos del colaborador. Ninguna clase de `workforce` usa `Money`. `WorkforceApi` devuelve al colaborador de un usuario, que es lo que necesita la venta. La ficha guarda datos y sueldo juntos, o no guarda nada. Quien no marca asistencia queda registrado con su motivo.
- **JOR-03:** una persona que no vende tiene PIN y no puede confirmar ventas con él. Un dispositivo maestro recibe solo los PIN de su sucursal. La revisa `security-reviewer`.

### Etapa 2. Sprint 16 (02/08 al 13/08): marcar
| Historia | Dónde | Depende de | Cubre |
|---|---|---|---|
| **JOR-04** Horarios y feriados | B `workforce`, W | JOR-02 | RF-ASI-01 |
| **JOR-05** Recibir y guardar marcas | B `workforce`, `sync` | JOR-03, JOR-04 | RF-ASI-02 y 03 |
| **JOR-06** Marcar en el dispositivo maestro | A | Contrato de JOR-05 | RF-ASI-02, 03 y 04 (cámara y lector de códigos) |
| **JOR-07** Días, correcciones y permisos | B `workforce`, W | JOR-05 | RF-ASI-05, 06 y 07 |

**Están listas cuando**
- **JOR-04:** un cambio de horario desde el lunes no altera la semana anterior, y uno de una sola semana deja la siguiente como estaba. Ningún cambio empieza antes de mañana. Cada día lleva su sucursal. Sin `schedule:edit` el servidor rechaza el cambio. Los feriados de un año nuevo ya vienen puestos.
- **JOR-05:** la misma marca enviada dos veces se guarda una. Una marca desde un equipo asignado a una persona se rechaza. La base rechaza cambiar o borrar una marca. Con 6 minutos de desfase, el día queda por revisar y no como tardanza.
- **JOR-06:** marcar toma 5 s o menos con PIN (p95) y 3 toques. Tras 72 h sin internet llegan todas las marcas, sin repetir. Pasadas las 72 h no se marca más y se dice quién anota las horas. Con 5 PIN fallidos se bloquea marcar, y la persona aún puede vender. Si falta más de una hora para la salida se pregunta antes, y «Todavía no» no guarda ninguna marca. La lista de fotos no muestra horas.
- **JOR-07:** con entrada a las 8:00, marcar 8:05 es puntual y 8:06 son 6 minutos de tardanza. Una sola marca deja el día incompleto y sin descuento. Un supervisor ve solo los días de su sucursal, también si la persona cambió de tienda en el mes. Quien recibe una corrección es avisado. Vender sin haber marcado entrada avisa al supervisor y no cambia nada solo. Si faltó la salida, se ve la hora de la última venta de ese día. Un permiso sobre un día trabajado o sobre otro permiso se rechaza, y también el que alguien se anota a sí mismo. El descanso médico no tiene dónde escribir la enfermedad.

### Etapa 3. Sprint 17 (16/08 al 27/08): calcular y descontar
| Historia | Dónde | Depende de | Cubre |
|---|---|---|---|
| **JOR-08** Horas extra y mes revisado | B `workforce`, W | JOR-07 | RF-ASI-08 |
| **JOR-09** Reglas y líneas automáticas | B `compensation`, W | JOR-01, JOR-07, liquidación del Sprint 14 | RF-REM-15 y 16 |
| **JOR-10** Perdonar tiempo | B `workforce` y límite nuevo en `identity`, W | JOR-08 | RF-ASI-11 |
| **JOR-11** Ajustar en soles | B `compensation`, W | JOR-09 | RF-REM-19 |
| **JOR-12** Adelantos de sueldo | B `compensation`, W | Liquidación del Sprint 14 | RF-REM-17 |
| **JOR-13** Mi asistencia y exportaciones | A, B | JOR-07, JOR-09, JOR-12 | RF-ASI-09 y 10, RF-REM-18 |
| **JOR-14** Tarjetas y reloj marcador | B `workforce`, W, A | JOR-05, un archivo real del reloj | RF-ASI-04 (resto) |

**Están listas cuando**
- **JOR-08:** 14 minutos de más no cuentan y 15 sí. Tres horas en un día dan 2 al 25 % y 1 al 35 %. El supervisor da por revisado el mes de su tienda, desde el día 1 del siguiente y sin tiempo de más ni días libres trabajados por responder. Corregir un día del mes revisado pide revisarlo otra vez; si ya se pagó, no se vuelve a abrir.
- **JOR-09:** con días por resolver o una tienda sin revisar, el mes no se envía y el aviso dice cuáles faltan. La liquidación muestra las líneas de §5.3 con sus días y minutos. Cambiar de 30 a días reales no toca meses en revisión, aprobados ni cerrados. Una marca que llega con el mes aprobado crea **una** línea de diferencia en el mes siguiente. Tiene una fecha desde la que descuenta: antes de ella calcula y compara, sin descontar.
- **JOR-10:** de 40 minutos se perdonan 20 y se recalcula con 20. Con tope de 60, el minuto 61 queda pendiente. Ajustar lo propio o sin motivo se rechaza. Si después cambia el cálculo, el ajuste queda por revisar.
- **JOR-11:** −4.17 con ajuste de +2.09 da −2.08, y se ven los tres montos. El encargado con el permiso ve solo las líneas de asistencia de su sucursal. Un mes aprobado no se ajusta. La revisa `security-reviewer`.
- **JOR-12:** sin autorización firmada no se guarda, y quien registra no aprueba. Con bruto de 1 467.60 y cuotas por 800.00 se descuentan 733.80, y 66.20 pasan al mes siguiente. Si la persona cesa con saldo, la liquidación lo muestra.
- **JOR-13:** cada persona ve solo lo suyo. El bruto y las cuotas salen en columnas separadas.
- **JOR-14:** el mismo archivo subido dos veces agrega 0 marcas. Un código sin colaborador se muestra y nada se guarda hasta confirmar. Una entrada en el reloj y otra en el dispositivo maestro con menos de 2 minutos cuentan como una. El ERP no recibe huellas ni rostros. RR. HH. ve desde cuándo no llegan marcas de un periférico.

## 4. Orden y margen
```text
Sprint 16   carril workforce     JOR-04 → JOR-05 → JOR-07
            carril app                     JOR-06 (con el contrato de JOR-05)
Sprint 17   carril workforce     JOR-08 → JOR-10 → JOR-14
            carril compensation  JOR-09 → JOR-11 → JOR-12
            carril app           JOR-13, cuando se libere un cupo
```

El Sprint 17 tiene siete historias y solo dos a la vez: **está muy cargado**. Esto es lo que puede correrse sin mover octubre:

| Historias | Fecha límite real | Por qué |
|---|---|---|
| JOR-04, 05 y 06 | 31/08/2027 | El 1 de septiembre empieza la prueba |
| JOR-07 y 08 | 15/09/2027 | En septiembre ya hay días por resolver |
| JOR-09, 10 y 11 | 30/09/2027 | Al cerrar septiembre se compara con lo hecho a mano |
| JOR-12 y 13 | 15/10/2027 | Hasta entonces los adelantos siguen a mano |
| JOR-14 | Sin fecha | Es opcional |

- Lo que se corra ocupa sprints de la Fase 2, que ya se atrasan dos sprints por este trabajo.
- JOR-12 no depende de las marcas: si en el Sprint 16 se libera un cupo, conviene adelantarla.
- Si se atrasa el registro de dispositivos (Sprint 3), el PIN (Sprint 9), la sincronización (Sprint 12) o la liquidación (Sprint 14), este plan se mueve con ellos.

## 5. Prueba de septiembre y paso a descontar
En septiembre se marca, se revisa y se calcula, pero se paga como siempre. **Se empieza a descontar en octubre solo si:**
1. cada diferencia entre lo calculado y lo hecho a mano está explicada;
2. no se perdió ni se repitió ninguna marca;
3. el contador firmó las tablas de cálculo;
4. el personal fue informado de cómo se registra su asistencia y de cómo se descuenta.

Lo decide la persona responsable del proyecto. Si falta algo, octubre se paga como siempre y se vuelve a evaluar al mes siguiente. Los motivos «Faltas», «Tardanzas», «Horas extra» y «Adelanto» del ajuste manual se retiran el mismo mes en que empieza el descuento automático, no antes.

## 6. Casos que más podrían fallar
El diseño los implica y es fácil olvidarlos. Cada uno ya tiene su prueba en una historia.

| Caso | Qué debe pasar | Historia |
|---|---|---|
| Una marca llega cuando el mes ya está aprobado | Una sola diferencia en el mes siguiente | JOR-09 |
| La hora del dispositivo maestro está mal y no hay internet | El día queda por revisar, sin tardanza inventada | JOR-05 |
| Alguien ingresa o cesa a mitad de mes y además falta | El descuento no pasa del fijo de esos días | JOR-01 |
| Alguien cambia de tienda a mitad de mes | Cada supervisor ve y resuelve solo sus días | JOR-07 |
| Se marca en el reloj y también en el dispositivo maestro | Cuenta como una marca | JOR-14 |

## 7. Qué cubre cada requisito
| Requisito | Historia |
|---|---|
| RF-ASI-01 | JOR-04 |
| RF-ASI-02 y 03 | JOR-03, JOR-05 y JOR-06 |
| RF-ASI-04 | JOR-06 y JOR-14 |
| RF-ASI-05, 06 y 07 | JOR-07 |
| RF-ASI-08 | JOR-08 |
| RF-ASI-09 y 10 | JOR-13 |
| RF-ASI-11 | JOR-10 |
| RF-REM-15 y 16 | JOR-01 y JOR-09 |
| RF-REM-17 | JOR-12 |
| RF-REM-18 | JOR-13 |
| RF-REM-19 | JOR-11 |

## 8. Entregables
Ninguna historia se da por terminada sin los suyos.

**Diagramas UML**
| Entregable | Quién | Cuándo |
|---|---|---|
| Ocho nuevos, del 19 al 26 (`diseno.md` §6) | `disenador-sistema` | **Hechos el 2026-12-23** |
| `02-componentes` y `04-clases-dominio`: entra `workforce` y el colaborador sale de `compensation` | `disenador-sistema` | **Hechos el 2026-12-23** |
| `01-casos-de-uso`: casos de uso desde CU-27 | `disenador-sistema` | P-4 |
| `06-secuencia-sincronizacion-offline`: operación `ATTENDANCE_MARKED` | `disenador-sistema` | JOR-05 |
| `13-actividad-liquidacion`: líneas automáticas, ajustes y cuotas | `disenador-sistema` | JOR-09 y JOR-12 |
| Los ocho nuevos en la tabla de `docs/README.md` y en la matriz de `docs/01` §8 | `analista-requisitos` | P-4; hoy dos ramas abiertas cambian `docs/README.md` |

**Documentos y contratos**
| Entregable | Quién | Cuándo |
|---|---|---|
| ADR-027 | `arquitecto` | **Aceptado el 2026-12-23** |
| `docs/01`: requisitos, casos de uso, reglas, glosario, calendario y matriz | `analista-requisitos` | P-4 |
| `docs/02`: módulos, eventos, tablas, permisos por perfil, operaciones sin internet y §6 | `disenador-sistema` | §2.1 y §2.4, hechos con el ADR-027; el resto, en cada historia que lo cambie |
| `spec.md`, `plan.md`, `data-model.md` y `tasks.md` | `spec-writer`, `arquitecto`, `disenador-sistema` | Antes de programar cada historia |
| Contratos de la web, la app y la sincronización, esquemas de eventos, ejemplos y simulador | `contract-designer` | Primero en cada historia que los use |
| Prototipos en `prototipos-v2/` y sus marcos en Figma | `ux-designer` | P-5 y P-6 |

**Código y pruebas**
| Entregable | Quién | Cuándo |
|---|---|---|
| Backend con sus migraciones, web y app | Implementadores | Cada historia |
| Una prueba por escenario, con las tablas de `diseno.md` §5.3 y las del contador | `qa-engineer` | Cada historia |
| Prueba de 72 h sin internet | `qa-engineer` | JOR-06 |
| Prueba de que el Supervisor no ve soles | `qa-engineer` | JOR-09 y JOR-11 |
| Informe de seguridad | `security-reviewer` | JOR-03, JOR-05 y JOR-11 |

**Para la gente y la puesta en marcha**
| Entregable | Quién | Cuándo |
|---|---|---|
| Aviso al personal: cómo se registra su asistencia, para qué se usan sus datos y cómo se descuenta | RR. HH.; lo valida el contador o asesoría laboral | Antes del 01/09/2027 |
| Formato de autorización firmada para un adelanto de sueldo | RR. HH.; lo valida el contador o asesoría laboral | Con JOR-12 |
| Documento que justifica usar huella o rostro, solo si una tienda activa un reloj que los use | Administrador | Antes de activarlo |
| Guías de una página: marcar, resolver y ajustar, preparar el pago | `ux-designer` con RR. HH. | Antes del 01/09/2027 |
| Alertas: marcas sin enviar y periférico sin marcas | `devops-agent` | JOR-05 y JOR-14 |
| Acta de la prueba de septiembre, con las diferencias explicadas (§5) | Persona responsable del proyecto | Al cerrar septiembre |

## 9. Respuestas que pueden cambiar el plan
| Pregunta | Qué cambia | Se necesita |
|---|---|---|
| ¿Qué porcentaje del fijo va en la quincena? (es opcional, H-23) | JOR-01 y JOR-09 | 26/03/2027 |
| Las cuatro del contador sobre el cálculo (`diseno.md` §10) | JOR-01 | 26/03/2027 |
| ¿Hay turnos partidos? | JOR-04 y JOR-07 | 26/03/2027 |
| ¿El ajuste en soles lleva tope? | JOR-11 | 13/08/2027 |
| ¿Qué reloj o lector tienen? | JOR-14 | 13/08/2027 |
