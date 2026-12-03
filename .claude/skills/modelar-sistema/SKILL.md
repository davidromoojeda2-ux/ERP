---
name: modelar-sistema
description: Modela el diseño detallado de TechStore desde los requisitos - modelo de dominio con DDD táctico, modelo de datos por esquema PostgreSQL, eventos, máquinas de estado, secuencias, casos de uso, componentes y actividades en PlantUML - y lo deja coherente en docs/02, docs/uml y el data-model.md de la historia. Úsala cuando una historia o un módulo agregue o cambie entidades, tablas, estados, eventos o flujos entre módulos (por ejemplo /modelar-sistema devoluciones).
argument-hint: <historia, módulo o flujo>
---

# /modelar-sistema

Argumento: historia, módulo o flujo a modelar (`$ARGUMENTS`).

## 1. Entradas
- Requisitos: CU, RF, RN y glosario de `docs/01`; `spec.md` aprobado si es una historia.
- Forma decidida por el `arquitecto`: módulos y dependencias (`docs/02` §2), ADR vigentes (`docs/02` §12, `docs/adr/`).
- Lo que ya existe: tablas de `docs/02` §2.4, eventos de §2.3, `docs/uml/04-clases-dominio.puml` y los diagramas del flujo.

## 2. Qué modelo hace falta
| Si el requisito trae... | Modelo | Dónde |
|---|---|---|
| Actores y objetivos nuevos | Casos de uso | `uml/01-casos-de-uso.puml` |
| Conceptos y reglas del negocio | Clases de dominio (agregados, entidades, objetos de valor) | `uml/04-clases-dominio.puml` |
| Datos que se guardan | Tablas por esquema | `docs/02` §2.4 y `data-model.md` |
| Algo que "pasa" y otros módulos deben saber | Evento de dominio | `docs/02` §2.3 y propuesta para `contracts/events/` |
| Estados (PENDIENTE, VIGENTE, ...) | Máquina de estados | `uml/08..10-estado-*.puml` o uno nuevo |
| Flujo entre módulos, dispositivos o terceros | Secuencia con errores y sin conexión | `uml/05..07, 12-secuencia-*.puml` o uno nuevo |
| Proceso con decisiones y paralelismo | Actividad | `uml/11, 13-actividad-*.puml` |
| Módulo o dependencia nueva | Componentes (lo decide el `arquitecto`) | `uml/02-componentes.puml` |

## 3. Reglas de modelado
- **Dominio:** agregados pequeños; una transacción modifica un agregado; referencias por ID entre agregados; invariantes como métodos del agregado (`Sale.confirm()`); dinero con `Money` (`BigDecimal`, IGV 18 % incluido); sin anotaciones de Spring ni JPA.
- **Datos:** esquema del módulo dueño; UUIDv7; `version` para bloqueo optimista en agregados; `row_version` en tablas replicadas a la app; restricciones que defienden RN (`CHECK`, `UNIQUE`, índices parciales); `timestamptz`; borrado lógico solo donde RN-27 lo permite; nada de claves foráneas entre esquemas (se referencia por ID).
- **Eventos:** nombre en pasado (`SaleConfirmed`), emisor único, carga mínima con IDs y montos, sin PIN, hashes ni datos personales innecesarios; consumidores idempotentes; outbox de Spring Modulith.
- **Estados:** cada transición con su disparador, guarda y efecto; estados terminales explícitos; qué pasa sin conexión.
- **Secuencias:** participantes por módulo; permiso (`recurso:acción`) y auditoría visibles; caminos de error con su código (`403`, `409`, `422`, `423`); idempotencia (`Idempotency-Key`).
- **Nombres:** código y tablas en inglés (`seller_lockout`), textos y notas en español; los mismos nombres en `docs/02`, UML, `data-model.md` y contratos.

## 4. Convenciones de PlantUML
- Un archivo por diagrama con prefijo numérico (`NN-tipo-tema.puml`) y `@startuml NN-tipo-tema`; `title` con el CU o RF.
- Estereotipos `<<AggregateRoot>>`; paquetes por módulo; notas para invariantes y reglas (con su RN).
- Sin estilos ni colores propios; Smetana como motor (no requiere Graphviz).
- Regenerar: `java -jar tools/plantuml/plantuml.jar -charset UTF-8 -Playout=smetana -tsvg -o svg docs/uml/<archivo>.puml` y revisar que el SVG se genere sin errores.
- Un diagrama nuevo se agrega a la tabla de `docs/README.md` y a la matriz de trazabilidad de `docs/01` §8.

## 5. Verificar y entregar
1. Cada elemento del modelo cita el requisito que lo pide; nada sin requisito (si falta, se lo pasas a `analista-requisitos` o `spec-writer`).
2. `/revisar-consistencia` sobre los archivos tocados.
3. Cambios de contrato como propuesta para `contract-designer`; decisiones de forma grande, para `arquitecto` (ADR).
4. Commits atómicos `docs(design): ...` (un modelo o flujo por commit, con su SVG) en la rama de la historia o en `chore/<tema>`.
