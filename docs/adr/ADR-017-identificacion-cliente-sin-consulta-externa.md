# ADR-017 Identificación del cliente sin consulta externa: validación local del formato e ingreso manual, más lectura del DNI físico con la cámara de la tablet

| Campo | Valor |
|---|---|
| Estado | Aceptada el 2026-12-05 por la persona responsable del proyecto. La lectura con cámara se confirma con la prueba de DNI reales descrita en "Consecuencias", antes de la historia de RF-POS-01 |
| Fecha | 2026-12-05 |
| Requisitos | RF-POS-01, RF-WAR-04, RNF-05, RNF-11 |
| Relacionados | ADR-003 (app Kotlin), ADR-005 (offline-first), ADR-007 (el OSE/PSE valida el RUC del adquirente al emitir); `docs/02` §10 |

## Contexto
RF-POS-01 pedía registrar clientes con DNI, RUC o carné de extranjería (CE), con validación de formato y una "consulta opcional a servicio externo de padrón". El diseño dejaba el proveedor de esa consulta por definir (`docs/02` §10).

Qué datos exige la norma y qué limita la solución:
- **SUNAT.** La boleta exige nombre y DNI del adquirente solo cuando el importe pasa de S/ 700 (Reglamento de Comprobantes de Pago). La factura exige el RUC. La consulta es una comodidad (autocompletar y evitar errores de tipeo), no una obligación.
- **RENIEC.** No ofrece una API pública. Sus servicios de validación de identidad son solo para entidades con convenio, con trámite formal y costo por consulta.
- **Proveedores privados.** Las APIs privadas de consulta de DNI son intermediarios sin afiliación con RENIEC, y al menos uno declara que obtiene los datos con scraping. Usarlas implica enviar el documento de cada cliente a un tercero (Ley 29733).
- **Sin conexión.** La app es offline-first y vende hasta 72 h sin conexión (RNF-05, ADR-005). Una consulta en línea no sirve en ese escenario.

## Opciones
Precios y cuotas leídos en las páginas de cada proveedor el 2026-12-05 (sin IGV); sus términos de uso no se revisaron.

| Opción | A favor | En contra | Costo / riesgo |
|---|---|---|---|
| **1. Sin consulta: validar el formato y escribir los datos a mano** | Funciona sin conexión; ningún tercero recibe datos; el RUC se valida con su dígito verificador (módulo 11) | Nombres mal escritos si el vendedor se equivoca | Sin costo; riesgo bajo |
| 2. Padrón reducido del RUC de SUNAT importado al servidor | Fuente oficial, descarga pública y diaria; incluye el RUC 10 de personas con negocio | No cubre el DNI de quien no tiene RUC; requiere una importación diaria de millones de registros | Sin costo de licencia; esfuerzo de operación |
| 3. Consulta incluida en el plan del OSE/PSE | Un solo contrato y un tercero que ya recibe los comprobantes | Depende del proveedor elegido en el Sprint 7 (ADR-007) | Incierto hasta el Sprint 7 |
| 4. API privada de consulta de DNI y RUC (APIsPERU, Decolecta, endpoint.pe, Factiliza, ApiInti, PerúAPI, JSON.pe y otros) | Autocompleta nombres y apellidos con el número; planes gratuitos de 50 a 1 000 consultas al mes y pagados desde S/ 15 al mes | Fuente no oficial; un tercero más con datos personales (Ley 29733); sin soporte ni garantía en los planes gratuitos; servicios que cambian (apis.net.pe migró a Decolecta); no funciona sin conexión | Costo bajo; riesgo legal y de continuidad medio |
| 5. Convenio con RENIEC | Fuente oficial | Pensado para bancos, notarías y financieras; trámite largo y costo por consulta | Desproporcionado para una tienda |
| **6. Leer el DNI físico con la cámara de la tablet** | Funciona sin conexión; sin terceros; los datos salen del documento con el cliente presente; los dígitos de control de la zona de lectura mecánica detectan lecturas erróneas | Más trabajo en la app; hay que confirmar qué trae cada versión del documento | Esfuerzo de desarrollo medio; riesgo bajo |

## Decisión
Se eligen las opciones 1 y 6. No hay consulta a servicios externos de padrón: el adaptador "Consulta DNI/RUC" sale del diseño.

- **Ingreso manual con validación local, en la app y en la web.**
  - DNI de 8 dígitos.
  - RUC de 11 dígitos con dígito verificador (módulo 11).
  - CE con el formato que fije la historia.
  - El vendedor escribe nombres y apellidos o la razón social y los coteja con el documento físico.
- **Lectura del DNI con la cámara, solo en la app.**
  - OCR en el propio dispositivo (sin conexión, sin enviar la imagen a ningún servicio) de la zona de lectura mecánica (MRZ, norma OACI 9303).
  - Se obtienen el número, los apellidos y los nombres, y se validan con los dígitos de control de la MRZ.
  - Si la MRZ no se puede leer, el código de barras lineal del DNI (Code39) solo aporta el número y los nombres se escriben a mano.
  - El formulario queda prellenado y el vendedor lo confirma. Siempre se puede pasar al ingreso manual.
- **Privacidad (Ley 29733).**
  - La imagen se procesa en memoria y no se guarda, ni en el dispositivo ni en el servidor.
  - Solo se conservan el tipo y número de documento y el nombre.
  - El código de barras bidimensional PDF417 del reverso, que según la información disponible contiene datos de la huella dactilar, no se decodifica.

## Consecuencias
- **Más fácil:**
  - Registrar clientes sin conexión.
  - No hay contratos, cuotas ni dependencia de proveedores de consulta.
  - Ningún documento de cliente sale a terceros por este motivo.
- **Más difícil:**
  - La app suma la captura con cámara (permiso de cámara, OCR en el dispositivo y análisis de la MRZ) y sus pruebas.
  - Los errores de tipeo en nombres dependen del cotejo del vendedor.
- **Prueba previa a la historia de RF-POS-01 (Sprint 9):**
  - Leer al menos 20 DNI reales (azul y electrónico) en la tablet más lenta de la tienda.
  - Confirmar en qué cara está la MRZ de cada versión, la tasa de lectura y el tiempo por captura.
  - Revisar si el CE y el pasaporte se pueden leer igual.
  - Si la tasa de lectura no es aceptable, la cámara queda como mejora posterior y la historia sale solo con el ingreso manual.
- **Vigilar:** los rechazos de facturas por RUC inexistente o dado de baja que reporte el OSE/PSE (ADR-007). Si son frecuentes, se agrega la opción 2 (padrón reducido de SUNAT) como adaptador, sin cambiar el resto.
- **Revisar** al cierre del Sprint 9, o antes si el negocio pide autocompletar nombres a partir del número.
