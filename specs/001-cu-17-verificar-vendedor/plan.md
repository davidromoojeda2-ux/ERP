# Implementation Plan: Autenticar al vendedor en cada venta (CU-17)

**Branch**: `feat/cu-17-verificar-vendedor` | **Date**: 2026-12-03 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/001-cu-17-verificar-vendedor/spec.md` (aprobada el 2026-12-03)

## Summary

Antes de confirmar cada venta, cada vendedor atribuido se identifica (lista o fotocheck QR) y confirma con su PIN de 6 dígitos, o con biometría en su propio teléfono.
- **En línea:** el módulo `identity` valida la elegibilidad y el PIN (Argon2id) y emite una verificación de un solo uso ligada al vendedor, la caja y la huella del carrito (JCS + SHA-256), que caduca a los 5 minutos. `sales` la consume en la misma transacción de la venta.
- **Sin conexión:** la app verifica contra un hash cifrado con Keystore y adjunta a `SALE_CREATED` una constancia firmada (ECDSA P-256). El servidor la revalida al sincronizar; si falla, la venta se registra y la atribución va a la bandeja de conflictos sin comisión.
- **Bloqueo:** 5 fallos seguidos bloquean al vendedor en esa caja; 8 fallos en 24 h entre todas las cajas lo bloquean en todas y solo lo levanta su inicio de sesión completo (FR-015, ADR-012); se audita y se avisa al supervisor.

Decisiones en [research.md](research.md).

## Technical Context

**Language/Version**: Java 25 (LTS) con Maven en el backend (ADR-023); Kotlin 2.x en la app. Las versiones exactas las fija el esqueleto del Sprint 2.

**Primary Dependencies**: Spring Boot + Spring Modulith (eventos con outbox), Spring Security (`Argon2PasswordEncoder`, `PermissionEvaluator`), Lombok, librería JCS RFC 8785 para la JVM. App: Jetpack Compose, Hilt, Room + SQLCipher, WorkManager, AndroidX Biometric, Android Keystore, `argon2kt`, CameraX + ML Kit (fotocheck QR).

**Storage**: PostgreSQL (esquemas `identity`, `sales`, `sync`, `audit`; migraciones Flyway nuevas). Room + SQLCipher en la app.

**Testing**: JUnit 5, AssertJ, Testcontainers (PostgreSQL), Spring Modulith `ApplicationModuleTest` y `verify()`, ArchUnit, pruebas de contrato. App: JUnit, Turbine, MockWebServer, Room tests, Compose UI tests. Cada prueba lleva su ID `CU-17-E<n>` en el nombre.

**Target Platform**: servidor Linux con Docker (VPS); Android 10+ (biometría BIOMETRIC_STRONG cuando exista).

**Project Type**: aplicación móvil + API (monolito modular), más el contrato.

**Performance Goals**: verificación en línea ≤ 800 ms p95 en el servidor; sin conexión ≤ 500 ms en el dispositivo de referencia; biometría ≤ 2 s; paso completo ≤ 4 s con PIN, incluida la persona (RNF-21, SC-002, R13).

**Constraints**: offline primero (hasta 72 h); el PIN nunca en claro, ni en logs ni por voz; uso único y caducidad garantizados en el servidor; idempotencia en cada operación; ≤ 5 toques por venta además del PIN (SC-003).

**Scale/Scope**: 10 sucursales, 50 cajas, cientos de vendedores, miles de ventas al día; 1 pantalla nueva en la app ("¿Quién vendió?") con su hoja de PIN; sin pantallas web nuevas (la bandeja de conflictos es CU-12).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principio | Cumple | Cómo |
|---|---|---|
| I. Especificación primero | Sí | `spec.md` aprobada; el plan no agrega comportamiento. El límite global entre cajas se agregó primero a la spec el 2026-12-05 (FR-015, ADR-012); el plan lo implementa en R7 |
| II. Contrato primero | Sí | Operaciones, sincronización y eventos propuestos en [contracts/](contracts/); `contract-designer` los pasa a `contracts/` como primera tarea |
| III. Módulos con límites | Sí | `identity` (credenciales, verificaciones, bloqueos), `sales` (consume por `SellerVerificationApi`), `sync` (constancias y conflicto; aplica por `OfflineSaleApi` de `sales` y `SellerLockoutApi` de `identity`), `audit` y `notifications` por eventos. Sin acceso a tablas de otro módulo |
| IV. Pruebas primero | Sí | TDD con pruebas nombradas `CU-17-E1..E34`; integración con Testcontainers; contrato; Compose UI |
| V. Negocio peruano | Sí | Reparto con `BigDecimal` que suma 100.00; horas en `America/Lima`; RN-20 y RN-17 |
| VI. Seguridad y auditoría | Sí | Permisos `sale:create`, `sale:attribute`, `seller_lockout:unlock` (nuevo en el catálogo de `identity`, asignado al perfil Supervisor); los casos de uso internos que no inicia una persona (`ConsumeSellerVerifications`, `UnlockSellerOnFullLogin`, `RevalidateSellerAttestation`) se marcan `@SystemOperation` y solo se invocan desde eventos o la API de otro módulo, nunca desde un controlador; elegibilidad antes del PIN; auditoría sin PIN; idempotencia; revisión de `security-reviewer` obligatoria |
| VII. Offline primero | Sí | La lista se lee de Room; hay verificación local, constancia firmada, revalidación y conflicto definidos (US5) |
| VIII. Simplicidad | Sí, con 2 dependencias justificadas | Ver Complexity Tracking |
| IX. Componentes reutilizables | Sí | Usa de `:core:designsystem` el teclado de PIN, el selector de vendedor, la lista con estados, el encabezado y la acción con permiso. Si faltan, se crean en `:core:designsystem` (commit `refactor(designsystem)`), no en la feature |

**Re-evaluación tras la fase 1:** sin violaciones nuevas. El modelo agrega tres tablas (`seller_lockout`, `seller_pin_failure`, `seller_biometric_key`) y dos columnas del bloqueo global en `seller_credential`, que salen directo de la spec (bloqueo por caja y en todas, US6), no de una preferencia técnica.

## Project Structure

### Documentation (this feature)

```text
specs/001-cu-17-verificar-vendedor/
├── spec.md
├── plan.md              # este archivo
├── research.md          # fase 0
├── data-model.md        # fase 1
├── quickstart.md        # fase 1
├── contracts/           # fase 1 (propuesta para contract-designer)
│   ├── mobile-api.seller-verification.yaml
│   └── sync-and-events.md
├── checklists/requirements.md
└── tasks.md             # lo crea /speckit-tasks
```

### Source Code (repository root)

```text
contracts/
├── openapi/mobile-api.yaml          # createSellerVerification, createSellerBiometricChallenge,
│                                    # registerSellerBiometricKey, unlockSeller; cambio en confirmSale
├── openapi/sync-api.yaml            # branch_sellers, SALE_CREATED.sellerAttestations, SELLER_PIN_ATTEMPT, SELLER_UNLOCK
├── events/                          # SellerVerified, SellerVerificationFailed, SellerLocked, SellerUnlocked,
│                                    # DeviceSessionStarted, SaleConfirmed
└── examples/sale-draft-hash.json    # vector de prueba JCS compartido (R4)

backend/src/main/java/com/techstore/
├── identity/
│   ├── api/SellerVerificationApi.java          # consume(...) para sales; eventos publicados
│   ├── domain/seller/                          # SellerCredential, SellerLockout, SellerVerification,
│   │                                           # SaleDraftHash, SellerEligibility (sin Spring)
│   ├── application/                            # VerifySeller, IssueBiometricChallenge, RegisterBiometricKey,
│   │                                           # UnlockSeller, RevalidateSellerAttestation
│   └── infrastructure/{persistence,web,crypto} # JPA, controlador, Argon2/ECDSA
├── sales/application/ConfirmSale.java          # (cambio) exige y consume verificaciones
├── sync/application/                           # handler SALE_CREATED con constancias; pull branch_sellers
└── notifications/                              # escucha SellerLocked
backend/src/main/resources/db/migration/        # V<n>__identity_seller_lockout.sql, ...seller_verification_changes.sql,
                                                # ...seller_biometric_key.sql, ...sales_sale_seller_attribution_status.sql
backend/src/test/java/com/techstore/{identity,sales,sync}/   # unitarias, integración, módulos, contrato

mobile/
├── feature/pos/.../sellerverification/         # WhoSoldScreen, SellerPinSheet, WhoSoldViewModel, UiState
├── core/designsystem/                          # PinKeypad, SellerPicker (si no existen)
├── core/security/                              # PinVerifier (argon2kt + Keystore), AttestationSigner, BiometricSigner
├── core/database/                              # BranchSellerEntity, SellerLockoutEntity, SellerVerificationEntity + DAOs
├── core/sync/                                  # pull branch_sellers, operaciones nuevas
├── core/domain/                                # SaleDraftHash, interfaz de SellerVerificationRepository
└── core/data/                                  # implementación de SellerVerificationRepository (en línea → API; sin conexión → local)
```

**Structure Decision**: monolito modular (backend) + app Android con módulos por función, como en `docs/02` §2 y §8. El cambio vive sobre todo en `identity` y en `:feature:pos`. `sales`, `sync` y `notifications` reciben cambios pequeños a través de su API o de eventos. No se toca `web/`.

## Dependencias y orden

1. **Antes (otras historias):** esqueleto del Sprint 2; Sprint 3 con registro de dispositivos (clave P-256), perfiles con `sale:attribute` y autorización efectiva; CU-01 (`confirmSale`), que se construye en el mismo Sprint 9; CU-09 para el desbloqueo.
2. **En esta historia:** contrato → `identity` (dominio y casos de uso) → consumo en `ConfirmSale` → app en línea (US1–US4) → biometría (US6) → contingencia (US5).
3. **Calendario (R14):** US1–US4 y US6 en el Sprint 9; US5 (sin conexión) en el Sprint 12 con la contingencia, como fija `docs/01` v1.5.
4. **Documentación:** `docs/02` v1.3 (§2.3, §2.4, §3.2, §3.3) y `uml/05-secuencia-venta-pos.puml` ya reflejan este diseño; al implementar solo se verifica que sigan coincidiendo con el código.

## Complexity Tracking

| Violación | Por qué se necesita | Alternativa más simple descartada |
|---|---|---|
| Dependencia nueva `argon2kt` (app) | Verificar Argon2id sin conexión en ≤ 500 ms (RNF-21) | Bouncy Castle en Java puro: riesgo de pasar los 500 ms en equipos de gama baja |
| Dependencia nueva de canonicalización JSON RFC 8785 (backend y app) | La huella del carrito debe ser idéntica en Kotlin y Java (E12) | Serialización propia: frágil y fuente de falsos "el carrito cambió" |
