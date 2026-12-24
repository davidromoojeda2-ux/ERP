# Manual de comandos de TechStore

Para PowerShell en Windows. Salvo que se diga otra cosa, ejecuta todo desde `D:\Proyecto-ERP`.

| Marca | Significado |
|---|---|
| ✅ | Funciona hoy |
| 🕓 | Funcionará cuando exista el código de esa parte (hito H1) |

## 1. Levantar el proyecto completo

Necesitas tres terminales de PowerShell: una para los servicios, otra para el servidor y otra para la web. Cada una empieza en la carpeta del proyecto:

```powershell
cd D:\Proyecto-ERP
```

### La primera vez

Comprueba que tienes Java 25, Node 24 y pnpm 12:

```powershell
java -version
node -v
pnpm -v
```

Si falta pnpm:

```powershell
npm install -g pnpm@12
```

Después sigue los pasos de «Cada día». En el paso 2, además, crea las cuentas de prueba; en el paso 4, instala antes las dependencias.

### Cada día

**Paso 1. Enciende Docker** (terminal 1)

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File infra/docker-wsl/docker-wsl.ps1 iniciar
```

Listo cuando dice `Docker: ENCENDIDO`.

**Paso 2. Inicia las bases de datos y el ingreso** (terminal 1)

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File infra/compose/entorno.ps1 iniciar
```

Listo cuando `postgres`, `keycloak` y `mongo` dicen `sano`. La primera vez puede tardar 10 minutos; después, unos 20 segundos.

Solo la primera vez, crea las cuentas de prueba:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File infra/keycloak/crear-cuentas.ps1
```

**Paso 3. Inicia el servidor** (terminal 2)

```powershell
cd backend
```

```powershell
mvn spring-boot:run
```

No cierres esta terminal. Listo cuando http://localhost:8080/health muestra `"status":"UP"`.

**Paso 4. Inicia la web** (terminal 3)

```powershell
cd web
```

Solo la primera vez, o si cambió `pnpm-lock.yaml`:

```powershell
pnpm install --frozen-lockfile
```

```powershell
pnpm start
```

No cierres esta terminal. Listo cuando muestra `http://localhost:4200`.

**Paso 5. Ingresa**

Abre http://localhost:4200 con el usuario `ana`. Su contraseña está en `infra/keycloak/.env`, en la línea `TECHSTORE_ANA_PASSWORD`. Hay [otros usuarios de prueba](../infra/keycloak/README.md).

**Paso 6. Abre la app, si la necesitas** (terminal 4)

Permite ingresar, ver tu nombre y tus sucursales, también sin conexión, y cerrar sesión.

```powershell
emulator -avd Pixel_9_API_37
```

Cuando el emulador termine de encender, en otra terminal:

```powershell
adb reverse tcp:8080 tcp:8080
```

```powershell
adb reverse tcp:18080 tcp:18080
```

```powershell
cd mobile
```

```powershell
.\gradlew.bat installLocalDebug
```

### Apagar todo

1. En las terminales de la web y del servidor, presiona `Ctrl+C`.
2. Detén las bases. Tus datos se conservan:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File infra/compose/entorno.ps1 detener
```

3. Apaga Docker, si nadie más lo usa:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File infra/docker-wsl/docker-wsl.ps1 detener
```

### Resumen

| Parte | Dirección | Cómo saber que funciona |
|---|---|---|
| Web | http://localhost:4200 | Aparece la pantalla de ingreso |
| Servidor | http://localhost:8080/health | Muestra `"status":"UP"` |
| Keycloak (ingreso) | http://localhost:18080 | Abre su página |
| PostgreSQL y MongoDB | Puertos 15432 y 27117 | El comando `entorno.ps1 estado` dice `sano` |

Si algo no arranca, mira [Si algo falla](#10-si-algo-falla).

## 2. Pruebas de todos los días

| Quiero | Comando | |
|---|---|---|
| Encender Docker | `powershell -NoProfile -ExecutionPolicy Bypass -File infra/docker-wsl/docker-wsl.ps1 iniciar` | ✅ |
| Probar el backend | `mvn test` en `backend/` | ✅ |
| Probar la web | `pnpm lint` y `pnpm test` en `web/` | ✅ |
| Probar la app | `.\gradlew.bat testDebugUnitTest ktlintCheck detekt` en `mobile/` | ✅ |
| Probar los prototipos | `python tests/prototipos/verificar_prototipos.py` | ✅ |
| Apagar Docker | `powershell -NoProfile -ExecutionPolicy Bypass -File infra/docker-wsl/docker-wsl.ps1 detener` | ✅ |

## 3. Comprobar las versiones ✅

```powershell
java -version
mvn -version
gradle --version
node -v
pnpm -v
docker --version
psql --version
mongod --version
adb --version
python --version
specify --version
```

Debes ver Java 25, Node 24 y pnpm 12. Angular CLI no se instala aparte: viene con la web y se usa con `pnpm ng`. Si Java muestra otra versión:

```powershell
D:\dev\jdk\use-jdk.ps1 -Version 25
```

Esto cambia Java para todos los proyectos de la PC, no solo para TechStore.

## 4. Entorno de pruebas

Hay tres lugares donde se prueba:

| Entorno | Para qué | Datos | |
|---|---|---|---|
| Testcontainers | Pruebas automáticas del backend | Base vacía que se crea y se borra sola | ✅ |
| Entorno local (H1-01) | Usar el sistema en tu PC | Datos de prueba que se conservan | ✅ |
| Staging | Probar en internet antes de producción | Solo datos ficticios | 🕓 |

### 4.1 Docker ✅

Docker no se enciende solo al prender la PC.

```powershell
# Encender
powershell -NoProfile -ExecutionPolicy Bypass -File infra/docker-wsl/docker-wsl.ps1 iniciar
# Ver si está encendido
powershell -NoProfile -ExecutionPolicy Bypass -File infra/docker-wsl/docker-wsl.ps1 estado
# Comprobar Docker y Testcontainers con un PostgreSQL temporal
powershell -NoProfile -ExecutionPolicy Bypass -File infra/docker-wsl/docker-wsl.ps1 probar
# Apagar y liberar memoria
powershell -NoProfile -ExecutionPolicy Bypass -File infra/docker-wsl/docker-wsl.ps1 detener
```

`probar` está bien si termina con `PRUEBA CORRECTA`. Antes de `detener`, revisa que nadie esté probando.

```powershell
docker ps                     # contenedores encendidos
docker ps -a                  # todos los contenedores
docker images                 # imágenes descargadas
docker logs -f <contenedor>   # ver sus mensajes (Ctrl+C para salir)
```

No uses `docker system prune`: borra cosas de otros proyectos.

### 4.2 Backend ✅

En `backend/`, con Docker encendido:

```powershell
mvn test                                   # todas, con límites de módulos
mvn test -Dtest="*NombreTest"              # una clase; las de reglas de negocio no usan Docker
mvn verify                                 # pruebas, formato, complejidad, duplicación y cobertura
mvn spotless:apply                         # corregir el formato
mvn spring-boot:run                        # arrancar en local, con el entorno y las cuentas de 4.6
mvn package -DskipTests                    # construir el jar que lleva la imagen
python -m pytest ../tests/infra/test_h1_18_imagen.py   # probar la imagen del servidor, después de package
```

Reporte: `backend/target/surefire-reports/`.

Las pruebas usan su propia base temporal. Nunca tocan tu PostgreSQL de Windows.

### 4.3 Pruebas de la web ✅

En `web/`:

```powershell
pnpm lint
pnpm test
pnpm storybook        # ver los componentes en http://localhost:6006
pnpm test:storybook   # accesibilidad de cada componente; usa Python con Playwright
```

### 4.4 Pruebas de la app ✅

En `mobile/`:

```powershell
.\gradlew.bat testDebugUnitTest ktlintCheck detekt   # sin celular ni emulador
.\gradlew.bat check                                  # además, límites, cobertura y duplicación
.\gradlew.bat connectedLocalDebugAndroidTest         # con celular o emulador encendido
```

### 4.5 Pruebas en el navegador

```powershell
python tests/prototipos/verificar_prototipos.py   # ✅ prototipos
python -m pytest tests/e2e -k H1                  # ✅ ingreso e Inicio, con todo el sistema
```

Solo la primera vez en una PC nueva:

```powershell
pip install -r tests/e2e/requirements.txt
playwright install chromium
```

Las de `tests/e2e` necesitan Docker encendido, `pnpm install` hecho en `web/` y Edge o Chrome. Levantan su propio servidor y su propia web en puertos libres, sin tocar tu entorno local, y tardan unos 4 minutos.

Las capturas quedan en `tests/prototipos/capturas/` y `test-results/`.

### 4.6 Entorno local con PostgreSQL, Keycloak y MongoDB ✅

Con Docker encendido (4.1):

```powershell
# Iniciar (la primera vez descarga y puede tardar hasta 10 minutos)
powershell -NoProfile -File infra/compose/entorno.ps1 iniciar
# Ver cómo están
powershell -NoProfile -File infra/compose/entorno.ps1 estado
# Detener; tus datos se conservan
powershell -NoProfile -File infra/compose/entorno.ps1 detener
# Empezar de cero: pide escribir "borrar" y no se puede deshacer
powershell -NoProfile -File infra/compose/entorno.ps1 borrar-datos
# Crear las cuentas ficticias de ingreso
powershell -NoProfile -File infra/keycloak/crear-cuentas.ps1
```

Direcciones, usuarios y errores comunes: [guía del entorno local](../infra/compose/README.md). Usuarios de prueba: [cuentas de ingreso](../infra/keycloak/README.md).

#### Cuando cambia la configuración del ingreso

Keycloak guarda su propia copia de la configuración. Si cambian los archivos de `infra/keycloak/`, porque los editaste o porque llegaron con `git pull`, hay que cargarlos otra vez:

| Qué cambió | Qué ejecutar |
|---|---|
| `themes/techstore/`: colores, textos o forma de la página de ingreso | `entorno.ps1 iniciar` y recarga la página |
| `realm-techstore.json`: direcciones permitidas, duración de la sesión o diseño asignado | `crear-cuentas.ps1 -Recrear` |
| Los dos | Primero `entorno.ps1 iniciar` y después `crear-cuentas.ps1 -Recrear` |

```powershell
# Ver si el último git pull trajo cambios; si no muestra nada, no hagas nada
git diff --stat ORIG_HEAD HEAD -- infra/keycloak
# Copiar el diseño de la página de ingreso; no borra nada
powershell -NoProfile -File infra/compose/entorno.ps1 iniciar
# Cargar la configuración y rehacer las cuentas ficticias
powershell -NoProfile -File infra/keycloak/crear-cuentas.ps1 -Recrear
```

- Si el `git pull` dijo «Already up to date», no hace falta el primer comando.
- `-Recrear` cierra las sesiones abiertas y conserva las contraseñas. Después, entra otra vez desde `http://localhost:4200`.
- No cambies la configuración en el panel de Keycloak (`http://localhost:18080`): `-Recrear` la borra y nadie más la recibe. Cambia el archivo, en una rama y con un PR.

#### Paquetes contratados

Cada instalación usa solo los módulos de sus paquetes (ADR-028). En tu equipo están todos encendidos. Para probar otra combinación, indícala antes de iniciar el servidor, en la misma terminal:

```powershell
$env:TECHSTORE_PACKAGES = "PURCHASING,REPORTS"
```

- Códigos: `PURCHASING` (Compras), `WARRANTY_SERVICE` (Garantías y taller), `FINANCE_PAYROLL` (Finanzas y remuneraciones), `MARKETING` y `REPORTS`. El Básico va siempre.
- Solo el Básico: usa `BASIC`.
- Para volver a tener todos: `Remove-Item Env:TECHSTORE_PACKAGES`.
- Un código mal escrito no deja iniciar el servidor; el mensaje dice cuál es y cuáles valen.
- En una instalación de un cliente, cambia la variable en **todos** sus servidores y reinícialos juntos: el último en iniciar decide qué está disponible.
- Quitar un paquete no borra nada. Al devolverlo, los perfiles y los datos están como antes.

### 4.7 Staging 🕓

No se publica a mano. Cuando un PR aprobado entra en `develop`, GitHub Actions publicará en staging el backend y la web; producción se publica desde `main`, en cada versión (ADR-025).

Para ver el resultado:

```powershell
gh run list --limit 5
gh run view <id> --log-failed
```

Si falla, máximo dos intentos en total. Después se detiene y decide una persona.

La primera cuenta de Administrador de staging y producción no se crea con `crear-cuentas.ps1`: se crea con el comando del servidor `--techstore.admin=crear`, que también recupera una cuenta con `--techstore.admin=recuperar`. Los pasos están en [recuperar-administrador.md](operacion/recuperar-administrador.md).

## 5. Otros comandos de la web y la app ✅

Para iniciarlas, sigue la sección 1.

### Web

```powershell
pnpm install --frozen-lockfile   # tras clonar o cambiar de rama
pnpm copiar:contrato             # traer el contrato de la base
pnpm generate:api                # regenerar el cliente desde contrato/ (usa Java)
pnpm build                       # compilar
```

### App y emulador

```powershell
emulator -list-avds                # ✅ emuladores disponibles
emulator -avd Pixel_9_API_37       # ✅ encender el emulador
adb devices                        # ✅ celulares y emuladores conectados
adb reverse tcp:8080 tcp:8080      # ✅ que la app llegue al backend de tu PC
adb reverse tcp:18080 tcp:18080    # ✅ y a Keycloak, para ingresar
adb logcat                         # ✅ ver los mensajes del equipo
.\gradlew.bat assembleLocalDebug   # ✅ crear el APK de prueba, en mobile/
```

## 6. Bases de datos de Windows ✅

PostgreSQL (puerto 5432) y MongoDB (puerto 27017) están instalados como servicios de Windows. Son aparte de las bases de prueba.

```powershell
Get-Service postgresql-x64-18, MongoDB   # ver si están encendidos
psql -U postgres -h localhost            # entrar a PostgreSQL (pide la contraseña)
mongosh                                  # entrar a MongoDB
```

Dentro de `psql`: `\l` lista las bases, `\dn` los esquemas, `\dt catalog.*` las tablas de un esquema y `\q` sale.

Para encender o apagar un servicio, abre PowerShell como administrador:

```powershell
Start-Service postgresql-x64-18
Stop-Service postgresql-x64-18
```

## 7. Git y los tres repositorios ✅

| Repositorio | Cómo usar git |
|---|---|
| Base (documentos y backend) | `git ...` |
| Web | `git -C web ...` |
| App | `git -C mobile ...` |

```powershell
git status
git pull                                                             # en la carpeta principal, que siempre está en develop
git worktree add .claude/worktrees/<id> -b feat/<historia> develop   # una carpeta por historia
cd .claude/worktrees/<id>
git add <archivos>
git commit -m "feat(sales): descripción corta"
git push -u origin feat/<historia>
gh pr create                                                         # va a develop, la rama por defecto
```

Para ver si varias sesiones pueden trabajar a la vez sin pisarse (solo lee, no cambia nada):

```powershell
python tools/git/revisar_paralelo.py
```

Cada PR de la base se verifica solo en GitHub. Para ver el resultado y, si falla, el motivo:

```powershell
gh pr checks
gh run list --limit 5
gh run view <id> --log-failed
```

Qué revisa y qué hacer si falla: [verificación de cada PR](../infra/README.md#verificación-de-cada-pr).

Primero se integra la base; después, la web y la app. Solo una persona aprueba el paso a `main`.

Al borrar una rama ya integrada, comprueba antes que está en `main`:

```powershell
git merge-base --is-ancestor feat/<historia> main; $LASTEXITCODE   # 0 = está integrada
git worktree remove .claude/worktrees/<id>   # antes, los de web/ y mobile/ que tenga dentro; nunca con --force
git branch -d feat/<historia>
git push origin --delete feat/<historia>
```

## 8. Documentos y diagramas ✅

```powershell
python -m http.server 4173 --directory prototipos-v2   # ver prototipos en http://localhost:4173
python tools/docs/generar_indice.py                    # regenerar el índice
python tools/docs/generar_indice.py --check            # comprobar que está al día
java -jar tools/plantuml/plantuml.jar -charset UTF-8 -Playout=smetana -tsvg -o svg docs/uml/*.puml
```

## 9. Avisos de Slack ✅

```powershell
powershell -NoProfile -File tools/notify/slack-notify.ps1 -Text "Mensaje corto"   # envía de verdad
powershell -NoProfile -File tools/notify/resumen-sprint.ps1 -DryRun               # ver sin enviar
```

No incluyas contraseñas ni datos personales.

### 9.1 Webhook de Slack ✅

El webhook es la dirección secreta con la que se publica en `#techstore-avisos`. Quien la tenga puede escribir en el canal: no la pegues en el repositorio, en un chat ni en una captura.

| Dónde se guarda | Nombre | Quién lo usa |
|---|---|---|
| Variable de usuario de Windows | `TECHSTORE_SLACK_WEBHOOK_URL` | Los avisos de Claude, los avisos a mano y el resumen de sprint |
| Secreto de GitHub, en los tres repositorios | `SLACK_WEBHOOK_URL` | El aviso cuando falla la verificación de un PR |

**Paso 1. Copia la dirección.** En https://api.slack.com/apps abre la app `TechStore CI`, entra a **Incoming Webhooks** y copia la del canal `#techstore-avisos`. Si no hay ninguna, créala con **Add New Webhook**. La app solo necesita el permiso `incoming-webhook`.

**Paso 2. Guárdala en tu PC.** El comando te la pide, para que no quede en el historial:

```powershell
[Environment]::SetEnvironmentVariable('TECHSTORE_SLACK_WEBHOOK_URL', (Read-Host 'Pega la URL del webhook').Trim(), 'User')
```

**Paso 3. Comprueba que quedó bien.** Debe decir `True`; no muestra la dirección:

```powershell
[Environment]::GetEnvironmentVariable('TECHSTORE_SLACK_WEBHOOK_URL', 'User') -match '^https://hooks\.slack\.com/'
```

**Paso 4. Envía una prueba** y búscala en el canal:

```powershell
powershell -NoProfile -File tools/notify/slack-notify.ps1 -Text "Prueba del webhook"
```

Mira siempre el canal: si falta la variable o Slack rechaza el mensaje, el comando termina sin mostrar ningún error.

**Paso 5. Guárdala en GitHub**, solo si cambió o falta. Cada comando te la pide:

```powershell
gh secret set SLACK_WEBHOOK_URL --repo davidromoojeda2-ux/ERP
```

```powershell
gh secret set SLACK_WEBHOOK_URL --repo davidromoojeda2-ux/techstore-web
```

```powershell
gh secret set SLACK_WEBHOOK_URL --repo davidromoojeda2-ux/techstore-app
```

`gh secret list --repo <repositorio>` muestra el nombre y la fecha, nunca el valor.

**Si la dirección se filtró:** bórrala en **Incoming Webhooks**, crea otra, repite los pasos 2 a 5 y abre otra terminal. Borrarla del archivo o del mensaje no basta.

## 10. Si algo falla

| Problema | Qué hacer |
|---|---|
| `pnpm` no se reconoce | `npm install -g pnpm@12` y abre otra terminal |
| La web dice que falta un paquete | `pnpm install --frozen-lockfile` en `web/` |
| La web abre, pero no deja ingresar | Revisa que el servidor (paso 3) y Keycloak (paso 2) estén encendidos |
| La página de ingreso sale con fondo negro, sin el diseño de la tienda | Ejecuta `entorno.ps1 iniciar` y luego `crear-cuentas.ps1 -Recrear` (4.6) |
| El servidor no arranca y menciona una contraseña | Haz el paso 2 completo, con las cuentas de prueba |
| Las pruebas no encuentran Docker | Enciéndelo (4.1). Si sigue, ejecuta `probar` |
| Java muestra otra versión | `D:\dev\jdk\use-jdk.ps1 -Version 25` y abre otra terminal |
| Un puerto está ocupado | `Get-NetTCPConnection -LocalPort 8080 -State Listen` muestra el proceso en `OwningProcess`; luego `Get-Process -Id <número>` |
| `adb devices` sale vacío | Enciende el emulador, o activa la depuración USB en el celular |
| Gradle se comporta raro | `.\gradlew.bat --stop` y vuelve a probar |
| `playwright` no encuentra el navegador | `playwright install chromium` |
