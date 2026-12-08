# ADR-003 App nativa en Kotlin con Jetpack Compose para POS, inventario y proyecciones

| Campo | Valor |
|---|---|
| Estado | Aceptada (decisión fijada por el negocio, `docs/01` §1.3) |
| Fecha | 2026-12-04 (se registra por escrito; la decisión figura en `docs/02` §12 desde la v1.0) |
| Requisitos | RF-POS-03, RF-POS-07, RF-POS-11, RF-POS-12, RF-OFF-01..10, RF-VOZ-01..10, RF-SEC-07, RF-SEC-13, RNF-02, RNF-05, RNF-13, RNF-14, RNF-21, RNF-23; `docs/02` §8 |
| Relacionados | ADR-005 (offline-first), ADR-006 (voz local), ADR-012 (vendedor en cada venta) |

## Contexto
La app es el punto de venta de cada sucursal y debe seguir vendiendo hasta 72 h sin internet (RNF-05). Usa hardware y funciones del sistema que una web no alcanza bien:
- Android Keystore (StrongBox cuando exista) para la clave del dispositivo, la firma de lotes y las constancias del vendedor (RF-SEC-07, ADR-012).
- Base local cifrada (SQLCipher) y trabajo en segundo plano confiable (WorkManager) para la cola de sincronización.
- Reconocimiento de voz en el dispositivo (RF-VOZ-10), cámara para códigos de barras, lectores integrados (Zebra DataWedge, Honeywell) por intents e impresoras térmicas ESC/POS por Bluetooth o red.
- Biometría con `BiometricPrompt` en el teléfono del propio vendedor.

Los equipos son de la empresa y con Android: no hace falta iOS en la Fase 1. Compatibilidad mínima Android 10 y voz sin conexión desde Android 13 (RNF-14).

## Opciones
| Opción | A favor | En contra | Costo / riesgo |
|---|---|---|---|
| **Kotlin nativo + Jetpack Compose** | Acceso directo a Keystore, SpeechRecognizer, WorkManager, Room, CameraX y ML Kit; Compose con Material 3 y previews para el sistema de diseño; mejor rendimiento en tablets modestas | Solo Android; el equipo mantiene un stack distinto del web | Bajo: el negocio ya lo fijó y no hay requisito de iOS |
| Flutter | Una base para Android e iOS; buen rendimiento | Keystore, DataWedge, ESC/POS y voz en el dispositivo dependen de plugins o canales nativos; doble capa que depurar | Medio: riesgo en contingencia y seguridad, justo donde no hay margen |
| React Native | Comparte lenguaje con la web | Mismos puentes nativos que Flutter; almacenamiento y trabajo en segundo plano menos confiables para 72 h sin red | Medio–alto |
| PWA | Sin instalación; el mismo stack que el ERP web | Sin Keystore ni lectores integrados; almacenamiento y segundo plano limitados por el navegador | Alto: no cumple RF-OFF ni RF-SEC-07 |

## Decisión
Se construye una **app nativa en Kotlin con Jetpack Compose y Material 3**, multimódulo:
- Módulos Gradle `:core:domain` (Kotlin puro, precisión del 2026-12-08, `docs/02` §8), `:core:designsystem`, `:core:data`, `:core:network`, `:core:database`, `:core:sync`, `:core:security`, `:core:voice` y uno `:feature:*` por función (POS, inventario, garantías, proyecciones, comisiones).
- MVVM con casos de uso, Hilt, Room + SQLCipher, WorkManager, Retrofit/OkHttp con el cliente generado desde `contracts/openapi/` y certificado fijado.
- Offline-first: las pantallas leen de Room y escriben operaciones sincronizables (ADR-005).
- Todas las pantallas se arman con `:core:designsystem` y los tokens v2 (RNF-23).
- Distribución por Managed Google Play o MDM, con versión mínima forzada.

## Consecuencias
- Más fácil: cumplir la contingencia, la seguridad del dispositivo y la voz local con APIs oficiales; probar la sincronización con servidor simulado.
- Más difícil: no hay iOS; para el futuro teléfono del vendedor en iOS habría que revisar esta decisión. El equipo mantiene dos stacks de interfaz (Angular y Compose).
- Vigilar: rendimiento en el dispositivo de referencia más lento (RNF-02, RNF-21); fragmentación de Android 10 a la versión actual; tamaño de la base local con 72 h de operaciones.
- Revisar si el negocio pide iOS o al elegir los equipos del piloto (Sprint 6).
