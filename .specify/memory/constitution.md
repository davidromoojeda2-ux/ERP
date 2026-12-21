# Constitución de TechStore ERP

ERP omnicanal para una tienda de tecnología en Perú: backend Spring Boot + Spring Modulith, ERP web Angular, app Kotlin para POS, inventario y proyecciones. Esta constitución rige toda especificación, plan, lista de tareas e implementación hecha con Spec Kit. Las reglas operativas detalladas están en `CLAUDE.md`; los requisitos de producto, en `docs/01-especificacion-tecnica.md`; la arquitectura, en `docs/02-diseno-sistema.md`.

## Principios

### I. Especificación primero (NO NEGOCIABLE)
Ningún comportamiento se implementa sin una especificación aprobada en `specs/<NNN>-<id>-<slug>/spec.md`. Si el código debe comportarse distinto, primero cambia la especificación (y, si corresponde, `docs/01`) y después el código. Cada especificación cita los IDs que cubre (RF, RNF, CU, RN) y expresa sus criterios de aceptación como escenarios Gherkin (Dado / Cuando / Entonces). Una persona aprueba `spec.md` antes de `/speckit-plan`.

### II. Contrato primero
Toda operación HTTP o evento nace en `contracts/` (OpenAPI y esquemas de eventos) antes de implementarse; el plan enumera las operaciones y eventos que agrega o cambia. Un cambio incompatible exige una nueva versión del endpoint. Nada de endpoints ni campos que no estén en el contrato.

### III. Módulos con límites claros
Cada funcionalidad pertenece a un módulo de Spring Modulith con estructura hexagonal (api, domain, application, infrastructure). Los módulos se comunican solo por API pública o eventos del outbox; el dominio no depende de Spring ni de JPA. Si una funcionalidad toca más de un módulo, el plan la divide o justifica el cruce.

### IV. Pruebas primero (NO NEGOCIABLE)
TDD: cada escenario Gherkin tiene al menos una prueba que falla antes de implementar y pasa al terminar, nombrada con su ID (por ejemplo `CU-17-E3`). Pruebas unitarias de dominio (cobertura ≥ 80 %), integración con Testcontainers, contrato, verificación de módulos y, si hay pantallas, navegador con Playwright para Python.

### V. Reglas del negocio peruano
Dinero con `BigDecimal`/`Money`; IGV 18 % incluido en el precio; zona horaria `America/Lima`. Cada venta exige la autenticación de cada vendedor atribuido (RF-SEC-13) y el reparto entre vendedores suma 100 %. Comprobantes electrónicos según SUNAT/OSE. Datos personales según la Ley 29733.

### VI. Seguridad y auditoría
Cada perfil accede solo a los módulos y acciones que el Administrador le asigna (RF-SEC-15; denegación por defecto, RN-23). Todo caso de uso declara su permiso `recurso:acción` del catálogo de su módulo; la interfaz muestra solo lo permitido, pero decide el servidor. Lo mismo con los datos: el cliente los valida para avisar al instante y el servidor los revalida todos, en línea o por sincronización, con las reglas del contrato; ninguna regla existe solo en el cliente (RNF-29). Permiso en la capa de aplicación y filtro por sucursal; auditoría encadenada en acciones sensibles; idempotencia en toda operación reintentable. El PIN nunca se dicta por voz, ni viaja ni se guarda en claro. Sin secretos ni datos personales en código, logs, especificaciones o avisos.

### VII. Offline primero en la app
La app lee de Room y escribe operaciones sincronizables; el servidor revalida todo lo que llega por sincronización. Toda especificación de la app define su comportamiento sin conexión y la resolución de conflictos.

### VIII. Simplicidad
Se construye lo que pide la especificación y nada más (YAGNI). Toda complejidad adicional (nuevo módulo, nueva dependencia, nuevo patrón) se justifica en la sección de complejidad del plan o en un ADR.

### IX. Componentes reutilizables y buenas prácticas
Las vistas se arman con componentes compartidos: librería `ui` en la web y `:core:designsystem` en la app, con los tokens de la dirección visual v2 (RNF-23). Antes de crear un componente se busca uno existente; lo que se repite en dos pantallas pasa a la librería. El código sigue SOLID, los nombres del glosario y las puertas de calidad de RNF-24 (análisis estático, complejidad, duplicación, dependencias). El plan indica qué componentes reutiliza y cuáles agrega a la librería.

## Flujo de trabajo

1. **Especificar:** `/speckit-specify` con `-ShortName <id>-<slug>` (por ejemplo `cu-17-verificar-vendedor`) crea `specs/<NNN>-<id>-<slug>/spec.md`. Agente `spec-writer`. Usa `/speckit-clarify` si hay ambigüedades; si faltan datos del negocio, antes `analista-requisitos` hace el levantamiento (`/levantar-requisitos`).
2. **Aprobar:** una persona aprueba la especificación.
3. **Planificar:** `/speckit-plan` (agentes `arquitecto`, `disenador-sistema` y `contract-designer`): módulos, contrato, eventos, datos, riesgos y verificación de esta constitución.
4. **Dividir:** `/speckit-tasks`; luego `/speckit-analyze` para comprobar coherencia entre especificación, plan y tareas.
5. **Implementar:** `/speckit-implement` dentro de `/historia`, en la rama `feat/<historia>`, una tarea por commit atómico con Conventional Commits.
6. **Revisar:** `reviewer` (y `security-reviewer` si aplica) verifica que el código cumpla la especificación y esta constitución.

## Calidad, versionado y avisos

- CI obligatorio para fusionar; máximo dos intentos ante fallas, después se detiene y se escala a una persona.
- Cada historia entra a `develop` por PR, y `develop` entra a `main` por PR en cada versión (ADR-025). Las dos ramas protegidas y todo PR con la verificación en verde. A `main` solo entra un PR aprobado por una persona; a `develop`, el que no toca rutas críticas se integra solo y el que las toca necesita la aprobación de su dueño (`.github/CODEOWNERS`, ADR-026). Versiones SemVer con etiqueta en `main` y `CHANGELOG.md`.
- Avisos por Slack en `#techstore-avisos`: especificación lista para aprobar, PR listo, bloqueo, CI fallido tras el segundo intento, cierre de sprint.
- La documentación y los diagramas se actualizan cuando cambia el comportamiento o el diseño, y se mantienen coherentes entre sí (`/revisar-consistencia` al cerrar cada sprint).

## Gobierno

Esta constitución prevalece sobre cualquier otra práctica en el flujo de Spec Kit. Cambiarla exige un PR con justificación, aprobación humana, nueva versión (SemVer: MAJOR si elimina o redefine un principio, MINOR si agrega uno, PATCH si aclara) y, si afecta la arquitectura, un ADR. Todo plan incluye una verificación explícita contra estos principios y todo PR la revisa.

**Versión**: 1.1.4 | **Ratificada**: 2026-12-03 | **Última modificación**: 2026-12-21

Historial: 1.1.4 aclara que los PR no críticos entran solos a `develop` con la verificación en verde, y los críticos y los de `main` con aprobación (ADR-026). 1.1.3 aclara que las historias se integran en `develop` y las versiones en `main` (ADR-025). 1.1.2 aclara en el VI que los datos se validan en el cliente y otra vez en el servidor (RNF-29). 1.1.1 aclara el flujo con los agentes `analista-requisitos` y `disenador-sistema` y la revisión de coherencia al cerrar cada sprint. 1.1.0 agrega el principio IX (componentes reutilizables y buenas prácticas) y precisa el VI con perfiles configurables por módulo y acción (ADR-014).
