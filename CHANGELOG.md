# Changelog

Formato basado en [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/); versiones con [SemVer](https://semver.org/lang/es/). Las entradas se escriben a partir de los Conventional Commits de cada versión.

## [Sin publicar]
### Agregado
- Desarrollo guiado por especificaciones con GitHub Spec Kit v1.4.7 (ADR-013): constitución del proyecto, carpetas `specs/` por historia y skills `/speckit-*`.
- Resumen de cierre de sprint en Slack: `tools/notify/resumen-sprint.ps1` y tarea programada cada dos viernes a las 17:00.
- Perfiles configurables: el Administrador define qué módulos ve cada perfil y qué acciones puede hacer en ellos (RF-SEC-15..19, CU-19, RN-23..27, RNF-22, ADR-014).
- El Administrador puede designar a otros usuarios para administrar perfiles, por sucursal y sin escalada de privilegios (RF-SEC-20, RN-28).
- Componentes reutilizables (`ui` en web, `:core:designsystem` en la app) y buenas prácticas de código con puertas de calidad en CI (RNF-23, RNF-24).
- Agente `analista-requisitos` con las skills `/levantar-requisitos` (plan, mapa de interesados, cuestionario, guía de entrevista, taller, observación y acta de validación) y `/revisar-consistencia` (auditoría y normalización entre documentos).
- ADR-015 (aceptada el 2026-12-04): despliegue en la nube con Dokploy, balanceo con Traefik y réplicas y base gestionada; diagrama `uml/14-despliegue-nube.puml`, que reemplaza a `uml/03-despliegue.puml`. La tienda no tiene servidor local: sin internet opera solo con la app, y el nodo local queda como opción diferida. El ADR y el diagrama se renombraron de "despliegue-hibrido" a "despliegue-nube".
- Agente `disenador-sistema` con la skill `/modelar-sistema` (dominio, datos, eventos, estados, secuencias y UML) y skill `/disenar-arquitectura` para el `arquitecto` (atributos de calidad, ADD, C4, riesgos y funciones de aptitud).
- Índice generado de la especificación (`docs/indice-spec.md`, `tools/docs/generar_indice.py` con `--check`): los agentes buscan el ID o la sección y leen solo ese rango de líneas en lugar de los documentos completos, para ahorrar tokens.
- Marketing y leads por canal con bots de IA en la Fase 1, stream H (ADR-016): especificación v1.6 (§3.12, RF-MKT-01..24, CU-20..24 y sus RN), módulo `marketing` en el diseño v1.4 (§13), stream H en el plan de orquestación v1.2, diagramas de marketing y prototipo `web-campanas`.
- Historia MKT-01 (campañas con código único y enlaces de clic): `specs/002-mkt-01-campanas` con spec, plan, tareas, modelo de datos y contratos propuestos.
- ADR-001 a ADR-012 redactados en `docs/adr/` y enlazados en `docs/02` §12 (diseño v1.6.1): 001 a 003 registran decisiones ya fijadas por el negocio; 004, 005, 006, 008, 009, 010 y 012 quedan en "Propuesta"; 011 espera la validación del contador; 007 (OSE/PSE) queda "Pendiente" hasta el Sprint 7, con los criterios para elegir.

### Cambiado
- Especificación de CU-17 cambiada el 2026-12-05 (ADR-012): 8 PIN fallidos en 24 h sumando todas las cajas bloquean al vendedor en todas; un acierto no borra esos fallos y solo el propio vendedor levanta ese bloqueo con un inicio de sesión completo (FR-015, CU-17-E35 a E37). Especificación v1.7.4 (RF-SEC-14, CU-01 y CU-17).
- ADR-010 aceptada el 2026-12-05: la regla del estado de la garantía vive solo en el dominio Java, que guarda `ends_on` y `expiring_on`; el job diario de las 02:00 corre en Java y hace en PostgreSQL dos `UPDATE` por conjunto con índices parciales y `RETURNING`, y luego refresca la vista materializada del panel. Se descartan los avisos de garantía al cliente; queda la alerta interna de RMA. Especificación v1.7.4 (RF-WAR-10, CU-07), diseño v1.7.4 (§2.3, §2.4, §5.2, §5.3, §10 y §12), ADR-009, ADR-016 y diagramas 04 y 08.
- ADR-006 aceptada el 2026-12-05: la voz del POS usa solo el reconocimiento en el dispositivo, sin respaldo en línea, y el audio nunca sale de la tablet; sin el paquete de voz en español la caja usa la pantalla táctil. Prueba del paquete en las tablets antes del Sprint 13; el intérprete con Claude de RF-VOZ-11 recibe solo texto. Diseño v1.7.4 (§7.1, §7.3 y §12) y diagrama `uml/07-secuencia-comando-voz.puml`.
- ADR-004 y ADR-005 aceptadas el 2026-12-05 con precisiones: Keycloak con base de datos propia, sesión del cliente del POS de 12 h, sincronización autenticada por el dispositivo, sesiones del BFF con `mongodb-spring-session` 4.x, versión de esquema por operación, control de la hora del dispositivo y sin sincronización local entre dispositivos. Diseño v1.7.3 (§3.1, §4.3, §4.4 y §12), ADR-015 y diagrama `uml/06-secuencia-sincronizacion-offline.puml`.
- Backend con Java 25 (LTS) en lugar de "LTS vigente" y Java 21: especificación v1.7.3 (§1.3), `backend/CLAUDE.md` (Spring Boot 4.x y Gradle 9), planes de CU-17 y MKT-01 y entorno local en `CLAUDE.md`.
- ADR-016 actualizada el 2026-12-05: un solo número de WhatsApp Business para el bot de leads, el seguimiento, el remarketing y los avisos transaccionales de `notifications`; las respuestas a un aviso entran como conversación en `marketing`, y la calidad del número compartido se vigila con pausa del remarketing si baja. Especificación v1.7.2 (calendario del stream H) y diseño v1.7.2 (§10).
- ADR-016 actualizada el 2026-12-05: Claude (API de Anthropic) es el proveedor del LLM del bot de leads, con el SDK oficial para Java y los modelos en la configuración versionada del bot; el aviso de privacidad informa el flujo transfronterizo (Ley 29733). Especificación v1.7.2 (calendario del stream H), diseño v1.7.2 (§10) y plan de orquestación v1.2.2.
- ADR-018 (aceptada el 2026-12-05): WAF gratuito con el plugin Coraza de Traefik y el OWASP Core Rule Set, en solo detección en staging desde el Sprint 2 y en bloqueo en producción tras la prueba de rendimiento; CrowdSec como plan B. Diseño v1.7.2 (§3.4 y §12), ADR-015, plan de orquestación v1.2.2, `devops-agent` e `infra/README.md`.
- ADR-017 (aceptada el 2026-12-05): el cliente se identifica sin consulta a servicios externos de padrón, con validación local del formato e ingreso manual, más lectura del DNI con la cámara de la tablet sin conexión. Especificación v1.7.1 (RF-POS-01) y diseño v1.7.1 (§10 y §12).
- ADR-008 aceptada el 2026-12-05 con **Angular Material y Angular CDK** en lugar de PrimeNG, siempre dentro de la librería `ui`: diseño v1.7 (§9), plan de orquestación v1.2.1, `web/CLAUDE.md`, agentes `angular-implementer` y `reviewer`, skill `/pantalla-crud` y plan de MKT-01.
- ADR-009 aceptada el 2026-12-05: un esquema por módulo más el esquema `platform` para tablas técnicas, sin claves foráneas entre esquemas, índices obligatorios con prueba de `EXPLAIN` en las consultas críticas y procedimientos, funciones y vistas almacenadas para lecturas pesadas, con las reglas de negocio en el dominio Java (diseño v1.7 §2.4, `backend/CLAUDE.md`, `backend-implementer`, `reviewer`, `/nuevo-caso-uso`).
- Diseño del sistema v1.6: evento `CampaignChanged` en §2.3 y `priority_sla_minutes` en `marketing.assignment_rule` (RF-MKT-20); especificación v1.7: RF-MKT-17 vuelve a su orden numérico. Hallazgos de `/revisar-consistencia`.
- Estructura del monorepo: carpetas `contracts/` (openapi, events, examples), `infra/`, `tools/scaffold/`, `tools/mocks/` y `tests/e2e/` con su README, y guías `CLAUDE.md` en `backend/`, `web/` y `mobile/`, sin código ni versiones fijadas; plan de orquestación v1.1.1 con el árbol al día.
- La reserva de una unidad o cantidad para una venta en curso vence a los 15 min (parámetro): especificación v1.5.1 (RF-INV-08 y glosario), diseño v1.5.1 y skill `dominio-techstore`.
- Dirección visual v2 con tabla de versión y fecha, como `docs/01` a `docs/03` (hallazgo de `/revisar-consistencia`).
- Regla de ramas: toda rama integrada en `main` se borra en local y en el remoto, junto con su worktree (`CLAUDE.md`, `docs/03` §5.3.1, `/historia`, `/revisar-consistencia`, `devops-agent`).
- Diseño del sistema v1.5: Traefik reemplaza a Nginx; Dokploy gestiona staging y producción, con 2 réplicas del backend, segundo nodo antes del Sprint 33 y PostgreSQL gestionado (ADR-015).
- MongoDB alojado en el VPS reemplaza a Redis para las sesiones del BFF y la caché de autorización (ADR-015); la vida máxima de 60 s se comprueba al leer, no con el índice TTL.
- Las imágenes de contenedor se construyen solo en GitHub Actions y se publican en `ghcr.io`; Dokploy y el VPS solo las descargan por digest (ADR-015, `docs/02` §11).
- Documentación uniformizada: especificación v1.5, diseño v1.3 y plan de orquestación v1.1. "Perfil" reemplaza a "rol"; la autenticación del vendedor y la autorización de supervisor sin conexión pasan al Sprint 12 con la contingencia; el bloqueo del vendedor es por caja con sus eventos; mismos comandos de verificación (con detekt) en `CLAUDE.md`, agentes y plan; `/historia` trabaja desde `specs/`.

## [0.1.0] - 2026-12-03
### Agregado
- Especificación técnica v1.4, diseño del sistema v1.2, plan de orquestación y dirección visual v2.
- Diagramas UML en PlantUML con sus SVG.
- Prototipos v2 (ERP web, POS y app) verificados con Playwright para Python y capturados a Figma, incluidas las pantallas "¿Quién vendió?" y "Mis comisiones".
- Agentes y skills de desarrollo en `.claude/`, reglas en `CLAUDE.md`.
- Reglas de versionado, commits atómicos, tope de dos intentos en CI/CD y avisos por Slack (`#techstore-avisos`) con hooks de Claude Code.
