# Quickstart: validar MKT-01 de punta a punta

Guía para comprobar que la historia funciona. Los contratos están en [contracts/](contracts/) y los datos en [data-model.md](data-model.md).

## Requisitos previos
- Esqueleto del Sprint 2 y seguridad del Sprint 3: Keycloak, BFF, catálogo de permisos con los `campaign:*` de `marketing`, perfiles MARKETING y SUPERVISOR.
- Módulo `marketing` creado (`/nuevo-modulo marketing`) con su esquema y la verificación de módulos en verde.
- Datos semilla de prueba (`backend/src/test/resources/seed/mkt-01.sql` o equivalente): sucursales Miraflores y San Isidro (y una inactiva); usuaria Carla Mendoza con perfil MARKETING en ambas; un supervisor con `campaign:view` solo en Miraflores; un usuario con `campaign:edit` sin `campaign:close`; un usuario sin permisos de Marketing; número de WhatsApp de prueba `+51999000111` activo y otro inactivo; una campaña cerrada con código `CLASES27`.
- Para la parte de productos y categorías (R9): `CatalogApi` disponible (Sprint 4) con la categoría "Laptops".

## Pruebas automáticas
```powershell
cd backend; .\gradlew.bat test --tests "*MKT01*"
```
```powershell
cd web; pnpm lint; pnpm ng test --watch=false --include="**/marketing/campaigns/**"
```
```powershell
python tests/e2e/test_mkt_01_campanas.py
```
Resultado esperado: cada escenario `MKT-01-E1` a `MKT-01-E24` tiene al menos una prueba con su ID en el nombre y todas pasan; `ApplicationModules.verify()` y la prueba de permisos declarados (RNF-22) en verde.

## Recorrido manual en staging
| Paso | Escenarios | Resultado esperado |
|---|---|---|
| Carla crea "Vuelta a clases 2027" (01/03–31/03/2027, WhatsApp + Instagram, Miraflores + San Isidro, S/ 3 000.00) | E1, E6 | `BORRADOR` con código propuesto `VUELTACLASES27`; entrada en auditoría |
| Cambia el código a `clases27` | E3 | Rechazado por repetido (existe la campaña cerrada); propone otro libre |
| Deja fin antes de inicio, sin canales o con presupuesto negativo | E4 | Cada campo muestra su motivo; no se guarda |
| Abre el detalle | E7, E9, E11 | Enlace `https://wa.me/51999000111?text=...` con el código; UTM de Instagram con `utm_campaign` en minúsculas |
| Abre el enlace de WhatsApp en un Android y un iPhone | E7, SC-002 | Abre el chat con la tienda con el mensaje y el código |
| Quita el código del mensaje prellenado | E8 | No se guarda; pide incluir el código |
| Pega una URL de destino con `?ref=bio#top` y pide el enlace con UTM | E10 | Conserva `ref` y `#top` y agrega los `utm_*` |
| Activa; intenta cambiar el código | E12, E14 | `ACTIVA`; cambio de código rechazado |
| Pausa con motivo, repite la pausa, reactiva, cierra con motivo | E15, E16 | Estados correctos; la pausa repetida responde 200 sin otra entrada en auditoría; auditoría con motivos; la cerrada ya no se edita |
| Pausa otra campaña, cambia su fecha de fin a ayer e intenta reactivarla | E13 | Rechazado con `CAMPAIGN_ENDED`; pide corregir las fechas |
| Cambia la fecha de fin a ayer y ejecuta el job de cierre | E17 | `CERRADA` con "Fin de vigencia"; Carla recibe el aviso |
| Edita la misma campaña desde dos navegadores | E20 | El segundo recibe aviso de conflicto |
| Entra el supervisor de Miraflores; luego el usuario sin permisos | E22, E23 | El supervisor ve solo campañas con Miraflores y sin botones; el otro no ve el módulo y la API responde 403 |

## Medición
- SC-001: cronometrar a dos usuarias del negocio creando una campaña y copiando sus enlaces (< 3 min); resultado en el PR.
- SC-002: abrir el enlace de WhatsApp en un Android y un iPhone; resultado en el PR.
- SC-006: `ListCampaignsPerformanceIT` (`@Tag("perf")`) con 500 campañas, p95 < 1 s.
