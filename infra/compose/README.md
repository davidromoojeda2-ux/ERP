# Entorno local

PostgreSQL, Keycloak y MongoDB en tu equipo. Necesitas el Docker de `infra/docker-wsl` ya instalado. Ejecuta todo desde la carpeta del proyecto.

## Uso diario

Enciende Docker:

```powershell
powershell -NoProfile -File infra/docker-wsl/docker-wsl.ps1 iniciar
```

Inicia los tres servicios. La primera vez descarga las imágenes y puede tardar hasta 10 minutos:

```powershell
powershell -NoProfile -File infra/compose/entorno.ps1 iniciar
```

Mira cómo están:

```powershell
powershell -NoProfile -File infra/compose/entorno.ps1 estado
```

Detenlos al terminar; tus datos se conservan:

```powershell
powershell -NoProfile -File infra/compose/entorno.ps1 detener
```

Empieza de cero. Te pide escribir `borrar` y no se puede deshacer:

```powershell
powershell -NoProfile -File infra/compose/entorno.ps1 borrar-datos
```

## Direcciones

| Servicio | Dirección | Usuario |
|---|---|---|
| Keycloak | http://localhost:18080 | `admin` |
| PostgreSQL | `localhost:15432`, base `techstore` | `techstore` |
| MongoDB | `localhost:27117`, base `techstore` | `techstore` |

Las contraseñas están en `infra/compose/.env`, dentro de la carpeta principal del proyecto aunque trabajes en un worktree. Se generan solas. No las copies ni las subas a git. Solo se puede entrar desde tu equipo.

## Claves del servidor

El mismo archivo guarda cuatro claves que usa el servidor. Sin ellas no arranca. Si tu entorno es anterior, `iniciar` las agrega sin tocar tus datos.

| Variable | Para qué sirve |
|---|---|
| `TECHSTORE_KEYCLOAK_ADMIN_SECRET` | Administrar las cuentas de ingreso desde el ERP |
| `TECHSTORE_KEYCLOAK_CODE_CHECK_SECRET` | Comprobar el código del celular cuando alguien lo cambia o lo apaga en Mi cuenta |
| `TECHSTORE_AUDIT_KEY` | Sellar el registro de cambios, para notar si alguien lo altera. Si la pierdes, el registro anterior ya no se puede comprobar |
| `TECHSTORE_DEVICE_CODE_KEY` | Proteger los códigos con que se registran los equipos de la app, que no se guardan tal cual. Si la pierdes, pon otra: solo dejan de servir los códigos de los últimos 15 minutos |

En staging y producción cada una tiene al menos 32 caracteres al azar y se guarda con los secretos respaldados del servidor.

## Si algo falla

| Mensaje | Qué pasa | Qué hacer |
|---|---|---|
| `Docker esta apagado` | El motor de Docker no responde | Ejecuta el primer comando de esta guía. Si sigue, cierra y abre la terminal |
| `El puerto ... lo usa ...` | Otro programa ocupa ese puerto | Cierra ese programa, o cambia el número de la variable que indica el mensaje en `infra/compose/.env` e inicia otra vez |
| `Hay datos, pero falta infra/compose/.env` | Se perdió o se dañó el archivo de contraseñas | Restáuralo de tu copia. Si no la tienes, usa `borrar-datos` e inicia otra vez |
| `No se pudo descargar ...` | No hay conexión o se cortó la descarga | Revisa tu internet e inicia otra vez; la descarga continúa |
| `... no respondio a tiempo` | Un servicio no arrancó bien | Inicia otra vez. Si se repite, mira sus registros con el comando del mensaje. Si falló en el primer inicio, usa `borrar-datos` |

Si falta memoria al correr las pruebas del servidor, detén el entorno.

## Cuentas de ingreso

Créalas con la [guía de Keycloak](../keycloak/README.md). Si usas `borrar-datos`, créalas otra vez.

## Servidor, web y app

Se inician aparte: [levantar el proyecto completo](../../docs/manual-comandos.md#1-levantar-el-proyecto-completo).
