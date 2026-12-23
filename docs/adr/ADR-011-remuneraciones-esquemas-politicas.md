# ADR-011 Remuneraciones: esquemas fijo, porcentaje o mixto; políticas de comisión como datos versionados; devengos solo de inserción; planilla legal fuera del ERP

| Campo | Valor |
|---|---|
| Estado | **Aceptada** el 2026-12-05 por la persona responsable del proyecto. Las cuatro reglas legales (complemento a la RMV, prorrateo, redondeo y frecuencia) quedan como parámetros con valores supuestos hasta que **las valide el contador** con el cuestionario de `docs/levantamiento/01-remuneraciones-contador/`, antes del Sprint 7 |
| Fecha | 2026-12-04; aceptada el 2026-12-05 |
| Requisitos | RF-REM-01..14, RN-13..22, RNF-19, RNF-20; `docs/02` §6 |
| Relacionados | ADR-001 (`compensation` escucha eventos de `sales` y `service`), ADR-012 (solo devenga el vendedor autenticado), ADR-014 (permisos de remuneraciones), ADR-027 (el colaborador es de `workforce`; `compensation` lo consulta) |

## Contexto
Cada colaborador tiene un esquema de sueldo fijo, por porcentaje (comisión) o mixto, según las políticas del negocio, que se configuran en el ERP sin programar (`docs/01` §1.3). Necesidades:
- Comisiones exactas al céntimo y reproducibles: recalcular un periodo con los mismos datos da el mismo resultado, y cada importe se rastrea hasta la venta, la política y la versión (RNF-19).
- Devoluciones y anulaciones revierten la comisión en el periodo actual (RN-16).
- Sueldos y comisiones confidenciales; cada colaborador ve solo lo suyo (RNF-20).
- El vendedor ve lo que ganó en cada venta (RF-REM-11, RF-REM-14).
- La planilla legal (aportes, CTS, gratificaciones, PLAME) ya la lleva un software de planillas.

Si no se decide, las reglas de comisión terminan escritas en el código y cada cambio de política obliga a desplegar; o los importes se editan y dejan de ser reproducibles.

## Opciones
| Opción | A favor | En contra | Costo / riesgo |
|---|---|---|---|
| Reglas de comisión en el código | Simple al inicio | Cada cambio de política exige desplegar; sin historial de versiones | Alto: el negocio cambia sus políticas con frecuencia |
| Hoja de cálculo fuera del ERP | Flexible | Sin trazabilidad hasta la venta; datos sensibles en archivos sueltos; no hay aviso al vendedor | Incumple RNF-19, RNF-20 y RF-REM-14 |
| Calcular toda la planilla legal en el ERP | Todo en un sistema | Normativa laboral cambiante y ajena al núcleo; duplica el software de planillas | Alto: riesgo legal y mucho alcance |
| **Esquemas y políticas como datos versionados, devengos solo de inserción, liquidación exportada al software de planillas** | El negocio cambia políticas sin desplegar; cada importe es reproducible y rastreable; las reversiones son entradas nuevas; el alcance legal queda fuera | Hay que construir el editor de políticas, la vista previa y la liquidación | Medio |

## Decisión
Se adopta:
- **Esquemas** `FIJO`, `PORCENTAJE` o `MIXTO` con vigencia (`valid_from`, `valid_to`); un solo esquema vigente por colaborador y fecha (RN-13); no se aceptan fechas dentro de un periodo cerrado.
- **Políticas de comisión como datos** (`rules` en JSON: base, tasas por producto, marca y categoría, exclusiones, penalidad por descuento, tramos por meta, tope, devengo). Cada versión publicada es inmutable; editar crea la versión siguiente (RN-14).
- **Devengo al confirmar la venta**: una entrada por vendedor autenticado con su `share_pct` y la copia de la política usada; `SaleReturned` y `SaleVoided` crean entradas negativas en el periodo actual. Las entradas solo se insertan, nunca se editan. `ON_PAYMENT` espera el cobro de `finance`.
- **Liquidación del periodo** `ABIERTO` → `EN_REVISION` → `APROBADO` → `CERRADO`: fijo prorrateado por días, variable con tramos y tope, complemento a la RMV si corresponde (RN-18, RN-19) y ajustes manuales auditados. Al cerrar se exporta (CSV/Excel) al software de planillas.
- **Reglas legales como parámetros**: la RMV, los días del periodo para prorratear, el redondeo (por venta o por total, y su método) y la frecuencia y el corte del periodo son parámetros con valores supuestos (`docs/02` §6.4). El contador los valida con el cuestionario de `docs/levantamiento/01-remuneraciones-contador/`; lo que responda cambia la configuración y las tablas de ejemplo de las pruebas, no el código.
- **Fuera del ERP**: aportes, CTS, gratificaciones y PLAME.
- Montos de sueldo y comisión cifrados a nivel de aplicación; lectura solo con `payroll:*` y auditoría de cada lectura de la liquidación (`docs/02` §3.4).

## Consecuencias
- Más fácil: cambiar políticas sin desplegar; recalcular y explicar cualquier importe; avisar al vendedor lo que ganó en cada venta.
- Más difícil: el editor de políticas con vista previa sobre ventas reales; las pruebas de exactitud al céntimo; el cifrado de montos complica consultas y reportes.
- Vigilar: la validación del contador antes del Sprint 7, porque el motor se construye con pruebas desde ese sprint con tablas de ejemplo validadas (`docs/03` §3.2), y su confirmación final antes del Sprint 13; la carga de los Sprints 9, 13 y 14 (`docs/01` §7.2: el cálculo y la liquidación pueden pasar al Sprint 15 si están listos antes del cierre de julio de 2027).
- Revisar al cierre del Sprint 13 y tras la primera liquidación real (julio de 2027).
