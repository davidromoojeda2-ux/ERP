# Feature Specification: Acceso según los paquetes contratados (RF-LIC-01 a 04, Sprint 3)

**Feature Branch**: `feat/rf-lic-01-paquetes` (carpeta `specs/008-rf-lic-01-paquetes`)

**Created**: 2026-12-23

**Status**: Aprobada por la persona responsable del proyecto el 2026-12-23, con los seis supuestos de Assumptions

**Input**: User description: "Fase 1 de venta por paquetes: controlar el acceso a los módulos según los paquetes contratados por cada instalación (docs/levantamiento/04-licencias-por-paquete/plan.md)"

**Cubre**: RF-LIC-01 a RF-LIC-04; ADR-028. Amplía RF-SEC-15 y RF-SEC-16 y usa CU-19 (`specs/007-cu-19-usuarios-perfiles`).

**Por qué**: el software se va a vender por paquetes. Los perfiles no sirven para limitar lo contratado, porque el Administrador de cada cliente los maneja y podría darse un módulo que no paga. Hacerlo ahora permite que cada módulo nuevo nazca con este control.

**Fuera de alcance**: procesos automáticos y mensajes externos (Fase 2), licencia firmada y máximo de sucursales (Fase 3), vencimientos y uso sin internet (Fase 4), y el panel de clientes (Fase 6).

## User Scenarios & Testing *(mandatory)*

Formato: **Dado** / **Cuando** / **Entonces**, con ID `RF-LIC-01-E<n>` que cada prueba debe citar. Datos ficticios:

- El proveedor, que administra las instalaciones.
- Una tienda con el paquete Básico y otra con Básico y Compras.
- Elena Paredes, Administradora, y Jorge Ramos, Comprador, en ambas tiendas.

Mientras los módulos vendibles no existan, las pruebas usan módulos de ejemplo.

### User Story 1 - Nadie usa lo que no se contrató (Priority: P1)

Cada persona ve y usa un módulo solo si su empresa lo contrató y su perfil se lo permite.

**Why this priority**: es la regla que permite vender por paquetes.

**Independent Test**: con Compras sin contratar, entrar como Elena y Jorge, abrir su dirección y enviar solicitudes directas.

**Acceptance Scenarios**:

1. **RF-LIC-01-E1** **Dado** que la tienda no tiene Compras y el perfil de Jorge lo permite, **Cuando** Jorge entra, **Entonces** Compras no está en su menú.
2. **RF-LIC-01-E2** **Dado** el mismo caso, **Cuando** su sesión envía una solicitud de Compras, desde la web o la app, **Entonces** el servidor la rechaza, no cambia nada y el intento queda registrado.
3. **RF-LIC-01-E3** **Dado** que la tienda no tiene Compras, **Cuando** Elena, Administradora, escribe su dirección, **Entonces** llega a Inicio, igual que con una dirección que no existe, sin ningún mensaje sobre Compras; y si envía una solicitud, el servidor la rechaza.
4. **RF-LIC-01-E4** **Dado** que la tienda tiene Compras y el perfil de Jorge no lo permite, **Cuando** Jorge intenta usarlo, **Entonces** el servidor lo rechaza: contratar no da permisos.
5. **RF-LIC-01-E5** **Dado** que la tienda tiene Compras y el perfil de Jorge lo permite, **Cuando** entra, **Entonces** lo ve en su menú y lo usa.
6. **RF-LIC-01-E16** **Dado** que la tienda no tiene Compras, **Cuando** Elena recorre el menú, Inicio, los perfiles, las fichas de usuarios y los avisos, **Entonces** Compras no aparece en ninguna parte: ni su nombre, ni un candado, ni un botón apagado, ni una invitación a contratarlo.

---

### User Story 2 - El proveedor elige los paquetes (Priority: P1)

El proveedor indica qué paquetes tiene cada instalación y puede cambiarlos.

**Why this priority**: sin esto la regla anterior no se puede aplicar a un cliente real.

**Independent Test**: arrancar la misma versión con distintos paquetes y comparar lo disponible.

**Acceptance Scenarios**:

1. **RF-LIC-01-E6** **Dado** una instalación sin paquetes indicados, **Cuando** arranca, **Entonces** solo tiene el Básico.
2. **RF-LIC-01-E7** **Dado** una instalación solo con Compras indicado, **Cuando** arranca, **Entonces** tiene el Básico y Compras.
3. **RF-LIC-01-E8** **Dado** un paquete mal escrito, **Cuando** la instalación arranca, **Entonces** no llega a funcionar y el mensaje dice cuál es el valor incorrecto y cuáles son válidos.
4. **RF-LIC-01-E9** **Dado** cualquier combinación de paquetes, **Cuando** Elena entra, **Entonces** Usuarios y Perfiles funcionan igual que antes.
5. **RF-LIC-01-E10** **Dado** que Elena tiene todos los permisos de Administrador, **Cuando** busca cómo activar un paquete en el sistema, **Entonces** no existe ninguna acción que lo permita.

---

### User Story 3 - Quitar y devolver un paquete sin perder nada (Priority: P1)

Si un cliente deja un paquete y luego vuelve, encuentra sus datos y sus perfiles como estaban.

**Why this priority**: evita rehacer perfiles y perder información del cliente.

**Independent Test**: quitar Compras, cambiar otro permiso del perfil, devolver Compras y comparar.

**Acceptance Scenarios**:

1. **RF-LIC-01-E11** **Dado** que Comprador tiene acciones y un límite en Compras, **Cuando** se quita el paquete y después se devuelve, **Entonces** el perfil tiene las mismas acciones y el mismo límite.
2. **RF-LIC-01-E12** **Dado** que Compras está quitado, **Cuando** Elena cambia otro módulo de ese perfil y después se devuelve el paquete, **Entonces** se conservan su cambio y lo que el perfil tenía en Compras.
3. **RF-LIC-01-E13** **Dado** que Compras tiene datos, **Cuando** se quita el paquete, **Entonces** los datos se conservan y nadie los ve; al devolverlo, están completos.

---

### User Story 4 - Los perfiles muestran solo lo contratado (Priority: P2)

Elena arma perfiles sin ver módulos que su empresa no tiene.

**Why this priority**: evita confusión, pero la seguridad ya la dan las historias anteriores.

**Independent Test**: abrir un perfil con y sin Compras contratado.

**Acceptance Scenarios**:

1. **RF-LIC-01-E14** **Dado** que la tienda no tiene Compras, **Cuando** Elena abre un perfil, **Entonces** Compras no aparece en sus módulos ni en sus límites.
2. **RF-LIC-01-E15** **Dado** el mismo caso, **Cuando** su sesión envía un cambio que agrega permisos de Compras, **Entonces** el servidor lo rechaza y el perfil queda igual.

### Edge Cases

- **El paquete se quita mientras alguien lo usa**: su siguiente solicitud se rechaza, el módulo sale de su menú y la persona vuelve a Inicio.
- **Un perfil que solo tenía módulos no contratados**: la persona entra y ve únicamente Inicio.
- **Un perfil inicial que se llama como un módulo no contratado** (por ejemplo «Marketing»): se sigue viendo y se puede asignar, porque es el nombre de un puesto. No da acceso a nada de ese módulo.
- **Un módulo nuevo sin paquete declarado**: la versión no se puede publicar, porque una prueba lo detecta.
- **Dos servidores de la misma instalación con paquetes distintos**: se consideran mal configurados; la guía pide cambiarlos juntos.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE permitir una acción solo si su paquete está contratado y el perfil la permite, sin excepción para el Administrador (E1 a E5).
- **FR-002**: El servidor DEBE validarlo en cada solicitud de la web y de la app; ocultar en pantalla no reemplaza esa validación (E2, E3).
- **FR-003**: Cada intento rechazado por este motivo DEBE quedar registrado como los demás intentos sin permiso (E2).
- **FR-004**: Los paquetes DEBEN ser: Básico, Compras, Garantías y taller, Finanzas y remuneraciones, Marketing y Reportes. El Básico siempre está incluido (E6, E7).
- **FR-005**: Cada módulo del menú DEBE pertenecer a un solo paquete. Usuarios y Perfiles pertenecen al Básico (E9).
- **FR-006**: Solo quien administra la instalación DEBE poder cambiar los paquetes, desde fuera del sistema; ningún usuario del cliente puede (E10).
- **FR-007**: Con un paquete desconocido, la instalación NO DEBE arrancar y DEBE decir qué valor corregir (E8).
- **FR-008**: Quitar un paquete NO DEBE borrar datos, permisos ni límites de los perfiles; devolverlo los recupera (E11 a E13).
- **FR-009**: Ninguna pantalla, menú, búsqueda, enlace, aviso ni mensaje de error DEBE nombrar o mostrar un módulo no contratado, tampoco al Administrador. El nombre de un perfil no cuenta como nombrar un módulo, aunque coincida con el suyo. El servidor DEBE rechazar que se agreguen permisos de un paquete no contratado (E1, E3, E14, E15, E16).
- **FR-010**: Un permiso guardado de un paquete no contratado NO DEBE perderse al editar otras partes del perfil (E12).
- **FR-011**: La dirección de un módulo no contratado DEBE comportarse como una que no existe. «Sin acceso» queda solo para módulos contratados que el perfil no permite (E3, E4).

### Key Entities

- **Paquete**: lo que el cliente contrata. Tiene un nombre y agrupa módulos.
- **Instalación**: el sistema de un cliente, con sus propios datos y sus paquetes.
- **Módulo**: la entrada de menú con sus acciones, ya definida en CU-19. Ahora indica su paquete.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: El 100 % de las solicitudes a módulos no contratados se rechaza, también las del Administrador.
- **SC-002**: El proveedor cambia los paquetes de una instalación en menos de 5 minutos, sin instalar otra versión.
- **SC-003**: Al quitar y devolver un paquete, el 100 % de los permisos, límites y datos queda igual.
- **SC-004**: El 100 % de los módulos declara su paquete.
- **SC-005**: Todas las pruebas existentes de usuarios, perfiles e ingreso siguen pasando.
- **SC-006**: En una instalación solo con el Básico, ninguna pantalla nombra un módulo de otro paquete, salvo que un perfil se llame igual (FR-009).

## Assumptions

1. Cambiar los paquetes pide reiniciar la instalación. Desaparece con la licencia de la Fase 3.
2. Decidido por la persona responsable del proyecto el 2026-12-23: un módulo no contratado no se ve en ninguna parte. Los paquetes disponibles se ofrecen fuera del sistema.
3. En desarrollo y pruebas se pueden activar todos los paquetes.
4. El cambio de paquetes no queda en la auditoría del cliente hasta la Fase 3.
5. Esta historia se hace antes de la pantalla Perfiles y permisos de CU-19 (T059 a T062) y en una sola rama sobre los usuarios y permisos.
6. Los módulos que llegan después se asignan a su paquete según el plan §2.
7. Decidido por la persona responsable del proyecto el 2026-12-26: el perfil inicial «Marketing» se ve aunque ese paquete no esté contratado. Los perfiles que crea cada tienda pueden llevar cualquier nombre.
