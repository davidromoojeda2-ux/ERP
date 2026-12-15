# ADR-022 Archivos en Backblaze B2, con SeaweedFS en desarrollo, en lugar de MinIO

| Campo | Valor |
|---|---|
| Estado | **Aceptada** el 2026-12-15 por la persona responsable del proyecto |
| Fecha | 2026-12-15 |
| Requisitos | RNF-07, RNF-08, RNF-10, RNF-11, RF-CAT-02 |
| Relacionados | ADR-015 (despliegue y respaldos en Backblaze B2) |

## Contexto
El diseño guardaba en MinIO las fotos, las evidencias de pago y la auditoría. Su repositorio está archivado y declara que ya no se mantiene ([github.com/minio/minio](https://github.com/minio/minio), consultado el 2026-12-15). Todavía no se instaló. Se necesita antes del catálogo (spec 004).

## Opciones
| Opción | A favor | En contra | Costo / riesgo |
|---|---|---|---|
| Seguir con MinIO | Ninguna ventaja nueva | Sin correcciones de seguridad | Alto |
| SeaweedFS propio en producción | Apache 2.0, con mantenimiento activo; los datos quedan en nuestros servidores | Otro servicio con disco, réplica y respaldo que cuidar | Medio |
| **Backblaze B2** | Ningún servidor que operar; compatible con S3; permite bloquear objetos; ya se eligió para los respaldos | Depende de internet y de un tercero; costo por uso | Bajo |

## Decisión
- **Staging y producción:** Backblaze B2, en buckets privados y separados de los respaldos: `fotos`, `evidencias` y `auditoria` (este con bloqueo de objetos).
- **Desarrollo y pruebas:** SeaweedFS en un contenedor, con versión fija, cuando llegue el catálogo.
- El código habla S3 detrás de un puerto (`PhotoStorage` y equivalentes). Cambiar de proveedor es cambiar la configuración.
- El navegador nunca entra al bucket: el servidor entrega cada archivo tras revisar el permiso.

## Consecuencias
- Más fácil: un servicio menos en el VPS.
- Más difícil: sin acceso a B2 no se ven ni suben fotos; vender no depende de ellas.
- **Antes de guardar datos personales reales** (evidencias de pago, conversaciones, auditoría): elegir la región del bucket, informar la transferencia de datos fuera del Perú (Ley 29733, RNF-11) y fijar el presupuesto mensual. Las pruebas usan solo datos ficticios.
- **Por probar antes del catálogo:** que las operaciones S3 usadas, incluido el bloqueo de objetos, respondan igual en SeaweedFS y en B2.
