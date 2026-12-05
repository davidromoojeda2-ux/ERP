# ADR-010 Estado de la garantía calculado al leer y materializado a diario

| Campo | Valor |
|---|---|
| Estado | Propuesta. La valida la persona responsable del proyecto antes del Sprint 11 (garantías) |
| Fecha | 2026-12-04 |
| Requisitos | RF-WAR-01..11, RF-OFF-10, RN-03, RN-04, RN-05, RNF-01, RNF-18; `docs/02` §5 |
| Relacionados | ADR-001 (`warranty` escucha eventos), ADR-005 (garantías en la caché de la app) |

## Contexto
Cada unidad vendida, recibida de un proveedor o reparada tiene una garantía con fecha de inicio, duración y extensiones (`docs/02` §5.1). Su estado (`VIGENTE`, `POR_VENCER`, `VENCIDA`, `EN_RECLAMO`, `ANULADA`) cambia solo con el paso de los días, sin que ocurra ningún evento. Se usa de dos formas:
- **Consulta puntual** por serie, IMEI o comprobante, en el POS y en la web: debe ser siempre correcta (RF-WAR-04) y responder con p95 < 300 ms (RNF-01).
- **Listados, alertas diarias y paneles** sobre miles de garantías (RF-WAR-10, RF-WAR-11): necesitan filtrar y contar por estado.

Si el estado solo se guarda, se desactualiza al pasar la medianoche. Si solo se calcula, los listados y paneles recalculan miles de filas en cada consulta.

## Opciones
| Opción | A favor | En contra | Costo / riesgo |
|---|---|---|---|
| Estado guardado y actualizado solo por eventos y jobs | Consultas simples | Entre una corrida del job y la siguiente, la consulta puntual puede mostrar un estado viejo | Riesgo de decirle al cliente que su garantía sigue vigente cuando venció |
| Estado calculado siempre al leer | Siempre correcto | Filtrar y contar por estado en listados y paneles obliga a calcular sobre todas las filas | Rendimiento de paneles y alertas |
| **Calculado al leer + materializado a diario** | La consulta puntual siempre es correcta; listados, alertas y paneles filtran por una columna indexada | Dos caminos que deben dar el mismo resultado | Bajo, con una sola función de cálculo compartida y pruebas |

## Decisión
Se propone:
- **Una sola función de dominio** calcula el estado con `ends_on = starts_on + months(store_months) + extension_days`, los días restantes en `America/Lima` y el orden de `docs/02` §5.2 (`ANULADA`, `EN_RECLAMO`, `VENCIDA`, `POR_VENCER`, `VIGENTE`).
- **La consulta puntual** (POS, web y caché de la app) calcula el estado al leer con esa función.
- **Un job diario a las 02:00 (America/Lima)** guarda el estado calculado en `warranty.warranty.status` y genera las alertas internas y de cliente. Corre con bloqueo distribuido porque el backend tiene 2 réplicas.
- Los eventos que cambian el estado de inmediato (reclamo abierto o cerrado, devolución, reemplazo de unidad) actualizan también la columna materializada en el momento.
- La política aplicada se guarda como copia (`policy_snapshot`): un cambio de política no altera garantías ya emitidas (RF-WAR-02).

## Consecuencias
- Más fácil: responder al cliente siempre con el estado correcto; paneles y alertas rápidos.
- Más difícil: mantener una sola función de cálculo usada por ambos caminos; los listados pueden mostrar el paso de `VIGENTE` a `POR_VENCER` con hasta un día de atraso, lo que se acepta porque el umbral se mide en días.
- Vigilar: que el job haya corrido cada día (alerta si falla); diferencias entre lo calculado y lo materializado (prueba que compara ambos sobre datos semilla).
- Revisar al cierre del Sprint 11.
