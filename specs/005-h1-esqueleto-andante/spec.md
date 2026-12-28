# Feature Specification: Esqueleto andante, ingreso en la web y en la app con datos reales (H1)

**Feature Branch**: `feat/h1-esqueleto-andante` (carpeta `specs/005-h1-esqueleto-andante`)

**Created**: 2026-12-07

**Status**: Aprobada por la persona responsable del proyecto el 2026-12-07, con los cuatro supuestos numerados de Assumptions. Corrección aprobada el 2026-12-08: límite del reloj tras reiniciar el equipo sin conexión (Edge Cases). Ampliación pedida el 2026-12-28: botón apagado hasta completar (H1-E26, FR-017); se aprueba con su PR.

**Input**: User description: "Hito H1 (docs/01 §7.3, Sprints 1 y 2, docs/03 §7): un usuario inicia sesión en la web y en la app y ve datos desde la API en staging."

**Cubre**: hito H1 (`docs/01` §7.3); adelanto parcial de RF-SEC-01 (ingreso), RF-SEC-04 (cada usuario ve solo sus sucursales) y RF-SEC-16 (decide el servidor); RN-23; RNF-08, RNF-09, RNF-13, RNF-14, RNF-16, RNF-18, RNF-22, RNF-23 y RNF-24 en lo que toca a estas pantallas; ADR-001 a ADR-004, ADR-008, ADR-009, ADR-015, ADR-018 y ADR-019. El resto de CU-08 se completa en el Sprint 3. Prototipos: `web-acceso.html` y `app-acceso.html`, aprobados el 2026-12-15; la pantalla Inicio no tiene prototipo.

**Por qué**: hoy no hay código. Este entregable prueba que la web, la app, el ingreso, el servidor y los datos funcionan juntos en un entorno real antes de construir los módulos del negocio. Si algo no encaja, se descubre en enero y no en la salida a producción.

## User Scenarios & Testing *(mandatory)*

Formato de los escenarios: **Dado** / **Cuando** / **Entonces**, con ID `H1-E<n>` que cada prueba debe citar. Datos de ejemplo, todos ficticios: Ana Torres con las sucursales Miraflores y San Isidro; Luis Rojas solo con Miraflores; Rocío Salinas sin sucursal; Pedro Díaz con la cuenta desactivada; y la sucursal Surco, que no es de ninguno.

### User Story 1 - Ingresar a la web y ver mis sucursales (Priority: P1)

Ana abre el ERP web en staging, ingresa con su usuario y contraseña, y llega a Inicio. Ahí ve su nombre y sus sucursales, leídos del servidor.

**Why this priority**: es el recorrido más corto que atraviesa todas las partes del sistema.

**Independent Test**: ingresar con Ana y con Luis en staging y comprobar que cada uno ve su nombre y solo sus sucursales.

**Acceptance Scenarios**:

1. **H1-E1** **Dado** que Ana no tiene sesión, **Cuando** abre cualquier dirección del ERP, **Entonces** ve la pantalla de ingreso y ningún dato.
2. **H1-E2** **Dado** la pantalla de ingreso, **Cuando** Ana escribe su usuario y contraseña correctos, **Entonces** llega a Inicio y ve "Ana Torres", Miraflores y San Isidro.
3. **H1-E3** **Dado** la pantalla de ingreso, **Cuando** alguien escribe un usuario que no existe o una contraseña equivocada, **Entonces** recibe el mismo mensaje en ambos casos y no ingresa.
4. **H1-E4** **Dado** que Luis ingresó, **Cuando** ve Inicio, **Entonces** aparece solo Miraflores.
5. **H1-E5** **Dado** que en los datos de staging se cambia el nombre de Miraflores, **Cuando** Ana recarga Inicio, **Entonces** ve el nombre nuevo, sin publicar otra versión.
6. **H1-E6** **Dado** que Rocío ingresó, **Cuando** ve Inicio, **Entonces** lee que aún no tiene una sucursal asignada y que debe avisar al administrador. Desde el Sprint 3 lo reemplaza CU-19-E4 («Aún no tienes perfil»), porque las sucursales salen de los perfiles.
7. **H1-E26** **Dado** la pantalla de ingreso con un dato vacío, **Cuando** Ana toca "Iniciar sesión", que se ve apagado, **Entonces** no se envía nada, cada campo vacío dice qué falta y el cursor va al primero; **y Cuando** los datos están completos, también si los rellenó el navegador, **Entonces** el botón se enciende solo.

---

### User Story 2 - Ingresar a la app y ver los mismos datos (Priority: P1)

Ana abre la app en un equipo Android, ingresa con la misma cuenta y ve el mismo nombre y las mismas sucursales que en la web.

**Why this priority**: H1 exige las dos. La app usa otra forma de ingreso y será el punto de venta.

**Independent Test**: instalar la app en un equipo Android, ingresar con Ana y comparar con la web; luego cortar la conexión y volver a abrirla.

**Acceptance Scenarios**:

1. **H1-E7** **Dado** la app instalada y sin sesión, **Cuando** Ana toca "Iniciar sesión" y escribe sus datos en la página de ingreso, **Entonces** vuelve a la app y ve "Ana Torres", Miraflores y San Isidro.
2. **H1-E8** **Dado** la página de ingreso abierta desde la app, **Cuando** Ana la cierra sin terminar, **Entonces** vuelve a la pantalla inicial de la app y puede intentar otra vez.
3. **H1-E9** **Dado** que Ana ingresó hace menos de 12 horas, **Cuando** cierra y vuelve a abrir la app con conexión, **Entonces** ve sus datos sin escribir otra vez su contraseña.
4. **H1-E10** **Dado** que Ana ingresó hace menos de 12 horas y ya vio sus sucursales, **Cuando** abre la app sin conexión, **Entonces** ve los últimos datos guardados, la hora en que se actualizaron y el aviso "Sin conexión".
5. **H1-E11** **Dado** la app con el aviso "Sin conexión", **Cuando** vuelve la conexión, **Entonces** los datos se actualizan solos y el aviso desaparece.
6. **H1-E12** **Dado** la app sin sesión y sin conexión, **Cuando** Ana intenta ingresar, **Entonces** lee que necesita conexión para ingresar.

---

### User Story 3 - Cerrar la sesión y proteger los datos (Priority: P1)

Ana cierra su sesión y nadie más puede ver sus datos en ese equipo. El servidor rechaza a quien no ingresó o no debe entrar.

**Why this priority**: staging se abre desde internet y los módulos siguientes heredan esta protección.

**Independent Test**: cerrar sesión en la web y en la app, volver atrás y pedir los datos directamente al servidor sin credenciales o con credenciales que no corresponden.

**Acceptance Scenarios**:

1. **H1-E13** **Dado** que Ana tiene sesión en la web, **Cuando** la cierra y usa "Atrás" o recarga, **Entonces** ve la pantalla de ingreso y debe escribir su contraseña para entrar.
2. **H1-E14** **Dado** que Ana tiene sesión en la app, **Cuando** la cierra con conexión, **Entonces** sus datos se borran del equipo y debe escribir su contraseña para entrar.
3. **H1-E15** **Dado** que Ana tiene sesión en la app y no hay conexión, **Cuando** la cierra, **Entonces** sus datos y credenciales se borran del equipo de inmediato, y el siguiente ingreso pide usuario y contraseña.
4. **H1-E16** **Dado** la web sin actividad por 30 minutos, **Cuando** Ana vuelve a usarla, **Entonces** lee que su sesión venció y debe ingresar otra vez.
5. **H1-E17** **Dado** que pasaron 12 horas desde que Ana ingresó a la app, **Cuando** la usa con o sin conexión, **Entonces** no ve los datos y debe ingresar otra vez.
6. **H1-E18** **Dado** una solicitud sin credencial, con una vencida, alterada o emitida para otro servicio, o con la de la web usada en la app o al revés, **Cuando** llega al servidor, **Entonces** la rechaza sin devolver datos.
7. **H1-E19** **Dado** que Luis tiene sesión, **Cuando** manipula una solicitud para pedir datos de Surco o de Ana, **Entonces** no recibe ningún dato de ellos.
8. **H1-E20** **Dado** que Pedro tiene la cuenta desactivada, **Cuando** intenta ingresar, **Entonces** no entra; **y Dado** un usuario con sesión abierta, **Cuando** se desactiva su cuenta, **Entonces** el servidor deja de darle datos en 60 segundos como máximo.

---

### User Story 4 - Publicar y vigilar staging (Priority: P2)

El equipo integra un cambio aprobado y lo ve en staging sin pasos manuales en el servidor. Si el cambio falla las verificaciones, no avanza. Si algo falla en staging, se puede ubicar el error.

**Why this priority**: sin publicación confiable no hay demostración cada sprint. Las historias 1 a 3 ya se pueden probar en local.

**Independent Test**: publicar un cambio visible, intentar integrar uno con una prueba rota y detener una copia del servidor mientras se usa la web.

**Acceptance Scenarios**:

1. **H1-E21** **Dado** un cambio aprobado por una persona y con sus verificaciones en verde, **Cuando** se integra, **Entonces** queda publicado en staging en 15 minutos como máximo y el equipo recibe un aviso.
2. **H1-E22** **Dado** un cambio con una prueba rota, un límite de módulo violado o un secreto en el código, **Cuando** se propone, **Entonces** no se puede integrar.
3. **H1-E23** **Dado** Ana con sesión en la web y dos copias del servidor en marcha, **Cuando** una se detiene o se publica una versión nueva, **Entonces** Ana sigue trabajando sin ingresar otra vez.
4. **H1-E24** **Dado** que una versión nueva no arranca bien, **Cuando** se publica, **Entonces** staging sigue con la anterior y el equipo recibe un aviso.
5. **H1-E25** **Dado** un error inesperado, **Cuando** Ana lo ve en pantalla, **Entonces** el mensaje trae un código con el que el equipo encuentra el registro de esa solicitud, sin contraseñas, credenciales ni datos personales.

---

### Edge Cases

- El servidor no responde: la web muestra un mensaje y "Reintentar"; la app muestra los últimos datos guardados, si los hay, con su hora.
- El servicio de ingreso no responde: no se puede ingresar y la pantalla lo dice; quien ya tiene sesión en la web sigue trabajando.
- Una persona existe en el servicio de ingreso, pero no en el ERP: ve "Sin acceso" y ningún dato.
- Otra persona ingresa en el mismo equipo Android: nunca ve los datos guardados de la anterior.
- Se atrasa el reloj del equipo Android: eso no alarga las 12 horas de sesión. Límite aceptado en H1: si además se reinicia sin conexión, el tiempo que estuvo apagado puede no contarse. Se revisa antes de vender sin conexión (Sprint 12).
- Una sucursal desactivada no aparece en Inicio.
- Las horas se muestran en la zona America/Lima aunque el equipo tenga otra.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE permitir ingresar a la web y a la app con la misma cuenta, mediante usuario y contraseña. La app nunca recibe la contraseña.
- **FR-002**: El sistema DEBE responder igual ante un usuario inexistente y una contraseña equivocada.
- **FR-003**: Tras el ingreso, la web y la app DEBEN mostrar el nombre del usuario y sus sucursales activas, leídos del servidor, y un mensaje propio cuando no tiene ninguna.
- **FR-004**: El servidor DEBE entregar a cada usuario solo su propia información y sus sucursales, sin confiar en identificadores enviados por el cliente.
- **FR-005**: El servidor DEBE rechazar toda solicitud sin una credencial válida para ese canal y toda dirección no prevista. Cada operación declara su permiso; ver la información propia es un permiso base de todo usuario activo.
- **FR-006**: El sistema DEBE permitir cerrar la sesión en la web y en la app, y exigir la contraseña en el siguiente ingreso.
- **FR-007**: La sesión web DEBE vencer tras 30 minutos sin actividad, y la de la app, a las 12 horas del ingreso, también sin conexión.
- **FR-008**: La app DEBE guardar cifrados los últimos datos del usuario, mostrarlos sin conexión con su hora de actualización, actualizarlos al volver la conexión y borrarlos al cerrar sesión o al ingresar otra persona.
- **FR-009**: El servidor DEBE dejar de entregar datos a un usuario desactivado en 60 segundos como máximo.
- **FR-010**: La web y la app DEBEN mostrar estados de carga, vacío, error con "Reintentar" y, en la app, sin conexión.
- **FR-011**: Las pantallas DEBEN armarse con los componentes compartidos y los tokens v2, en español, y cumplir RNF-13.
- **FR-012**: Todo cambio DEBE pasar las verificaciones automáticas y la aprobación de una persona antes de integrarse; al integrarse, el servidor y la web se publican en staging sin pasos manuales y la app queda como instalable de prueba.
- **FR-013**: Staging DEBE funcionar con dos copias del servidor, conservar las sesiones si una se detiene y mantener la versión anterior si la nueva no arranca.
- **FR-014**: Staging DEBE usar conexión cifrada y solo datos ficticios, sin secretos en los repositorios.
- **FR-015**: Cada solicitud DEBE tener un código que permita seguirla en los registros, sin contraseñas, credenciales ni datos personales en ellos.
- **FR-016**: Una persona del equipo DEBE poder levantar el sistema completo en su equipo con datos de ejemplo siguiendo una guía escrita.
- **FR-017**: El botón "Iniciar sesión" DEBE verse apagado hasta que haya usuario y contraseña, sin dejar de poder tocarse, y NUNCA impedir el ingreso con datos que rellenó el navegador (`docs/04`, regla 8; RNF-29).

### Key Entities *(include if feature involves data)*

- **Usuario**: persona que ingresa al ERP; nombre, estado (activo o desactivado) y vínculo con su cuenta de ingreso. El ERP no guarda su contraseña.
- **Sucursal**: tienda de la empresa; nombre y estado (activa o desactivada).
- **Asignación**: qué sucursales corresponden a cada usuario. En el Sprint 3 se le suma el perfil.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: El 29/01/2027, en la revisión del Sprint 2, una persona ajena al desarrollo ingresa en la web y en la app contra staging y ve los mismos datos, sin ayuda.
- **SC-002**: Desde que envía su contraseña, el usuario ve sus sucursales en menos de 3 segundos en el 95 % de 100 ingresos de prueba en cada canal.
- **SC-003**: El 100 % de los intentos de H1-E18 y H1-E19 se rechaza sin devolver datos, verificado en cada cambio.
- **SC-004**: Un cambio integrado se ve en staging en 15 minutos como máximo, en 5 publicaciones seguidas.
- **SC-005**: Cero sesiones web perdidas al publicar una versión o detener una copia del servidor, en 5 pruebas seguidas.
- **SC-006**: Con las herramientas ya instaladas, una persona levanta el sistema en su equipo en menos de 30 minutos con la guía.
- **SC-007**: Los 26 escenarios tienen una prueba que los cita y pasa.

## Assumptions

Confirmados al aprobar (2026-12-07):

1. **Datos de H1:** el nombre del usuario y sus sucursales. Es lo mínimo que prueba el recorrido completo y no adelanta el catálogo (spec 004, Sprint 4).
2. **App sin registro de dispositivo:** ADR-004 exige la firma del dispositivo en cada llamada de la app, pero el registro llega en el Sprint 3 (RF-SEC-07). En H1 la app ingresa sin esa firma, solo en local y staging y con datos ficticios. No pasa a producción así.
3. **Sin código del celular:** el segundo factor llega en el Sprint 3 (RF-SEC-02). Hasta entonces las cuentas de staging son ficticias, con contraseñas generadas y únicas.
4. **Pantalla Inicio sin prototipo propio:** usa el menú lateral y los componentes v2 ya definidos. Su diseño se revisa en la demostración.

Dependencias:

- Para construir las pantallas de ingreso: aprobar las vistas de ingreso de `web-acceso.html` y `app-acceso.html`.
- Para la historia 4: los tres repositorios en GitHub (ADR-019), el VPS asegurado según ADR-015 y un dominio para staging.
- Las historias 1 a 3 se construyen y prueban en local sin esperar lo anterior, salvo las vistas de ingreso. El hito se cumple solo en staging.
- Los usuarios, sucursales y asignaciones de ejemplo se cargan como datos iniciales; no hay pantallas para administrarlos.

## Out of Scope

- Resto de seguridad del Sprint 3: perfiles y menú por permisos, segundo factor, recuperación y política de contraseñas, bloqueo por intentos fallidos, Mi cuenta, registro de dispositivos, cierre remoto de sesiones y auditoría encadenada.
- PIN de turno y PIN del vendedor (Sprint 9).
- Registrar operaciones sin conexión y sincronizarlas (desde el Sprint 5; la venta sin conexión, en el Sprint 12). Aquí la app solo lee.
- Catálogo, inventario, ventas y cualquier otro módulo del negocio.
- Módulo `marketing` y sus simuladores (stream H, historia propia).
- Entorno de producción (Sprint 5) y publicación de la app en una tienda de aplicaciones.
