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
- Agente `disenador-sistema` con la skill `/modelar-sistema` (dominio, datos, eventos, estados, secuencias y UML) y skill `/disenar-arquitectura` para el `arquitecto` (atributos de calidad, ADD, C4, riesgos y funciones de aptitud).
- Índice generado de la especificación (`docs/indice-spec.md`, `tools/docs/generar_indice.py` con `--check`): los agentes buscan el ID o la sección y leen solo ese rango de líneas en lugar de los documentos completos, para ahorrar tokens.

### Cambiado
- Documentación uniformizada: especificación v1.5, diseño v1.3 y plan de orquestación v1.1. "Perfil" reemplaza a "rol"; la autenticación del vendedor y la autorización de supervisor sin conexión pasan al Sprint 12 con la contingencia; el bloqueo del vendedor es por caja con sus eventos; mismos comandos de verificación (con detekt) en `CLAUDE.md`, agentes y plan; `/historia` trabaja desde `specs/`.

## [0.1.0] - 2026-12-03
### Agregado
- Especificación técnica v1.4, diseño del sistema v1.2, plan de orquestación y dirección visual v2.
- Diagramas UML en PlantUML con sus SVG.
- Prototipos v2 (ERP web, POS y app) verificados con Playwright para Python y capturados a Figma, incluidas las pantallas "¿Quién vendió?" y "Mis comisiones".
- Agentes y skills de desarrollo en `.claude/`, reglas en `CLAUDE.md`.
- Reglas de versionado, commits atómicos, tope de dos intentos en CI/CD y avisos por Slack (`#techstore-avisos`) con hooks de Claude Code.
