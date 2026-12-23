# Plan de levantamiento 01: reglas legales de remuneraciones (ADR-011)

## Objetivo y alcance
- **Qué habilita:** las tablas de ejemplo con las que se construye el motor de remuneraciones con pruebas desde el **Sprint 7** (29/03/2027, `docs/03` §3.2) y la confirmación final antes del Sprint 13.
- **Qué cubre:** las cuatro reglas que ADR-011 deja como parámetros por validar: complemento a la RMV, prorrateo del sueldo fijo, redondeo y frecuencia y corte del periodo. Desde el 2026-12-23 la sección E del cuestionario pregunta también por asistencia, horas extra y adelantos de sueldo ([levantamiento 03](../03-asistencia-adelantos/plan.md)).
- **Qué queda fuera:** aportes, CTS, gratificaciones y PLAME, que siguen en el software de planillas (ADR-011). Tampoco se revisan aquí las políticas de comisión del negocio (tasas, tramos, topes), que configura gerencia en el ERP.

## Lo que ya se sabe
| Fuente | Qué dice | Hueco |
|---|---|---|
| RN-19, RF-REM-09 | Sin complemento por decisión del negocio (2026-12-22). Si se enciende el parámetro: complemento hasta la RMV si un colaborador a tiempo completo con esquema `PORCENTAJE` o `MIXTO` queda por debajo; "por validar con asesoría laboral" | Jornada parcial, meses incompletos, qué cuenta para el mínimo |
| RN-18, `docs/02` §6.4 | Fijo prorrateado por días trabajados: `base × días_trabajados / días_del_periodo` | Si `días_del_periodo` es 30 o los días reales del mes; faltas y licencias |
| RNF-18 | Montos con 2 decimales y "redondeo según norma" | Por venta o por total; método |
| RF-REM-08, RN-16, RN-22 | Liquidación mensual por defecto, quincenal configurable; devoluciones en el periodo actual; ventas sin conexión "pendientes" hasta sincronizar | Cómo paga hoy la tienda; adelantos; periodo de una venta sin conexión sincronizada al mes siguiente |

## Interesados
| Cargo | Interés | Influencia | Conocimiento | Técnica |
|---|---|---|---|---|
| Contador | Cumplir la norma laboral y tributaria | Alta | Alto | Cuestionario con tablas de ejemplo, seguido de una revisión corta de 30 minutos |
| RR. HH. | Liquidar sin errores ni reclamos | Media | Medio | Revisa las respuestas del contador |
| Gerencia | Costo y política de comisiones | Alta | Medio | Aprueba el acta de validación |

## Técnicas y calendario
| Paso | Técnica | Instrumento | Quién | Cuándo |
|---|---|---|---|---|
| 1 | Cuestionario con tablas de ejemplo | `cuestionario-contador.md` | Lo entrega la persona responsable del proyecto; lo responde el contador | Enero de 2027 (Sprint 1) |
| 2 | Revisión de dudas con el contador | Las respuestas del paso 1 | Persona responsable del proyecto | Antes del Sprint 7 |
| 3 | Registro y validación | `hallazgos.md` y acta de validación | `analista-requisitos` | Antes del Sprint 7 |

Una persona del equipo aplica el instrumento; el agente no contacta al contador.
