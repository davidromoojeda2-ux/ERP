# Quickstart: validar CU-25 de punta a punta

Guía para comprobar que la historia funciona. Los contratos están en [contracts/](contracts/), los datos en [data-model.md](data-model.md) y las decisiones en [research.md](research.md).

## Requisitos previos
- Sprint 3: Keycloak, BFF, AppAuth, registro de dispositivos, catálogo de permisos con los `stock_minimum:*` y `stock_alert:*` de `inventory`, `push_token:register` de `notifications` y las plantillas de perfil de `docs/02` §3.2.
- Sprint 4: productos con estado y la vista `catalog.pub_variant_ref` (o la agrega esta historia, R6).
- Sprint 5: almacenes con `kind`, stock, movimientos y kárdex.
- Proyecto de FCM de prueba y servidor SMTP de prueba (Mailpit en `docker-compose`); credenciales en variables de entorno, nunca en el repo (`TECHSTORE_FCM_CREDENTIALS_FILE`, `SPRING_MAIL_*`).
- Datos semilla de prueba (`backend/src/test/resources/seed/cu-25.sql` o equivalente): sucursales Miraflores (almacenes "Tienda Miraflores", "Depósito Miraflores", "Servicio técnico Miraflores") y San Isidro; productos "Samsung Galaxy A55 5G 256 GB" (dos IMEI), "Cargador Samsung 25 W USB-C" (sin serie) y "Funda Galaxy S21"; usuarios Jorge Ramos (comprador, Miraflores y San Isidro), Rosa Díaz (compradora, Miraflores), Lucía Torres (supervisora, Miraflores), Pedro Huamán (copia del perfil ALMACENERO sin `stock_alert:receive`, Miraflores), un usuario con `stock_alert:receive` solo en San Isidro, un usuario sin permisos de Inventario y un usuario sin correo; reloj de prueba fijo (`Clock`) en America/Lima.

## Pruebas automáticas
```powershell
cd backend; mvn test -Dtest="*CU25*"
```
```powershell
cd web; pnpm lint; pnpm ng test --watch=false --include="**/inventory/stock-minimum/**"
```
```powershell
cd mobile; .\gradlew.bat testDebugUnitTest ktlintCheck detekt
```
```powershell
python tests/e2e/test_cu_25_stock_minimo.py
```
Resultado esperado: cada escenario `CU-25-E1` a `CU-25-E34` tiene al menos una prueba con su ID en el nombre y todas pasan, salvo E12 y las de ventas, que quedan con `@Disabled("CU-23 / Sprint 9")` y su ID hasta que existan las separaciones y las ventas; `ApplicationModules.verify()`, la prueba de arquitectura de ADR-009 (sin consultas entre esquemas salvo vistas publicadas) y la prueba de permisos declarados (RNF-22) en verde.

## Recorrido manual en staging
| Paso | Escenarios | Resultado esperado |
|---|---|---|
| Jorge abre Inventario › Stock mínimo de Miraflores y fija 5 al Galaxy A55 (disponible 6) | E1 | Mínimo 5, reposición activa, sin aviso; entrada en auditoría de "sin mínimo" a 5 |
| Pedro abre la misma pantalla; con la consola envía igual un `PUT` | E2 | Ve la lista sin control de edición; el servidor responde 403 |
| Jorge y Rosa abren el mínimo; Rosa guarda 8 y luego Jorge guarda 6 | E3 | Jorge recibe el aviso de conflicto y ve 8 |
| Jorge escribe -1, 2.5 y "cinco" | E4 | El formulario y el servidor (422) rechazan cada valor |
| Ajuste de salida deja el Galaxy A55 en 5 a las 10:15 | E8, E14, E18 | Aviso abierto; Lucía y Jorge reciben el push en la app; Pedro y el de San Isidro no; Lucía toca el push y se abre la consulta de stock del Galaxy A55 en Miraflores, también sin conexión con lo último sincronizado |
| Otra salida lo deja en 4; luego una entrada de 8 lo sube a 12; luego vuelve a 5 | E9, E10 | Sin push en la segunda salida; el aviso se cierra con la entrada; se abre otro con su push |
| Reserva de carrito de 2 unidades con disponible 6 | E11 | Sin aviso; el panel muestra las 2 en "No cuentan" |
| Transferencias de la tienda al depósito y de la tienda a servicio técnico | E13 | Sin cambio en la primera, tampoco mientras está en tránsito; aviso en la segunda |
| 100 salidas simultáneas del cargador (prueba `ConcurrentLowStockIT`) | E15, SC-002 | Un solo aviso y un push por destinatario |
| Con el reloj a las 22:30, el cargador llega a su mínimo; ejecutar el job de las 08:00 | E16 | Sin push a las 22:30; a las 08:00 un push agrupado "1 producto bajo el mínimo" por destinatario |
| Caja sin conexión registra salidas; reconectar a las 11:40 | E17 | El aviso se abre al sincronizar y sale el push |
| Ejecutar el resumen de las 08:00 dos veces | E19..E22 | Un correo por usuario y sucursal con avisos (Mailpit); ninguno de San Isidro; el segundo intento no envía nada; el usuario sin correo queda `SKIPPED` |
| Quitar la configuración del correo y ejecutar el job de las 08:00 | E34 | Ningún correo en Mailpit ni fila `STOCK_DIGEST_EMAIL`; «Stock bajo» muestra los productos |
| Lucía abre Inventario › Stock bajo y filtra | E23, E24 | Orden por faltante; "faltan 2" y "faltan 4"; filtros correctos |
| Entra el usuario sin permisos de Inventario | E25 | No ve los menús; la API responde 403 |
| Jorge deja de reponer la funda sin motivo y luego con "Modelo descontinuado"; baja el stock; la reanuda | E26..E29 | Sin motivo no guarda; con motivo cierra el aviso y queda auditado; sin avisos mientras no se repone; al reanudar se abre el aviso y sale el push |
| Jorge abre Inventario › Sin movimiento con 90 y con 60 días | E30..E33 | Filas y días correctos; ningún push ni correo por esas unidades |

## Medición
- SC-001: en el piloto, para cada push dentro del horario, `notification_delivery.sent_at` menos la hora del último movimiento del producto en los almacenes de la sucursal anterior a `low_stock_alert.opened_at` (p95 < 1 min); los avisos abiertos por un cambio del mínimo no cuentan; consulta en el PR.
- SC-003 (con correo configurado): revisar durante dos semanas del piloto las horas de envío del resumen (todas antes de las 08:10) y que no haya correos vacíos.
- SC-004: cronometrar a dos compradores fijando un mínimo desde la lista (< 15 s); resultado en el PR.
- SC-005: `StockListsPerformanceIT` (`@Tag("perf")`) con 5 000 productos y 20 000 unidades serializadas: los tres listados < 2 s y `EXPLAIN` sin recorridos completos de tablas grandes.
