# Research: Acceso según los paquetes contratados

## R1. Dónde se aplica la regla
- **Decision**: al arrancar, `SyncPermissionCatalog` guarda en `identity.app_module` el paquete de cada módulo y si está disponible. La vista `identity.v_permission` devuelve solo permisos no retirados de módulos disponibles, y toda lectura de permisos sale de ella.
- **Rationale**: hoy leen permisos seis clases y la vista `v_user_access`. Con una sola vista, ninguna puede olvidar la regla. Las dos réplicas ven lo mismo porque comparten la base. En la Fase 3 la licencia solo actualiza esa marca, sin reiniciar.
- **Alternatives considered**: filtrar en Java en cada clase (fácil de olvidar una); filtrar solo en `IdentityPermissionEvaluator` (el menú y las fichas seguirían mostrando el módulo).

## R2. No usar «retirado» para lo no contratado
- **Decision**: una marca aparte, `available`.
- **Rationale**: retirar un permiso publica cambios de perfil en la auditoría con el nombre del módulo, y eso lo haría visible. Son además dos hechos distintos: el código dejó de tenerlo o el cliente no lo contrató.
- **También al llegar un módulo nuevo**: si no está contratado, los perfiles iniciales reciben sus permisos guardados, pero ni la auditoría ni ningún aviso lo nombran.
- **Consecuencia**: `removeNotAllowed` sigue mirando solo `retired_at`, así que lo asignado no se borra (E11, E12).

## R3. Quién responde qué se contrató
- **Decision**: `identity.api.ContractedPackages` es una interfaz que implementa `licensing`. Si nadie la implementa, el servidor no arranca.
- **Rationale**: respeta el orden de módulos de `docs/02` §2.1.

## R4. Cómo los indica el proveedor
- **Decision**: variable `TECHSTORE_PACKAGES` con códigos separados por comas. Vacía o ausente: solo el Básico. Un código desconocido detiene el arranque y el mensaje da el valor y los válidos. En local, todos activos.
- **Rationale**: es el mismo medio que ya usa el servidor para su configuración y queda fuera del alcance de los usuarios.

## R5. Código del celular
- **Decision**: si cambia la disponibilidad de algún módulo, un evento interno de `identity` ejecuta `syncAll`, que ya existe.
- **Rationale**: un paquete con acciones delicadas exige el código del celular a quien las recibe. Sin esto, al encenderlo esas personas entrarían sin código y no verían sus acciones. El evento reintenta si Keycloak no responde.

## R6. Dirección de un módulo no contratado
- **Decision**: `getMyAuthorization` agrega `availableModules`, los códigos contratados. La ruta «Sin acceso» de un módulo solo existe si está en esa lista; si no, actúa la regla general que lleva a Inicio.
- **Rationale**: sin ese dato la web no distingue «no contratado» de «sin permiso». La respuesta lista lo contratado y nunca nombra lo que falta.
- **Límite conocido**: el programa descargado en el navegador contiene los nombres de las rutas. No se ven en ninguna pantalla.

## R7. Respuesta del servidor
- **Decision**: 403 con el mismo texto de siempre, sin nombrar módulo ni paquete.
- **Rationale**: ya existe, se registra solo y no revela el motivo.
