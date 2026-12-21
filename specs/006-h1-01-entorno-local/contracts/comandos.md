# Comandos del entorno local

`powershell -NoProfile -File infra/compose/entorno.ps1 <acción>`

| Acción | Qué hace | Código 0 | Código 1 |
|---|---|---|---|
| `iniciar` | Prepara y arranca los tres servicios; se puede repetir | Los tres sanos, cada uno por su nombre, y la dirección de Keycloak | Uno de los errores de abajo |
| `estado` | Muestra cada servicio: sano, iniciando, con error o detenido | Los tres sanos | Alguno no está sano, o Docker está apagado |
| `detener` | Detiene los servicios y conserva los datos | Detenidos, o ya lo estaban | Docker está apagado |
| `borrar-datos` | Pide escribir `borrar`; quita contenedores, volúmenes y contraseñas de este entorno | Borrado | No se confirmó (no borra nada), o Docker está apagado |

- Sin acción, muestra `estado`.
- Ninguna acción imprime contraseñas ni tiene una opción para saltar la confirmación.
- Para las pruebas: `-Proyecto`, `-ArchivoClaves` y `-ArchivoCompose` apuntan a un entorno aparte.

## Mensajes de error

Cada uno tiene su entrada en la guía (H1-01-E14). El script va sin tildes, por PowerShell 5.1.

| Código | Mensaje |
|---|---|
| `DOCKER_APAGADO` | Docker esta apagado. Enciendelo con: powershell -NoProfile -File infra/docker-wsl/docker-wsl.ps1 iniciar |
| `PUERTO_OCUPADO` | El puerto `<n>` de `<servicio>` lo usa `<programa>`. Cierralo o cambia `<variable>` en infra/compose/.env |
| `FALTAN_CLAVES` | Hay datos, pero falta infra/compose/.env o esta incompleto. Sin ese archivo no se puede entrar a ellos. Restauralo o usa borrar-datos |
| `SIN_DESCARGA` | No se pudo descargar `<servicio>`. Revisa tu conexion e inicia otra vez |
| `SERVICIO_NO_SANO` | `<servicio>` no respondio a tiempo. Mira sus registros con: docker logs `<contenedor>` |
