# backend/, reglas para agentes

Monolito modular con Spring Boot 4.x y Spring Modulith (ADR-001), Java 25 (LTS), Maven (`pom.xml`), Lombok (`lombok.config`), PostgreSQL con un esquema por módulo (ADR-009), Flyway y Testcontainers. Lo hace el agente `backend-implementer` con las skills `/nuevo-modulo`, `/nuevo-caso-uso` y `/endpoint`. Las reglas de la raíz (`CLAUDE.md`) también aplican.

## Módulos
La lista que manda es `docs/02` §2.1 (búscala en `docs/indice-spec.md`). Paquete base `com.techstore`; `shared` guarda `Money`, ids UUIDv7, errores y eventos base, y `channels` guarda la entrada común (sesión del BFF, token de la app, webhooks), sin controladores de negocio. Las fases 2 a 4 agregan `documents`, `ai`, `forecasting` y `ecommerce`.

## Forma de cada módulo (`docs/02` §2.2)
```text
<modulo>/
├── api/                  fachada pública (<Modulo>Api), DTOs y eventos publicados
├── domain/               agregados, entidades, objetos de valor y reglas; sin Spring ni JPA
├── application/          casos de uso
│   └── port/             in: interfaces de casos de uso · out: repositorios, Clock, gateways
└── infrastructure/
    ├── persistence/      entidades JPA, repositorios, mapeadores
    ├── event/            listeners, que solo llaman a un puerto de entrada
    ├── scheduling/       jobs, que solo llaman a un puerto de entrada
    ├── startup/          lo que corre al arrancar, que solo llama a un puerto de entrada
    └── web/              controladores REST del módulo
```

## Reglas
- Un módulo usa solo la API pública de otro o reacciona a sus eventos (outbox de Spring Modulith). `channels` depende de los módulos; ningún módulo depende de `channels`.
- Sin ciclos: cada módulo depende solo de los anteriores en el orden de `docs/02` §2.1, y escuchar un evento también es depender. `inventory` no escucha a `sales`, `purchasing` ni `service`: ellos llaman a `InventoryApi`.
- Capas según la tabla de `docs/02` §2.2: `application` no usa `infrastructure`, JPA ni HTTP; `web`, `event`, `scheduling` y `startup` no usan `persistence`.
- Contrato primero: controladores generados o escritos desde `contracts/openapi/`; eventos según `contracts/events/`.
- Cada método de un puerto de entrada (`application/port/in`) lleva `@PreAuthorize` con su permiso, que decide `IdentityPermissionEvaluator` (`identity`). Cada caso de uso declara su permiso `recurso:acción` del catálogo de su módulo, lo verifica en la capa de aplicación, filtra por sucursal, audita lo sensible y es idempotente si se puede reintentar. Nunca se comparan nombres de perfil.
- Cada operación de un controlador lleva `@Calls` (`shared/web`) con el primer puerto de entrada que llama, nunca con el permiso: así el servidor lo revisa antes de leer la solicitud (`PermissionFirst`). En la ruta va solo la dirección (`@GetMapping(XxxApi.PATH_...)`), sin `consumes` ni `produces`. Si algo de esto falta, no arranca; si nombra otro puerto, falla `PermissionFirstArchTest`.
- Lo que hace el sistema sin una persona detrás va en `application/port/in/system`, sin `@PreAuthorize`; solo lo llaman `event`, `scheduling` y `startup`.
- Cada módulo declara sus permisos como `AppModuleDefinition` (`identity::api`) en `infrastructure/config`, los publica como bean y los agrega a `PermissionDeclaredTest`. Llegan a la base al arrancar; nunca en una migración.
- Los cambios que se auditan se publican como eventos que escucha `audit`; un intento rechazado se registra con `AuditApi`.
- Dinero con `Money`/`BigDecimal`, IGV 18 % incluido en el precio; instantes en UTC y fechas de negocio en `America/Lima`.
- Errores de negocio con `BusinessException` (`shared/error`) y código estable; `channels/security` los traduce al `Problem` del contrato. Nunca registres el mensaje de una excepción. Logs estructurados sin datos personales, PIN ni sueldos.
- Migraciones Flyway nuevas en `db/migration/<modulo>/`; nunca se edita una ya aplicada.
- Base de datos (ADR-009): cada módulo solo toca su esquema; tablas técnicas en `platform`; sin claves foráneas entre esquemas; lecturas entre módulos solo por vistas o funciones publicadas por el dueño, con nombre `pub_...` (lo revisa `CrossSchemaArchTest`).
- Toda consulta nueva de lista, búsqueda, filtro u orden llega con su índice en la misma migración; las consultas críticas de RNF-01 se prueban con `EXPLAIN`.
- Lecturas pesadas y procesos masivos con procedimientos o funciones almacenadas, vistas o vistas materializadas del esquema del módulo (Flyway `R__`, puerto de salida, prueba con Testcontainers). Las reglas de negocio nunca van en un procedimiento.
- TDD: cada escenario Gherkin y cada RN tiene su prueba, nombrada con su ID.

## Calidad (`docs/02` §11.1, RNF-24)
Spotless, Checkstyle, SpotBugs, ArchUnit (`LayerRulesTest`, `ModuleOrderTest`, `PermissionDeclaredTest`, `PermissionFirstArchTest`, `AccessRulesArchTest`, `CrossSchemaArchTest`) y `ApplicationModules.verify()`. Complejidad ≤ 10, duplicación ≤ 3 %, cobertura ≥ 80 % en dominio y aplicación.

## Antes de terminar
Las pruebas con Testcontainers usan Docker en WSL2: antes ejecuta `infra/docker-wsl/docker-wsl.ps1 iniciar` y sigue `D:\claude-kit\ORQUESTACION.md`, sección "Docker 6. Reglas para los agentes".

GitHub Actions repite esto en cada PR y además construye la imagen (`Dockerfile`, `infra/README.md`).

`mvn verify` en verde: incluye las pruebas, la verificación de módulos y las puertas de calidad.
