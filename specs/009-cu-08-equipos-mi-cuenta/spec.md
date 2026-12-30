# Feature Specification: Equipos de la app y Mi cuenta (CU-08, Sprint 3)

**Feature Branch**: `chore/spec-009-equipos-mi-cuenta` (carpeta `specs/009-cu-08-equipos-mi-cuenta`)

**Created**: 2026-12-29

**Status**: Parte A aprobada por la persona responsable del proyecto el 2026-12-29: historias 1 a 3, CU-08-E1 a E24, FR-001 a FR-014 y lo que FR-031 a FR-033 dicen de los equipos. **Parte B aprobada** por la misma persona el 2026-12-29, con el correo opcional (decisión 5): historias 4, 5 y 7, CU-08-E25 a E43 y E50 a E62, FR-015 a FR-025, FR-029, FR-030 y FR-034 a FR-038, y lo que FR-031 a FR-033 dicen de la cuenta propia. Las diez decisiones de Assumptions están tomadas. El 2026-12-30 la misma persona aprobó CU-08-E63, de la historia 3: los equipos de una sucursal cerrada siguen en la lista y se pueden quitar. Ese día aprobó también el plan de la Parte B sin correo, y que quien usa el código del celular lo escriba además al cambiar su contraseña (FR-020, CU-08-E35).

**Input**: User description: "Segunda parte de la seguridad del Sprint 3: registrar, aprobar y revocar equipos POS (RF-SEC-07), Mi cuenta en la web y en la app (RF-SEC-21, sin PIN ni huella), recuperar la contraseña por correo y recordar el equipo 7 días (RF-SEC-02)."

**Cubre**:

- De CU-08, lo que la especificación 007 dejó para después: el equipo registrado, la contraseña olvidada y la cuenta propia.
- RF-SEC-07 completo, RF-SEC-21 menos el PIN y la huella o el rostro (Sprint 9). El pedido incluía no repetir el código por 7 días (RF-SEC-02); se decidió no hacerlo y pedirlo en cada ingreso (decisión 7).
- RF-SEC-10 y RF-SEC-11 en estos cambios; RN-23, RNF-08, RNF-09, RNF-10, RNF-13, RNF-22, RNF-23 y RNF-29; ADR-004 y ADR-014; diseño en `docs/02` §3.1.
- RF-SEC-22: recuperar la contraseña con el Administrador y, si el correo está configurado, con un enlace.

Prototipos aprobados el 2026-12-15:

- `prototipos-v2/web/web-usuarios.html`: `dispositivos`, `dispositivo-nuevo`, `dispositivo-codigo` y `dispositivo-quitar`.
- `prototipos-v2/app/app-acceso.html`: `registrar`, `registrar-error`, `por-aprobar`, `inicio`, `login`, `mi-cuenta` y `sin-acceso`.
- `prototipos-v2/web/web-acceso.html`: `recuperar`, `recuperar-enviado`, `contrasena-nueva` y `mfa-codigo`.
- `prototipos-v2/web/web-mi-cuenta.html`: `cuenta` y `celular`. También `contrasena`, que se retiró el 2026-12-30: la contraseña se escribe en la página de ingreso (decisión 3).

Prototipos de la historia 1 aprobados el 2026-12-29 (T001 a T003): ver «Pantallas».

**Por qué**: hoy cualquier teléfono con la app sirve para entrar si alguien conoce una contraseña, y un equipo robado no se puede apagar desde lejos. Por eso la app no puede salir a producción, y la venta con PIN (CU-17) necesita saber desde qué caja se vende. Además, quien olvida su contraseña o cambia de celular depende siempre del Administrador.

## User Scenarios & Testing *(mandatory)*

Formato: **Dado** / **Cuando** / **Entonces**, con ID `CU-08-E<n>` que cada prueba debe citar. Datos de ejemplo, todos ficticios, con fecha 22/02/2027:

- Sucursales Centro, Miraflores y San Isidro.
- Elena Paredes y Beatriz Luna, Administradoras en todas las sucursales, con el celular conectado para el código.
- Raúl Benavides, Gerente, con el celular conectado; Silvia Campos, Contadora, con accesos delicados y sin celular conectado todavía.
- Ana Torres, Supervisora en Miraflores, con el celular conectado.
- Jorge Ramos, Comprador en Miraflores y San Isidro, con correo y con un teléfono de trabajo.
- Lucía Vargas, Cajera en Centro. Marco Huamán y Diego Ramos, Vendedores en Centro; Diego tiene un teléfono de trabajo.
- Omar, un perfil de prueba que solo administra equipos y solo en Miraflores.
- Caja 1 y Caja 3 de Centro, y Lector del depósito de Miraflores.

«Equipo» es la tablet, el teléfono o el lector Android que usa la app. «Navegador» es el programa con el que se abre la web en una computadora.

## Parte A. Equipos de la app

### User Story 1 - Registrar un equipo y aprobarlo (Priority: P1)

Elena da nombre y sucursal a un equipo nuevo y obtiene un código. Alguien de la tienda lo escribe en la app. El equipo muestra tres palabras, la tienda se las dice a Elena por teléfono y ella lo aprueba si son las mismas que ve en su pantalla.

**Why this priority**: sin equipos registrados la app no puede salir a producción, y CU-17 no puede empezar.

**Independent Test**: registrar Caja 3 de Centro con un código, comparar las palabras y aprobarla; repetir con un código vencido, uno usado y uno rechazado.

**Acceptance Scenarios**:

1. **CU-08-E1** **Dado** que Elena abre Dispositivos y toca «Registrar equipo», **Cuando** elige Centro y Caja, escribe «Caja 3» y toca «Generar código», **Entonces** ve un código de 8 letras y números, y la hora en que vence, 15 minutos después.
2. **CU-08-E2** **Dado** que Centro ya tiene un equipo «Caja 1» que no se ha quitado, **Cuando** Elena escribe «caja 1» para Centro, **Entonces** ve que ya hay un equipo con ese nombre y no recibe un código; para San Isidro sí puede usarlo.
3. **CU-08-E3** **Dado** un código vigente para Caja 3, **Cuando** alguien lo escribe en la app de una tablet, **Entonces** la tablet muestra «Falta que lo aprueben» con tres palabras, y Elena ve Caja 3 primera en la lista, «Por aprobar», con las mismas tres palabras.
4. **CU-08-E4** **Dado** que las palabras coinciden, **Cuando** Elena toca «Aprobar equipo» y en la tablet tocan «Comprobar ahora», **Entonces** la tablet muestra «Equipo aprobado» y permite iniciar sesión.
5. **CU-08-E5** **Dado** que la tienda dicta unas palabras distintas, **Cuando** Elena toca «Rechazar», **Entonces** ese equipo ve «Este equipo ya no tiene acceso», y para intentarlo otra vez necesita un código nuevo.
6. **CU-08-E6** **Dado** un código vencido, usado, anulado o que nunca existió, **Cuando** alguien lo escribe en la app, **Entonces** ve siempre el mismo mensaje, «Ese código ya no sirve», y no se registra nada.
7. **CU-08-E7** **Dado** que en un equipo se escribieron 5 códigos incorrectos seguidos, **Cuando** alguien escribe otro, aunque sea bueno, **Entonces** debe esperar 15 minutos.
8. **CU-08-E8** **Dado** que la tablet envió un código bueno y se cortó internet antes de la respuesta, **Cuando** lo envía otra vez esa misma tablet, **Entonces** ve «Falta que lo aprueben» y en la lista hay un solo equipo.
9. **CU-08-E9** **Dado** que Elena elige «Celular de una persona», **Cuando** escoge a Diego y Centro, **Entonces** el equipo queda a su nombre y así se ve en la lista.
10. **CU-08-E10** **Dado** que Omar administra equipos solo en Miraflores, **Cuando** abre Dispositivos, **Entonces** ve solo los de Miraflores; si envía directo al servidor un registro o una aprobación para Centro, se rechaza y el intento queda registrado.

---

### User Story 2 - La app funciona solo en equipos aprobados (Priority: P1)

El servidor responde a la app solo si la solicitud sale de un equipo aprobado y la persona puede usarlo.

**Why this priority**: registrar equipos no sirve de nada si el servidor atiende igual a los demás.

**Independent Test**: enviar solicitudes con una sesión válida desde un equipo sin registrar, uno por aprobar, uno aprobado y uno al que se le copió la sesión de otro.

**Acceptance Scenarios**:

1. **CU-08-E11** **Dado** un equipo sin registrar o por aprobar, **Cuando** pide datos con un usuario y una contraseña correctos, **Entonces** el servidor lo rechaza sin devolver ningún dato, también en las pruebas y en staging.
2. **CU-08-E12** **Dado** que Caja 1 de Centro está aprobada, **Cuando** Lucía inicia sesión en ella, **Entonces** entra y trabaja con los datos de Centro.
3. **CU-08-E13** **Dado** que alguien copia la sesión de Lucía de Caja 1 a otro equipo, **Cuando** la usa desde ahí, **Entonces** el servidor la rechaza.
4. **CU-08-E14** **Dado** que alguien captura una solicitud que envió Caja 1, **Cuando** la envía otra vez o le cambia un dato, **Entonces** el servidor la rechaza y no cambia nada.
5. **CU-08-E15** **Dado** que Ana trabaja solo en Miraflores, **Cuando** inicia sesión en Caja 1 de Centro, **Entonces** no recibe datos y la app le dice que no trabaja en esa sucursal; Elena, que trabaja en todas, sí entra.
6. **CU-08-E16** **Dado** el teléfono registrado a nombre de Jorge, **Cuando** Jorge inicia sesión, **Entonces** trabaja con Miraflores y San Isidro; **Cuando** lo intenta Marco, **Entonces** no entra y la app le dice que ese teléfono es de otra persona.
7. **CU-08-E17** **Dado** que Lucía cierra su sesión en Caja 1, **Cuando** otra persona de Centro abre la app, **Entonces** el equipo sigue aprobado y le pide solo su usuario y su contraseña.
8. **CU-08-E18** **Dado** que Lucía intenta desde Caja 1 algo que no tiene permitido, **Cuando** se consulta el registro, **Entonces** dice «Caja 1, Centro» como equipo.

---

### User Story 3 - Quitar un equipo desde lejos (Priority: P1)

Un equipo se pierde, lo roban o ya no se usa. Elena lo quita desde la web y deja de servir.

**Why this priority**: es la respuesta a un robo; mientras no exista, la app no debe usarse con datos reales.

**Independent Test**: quitar un equipo con conexión y otro sin conexión, volver a conectar el segundo y registrar de nuevo el primero.

**Acceptance Scenarios**:

1. **CU-08-E19** **Dado** que Caja 1 está en uso, **Cuando** Elena la quita y escribe el motivo, **Entonces** el servidor rechaza su siguiente solicitud, y la app borra los datos guardados y muestra «Este equipo ya no tiene acceso».
2. **CU-08-E20** **Dado** que quitaron un equipo que estaba sin internet, **Cuando** se conecta otra vez con la app abierta, **Entonces** borra sus datos y muestra el mismo aviso; mientras siga sin internet, lo guardado deja de verse a las 12 horas del último ingreso, como hasta hoy.
3. **CU-08-E21** **Dado** la ventana para quitar un equipo, **Cuando** Elena no escribe el motivo, **Entonces** no puede quitarlo, tampoco enviando la solicitud directo al servidor.
4. **CU-08-E22** **Dado** que Elena quitó Caja 1, **Cuando** quiere usarla otra vez, **Entonces** debe registrarla con un código nuevo y aprobarla; la anterior sigue en la lista, «Sin acceso», con quién la quitó, cuándo y por qué.
5. **CU-08-E23** **Dado** que Jorge tiene su teléfono y una computadora con sesión abierta, **Cuando** Elena quita el teléfono, **Entonces** su sesión de la computadora sigue abierta.
6. **CU-08-E24** **Dado** una persona sin permiso para quitar equipos, **Cuando** envía esa solicitud al servidor, **Entonces** se rechaza, el equipo sigue funcionando y el intento queda registrado.
7. **CU-08-E63** **Dado** que Caja 1 es de Centro y Centro se cerró, **Cuando** Elena abre Dispositivos, **Entonces** Caja 1 sigue en la lista con la marca «Sucursal cerrada», y puede ver su ficha y quitarla con un motivo; no puede generar un código ni aprobar un equipo de Centro, tampoco enviando la solicitud directo al servidor.

---

## Parte B. Mi cuenta y el ingreso

**El correo es opcional.** Sin correo configurado, el ERP funciona con sus propios medios y nada de esta parte se detiene. Con correo se suman el enlace para recuperar la contraseña y el correo de equipo nuevo; no reemplazan lo anterior. Los escenarios E25 a E33, E53 a E55, E58 y E62 son de una instalación con correo; E57 y E61, de una sin correo; el resto vale en las dos.

### User Story 4 - Recuperar la contraseña (Priority: P1)

Quien olvidó su contraseña vuelve a entrar con una temporal que le da un Administrador (CU-19-E40). Si la instalación tiene correo, también puede pedir un enlace, recibirlo en su correo del trabajo y crear una nueva sin llamar a nadie.

**Why this priority**: es el pedido más común en cualquier sistema; hoy detiene a la persona hasta que un Administrador esté disponible.

**Independent Test**: sin correo configurado, tocar «Olvidé mi contraseña» en la web y en la app; con correo, pedir el enlace con una cuenta normal, una sin correo, una dada de baja, una bloqueada y un usuario inventado; usar el enlace dos veces y después de vencido.

**Acceptance Scenarios**:

1. **CU-08-E25** **Dado** que Jorge tiene correo, **Cuando** toca «Olvidé mi contraseña», escribe su usuario y toca «Enviar enlace», **Entonces** ve «Revisa tu correo» y el enlace le llega en 5 minutos como máximo.
2. **CU-08-E26** **Dado** un usuario que no existe, uno sin correo o uno dado de baja, **Cuando** alguien pide el enlace, **Entonces** ve la misma pantalla en un tiempo parecido y no se envía nada.
3. **CU-08-E27** **Dado** que Jorge abre el enlace, **Cuando** crea una contraseña que cumple las reglas, **Entonces** la anterior deja de servir, se cierran todas sus sesiones de la web y de la app, y entra con la nueva.
4. **CU-08-E28** **Dado** un enlace ya usado, con más de 30 minutos o pedido antes de que Jorge cambiara su contraseña, **Cuando** alguien lo abre, **Entonces** ve que ya no sirve y puede pedir otro.
5. **CU-08-E29** **Dado** que Raúl entra con código, **Cuando** recupera su contraseña por correo, **Entonces** al entrar debe escribir también el código: el enlace nunca lo reemplaza.
6. **CU-08-E30** **Dado** que Silvia tiene accesos delicados y no conectó su celular, **Cuando** pide el enlace, **Entonces** ve la misma pantalla y no se envía: un Administrador le da una contraseña temporal.
7. **CU-08-E31** **Dado** que la cuenta de Marco se bloqueó por 5 intentos fallidos, **Cuando** crea una contraseña nueva desde su correo, **Entonces** puede entrar de inmediato.
8. **CU-08-E32** **Dado** que se pidieron 3 enlaces para Jorge en una hora, **Cuando** alguien pide otro, **Entonces** ve la misma pantalla y no se envía.
9. **CU-08-E33** **Dado** que Diego está en el ingreso de la app, **Cuando** toca «Olvidé mi contraseña», **Entonces** hace lo mismo en el navegador del teléfono y después entra en la app con la contraseña nueva.
10. **CU-08-E57** **Dado** que la instalación no tiene correo configurado, **Cuando** alguien toca «Olvidé mi contraseña» en la web o en la app, **Entonces** ve «Pide a tu administrador una contraseña temporal», igual para todas las personas y sin «Enviar enlace»; si envía el pedido directo al servidor, no se crea ningún enlace y la respuesta no depende del usuario.
11. **CU-08-E58** **Dado** que ya se llegó al tope de enlaces de un mismo origen o al tope general, **Cuando** alguien pide otro para cualquier cuenta, **Entonces** ve la misma pantalla, no se envía y, si es el tope general, el equipo técnico recibe un aviso.
12. **CU-08-E62** **Dado** que el correo está configurado pero el servicio no responde, **Cuando** Jorge pide el enlace, **Entonces** ve la misma pantalla de siempre, el sistema reintenta mientras el enlace sirva y el equipo técnico recibe un aviso.

---

### User Story 5 - Cambiar mi contraseña y mi celular (Priority: P2)

Cada persona abre Mi cuenta, ve qué puede hacer y cambia lo suyo.

**Why this priority**: evita pedidos al Administrador, pero la tienda puede trabajar unos días sin esto: él ya puede dar contraseñas y quitar celulares.

**Independent Test**: cambiar la contraseña y el celular de Ana con datos buenos y malos, encender y apagar el código de Marco, e intentar cambiar la cuenta de otra persona.

**Acceptance Scenarios**:

1. **CU-08-E34** **Dado** que Ana abre Mi cuenta en la web, **Cuando** mira sus datos, **Entonces** ve sus perfiles con sus sucursales, los módulos a los que entra y sus límites, sin poder cambiarlos; no ve nada del PIN.
2. **CU-08-E35** **Dado** que Ana escribe bien su contraseña actual y, si usa el código del celular, también un código bueno, **Cuando** guarda una nueva que cumple las reglas, **Entonces** la anterior deja de servir, sus otras sesiones se cierran en un minuto como máximo y la que está usando sigue abierta.
3. **CU-08-E36** **Dado** que Ana escribe mal su contraseña actual, **Cuando** intenta cambiarla, **Entonces** no cambia y el fallo cuenta para el bloqueo de 5 intentos.
4. **CU-08-E37** **Dado** una contraseña nueva de menos de 8 caracteres, con su usuario o que no se repite igual, **Cuando** Ana la escribe, **Entonces** ve qué regla falta y no puede guardarla.
5. **CU-08-E38** **Dado** que Ana cambió de teléfono y conserva el anterior, **Cuando** escribe un código del anterior y conecta el nuevo, **Entonces** los códigos del anterior dejan de servir y sus otras sesiones se cierran.
6. **CU-08-E39** **Dado** que Ana empezó a cambiar de celular, **Cuando** sale antes de conectar el nuevo, **Entonces** el anterior sigue sirviendo.
7. **CU-08-E40** **Dado** que el perfil de Marco no exige el código, **Cuando** enciende «Pedir código del celular» y conecta su teléfono, **Entonces** se lo piden desde su próximo ingreso; **Cuando** lo apaga, **Entonces** debe escribir antes un código bueno.
8. **CU-08-E41** **Dado** que el perfil de Elena exige el código, **Cuando** abre Mi cuenta, **Entonces** ese interruptor está encendido y fijo, con «Tu perfil lo necesita»; si envía el cambio directo al servidor, se rechaza.
9. **CU-08-E42** **Dado** que Diego abre Mi cuenta en la app, **Cuando** la mira, **Entonces** ve su nombre, su perfil y su sucursal, y puede cambiar su contraseña o cerrar su sesión; no ve el PIN ni la huella. **Dado** que no hay internet, **Entonces** ve lo mismo, y cambiar la contraseña le dice que necesita internet.
10. **CU-08-E43** **Dado** que Marco cambia la solicitud para nombrar a Diego, **Cuando** llega al servidor, **Entonces** no cambia la cuenta de Diego ni recibe datos suyos.
11. **CU-08-E56** **Dado** que Elena entró con su código y cerró su sesión, **Cuando** entra otra vez en el mismo navegador, aunque sea minutos después, **Entonces** le piden su contraseña y un código, y la página no ofrece recordar el equipo.

---

La historia 6, los escenarios CU-08-E44 a E49 y los requisitos FR-026 a FR-028 eran para no repetir el código por 7 días. Se retiraron el 2026-12-29 (decisión 7). Sus números no se vuelven a usar.

---

### User Story 7 - Ver mis sesiones y enterarme de un ingreso extraño (Priority: P2)

Cada persona ve dónde tiene su cuenta abierta, cierra lo que no reconoce y se entera cuando alguien entra desde un equipo nuevo: siempre con un aviso dentro del ERP y, si la instalación tiene correo, también con un correo.

**Why this priority**: ayuda a notar un robo de contraseña; el Administrador ya puede cerrar sesiones.

**Independent Test**: abrir la cuenta de Ana en dos navegadores y en la app, cerrar una sesión, y entrar desde un navegador nuevo: con correo, con el interruptor encendido y apagado; y sin correo configurado. En los tres casos, intentar quitar el aviso desde el navegador nuevo.

**Acceptance Scenarios**:

1. **CU-08-E50** **Dado** que Ana tiene tres sesiones abiertas, **Cuando** abre Mi cuenta en la web, **Entonces** ve cada una con su navegador, o con el nombre del equipo si es de la app, y su último uso; la que está usando dice «Este equipo, ahora».
2. **CU-08-E51** **Dado** esa lista, **Cuando** Ana cierra una sesión, **Entonces** en un minuto como máximo deja de recibir datos.
3. **CU-08-E52** **Dado** que Marco envía la solicitud para cerrar una sesión de Ana, **Cuando** llega al servidor, **Entonces** se rechaza y la sesión de Ana sigue abierta.
4. **CU-08-E53** **Dado** que Ana tiene correo y «Avisarme por correo» encendido, **Cuando** alguien entra con su cuenta desde un navegador o equipo que ella no había usado, **Entonces** recibe en 5 minutos como máximo un correo con la fecha, la hora, el navegador o equipo y qué hacer si no fue ella.
5. **CU-08-E54** **Dado** que Ana ya entró desde ese navegador, **Cuando** entra otra vez, **Entonces** no recibe otro correo; con el interruptor apagado no recibe ninguno.
6. **CU-08-E55** **Dado** que Marco no tiene correo, **Cuando** abre Mi cuenta, **Entonces** «Avisarme por correo» está apagado y sin poder tocarse, y dice que pida al Administrador agregar su correo.
7. **CU-08-E59** **Dado** que Ana tiene una sesión abierta en su navegador de siempre, **Cuando** alguien entra con su cuenta desde un navegador o equipo que ella no había usado, **Entonces** esa sesión y «Mis sesiones» muestran que entraron desde un equipo nuevo, con la fecha, la hora y el navegador o equipo, hasta que Ana lo revise. Si no tenía otra sesión abierta, lo ve en su próximo ingreso.
8. **CU-08-E60** **Dado** ese aviso, **Cuando** quien entró desde el equipo nuevo intenta quitarlo, también enviando la solicitud directo al servidor, **Entonces** no puede y el aviso sigue; Ana sí lo quita desde un navegador o equipo que ya usaba antes de ese ingreso.
9. **CU-08-E61** **Dado** que la instalación no tiene correo configurado, **Cuando** Ana abre Mi cuenta, **Entonces** no ve «Avisarme por correo», y sus sesiones y los avisos dentro del ERP funcionan igual.

---

### Edge Cases

**Equipos**

- Elena cierra la ventana del código sin anotarlo: genera otro para el mismo nombre y el anterior deja de servir.
- Alguien ajeno escribe el código antes que la tienda: su equipo queda «Por aprobar» con otras palabras, Elena lo rechaza y genera uno nuevo. Sin aprobación no recibe ningún dato.
- Dos personas aprueban y rechazan el mismo equipo a la vez: vale la primera; la segunda ve cómo quedó y quién lo decidió.
- Un equipo por aprobar no tiene internet: conserva sus palabras y «Comprobar ahora» le dice que no hay conexión.
- Se desinstala la app o se borran sus datos: el equipo pierde su registro y necesita un código nuevo. El anterior sigue en la lista hasta que alguien lo quite; mientras tanto, su nombre está ocupado.
- El equipo tiene mal la hora: la app sigue funcionando o le dice que la corrija. Nunca falla sin decir por qué.
- Un equipo pasa a otra tienda, cambia de nombre o de dueño: se quita y se registra otra vez.
- Dan de baja a la dueña de un teléfono: deja de entrar, como en la especificación 007, y sus datos se borran al conectarse. El teléfono sigue en la lista hasta que alguien lo quite; si la reactivan, vuelve a servirle.
- A la dueña de un teléfono le cambian las sucursales: el teléfono trabaja con las nuevas.
- Se cierra una sucursal: nadie trabaja en sus cajas; si se abre otra vez, vuelven a servir sin registrarlas, salvo las que se hayan quitado. Mientras tanto siguen en la lista (CU-08-E63).
- Un equipo registrado lleva más de 24 horas sin comunicarse: se ve «Sin conexión». No pierde su registro por eso.

**Cuenta e ingreso**

- El servicio de correo está configurado y no responde: la pantalla de «Olvidé mi contraseña» no cambia, el sistema reintenta mientras el enlace sirva y el equipo técnico recibe un aviso. El Administrador puede dar una contraseña temporal.
- La configuración del correo está incompleta: cuenta como no configurado, el servidor lo dice al equipo técnico al arrancar y el ERP funciona igual.
- El correo de una persona está mal escrito: el enlace llega a otra persona, que tendría que abrirlo en 30 minutos. El correo muestra solo el nombre y el usuario, ningún dato de la tienda. El Administrador lo corrige en Usuarios.
- Dos personas comparten el mismo correo: cada enlace dice de qué usuario es y cambia solo esa cuenta.
- Una persona perdió su celular: no puede cambiarlo desde Mi cuenta; lo quita un Administrador (CU-19-E36).
- La única Administradora olvida su contraseña o pierde su celular: el equipo técnico la recupera desde el servidor (`docs/operacion/recuperar-administrador.md`). Si hay correo y ya conectó su celular, también puede pedir el enlace. Conviene tener dos Administradoras.
- Una persona con contraseña temporal sin usar pide el enlace: puede crear la suya y la temporal deja de servir.
- Alguien pide muchos enlaces para molestar: Jorge recibe 3 por hora como máximo, y su contraseña y sus sesiones no cambian mientras no abra uno. Si los pide para muchas cuentas, lo frenan el tope por origen y el general (FR-037); mientras tanto, el Administrador puede dar contraseñas temporales.
- Alguien borra las cookies de su navegador: recibe el aviso al entrar, porque el sistema ya no reconoce ese navegador.
- Una persona cambia de equipo y ya no tiene el anterior: el aviso se quita solo a los 30 días.
- Un extraño entra desde dos equipos: el primero no puede quitar el aviso del segundo, porque un equipo con su propio aviso pendiente no responde ninguno.
- Alguien prueba códigos del celular en Mi cuenta: después de 5 comprobaciones en 15 minutos, buenas o malas, debe esperar.
- El primer ingreso de una cuenta no envía aviso.
- Un perfil deja de exigir el código a una persona: su celular sigue conectado y desde ese momento puede apagarlo en Mi cuenta.

## Requirements *(mandatory)*

### Functional Requirements

**Registrar y aprobar equipos**

- **FR-001**: Registrar un equipo DEBE pedir su sucursal, para qué se usará (caja, depósito o celular de una persona) y un nombre de hasta 60 caracteres. El nombre no se repite entre los equipos sin quitar de la misma sucursal, sin distinguir mayúsculas ni tildes. Si es el celular de una persona, DEBE elegirse una persona activa que trabaje en esa sucursal.
- **FR-002**: El código DEBE tener 8 letras y números que no se confundan entre sí, vencer a los 15 minutos, servir para un solo equipo y poder anularse. Generar otro para el mismo nombre y sucursal anula el anterior. No queda escrito en registros ni en el historial.
- **FR-003**: La app DEBE aceptar el código escrito a mano, sin distinguir mayúsculas ni espacios, o leído de un cuadro QR con la cámara. Un código que no sirve DEBE dar siempre el mismo mensaje, sin decir la causa.
- **FR-004**: Tras 5 códigos incorrectos seguidos, un equipo DEBE esperar 15 minutos. El servidor DEBE frenar también a quien prueba códigos sin usar la app.
- **FR-005**: Un equipo que usó su código DEBE quedar «Por aprobar», sin acceso a ningún dato. El equipo y la web DEBEN mostrar las mismas tres palabras, que salen de la identidad de ese equipo: otro equipo muestra otras. Repetir el envío desde el mismo equipo NO DEBE crear otro registro.
- **FR-006**: Aprobar DEBE dejar el equipo en uso; rechazar DEBE dejarlo sin acceso. La identidad del equipo se crea en él y NO DEBE poder copiarse a otro.
- **FR-007**: La lista DEBE mostrar nombre, sucursal, último uso y estado: «Por aprobar», «Activo», «Sin conexión» (más de 24 horas sin comunicarse) o «Sin acceso». Primero van los que esperan aprobación. Los equipos de una sucursal cerrada DEBEN seguir en la lista, con la marca «Sucursal cerrada», para quien puede ver los de esa sucursal. La ficha DEBE mostrar el modelo, la persona dueña si la hay, y quién generó el código, lo aprobó, lo rechazó o lo quitó, y cuándo.

**Usar equipos**

- **FR-008**: El servidor DEBE atender a la app solo si la solicitud viene de un equipo activo y lo demuestra en cada una; una sesión copiada a otro equipo, una solicitud repetida o una alterada se rechazan. Los reintentos normales de la app NO DEBEN rechazarse por eso ni aplicarse dos veces.
- **FR-009**: Termina la excepción de la especificación 005 que dejaba usar la app sin registro en local y staging: la regla DEBE valer en todos los entornos.
- **FR-010**: En una caja o un equipo de depósito DEBE entrar solo quien trabaja en su sucursal, y ver únicamente los datos de ella. En el celular de una persona DEBE entrar solo esa persona, con todas sus sucursales. Si no puede entrar, la app DEBE decir por qué en una frase.
- **FR-011**: Cerrar la sesión, dejar que venza o actualizar la app NO DEBE quitar el registro del equipo.
- **FR-012**: Lo que se haga desde la app DEBE quedar en el historial y en la lista de sesiones con el nombre y la sucursal del equipo.

**Quitar equipos**

- **FR-013**: Quitar un equipo DEBE pedir un motivo de hasta 300 caracteres y regir desde la siguiente solicitud de ese equipo. No cierra las sesiones de la persona en otros equipos. También se puede quitar un equipo de una sucursal cerrada.
- **FR-014**: Un equipo quitado o rechazado que se comunica con el servidor DEBE borrar los datos y las sesiones guardados en él, y mostrar que ya no tiene acceso. Para volver a usarlo necesita un código nuevo. Su ficha anterior se conserva.

**Recuperar la contraseña**

- **FR-015**: Desde el ingreso de la web y de la app, una persona que olvidó su contraseña DEBE saber cómo recuperarla. Sin correo configurado, la pantalla DEBE decirle que pida una temporal a su Administrador. Con correo configurado, DEBE poder además pedir un enlace con su usuario; la respuesta DEBE ser la misma y tardar parecido exista o no la cuenta, tenga o no correo. Lo que muestra la pantalla DEBE depender de la instalación, nunca de la persona.
- **FR-016**: El enlace DEBE enviarse solo al correo registrado de una cuenta activa, vencer a los 30 minutos y servir una vez. Cambiar la contraseña por cualquier camino DEBE anular los enlaces anteriores. Como máximo se envían 3 por hora a una cuenta.
- **FR-017**: Crear la contraseña desde el enlace DEBE aplicar las reglas de siempre (8 caracteres como mínimo y sin el usuario), cerrar todas las sesiones, anular la temporal si había una y quitar el bloqueo por intentos fallidos.
- **FR-018**: El enlace NO DEBE reemplazar el código del celular. A una persona con accesos delicados que todavía no conectó su celular NO DEBE enviársele: si no, quien lea su correo podría conectar el suyo.

**Mi cuenta**

- **FR-019**: Mi cuenta DEBE mostrar a cada persona sus perfiles con sus sucursales, y en la web también sus módulos y límites, sin poder cambiarlos. Cada persona DEBE ver y cambiar solo su propia cuenta.
- **FR-020**: Cambiar la contraseña DEBE pedir la actual en ese momento, aunque la sesión esté abierta, y aplicar las reglas de siempre. A quien usa el código del celular DEBE pedirle también uno. Los fallos cuentan para el bloqueo de 5 intentos. La contraseña DEBE escribirse solo en la página de ingreso, tanto desde la web como desde la app.
- **FR-021**: Cambiar de celular DEBE pedir un código del anterior; el anterior sirve hasta conectar el nuevo.
- **FR-022**: Quien no está obligado a usar el código DEBE poder encenderlo, y apagarlo con un código bueno. Quien está obligado NO DEBE poder apagarlo.
- **FR-023**: Cambiar la contraseña o el celular propios DEBE cerrar las demás sesiones de esa persona en 60 segundos como máximo y conservar la que está usando.
- **FR-024**: La web DEBE mostrar las sesiones abiertas de la persona y permitir cerrar una por una las que no está usando, con efecto en 60 segundos como máximo.
- **FR-025**: En la app, Mi cuenta DEBE permitir cambiar la contraseña y cerrar la sesión, y verse también sin internet. El celular del código, las sesiones y «Avisarme por correo» se manejan en la web; el aviso de equipo nuevo dentro del ERP se ve y se quita en las dos (FR-038).

**Código del celular**

- **FR-034**: A quien usa el código DEBE pedírsele en cada ingreso, en la web y en la app, junto con su contraseña y sin opción de omitirlo por unos días. Mientras la sesión siga abierta no se repite, salvo donde otro requisito lo pide. Quién está obligado a usarlo no cambia (RF-SEC-02).

**Correo opcional**

- **FR-035**: El correo DEBE ser opcional. Sin él, todo lo demás de esta especificación DEBE funcionar, y NO DEBEN mostrarse «Enviar enlace» ni «Avisarme por correo». Se activa en la configuración del servidor, con una prueba de envío para el equipo técnico; no hay pantalla para eso y la clave del servicio NO DEBE verse en el ERP ni en los registros.
- **FR-036**: «No configurado» y «falló» DEBEN tratarse distinto. Si está configurado y falla, el sistema DEBE reintentar, avisar al equipo técnico y no cambiar lo que ve la persona.
- **FR-037**: Además de los 3 enlaces por hora de cada cuenta (FR-016), DEBE haber un tope por origen y uno general: al inicio, 10 por hora desde un mismo origen y 50 por día en toda la instalación, como parámetros. Los avisos de equipo nuevo no cuentan en esos topes.

**Avisos de equipo nuevo**

- **FR-038**: Cuando una persona entra desde un navegador o equipo que no había usado antes, el ERP DEBE avisarle en sus otras sesiones, de la web y de la app, y en «Mis sesiones», con la fecha, la hora y el navegador o equipo. El aviso NO DEBE poder apagarse. Se quita cuando la persona lo revisa desde un navegador o equipo que ya usaba antes de ese ingreso, o solo a los 30 días; el equipo que lo originó y los que entraron después NO DEBEN poder quitarlo. No se crea en el primer ingreso de la cuenta.

- **FR-029**: Si el correo está configurado, cuando una persona con correo entra desde un navegador o equipo que no había usado antes, el sistema DEBE avisarle también por correo, salvo que lo haya apagado. Ese correo está encendido al inicio y no se envía en el primer ingreso de la cuenta. Si el correo falla, la persona entra igual.
- **FR-030**: Los correos DEBEN estar en español, decir de qué usuario se trata y qué hacer si no fue esa persona, y no incluir contraseñas, códigos ni datos de la tienda. El aviso de equipo nuevo NO DEBE traer enlaces.

**Permisos, historial y errores**

- **FR-031**: Cada operación DEBE declarar y verificar en el servidor su permiso y su sucursal. Equipos: `device:view` (ver), `device:create` (generar y anular códigos), `device:approve` (aprobar y rechazar) y `device:revoke` (quitar); los cuatro son delicados y de inicio solo los tiene el Administrador. Cuenta propia: `self:view` y `session:close`, que ya existen, y `self:edit`, nuevo, para la contraseña, el celular y los avisos; los tiene toda persona con cuenta, solo sobre la suya.
- **FR-032**: DEBEN quedar en el registro que no se puede cambiar: generar y anular un código, registrar, aprobar, rechazar y quitar un equipo; pedir un enlace para una cuenta que existe, recuperar o cambiar la contraseña; cambiar, encender o apagar el celular; cerrar una sesión propia, encender o apagar los avisos, quitar un aviso de equipo nuevo, y cada intento rechazado por falta de permiso. Con persona si se conoce, fecha y equipo, y nunca con la contraseña, el código ni el enlace.
- **FR-033**: Los errores DEBEN mostrarse junto al campo en una frase corta, el botón DEBE estar apagado hasta completar, y el servidor DEBE revisar las mismas reglas (RNF-29).

### Key Entities *(include if feature involves data)*

- **Equipo**: nombre, sucursal, uso, modelo, persona dueña si es un celular, su identidad que no se puede copiar, estado, último uso, y quién lo registró, aprobó o quitó, cuándo y por qué.
- **Código de registro**: equipo que se va a registrar, vencimiento, quién lo generó y si ya se usó o se anuló.
- **Enlace de recuperación**: cuenta, vencimiento y si ya se usó.
- **Navegador o equipo conocido**: persona y desde dónde ya entró, para no repetir el aviso.
- **Preferencia de avisos**: si la persona recibe el correo de equipo nuevo.
- **Aviso de equipo nuevo**: persona, navegador o equipo que entró, fecha y hora, y cuándo y desde dónde se quitó.
- **Sesión**: ya existe desde H1; suma el equipo registrado.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: En la prueba con usuarios, una persona en la oficina y otra en la tienda registran y aprueban un equipo en menos de 3 minutos, sin ayuda técnica.
- **SC-002**: Ninguna solicitud de un equipo sin registrar, por aprobar, rechazado o quitado recibe datos, comprobado de forma automática en todas las operaciones de la app y en cada cambio.
- **SC-003**: En 50 equipos quitados seguidos, el 100 % queda sin acceso en su siguiente solicitud, y la app con conexión borra sus datos en menos de 1 minuto.
- **SC-004**: Con correo configurado, el 95 % de los correos de recuperación y de aviso llega al servidor de correo de la persona en menos de 1 minuto, y el 99 % en menos de 5.
- **SC-005**: Con usuarios que existen y que no existen, ni el mensaje ni el tiempo de respuesta permiten distinguirlos, medido en 100 intentos de cada uno.
- **SC-006**: Con correo configurado, una persona recupera su contraseña en menos de 3 minutos desde que le llega el correo, sin ayuda.
- **SC-007**: Ninguno de los intentos de cambiar la cuenta de otra persona, enviados directo al servidor, tiene efecto.
- **SC-008**: Demostrar que la solicitud viene de un equipo aprobado agrega menos de 50 milisegundos en el 95 % de las solicitudes de la app.
- **SC-009**: Con 50 equipos, la lista y la ficha se muestran en menos de 1 segundo en el 95 % de los casos.
- **SC-010**: Las pantallas web se usan solo con teclado, las de la app con el lector de pantalla del teléfono, y todas cumplen el contraste de RNF-13.
- **SC-011**: Las pruebas de la Parte B se ejecutan con y sin correo configurado, y sin correo pasan todas las que no son del correo.

## Assumptions

### Decisiones

Cada una dice lo que propone esta especificación. Estado al 2026-12-29, según lo que respondió la persona responsable del proyecto.

| Decisión | Estado | Qué falta |
|---|---|---|
| 1. Una especificación en dos partes | Confirmada con la Parte A | |
| 2. Quién entra en cada equipo | Confirmada con la Parte A | |
| 3. Dónde se escribe la contraseña | Confirmada | |
| 4. Sin enlace para quien no conectó su celular | Confirmada | |
| 5. El correo es opcional | Decidida, distinta de lo propuesto | Nada para construir. Para activarlo: elegir el servicio, el dominio de la empresa y quién lo administra |
| 6. Plazos | Confirmada | |
| 7. Código en cada ingreso | Decidida, distinta de lo propuesto | |
| 8. Cerrar las otras sesiones | Confirmada | |
| 9. Se acaba la app sin registro | Confirmada | |
| 10. Aviso de equipo nuevo encendido | Confirmada | |

1. **Una sola especificación, en dos partes.** Las cuatro piezas cambian el mismo módulo, el mismo contrato y el mismo servicio de ingreso, que en este proyecto se tocan en una sola rama a la vez: dos especificaciones no permitirían avanzar en paralelo. La Parte A no depende de la B, va primero y basta para CU-17. Si el correo se atrasa, la Parte A se aprueba y se construye sola.
2. **Quién entra en cada equipo** (FR-010): en una caja o depósito, solo quien trabaja en esa sucursal; en el celular de una persona, solo ella, con todas sus sucursales. No estaba escrito en ningún documento. Vale igual si el vendedor lleva la venta a una caja central o si cobra él mismo; cuál se usa hoy en la tienda se confirma para las ventas (CU-01). Que el vendedor prepare la venta en su equipo y la envíe a la caja no está en los documentos: si se quiere, necesita su propia especificación.
3. **Dónde se escribe la contraseña** (FR-020): solo en la página de ingreso. El prototipo de Mi cuenta la pide en una ventana del ERP; se propone que «Cambiar» lleve a la página de ingreso y vuelva. Así el ERP nunca ve una contraseña, y la web y la app hacen lo mismo. Cambia un prototipo aprobado.
4. **Sin enlace para quien tiene accesos delicados y no conectó su celular** (FR-018). Afecta solo a cuentas nuevas o a las que les quitaron el celular.
5. **El correo es opcional** (FR-035 a FR-038). La propuesta era elegir un servicio antes de construir; se decidió que, sin correo, el ERP use sus propios medios. Primero se construye todo lo que funciona sin correo y al final el envío, por SMTP, para poder cambiar de servicio con la configuración. No hay servicio elegido: se compararon Resend, Amazon SES y el correo de Hostinger, y se recomendó empezar con Resend. Antes de activarlo con datos reales hay que revisar la Ley 29733, porque el servicio recibiría nombres y correos del personal. El resumen diario de stock (especificación 003) sigue la misma regla.
6. **Plazos**: 30 minutos para el enlace, 3 enlaces por hora a una cuenta y 24 horas para ver un equipo «Sin conexión». Con el correo opcional se sumaron, confirmados también el 2026-12-29: 10 enlaces por hora desde un mismo origen, 50 por día en toda la instalación (FR-037) y 30 días para que el aviso de equipo nuevo se quite solo (FR-038). Los 15 minutos del código, los 5 minutos del correo y los 7 días ya estaban en los prototipos o en los requisitos.
7. **El código se pide en cada ingreso** (FR-034). La propuesta era recordar el navegador por 7 días y no se aceptó. Es más seguro, y el costo es que quien entra varias veces al día escribe el código cada vez. Cambia RF-SEC-02 y dos prototipos aprobados: la página de ingreso y Mi cuenta.
8. **Cambiar la contraseña o el celular cierra las otras sesiones** (FR-023), y la que se está usando sigue.
9. **Se acaba la app sin registro** (FR-009): al publicar la Parte A en staging, los teléfonos de prueba dejan de entrar hasta que se registren.
10. **El correo de equipo nuevo empieza encendido** (FR-029), como en el prototipo, para quien tiene correo. El aviso dentro del ERP no se apaga (FR-038).

### Pantallas

Aprobar, rechazar y quitar equipos sí está dibujado: `web-usuarios.html`, vistas `dispositivos`, `dispositivo-nuevo`, `dispositivo-codigo` y `dispositivo-quitar`.

La persona responsable del proyecto aprobó el 2026-12-29 lo que faltaba de la historia 1:

- `web-usuarios.html`: `dispositivos-vacio`, `dispositivo-persona`, `dispositivo-codigo` con el cuadro QR, `dispositivo-registrado` (la ventana del código pasa sola a las tres palabras, research R14) y `dispositivo-rechazado`. La ficha de un equipo quitado muestra el motivo, y Caja 3 la registró Elena.
- `app-acceso.html`: `espera`, `sin-conexion` y `leer-qr`. Esta última es una referencia: la pantalla real es la del lector de Google (research R13).

Ese mismo día aprobó los avisos de la historia 2, en `app-acceso.html`: `otra-sucursal`, `otra-persona`, `sucursal-cerrada` y `hora`. Los tres primeros salen con la sesión ya cerrada y su botón vuelve a pedir usuario y contraseña. `hora` muestra la que tiene el equipo y abre los ajustes de Android; en un teléfono bajo debe poder deslizarse.

El 2026-12-30 aprobó la ficha de un equipo quitado, de la historia 3, en `web-usuarios.html`, vista `dispositivo-quitado`: motivo, quién lo quitó y cuándo, último uso, quién lo aprobó y quién generó el código. «Puede usarse» no se muestra en un equipo quitado ni en uno rechazado.

Ese mismo día aprobó la marca «Sucursal cerrada» (CU-08-E63), en `web-usuarios.html`, vista `dispositivo-cerrada`. La marca va debajo de la sucursal en la lista y también en la ficha. Mientras la sucursal esté cerrada, la ficha cambia «Puede usarse» por el botón «Quitar equipo» y dice «Nadie puede usarlo hasta que Surquillo abra otra vez»; «Sin conexión» va en gris, porque ahí es lo normal. Una vez quitado, dice «Para usarlo otra vez, regístralo en una sucursal abierta». Con la misma aprobación, todas las fichas muestran quién generó el código (FR-007); en un equipo por aprobar reemplaza a «Lo registró».

También el 2026-12-30 aprobó los primeros dibujos de la Parte B:

- **«Olvidé mi contraseña» sin correo** (CU-08-E57): vista `olvide` de `web-acceso.html` y de `app-acceso.html`. Dice «Pide a tu administrador una contraseña temporal» y «Con ella entras y creas la tuya», sin pedir el usuario. «administrador» va en minúscula, como en el resto de las pantallas.
- **Aviso de equipo nuevo** (CU-08-E59 a E61, FR-038): una franja con «Revisar» y sin forma de cerrarla, que no impide seguir trabajando. Está dibujada en el inicio de la web (`web-acceso.html`, `inicio-equipo-nuevo`) y en Leads de la app (`app-mis-leads.html`, `inicio-equipo-nuevo`), y sale igual en todas las páginas de la web y en las pantallas principales de la app.
- **La pregunta «¿Entraste tú?»**: `web-mi-cuenta.html`, `equipo-nuevo` y `equipo-nuevo-no`, y `app-acceso.html`, `equipo-nuevo` y `equipo-nuevo-no`. «Sí, fui yo» quita el aviso. «No fui yo» lleva a cambiar la contraseña, que cierra las demás sesiones (FR-023); si se cancela, el aviso sigue. Los dos botones se ven iguales, para que nadie conteste «Sí» sin leer.
- **En el equipo nuevo**: `web-mi-cuenta.html`, `equipo-nuevo-ahi`. El aviso se ve sin botones y dice «Confírmalo desde un equipo que ya usabas».

Con la misma aprobación, las sesiones de Mi cuenta dicen el navegador y ya no la tienda (CU-08-E50). «No fui yo» lleva a la página de ingreso, como cualquier cambio de contraseña.

Ese mismo día aprobó los dibujos de la historia 5:

- **Cambiar la contraseña en la web** (CU-08-E35 a E37, FR-020): `web-acceso.html`, `contrasena-actual`, `contrasena-actual-error` y `contrasena-cambiar`, y `web-mi-cuenta.html`, `contrasena-guardada`. Son dos pasos: la nueva se pide recién cuando la actual es correcta. Quien usa el código ve en medio la página que ya existe para escribirlo (`mfa-codigo`), también desde la app. «Cancelar» regresa a Mi cuenta sin cambiar nada. Al guardar, Mi cuenta lo dice y muestra solo la sesión que se está usando.
- **Cambiar la contraseña en la app** (CU-08-E42): `app-acceso.html`, `contrasena-actual`, `contrasena-cambiar` y `contrasena-guardada`, con los mismos dos pasos en el navegador del teléfono. Sin internet, `cuenta-sin-internet`: «Cambiar contraseña» está apagado y dice «Necesitas internet».
- **Cambiar de celular** (CU-08-E38 y E39): `web-mi-cuenta.html`, `celular` y `celular-guardado`, y `web-acceso.html`, `celular-nuevo`, que dice «El anterior sirve hasta que conectes este».
- **Encender y apagar el código** (CU-08-E40): `web-mi-cuenta.html`, `codigo-apagado`, `codigo-encendido`, `codigo-apagar` y `codigo-apagar-error`, y `web-acceso.html`, `celular-encender`. El interruptor no cambia hasta conectar el celular o escribir un código bueno.
- **Sin omitir el código** (CU-08-E56, decisión 7): se quitaron «No pedirlo en este equipo por 7 días» y «Recordar este equipo».

Falta dibujar o ajustar, antes de construir cada historia:

| Dónde | Qué falta | Historia |
|---|---|---|
| Página de ingreso | Enlace que ya no sirve, y las vistas de recuperar en el ancho de un teléfono | 4, con correo |
| Correos | Los dos textos: recuperar la contraseña e ingreso desde un equipo nuevo | 4 y 7, con correo |
| Web, Mi cuenta | «Avisarme por correo» para quien no tiene correo; en una instalación sin correo no se muestra | 7 |

Partes dibujadas que esperan a su sprint y no se muestran todavía: el PIN y la huella en Mi cuenta (9), «Puede tener ventas sin enviar» y el aviso de ventas perdidas al quitar un equipo (12), y la pestaña «Para marcar asistencia» (asistencia). Antes de construir el PIN hay que corregir su ventana, que todavía pide la contraseña dentro del ERP (FR-020).

### Dependencias

- El ingreso, las sesiones y la app existen desde H1. El código del celular, la contraseña temporal, el bloqueo, el cierre de sesiones y el historial vienen de la especificación 007, cuya historia 6 ya está en `develop` en el servidor y en la web (2026-12-29).
- CU-17 (especificación 001) usa de aquí el equipo activo, su sucursal, su persona dueña y su identidad para firmar.
- Dispositivos es parte de Administración y no se vende aparte (especificación 008).
- El plan divide el trabajo en un PR por historia, en el orden 1, 2 y 3; después, lo que funciona sin correo (el aviso de «Olvidé mi contraseña», la 5 y la 7), y al final el envío por correo (el enlace de la 4 y el correo de la 7). Las historias 1 y 2 se publican juntas en staging.

Por comprobar en el plan, porque puede cambiar lo que ve la persona:

- Si puede enviar el enlace sin revelar si la cuenta existe, tampoco por el tiempo de respuesta.
- Cuánto dura abierta la página «Crea tu contraseña». Otro hilo lo está midiendo. Importa porque una página que quedó abierta podría guardar una contraseña después de que otra persona la cambió (especificación 007, `research.md` R13), y el enlace por correo abre esa misma página.

### Cambios propuestos a los documentos

Aplicados el 2026-12-29, al aprobar la Parte B:

- **`docs/01`**: RF-SEC-22 nuevo, recuperar la contraseña; RF-SEC-02 pide el código en cada ingreso (decisión 7); RF-SEC-21 sin «olvida el equipo recordado» y con el aviso dentro del ERP; RF-INV-09 y CU-25 con el resumen por correo opcional.
- **`docs/02`**: §3.1 sin la fila «Equipo recordado (web)» y con la contraseña olvidada y el aviso de equipo nuevo; §10 y §14.3 con el correo opcional.

Aplicados con la historia 1 (2026-12-29): de quién es cada equipo y quién entra en él (RF-SEC-07, decisión 2), y las tablas de equipos y `device:*` en sus cuatro acciones (`docs/02` §2.4 y §3.2).

Pendientes, cada uno con la historia que lo construye:

- **`docs/02` §3.2**: agregar `self:edit` a «Cualquier colaborador con usuario».
- **ADR-004 y especificación 005**: anotar que terminó la excepción temporal de H1.
- **ADR del servicio de correo**: solo cuando se elija uno, porque recibe datos personales (Ley 29733).

## Out of Scope

- PIN de turno, PIN del vendedor, huella y rostro, también en Mi cuenta: Sprint 9.
- Vender sin internet, enviar lo pendiente y los números de contingencia por equipo: Sprint 12. Qué pasa con las ventas sin enviar de un equipo quitado se revisa ahí.
- Formas de marcar asistencia y equipo de la tienda para marcar: módulo de asistencia.
- Detectar equipos alterados, ubicar un equipo en el mapa, y bloquear el teléfono entero o borrar algo fuera de la app.
- Cambiar el nombre, la sucursal o la persona de un equipo ya registrado.
- Registrar las computadoras que usan la web.
- Que cada persona cambie su nombre o su correo: lo hace el Administrador (especificación 007).
- Recuperar la contraseña por WhatsApp o mensaje de texto, y códigos de respaldo para el celular.
- Avisos por correo de otros cambios de la cuenta.
- Recordar un navegador para no repetir el código del celular (decisión 7).
