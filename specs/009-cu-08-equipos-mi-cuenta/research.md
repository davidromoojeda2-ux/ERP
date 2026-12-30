# Research: Equipos de la app (CU-08, Parte A)

Decisiones técnicas de las historias 1 a 3. La Parte B (Mi cuenta y correo) se aprobó el 2026-12-29 y tendrá su propia investigación; no entra aquí. Lo que dice «comprobado» se revisó el 2026-12-29 en el código de `develop`, en la fuente enlazada o con una prueba; lo demás se comprueba en la tarea que se indica.

## R1. Cómo demuestra un equipo que es él
- **Decisión:** el equipo firma cada solicitud a `/mobile/**` con su clave (ECDSA P-256, SHA-256) y manda una sola cabecera, `X-Device-Signature`, con cinco datos: versión, huella de la clave (`k`), hora (`t`), número de un solo uso (`n`) y firma (`s`). El texto firmado incluye la huella, método, dirección con sus parámetros, hora, número, resumen del cuerpo, resumen del token de la persona, `Idempotency-Key`, `If-Match` y `Content-Type`. Formato exacto en [contracts/device-signature.md](contracts/device-signature.md).
- **Por qué:** cierra lo que ADR-004 dejó abierto. Cambiar cualquier dato rompe la firma (E14) y un token copiado a un equipo sin aprobar no sirve sin la clave; copiado a otro aprobado, lo impide R16 (E13). No hay que emitir ni renovar otro token, y `/sync/**` usará lo mismo en el Sprint 12.
- **Comprobado:** con el JDK 25 y una clave de prueba, revisar una firma tarda 0,6 ms (p95) en el equipo de desarrollo, y un texto alterado se rechaza. La huella va en el texto desde la revisión de seguridad de la base (2026-12-29): sin ella, de una firma se calculó otra clave con la que también valía.
- **Tipo de contenido, decidido el 2026-12-30** por la persona responsable del proyecto: entra en la firma, porque decide cómo se lee el cuerpo. La otra opción era no firmarlo y aceptar solo JSON. La firma sigue en la versión 1 porque ningún teléfono firma todavía. La app firma el valor que de verdad sale: OkHttp puede agregarle el `charset`.
- **Alternativas:**
  - *Token corto del equipo a cambio de un desafío firmado:* menos firmas, pero dentro de su vigencia una solicitud capturada se puede repetir o alterar.
  - *DPoP (RFC 9449):* [Keycloak lo soporta desde la 26.4](https://www.keycloak.org/2025/10/dpop-support-26-4) y [Spring Security también](https://docs.spring.io/spring-security/reference/servlet/oauth2/resource-server/dpop-tokens.html). Protege el token, pero sus datos no incluyen el cuerpo, así que no detecta una solicitud alterada, y `/sync/**` no tendrá token de una persona.
  - *Certificado de cliente (mTLS):* HTTPS termina en Traefik, y habría que administrar una autoridad propia.

## R2. Dónde vive la clave
- **Decisión:** en Android Keystore, creada en el equipo al registrarse, sin permiso para exportarla y con respaldo en el entorno seguro del procesador (TEE). No se pide StrongBox.
- **Por qué:** SC-008 permite 50 ms por solicitud. En un [estudio con un Pixel 8](https://arxiv.org/html/2507.07927v1) (tabla 6), firmar un mensaje de 10 KB tardó 20 ms en el TEE y 150 ms en StrongBox. Nuestro texto tiene menos de 1 KB porque el cuerpo entra ya resumido. En ninguno de los dos la clave sale del equipo, que es lo que pide FR-006.
- **Consecuencia:** el plan de CU-17 (`specs/001`, R6) dice «StrongBox si existe» para esta misma clave. Queda como propuesta corregirlo allí.
- **Por comprobar:** el tiempo real en el equipo de referencia más lento, en la historia 2. Si pasa de 50 ms, se reabre R1.
- **Alternativas:** exigir la certificación de la clave (*key attestation*) prueba que nació en el hardware, pero obliga a mantener las raíces de Google; la aprobación con las tres palabras ya cubre el registro.

## R3. Solicitudes repetidas, reintentos y hora equivocada
- **Decisión:**
  - El servidor acepta 5 minutos de diferencia con su hora y guarda cada número de un solo uso durante 11 minutos en PostgreSQL (`identity.device_request`). Un número ya visto se rechaza, también al usar un código: por eso se guarda por huella y no por equipo, que en ese momento todavía no existe.
  - La app firma en un *network interceptor* de OkHttp: cada envío real lleva hora y número nuevos, también los que OkHttp repite solo.
  - Que un reintento no se aplique dos veces lo resuelve `Idempotency-Key`, que ya es obligatoria en las escrituras reintentables.
  - Si la hora está mal, el servidor responde `401 DEVICE_CLOCK` y la app dice «Corrige la fecha y la hora de este equipo».
- **Por qué:** PostgreSQL, porque hay dos réplicas y MongoDB puede caer sin parar la app (`application.yml`, ADR-015). La hora se pide corregir en vez de compensarla porque el ingreso ya lo exige: AppAuth 0.11.1 rechaza el ingreso con más de 10 minutos de diferencia ([`IdToken.java`](https://github.com/openid/AppAuth-Android/blob/0.11.1/library/java/net/openid/appauth/IdToken.java), línea 282).
- **Por comprobar:** la firma nueva en cada reenvío, con una prueba que corta la conexión (MockWebServer), en la historia 2.
- **Alternativas:** guardar los números en memoria falla con dos réplicas; un contador creciente rechaza solicitudes simultáneas que llegan en otro orden.

## R4. Registrar antes de ingresar
- **Decisión:** dos operaciones funcionan solo con la firma del equipo, sin persona: `POST /mobile/devices` (usar el código) y `GET /mobile/devices/current` (cómo va mi registro). Tienen su propia cadena de seguridad, con esas dos rutas exactas y prioridad sobre `/mobile/**`. En la primera, la app manda además su clave pública en `X-Device-Key`, y la huella debe coincidir.
- **Permiso:** `device:enroll`. No es de una persona ni se ofrece en los perfiles: lo tiene quien probó tener una clave, y solo sirve para esas dos operaciones. Así siguen valiendo las pruebas que exigen un permiso en cada operación.
- **Por qué:** quien instala el equipo no tiene por qué tener usuario (E3), y nadie debe escribir su contraseña en un equipo que aún no se aprobó.
- **Consecuencia:** ADR-004 dice que toda `/mobile/**` lleva token; se precisa con esta excepción al integrar la historia 1.

## R5. El código de registro
- **Decisión:** 8 caracteres al azar entre 28 que no se confunden, `23456789ACDEFGHJKMNPQRTUVWXY` (sin 0, O, 1, I, L, B, S ni Z). Se guarda solo su HMAC-SHA256 con una clave del servidor nueva, `TECHSTORE_DEVICE_CODE_KEY`. Se muestra una vez.
- **Por qué:** son 3,8 × 10¹¹ combinaciones. Un resumen sin clave se podría probar entero en poco tiempo si alguien copia la base.
- **Idempotencia (E8):** si la misma clave envía otra vez, recibe su registro tal como está, sin gastar otro código.
- **Identificador:** el equipo hereda el `id` de su código. El historial queda unido desde que se generó, sin otra columna.

## R6. Frenar a quien prueba códigos
- **Decisión, tres frenos (FR-004):**
  1. Por equipo (huella de la clave): al quinto código incorrecto seguido, 15 minutos de espera, aunque el siguiente sea bueno (E7).
  2. Para todos: con 500 incorrectos en 15 minutos, el equipo técnico ve un aviso en el log y nadie espera; con 3 000, los registros se detienen hasta que termine ese plazo, con otro aviso.
  3. En Traefik: 20 por minuto por dirección de internet en `POST /mobile/devices`.
- **Por qué:** crear otra clave es gratis para quien no usa la app, así que el freno por equipo no basta. Con el segundo, la probabilidad de acertar un código vigente es de una en 126 millones cada 15 minutos, y aun así una persona debe aprobar el equipo comparando las tres palabras. El ERP no usa la dirección de internet porque hoy no la recibe de forma confiable del proxy.
- **Riesgo aceptado:** alguien podría detener los registros por un rato. No afecta a los equipos ya registrados. Hoy basta una dirección de internet y, con el tercer freno (T058), hacen falta diez: 20 por minuto son 300 en 15 minutos.
- **Tope decidido el 2026-12-30** por la persona responsable del proyecto: de 500 a 3 000, con el aviso en 500. La revisión de seguridad del 2026-12-29 había sugerido 10 000.

## R7. Las tres palabras
- **Decisión:** el servidor las calcula con los primeros 33 bits de la huella de la clave y la lista de 2 048 palabras que ya usa para las contraseñas temporales. Las entrega al equipo y a la web; no se guardan.
- **Por qué:** otra clave da otras palabras (FR-005), y solo quien tiene la clave puede pedir las suyas, porque la consulta va firmada. Con la lista en un solo sitio no hay dos copias que mantener iguales.
- **Alternativa:** calcularlas también en la app; exige llevar la lista allí y no protege de nada más.

## R8. En qué orden se revisa una solicitud
- **Decisión:** primero el equipo, después la persona, después el permiso.

| Paso | Si falla | Qué hace la app |
|---|---|---|
| Hay cabecera y se entiende | `401 DEVICE_UNVERIFIED` | Aviso de error |
| La clave está registrada | `401 DEVICE_UNKNOWN` | Va a registrar; no borra |
| La firma corresponde | `401 DEVICE_UNVERIFIED` | Aviso de error |
| No fue rechazado ni quitado | `401 DEVICE_REMOVED` | **Borra todo** y muestra «Este equipo ya no tiene acceso» |
| La hora es cercana | `401 DEVICE_CLOCK` | Pide corregir la hora |
| El número no se usó | `401 DEVICE_UNVERIFIED` | Aviso de error |
| Ya fue aprobado | `401 DEVICE_PENDING` | «Falta que lo aprueben» |
| Token de la persona | `401 UNAUTHENTICATED` o `SESSION_EXPIRED` | Como hoy |
| La sesión nació en ese equipo (R16) | `401 UNAUTHENTICATED` | Como hoy |
| La persona puede usar ese equipo | `403 DEVICE_WRONG_BRANCH`, `DEVICE_BRANCH_CLOSED` o `DEVICE_WRONG_OWNER` | Cierra la sesión y dice por qué |

- **Por qué:** un equipo quitado debe enterarse aunque el token haya vencido o la hora esté mal. Además, un equipo sin aprobar no llega a registrar un ingreso ni a consultar Keycloak. `DEVICE_REMOVED` es la única respuesta que borra, y solo sale con una firma buena.
- **Cambio en la app:** hoy, ante cualquier `401`, `SessionInterceptor` renueva el token y repite (comprobado). Con un código `DEVICE_*` no debe hacerlo.

## R9. Qué ve la persona según el equipo
- **Decisión:** `RequestAccess` recibe el equipo de la solicitud. En una caja o depósito deja solo la sucursal del equipo; en un celular, solo entra su dueña, con todas sus sucursales. Si no le queda nada, responde el `403` de R8, que se registra como los demás.
- **Por qué:** es el único lugar que arma los permisos de cada solicitud (comprobado). Al recortar ahí, ningún módulo presente o futuro puede olvidarse del filtro, y Elena entra en cualquier caja pero ve solo esa sucursal (E15).
- **Sin caché:** el equipo se lee en cada solicitud, así que quitarlo rige en la siguiente (FR-013).

## R10. Último uso y estado
- **Decisión:** `last_seen_at` se actualiza como mucho cada 5 minutos. «Sin conexión» no se guarda: se calcula al leer, cuando pasan más de 24 horas.
- **Por qué:** con 24 horas de plazo, 5 minutos no cambian nada y se evita una escritura por solicitud.

## R11. Que la app se entere y borre
- **Decisión:** con la app en pantalla, consulta `GET /mobile/devices/current` cada 30 segundos, al volver a ella y al recuperar la conexión. Si recibe `DEVICE_REMOVED`, borra la base, la sesión, las marcas de tiempo y la clave.
- **Por qué:** cumple el minuto de SC-003 sin notificaciones push, que llegan con la especificación 003. La app ya tiene un ciclo de 30 segundos para las 12 horas (comprobado).
- **Límite:** con la app cerrada, el borrado ocurre al abrirla. El servidor ya no le responde desde antes.

## R12. Historial y lista de sesiones
- **Decisión:**
  - Un evento nuevo, `DeviceChanged`, que `audit` guarda. El código nunca viaja en él.
  - Lo hecho desde la app se registra con canal `APP` y equipo «Caja 1, Centro». Hoy `Actors` escribe siempre `WEB` (comprobado) y se corrige.
  - La lista de sesiones de la persona muestra el nombre del equipo: cruza las sesiones de Keycloak con `identity.device_session` (R16).
- **Por comprobar:** que el dato `sid` del token es el mismo identificador que devuelve la administración de Keycloak, con el Keycloak real de las pruebas, al empezar la historia 2. Si no lo es, la lista se cruza por la hora de ingreso.
- **`DeviceSessionStarted`** no se crea aquí: ninguna historia de la Parte A lo usa. Lo define CU-17 cuando lo necesite.

## R13. Cuadro QR
- **Decisión:**
  - *Web:* `uqr` 0.1.3 (MIT, sin dependencias) calcula los cuadros y un componente `qr-code` de `ui` los dibuja en SVG.
  - *App:* [Google code scanner](https://developers.google.com/ml-kit/code-scanner) 16.1.0. Pide Android 6 o superior (la app ya pide 10) y no necesita el permiso de cámara.
  - *Contenido:* `TECHSTORE:EQUIPO:K7M492QX`. Cualquier otro texto se trata como código que no sirve.
- **Por qué:** la app no toca la cámara ni la imagen, y no hay que diseñar otra pantalla. El QR se arma en el navegador para que el código no pase por otro servicio.
- **Límite:** necesita Google Play y descarga el lector la primera vez. Si falla, queda escribir el código a mano, que siempre está.
- **Privacidad (Ley 29733):** según Google, la imagen y el código leído no salen del equipo, pero la librería le envía datos de uso: marca, modelo, versión de Android, rendimiento y un identificador del equipo para diagnóstico. Antes de producción, una persona decide si basta con informarlo al personal y en Google Play, o si se cambia por un lector que no envía nada, como ZXing, con permiso de cámara y pantalla propia.
- **Alternativa:** CameraX con ML Kit funciona sin Google Play, pero suma permiso, pantalla propia y peso.

## R14. Avisar en la web que el equipo ya se registró
- **Decisión:** mientras el código está en pantalla y vigente, la web consulta la lista cada 5 segundos y la ventana pasa sola a mostrar las tres palabras. Fuera de eso, la lista se actualiza al volver a la pestaña.
- **Por qué:** ayuda a cumplir los 3 minutos de SC-001. Consultar siempre mantendría viva la sesión web, que debe cerrarse a los 30 minutos sin uso; así se alarga 15 minutos como máximo.

## R15. Fin de la excepción de H1
- **Decisión (FR-009):** la historia 2 borra `DeviceSignatureGuard` y su prueba. La firma vale en todos los entornos, sin ningún ajuste para apagarla.
- **Pruebas:** una utilidad firma como un equipo de prueba. Otra recorre todas las operaciones de `/mobile/**` y comprueba que rechazan a un equipo desconocido, por aprobar, rechazado, quitado o sin firma (SC-002). Una operación nueva entra sola en esa prueba.
- **Publicación:** la app anterior deja de funcionar en staging. Por eso las historias 1 y 2 se publican juntas, y después se registra cada teléfono de prueba.

## R16. Una sesión vale solo en el equipo donde nació
- **Decisión:** `identity.device_session` une cada sesión de Keycloak (el dato `sid` del token) con el primer equipo que la usa. Si otro equipo presenta un token de esa sesión, el servidor responde `401 UNAUTHENTICATED`. Un token de la app sin `sid` también se rechaza.
- **Por qué:** la firma sola prueba que el equipo está aprobado, no que la sesión sea suya. Sin esto, la sesión de Lucía copiada de Caja 1 a Caja 3, las dos de Centro, funcionaría, y E13 lo prohíbe.
- **Costo:** una lectura por clave primaria en cada solicitud, y una escritura por ingreso.
- **Por comprobar:** que el token de la app trae `sid` y que se conserva al renovarlo, con el Keycloak real de las pruebas, al empezar la historia 2. Si no lo trae, se agrega en el realm.
- **Límite:** si alguien copia un token recién creado y lo usa antes que el equipo dueño, la sesión queda en el equipo equivocado y la persona ve que debe ingresar otra vez. Necesita, además, tener ya un equipo aprobado.
- **Alternativa:** DPoP en Keycloak ataría el token a la clave desde que nace y quitaría ese límite. Exige que AppAuth firme el canje del código, y se suma a la firma en vez de reemplazarla (R1).
