# Quickstart: validar CU-17 de punta a punta

Guía para comprobar que la historia funciona. Los contratos están en [contracts/](contracts/) y los datos en [data-model.md](data-model.md).

## Requisitos previos
- Esqueleto del Sprint 2 (backend, app y CI) y seguridad del Sprint 3: Keycloak, registro de dispositivos, perfiles con `sale:attribute`, `sale:create` y `seller_lockout:unlock`.
- Datos semilla de prueba (`backend/src/test/resources/seed/cu-17.sql` o equivalente): sucursal Miraflores; vendedores Diego Ramos y Lucía Vargas con PIN de prueba; cajera Ana Torres (también vendedora); supervisor; un vendedor cesado; un vendedor sin `sale:attribute`; un vendedor sin PIN. Los PIN de prueba viven solo en la semilla, nunca en el código de producción.
- Una caja (emulador Android 10 y un equipo físico de gama baja para medir tiempos) registrada en Miraflores, y un teléfono asignado a Diego para la biometría.

## Pruebas automáticas
```powershell
cd backend; .\gradlew.bat test --tests "*CU17*"
```
```powershell
cd mobile; .\gradlew.bat :feature:pos:testDebugUnitTest :core:security:testDebugUnitTest ktlintCheck detekt
```
Resultado esperado: cada escenario `CU-17-E1` a `CU-17-E34` tiene al menos una prueba con su ID en el nombre y todas pasan; `ApplicationModules.verify()` en verde.

## Recorrido manual en staging
| Paso | Escenarios | Resultado esperado |
|---|---|---|
| Carrito de S/ 3 846.00 → Cobrar | E1 | "¿Quién vendió?" con Diego, Lucía y Ana (no aparecen el cesado ni el que no tiene `sale:attribute`); Confirmar deshabilitado |
| Diego toca su nombre y teclea su PIN | E2, E7 | Solo puntos en pantalla; "Verificado con PIN a las HH:MM"; 100 %; Confirmar habilitado |
| Ana (la cajera) se atribuye una venta | E4 | Se le pide el PIN igual |
| Cambiar una cantidad tras verificar | E12 | "Vuelve a confirmar tu PIN" |
| Esperar 5 min y confirmar | E13 | Pide autenticar de nuevo |
| Lucía falla 2 veces y acierta; luego falla 5 | E8–E10 | Intentos restantes; el acierto reinicia el contador de la caja; después, bloqueada en esa caja y aviso push al supervisor |
| El supervisor desbloquea | E11 | Lucía vuelve a autenticarse; auditoría con ambos |
| Ana falla 4 veces en la caja 1 y 4 en la caja 2 | E35, E36 | Bloqueada en todas las cajas y aviso al supervisor; el supervisor no puede desbloquearla; tras su inicio de sesión completo vuelve a autenticarse |
| Diego + Lucía, reparto 70/30 | E16–E18 | Acepta 70/30; con una suma distinta de 100 % se deshabilita |
| Modo avión: vender con PIN | E20 | Verificado en ≤ 500 ms; venta con constancia firmada |
| Reconectar | E21 | Venta sincronizada con atribución `VALIDA` |
| Cesar a un vendedor en el servidor durante el corte, vender con él y reconectar | E22, E23 | Venta registrada; atribución en la bandeja de conflictos; el vendedor desaparece de la caja |
| Bloquear a Ana en todas mientras otra caja está en modo avión, vender con ella en esa caja y reconectar | E37 | La caja aplica el bloqueo; la venta se registra y su atribución va a la bandeja de conflictos |
| Teléfono de Diego: confirmar con huella | E25–E27 | Verificado en ≤ 2 s; en la caja compartida no aparece la opción |
| Prueba de usabilidad: 20 ventas típicas con un vendedor, cronometradas por un observador | SC-002, SC-003 | Autenticación con PIN ≤ 4 s en el p95 (desde tocar el nombre hasta "Verificado"); ≤ 5 toques además del PIN; anotar tiempos y toques aquí junto con las mediciones de T080 |

## Comprobaciones de seguridad
- Buscar el PIN de prueba en logs del backend, Logcat, auditoría, eventos del outbox y avisos: **cero** coincidencias (SC-005).
- Enviar `POST /sales` sin `verificationId`, con uno usado, de otra caja o con una huella distinta: siempre `422 SELLER_VERIFICATION_REQUIRED` (SC-004).
- Alterar un byte de la firma de una constancia: la atribución queda `EN_CONFLICTO`.
