# Implementation Plan: Entorno local con los tres servicios (H1-01)

**Branch**: `feat/h1-01-entorno-local` | **Date**: 2026-12-08 | **Spec**: [spec.md](spec.md)

**Input**: `specs/006-h1-01-entorno-local/spec.md`, aprobada el 2026-12-08

## Summary

Un script de PowerShell, `infra/compose/entorno.ps1`, con cuatro acciones (iniciar, estado, detener y borrar-datos) sobre un archivo de Docker Compose con PostgreSQL, Keycloak y MongoDB. Genera las contraseñas en el primer inicio y usa puertos propios, solo en `127.0.0.1`. El diseño se probó el 2026-12-08 en un entorno descartable ([research.md](research.md), R8).

## Technical Context

**Language/Version**: PowerShell 5.1 (viene con Windows); Docker Compose 5.8; pruebas en Python 3.12

**Primary Dependencies**: `postgres:18.7-alpine`, `quay.io/keycloak/keycloak:26.8.2`, `mongo:8.0.38`

**Storage**: volúmenes de Docker dentro de WSL2; ninguna carpeta de Windows montada

**Testing**: pytest contra un entorno de prueba aparte (otro proyecto, puertos y contraseñas). Cada prueba cita su `H1-01-E<n>`

**Target Platform**: Windows 10 u 11 con el Docker de `infra/docker-wsl`

**Project Type**: infraestructura de desarrollo, en el repositorio base

**Performance Goals**: 10 min la primera vez y 2 min las siguientes (SC-001). Medido en la prueba: 109 s y 24 s

**Constraints**: WSL2 tiene 4 GB; los tres servicios usan cerca de 1 GB y tienen un tope de 2 GB

**Scale/Scope**: 1 script, 1 archivo de Compose, 1 plantilla, 1 guía y 14 escenarios

## Constitution Check

*Revisado antes de la investigación y después del diseño: pasa.*

| Principio | Cumple | Cómo |
|---|---|---|
| I. Especificación primero | Sí | Spec aprobada el 2026-12-08 |
| II. Contrato primero | No aplica | Sin operaciones HTTP ni eventos. Los comandos están en [contracts/comandos.md](contracts/comandos.md) |
| III. Módulos con límites | No aplica | Sin código del ERP. Base y usuario propios para Keycloak |
| IV. Pruebas primero | Sí | 14 escenarios con prueba automática; E13 además con una persona |
| V. Negocio peruano | No aplica | Sin dinero ni fechas de negocio |
| VI. Seguridad y auditoría | Sí | Contraseñas generadas, fuera de git y sin imprimirse; puertos solo locales; bases separadas |
| VII. Offline primero | No aplica | No toca la app |
| VIII. Simplicidad | Sí | Un script y un archivo de Compose, sin MinIO |
| IX. Componentes y buenas prácticas | Sí | Sin pantallas; PSScriptAnalyzer sin errores |

## Project Structure

```text
specs/006-h1-01-entorno-local/
├── spec.md · plan.md · research.md · data-model.md · quickstart.md · tasks.md
└── contracts/comandos.md

infra/compose/
├── compose.yml
├── entorno.ps1
├── .env.example            # nombres sin valores
├── .env                    # lo genera el script; git lo ignora
└── README.md               # la guía

tests/infra/
├── conftest.py             # entorno de prueba aparte
└── test_h1_01_entorno.py
```

**Structure Decision**: `infra/compose/` es la carpeta prevista en `infra/README.md`. H1-03 agrega el realm en `infra/keycloak/`.

## Riesgos

| Riesgo | Respuesta |
|---|---|
| Las pruebas tocan el entorno de la persona | Proyecto, puertos y archivo de contraseñas distintos; una prueba comprueba que el entorno real no cambió |
| El primer inicio se corta y deja una base a medias | El servicio no llega a estar sano; el mensaje ofrece `borrar-datos` |
| Falta memoria con Testcontainers a la vez | Topes por servicio y, en la guía, detener el entorno si hace falta |

## Complexity Tracking

Sin excepciones.
