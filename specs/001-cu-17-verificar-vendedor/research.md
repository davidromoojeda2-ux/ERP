# Research: Autenticar al vendedor en cada venta (CU-17)

Fase 0 de `/speckit-plan`. Cada punto: decisión, por qué y alternativas. Base: `docs/02-diseno-sistema.md` §3.1–3.3 y §4, ADR-005, ADR-012 y ADR-014.

## R1. Dónde se verifica el PIN en línea
- **Decisión:** en el servidor (`identity`). La app envía el PIN dentro de TLS con certificado fijado; el servidor lo compara con el hash Argon2id y no lo registra en ningún lado.
- **Por qué:** el bloqueo, la revocación y la elegibilidad (activo, sucursal, permiso `sale:attribute`) se deciden en un solo lugar y con datos al día; la spec pide "en línea contra el servidor" (CU-17 paso 4).
- **Alternativas:** verificar siempre en el dispositivo y enviar solo la constancia (más rápido, pero con datos posiblemente viejos y bloqueo solo local); prueba de conocimiento cero tipo SRP/OPAQUE (más segura frente a un servidor comprometido, pero compleja y sin beneficio claro aquí porque el servidor ya guarda el hash).

## R2. Hash del PIN y parámetros
- **Decisión:** Argon2id en formato PHC (`$argon2id$v=19$m=19456,t=2,p=1$<sal>$<hash>`), sal de 16 bytes por vendedor. Servidor: `Argon2PasswordEncoder` de Spring Security (Bouncy Castle). App: `argon2kt` (implementación nativa) para verificar sin conexión.
- **Por qué:** parámetros mínimos recomendados por OWASP para Argon2id; el formato PHC lleva los parámetros, así la app verifica el mismo hash sin acordarlos aparte. La implementación nativa en Android mantiene la verificación local por debajo de 500 ms (RNF-21); se medirá en el dispositivo de referencia más lento.
- **Alternativas:** bcrypt o PBKDF2 (menos resistentes a GPU); Argon2 en Java puro en Android (más lento, arriesga los 500 ms).

## R3. Riesgo del verificador guardado en la caja
- **Decisión:** la caja guarda los hashes PHC de los vendedores de su sucursal cifrados dos veces: SQLCipher para la base y, además, cada hash cifrado con una clave AES de Android Keystore no exportable (respaldada por hardware cuando exista). Se rotan en cada sincronización y se borran al cesar o reasignar al vendedor (FR-012) o al revocar el dispositivo.
- **Por qué:** un PIN de 6 dígitos tiene 10⁶ combinaciones; si alguien copia la base fuera del equipo podría probarlas todas. Con la segunda capa, el hash no sirve fuera del dispositivo. Riesgo residual: un equipo con root puede usar el Keystore; se mitiga con Play Integrity, revocación remota y la ventana máxima de 72 h.
- **Alternativas:** solo SQLCipher (la clave de SQLCipher también vive en el equipo, protección más débil); no verificar sin conexión (incumple US5).
- **Límite global entre cajas:** decidido el 2026-12-05 por la persona responsable del proyecto (ADR-012) y agregado primero a la spec (FR-015). Ver R7.

## R4. Huella del carrito (`saleDraftHash`)
- **Decisión:** SHA-256 en base64url sobre JSON canónico RFC 8785 (JCS) con: `cartId`, `deviceId`, moneda, y por línea `productId`, `unitId` (si es serializado), cantidad, precio unitario, descuento; más el total. App y servidor calculan la huella con la misma librería JVM de JCS y un vector de prueba compartido en `contracts/`.
- **Por qué:** cualquier cambio de ítem, cantidad, precio o descuento cambia la huella (CU-17-E12); el servidor la recalcula desde `POST /sales` y no confía en la que envía la app.
- **Alternativas:** hash de una serialización propia (frágil entre Kotlin y Java); comparar el carrito campo por campo en el servidor (más código y más errores).

## R5. Uso único y caducidad en línea
- **Decisión:** `identity.seller_verification` con `expires_at = verified_at + 5 min` y `used_by_sale_id`. `sales` llama a `SellerVerificationApi.consume(...)` dentro de la misma transacción de `ConfirmSale`. Esa llamada hace un `UPDATE ... WHERE id = ? AND used_by_sale_id IS NULL AND expires_at > now() AND device_id = ? AND sale_draft_hash = ?` y exige una fila por vendedor. Si falta alguna, todo se revierte y se responde `422 SELLER_VERIFICATION_REQUIRED`.
- **Por qué:** atómico, sin carreras entre dos confirmaciones, y no se necesita un bloqueo distribuido. Cubre E5 y E12 a E15; E32 funciona porque cada caja tiene su propia verificación.
- **Alternativas:** token firmado sin estado (no garantiza el uso único sin una lista de usados); consumir la verificación por evento después de confirmar (deja una ventana para reusarla).

## R6. Constancia firmada sin conexión
- **Decisión:** el dispositivo firma la constancia `{ attestationId (UUIDv7), userId, method, verifiedAt, saleDraftHash, deviceId }` con ECDSA P-256 / SHA-256 usando la clave de registro del dispositivo en Android Keystore (StrongBox si existe). Al sincronizar, el servidor verifica la firma con la clave pública registrada (RF-SEC-07) y exige `attestationId` único: restricción única en `seller_verification` con `offline = true`.
- **Por qué:** P-256 está en Keystore desde las versiones mínimas soportadas (Android 10); Ed25519 solo desde Android 13. Se reutiliza la clave y el registro de dispositivos que ya existen.
- **Alternativas:** HMAC con un secreto compartido (si se filtra el secreto, cualquiera puede falsificar constancias); Ed25519 (no está disponible en todos los equipos).

## R7. Bloqueo por vendedor y caja, y límite global
- **Decisión (por caja):** nueva tabla `identity.seller_lockout (user_id, device_id, failed_attempts, locked_at?)`; la columna `failed_attempts` de `seller_credential` se retira del diseño. En línea, el servidor cuenta y bloquea. Sin conexión, la app cuenta en Room y sube cada intento como operación `SELLER_PIN_ATTEMPT`; el servidor los registra en auditoría y aplica el bloqueo si corresponde (E24). Desbloqueo: `POST /seller-lockouts/{userId}/devices/{deviceId}:unlock` con una autorización de supervisor (CU-09) o automáticamente tras un inicio de sesión completo del vendedor en ese dispositivo.
- **Decisión (global, FR-015, 2026-12-05):** cada fallo, en línea o sincronizado, se guarda en `identity.seller_pin_failure (user_id, device_id, failed_at, offline)`. Cuentan los de las últimas 24 h posteriores al último desbloqueo global; al octavo se fija `seller_credential.global_locked_at` y se publica `SellerLocked` con `scope = GLOBAL` (E35). Un acierto reinicia el contador de la caja, pero no borra filas. `unlockSeller` no lo levanta (`409 SELLER_GLOBALLY_LOCKED`, E36); lo levanta `UnlockSellerOnFullLogin` con el inicio de sesión completo del vendedor en cualquier dispositivo. Las cajas lo reciben en el pull de `branch_sellers` (`globallyLocked`) y por push; la revalidación de una constancia con `verifiedAt` posterior al bloqueo la manda a la bandeja de conflictos (E37).
- **Por qué:** con solo el bloqueo por caja, en una tienda con 10 cajas se pueden probar 50 PIN antes de bloquear en todas. Con 8 fallos en 24 h entre todas, la probabilidad de adivinar un PIN de 6 dígitos es de 8 en un millón por día y vendedor, y el vendedor se entera porque queda bloqueado.
- **Alternativas:** solo por caja (el riesgo crece con el número de cajas); que un acierto reinicie también el global (el vendedor acierta muchas veces al día y el límite casi no actuaría); que un supervisor pueda levantarlo (un supervisor de acuerdo con quien prueba podría reabrir los intentos); contar en una ventana fija por día calendario (permite 16 intentos seguidos alrededor de la medianoche).

## R8. Biometría en el teléfono del propio vendedor (US6)
- **Decisión:** si el dispositivo está registrado con `assigned_user_id` igual al vendedor, la app crea una clave EC P-256 en Keystore con `setUserAuthenticationRequired(true)` y BIOMETRIC_STRONG. Registra la clave pública con `POST /seller-biometric-keys` después de un inicio de sesión completo. Para autenticarse, `BiometricPrompt` con `CryptoObject` firma `saleDraftHash + nonce` del servidor, y el servidor verifica la firma. En una caja compartida la opción no se muestra (E26).
- **Por qué:** el sistema nunca ve la huella ni el rostro (supuesto 5); la firma demuestra presencia y queda ligada al carrito.
- **Alternativas:** aceptar el "ok" de `BiometricPrompt` sin firma criptográfica (falsificable en un equipo con root).

## R9. Lista "¿Quién vendió?"
- **Decisión:** la app la lee de Room (offline primero). La llena un recurso del pull de sincronización `branch_sellers` con `userId`, `displayName`, `badgeQrId`, `hasPin`, `canAttribute`, `pinVerifier` (cifrado, R3), `activeShift` y `rowVersion`. Solo incluye a vendedores activos de la sucursal con `sale:attribute` (FR-002, E28).
- **Por qué:** misma fuente en línea y sin conexión; un cambio de perfil llega en la siguiente sincronización (supuesto 8).

## R10. Elegibilidad sin revelar el PIN
- **Decisión:** el servidor valida la elegibilidad (activo, sucursal del dispositivo, `sale:attribute`) **antes** de comparar el PIN. Si no es elegible, responde `403 SELLER_NOT_ELIGIBLE`, no compara el PIN y no cuenta el intento (FR-013).
- **Por qué:** así la respuesta no permite saber si el PIN era correcto.

## R11. Conflicto de atribución y comisión
- **Decisión:** si la revalidación sin conexión falla, `sync` pide a `sales` (por su puerto público `OfflineSaleApi`) que aplique la venta con `attribution_status = EN_CONFLICTO` en `sales.sale_seller`, y crea en su propio esquema un conflicto `SELLER_ATTRIBUTION` para la bandeja (la pantalla es de CU-12). Del mismo modo, los intentos y desbloqueos sin conexión pasan por `SellerLockoutApi` de `identity`: `sync` nunca escribe tablas de otro módulo. `SaleConfirmed` lleva `attributionStatus` por vendedor; `compensation` (Sprint 13) no devenga mientras esté `EN_CONFLICTO`.
- **Por qué:** la venta no se pierde (el cliente ya pagó) y nadie cobra comisión sin una autenticación válida (FR-011, SC-001).

## R12. Eventos y avisos
- **Decisión:** `SellerVerified` y `SellerVerificationFailed` (a `audit`), `SellerLocked` con su alcance `DEVICE` o `GLOBAL` (a `audit` y a `notifications`: push FCM a los supervisores de la sucursal, FR-014, y, si es global, a las cajas de sus sucursales), `SellerUnlocked` (a `audit`). La tabla §2.3 de `docs/02` (v1.3) ya los recoge. El desbloqueo propio (de ese dispositivo y el global, E11 y E36) escucha `DeviceSessionStarted`, que `identity` publica al aceptar la sesión de un dispositivo tras un inicio de sesión completo.
- **Por qué:** separar el bloqueo del intento evita avisar al supervisor por cada error.

## R13. Medición de RNF-21 / SC-002
- **Decisión:** latencia del sistema medida desde que se envía el PIN hasta que se muestra "verificado": en línea ≤ 800 ms p95 en el servidor de staging; sin conexión ≤ 500 ms en el dispositivo de referencia; biometría ≤ 2 s. El total de 4 s con PIN incluye la interacción humana y se mide en la prueba de usabilidad del piloto (RNF-12).

## R14. Encaje en el calendario
- **Decisión:** las historias US1 a US4 y US6 (en línea) van en el Sprint 9, con el POS. US5 (sin conexión) va en el Sprint 12, junto con la contingencia (RF-OFF, CU-02), como fija `docs/01` v1.5 en RF-SEC-13 y en el calendario: la revalidación necesita la cola, el pull incremental y la bandeja de conflictos de ese sprint.
- **Alternativa descartada:** adelantar al Sprint 9 un mínimo de `sync` solo para CU-17; duplicaría trabajo del Sprint 12 y cargaría más un sprint que ya crece (nota de carga de remuneraciones en `docs/01` §7.2).
