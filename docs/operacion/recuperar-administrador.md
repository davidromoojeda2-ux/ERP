# Primera cuenta de Administrador y recuperación

Lo hace el equipo técnico desde el servidor, nunca desde la web (CU-19, research R18 de `specs/007-cu-19-usuarios-perfiles`). El mismo `techstore.jar` acepta dos comandos. Con cualquiera de los dos arranca sin abrir puertos, hace su trabajo y termina.

Los dos pasan por las mismas reglas que la pantalla Usuarios y quedan en el historial con «Equipo técnico» como autor. La contraseña temporal sale una sola vez en la consola, vence a las 24 horas y la persona crea la suya al entrar.

## Antes de empezar
- Usa la misma imagen y las mismas variables del backend en marcha: base de datos, Keycloak y el secreto del cliente `techstore-identity`. Ninguna se escribe en la orden.
- Ejecuta el comando en un contenedor de una sola vez y en una terminal interactiva (`docker run --rm -it ...`, o la consola de Dokploy). La contraseña sale por la salida estándar: si el recolector de registros (Loki) lee todos los contenedores, excluye este o borra su registro al terminar.
- Ten a mano a la persona: lee la contraseña y se la das en persona o por un canal cifrado. Nunca por correo ni por chat del equipo.

## Crear la primera cuenta
Solo funciona si no hay ningún Administrador activo, por ejemplo en una instalación nueva.

```powershell
docker run --rm -it --env-file <variables-del-backend> ghcr.io/<organizacion>/techstore-backend:<versión> --techstore.admin=crear --techstore.admin.usuario=emendoza "--techstore.admin.nombre=Elena Mendoza" --techstore.admin.correo=elena@example.com
```

- `usuario`: de 3 a 30 letras minúsculas, números, punto o guion.
- `nombre`: el que verá el equipo, hasta 80 caracteres.
- `correo`: opcional.

La cuenta recibe el perfil Administrador en todas las sucursales. Si ya hay un Administrador activo, el comando lo dice y no crea nada: usa `recuperar`.

## Recuperar a un Administrador
Para quien olvidó su contraseña o perdió su celular y no hay otro Administrador que lo atienda desde la pantalla.

```powershell
docker run --rm -it --env-file <variables-del-backend> ghcr.io/<organizacion>/techstore-backend:<versión> --techstore.admin=recuperar --techstore.admin.usuario=emendoza
```

El comando:
1. Cierra todas sus sesiones, en Keycloak y en el ERP.
2. Quita su celular: al entrar conecta uno nuevo.
3. Le da una contraseña temporal nueva. La anterior deja de servir.

## Lo que responde
| Salida | Qué significa |
|---|---|
| `Contraseña temporal: ...` (código 0) | Listo. Entrégala y espera a que la persona entre. |
| `Ya hay un Administrador activo.` (código 1) | `crear` no sirve: usa `recuperar`. |
| `No hay un Administrador activo con ese usuario.` (código 1) | Revisa el usuario. Una cuenta de baja se reactiva desde la pantalla. |
| `--techstore.admin.<dato>: ...` (código 1) | Ese dato no cumple las reglas: corrígelo y repite. |
| `Keycloak no responde.` (código 1) | Repite la misma orden en unos minutos. |
| `Usa --techstore.admin=crear o --techstore.admin=recuperar.` (código 2) | Orden mal escrita. |

Si `crear` se corta a la mitad, repítelo con el mismo usuario: adopta la cuenta que Keycloak ya tenga y no la duplica.
