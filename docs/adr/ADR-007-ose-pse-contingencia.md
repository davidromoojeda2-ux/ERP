# ADR-007 Proveedor de comprobantes electrónicos (OSE/PSE) y estrategia de contingencia

| Campo | Valor |
|---|---|
| Estado | **Pendiente**: se decide en el Sprint 7 con el contador y gerencia. Este documento fija el problema, los criterios y lo que el diseño ya garantiza mientras tanto |
| Fecha | 2026-12-04 |
| Requisitos | RF-POS-08, RF-POS-09, RF-OFF-04, RN-07, RN-08, RNF-05, RNF-06; `docs/02` §4.5 y §10 |
| Relacionados | ADR-005 (operaciones sin conexión y bloques de numeración), ADR-015 (envío desde la nube) |

## Contexto
Cada venta emite una boleta o una factura electrónica, y cada devolución su nota de crédito (RF-POS-08, RF-POS-09, RN-07). Durante un corte de internet la sucursal sigue vendiendo hasta 72 h y emite comprobantes de contingencia con numeración de un bloque exclusivo del dispositivo, que se envían después (RF-OFF-04, RN-08). El servidor envía con outbox y reintentos (Resilience4j) y avisa los rechazos (`InvoiceRejected`).

Lo que depende del proveedor y todavía no está cerrado:
- Si admite **firma en el cliente** (la app firma el comprobante sin conexión) o si el comprobante de contingencia se genera en la app y se firma y envía al reconectar (`docs/02` §4.5).
- Plazos y formato vigentes para comprobantes emitidos en contingencia y para los resúmenes de boletas. **Los valida el contador con la norma vigente de SUNAT**; este ADR no los fija.

Si no se decide a tiempo, el Sprint 10 (comprobantes) no puede integrarse y la contingencia del Sprint 12 queda sin formato definitivo.

## Opciones
| Opción | A favor | En contra | Costo / riesgo |
|---|---|---|---|
| Contratar un PSE que genere, firme y envíe los comprobantes por cuenta de TechStore, por API | Menos lógica tributaria propia; el proveedor sigue los cambios de formato | Dependencia fuerte del proveedor; la contingencia depende de lo que su API permita | Costo por comprobante o plan mensual; riesgo de bloqueo comercial |
| Generar y firmar en el backend propio (certificado digital de TechStore) y enviar a una OSE para su validación | Control del XML y de la firma; cambiar de OSE es más fácil | Más lógica tributaria propia (UBL, firma, catálogos); hay que custodiar el certificado | Más desarrollo en `invoicing`; secreto crítico que rotar |
| Proveedor que cubre ambos roles (emisión y validación) con API y ambiente beta | Integración única y ambiente de pruebas | Mismo riesgo de dependencia que el PSE | Similar al PSE |
| Portal de SUNAT (SEE-SOL), manual | Sin costo de proveedor | Manual, sin API; inviable para el volumen del POS | Descartada |

**Criterios para elegir en el Sprint 7** (se ponderan con el contador):
1. Contingencia: emisión diferida, series exclusivas por dispositivo y, si existe, firma en el cliente.
2. API REST documentada, ambiente beta y ejemplos para boleta, factura, nota de crédito y resumen diario.
3. Precio por comprobante o por plan, con el volumen previsto de 10 sucursales.
4. Disponibilidad comprometida, soporte en horario de tienda y tiempo de homologación.
5. Respuesta de rechazo con códigos que `invoicing` pueda mapear a `InvoiceRejected`.

## Decisión
**Pendiente.** Hasta el Sprint 7 el diseño mantiene, sin importar el proveedor:
- `invoicing` con **Adapter + Strategy por proveedor**: el resto del sistema no conoce al proveedor.
- Envío asíncrono con outbox y reintentos; la venta no espera a la OSE.
- **Bloques de numeración de contingencia** por dispositivo (RN-08), con pedido de bloque nuevo al bajar del 25 %.
- Un mock de OSE/PSE en `tools/mocks/` (Sprints 8–10) con respuestas de aceptación y rechazo.

## Consecuencias
- Más fácil: elegir o cambiar de proveedor sin tocar ventas ni la app; probar la emisión contra el mock antes del contrato.
- Más difícil: el formato final del comprobante de contingencia en la app espera a esta decisión.
- Vigilar: que la elección llegue en el Sprint 7, a tiempo para probar contra el ambiente beta del proveedor desde el Sprint 8 (`docs/03` §3.2); cambios normativos de SUNAT.
- Al decidir: actualizar este ADR a "Propuesta" o "Aceptada", `docs/02` §4.5 y §10, y la tabla de §12.
