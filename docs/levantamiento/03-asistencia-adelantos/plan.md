# Plan de levantamiento 03: asistencia, descuentos y adelantos de sueldo

## Objetivo y alcance
- **Qué habilita:** pasar [diseno.md](diseno.md) a requisitos en `docs/01`, al ADR del módulo y a la historia de Spec Kit.
- **Qué cubre:** horarios, marcación (con periféricos opcionales), faltas, tardanzas, permisos, horas extra, ajustes de lo calculado y a quién se delegan (CU-19), adelantos de sueldo y su paso automático a la liquidación (CU-16).
- **Qué queda fuera:** AFP, ONP, renta de quinta, EsSalud, CTS, gratificaciones, boletas de pago y PLAME (ADR-011, confirmado en H-02).

## Lo que ya se sabe
| Fuente | Qué dice | Hueco |
|---|---|---|
| RF-REM-08, CU-16 | Fijo por días + comisiones − reversiones, más ajustes con motivo | Faltas, tardanzas, horas extra y adelantos se escriben a mano |
| RN-18, `docs/02` §6.4 | Prorrateo por días trabajados; los días del periodo son un parámetro | Quién lo elige y desde cuándo vale |
| RF-REM-01 | Colaborador con sucursal, cargo y usuario opcional | Sin horario ni forma de marcar |
| RF-SEC-13, ADR-012 | PIN y fotocheck QR para vender, también sin internet | Solo los vendedores tienen PIN |
| ADR-003, `docs/02` §8 | La app ya lee códigos con la cámara y con lectores integrados | No hay lector de tarjetas ni reloj marcador |

## Interesados
| Cargo | Interés | Influencia | Conocimiento | Técnica |
|---|---|---|---|---|
| Persona responsable del proyecto | Pagar bien y sin cálculos a mano | Alta | Alto | Aprobación de `diseno.md` |
| Contador | Cumplir la norma y recibir datos para la planilla | Alta | Alto | Cuestionario 01, sección E |
| RR. HH. | Preparar el pago sin reclamos | Alta | Alto | Entrevista |
| Supervisor de sucursal | Resolver faltas y horas extra rápido | Media | Alto | Entrevista y prueba con el prototipo |
| Colaboradores | Que su registro y su pago sean correctos | Media | Medio | Observación en la entrada y la salida |

## Preguntas para RR. HH. y supervisores
1. ¿Cómo registran hoy la entrada y la salida? ¿Me muestra el registro de la semana pasada?
2. ¿Tienen algún reloj marcador, lector de tarjetas o lector de códigos? Marca, modelo y tienda.
3. ¿Quiénes no marcan asistencia y por qué?
4. ¿Los horarios son fijos o cambian cada semana? ¿Alguien trabaja en más de una tienda?
5. ¿Qué pasó la última vez que alguien faltó o llegó tarde? ¿Quién decidió el descuento?
6. ¿Cuántas horas extra hubo el mes pasado? ¿Se pagaron o se compensaron con descanso?
7. ¿Cuántos adelantos de sueldo se dieron el mes pasado? ¿De cuánto y cómo se descontaron?
8. ¿Dónde marca la gente de la oficina central y del almacén?
9. ¿Cuándo fue la última vez que se perdonó una tardanza o una falta? ¿Quién lo decidió y dónde quedó anotado?

## Pasos
| Paso | Resultado | Quién | Cuándo |
|---|---|---|---|
| 1 | Diseño aprobado | Persona responsable del proyecto | Hecho el 2026-12-23 (H-17) |
| 2 | Cuestionario 01 respondido, con su sección E | Contador | Enero de 2027 |
| 3 | Entrevistas y observación registradas en `hallazgos.md` | Persona responsable del proyecto | Enero de 2027 |
| 4 | Requisitos aceptados en `docs/01` y ADR del módulo | `analista-requisitos` y `arquitecto` | Antes del Sprint 7, junto con las reglas de remuneraciones |
| 5 | Prototipo aprobado | `ux-designer` | Una semana antes del Sprint 16 |

Una persona del equipo aplica los instrumentos; el agente no contacta al negocio.

Las historias que siguen, su orden y sus fechas están en [plan-de-trabajo.md](plan-de-trabajo.md).
