# ADR-023 Maven como herramienta de construcción del backend y uso de Lombok

| Campo | Valor |
|---|---|
| Estado | **Aceptada** el 2026-12-17 por la persona responsable del proyecto |
| Fecha | 2026-12-17 |
| Requisitos | RNF-08, RNF-24 |
| Relacionados | ADR-001 (Spring Boot y Spring Modulith), ADR-019 (tres repositorios) |

## Contexto
`backend/` se construía inicialmente con Gradle (`build.gradle.kts`, `settings.gradle.kts` y `gradlew`) y no tenía Lombok configurado. Antes de avanzar con la implementación de los módulos del servidor, se definió estandarizar la construcción del backend en Maven e incorporar Lombok para reducir código repetitivo sin afectar las puertas de calidad ni la cobertura.

## Opciones
| Opción | A favor | En contra | Costo / riesgo |
|---|---|---|---|
| Gradle en `backend/` sin Lombok | Ya estaba configurado en el esqueleto inicial | No sigue el estándar requerido para el backend Java; mayor código repetitivo en clases auxiliares y adaptadores | Bajo |
| **Maven en `backend/` con Lombok** | Estándar declarativo (`pom.xml`) con ciclo `mvn verify`; integración directa con Spring Boot, OpenAPI Generator y Lombok (`annotationProcessorPaths`) | Hay que migrar las puertas de calidad (Spotless, Checkstyle, SpotBugs, JaCoCo y CPD) y el flujo de CI/Docker a `target/` | Bajo |

## Decisión
- `backend/` se construye exclusivamente con **Maven** (`backend/pom.xml`, heredando de `spring-boot-starter-parent` 4.2.0 con Java 25). Se eliminan `build.gradle.kts`, `settings.gradle.kts`, `gradlew`, `gradlew.bat` y `backend/gradle/`.
- `mobile/` conserva Gradle, propio del ecosistema Android/Kotlin (ADR-003).
- Se incorpora **Lombok** (`org.projectlombok:lombok` con alcance `provided`, configurado en `annotationProcessorPaths` de `maven-compiler-plugin` y excluido del JAR ejecutable en `spring-boot-maven-plugin`).
- `backend/lombok.config` fija `lombok.addLombokGeneratedAnnotation = true` para que JaCoCo y SpotBugs reconozcan el código generado y no distorsionen la cobertura mínima del 80 %.
- `mvn -B verify` ejecuta todas las pruebas (unitarias, Testcontainers, Spring Modulith y ArchUnit), empaqueta el JAR y valida las puertas de RNF-24: Spotless (`palantir-java-format`), Checkstyle (0 violaciones, excluyendo contratos generados), SpotBugs (`effort=Max`), JaCoCo (≥ 80 % en `shared`, `*/domain` y `*/application`) y CPD (duplicación ≤ 3 %).

## Consecuencias
- Más fácil: un solo descriptor declarativo (`backend/pom.xml`), arranque local con `mvn spring-boot:run` y menor código repetitivo gracias a Lombok.
- Comprobado el 2026-12-17: generación de contratos OpenAPI, compilación con Java 25 y Lombok, suite de pruebas con Testcontainers, puertas de calidad, empaquetado del JAR y arranque completo del entorno local funcionan en verde con Maven.
- Vigilar: en `domain/` mantener las entidades y objetos de valor expresivos y sin acoplar el dominio a anotaciones de infraestructura (ADR-001).
