# ADR-007 Comprobantes electrónicos firmados en el backend con certificado propio y enviados a una OSE, con un modelo genérico hasta elegirla

| Campo | Valor |
|---|---|
| Estado | **Aceptada** el 2026-12-05 por la persona responsable del proyecto: firma en el backend con el certificado digital de TechStore y envío a una OSE. La OSE todavía no se elige; su integración espera los tres requisitos de "Requisitos para integrar la OSE" |
| Fecha | 2026-12-04; decisión del 2026-12-05 |
| Requisitos | RF-POS-08, RF-POS-09, RF-OFF-04, RN-07, RN-08, RNF-05, RNF-06; `docs/02` §3.4, §4.5 y §10 |
| Relacionados | ADR-005 (operaciones sin conexión y bloques de numeración), ADR-015 (envío desde la nube), ADR-017 (la OSE valida el RUC del adquirente) |

## Contexto
Cada venta emite una boleta o una factura electrónica, y cada devolución su nota de crédito (RF-POS-08, RF-POS-09, RN-07). Durante un corte de internet la sucursal sigue vendiendo hasta 72 h y emite comprobantes de contingencia con numeración de un bloque exclusivo del dispositivo, que se envían después (RF-OFF-04, RN-08). El servidor envía con outbox y reintentos (Resilience4j) y avisa los rechazos (`InvoiceRejected`).

TechStore todavía no tiene proveedor de comprobantes electrónicos (2026-12-05). Lo que aún no está cerrado:
- Qué OSE se contrata, con qué API y qué ambiente de pruebas.
- Plazos y formato vigentes para los comprobantes de contingencia, los resúmenes de boletas y las bajas. **Los valida el contador con la norma vigente de SUNAT**; este ADR no los fija.

Si el diseño esperara al proveedor, el Sprint 10 (comprobantes) no podría construirse y la contingencia del Sprint 12 quedaría sin formato.

## Opciones
**Quién genera y firma el comprobante**

| Opción | A favor | En contra | Costo / riesgo |
|---|---|---|---|
| Contratar un PSE que genere, firme y envíe los comprobantes por cuenta de TechStore, por API | Menos lógica tributaria propia; el proveedor sigue los cambios de formato | Dependencia fuerte del proveedor; la contingencia depende de lo que su API permita | Costo por comprobante o plan mensual; riesgo de bloqueo comercial |
| **Generar y firmar en el backend propio (certificado digital de TechStore) y enviar a una OSE para su validación** | Control del XML y de la firma; cambiar de OSE es más fácil; no hay proveedor previo que conservar | Más lógica tributaria propia (UBL, firma, catálogos); hay que custodiar el certificado | Más desarrollo en `invoicing`; secreto crítico que rotar |
| Proveedor que cubre ambos roles (emisión y validación) con API y ambiente de pruebas | Integración única y ambiente de pruebas | Mismo riesgo de dependencia que el PSE | Similar al PSE |
| Portal de SUNAT (SEE-SOL), manual | Sin costo de proveedor | Manual, sin API; inviable para el volumen del POS | Descartada |

**Dónde se firma la venta hecha sin conexión**

| Opción | A favor | En contra | Costo / riesgo |
|---|---|---|---|
| En la tablet, con el certificado de TechStore | Sin conexión sale un comprobante ya firmado | El certificado tendría que estar en cada tablet: una tablet robada o con malware lo expone, y rotarlo exige tocar todas | Riesgo alto sobre un secreto crítico |
| **En el backend, al reconectar** | El certificado nunca sale de la nube; una sola pieza firma y envía | La tablet entrega un comprobante de contingencia que se firma y envía después, dentro del plazo legal; su formato depende de la validación del contador | Riesgo bajo; depende de que la norma admita el envío diferido dentro del plazo |

## Decisión
Se adopta la **firma en el backend con el certificado propio de TechStore y el envío a una OSE**, también para lo vendido sin conexión. Como TechStore aún no tiene proveedor, gana el control del XML y de la firma, y cambiar de OSE solo cambia un adaptador. Hasta tener todos los requisitos, la emisión se construye sobre un **modelo genérico**.

### Modelo genérico (se construye en los Sprints 10 y 12)
- `invoicing` arma cada comprobante (boleta, factura, nota de crédito y, cuando correspondan, resúmenes y bajas) desde un modelo interno propio, independiente de la OSE: tipo, serie, correlativo, emisor, adquirente, líneas, totales con IGV incluido (`Money`) y moneda.
- Del modelo sale el XML UBL 2.1 que pide SUNAT, y `invoicing` lo firma con el certificado de TechStore. Ningún otro módulo firma ni ve el certificado.
- El envío pasa por un puerto `OseGateway` con un adaptador por OSE (Adapter + Strategy). La constancia de recepción (CDR) se traduce a aceptado, rechazado con su código (`InvoiceRejected`) o pendiente. Si la norma permitiera enviar directo a SUNAT, sería otro adaptador del mismo puerto.
- El envío es asíncrono con outbox y reintentos (Resilience4j): la venta no espera a la OSE.
- Lo que fija la norma y aún no está validado (plazos, catálogos, representación impresa y formato de contingencia) vive en configuración y en datos del módulo, no en el código del flujo, para ajustarlo cuando lo valide el contador.
- Mientras no haya OSE: un certificado de prueba autofirmado y un simulador de OSE en `contracts/mocks/`, con respuestas de aceptación, rechazo y caída.

### Contingencia sin conexión
- La tablet **no firma**. Emite el comprobante de contingencia con la numeración de su bloque exclusivo (RN-08) e imprime la representación que valide el contador.
- Al reconectar, la operación se sincroniza (ADR-005) e `invoicing` firma con el certificado de TechStore y envía a la OSE dentro del plazo legal.
- El dispositivo pide un bloque nuevo cuando le queda menos del 25 % de números.

### Custodia del certificado
- Vive solo en el backend, en el gestor de secretos (`docs/02` §3.4), y se carga en memoria al arrancar. Nunca va en el repositorio, en las imágenes, en las tablets ni en los registros.
- Una alerta avisa 30 días antes de su vencimiento; el cambio de certificado se hace sin cortar el servicio y queda en la auditoría.

### Requisitos para integrar la OSE
La integración real es una historia propia que empieza cuando estén los tres:
1. La OSE elegida y contratada, con API y ambiente de pruebas.
2. El certificado digital de TechStore emitido.
3. La validación del contador: plazos, resúmenes de boletas, bajas, representación impresa y formato de contingencia.

Debe quedar probada contra el ambiente de pruebas de la OSE **antes de la salida a producción del Sprint 14**: sin ella no hay comprobantes válidos y la salida se mueve.

**Criterios para elegir la OSE** (se ponderan con el contador):
1. Recibe comprobantes firmados por el emisor y admite el envío diferido de la contingencia dentro del plazo.
2. API REST documentada, ambiente de pruebas y ejemplos para boleta, factura, nota de crédito y resumen diario.
3. Precio por comprobante o por plan, con el volumen previsto de 10 sucursales.
4. Disponibilidad comprometida, soporte en horario de tienda y tiempo para pasar a producción.
5. Respuestas de rechazo con códigos que `invoicing` pueda mapear a `InvoiceRejected`.

## Consecuencias
- Más fácil: los Sprints 10 y 12 no esperan al proveedor; se construyen y prueban con el modelo genérico, el certificado de prueba y el simulador. Cambiar de OSE solo cambia un adaptador, y el certificado nunca sale de la nube.
- Más difícil: más lógica tributaria propia en `invoicing` (UBL 2.1, firma, catálogos), y hay que custodiar y rotar el certificado.
- Vigilar: que los tres requisitos lleguen a tiempo para integrar y probar antes del Sprint 14; los cambios normativos de SUNAT y las versiones de UBL y de los catálogos.
- Al elegir la OSE: registrarla en este ADR, en `docs/02` §10 y en la tabla de §12.
