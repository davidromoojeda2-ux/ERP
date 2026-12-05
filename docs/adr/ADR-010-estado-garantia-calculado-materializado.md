# ADR-010 Estado de la garantía calculado al leer y materializado a diario por un job en Java sobre PostgreSQL; garantías de solo lectura, sin avisos ni alertas

| Campo | Valor |
|---|---|
| Estado | Aceptada el 2026-12-05 por la persona responsable del proyecto: el job corre en Java, el trabajo masivo lo hace PostgreSQL y la funcionalidad de garantías es de lectura: se descartan los avisos al cliente y la alerta interna de RMA |
| Fecha | 2026-12-04 (aceptada el 2026-12-05) |
| Requisitos | RF-WAR-01..11, RF-OFF-10, RN-03, RN-04, RN-05, RNF-01, RNF-18; `docs/02` §5 |
| Relacionados | ADR-001 (`warranty` escucha eventos), ADR-005 (garantías en la caché de la app), ADR-009 (índices, vistas materializadas y límite de los procedimientos) |

## Contexto
Cada unidad vendida, recibida de un proveedor o reparada tiene una garantía con fecha de inicio, duración y extensiones (`docs/02` §5.1). Su estado (`VIGENTE`, `POR_VENCER`, `VENCIDA`, `EN_RECLAMO`, `ANULADA`) cambia solo con el paso de los días, sin que ocurra ningún evento. Se usa de dos formas:
- **Consulta puntual** por serie, IMEI o comprobante, en el POS y en la web: debe ser siempre correcta (RF-WAR-04) y responder con p95 < 300 ms (RNF-01).
- **Listados y paneles** sobre miles de garantías (RF-WAR-08, RF-WAR-10, RF-WAR-11): necesitan filtrar y contar por estado.

Si el estado solo se guarda, se desactualiza al pasar la medianoche. Si solo se calcula, los listados y paneles recalculan miles de filas en cada consulta.

La propuesta inicial dejaba dos huecos: la regla del estado se escribiría varias veces (Java, la app sin conexión y, según ADR-009, una función SQL), y el job de las 02:00 generaría avisos a clientes de madrugada. La persona responsable del proyecto pidió que el job corra en Java y que aproveche PostgreSQL, la base del proyecto, y después descartó los avisos de garantía al cliente y la alerta interna de RMA: la funcionalidad debe ser de lectura.

## Opciones
| Opción | A favor | En contra | Costo / riesgo |
|---|---|---|---|
| Estado guardado y actualizado solo por eventos y jobs | Consultas simples | Entre una corrida del job y la siguiente, la consulta puntual puede mostrar un estado viejo | Riesgo de decirle al cliente que su garantía sigue vigente cuando venció |
| Estado calculado siempre al leer | Siempre correcto | Filtrar y contar por estado en listados y paneles obliga a calcular sobre todas las filas | Rendimiento de paneles y alertas |
| Calculado al leer + materializado a diario con una función PL/pgSQL | Lote rápido | La regla (meses, extensiones, umbral) queda también en SQL; ADR-009 no deja que un procedimiento decida reglas de negocio | Dos implementaciones de la regla que pueden divergir |
| **Calculado al leer + materializado a diario: la regla en Java y fechas guardadas que PostgreSQL compara en lote** | La consulta puntual siempre es correcta; el job es un par de `UPDATE` por conjunto sobre columnas indexadas; la regla vive en un solo lugar | Las fechas guardadas deben recalcularse en cada cambio de la garantía | Bajo, con una sola función de dominio y casos de prueba compartidos |

## Decisión
Se decide la última opción:
- **Una sola regla, en el dominio Java.** Una función de dominio calcula `ends_on = starts_on + months(store_months) + extension_days` y `expiring_on = ends_on − expiring_threshold_days`, con el umbral tomado de la copia de la política (`policy_snapshot`; RN-05, 30 días por defecto). Las fechas se guardan en `warranty.warranty` al crear la garantía, al extenderla, al transferirla y al cerrar un reclamo. El estado sigue el orden de `docs/02` §5.2 (`ANULADA`, `EN_RECLAMO`, `VENCIDA`, `POR_VENCER`, `VIGENTE`) con "hoy" en `America/Lima`.
- **Consulta puntual.** POS y web calculan el estado al leer con esa función. La app sin conexión aplica la misma regla en Kotlin sobre las fechas de su caché. Java y Kotlin pasan los mismos casos de prueba compartidos (un archivo de casos con fecha de hoy, fechas, reclamos y estado esperado).
- **Job diario a las 02:00 (America/Lima), en Java.** Usa el planificador de Spring con bloqueo entre las 2 réplicas (ShedLock, con su tabla en `platform`). Calcula la fecha de hoy en Lima y la pasa a dos `UPDATE` por conjunto en PostgreSQL que solo comparan fechas ya guardadas, sin aritmética de meses ni umbrales:
  - `VIGENTE` o `POR_VENCER` → `VENCIDA` si `ends_on < hoy`;
  - `VIGENTE` → `POR_VENCER` si `expiring_on ≤ hoy`.

  Cada `UPDATE` usa un índice parcial (sobre `ends_on` y sobre `expiring_on`, solo para esos estados) y devuelve con `RETURNING` cuántas garantías cambiaron, solo para las métricas del job: no publica eventos ni alertas. Al terminar, refresca con `REFRESH … CONCURRENTLY` la vista materializada del panel de garantías (RF-WAR-11, ADR-009).
- **Se pone al día solo.** Como compara con `<` y `≤`, si un día el job no corre, la corrida siguiente hace los cambios pendientes; correrlo dos veces el mismo día no cambia nada.
- Los eventos que cambian el estado al momento (reclamo abierto o cerrado, devolución, reemplazo de unidad) actualizan el estado y las fechas en la misma transacción.
- La política aplicada se guarda como copia (`policy_snapshot`): un cambio de política no altera garantías ya emitidas (RF-WAR-02).
- **Solo lectura: sin avisos ni alertas.** Se descartan el 2026-12-05. El sistema no envía al cliente avisos de vencimiento ni ofertas de extensión: el cliente consulta su garantía en la tienda (CU-05) y, más adelante, en la web (RF-WAR-12). Tampoco genera la alerta interna de RMA: las garantías de proveedor por vencer se consultan en un listado de solo lectura con filtros (RF-WAR-08) y en el panel (RF-WAR-11). Si se quisieran avisos o alertas en el futuro, se especifican como historia nueva.

## Consecuencias
- Más fácil: responder siempre con el estado correcto; listados y paneles rápidos; nada que enviar ni que dé falsas alarmas; un job corto y fácil de probar; la regla en un solo lugar.
- Más difícil: toda operación que cambie la garantía debe recalcular `ends_on` y `expiring_on`; los listados pueden mostrar el paso de `VIGENTE` a `POR_VENCER` con hasta un día de atraso, lo que se acepta porque el umbral se mide en días; el RMA a tiempo depende de que alguien revise el listado de garantías de proveedor por vencer.
- Vigilar: que el job haya corrido cada día (alerta si falla); diferencias entre lo calculado y lo materializado (prueba que compara ambos sobre datos semilla); que el `EXPLAIN` de los dos `UPDATE` use los índices parciales.
- Revisar al cierre del Sprint 11.
