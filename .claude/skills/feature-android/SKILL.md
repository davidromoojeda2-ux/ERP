---
name: feature-android
description: Crea o extiende una feature de la app Kotlin de TechStore (POS, inventario, garantías, proyecciones, comisiones) con módulo Gradle, pantalla Jetpack Compose, ViewModel, repositorio offline-first con Room y cola de operaciones sincronizables, y sus pruebas. Úsala para cualquier trabajo en mobile/ (por ejemplo /feature-android seller-verification).
argument-hint: <nombre-feature>
---

# /feature-android

Argumento: nombre de la feature (`$ARGUMENTS`).

## Insumos
- Historia, contrato `contracts/openapi/mobile-api.yaml` o `sync-api.yaml` (cliente generado en `:core:network`).
- Prototipo `prototipos-v2/app/app-*.html` o `pos-*.html` y su nodo Figma; skill `dominio-techstore`.
- Diseño §4 (resiliencia offline) y §8 (app Kotlin) de `docs/02-diseno-sistema.md`.

## Estructura
```text
mobile/feature/<nombre>/
├── build.gradle.kts               plugin de convención techstore.android.feature
└── src/main/kotlin/com/techstore/feature/<nombre>/
    ├── <Nombre>Screen.kt          Composable sin lógica; recibe UiState y callbacks
    ├── <Nombre>ViewModel.kt       @HiltViewModel, StateFlow<UiState>, eventos de una vez por Channel
    ├── <Nombre>UiState.kt
    └── navigation/
```
Reglas, validadores, casos de uso e interfaces de repositorio en `:core:domain` (Kotlin puro). La feature usa solo `:core:domain` y `:core:designsystem` (`:feature:pos` también `:core:voice`) y nunca otra feature (`docs/02` §8).
Datos en `:core:data` (implementa los repositorios), `:core:network` (cliente generado), `:core:database` (Room + SQLCipher), `:core:sync` (cola y WorkManager), `:core:security` (Keystore, PIN, firma).

## Reglas offline-first
- La UI lee siempre de Room (`Flow`); la red solo actualiza Room.
- Cada escritura de negocio se guarda como `pending_operation` con `idempotencyKey` UUIDv7, `occurredAt`, `baseRowVersion` y payload; `SyncWorker` la envía en orden por dispositivo.
- Estados de operación `PENDING/SENDING/APPLIED/CONFLICT`; los conflictos se muestran, no se descartan.
- Validación (RNF-29, `docs/02` §11.2): antes de guardar una `pending_operation`, el ViewModel valida con las reglas de forma del cliente generado y los validadores compartidos de `:core:domain` (RUC, DNI, IMEI, montos); si no pasan, el error va junto al campo y la operación no entra a la cola. El servidor revalida al sincronizar; si rechaza la carga, la operación queda en `CONFLICT` con sus errores por campo.
- Nada que el diseño marque ❌ sin conexión (anulaciones, alta de usuarios) se ofrece offline: muestra por qué.
- PIN (turno o vendedor): verificación contra hash Argon2id local, nunca en logs, teclado sin eco; 5 fallos seguidos bloquean en esa caja y 8 en 24 h entre todas bloquean en todas (llega en el pull `branch_sellers` o por push). Constancias firmadas con la clave del dispositivo (Keystore).
- Montos con `BigDecimal` o céntimos `Long`; formato `es-PE`.

## UI
- Compose + Material 3 con los tokens v2 (tema en `:core:designsystem`); tablet con 2 paneles.
- Usa los componentes de `:core:designsystem` (encabezado, acción con permiso, lista con estados vacío/carga/error, teclado de PIN, selector de vendedor, banda de contingencia, insignia de estado, campos de monto y serie/IMEI). La feature no define colores, tipografías ni espaciados propios. Si una pieza se repite en dos features, muévela a `:core:designsystem` con su Preview y prueba, en un commit `refactor(designsystem): ...` separado.
- Permisos (RF-SEC-16): la feature lee la autorización efectiva guardada en Room; oculta en el menú los módulos sin `view` y muestra solo las acciones permitidas. Sin conexión rige la última autorización sincronizada; el servidor revalida al sincronizar.
- Acciones sensibles (cobrar, descuento, vaciar) piden toque aunque vengan por voz.

## Pruebas
- Unitarias de ViewModel con Turbine y repositorios falsos, incluida una entrada inválida que no llega a la cola.
- Unitarias de los validadores con los casos compartidos de `contracts/examples/`.
- Room: pruebas de DAO y migraciones.
- Sincronización: servidor simulado (MockWebServer) con cortes, reintentos y respuesta `CONFLICT`.
- Compose UI tests para el flujo principal.
- Prueba de que un perfil sin el permiso no ve la acción.
- `./gradlew :feature:<nombre>:testDebugUnitTest`, `ktlintCheck` y `detekt` en verde.
