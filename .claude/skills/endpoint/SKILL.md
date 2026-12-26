---
name: endpoint
description: Diseña o implementa un endpoint REST de TechStore contrato primero - edita contracts/openapi, genera el controlador Spring desde el operationId, mapea errores a ProblemDetail, regenera los clientes Angular y Kotlin y agrega la prueba de contrato. Úsala al crear o cambiar cualquier operación HTTP (por ejemplo /endpoint createSellerVerification).
argument-hint: <operationId>
---

# /endpoint

Argumento: `operationId` (`$ARGUMENTS`).

## 1. Contrato (`contracts/openapi/`)
- Archivo según el canal: `admin-api.yaml` (web BFF, rutas `/api/**`), `mobile-api.yaml` (app, `/mobile/**`), `sync-api.yaml` (sincronización, `/sync/**`). El prefijo decide la cadena de seguridad (ADR-004, precisión 5).
- OpenAPI 3.1, nombres en inglés `camelCase`, rutas en plural y kebab-case (`/seller-verifications`).
- Escrituras que la app pueda reintentar exigen cabecera `Idempotency-Key` (UUID).
- Errores con `application/problem+json` y el esquema compartido `Problem` (`type`, `title`, `status`, `detail`, `code`). Documenta cada `code` posible por respuesta.
- Validación (RNF-29, `docs/02` §11.2): cada campo lleva sus reglas de forma en el esquema (`required`, `minimum`, `maximum`, `minLength`, `maxLength`, `pattern`, `enum`, `format`); son la fuente única del servidor y de los clientes generados. Toda escritura documenta `422` con el esquema `ValidationProblem` (`errors[]` con `field`, `code`, `message`); `400` solo si el cuerpo no se puede leer. Los casos de los validadores propios (RUC, DNI, IMEI) van en `contracts/examples/`.
- Montos como `string` decimal (`"3846.00"`) con `currency`; fechas ISO 8601 con zona.
- Paginación por cursor en listados (`?cursor=&limit=`), máximo 100.
- Agrega ejemplos en `contracts/examples/` (los usan los mocks Prism y las pruebas).
- Todo cambio sube `info.version` del YAML (ADR-019).
- Un cambio incompatible (quitar o renombrar campos, nuevos obligatorios) necesita versión nueva o aprobación del arquitecto.

## 2. Backend
- Controlador en `infrastructure/web` del módulo dueño, nunca en `channels` (`docs/02` §2.2), y sin lógica: valida el DTO generado con `@Valid`, arma el comando y llama al puerto de entrada.
- Cada operación lleva `@Calls` con el primer puerto de entrada que llama: el servidor revisa su permiso antes de leer la solicitud. El permiso se escribe solo en el puerto, y la ruta lleva solo la dirección, sin `consumes` ni `produces`.
- `@ControllerAdvice` común traduce excepciones de dominio a `ProblemDetail` con el `code` del contrato.
- Prueba de integración con datos inválidos enviados directo a la API, sin pasar por un cliente: espera `422` con el `field` correcto (RNF-29); los mismos datos, sin el permiso, dan `403`.
- Prueba de contrato: el controlador responde según el esquema (por ejemplo con `springdoc` + validación del YAML, o RestAssured con el validador OpenAPI).

## 3. Clientes
- La web y la app son repositorios aparte (ADR-019): con el contrato ya integrado en la base, copia el YAML sin editarlo a `web/contrato/` o `mobile/contrato/` y genera desde ahí.
- Angular: `pnpm copiar:contrato` y `pnpm generate:api` regeneran `web/libs/api-client`.
- Kotlin: `./gradlew :core:network:openApiGenerate` regenera el cliente Retrofit.
- No edites a mano el código generado.

## Criterios de terminado
- El YAML pasa el lint (Spectral) y los ejemplos validan contra el esquema.
- Mock Prism levanta con el contrato nuevo.
- El backend compila en el PR de la base; Angular y Kotlin, con los clientes regenerados, en el PR de su repositorio. La web y la app ya publicadas siguen funcionando con el backend nuevo.
