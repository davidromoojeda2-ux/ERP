# Implementation Plan: Acceso según los paquetes contratados (RF-LIC-01 a 04, Sprint 3)

**Branch**: `feat/rf-lic-01-paquetes` en la base y en la web | **Date**: 2026-12-23 | **Spec**: [spec.md](spec.md), aprobada el 2026-12-23 | **Aprobado**: 2026-12-23 por la persona responsable del proyecto, con sus 29 tareas

## Summary

Cada módulo del menú declara su paquete. Al arrancar, el servidor lee los paquetes de la instalación y marca qué módulos están disponibles. Todas las consultas de permisos pasan por una sola vista que solo devuelve lo disponible, así que el servidor, el menú y los perfiles aplican la misma regla. La web trata la dirección de un módulo no contratado como una que no existe.

Decisiones en [research.md](research.md), datos en [data-model.md](data-model.md).

## Technical Context

**Language/Version**: Java 25, Spring Boot 4.2.0, Spring Modulith 2.2.0; TypeScript con Angular 22.3.

**Primary Dependencies**: ninguna nueva.

**Storage**: PostgreSQL, esquema `identity`: dos columnas en `app_module`, una vista nueva y una vista cambiada. Sin tablas nuevas.

**Testing**: JUnit 5, Testcontainers, ArchUnit y contrato en el backend; Vitest y Playwright para Python en la web. En Java, `RFLIC01_E<n>_…`. Los módulos vendibles se prueban con `SampleModules`, solo en `src/test`.

**Target Platform**: servidor Linux con Docker, dos réplicas; navegadores de RNF-14.

**Project Type**: API (monolito modular) y web.

**Performance Goals**: armar los permisos sigue en menos de 20 ms p95 (`specs/007` R2).

**Constraints**: ningún texto que ve el cliente nombra un módulo no contratado; ningún usuario del cliente cambia los paquetes.

**Scale/Scope**: 6 paquetes, un campo nuevo en una operación y ninguna pantalla nueva. La app no cambia.

## Constitution Check

| Principio | Cumple | Cómo |
|---|---|---|
| I. Especificación primero | Sí | `spec.md` aprobada; el plan no agrega comportamiento |
| II. Contrato primero | Sí | Un campo en `getMyAuthorization`, en [contracts/](contracts/admin-api.packages.md), como primera tarea |
| III. Módulos con límites | Sí | `licensing` (nivel 3) implementa una interfaz que declara `identity` (nivel 2) |
| IV. Pruebas primero | Sí | Una prueba por escenario, escrita antes |
| V. Negocio peruano | No aplica | Sin dinero ni impuestos |
| VI. Seguridad y auditoría | Sí | Denegación por defecto, decide el servidor e intentos registrados. Pasa por `security-reviewer` |
| VII. Offline primero | No aplica | La app sin internet llega en la Fase 4 |
| VIII. Simplicidad | Sí | Sin dependencias ni tablas nuevas; ver Complexity Tracking |
| IX. Componentes reutilizables | Sí | Se reutilizan las rutas y guardas de la web |

**Re-evaluación tras el diseño:** sin violaciones.

## Project Structure

```text
backend/src/main/java/com/techstore/
├── identity/
│   ├── api/                 PackageCode, ContractedPackages, AppModuleDefinition (campo nuevo)
│   ├── application/         SyncPermissionCatalog, GetMyAuthorization
│   └── infrastructure/      persistence (consultas a la vista), event (código del celular)
└── licensing/               módulo nuevo: lee los paquetes de la configuración
backend/src/main/resources/db/migration/identity/   una migración
contracts/openapi/admin-api.yaml                    un campo
web/libs/auth, web/projects/erp-admin/src/app       guarda y rutas
tests/e2e/test_rf_lic_01_paquetes.py
```

**Structure Decision**: dos PR, primero la base y después la web.

## Riesgos

| Riesgo | Respuesta |
|---|---|
| Una consulta nueva lee la tabla y no la vista | Una prueba de arquitectura falla si una consulta fuera de la sincronización usa `identity.permission` o `identity.app_module` |
| CU-19 cambia los mismos archivos | Una sola rama a la vez sobre `identity`; esta va antes de T054 a T062 |
| La auditoría guarda nombres de módulos quitados | El dato se conserva; su pantalla, aún sin construir, deberá ocultarlo. Queda escrito en RF-LIC-03 |

## Complexity Tracking

| Agregado | Por qué | Alternativa más simple descartada |
|---|---|---|
| Módulo `licensing` | La licencia firmada de la Fase 3 entra ahí sin tocar `identity` (ADR-028) | Leer la configuración en `identity`: habría que moverla dos sprints después |
