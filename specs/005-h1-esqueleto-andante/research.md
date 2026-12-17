# Research: Esqueleto andante (H1)

Formato: decisión, por qué y alternativas. Versiones consultadas el 2026-12-08.

## R1. Versiones
- **Decisión:** Java 25, Spring Boot 4.2.0, Spring Modulith 2.2.0, ArchUnit 1.5.1, Lombok, Keycloak 26.8.2, Angular y Material 22.3.2, Node 24, Kotlin 2.5.0, Android Gradle Plugin 9.5.3, Hilt 2.61, Room 2.8.5, SQLCipher 4.21.0 y AppAuth 0.11.1. `minSdk` 29 y `compileSdk` 37. PostgreSQL 18.7 y MongoDB 8.0.38 (spec 006). Cada esqueleto confirma que el conjunto compila antes de fijarlo.
- **Actualizado el 2026-12-17:** El backend pasa de Gradle a **Maven** (`backend/pom.xml`) e incorpora **Lombok** (`org.projectlombok:lombok` con procesador de anotaciones y `backend/lombok.config`); `mobile/` conserva Gradle.
- **Por qué Angular 22:** el soporte de la 21 (LTS) termina en junio de 2027, antes de la salida a producción de julio, y el de la 22, en junio de 2028. ADR-002 dice "LTS vigente": esta es una desviación consciente. Fechas confirmadas en [angular.dev](https://angular.dev/reference/releases) el 2026-12-08 (H1-08). La CLI y `@angular/build` van en 22.3.0, su última versión publicada.
- **Actualizado el 2026-12-15:** ADR-002 ya fija Angular 22, ADR-020 cambia Material por estilos propios y CDK, y ADR-021 cambia npm por pnpm.
- **Alternativa:** Angular 21. Obliga a migrar durante los sprints finales.

## R2. Dónde viven usuario y sucursal
- **Decisión:** `identity` es dueño de `app_user`, `branch` y `user_branch`. En el Sprint 3, la relación de usuario, perfil y sucursal reemplaza a `user_branch` con una migración.
- **Por qué:** el filtro por sucursal sale del `AuthorizationContext` de `identity`.
- **Alternativa:** un módulo `organization`. No tiene reglas propias todavía.

## R3. Permiso base y usuario desactivado
- **Decisión:** `GetMyProfile` exige `self:view`, constante de `IdentityPermissions`. Lo tiene todo usuario activo. `session:close` lo tiene toda sesión autenticada, también la de un usuario desactivado. Cualquier otro permiso se niega. El estado se lee de PostgreSQL en cada solicitud, sin caché, así que el corte ocurre en la siguiente (FR-009).
- **Sin identificadores del cliente:** las operaciones no reciben usuario ni sucursal; todo sale del `sub` autenticado (FR-004, H1-E19).
- **Desactivar en H1:** un comando documentado cambia el estado en `identity` y en Keycloak. Solo funciona en local y staging, con cuentas ficticias, porque aún no hay auditoría. Hacerlo solo en Keycloak no corta una sesión web abierta.
- **Alternativa:** la caché de permisos. Llega con los perfiles; hoy es una lectura por clave.

## R4. Un solo sitio para la web y Keycloak
- **Decisión:** `erp-staging.<dominio>` (web y backend) y `login-staging.<dominio>` (Keycloak), con un dominio propio. Traefik envía `/api`, `/mobile`, `/oauth2` y `/login/oauth2` al backend, y el resto a la web. `/health` no se publica.
- **Por qué:** la cookie es `SameSite=Strict` y el ingreso vuelve desde Keycloak. Si fueran sitios distintos, el navegador no enviaría la cookie y el ingreso fallaría. En local ambos son `localhost`.
- **Alternativa:** un subdominio gratuito del proveedor. Cada nombre puede contar como un sitio distinto.

## R5. Pedir siempre la contraseña
- **Decisión:** la web y la app piden `prompt=login` en cada ingreso. Al cerrar sesión con conexión se cierra también la sesión de Keycloak con `id_token_hint`.
- **Por qué:** la sesión de Keycloak dura 12 h. Sin esto, tras vencer la web (H1-E16) o cerrar la app sin red (H1-E15) se entraría sin contraseña.
- **Riesgo:** hay reportes de 2018 y 2019 de que Keycloak rechaza a otra persona si el navegador conserva una sesión anterior ("already authenticated as different user"). H1-03 lo prueba con Ana y Luis en la versión elegida.
- **Por comprobar también en H1-03:** al reingresar con una sesión anterior abierta, Keycloak podría conservar su hora de inicio y cortar la app antes de 12 h (H1-E9).
- **Plan B para ambos:** abrir el cierre de sesión de Keycloak antes de mostrar el ingreso, con una confirmación.
- **Resultado (2026-12-08, Keycloak 26.8.2, `tests/e2e/test_h1_keycloak.py`):**
  - Luis puede ingresar aunque Ana no cerró su sesión, pero la página propone a Ana y él debe tocar el ícono para cambiar de usuario.
  - Si Ana reingresa sin cerrar, Keycloak conserva la hora anterior y sus 12 h terminan antes. **Se usa el plan B en H1-06 y H1-14.**
  - El plan B funciona: abrir el cierre sin `id_token_hint` pide confirmar solo si había una sesión; si no, sigue directo al ingreso. Después la página sale limpia y las 12 h empiezan de cero.
  - Con `id_token_hint` el cierre no pide confirmar.
- **En la web (H1-06):** el ingreso empieza siempre en `/oauth2/start`, que cierra la sesión web y la de Keycloak que hubiera y sigue a `/oauth2/authorization/keycloak`. El servidor además rechaza un ingreso si la contraseña se escribió más de 60 s antes: quitar `prompt=login` de la dirección no sirve para entrar con la sesión de otra persona.
- **En la web (H1-10):** toda pestaña que se queda sin sesión avisa a las demás del mismo navegador; ellas ocultan sus datos y preguntan al servidor cuando alguien las mira. `/ingreso` sin error va a Inicio y no a `/oauth2/start`: un enlace ajeno cerraría la sesión de quien lo abre.
- Fuente: [foro de Keycloak](https://forum.keycloak.org/t/reauthentication-with-prompt/3616).

## R6. Duración de las sesiones
- **Decisión:** el realm permite 12 h de máximo y de inactividad; el token de la app dura 5 min, con renovación rotativa. La web vence a los 30 min sin uso en el BFF.
- **Por qué:** la sesión de un cliente no puede superar la del realm, así que subir solo el cliente de la app no basta.
- **La web no consulta en segundo plano:** una consulta periódica mantendría viva la sesión.

## R7. Sesión web en MongoDB
- **Decisión:** `mongodb-spring-session` 4.0.0. La sesión guarda un principal propio con solo el `sub`, más el `id_token` para el cierre. No guarda tokens de acceso ni de renovación, porque el BFF no llama a Keycloak después del ingreso.
- **Por qué:** si Keycloak cae, quien ya ingresó en la web sigue trabajando. Un principal propio y pequeño sobrevive a un cambio de versión del servidor (H1-E23); se prueba leyendo con la versión nueva una sesión escrita por la anterior.
- **Plan B:** Spring Session JDBC en `platform` (ADR-004).
- **Resultado (2026-12-08):** funciona con Spring Boot 4.2 (`WebSessionStoreIT`); no hace falta el plan B. La sesión guarda dos textos, `sub` e `id_token`, y `WebSessionIT` lee una guardada por la versión 0.1.0.
- **Corregido sobre la librería (`WebSessions`):** al cambiar de id deja viva la sesión anterior, y una solicitud en curso puede volver a guardar una ya cerrada. Al ingresar se crea una sesión nueva y cada cierre deja una marca de 1 h en `web_session_closed`. Solo se leen clases permitidas.
- **MongoDB caído:** cada consulta falla en 2 a 5 s y `/health` no depende de MongoDB, porque la app no lo usa. El servidor sí lo necesita para arrancar.

## R8. Errores que ve la persona
- **Decisión:** `401 UNAUTHENTICATED` sin credencial válida; `401 SESSION_EXPIRED` con una cookie de una sesión que ya no existe; `403 NO_ACCESS` para quien no está en el ERP o está desactivado, con el mismo texto. Todo error trae `traceId`.
- **Registros:** `traceId`, ruta, estado y duración. Nunca cuerpo, cabeceras de credenciales, nombre ni usuario. En H1 se buscan en los registros de los contenedores.

## R9. Cadenas de seguridad
- **Decisión:** las de ADR-004, con sus controles y pruebas: `aud` fijo `techstore-mobile-api`, inventario de rutas, token real de Keycloak con Testcontainers y cadena final que niega todo.
- **Firma del dispositivo:** mientras no exista, el servidor arranca solo con el perfil `local` o `staging` (supuesto de la spec): con `prod`, sin perfil o con uno desconocido se niega. Las pruebas automáticas usan el perfil `test`. `DeviceSignatureGuardTest` lo comprueba.
- **En la app (H1-07):** el servidor guarda 5 min las claves de Keycloak y las sigue usando hasta 15 min si este se cae. Spring no limita cuántas veces las pide, así que cada token falso con una clave inventada habría sido una llamada a Keycloak; ahora son unas pocas cada 30 s. Si todavía no tiene claves responde `500` y no `401`, para que la app no pida ingresar por una falla del servidor. Queda un caso raro: si Keycloak rota su clave justo con el límite agotado, un token bueno recibe `401` hasta 30 s; conviene que la app (H1-14) intente renovar el token ante un `401` antes de pedir el ingreso.
- **CSRF:** cookie `XSRF-TOKEN` y cabecera `X-XSRF-TOKEN`, que Angular maneja solo. El cierre de sesión la exige.

## R10. Doce horas en la app sin confiar en el reloj
- **Decisión:** al ingresar se guardan la hora del ingreso, el contador desde el arranque (`elapsedRealtime`), el número de arranque y la última hora vista. La regla vive en `:core:domain` y toma el mayor tiempo transcurrido entre ambos relojes. Si la hora actual es más de 5 min anterior a la última vista, pide ingresar; los ajustes menores de la red no cuentan.
- **Límite conocido:** tras reiniciar el equipo sin red, atrasar el reloj justo hasta la última hora vista oculta el tiempo que estuvo apagado. Con conexión lo corta Keycloak. Aceptado en la spec el 2026-12-08: solo quedan visibles el nombre y las sucursales ya guardados. Se revisa antes del Sprint 12.
- **Alternativa:** pedir ingreso tras cada reinicio sin red. Deja sin datos a quien reinicia el equipo durante un corte.

## R11. Datos guardados en la app
- **Decisión:** Room con SQLCipher; clave aleatoria cifrada con Android Keystore. Cerrar sesión o detectar otro `sub` borra la base, los tokens y la clave. Sin copia de seguridad de Android (`allowBackup=false`).
- **Cerrar sin red:** borra todo en el equipo. La sesión de Keycloak vence sola y el ingreso siguiente pide contraseña (R5).

## R12. Cuentas y datos de ejemplo
- **Decisión:** el realm se versiona sin usuarios ni secretos. Un script crea las cuatro cuentas con identificadores fijos y contraseñas generadas, que guarda fuera de git. Las filas de `identity` usan los mismos identificadores y se cargan desde `db/seed/h1`, carpeta que Flyway solo lee con los perfiles `local` y `staging`.

## R13. Verificaciones y protección de `main`
- **Decisión:** GitHub Actions corre en cada PR las pruebas, la arquitectura, las puertas de RNF-24, el contrato, las dependencias y la búsqueda de secretos. Las pruebas de Android corren en un emulador en cada PR; las de navegador, después de cada publicación en staging.
- **En la base (H1-18):** cuatro trabajos (`servidor`, `contrato`, `documentos` y `seguridad`) y uno final, `verificar`, que falla si alguno falla, se cancela o se omite. Compila sin caché, para detectar archivos que falten en el repositorio. La imagen lleva el mismo jar que pasó las pruebas.
- **Herramientas de seguridad:** Trivy revisa las librerías del servidor y el sistema dentro de la imagen, `backend/pom.xml` (incluidas dependencias de compilación y pruebas, reutilizando `~/.m2/repository` tras compilar) y las herramientas de Node y Python; gitleaks revisa toda la historia, con las uniones. Corren como imágenes fijadas por digest. La revisión de dependencias de GitHub no sirve aquí: en repositorios privados es de pago.
- **Lo que no se revisa:**
  - Las librerías que Gradle usa solo para compilar o probar en `mobile/`, y las transitivas que traen las de Python.
  - El propio Java de la imagen: se actualiza su digest en `backend/Dockerfile` con cada versión trimestral.
  - Las imágenes de PostgreSQL, MongoDB y Keycloak.
  - Los archivos que gitleaks omite, como `pnpm-lock.yaml`.
- **Comprobado:** la API de GitHub responde `403` al consultar la protección de `main` del repositorio base, porque es privado y su plan no la incluye. **Con el plan actual, H1-E22 no se puede cumplir.** GitHub ofrece estas reglas en repositorios privados desde Pro ([documentación](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets)).
- **Dos cuentas:** quien abre un PR no puede aprobarlo. Los PR de los agentes deben salir de otra cuenta para que la persona los apruebe.
- **Alternativa descartada:** repositorio público. Expone el diseño y la seguridad del ERP.

## R14. Publicar en staging
- **Decisión:** al integrar, Actions construye la imagen, la sube a `ghcr.io` y avisa a Dokploy por Tailscale con un acceso temporal limitado al panel. Dokploy actualiza por digest, inicia la copia nueva antes de detener la anterior y vuelve atrás si `/health` falla. Slack recibe el resultado.
- **Migraciones:** durante la publicación conviven dos versiones, así que toda migración debe servir a la anterior.
- **Memoria:** el VPS medido tiene 7,8 GiB y 2 vCPU, y ADR-015 cuenta con 16 GB. H1-20 mide el uso antes de instalar.

## R15. Página de ingreso
- **Decisión:** tema de Keycloak en español con los tokens v2. Mientras no se aprueben las vistas, se usa la página estándar en español. «Olvidé mi contraseña» queda oculto en H1.
- **Hecho en H1-17:** `infra/keycloak/themes/techstore/`, sobre el tema `base` de Keycloak, con su propia letra y sin pedir nada a otros sitios. `entorno.ps1 iniciar` lo copia al contenedor, porque Docker corre en WSL2 y no puede montar `D:\`. En staging y producción va dentro de la imagen de Keycloak.

## R16. Servicio de ingreso caído
- **Decisión:** antes de enviar a la persona a Keycloak, el BFF comprueba que responde, con un tiempo de espera corto. Si no, vuelve a `/ingreso`, que lo dice y ofrece «Reintentar». La app lo detecta al leer la configuración de Keycloak.
- **Códigos:** la web recibe `/ingreso?error=LOGIN_UNAVAILABLE` si Keycloak no responde y `/ingreso?error=LOGIN_FAILED` si el ingreso falla o se cancela. La sesión vencida se explica en `/sesion/vencida` y la cuenta sin acceso en `/sesion/sin-acceso`, después de cerrar su sesión en el servidor (H1-11). La regla de la sesión vencida va de 0 a 30 min: el servidor no envía las horas que muestra el prototipo.
- **Por qué:** la spec pide que la pantalla lo diga. Sin esto, la persona ve un error del navegador o de Traefik.

## R17. Fuera de H1
- Observabilidad completa, respaldos, auditoría, esqueleto de sincronización y certificado fijado en la app. La spec no los pide; cada uno necesita su historia.
