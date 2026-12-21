# Feature Specification: Entorno local con los tres servicios (H1-01)

**Feature Branch**: `feat/h1-01-entorno-local` (carpeta `specs/006-h1-01-entorno-local`)

**Created**: 2026-12-07

**Status**: Aprobada por la persona responsable del proyecto el 2026-12-08, con los cuatro supuestos de Assumptions.

**Input**: User description: "Primera de las 23 historias en que se divide el hito H1: tener en el equipo, con un comando, los tres servicios que necesita TechStore."

**Cubre**: avanza FR-014 (sin secretos en los repositorios) y FR-016 (levantar el sistema en el equipo con una guía) de la spec 005; no cierra ninguno, porque faltan el servidor, la web, la app y los datos de ejemplo. Límites: ADR-004 (Keycloak con base y usuario propios), ADR-009 (los esquemas los crea Flyway desde H1-04), ADR-015 (MongoDB con autenticación, solo sesiones y caché) y `infra/README.md` (nunca `latest`, versiones fijadas, sin secretos en git).

**Por qué**: todas las historias siguientes de H1 necesitan una base de datos, el servicio de ingreso y el almacén de sesiones. Si cada persona o agente los arma a mano, quedan versiones y contraseñas distintas y las pruebas no se repiten. Con un comando, el equipo parte del mismo punto.

## User Scenarios & Testing *(mandatory)*

Formato de los escenarios: **Dado** / **Cuando** / **Entonces**, con ID `H1-01-E<n>` que cada prueba debe citar. Quien usa esta historia es la persona que desarrolla y los agentes. Los nombres de los tres servicios se dicen aquí porque son decisiones de ADR y el entregable de la historia: PostgreSQL (la base del ERP y la de Keycloak), Keycloak (el ingreso) y MongoDB (sesiones y caché).

### User Story 1 - Iniciar el entorno con un comando (Priority: P1)

La persona abre una terminal en la carpeta del proyecto, ejecuta un comando y, sin escribir contraseñas ni configurar nada, queda con los tres servicios sanos. Un segundo comando muestra el estado.

**Why this priority**: sin esto no se puede probar nada de H1 en el equipo.

**Independent Test**: en un equipo con Docker encendido y sin datos previos, iniciar el entorno y pedir el estado.

**Acceptance Scenarios**:

1. **H1-01-E1** **Dado** Docker encendido y sin datos previos de este entorno, **Cuando** la persona inicia el entorno, **Entonces** PostgreSQL, Keycloak y MongoDB quedan sanos y el comando lo confirma con el nombre de cada servicio.
2. **H1-01-E2** **Dado** el entorno iniciado, **Cuando** la persona abre la dirección de Keycloak en el navegador del equipo, **Entonces** ve su consola y puede entrar como administrador local con la contraseña generada.
3. **H1-01-E3** **Dado** el entorno ya iniciado, **Cuando** la persona lo inicia otra vez, **Entonces** no se duplica nada, no se pierden datos y el comando confirma que los tres servicios siguen sanos.
4. **H1-01-E4** **Dado** Docker apagado, o un puerto de los tres servicios ocupado por otro programa, **Cuando** la persona inicia el entorno, **Entonces** lee un mensaje en español que dice qué falta o qué puerto está ocupado y cómo resolverlo, y no queda ningún servicio a medias.

---

### User Story 2 - Bases separadas y protegidas (Priority: P1)

El ERP y Keycloak tienen cada uno su base y su usuario. MongoDB exige credenciales. Las contraseñas se generan en el primer inicio y nunca llegan a git.

**Why this priority**: ADR-004, ADR-009 y ADR-015 lo exigen desde el primer día; corregirlo después obliga a migrar datos.

**Independent Test**: intentar entrar a cada base con el usuario de la otra y a MongoDB sin credenciales; luego revisar `git status` con el entorno iniciado.

**Acceptance Scenarios**:

1. **H1-01-E5** **Dado** el entorno iniciado, **Cuando** el usuario de la base de Keycloak intenta entrar a la base del ERP, y el usuario del ERP intenta entrar a la de Keycloak, **Entonces** ambos son rechazados.
2. **H1-01-E6** **Dado** el entorno iniciado, **Cuando** alguien se conecta a MongoDB sin credenciales e intenta leer, **Entonces** MongoDB rechaza la lectura.
3. **H1-01-E7** **Dado** el entorno iniciado por primera vez, **Cuando** se revisan los cambios de git, **Entonces** no aparece ninguna contraseña ni archivo con valores reales; el archivo de contraseñas locales está ignorado y la plantilla del repositorio no trae valores reales.
4. **H1-01-E8** **Dado** una red con otros equipos, **Cuando** uno de ellos intenta conectarse a los puertos de los tres servicios del equipo de la persona, **Entonces** no puede.
5. **H1-01-E9** **Dado** que ya hay datos del entorno pero falta el archivo de contraseñas locales, **Cuando** la persona inicia el entorno, **Entonces** el comando se detiene con un mensaje que explica que sin ese archivo no se puede entrar a los datos existentes y ofrece restaurarlo o borrar los datos; no genera contraseñas nuevas ni borra nada por su cuenta.

---

### User Story 3 - Detener, conservar y borrar los datos (Priority: P2)

La persona detiene el entorno al terminar el día y lo retoma al siguiente con los mismos datos. Cuando quiere empezar de cero, borra los datos del entorno con una confirmación.

**Why this priority**: es el uso diario, pero sin él ya se puede trabajar la primera vez.

**Independent Test**: crear un dato, detener, iniciar y verlo; luego borrar los datos y confirmar que no queda.

**Acceptance Scenarios**:

1. **H1-01-E10** **Dado** el entorno con datos creados (por ejemplo, un usuario en Keycloak), **Cuando** la persona lo detiene y lo inicia, **Entonces** los datos siguen ahí.
2. **H1-01-E11** **Dado** el entorno con datos, **Cuando** la persona pide borrar los datos, **Entonces** el comando le pide confirmar de forma explícita; si no confirma, no borra nada.
3. **H1-01-E12** **Dado** que la persona confirmó el borrado, y que Docker tiene también contenedores y datos de otros proyectos, **Cuando** termina, **Entonces** se borran solo los datos de este entorno y los demás siguen intactos; el siguiente inicio genera contraseñas y datos nuevos.

---

### User Story 4 - Guía con los errores comunes (Priority: P3)

Una guía corta de una página dice cómo iniciar, ver el estado, detener y borrar, y qué hacer ante los errores más comunes. Las historias H1-04 (servidor), H1-08 (web) y H1-12 (app) la completan con su parte.

**Why this priority**: el entorno ya funciona sin guía, pero cada persona nueva perdería tiempo en errores conocidos.

**Independent Test**: una persona que no hizo la historia sigue la guía en un equipo con Docker listo y logra iniciar el entorno sin ayuda.

**Acceptance Scenarios**:

1. **H1-01-E13** **Dado** un equipo Windows con el Docker de WSL2 ya instalado, **Cuando** una persona sigue solo la guía, **Entonces** inicia el entorno y ve los tres servicios sanos sin pedir ayuda.
2. **H1-01-E14** **Dado** cada mensaje de error de H1-01-E4 y H1-01-E9, **Cuando** la persona busca ese mensaje en la guía, **Entonces** encuentra la causa y el paso para resolverlo.

---

### Edge Cases

- Primera vez sin conexión a internet y sin las imágenes descargadas: el comando dice que necesita conexión para descargar y no deja servicios a medias.
- Un servicio no llega a estar sano en el tiempo máximo: el comando lo dice por su nombre, indica cómo ver sus registros y termina con error.
- Una descarga interrumpida: al iniciar de nuevo se completa sin pasos manuales.
- Los comandos no imprimen contraseñas en pantalla ni en los registros del entorno; la persona las lee del archivo local.
- Borrar los datos con el entorno detenido funciona igual que con el entorno iniciado.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE iniciar PostgreSQL, Keycloak y MongoDB en el equipo con un solo comando, con versiones fijadas (nunca `latest`) y una comprobación de salud por servicio.
- **FR-002**: El sistema DEBE mantener dos bases separadas, la del ERP y la de Keycloak, cada una con su usuario, sin acceso de un usuario a la base del otro.
- **FR-003**: MongoDB DEBE exigir credenciales; solo guarda sesiones y caché.
- **FR-004**: El sistema DEBE ofrecer comandos para iniciar, ver el estado, detener y borrar los datos de este entorno, en español.
- **FR-005**: Iniciar DEBE ser repetible: ejecutarlo otra vez no duplica ni pierde datos.
- **FR-006**: Detener y volver a iniciar DEBE conservar los datos.
- **FR-007**: Borrar los datos DEBE pedir confirmación explícita y afectar solo a este entorno.
- **FR-008**: Las contraseñas locales DEBEN generarse al primer inicio, ser distintas por servicio y guardarse en un archivo que git ignora. El repositorio trae solo una plantilla sin valores reales. Si el archivo falta y hay datos, el sistema DEBE detenerse sin generar otras ni borrar.
- **FR-009**: Los puertos de los servicios DEBEN ser accesibles solo desde el propio equipo.
- **FR-010**: Ante Docker apagado, puerto ocupado, falta de descarga o un servicio que no llega a estar sano, el sistema DEBE decir en español qué ocurre y cómo resolverlo.
- **FR-011**: DEBE existir una guía corta con los comandos y los errores comunes, pensada para que H1-04, H1-08 y H1-12 le agreguen su parte.
- **FR-012**: Las bases DEBEN quedar vacías de tablas del ERP: los esquemas los crea Flyway desde H1-04 (ADR-009).

### Key Entities *(include if feature involves data)*

- **Servicio del entorno**: PostgreSQL, Keycloak o MongoDB; versión fijada y estado de salud (sano o no).
- **Base**: la del ERP o la de Keycloak, con su usuario propio.
- **Contraseñas locales**: un valor por usuario y servicio, generado al primer inicio y guardado solo en el equipo.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Con Docker ya instalado, la persona deja los tres servicios sanos en 10 minutos como máximo la primera vez (con descargas) y en 2 minutos como máximo las siguientes.
- **SC-002**: La persona completa iniciar, ver el estado, detener y borrar datos usando solo cuatro comandos y la guía.
- **SC-003**: El 100 % de los intentos de H1-01-E5, H1-01-E6 y H1-01-E8 se rechaza, verificado en cada ejecución de las pruebas.
- **SC-004**: Cero contraseñas o archivos con valores reales aparecen en git tras iniciar el entorno, en 3 inicios seguidos.
- **SC-005**: Los 14 escenarios tienen una prueba que los cita y pasa.

## Assumptions

Confirmados al aprobar (2026-12-08):

1. **MinIO queda fuera** hasta el catálogo (spec 004), aunque `docs/03` §7 e `infra/README.md` lo ubiquen en el Sprint 1. H1 no guarda archivos.
2. **El servidor, la web y la app corren directo en Windows**; Docker lleva solo los tres servicios.
3. **La guía es para Windows** con el Docker de WSL2 ya instalado (`infra/docker-wsl`).
4. **El entorno queda listo en 10 minutos** la primera vez, con descargas, en un equipo con conexión normal.

Restricción para el plan (no es un requisito para la persona): Docker corre dentro de WSL2 y se usa por una conexión remota segura (`infra/docker-wsl/docker-wsl.ps1`), por lo que el motor no ve carpetas de Windows como `D:\...`. Los datos y las contraseñas deben llegar a los servicios sin montar carpetas del equipo; el plan decide cómo. Las historias siguientes parten de que el entorno local usa ese Docker.

Dependencias:

- Docker de WSL2 instalado y encendido (`infra/docker-wsl`).
- H1-03 (realm, clientes y cuentas de prueba) y H1-04 (servidor y esquemas) se apoyan en esta historia.

## Out of Scope

- Realm de Keycloak, clientes y cuentas de prueba (H1-03). Aquí Keycloak solo arranca con su administrador local.
- Servidor, web y app (H1-04, H1-08, H1-12) y los datos de ejemplo de H1.
- MinIO y el almacenamiento de archivos.
- Observabilidad, WAF, copias de seguridad, CI y staging.
- Perfiles, permisos y segundo factor (Sprint 3).
- Instalar Docker o WSL2: ya existe `infra/docker-wsl`.
