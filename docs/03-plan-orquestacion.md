# Plan de orquestación para acelerar la construcción — TechStore

| Campo | Valor |
|---|---|
| Versión | 1.2.21 (agrega Spec Kit, versionado, avisos, pruebas de navegador y la alineación con perfiles y componentes; en 1.1.1, el árbol del repositorio incluye `tools/docs/`, `.agents/` y las carpetas de `tests/`; en 1.2, el stream H de marketing y leads con bots de IA, ADR-016; en 1.2.1, Angular Material en la librería `ui`, ADR-008; en 1.2.2, WAF Coraza en solo detección en el S2, ADR-018, y Claude como proveedor del LLM del stream H, ADR-016; en 1.2.3, el checklist técnico de la historia incluye la validación en dos capas, RNF-29; en 1.2.4, comprobantes con el modelo genérico y la OSE simulada en S10 y S12, e integración con la OSE real antes de la salida a producción, ADR-007; en 1.2.5, producción con dos servidores y réplica de PostgreSQL armada en S12 y S13 para la salida del S14, ADR-015; en 1.2.6, panel y staging en el VPS existente y primer servidor de producción en S5 para el piloto de marketing del S6, ADR-015; en 1.2.7, tres repositorios, ADR-019; en 1.2.8, orden de los prototipos para ERP 1.0, §3.3; en 1.2.9, estilos propios con CDK, pnpm y SeaweedFS, ADR-020 a 022; en 1.2.10, mapa de carpetas en `README.md`, simuladores del contrato en `contracts/mocks/` y Docker en `infra/docker-wsl/`, §2; en 1.2.11, el árbol de §2 sin `.agents/` ni `tools/scaffold/`; en 1.2.12, complemento a la RMV apagado por defecto en el motor de remuneraciones, §3.2; en 1.2.14, panel de marketing aprobado y su primera versión en el S6, §3.3; en 1.2.15, contactos y grupos aprobado, §3.3; en 1.2.16, comisiones y finanzas aprobado, §3.3; en 1.2.17, tres pantallas obligatorias que faltaban en la lista, §3.3; en 1.2.18, Auditoría aprobada, §3.3; en 1.2.19, reportes, proyecciones y sueldos aprobado, §3.3; en 1.2.20, Tiendas y almacenes aprobado, §3.3; en 1.2.21, WhatsApp primero y las demás redes después de ERP 1.0, §3.2) |
| Fecha | 26 de diciembre de 2026 |
| Objetivo | Reducir el tiempo de la Fase 1 trabajando en paralelo (personas + agentes de IA) sin perder calidad ni coherencia arquitectónica. |

---

## 1. Idea central

La velocidad no sale de "escribir código más rápido", sino de **eliminar esperas entre equipos**. Tres palancas:

1. **Contratos primero**: OpenAPI, esquemas de eventos y de sincronización se acuerdan antes de implementar. Backend, Angular y Kotlin avanzan en paralelo contra el contrato y servidores simulados.
2. **Andamiaje y plantillas**: cada módulo, caso de uso, pantalla y feature de Android nace de una plantilla con pruebas, permisos y auditoría ya cableados.
3. **Agentes de IA orquestados**: historias pequeñas y bien especificadas se asignan a agentes (Claude Code) que trabajan en ramas aisladas; los humanos diseñan, revisan y deciden.

Meta: **lead time de historia ≤ 3 días**, **≥ 60 % de las historias de CRUD/integración implementadas por agentes** con revisión humana, y cero roturas de límites de módulo.

---

## 2. Estructura de los repositorios

Tres repositorios en una misma carpeta de trabajo (ADR-019): `techstore` es la base, y `web/` y `mobile/` son clones de `techstore-web` y `techstore-app` que la base ignora.

```text
techstore/                        repositorio base
├── README.md                     mapa de carpetas y dónde va cada cosa nueva
├── CLAUDE.md                     reglas globales para agentes (arquitectura, convenciones, DoD)
├── contracts/
│   ├── openapi/                  admin-api.yaml, mobile-api.yaml, sync-api.yaml
│   ├── events/                   esquemas JSON de eventos de dominio
│   ├── examples/                 ejemplos y vectores de prueba usados por mocks y pruebas de contrato
│   └── mocks/                    Prism/WireMock, lint de Spectral y pruebas de los ejemplos
├── backend/                      Spring Boot + Modulith (Maven + Lombok)
│   └── CLAUDE.md                 reglas hexagonales, pruebas, migraciones
├── web/                          REPOSITORIO APARTE techstore-web: workspace Angular (erp-admin, libs/ui, libs/api-client, libs/auth)
│   ├── CLAUDE.md
│   └── contrato/                 copia de admin-api.yaml, sin editar
├── mobile/                       REPOSITORIO APARTE techstore-app: Android Kotlin multi-módulo (:core:designsystem, :core:*, :feature:*)
│   ├── CLAUDE.md
│   └── contrato/                 copia de mobile-api.yaml y sync-api.yaml, sin editar
├── specs/                        una carpeta por historia: spec.md, plan.md, tasks.md (Spec Kit, §4.1)
├── prototipos-v2/                prototipos HTML/CSS v2 capturados a Figma
├── infra/                        Docker en WSL (docker-wsl/), docker-compose, Keycloak realm export, respaldos, Dokploy/Traefik, observabilidad
├── tests/                        pruebas del sistema con pytest y Playwright (Python): prototipos/, infra/ y e2e/
├── tools/
│   ├── docs/                     generar_indice.py: índice de la especificación (docs/indice-spec.md)
│   ├── git/                      revisar_paralelo.py: ramas abiertas, archivos en dos ramas y siguiente número de specs/
│   ├── notify/                   avisos a Slack y resumen de sprint
│   ├── plantuml/                 plantuml.jar (no versionado)
│   └── usuarios/                 baja temporal de cuentas, hasta la pantalla de CU-19 US6
├── .claude/
│   ├── agents/                   subagentes especializados (ver §5)
│   ├── skills/                   /historia, /nuevo-modulo, /nuevo-caso-uso, /pantalla-crud, /feature-android, /speckit-*…; frontend-design y webapp-testing copiadas de anthropics/skills (6e83444)
│   └── settings.json             hooks de avisos, formato, pruebas y verificación de módulos
├── .specify/                     constitución y plantillas de Spec Kit (ADR-013)
└── docs/                         especificación, diseño, dirección visual, ADRs, UML, índice
```

Cada carpeta de primer nivel tiene su README o su `CLAUDE.md` con lo que contiene y quién la edita. `backend/`, `web/` y `mobile/` arrancan solo con su `CLAUDE.md`; sus esqueletos de compilación se crean en el Sprint 2 (§7).

Claude se abre siempre en la carpeta de la base, para que los agentes vean las tres partes. Una historia se integra primero en la base (contrato y backend) y después en la web y la app, con un PR por repositorio enlazados entre sí.

---

## 3. Flujos de trabajo paralelos (workstreams)

| Stream | Responsable | Agentes de apoyo | Entregas por sprint |
|---|---|---|---|
| A. Plataforma y DevOps | QA/DevOps | `devops-agent` | CI/CD, entornos, Keycloak, observabilidad, backups |
| B. Backend de dominio | 2 backend | `backend-implementer` ×2–3 | Casos de uso, persistencia, eventos, API |
| C. Web Angular | Frontend | `angular-implementer` ×1–2 | Pantallas del ERP desde el sistema de diseño |
| D. App Kotlin | Android | `android-implementer` ×1–2 | POS, inventario, sincronización, voz, proyecciones |
| E. Calidad | QA | `qa-engineer`, `reviewer` | Pruebas E2E, contrato, carga, resiliencia |
| F. Producto y diseño | PO + diseño | `analista-requisitos`, `spec-writer`, `ux-designer` | Requisitos levantados y validados, documentos coherentes, historias con criterios, prototipos Figma |
| G. Arquitectura y modelamiento | Tech Lead | `arquitecto`, `disenador-sistema`, `contract-designer` | Arquitectura por fase, ADR, modelos de dominio y datos, UML, contratos |
| H. Marketing y leads (prioridad temprana) | 1 full stack + responsable de marketing del negocio | `backend-implementer`, `angular-implementer`, `contract-designer`; `android-implementer` solo en S9; `security-reviewer` en webhooks y bot | Campañas, leads por WhatsApp (las demás redes, después de ERP 1.0), bot de IA que califica, deriva y solicita separaciones con adelanto, asignación, atribución, contactos clasificados, segmentos, remarketing y panel (`01` §7.2.1, `02` §13) |

### 3.1 Ritmo dentro de un sprint
```text
Semana previa  F: historias refinadas + criterios Gherkin + prototipo Figma aprobado
Día 1          Planning; contratos del sprint congelados (PR en contracts/ revisado por B, C, D)
Día 1–2        Generar clientes (Angular/Kotlin) y mocks desde el contrato; scaffolding
Día 2–8        B, C y D implementan en paralelo contra el contrato/mocks
               Agentes toman historias "listas para agente"; humanos las complejas
Día 6–8        Integración continua real (mocks → staging) en cuanto cada endpoint está
Día 9          Pruebas E2E y de resiliencia en staging; corrección
Día 10         Review con usuarios + Retro (incluye métricas de agentes)
```

### 3.2 Camino crítico de la Fase 1
```text
S2 Fundaciones ─▶ S3 Seguridad ─▶ S4 Catálogo ─▶ S5 Inventario I ─┬─▶ S8 Recepción ─▶ S9 POS ─▶ S10 Comprobantes ─▶ S12 Offline ─▶ S14 Go-live
                                                                   └─▶ S6 Inventario II
S7 Compras (paralelo a S6) ─▶ S8
S11 Garantías depende de S9 (venta) y S8 (recepción)
S13 Voz depende de S9 (POS); puede prototiparse desde S9 en el stream D
S13 Comisiones depende de S9 (vendedor en la venta) y S10 (devoluciones); S14 Liquidación depende de S13
```
**Adelantos posibles sin romper dependencias:**
- El stream D construye el **motor de sincronización** (Room, cola, WorkManager, idempotencia) desde S5 con datos de catálogo, no espera a S12. En S12 solo se agregan venta offline y numeración de contingencia.
- El **parser de voz** es una librería Kotlin pura con pruebas; se desarrolla en paralelo desde S7 con el conjunto de 200 frases.
- Los **comprobantes** se construyen en S10 y S12 con el modelo genérico de ADR-007: XML firmado en el backend con un certificado de prueba y la OSE simulada de `contracts/mocks/`. La integración con la OSE real es una historia aparte, apenas estén la OSE, el certificado y la validación del contador, y debe quedar probada antes de la salida a producción (S14).
- La **producción con alta disponibilidad** de ADR-015 también es requisito del S14: el primer servidor de producción se arma en S5 para el piloto de marketing del S6; la compra del segundo se aprueba antes del S12, y en S12 y S13 el stream A arma el clúster, la réplica de PostgreSQL y los respaldos a B2, con el simulacro de caída y la prueba de restauración.
- El **motor de garantías** (cálculo de plazos y estados) es dominio puro: se implementa con TDD desde S6 sin esperar a ventas.
- El **motor de remuneraciones** (esquemas fijo, porcentaje y mixto; tasas por precedencia; tramos; prorrateo; complemento a la RMV, apagado por defecto) también es dominio puro: se implementa con TDD desde S7 con tablas de ejemplos validadas por el contador. Así en S13 solo se conecta a los eventos de venta.

**Stream H (marketing y leads) fuera del camino crítico:** corre en paralelo con capacidad propia y solo consume API públicas ya planificadas.
```text
H1 Trámite de WhatsApp en Meta + ADR-016 ─▶ H2 módulo marketing ─▶ H3 campañas y bandeja (con S3 permisos) ─▶ H4 WhatsApp ─▶ H5 bot v1 (con S4 catálogo + importación temprana)
  ─▶ H6 atribución = H-M1 piloto por WhatsApp ─▶ H7 asignación + solicitud de separación ─▶ H8 contactos ─▶ H9 conversión (con S9 POS, único punto de contacto con el stream D)
  ─▶ H10 panel + segmentos ─▶ H11 separación con adelanto (con S10 comprobantes) ─▶ H12 evaluación + remarketing = H-M2 ─▶ H13 privacidad ─▶ H14 salida con ERP 1.0
  ─▶ después de ERP 1.0: trámites y conexión de Messenger, Instagram y TikTok
```
Requisitos del stream H hacia otros streams: A habilita producción para el módulo `marketing` antes del S6, con el primer servidor de producción armado en S5 (ADR-015); B publica la API de catálogo y precios en S4 y la de stock en S5; D agrega "Mis leads" y el reconocimiento del lead en el cobro en S9; en S11 el stream H implementa el agregado `Separation` en `sales` y "Cobrar separación" en el POS, con revisión del responsable de B y de D, y usa las reservas (S6), los pagos con billetera (S9) y los comprobantes (S10) ya entregados. Si H se atrasa, se mueven sus hitos, nunca los del POS.

Con estos adelantos se estima recuperar **1,5–2 sprints** de la Fase 1 (que podrían convertirse en un sprint de amortiguación antes del go-live).

### 3.3 Orden de los prototipos para ERP 1.0
Cada prototipo se aprueba la semana antes de su sprint (§3.1). La fecha es el último día para aprobarlo sin frenar el desarrollo. Orden propuesto el 2026-12-07; el negocio eligió empezar por la venta.

| Orden | Prototipo | Aprobar hasta | Estado |
|---|---|---|---|
| 1 | Acceso, perfiles y usuarios (CU-08, CU-09 y CU-19) | 29/01/2027 | Aprobado el 2026-12-15 |
| 2 | Venta completa en caja, con descuentos y sin internet (CU-01, CU-02, CU-03, CU-09 y CU-17) | 23/04/2027 | Aprobado el 2026-12-08 |
| 3 | Abrir y cerrar caja | 23/04/2027 | Aprobado el 2026-12-22 |
| 4 | Inventario | 26/02/2027 | Aprobado el 2026-12-08 |
| 5 | Compras y recepción con escáner | 26/03/2027 | Aprobado el 2026-12-22 |
| 6 | Colaboradores y tipo de sueldo | 23/04/2027 | Aprobado el 2026-12-22 |
| 7 | Devoluciones, cambios y anulaciones | 07/05/2027 | Aprobado el 2026-12-22 |
| 8 | Garantías y servicio técnico | 21/05/2027 | Garantías, aprobada el 2026-12-22; servicio técnico, aprobado el 2026-12-22 |
| 9 | Cobro de una separación (CU-23) | 21/05/2027 | Aprobado el 2026-12-22 |
| 10 | Ventas sin internet que chocan al enviarse (CU-02 y CU-12) | 04/06/2027 | Aprobado el 2026-12-22 |
| 11 | Panel de marketing | 07/05/2027 | Aprobado el 2026-12-23, con la primera versión para el piloto |
| 12 | Contactos y segmentos (CU-24) | 09/04/2027 | Aprobado el 2026-12-23 |
| 13 | Comisiones y finanzas | 18/06/2027 | Aprobado el 2026-12-23 |
| 14 | Reportes, proyecciones y pago de sueldos (CU-13, CU-16) | 02/07/2027 | Aprobado el 2026-12-23 |
| 15 | Cobro de una reparación en la caja (RF-SRV-07, CU-14) | 21/05/2027 | Aprobado el 2026-12-23 |
| 16 | Auditoría (RF-SEC-10) | 29/01/2027 | Aprobado el 2026-12-23 |
| 17 | Tiendas y almacenes (RF-INV-01) | 26/02/2027 | Aprobado el 2026-12-23 |

- Del 1 al 5 van antes del 7 de enero de 2027, para probarlos con la gente de tienda del 7 al 12 (Sprint 1). La venta va antes que el inventario porque de ella salen la devolución, la separación, la venta sin internet y la voz.
- Del 11 al 14 no frenan la caja. Pueden esperar a después de ERP 1.0: configurar el bot, comparar cotizaciones, panel de garantías y sugerencias de reposición.
- Del 15 al 17 se agregaron el 2026-12-23, al comparar los requisitos obligatorios con las pantallas dibujadas. El número es el orden en que entraron; manda la fecha, así que Auditoría va antes que Tiendas y almacenes.
- El hito H-M1 (26/03) pide contar leads por canal y campaña: lo cubre la primera versión del panel, que se construye en el Sprint 6. El panel completo (RF-MKT-15) sigue en el Sprint 10.

---

## 4. Definición de "historia lista para agente"

Un agente rinde bien cuando la historia es pequeña, verificable y con contexto explícito. Plantilla (en el issue de GitHub):

```markdown
## Historia
Como almacenero quiero registrar una transferencia entre almacenes para mover stock.

## Contexto
Módulo: inventory · Contrato: contracts/openapi/admin-api.yaml#/paths/~1transfers
Diagramas: docs/uml/04-clases-dominio.puml · Requisitos: RF-INV-06

## Criterios de aceptación (Gherkin)
Escenario: transferencia de unidad serializada
  Dado una unidad IMEI 3569... DISPONIBLE en el almacén A
  Cuando el almacenero crea una transferencia de A a B con esa unidad
  Entonces la unidad queda EN_TRÁNSITO y se registra un movimiento de salida en A

## Fuera de alcance
Recepción en destino (historia INV-061)

## Checklist técnico
- [ ] Caso de uso + puerto + adaptador JPA + migración Flyway
- [ ] Permiso `transfer:create` y filtro por sucursal
- [ ] Auditoría
- [ ] Validación en el formulario y en el servidor con las reglas del contrato; `422` con errores por campo (RNF-29)
- [ ] Pruebas: unitaria de dominio, integración con Testcontainers (incluye datos inválidos enviados directo a la API), contrato
```

**Etiquetas:** `agent-ready` (agente puede tomarla), `human-only` (diseño de dominio nuevo, seguridad, decisiones de UX, integraciones con normativa), `pair` (agente propone, humano completa).

Regla de tamaño: si la historia toca más de un módulo o más de ~400 líneas esperadas, se divide.

### 4.1 Especificación en el repositorio con Spec Kit (ADR-013)
Desde el 3 de diciembre de 2026 el desarrollo es guiado por especificaciones con **GitHub Spec Kit v1.4.7**. El issue queda como resumen y enlace; la fuente de verdad de cada historia es su carpeta `specs/<NNN>-<id>-<slug>/`:

| Paso | Comando | Responsable | Resultado |
|---|---|---|---|
| Especificar | `/speckit-specify` con `-ShortName <id>-<slug>` | `spec-writer` | `spec.md`: historia, contexto, escenarios Gherkin con ID, fuera de alcance |
| Aclarar (si hay dudas) | `/speckit-clarify` | `spec-writer` + negocio | Preguntas respondidas dentro de `spec.md` |
| **Aprobar** | — | Persona | Especificación aprobada (aviso en Slack) |
| Planificar | `/speckit-plan` | `arquitecto`, `disenador-sistema`, `contract-designer` | `plan.md`, contrato, modelo de datos (`data-model.md`), verificación de la constitución |
| Dividir | `/speckit-tasks` | `arquitecto` | `tasks.md` ordenado por dependencias |
| Revisar coherencia | `/speckit-analyze` | `reviewer` | Informe sin contradicciones entre especificación, plan y tareas |
| Implementar | `/speckit-implement` dentro de `/historia` | Implementadores | Un commit atómico por tarea en `feat/<historia>` |

La constitución (`.specify/memory/constitution.md`) resume los principios no negociables de `CLAUDE.md` y todo plan se verifica contra ella. Los requisitos generales (RF, RNF, CU, RN) siguen en `docs/01`; la carpeta de la historia los cita por ID. El piloto es CU-17 (autenticación del vendedor) antes del Sprint 1.

---

## 5. Agentes y herramientas

### 5.1 Subagentes especializados (`.claude/agents/`)
| Agente | Rol | Herramientas permitidas |
|---|---|---|
| `analista-requisitos` | Levantamiento con método (cuestionarios, entrevistas, talleres, observación, análisis documental, validación), RF/RNF/CU/RN en `docs/01` y revisión y normalización de la coherencia entre documentos | Lectura de todo; escritura en `docs/` y `docs/levantamiento/` |
| `arquitecto` | Arquitectura de cada proyecto o fase (atributos de calidad, ADD, C4, riesgos, funciones de aptitud), decisiones técnicas transversales, ADRs, nuevos módulos, división del trabajo por módulo | Lectura de todo; escritura en `docs/` |
| `disenador-sistema` | Diseño detallado: modelo de dominio y de datos, eventos, estados, secuencias y UML; `data-model.md` de cada historia | Lectura de todo; escritura en `docs/02`, `docs/uml/` y `specs/` |
| `spec-writer` | Convierte una necesidad en historia con Gherkin, contrato propuesto y casos borde | Lectura de docs y contratos; escritura en la especificación |
| `contract-designer` | Propone cambios OpenAPI/eventos coherentes con el estilo existente | Lectura/escritura en `contracts/` |
| `backend-implementer` | Implementa un caso de uso hexagonal con pruebas | Edición en `backend/`, Maven, Docker (Testcontainers) |
| `angular-implementer` | Implementa pantallas desde Figma + contrato | Edición en `web/`, pnpm, Figma MCP (lectura) |
| `android-implementer` | Implementa features Compose/Room/WorkManager | Edición en `mobile/`, Gradle, emulador |
| `qa-engineer` | Matriz criterio a prueba, pruebas faltantes, E2E Playwright, resiliencia offline, reporte de bugs | Edición solo en carpetas de prueba |
| `reviewer` | Revisa PRs: límites de módulos, seguridad, permisos, auditoría, pruebas | Solo lectura + comentarios |
| `security-reviewer` | Revisión enfocada (autenticación, autorización, inyección, secretos) | Solo lectura |
| `devops-agent` | CI/CD, Dockerfiles, compose, paneles | Edición en `infra/`, `.github/` |
| `ux-designer` | Prototipos HTML v2, verificación con Playwright y captura a Figma | Edición en `prototipos-v2/`, `tests/prototipos/`, Figma |

Definiciones en `.claude/agents/*.md` (creadas el 3 de diciembre de 2026). Los revisores y el arquitecto usan el modelo más capaz; los implementadores, uno más rápido.

### 5.2 Comandos/skills de andamiaje
| Comando | Genera |
|---|---|
| `/nuevo-modulo <nombre>` | Paquete Modulith con `api/domain/application/infrastructure`, `package-info`, esquema Flyway, prueba de módulo |
| `/nuevo-caso-uso <módulo> <nombre>` | Puerto de entrada, servicio, comando, prueba unitaria y de integración, permiso y auditoría |
| `/endpoint <operationId>` | Controlador desde el contrato, mapeo de errores, prueba de contrato |
| `/pantalla-crud <entidad>` | Lista + filtros + formulario Angular con los componentes `ts-` de la librería `ui` (estilos propios y CDK), permisos y estados vacíos/error |
| `/feature-android <nombre>` | Módulo Gradle con pantalla Compose, ViewModel, repositorio offline-first y pruebas |
| `/historia <id>` | Lee la historia (`specs/<NNN>-<id>-<slug>/` y, si existe, el issue), sigue el flujo de Spec Kit, crea rama/worktree, implementa, ejecuta pruebas y abre PR (solo la invoca una persona) |
| `/adr <número o título>` | Registro de decisión en `docs/adr/` y fila en la tabla de ADRs del diseño |
| `/levantar-requisitos <proceso>` | Plan de levantamiento, mapa de interesados y, desde plantillas, cuestionario, guía de entrevista, taller, ficha de observación y acta de validación en `docs/levantamiento/`; requisitos trazables en `docs/01` |
| `/revisar-consistencia [alcance]` | Informe de inconsistencias (IDs, glosario, valores, calendario, diseño, comandos, versiones) y su corrección en commits atómicos |
| `/modelar-sistema <historia o flujo>` | Modelo de dominio y de datos, eventos, estados y secuencias en `docs/02`, `docs/uml` (con SVG) y `data-model.md` |
| `/disenar-arquitectura <proyecto o fase>` | Escenarios de atributos de calidad, iteraciones ADD, vistas C4 y de despliegue, evaluación de riesgos, funciones de aptitud y ADR |
| `dominio-techstore` | Referencia de reglas de negocio y convenciones; la cargan todos los agentes |

Están en `.claude/skills/<nombre>/SKILL.md`, junto con las `speckit-*` de Spec Kit (§4.1), que se actualizan con `specify` y no se editan a mano. Se suman a las ya instaladas: `frontend-design` y `webapp-testing` (anthropics/skills) y las generales de Claude Code (`code-review`, `security-review`, `simplify`, `superpowers:test-driven-development`, `superpowers:systematic-debugging`, `superpowers:writing-plans`).

### 5.3 Hooks y guardas automáticas (`.claude/settings.json` + CI)
- Al editar: formateo (Spotless, ktlint, Prettier).
- Antes de terminar una tarea (los mismos comandos de la definición de terminado de `CLAUDE.md`): backend `mvn test` (incluye `ApplicationModules.verify()` y ArchUnit); web `pnpm lint` y `pnpm test`; app `./gradlew testDebugUnitTest ktlintCheck detekt`; y, si tocó pantallas, las pruebas de navegador de §5.6.
- Bloquear ediciones en `contracts/` fuera del agente autorizado (`contract-designer`) y en archivos de secretos.
- CI obligatorio para fusionar: pruebas, verificación de módulos, ArchUnit, análisis de dependencias, ZAP (staging), cobertura ≥ 80 % en dominio e índice de la especificación al día (`python tools/docs/generar_indice.py --check`).
- Imágenes de contenedor: se construyen solo en GitHub Actions y se publican en `ghcr.io` con el SHA del commit (más `vX.Y.Z` en las versiones). Los servidores solo las descargan (ADR-015, `docs/02` §11).
- **Avisos a Slack (ya configurado):** los hooks `Notification` (Claude espera permiso o respuesta) y `Stop` (Claude terminó un turno) ejecutan `tools/notify/slack-notify.ps1`, que publica en el canal privado `#techstore-avisos` (`C0CP39JN1CM`) con el webhook de la variable `TECHSTORE_SLACK_WEBHOOK_URL`. Sin la variable, el script no hace nada y no bloquea.
- **CI con tope de dos intentos:** los workflows no usan reintentos automáticos en bucle. Si un job falla, se permite un segundo intento (corrección o reintento manual justificado); si vuelve a fallar, el último paso del workflow (`if: failure()`) publica en Slack con el secreto `SLACK_WEBHOOK_URL` del repositorio y el trabajo se escala a una persona.

### 5.3.1 Versionado y commits
- Git desde el 3 de diciembre de 2026 y tres repositorios desde el 7 (ADR-019), cada uno con `develop` y `main` protegidas; solo se fusiona por PR con CI en verde; con aprobación humana a `main` y, a `develop`, solo si toca rutas críticas (ADR-026).
- **Flujo con `develop`** (ADR-025, desde el 21 de diciembre de 2026): cada rama nace de `develop` y entra a `develop` por PR; en cada versión, un PR de `develop` a `main` con su etiqueta. Un arreglo urgente sale de `main`, entra a `main` y vuelve a `develop` por PR.
- Ramas: `feat/<historia>`, `fix/<id>`, `chore/<tema>` (los cambios solo de documentación van en `chore/<tema>` con commits `docs: ...`).
- **Rama integrada, rama eliminada** (regla del 4 de diciembre de 2026). Al entrar en `develop`, la rama se borra en local y en el remoto, junto con su worktree. Si la historia tiene worktrees de la web o la app, esos se borran antes que el de la base (ADR-019).
  - Antes se comprueba con `git merge-base --is-ancestor <rama> develop`.
  - Una rama con trabajo propio que no está en `develop` ni en `main` no se borra sin que lo decida una persona.
  - Al pasar cada repositorio a GitHub, se activa "Automatically delete head branches".
- **Commits atómicos** con Conventional Commits: un cambio lógico por commit, que compila y pasa sus pruebas; sin mezclar refactor, formato y funcionalidad. Ejemplo: `feat(sales): exigir verificación del vendedor al confirmar (CU-17)`.
- Versiones con SemVer y etiqueta `vX.Y.Z`: `MINOR` por cada incremento de sprint con funcionalidad, `PATCH` por correcciones, `MAJOR` cuando cambie un contrato público de forma incompatible. Cada versión agrega su entrada en `CHANGELOG.md`.
- Los contratos (`contracts/`) llevan su propia versión en el YAML (`info.version`), que sube con cada cambio; un cambio incompatible exige nueva versión del endpoint, no editar la existente.

### 5.3.2 Avisos
Todo aviso va a Slack `#techstore-avisos`, esté o no conectado el responsable; no hay otro canal de avisos. Se avisa al terminar una tarea o historia, al quedar bloqueado o con una pregunta pendiente, con un PR listo para revisar, tras el segundo fallo de CI y en cada despliegue (hecho o fallido). Los mensajes son cortos y nunca llevan secretos, tokens ni datos personales.

**Resumen de cierre de sprint.** Cada viernes de cierre (cada dos semanas, del 15/01/2027 al 07/04/2028, según §7.2 de la especificación) se publica a las 17:00 un resumen con: sprint y fechas, objetivo, commits por tipo (Conventional Commits), versiones etiquetadas, hasta ocho `feat`/`fix` destacados y el objetivo del sprint siguiente. Hoy lo envía la tarea programada de Windows "TechStore - resumen de sprint" con `tools/notify/resumen-sprint.ps1` (si el equipo estaba apagado, se envía al encenderlo). Cuando el repositorio esté en GitHub, `devops-agent` lo reemplaza por un workflow programado que además cuente issues cerrados, PR fusionados y el estado del CI, y se desactiva la tarea local.

### 5.4 Servidores MCP útiles para el desarrollo
| MCP | Uso |
|---|---|
| Figma | Leer prototipos y tokens para generar pantallas Angular/Compose fieles al diseño |
| GitHub | Leer issues/historias, abrir PRs, comentar revisiones |
| PostgreSQL (solo lectura, base de desarrollo) | Que los agentes verifiquen esquemas y datos de prueba |
| Navegador/Playwright | Verificar pantallas en ejecución y capturas para la Review |

### 5.5 Orquestación de sesiones paralelas
```text
                 ┌──────────────────────────────┐
                 │ Sesión orquestadora (Tech Lead)│
                 │ lee el sprint en GitHub Projects│
                 └──────┬──────────┬────────────┘
         historia agent-ready     │
          ┌──────────┼────────────┼──────────────┐
          ▼          ▼            ▼              ▼
   worktree A   worktree B    worktree C     worktree D
   backend:INV  backend:PUR   web:pantallas  mobile:sync
   (agente)     (agente)      (agente)       (humano+agente)
          │          │            │              │
          └──── PR ──┴──── PR ────┴───── PR ─────┘
                         ▼
          CI + reviewer agent + revisión humana obligatoria
                         ▼
               develop → staging
                         ▼  PR por versión
                   main → producción
```
Reglas:
- **Un agente por conjunto de archivos**: nunca dos agentes en el mismo módulo a la vez (evita conflictos).
- Cada agente trabaja en su propio **git worktree** y rama `feat/<historia>`; si la historia toca la web o la app, sus worktrees van dentro del de la base (ADR-019).
- Límite de trabajo en curso: máx. 2 PR de agente abiertos por humano revisor.
- El agente no fusiona; un humano aprueba.

### 5.6 Pruebas de navegador con Playwright (Python)
Herramienta acordada para el testeo en navegador del proyecto: **Playwright para Python con Chromium**, la misma que usa la skill `webapp-testing` de los agentes.

```powershell
pip install playwright
playwright install chromium
```

| Uso | Cómo |
|---|---|
| Prototipos v2 (ya disponible) | `python tests/prototipos/verificar_prototipos.py`: levanta su propio servidor, abre las 9 pantallas en Chromium sin interfaz y guarda capturas en `tests/prototipos/capturas/` |
| Pruebas de humo del ERP web (desde el Sprint 3) | Mismo patrón contra `ng serve` o el entorno de staging: inicio de sesión de prueba, menú y acciones según el perfil, pantallas sin errores de consola |
| E2E de casos de uso críticos | CU-01 venta con IMEI, CU-05 consulta de garantía, CU-14 orden de servicio, CU-16 liquidación (un vendedor fijo, uno por porcentaje y uno mixto, con una devolución), CU-17 autenticación del vendedor (PIN correcto, PIN errado cinco veces, verificación caducada, venta compartida), CU-18 comisión ganada individual (un vendedor no ve la de otro) y CU-19 perfiles (un perfil sin una acción no ve su botón ni puede llamarla; un designado no otorga más de lo que tiene); datos semilla del backend con Testcontainers |
| Capturas para la Review | El subagente `qa-engineer` adjunta las capturas al PR |

Qué verifica hoy el script de prototipos (y sirve de base para las pruebas de las pantallas Angular):
- Tamaño exacto de cada pantalla, sin elementos que se salgan del marco ni textos recortados.
- Sin errores de consola ni recursos locales rotos (las fuentes de Google y el script de Figma se toleran si no hay internet).
- Reglas de texto de la dirección visual: sin «·», sin flechas, sin mayúsculas forzadas.
- Regla de garantía con 13 marcas (12 meses).
- Ticket del POS: suma de líneas = total, base gravada + IGV 18 % = total y el botón Cobrar muestra el mismo importe.

En CI se ejecuta en la base; una falla bloquea la fusión. Nota para Windows: el ayudante `with_server.py` de la skill deja procesos de servidor huérfanos, por eso el script levanta su propio servidor en un hilo.

---

## 6. Aceleradores técnicos

| Acelerador | Ahorro |
|---|---|
| Clientes generados (OpenAPI Generator) para Angular y Kotlin | Elimina el código de acceso a API escrito a mano |
| Mocks desde contrato (Prism) | Frontend y móvil no esperan al backend |
| Testcontainers + datos semilla realistas (catálogo de 500 productos, 2 000 unidades) | Pruebas de integración fiables desde el día 1 |
| Spring Modulith (eventos, verificación, documentación de módulos) | Menos infraestructura propia |
| Keycloak (en vez de construir login/MFA) | ~1 sprint |
| Librerías de componentes `ui` (estilos propios y CDK) y `:core:designsystem` + plantillas de pantalla (RNF-23) | Pantallas CRUD en horas y sin divergencias visuales |
| Sistema de diseño en Figma con tokens exportados | UI consistente sin rediseñar cada pantalla |
| Feature flags (p. ej. Togglz/Unleash) | Se integra temprano y se activa cuando está lista |
| Entorno efímero por PR (opcional, Docker en staging) | Revisión funcional más rápida |

---

## 7. Plan de arranque (Sprints 1–2)

| Día | Producto / diseño | Plataforma | Backend | Web | Móvil |
|---|---|---|---|---|---|
| S1 d1–3 | Talleres de procesos en tienda, personas | Repositorios base, web y app, CLAUDE.md, CI vacío | ADRs 001–006 | Estructura de workspace | Estructura multi-módulo |
| S1 d4–7 | Validar prototipos Figma con usuarios | docker-compose (Postgres, Keycloak, MongoDB; SeaweedFS llega con el catálogo) | Plantilla de módulo + `/nuevo-caso-uso` | Librería `ui` con tokens v2 y layout | `:core:designsystem` con tema Compose desde tokens v2, navegación |
| S1 d8–10 | Backlog Fase 1 con etiquetas `agent-ready`; **stream H: trámite de WhatsApp en Meta enviado, ADR-016 aceptado, presupuesto del LLM (Claude) fijado** | Staging en el VPS del panel de Dokploy, con doble factor y acceso por Tailscale (ADR-015) | Contratos v0 (ingreso y datos del usuario) | Shell con login BFF simulado | Login AppAuth contra Keycloak local |
| S2 | Historias de S3–S4 refinadas | Observabilidad, backups, secretos, WAF Coraza en solo detección en staging (ADR-018) | Modulith + seguridad base + auditoría | Shell real + primera pantalla con componentes `ui` | Room + esqueleto de sincronización (el motor completo avanza desde S5, §3) |

Salida del Sprint 2 = **H1 esqueleto andante** (login en web y app, datos reales desde staging).

---

## 8. Métricas de la orquestación

| Métrica | Objetivo | Revisión |
|---|---|---|
| Lead time por historia | ≤ 3 días | Retro semanal |
| % historias `agent-ready` resueltas por agente sin retrabajo mayor | ≥ 60 % | Por sprint |
| PRs de agente rechazados por violar arquitectura | < 10 % | Por sprint |
| Defectos escapados a staging por sprint | Tendencia a la baja | Por sprint |
| Frecuencia de despliegue a staging | Diaria | Continua |
| Tasa de fallos de cambio (DORA) | < 15 % | Mensual |
| Velocidad real vs. planificada | Recalibrar calendario en S4 y S8 | Hitos |

---

## 9. Riesgos de acelerar con agentes y cómo controlarlos

| Riesgo | Control |
|---|---|
| Código inconsistente entre agentes | CLAUDE.md por carpeta, plantillas obligatorias, verificación de módulos en CI |
| Errores sutiles en reglas de negocio | Criterios Gherkin como pruebas ejecutables; dominio crítico (garantías, sync, comprobantes, remuneraciones) en modo `pair` |
| Seguridad debilitada | `security-reviewer` + revisión humana en todo PR que toque `identity`, `sync`, `invoicing` |
| Cuello de botella en revisión humana | Límite de WIP, PRs pequeños, revisión de agente previa |
| Dependencia excesiva de una persona | ADRs, documentación generada y rotación de revisores |
| Fuga de secretos en contexto de agentes | Secretos fuera del repo, hooks que bloquean lectura de `.env` reales |
| Bot de leads que inventa precios o promete descuentos | Datos solo por herramientas del ERP, filtro de salida en el caso de uso, evaluación de 200 conversaciones en CI (RNF-26) y revisión de `security-reviewer` en el stream H |
| El stream H quita capacidad al camino crítico | Capacidad propia; WIP limitado; sus dependencias con otros streams fijadas en §3.2 |
