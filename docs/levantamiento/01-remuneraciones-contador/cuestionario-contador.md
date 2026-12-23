# Cuestionario: reglas legales de sueldos y comisiones — TechStore

**Objetivo:** confirmar cómo debe calcular el sistema las reglas de la liquidación de cada colaborador, incluidas asistencia y adelantos de sueldo, antes de construir el cálculo en el Sprint 7 (29/03/2027).
**Dirigido a:** contador de TechStore · **Tiempo estimado:** 45 minutos
**Aplicado por:** la persona responsable del proyecto · **Plazo:** enero de 2027

> El sistema calcula el sueldo fijo, las comisiones y el complemento a la remuneración mínima, y exporta el resultado al software de planillas. Aportes, CTS, gratificaciones y PLAME siguen en ese software. Cada regla trae lo que el sistema supone hoy y una tabla de ejemplo: marque si el resultado es correcto o escriba el valor correcto. Si una pregunta no aplica o prefiere verla en persona, márquela con "Revisar juntos".

**Valores de ejemplo:** RMV de S/ 1 230,00, vigente desde el 01/10/2026 (D.S. 015-2026-TR; confirme el valor, porque se anunció S/ 1 300,00 para 2027). El sistema la toma como un parámetro que se actualiza sin programar. Montos en soles; fechas y horas de Lima.

## A. Complemento hasta la remuneración mínima (RMV)
**Decisión del negocio (22/12/2026):** la tienda no agrega ningún complemento; el colaborador gana lo que resulte de su sueldo y sus comisiones. El sistema lo trae apagado. Necesitamos que confirme si la norma lo permite.

**Cómo calcularía el sistema si se enciende:** si un colaborador **a tiempo completo** que gana solo comisión, o un fijo más comisión, termina el mes con un bruto menor a la RMV, el sistema le agrega un complemento hasta llegar a la RMV. Las comisiones cuentan para llegar al mínimo, y las devoluciones del mes las restan. En un mes incompleto se compara con la RMV proporcional a los días trabajados. A tiempo parcial no se aplica.

| Caso | Tipo de sueldo | Jornada | Días trabajados | Fijo | Comisiones del mes | Bruto | Complemento que calcula el sistema | ¿Correcto? (Sí / No: valor correcto) |
|---|---|---|---|---|---|---|---|---|
| A1 | Solo comisión | Completa | 30 de 30 | 0,00 | 850,00 | 850,00 | 380,00 | |
| A2 | Fijo + comisión | Completa | 30 de 30 | 600,00 | 700,00 | 1 300,00 | 0,00 | |
| A3 | Fijo + comisión | Completa | 30 de 30 | 600,00 | 400,00 (520,00 menos una devolución de 120,00) | 1 000,00 | 230,00 | |
| A4 | Solo comisión | Completa | 15 de 30 (ingresó el 16/04/2027) | 0,00 | 400,00 | 400,00 | 215,00 (RMV proporcional: 615,00) | |
| A5 | Solo comisión | Parcial (4 horas diarias) | 30 de 30 | 0,00 | 500,00 | 500,00 | 0,00 (no se aplica a tiempo parcial) | |

1. ¿Corresponde pagar el complemento cuando el colaborador gana solo comisión o fijo más comisión? ¿En qué norma o criterio se basa? → RN-19, RF-REM-09
2. ¿Las comisiones cuentan para alcanzar la RMV? ¿Y los bonos o ajustes manuales del mes? → RN-19
3. Si una devolución baja las comisiones del mes, ¿el complemento se calcula sobre el monto ya rebajado (caso A3)? → RN-16, RN-19
4. Con jornada parcial, ¿no corresponde complemento o corresponde uno proporcional a las horas (caso A5)? → RN-19
5. ¿El complemento lo debe calcular este sistema o ya lo calcula el software de planillas? ☐ Este sistema ☐ El software de planillas ☐ Otro: ____ → RF-REM-09

## B. Prorrateo del sueldo fijo
**Lo que supone hoy el sistema:** cuando el colaborador ingresa o cesa a mitad del mes, el sueldo fijo se paga por los días calendario trabajados: fijo ÷ días del mes × días trabajados. Un mes completo se paga entero. El sistema permitirá elegir si los "días del mes" son siempre 30 o los días reales (28, 29, 30 o 31), y la elección valdrá para todo el cálculo. Necesitamos saber qué opciones son válidas.

Sueldo fijo de ejemplo: 1 500,00.

| Caso | Mes | Hecho | Días trabajados | Dividiendo entre 30 | Dividiendo entre los días reales | ¿Cuál es correcto? |
|---|---|---|---|---|---|---|
| B1 | Febrero de 2027 (28 días) | Ingresa el 15/02 | 14 | 700,00 | 750,00 | |
| B2 | Marzo de 2027 (31 días) | Cesa el 10/03 | 10 | 500,00 | 483,87 | |
| B3 | Marzo de 2027 (31 días) | Mes completo | 31 | 1 500,00 | 1 500,00 | |

6. Para prorratear, ¿qué divisores permite la norma? ☐ Solo 30 ☐ Solo los días reales ☐ Cualquiera de los dos ☐ Otro: ____ → RN-18
7. El negocio decidió que este sistema descuente las faltas injustificadas y las licencias sin goce. ¿Qué debe hacer el software de planillas para no descontarlas otra vez? → RN-18
8. ¿Las vacaciones y los descansos médicos cuentan como días trabajados para el fijo de este sistema? → RN-18

## C. Redondeo
**Lo que supone hoy el sistema:** la comisión de cada venta y de cada vendedor se guarda en soles con 2 decimales, redondeando la mitad hacia arriba (0,005 pasa a 0,01), porque el vendedor ve en su teléfono lo que ganó en cada venta. El total del mes es la suma de esos montos ya redondeados.

**Ejemplo C1: redondear cada venta o solo el total** (comisión del 1,5 % sobre la venta sin IGV)

| Venta | Base sin IGV | Comisión exacta | Redondeada por venta |
|---|---|---|---|
| 1 | 845,76 | 12,6864 | 12,69 |
| 2 | 1 016,95 | 15,25425 | 15,25 |
| 3 | 338,98 | 5,0847 | 5,08 |
| **Total del mes** | | **33,02535** | **33,02** si se suman las ventas redondeadas; **33,03** si solo se redondea el total |

**Ejemplo C2: método de redondeo**

| Caso | Comisión exacta | Mitad hacia arriba (supuesto) | Mitad al par |
|---|---|---|---|
| Base 469,00 × 0,5 % | 2,345 | 2,35 | 2,34 |

**Ejemplo C3: venta compartida al 50 % entre dos vendedores**

| Comisión de la venta | Parte exacta de cada uno | Redondeada | Suma de las partes |
|---|---|---|---|
| 25,25 | 12,625 | 12,63 y 12,63 | 25,26 (un céntimo más) |

9. ¿Se redondea cada venta (33,02) o solo el total del mes (33,03)? ☐ Cada venta ☐ Solo el total ☐ Otro: ____ → RNF-18
10. ¿Qué método de redondeo corresponde? ☐ Mitad hacia arriba ☐ Mitad al par ☐ Otro: ____ ☐ No hay norma, lo decide la empresa → RNF-18
11. En una venta compartida, ¿cómo se resuelve el céntimo de diferencia? ☐ Se le quita al último vendedor ☐ Se le quita al que tiene menor porcentaje ☐ Otro: ____ → RN-17, RNF-18

## D. Frecuencia y corte del periodo
**Lo que supone hoy el sistema:** la liquidación es mensual, con la opción de hacerla quincenal. Cada comisión cae en el mes de la venta. Una devolución cae en el mes en que ocurre, sin reabrir un mes ya cerrado. Una venta hecha sin internet cae en el mes de la venta si ese mes sigue abierto al sincronizarse; si ya se cerró, cae en el mes actual.

| Caso | Hecho | Fecha y hora (Lima) | Mes en que lo registra el sistema | ¿Correcto? |
|---|---|---|---|---|
| D1 | Venta con comisión de 25,00 | 31/03/2027 20:45 | Marzo | |
| D2 | Devolución total de esa venta | 02/04/2027 | Abril, con −25,00; marzo no se reabre | |
| D3 | Venta sin internet sincronizada con marzo todavía abierto | Venta el 31/03 21:30, sincronizada el 01/04 08:10 | Marzo | |
| D4 | La misma venta, si marzo ya estaba cerrado al sincronizar | Igual que D3 | Abril | |
| D5 | Venta al crédito cuya comisión se gana al cobrar | Venta el 28/03, cobro el 05/04 | Abril | |

12. Hoy, ¿cada cuánto se paga el sueldo? ☐ Mensual ☐ Quincenal ☐ Otro: ____ → RF-REM-08
13. ¿Hay adelanto de quincena? Si lo hay, ¿cómo se registra hoy? → RF-REM-08
14. ¿Las comisiones de un mes se pagan con el sueldo de ese mismo mes o con el del mes siguiente? → RF-REM-08
15. ¿Qué día se cierra la liquidación del mes? ____ → RF-REM-08

## E. Asistencia, horas extra y adelantos de sueldo
**Decisión del negocio (23/12/2026):** el sistema registrará la asistencia y calculará tardanzas, faltas, horas extra y cuotas de adelantos de sueldo. AFP, ONP y el resto de la planilla siguen fuera.

Sueldo fijo de ejemplo: 1 500,00, con 8 horas diarias y 6 días por semana.

| Caso | Hecho | Mes de 30 días | Mes de 31 días reales | ¿Correcto? (Sí / No: valor correcto) |
|---|---|---|---|---|
| E1 | 40 minutos de tardanza en el mes | −4,17 | −4,03 | |
| E2 | 1 falta injustificada, solo el día | −50,00 | −48,39 | |
| E3 | Descanso semanal que se pierde por esa falta, con 1/30 del valor del día | −1,67 | −1,61 | |
| E4 | El mismo descanso, con 1/6 del valor del día | −8,33 | −8,06 | |
| E5 | 3 horas extra en tres días distintos, con 25 % más | +23,44 | +22,68 | |
| E6 | Feriado trabajado sin otro día libre a cambio: el trabajo y 100 % más | +100,00, además del sueldo | +96,77, además del sueldo | |

16. ¿Las tardanzas se descuentan solo por los minutos no trabajados (caso E1)? → RF-REM-16
17. Por una falta injustificada, ¿qué parte del descanso semanal se descuenta? ☐ 1/30 del valor del día (E3) ☐ 1/6 del valor del día (E4) ☐ Nada ☐ Otro: ____ → RF-REM-16
18. ¿Una falta con permiso sin goce también descuenta parte del descanso semanal? → RF-REM-16
19. ¿El valor de la hora extra usa el mismo divisor que las faltas, o siempre 30? → RF-REM-15
20. ¿Cómo se calcula la hora de quien trabaja 5 días por semana o tiene días de distinta duración? → RF-REM-16
21. Para quien gana fijo más comisión, ¿las comisiones entran en el valor de la hora extra y del feriado? → RF-REM-16
22. Para quien gana solo comisión, ¿cómo se pagan las horas extra y los feriados trabajados? → RF-REM-16
23. A quien gana solo comisión, ¿se le descuenta algo por faltas o tardanzas? → RF-REM-16
24. ¿Qué datos debe tener el registro de asistencia? → RF-ASI-10
25. ¿Quiénes no están obligados a marcar asistencia? → RF-ASI-10
26. ¿Qué debe decir la autorización firmada de un adelanto de sueldo? → RF-REM-17
27. ¿Hay un tope para lo que se descuenta cada mes por adelantos de sueldo? → RF-REM-17
28. Si la persona deja la empresa con un adelanto pendiente, ¿cómo se cobra el saldo? → RF-REM-17
29. ¿Se puede descontar un faltante de caja y con qué condiciones? → nuevo

## F. Cierre
30. ¿Qué datos necesita el software de planillas en la exportación de este sistema (por ejemplo, el historial de comisiones para calcular gratificaciones, CTS o vacaciones)? → RF-REM-08, ADR-011
31. ¿Hay alguna otra regla legal sobre sueldos o comisiones que el sistema deba respetar? → nuevo
32. ¿Algo más que debamos saber? → nuevo

---
**Para el analista (no se entrega):** cada pregunta cita con `→` el requisito o la regla que cubre. Las respuestas van a `hallazgos.md`; las de la sección E también a `docs/levantamiento/03-asistencia-adelantos/`, donde RF-ASI y RF-REM-15 a 18 son IDs provisionales. Lo aceptado pasa a `docs/01` (RN-16..19, RF-REM-08, RF-REM-09, RNF-18), a `docs/02` §6.4 y a las tablas de ejemplo de las pruebas del motor. Revise antes de entregar: una idea por pregunta, sin sugerir la respuesta, opción "otro" o "revisar juntos", sin datos personales.
