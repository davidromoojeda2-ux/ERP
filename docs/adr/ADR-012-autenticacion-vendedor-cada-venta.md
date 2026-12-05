# ADR-012 Autenticación del vendedor en cada venta con PIN propio o biometría en su teléfono, verificación de un solo uso ligada al carrito, constancia firmada sin conexión y límite global de intentos

| Campo | Valor |
|---|---|
| Estado | Aceptada el 2026-12-05 por la persona responsable del proyecto, con un límite global de 8 PIN fallidos en 24 h entre todas las cajas. La especificación que la aplica (`specs/001-cu-17-verificar-vendedor/spec.md`, aprobada el 2026-12-03) se cambió primero (FR-015, CU-17-E35 a E37). `security-reviewer` revisa la implementación (T083) |
| Fecha | 2026-12-04 (aceptada el 2026-12-05) |
| Requisitos | RF-SEC-13, RF-SEC-14, RF-REM-03, RN-17, RN-20, RN-21, RNF-12, RNF-21; CU-17; `docs/02` §3.3 |
| Relacionados | ADR-005 (operaciones sin conexión), ADR-011 (solo devenga el vendedor autenticado), ADR-014 (permiso `sale:attribute`); `specs/001-cu-17-verificar-vendedor/research.md` R1–R8 |

## Contexto
La comisión depende de quién vendió (ADR-011). En una caja compartida, si la venta se atribuyera al usuario que tiene la caja abierta, cualquiera podría quedarse con la venta de otro. Por eso cada venta debe llevar la prueba de que cada vendedor atribuido estuvo presente y la aceptó (RF-SEC-13, RN-20). Restricciones:
- El paso no debe frenar la venta: ≤ 4 s con PIN y ≤ 2 s con biometría (p95), ≤ 500 ms sin conexión, y ≤ 5 toques sin contar el PIN (RNF-12, RNF-21).
- Debe funcionar sin conexión hasta 72 h (ADR-005).
- El PIN no se muestra, no se dicta por voz y no viaja ni se guarda en claro (RNF-21).

## Opciones
| Opción | A favor | En contra | Costo / riesgo |
|---|---|---|---|
| Atribuir la venta al usuario que tiene la caja abierta | Sin pasos extra | En una caja compartida cualquiera se queda con la venta de otro | Conflictos de comisiones; incumple RF-SEC-13 |
| Elegir el vendedor de una lista, sin autenticarse | Rápido | Sin prueba de presencia; fácil de abusar | Igual que la anterior |
| Lector biométrico en cada caja | Rápido para el vendedor | Hardware por caja; datos biométricos guardados por la empresa (dato sensible, Ley 29733) | Costo y riesgo legal altos |
| **PIN propio del vendedor (o biometría en su propio teléfono), verificación de un solo uso ligada al carrito y constancia firmada sin conexión** | Prueba de presencia ligada a esa venta; funciona sin conexión; la biometría nunca sale del teléfono | Un paso más en cada venta; manejo cuidadoso de los hashes en la caja | Medio, mitigado con los controles de abajo |

## Decisión
Se decide:
- **En línea:** el vendedor se identifica (lista de la sucursal o fotocheck QR) y teclea su PIN de 6 dígitos. El servidor comprueba que esté activo, asignado a la sucursal y con `sale:attribute`, compara contra el hash **Argon2id** (formato PHC) y devuelve un `verificationId` de **un solo uso**, ligado al vendedor, al dispositivo y a la huella del carrito (`saleDraftHash`), que **caduca a los 5 min**. `POST /sales` exige uno vigente por vendedor; si falta, caducó, se usó o el carrito cambió, responde `422 SELLER_VERIFICATION_REQUIRED`.
- **Sin conexión:** la caja verifica el PIN contra los hashes de su sucursal (cifrados con SQLCipher y además con una clave de Android Keystore) y firma una **constancia** con la clave del dispositivo (**ECDSA P-256**) que viaja en `SALE_CREATED`. Al sincronizar, el servidor valida firma, elegibilidad en la fecha de la verificación y uso único; si algo falla, la venta se aplica y la atribución va a la bandeja de conflictos sin devengar comisión.
- **Biometría** solo en el teléfono asignado al propio vendedor: `BiometricPrompt` firma la huella del carrito más un nonce del servidor con una clave del Keystore; el sistema nunca ve la huella ni el rostro.
- **Controles:** 5 PIN fallidos seguidos bloquean a ese vendedor en esa caja; desbloquea un supervisor con `seller_lockout:unlock` o el propio vendedor con un login completo. Cada intento, bloqueo y desbloqueo se audita y publica su evento.
- **Límite global (decidido el 2026-12-05):** 8 PIN fallidos en 24 h sumando todas las cajas bloquean al vendedor en todas. Los fallos hechos sin conexión cuentan al sincronizarse, con la hora del intento. Un acierto reinicia el contador de la caja, pero no borra esos fallos: el vendedor acierta muchas veces al día y, si los borrara, el límite casi no actuaría. Solo el propio vendedor lo levanta con un login completo; un supervisor no puede. Las cajas lo reciben en el pull y por push, y una venta atribuida sin conexión después del bloqueo va a la bandeja de conflictos. Con este límite, adivinar un PIN de 6 dígitos tiene una probabilidad de 8 en un millón por día y vendedor.
- Cambiar la atribución de una venta confirmada requiere `sale_seller:change`, motivo y aviso.
- El detalle técnico y las alternativas descartadas (HMAC compartido, Ed25519, bcrypt o PBKDF2, aceptar el "ok" biométrico sin firma) están en `research.md` de CU-17, R1 a R8.

## Consecuencias
- Más fácil: comisiones atribuidas con prueba; resolver disputas con la auditoría; vender sin conexión sin perder la atribución.
- Más difícil: un paso más en cada venta; rotar y borrar los hashes de PIN en las cajas; la bandeja de conflictos de atribución.
- Vigilar: tiempos de RNF-21 en el dispositivo más lento; bloqueos globales por vendedor (muchos pueden indicar que alguien prueba PIN o que un vendedor olvidó el suyo); equipos con root (Play Integrity, revocación remota).
- Revisar al cierre del Sprint 9 (en línea) y del Sprint 12 (sin conexión).
