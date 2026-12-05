# ADR-009 Un esquema de PostgreSQL por módulo

| Campo | Valor |
|---|---|
| Estado | Propuesta. La valida la persona responsable del proyecto antes del Sprint 2, cuando se crea el esqueleto del backend |
| Fecha | 2026-12-04 |
| Requisitos | RNF-06, RNF-07, RNF-15, RNF-17; `docs/02` §2.4 |
| Relacionados | ADR-001 (monolito modular), ADR-015 (PostgreSQL gestionado, PITR), ADR-016 (esquema `marketing`) |

## Contexto
ADR-001 separa el backend en módulos que solo se hablan por API pública o eventos. `ApplicationModules.verify()` controla las dependencias en el código, pero no impide que un módulo lea o escriba las tablas de otro con SQL o con una entidad JPA mal ubicada. El negocio fijó PostgreSQL como base de datos (`docs/01` §1.3); en la Fase 2 se agrega pgvector. Hay una sola base gestionada con PITR (RNF-07, ADR-015).

Si no se decide, las tablas de todos los módulos conviven en un mismo espacio de nombres, aparecen consultas y claves foráneas entre módulos y el límite del código deja de valer en los datos.

## Opciones
| Opción | A favor | En contra | Costo / riesgo |
|---|---|---|---|
| Un solo esquema con prefijos de tabla | Lo más simple | El límite depende de la disciplina de nombres; nada impide un join entre módulos | Alto a mediano plazo |
| **Un esquema por módulo en la misma base** | Límite visible en los datos (`inventory.*`, `sales.*`); migraciones Flyway separadas por módulo; una sola base, un solo respaldo y transacciones locales cuando hacen falta | Hay que decidir cómo se referencian datos de otro módulo; reportes que cruzan módulos necesitan su propio camino | Bajo |
| Una base de datos por módulo | Aislamiento total | Transacciones distribuidas; varios respaldos y conexiones; costo de una base gestionada por módulo | Alto, sin beneficio en la escala de RNF-17 |

## Decisión
Se propone **un esquema de PostgreSQL por módulo** en una sola base:
- Cada módulo es dueño de su esquema (`identity`, `catalog`, `inventory`, `sales`, `marketing`…) y de sus migraciones Flyway; una migración aplicada nunca se edita.
- **Sin claves foráneas entre esquemas.** Un módulo guarda el id de un dato de otro (UUIDv7) y lo valida por la API pública de su dueño o por eventos.
- Ninguna entidad JPA ni consulta de un módulo toca tablas de otro esquema; una prueba de arquitectura lo verifica.
- `reports` lee mediante las API públicas o mediante vistas de lectura que cada módulo publica a propósito, nunca de las tablas internas.
- Claves UUIDv7, `@Version` para bloqueo optimista y `row_version` en las tablas replicadas a dispositivos (ADR-005).

## Consecuencias
- Más fácil: ver de quién es cada tabla; extraer un módulo a otra base en el futuro; revisar permisos de base por esquema si hiciera falta.
- Más difícil: la integridad entre módulos se garantiza en la aplicación y con eventos, no con claves foráneas; los reportes que cruzan módulos necesitan vistas publicadas.
- Vigilar: consultas que crucen esquemas (prueba de arquitectura y revisión de migraciones); el orden de migraciones entre módulos al arrancar; el rendimiento de los reportes.
- Revisar al cierre del Sprint 5 (primer módulo con datos grandes: inventario) y al agregar pgvector en la Fase 2.
