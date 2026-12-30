# Quickstart: validar los equipos de la app (Parte A)

Guía para comprobar las historias 1 a 3. Contratos en [contracts/](contracts/), datos en [data-model.md](data-model.md), decisiones en [research.md](research.md).

## Requisitos previos
- Docker encendido, JDK 25 y las herramientas de [tests/README.md](../../tests/README.md).
- `TECHSTORE_DEVICE_CODE_KEY`, de 32 caracteres o más. En local la generará `infra/compose/entorno.ps1`; en staging y producción va en los secretos del servidor.
- Personas ficticias de la especificación: Elena, Ana, Jorge, Lucía, Marco y Omar.
- Dos equipos Android con Google Play; uno debe ser el más lento que usará la tienda.

## Pruebas automáticas
```powershell
mvn -f backend/pom.xml test "-Dtest=*CU08*"
```
```powershell
mvn -f backend/pom.xml verify
```
```powershell
pnpm --dir web lint
```
```powershell
pnpm --dir web test
```
```powershell
mobile\gradlew.bat -p mobile testDebugUnitTest ktlintCheck detekt
```
```powershell
python -m pytest tests/e2e -k cu08
```
Resultado esperado: cada escenario CU-08-E1 a E24 y E63 tiene al menos una prueba con su ID y todas pasan. También quedan en verde los límites de módulos, los permisos declarados y las pruebas de CU-19.

## Recorrido manual en staging

| Paso | Escenarios | Resultado esperado |
|---|---|---|
| Elena registra «Caja 3» de Centro y prueba «caja 1», que ya existe | E1, E2 | Código con su hora de vencimiento; «Ya hay un equipo con ese nombre en Centro» |
| En la tablet escriben el código, y en otro intento leen el QR | E3 | «Falta que lo aprueben» y tres palabras; la ventana de Elena pasa sola a mostrar las mismas |
| Elena aprueba; en la tablet tocan «Comprobar ahora» | E4 | «Equipo aprobado» y permite ingresar |
| Elena rechaza otro equipo | E5 | «Este equipo ya no tiene acceso» |
| Escriben un código usado, uno anulado y uno inventado; después, hasta cinco seguidos | E6, E7 | Siempre el mismo mensaje; al quinto, 15 minutos de espera |
| Cortan el Wi-Fi justo al enviar un código bueno y lo repiten | E8 | Un solo equipo en la lista |
| Elena registra el teléfono de Jorge; entran Jorge y Marco | E9, E16 | Jorge ve sus dos sucursales; a Marco le dice que es de otra persona |
| Omar abre Dispositivos | E10 | Solo equipos de Miraflores |
| Entran Lucía, Ana y Elena en Caja 1 | E12, E15 | Lucía y Elena ven solo Centro; Ana lee que no trabaja ahí |
| Lucía cierra su sesión y actualizan la app | E17 | La tablet sigue aprobada |
| Cambian la hora de la tablet en 20 minutos | Caso borde | Pide corregir la fecha y la hora; no borra nada |
| Elena quita Caja 1 en uso, sin motivo y con motivo | E19, E21, E22 | Sin motivo no puede; con motivo, la tablet borra y avisa en menos de un minuto |
| Quitan un equipo sin internet y lo conectan después | E20 | Borra y avisa al conectarse |
| Jorge sigue en su computadora cuando le quitan el teléfono | E23 | La sesión de la computadora sigue abierta |

E11, E13, E14, E18 y E24 se comprueban en las pruebas automáticas, porque hay que alterar solicitudes a propósito.

## Comprobaciones de seguridad
- Todas las operaciones de la app, llamadas sin firma y desde un equipo desconocido, por aprobar, rechazado y quitado: `401` y ningún dato (SC-002).
- La misma solicitud enviada dos veces, y con una letra cambiada en la dirección, el cuerpo, el token o la `Idempotency-Key`: `401` y sin cambios (E14).
- La sesión de Lucía copiada de Caja 1 a Caja 3, las dos aprobadas y de Centro, y firmada con la clave de Caja 3: `401` (E13, R16). También después de renovar el token.
- Buscar el código en logs, eventos, historial y base: no aparece.
- El servidor arranca con el perfil `prod` y sin `DeviceSignatureGuard`; sin `TECHSTORE_DEVICE_CODE_KEY`, no arranca.

## Medidas
| Qué | Cómo | Límite |
|---|---|---|
| Firma en la app más revisión en el servidor | 200 solicitudes desde el equipo más lento, con y sin firma en una compilación de prueba | 50 ms más en el 95 % (SC-008) |
| Lista y ficha | Prueba de rendimiento con 50 equipos y 1 000 quitados | 1 s en el 95 % (SC-009) |
| Quitar 50 equipos seguidos | Prueba automática | 100 % rechazado en su siguiente solicitud (SC-003) |
| Registrar y aprobar | Dos personas sin ayuda, una en la oficina y otra en la tienda | 3 minutos (SC-001) |

---

# Parte B sin correo: Mi cuenta y avisos

Cubre CU-08-E34 a E43, E50 a E52, E56, E57 y E59 a E61. Decisiones R17 a R32.

## Requisitos previos
- Los de la Parte A y `TECHSTORE_KEYCLOAK_CODE_CHECK_SECRET`, que en local genera `infra/compose/entorno.ps1`.
- El realm con los clientes nuevos. En un entorno que ya existe hay que aplicarlos sin borrar cuentas (`infra/keycloak/README.md`).
- Ana y Marco sin código; Elena obligada a usarlo; Diego en la app, con un equipo aprobado.
- Las pruebas automáticas son los mismos comandos de la Parte A.

## Recorrido manual en staging

| Paso | Escenarios | Resultado esperado |
|---|---|---|
| Tocar «Olvidé mi contraseña» en la web y en la app | E57 | «Pide a tu administrador una contraseña temporal», sin pedir el usuario |
| Ana abre Mi cuenta | E34, E61 | Sus perfiles, módulos y límites, sin poder cambiarlos; nada del PIN ni del correo |
| Ana, con otra sesión en Firefox y otra en la app, cambia su contraseña; primero escribe mal la actual y después una nueva corta | E35, E36, E37 | Las otras dos sesiones se cierran en menos de un minuto; la suya sigue |
| Elena cambia su contraseña | E35, R18 | Le pide la contraseña y también el código |
| Elena cambia de celular: una vez cancela, otra termina | E38, E39 | Al cancelar sirve el anterior; al terminar, solo el nuevo |
| Marco enciende el código, sale, entra y lo apaga | E40 | Se lo piden al entrar; para apagarlo escribe un código |
| Elena mira ese interruptor | E41 | Fijo, «Tu perfil lo necesita» |
| Diego abre Mi cuenta en la app, con y sin internet | E42 | Ve lo mismo; sin internet no puede cambiar la contraseña |
| Elena sale y entra otra vez | E56 | Contraseña y código |
| Ana mira sus tres sesiones y cierra la de la app | E50, E51 | Cada una con su nombre; la app sale en menos de un minuto |
| Ana entra en un navegador nuevo con otra sesión abierta | E59, E60 | El aviso sale en las dos; solo la anterior puede responder |
| Desde la anterior toca «No fui yo» y cancela; después lo termina | E59, FR-038 | Al cancelar, el aviso sigue; al terminar, se va |

## Comprobaciones de seguridad
- Cada operación con un identificador de otra persona agregado en la dirección, el cuerpo y las cabeceras: sin efecto ni datos (E43, E52, SC-007).
- `CONFIGURE_TOTP` y `UPDATE_PASSWORD` pedidos a mano con `techstore-web`, sin pasar por Mi cuenta, también con el ERP ya cerrado en ese navegador: el celular nuevo se borra; una contraseña nueva cierra las demás sesiones.
- `delete_credential` y las otras acciones que no se usan, pedidas a mano: Keycloak responde con error (R32).
- Un token de `techstore-code-check` o de `techstore-web-account` en `/api/**` y `/mobile/**`: `401`.
- La respuesta de Mis sesiones no trae el identificador real de ninguna.
- Contraseñas, códigos, cookies y `sid` no aparecen en logs, eventos ni historial.

## Medidas

| Qué | Límite |
|---|---|
| Cerrar las demás sesiones, también si la persona cierra la ventana antes de volver | 60 s (FR-023) |
| Cerrar una sesión de la lista | 60 s (FR-024) |
