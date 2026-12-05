# tools/scaffold/

Generadores de código para que humanos y agentes arranquen siempre con la misma forma. Se crean en el Sprint 1 (d4–7) y el Sprint 2, junto con las skills que los usan.

| Generador (previsto) | Crea | Skill |
|---|---|---|
| Módulo backend | `api/`, `domain/`, `application/port/`, `infrastructure/`, `package-info.java`, esquema Flyway y prueba de módulo | `/nuevo-modulo` |
| Caso de uso | Puerto de entrada, comando, servicio de aplicación y pruebas | `/nuevo-caso-uso` |
| Pantalla web | Contenedor y presentación con componentes `ui`, ruta con permiso y pruebas | `/pantalla-crud` |
| Feature Android | Módulo `:feature:<nombre>`, pantalla Compose, ViewModel, repositorio Room y pruebas | `/feature-android` |

Los generadores no deciden reglas: siguen `docs/02` §2.2, §8, §9 y §11.1.
