---
name: nuevo-modulo
description: Crea un módulo de Spring Modulith del backend TechStore con estructura hexagonal (api, domain, application, infrastructure), package-info, esquema Flyway propio y prueba de verificación del módulo. Úsala cuando haya que agregar un módulo nuevo al backend (por ejemplo /nuevo-modulo compensation).
argument-hint: <nombre-del-modulo>
---

# /nuevo-modulo

Argumento: nombre del módulo en minúsculas (`$ARGUMENTS`). Debe existir en la lista de §2.1 de `docs/02-diseno-sistema.md`; si no está, detente y pide que el arquitecto lo apruebe (nuevo ADR).

## Pasos
1. Lee la skill `dominio-techstore` y la sección del módulo en `docs/02-diseno-sistema.md`.
2. Crea el paquete `backend/src/main/java/com/techstore/<modulo>/`:
   ```text
   <modulo>/
   ├── package-info.java        @ApplicationModule(displayName = "...", allowedDependencies = {"shared", ...})
   ├── api/                     <Modulo>Api (fachada pública), DTOs (records) y eventos publicados
   │   └── package-info.java    @NamedInterface("api")
   ├── domain/                  agregados y reglas, sin anotaciones de Spring ni JPA
   ├── application/
   │   ├── port/in/             interfaces de casos de uso
   │   ├── port/out/            repositorios, Clock, puertos externos
   │   └── service/             implementaciones (@Service, @Transactional)
   └── infrastructure/
       ├── persistence/         @Entity, Spring Data, mapeadores dominio ↔ JPA
       ├── event/               listeners de eventos (solo llaman a un puerto de entrada)
       ├── scheduling/          jobs (solo llaman a un puerto de entrada)
       └── web/                 controladores REST del módulo
   ```
3. `allowedDependencies`: solo `shared` y las API (`<otro>::api`) de módulos anteriores en el orden de `docs/02` §2.1. Escuchar un evento también es depender. Hacia un módulo de más arriba: publica un evento o declara una interfaz en tu `api` para que él la implemente. Agrega el módulo a su nivel en esa tabla.
4. Migración Flyway `backend/src/main/resources/db/migration/<modulo>/V<yyyyMMddHHmm>__create_schema_<modulo>.sql`:
   - `CREATE SCHEMA IF NOT EXISTS <modulo>;`
   - Claves `uuid` (UUIDv7 generado en la aplicación), `created_at timestamptz`, `version bigint` para bloqueo optimista, `row_version` si la tabla se replica a dispositivos.
5. Prueba `backend/src/test/java/com/techstore/<modulo>/<Modulo>ModuleTest.java` con `@ApplicationModuleTest` y una prueba global `ModularityTest` que llame `ApplicationModules.of(TechstoreApplication.class).verify()` (créala si no existe). `ModuleOrderTest` y `LayerRulesTest` (`docs/02` §11.1) valen para todos los módulos: no se copian por módulo.
6. Si el módulo publica eventos, agrega su esquema JSON en `contracts/events/<Evento>.json` y regístralo en la tabla de eventos de §2.3 del diseño.
7. Ejecuta `./gradlew test` (en Windows `gradlew.bat test`) y deja la verificación de módulos en verde.

## Criterios de terminado
- `ApplicationModules.verify()` pasa; no hay dependencias cíclicas ni accesos a paquetes internos de otro módulo.
- `ModuleOrderTest` y `LayerRulesTest` pasan: capas según la tabla de `docs/02` §2.2, con el dominio sin Spring, Jakarta, Hibernate ni Jackson.
- El diseño (`docs/02-diseno-sistema.md`) refleja el módulo; si cambió algo, el PR lo dice.
