# Manual de comandos de TechStore

Para PowerShell en Windows. Salvo que se diga otra cosa, ejecuta todo desde `D:\Proyecto-ERP`.

| Marca | Significado |
|---|---|
| ✅ | Funciona hoy |
| 🕓 | Funcionará cuando exista el código de esa parte (hito H1) |

## 1. Lo de todos los días

| Quiero | Comando | |
|---|---|---|
| Encender Docker | `powershell -NoProfile -ExecutionPolicy Bypass -File tools/docker-wsl/docker-wsl.ps1 iniciar` | ✅ |
| Probar el backend | `.\gradlew.bat test` en `backend/` | ✅ |
| Probar la web | `npm run lint` y `npm test` en `web/` | ✅ |
| Probar la app | `.\gradlew.bat testDebugUnitTest ktlintCheck detekt` en `mobile/` | ✅ |
| Probar los prototipos | `python tests/prototipos/verificar_prototipos.py` | ✅ |
| Apagar Docker | `powershell -NoProfile -ExecutionPolicy Bypass -File tools/docker-wsl/docker-wsl.ps1 detener` | ✅ |

## 2. Comprobar las versiones ✅

```powershell
java -version
gradle --version
node -v
ng version
docker --version
psql --version
mongod --version
adb --version
python --version
specify --version
```

Debes ver Java 25, Node 24 y Angular CLI 21. Si Java muestra otra versión:

```powershell
D:\dev\jdk\use-jdk.ps1 -Version 25
```

Esto cambia Java para todos los proyectos de la PC, no solo para TechStore.

## 3. Entorno de pruebas

Hay tres lugares donde se prueba:

| Entorno | Para qué | Datos | |
|---|---|---|---|
| Testcontainers | Pruebas automáticas del backend | Base vacía que se crea y se borra sola | ✅ |
| Entorno local (H1-01) | Usar el sistema en tu PC | Datos de prueba que se conservan | ✅ |
| Staging | Probar en internet antes de producción | Solo datos ficticios | 🕓 |

### 3.1 Docker ✅

Docker no se enciende solo al prender la PC.

```powershell
# Encender
powershell -NoProfile -ExecutionPolicy Bypass -File tools/docker-wsl/docker-wsl.ps1 iniciar
# Ver si está encendido
powershell -NoProfile -ExecutionPolicy Bypass -File tools/docker-wsl/docker-wsl.ps1 estado
# Comprobar Docker y Testcontainers con un PostgreSQL temporal
powershell -NoProfile -ExecutionPolicy Bypass -File tools/docker-wsl/docker-wsl.ps1 probar
# Apagar y liberar memoria
powershell -NoProfile -ExecutionPolicy Bypass -File tools/docker-wsl/docker-wsl.ps1 detener
```

`probar` está bien si termina con `PRUEBA CORRECTA`. Antes de `detener`, revisa que nadie esté probando.

```powershell
docker ps                     # contenedores encendidos
docker ps -a                  # todos los contenedores
docker images                 # imágenes descargadas
docker logs -f <contenedor>   # ver sus mensajes (Ctrl+C para salir)
```

No uses `docker system prune`: borra cosas de otros proyectos.

### 3.2 Backend ✅

En `backend/`, con Docker encendido:

```powershell
.\gradlew.bat test                         # todas, con límites de módulos
.\gradlew.bat test --tests "*NombreTest"   # una clase; las de reglas de negocio no usan Docker
.\gradlew.bat test --rerun                 # repetir aunque nada haya cambiado
.\gradlew.bat check                        # pruebas, formato, complejidad, duplicación y cobertura
.\gradlew.bat spotlessApply                # corregir el formato
.\gradlew.bat bootRun                      # arrancar en local, con el entorno y las cuentas de 3.6
```

Reporte: `backend/build/reports/tests/test/index.html`.

Las pruebas usan su propia base temporal. Nunca tocan tu PostgreSQL de Windows.

### 3.3 Pruebas de la web ✅

En `web/`:

```powershell
npm run lint
npm test
npm run storybook        # ver los componentes en http://localhost:6006
npm run test:storybook   # accesibilidad de cada componente; usa Python con Playwright
```

### 3.4 Pruebas de la app ✅

En `mobile/`:

```powershell
.\gradlew.bat testDebugUnitTest ktlintCheck detekt   # sin celular ni emulador
.\gradlew.bat check                                  # además, límites, cobertura y duplicación
.\gradlew.bat connectedLocalDebugAndroidTest         # con celular o emulador encendido
```

### 3.5 Pruebas en el navegador

```powershell
python tests/prototipos/verificar_prototipos.py   # ✅ prototipos
python -m pytest tests/e2e -k H1                  # ✅ ingreso e Inicio, con todo el sistema
```

Solo la primera vez en una PC nueva:

```powershell
pip install -r tests/e2e/requirements.txt
playwright install chromium
```

Las de `tests/e2e` necesitan Docker encendido, `npm ci` hecho en `web/` y Edge o Chrome. Levantan su propio servidor y su propia web en puertos libres, sin tocar tu entorno local, y tardan unos 4 minutos.

Las capturas quedan en `tests/prototipos/capturas/` y `test-results/`.

### 3.6 Entorno local con PostgreSQL, Keycloak y MongoDB ✅

Con Docker encendido (3.1):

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

### 3.7 Staging 🕓

No se publica a mano. Cuando un PR aprobado entra en `main`, GitHub Actions publicará el backend y la web.

Para ver el resultado:

```powershell
gh run list --limit 5
gh run view <id> --log-failed
```

Si falla, máximo dos intentos en total. Después se detiene y decide una persona.

## 4. Levantar cada parte ✅

Cada una en su propia terminal:

| Parte | Carpeta | Comando | Dirección habitual |
|---|---|---|---|
| Backend | `backend/` | `.\gradlew.bat bootRun` | `http://localhost:8080` |
| Web | `web/` | `npm start` | `http://localhost:4200` |
| App | `mobile/` | `.\gradlew.bat installLocalDebug` | Emulador o celular |

Para ingresar en la web, inicia antes el entorno local con sus cuentas (3.6) y el backend. La web envía `/api` y el ingreso al puerto 8080 (`web/proxy.conf.json`).

### Web

```powershell
npm ci                  # instalar dependencias tras clonar o cambiar de rama
npm run copiar:contrato # traer el contrato de la base
npm run generate:api    # regenerar el cliente desde contrato/ (usa Java)
npm run build           # compilar
```

### App y emulador

```powershell
emulator -list-avds                # ✅ emuladores disponibles
emulator -avd Pixel_9_API_37       # ✅ encender el emulador
adb devices                        # ✅ celulares y emuladores conectados
adb reverse tcp:8080 tcp:8080      # ✅ que la app llegue al backend de tu PC
adb logcat                         # ✅ ver los mensajes del equipo
.\gradlew.bat assembleLocalDebug   # ✅ crear el APK de prueba, en mobile/
```

## 5. Bases de datos de Windows ✅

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

## 6. Git y los tres repositorios ✅

| Repositorio | Cómo usar git |
|---|---|
| Base (documentos y backend) | `git ...` |
| Web | `git -C web ...` |
| App | `git -C mobile ...` |

```powershell
git status
git pull                                                          # en la carpeta principal, que siempre está en main
git worktree add .claude/worktrees/<id> -b feat/<historia> main   # una carpeta por historia
cd .claude/worktrees/<id>
git add <archivos>
git commit -m "feat(sales): descripción corta"
git push -u origin feat/<historia>
gh pr create
```

Para ver si varias sesiones pueden trabajar a la vez sin pisarse (solo lee, no cambia nada):

```powershell
python tools/git/revisar_paralelo.py
```

Primero se integra la base; después, la web y la app. Solo una persona aprueba el paso a `main`.

Al borrar una rama ya integrada, comprueba antes que está en `main`:

```powershell
git merge-base --is-ancestor feat/<historia> main; $LASTEXITCODE   # 0 = está integrada
git worktree remove .claude/worktrees/<id>   # antes, los de web/ y mobile/ que tenga dentro; nunca con --force
git branch -d feat/<historia>
git push origin --delete feat/<historia>
```

## 7. Documentos y diagramas ✅

```powershell
python -m http.server 4173 --directory prototipos-v2   # ver prototipos en http://localhost:4173
python tools/docs/generar_indice.py                    # regenerar el índice
python tools/docs/generar_indice.py --check            # comprobar que está al día
java -jar tools/plantuml/plantuml.jar -charset UTF-8 -Playout=smetana -tsvg -o svg docs/uml/*.puml
```

## 8. Avisos de Slack ✅

```powershell
powershell -NoProfile -File tools/notify/slack-notify.ps1 -Text "Mensaje corto"   # envía de verdad
powershell -NoProfile -File tools/notify/resumen-sprint.ps1 -DryRun               # ver sin enviar
```

No incluyas contraseñas ni datos personales.

## 9. Si algo falla

| Problema | Qué hacer |
|---|---|
| `ng` no se reconoce | Cierra la terminal y abre otra. Si sigue: `npm install -g @angular/cli@22` |
| Las pruebas no encuentran Docker | Enciéndelo (3.1). Si sigue, ejecuta `probar` |
| Java muestra otra versión | `D:\dev\jdk\use-jdk.ps1 -Version 25` y abre otra terminal |
| Un puerto está ocupado | `Get-NetTCPConnection -LocalPort 8080 -State Listen` muestra el proceso en `OwningProcess`; luego `Get-Process -Id <número>` |
| `adb devices` sale vacío | Enciende el emulador, o activa la depuración USB en el celular |
| Gradle se comporta raro | `.\gradlew.bat --stop` y vuelve a probar |
| `playwright` no encuentra el navegador | `playwright install chromium` |
