# Quickstart: validar el catálogo de punta a punta

Guía para comprobar que la historia funciona. Los contratos están en [contracts/](contracts/), los datos en [data-model.md](data-model.md) y las decisiones en [research.md](research.md).

## Requisitos previos
- Sprint 1: PostgreSQL y SeaweedFS (ADR-022) en `infra/compose`; credenciales en variables de entorno, nunca en el repo.
- Sprint 3: Keycloak, BFF, perfiles con los permisos del catálogo (`docs/02` §3.2), API de usuarios de `identity` y auditoría.
- Sprint 5, solo para US10: unidades, stock y movimientos con `variant_id`.
- Datos semilla (`backend/src/test/resources/seed/rf-cat.sql`): los 20 productos del prototipo (19 activos y el Galaxy S24 FE inactivo), sus marcas, precios y garantías; Elena Paredes (Administradora), Jorge Ramos (Comprador, Miraflores y San Isidro) y Ana Torres (Supervisora, solo `product:view`); reloj de prueba (`Clock`) en 22/02/2027, America/Lima, con tipo de cambio 3.742.
- Archivos de prueba (`backend/src/test/resources/import/`): 248 filas con 6 errores distintos, 1 000 filas correctas, 5 000 filas correctas, uno vacío, uno con otras columnas y uno con fórmulas.

## Pruebas automáticas
```powershell
cd backend; .\gradlew.bat test --tests "*RFCAT*"
```
```powershell
cd web; pnpm lint; pnpm ng test --watch=false --include="**/catalog/**"
```
```powershell
python tests/e2e/test_rf_cat_catalogo.py
```
Resultado esperado: cada escenario `RF-CAT-E1` a `RF-CAT-E60` tiene al menos una prueba con su ID en el nombre y todas pasan, salvo la venta real de E21 (`@Disabled("Sprint 9")`) y la copia de garantía de E30 (`@Disabled("Sprint 11")`); `ApplicationModules.verify()`, la prueba de ADR-009 (sin consultas entre esquemas salvo vistas publicadas) y la de permisos declarados (RNF-22) en verde. E50 a E55 llegan en el Sprint 5.

## Recorrido manual en staging
| Paso | Escenarios | Resultado esperado |
|---|---|---|
| Ana busca «iphone azul», escanea un código de barras, filtra por Computadoras, enciende «Ver inactivos» y busca «galaxy s30» | E1..E5 | Variante azul con su precio; la etiqueta muestra la variante escaneada; salen Laptops y Monitores; aparece el Galaxy S24 FE; «Ningún producto coincide» con «Ver todos» |
| Con la consola, Ana envía igual un cambio | E6 | No ve botones de edición; el servidor responde 403 |
| Elena crea un celular con 128 GB, 256 GB y Negro, probando los errores de cada paso | E7..E10 | «Dos IMEI» propuesto; dos variantes con código; no avanza sin nombre ni con precio 0; Web copia el Público |
| Jorge crea otro celular y agrega el valor «1 TB» | E11, E13 | Cuatro pasos, sin precios; queda «Sin precio»; «1 TB» sirve en ese momento y en otros productos |
| Se corta la respuesta al crear y se reintenta | E12 | Un solo producto |
| Jorge agrega Rosado al iPhone 15, lo apaga, lo enciende, repite un código y escribe mal un código de barras | E14..E17 | Variantes nuevas sin tocar las demás; recupera sus códigos; «Ya es de iPhone 15 128 GB negro.»; «Revisa los números.» |
| Jorge enciende «8 GB» en el iPhone 15, guarda, lo apaga y vuelve a guardar | E59, E60 | Cambia el nombre de sus variantes; siguen activas con los mismos códigos, precios y unidades |
| Jorge y Elena guardan el mismo producto | E18 | Elena ve quién lo cambió y a qué hora, y carga esa versión |
| Con un producto marcado como usado, Jorge cambia el control de cada unidad | E19 | No se permite |
| Elena abre Precios sin tipo de cambio, lo registra y pone precio al Motorola Edge 50 | E20..E24 | Sale primero; el aviso desaparece; US$ 760.00 muestra S/ 3 355.83; 0 y letras se rechazan |
| Elena pasa la lista Mayorista a soles; Jorge abre los precios de un producto | E25, E26 | Los montos no cambian y la pantalla lo avisó; Jorge los ve sin editar |
| Elena define garantías de Accesorios, Lenovo, Computadoras y el Cargador Samsung | E27..E31 | Vale la del producto, la marca, la categoría o la categoría donde está; 30 meses se rechaza; el cambio vale para ventas nuevas |
| Jorge crea Relojes con Color, «samsung», desactiva una marca e intenta una categoría dentro de Celulares | E32..E35 | Se pide el color; «ya existe»; la marca no se ofrece; pide mover antes los productos |
| Jorge desactiva y reactiva el iPhone 15; Elena elimina y recupera el Galaxy S24 FE | E36..E39 | Confirma con las unidades (desde el Sprint 5); mismos precios y códigos; un producto usado no tiene botón y el servidor lo rechaza |
| Elena importa el archivo de 248 filas dos veces; Jorge lo importa con precios | E40..E43 | «242 listos y 6 por corregir»; descarga las 6; sin duplicados; a Jorge no se le cargan precios |
| Elena baja 5 % y 15 % los celulares, sale sin guardar, lo repite y guarda mientras otra sesión cambia un precio | E44..E49 | 7 precios y «3 599.00 a 3 419.00»; 3 059.15 sin enteros; nada cambia al salir; todo o nada |
| Sprint 5: Elena enciende «Ver costo y ganancia»; Jorge abre la parte Stock | E50..E55 | «Ganas S/ 375.00 (12 %)»; «Pierdes S/ 82.63»; «Sin costo aún»; Jorge no recibe costos y ve sus dos sucursales |
| Elena enciende «Cambiar precios» en Comprador; cambia un precio con motivo y otro sin motivo | E56..E58 | En un minuto Jorge ve Precios; el historial muestra antes, ahora, persona y motivo o «Sin motivo» |

## Medición
- SC-001 y SC-008: cronometrar a dos personas en la prueba con usuarios (crear un producto con dos variantes en menos de 3 min; cambiar una categoría por porcentaje en menos de 1 min); resultado en el PR.
- SC-002: `ProductSearchPerformanceIT` (`@Tag("perf")`) con 5 000 productos y 50 personas a la vez: p95 < 300 ms en el servidor y `EXPLAIN` con el índice GIN; en staging, p95 < 1 s hasta ver el resultado.
- SC-003: los 1 000 casos de `contracts/examples/price-math.json` en Java y en TypeScript.
- SC-004: `ProductImportPerformanceIT` con 1 000 filas (menos de 1 min en total) y 5 000 filas (menos de 20 s por paso).
- SC-005: `QuoteForSaleTest` cubre variante inactiva, producto inactivo, eliminado y sin precio; la venta real se mide en el Sprint 9.
- SC-006: `CatalogPermissionsTest` recorre todas las operaciones sin permiso y revisa que ninguna respuesta sin `product_cost:view` tenga costos.
- SC-007: `HistoryCompletenessIT` hace un cambio por cada operación de precio y de garantía y lo busca en el historial.
