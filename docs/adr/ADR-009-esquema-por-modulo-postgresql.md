# ADR-009 Un esquema de PostgreSQL por módulo, con índices obligatorios y procedimientos almacenados para optimizar consultas

| Campo | Valor |
|---|---|
| Estado | **Aceptada** por la persona responsable del proyecto el 2026-12-05, con dos agregados: un esquema propio para las tablas técnicas y el uso de índices, procedimientos almacenados y vistas para optimizar las consultas |
| Fecha | Propuesta: 2026-12-04 · Aceptada: 2026-12-05 |
| Requisitos | RNF-01, RNF-06, RNF-07, RNF-15, RNF-17; `docs/02` §2.4 |
| Relacionados | ADR-001 (monolito modular), ADR-010 (estado de garantía materializado), ADR-015 (PostgreSQL con réplica en caliente, PITR), ADR-016 (esquema `marketing`) |

## Contexto
ADR-001 separa el backend en módulos que solo se comunican por su API pública o por eventos. `ApplicationModules.verify()` controla las dependencias en el código, pero no impide que un módulo lea o escriba las tablas de otro con SQL o con una entidad JPA mal ubicada. El negocio fijó PostgreSQL como base de datos (`docs/01` §1.3), y en la Fase 2 se agrega pgvector. Hay una sola base, con réplica en caliente y PITR (RNF-07, ADR-015).

Las consultas tienen metas de rendimiento: p95 < 300 ms en catálogo, stock y garantía con 50 usuarios (RNF-01), y crecen hasta 200 000 unidades serializadas (RNF-17). Kárdex valorizado, reportes y paneles agregan muchos datos.

Si no se decide, las tablas de todos los módulos conviven en un mismo espacio de nombres, aparecen consultas y claves foráneas entre módulos, y el rendimiento depende de lo que cada historia recuerde indexar.

## Opciones
| Opción | A favor | En contra | Costo / riesgo |
|---|---|---|---|
| Un solo esquema con prefijos de tabla | Lo más simple | El límite depende de la disciplina de nombres; nada impide un join entre módulos | Alto a mediano plazo |
| **Un esquema por módulo en la misma base** | Límite visible en los datos (`inventory.*`, `sales.*`); migraciones Flyway separadas por módulo; una sola base, un solo respaldo y transacciones locales | La integridad entre módulos queda en la aplicación; los reportes que cruzan módulos necesitan vistas o funciones publicadas | Bajo |
| Una base de datos por módulo | Aislamiento total | Transacciones distribuidas; varios respaldos; costo de una base gestionada por módulo | Alto, sin beneficio a la escala de RNF-17 |

**Dónde poner la lógica de consulta pesada**

| Opción | A favor | En contra |
|---|---|---|
| Todo con JPA y consultas desde Java | Una sola tecnología; fácil de probar con pruebas unitarias | Agregaciones grandes (kárdex, reportes) traen muchas filas a la aplicación |
| **Procedimientos y funciones almacenadas, vistas y vistas materializadas para lecturas y procesos masivos; reglas de negocio en Java** | El trabajo con muchos datos se hace en la base, cerca de los datos; el dominio sigue probándose sin base | Hay SQL que versionar y probar con Testcontainers |
| Reglas de negocio también en procedimientos | Menos idas y vueltas a la base | Saca las reglas del dominio hexagonal (ADR-001), duplica lógica con la app sin conexión (ADR-005) y no se prueba por escenario Gherkin | 

## Decisión
**Esquemas**
- Cada módulo es dueño de su esquema (`identity`, `catalog`, `inventory`, `sales`, `marketing`…) y de sus migraciones Flyway en `db/migration/<modulo>/`. Una migración aplicada nunca se edita.
- Las tablas técnicas compartidas van en el esquema **`platform`**, nunca en `public`: el registro de eventos de Spring Modulith (outbox), los bloqueos de jobs entre réplicas y el historial de Flyway.
- **Sin claves foráneas entre esquemas.** Un módulo guarda el id (UUIDv7) del dato de otro y lo valida por la API pública de su dueño o por eventos. Dentro de un mismo esquema sí se usan claves foráneas.
- Ninguna entidad JPA ni consulta de un módulo toca tablas de otro esquema. Una prueba de arquitectura lo verifica.
- `reports` y cualquier lectura entre módulos usan **solo vistas o funciones que el módulo dueño publica a propósito**, nunca sus tablas internas.

**Índices (obligatorios)**
- Toda migración que agrega una consulta de lista, búsqueda, filtro u orden agrega también el índice que la sostiene, en la misma migración.
- Se indexan siempre: las columnas con ids de otros módulos, las claves naturales con índice único (`sku`, `serial`, `imei1`, `imei2`, `idempotency_key`, códigos legibles), `branch_id` combinado con las columnas de filtro habituales y `row_version` en las tablas replicadas.
- Índices parciales para los estados consultados a diario (por ejemplo, unidades `DISPONIBLE` por almacén) y de trigramas (`pg_trgm`) para la búsqueda de productos por texto.
- Las consultas críticas de RNF-01 tienen una prueba de integración que revisa su `EXPLAIN` (sin recorridos completos de tablas grandes). En staging y producción se vigila `pg_stat_statements`.

**Procedimientos, funciones y vistas**
- Se usan **procedimientos y funciones almacenadas (PL/pgSQL), vistas y vistas materializadas** para optimizar las lecturas pesadas y los procesos masivos: kárdex valorizado, reportes y paneles (como el de garantías, ADR-010), refresco de segmentos y cargas masivas.
- Viven en el esquema del módulo dueño y se versionan con Flyway (migraciones repetibles `R__` para funciones y vistas). El dominio los usa a través de un puerto de salida, con su adaptador en `infrastructure/persistence/`, y se prueban con Testcontainers.
- Las vistas materializadas tienen un índice único y se refrescan con `REFRESH … CONCURRENTLY` desde un job con bloqueo entre réplicas.
- **Límite:** las reglas de negocio y las escrituras de los casos de uso (vender, reservar, devengar, autorizar) siguen en el dominio Java. Un procedimiento no decide reglas de negocio ni escribe en el esquema de otro módulo.

Se mantienen las claves UUIDv7, `@Version` para el bloqueo optimista y `row_version` en las tablas replicadas a dispositivos (ADR-005).

## Consecuencias
- Más fácil: ver de quién es cada tabla; consultas rápidas desde el primer sprint; reportes y kárdex sin traer miles de filas a la aplicación; extraer un módulo a otra base en el futuro.
- Más difícil: la integridad entre módulos se garantiza en la aplicación y con eventos; cada consulta nueva trae su índice y su prueba; hay SQL (funciones y vistas) que mantener junto al código Java.
- Vigilar: consultas que crucen esquemas (prueba de arquitectura y revisión de migraciones); índices de más que encarecen las escrituras de alto volumen (ventas, movimientos); que ninguna regla de negocio migre a un procedimiento; el refresco de las vistas materializadas.
- Revisar al cierre del Sprint 5 (primer módulo con datos grandes: inventario) y al agregar pgvector en la Fase 2.
