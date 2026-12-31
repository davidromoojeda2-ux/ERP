# Cuentas de ingreso

Realm `techstore` de Keycloak, sin usuarios ni secretos, y las cuentas ficticias de H1. Keycloak solo guarda el usuario y la contraseña; el nombre, las sucursales y los permisos viven en el ERP (ADR-014).

Con el [entorno local](../compose/README.md) iniciado, crea las cuentas:

```powershell
powershell -NoProfile -File infra/keycloak/crear-cuentas.ps1
```

Si `realm-techstore.json` suma clientes, acciones, eventos o el flujo del código, llévalos sin tocar las cuentas ni las sesiones. Se puede repetir:

```powershell
powershell -NoProfile -File infra/keycloak/crear-cuentas.ps1 -Actualizar
```

No cambia un cliente que ya existe, los alcances, los grupos ni el ingreso `techstore-ingreso`. Para eso, en local, crea todo otra vez: cierra las sesiones y conserva las contraseñas, pero cada persona pierde los cambios que hizo en Mi cuenta.

```powershell
powershell -NoProfile -File infra/keycloak/crear-cuentas.ps1 -Recrear
```

Para staging, sigue [su guía](../dokploy/README.md#crear-las-cuentas-ficticias).

## Página de ingreso

Está en `themes/techstore/login/`, con la vista aprobada de `prototipos-v2/web/web-acceso.html`. Para ver un cambio, inicia otra vez el entorno y recarga la página: no borra nada ni reinicia Keycloak.

```powershell
powershell -NoProfile -File infra/compose/entorno.ps1 iniciar
```

Si creaste las cuentas antes de H1-17, usa `-Recrear` una vez para que aparezca. Keycloak no puede usar los estilos de la web: si cambian los colores en `docs/04`, cámbialos también en `resources/css/ingreso.css`. En staging va dentro de la imagen ([`Dockerfile`](Dockerfile)). Al subir la versión de Keycloak, cámbiala también ahí y corre `tests/e2e/test_h1_pagina_ingreso.py`, `tests/e2e/test_cu08_mi_cuenta.py` y, con la misma versión en `KeycloakServer.java` del servidor, `RealmLoginFlowIT`: avisa si Keycloak trae una acción que el realm no declara.

«Olvidé mi contraseña» solo dice a quién pedir una temporal (CU-08-E57): no usa correo ni consulta al servidor.

## Cuentas y clientes

| Usuario | Para probar |
|---|---|
| `ana` | Dos sucursales |
| `luis` | Una sucursal |
| `rocio` | Sin sucursal |
| `pedro` | Cuenta desactivada: no entra |
| `solo-keycloak` | Entra, pero no está en el ERP |
| `elena` | Administradora con su celular conectado: pide el código |
| `beatriz` | Administradora que conecta su celular al entrar |

`elena` y `beatriz` solo están en el ERP local. Para entrar como `elena`, agrega a tu app de códigos la clave que muestra este comando:

```powershell
powershell -NoProfile -File infra/keycloak/crear-cuentas.ps1 -VerClaveCelular
```

Las contraseñas y el secreto de la web se generan en `infra/keycloak/.env`, dentro de la carpeta principal del proyecto. No los copies ni los subas a git.

| Cliente | Tipo | Regresa a |
|---|---|---|
| `techstore-web` | Confidencial, con PKCE | `http://localhost:4200/login/oauth2/code/keycloak` |
| `techstore-app` | Público, con PKCE | `com.techstore.app:/oauth2redirect` |
| `techstore-web-account` | Confidencial, con PKCE. Mi cuenta en la web: solo abre un cambio y vuelve | `http://localhost:4200/login/oauth2/account` |
| `techstore-app-account` | Público, con PKCE. Mi cuenta en la app: cambia la contraseña y entrega tokens nuevos | `com.techstore.app:/oauth2redirect` |
| `techstore-code-check` | Confidencial, sin alcances. El servidor comprueba un código, con el flujo `techstore-solo-codigo` | — |
| `techstore-identity` | Servicio (`client_credentials`, permisos `manage-users`, `view-users`, `query-groups`, `view-events` y alcance `kc-admin-api`) | — |

Todo cliente nuevo declara `optionalClientScopes: []`: si no, Keycloak le permite pedir sesiones sin vencimiento (`offline_access`). Solo `techstore-app` y `techstore-app-account` reciben el destinatario `techstore-mobile-api` (ADR-004, control 1), y solo `techstore-identity` recibe `kc-admin-api` (`TECHSTORE_KEYCLOAK_ADMIN_SECRET` en `infra/compose/.env`). `techstore-code-check` usa `TECHSTORE_KEYCLOAK_CODE_CHECK_SECRET` del mismo archivo; el secreto de `techstore-web-account` se genera al azar y no se guarda, porque nadie lo usa. Una página que abre un cliente terminado en `-account` muestra los textos de Mi cuenta.

## Acciones de la cuenta

Keycloak deja pedir acciones desde la dirección (`kc_action`), aunque el ERP no las ofrezca. El realm las declara todas y enciende solo `UPDATE_PASSWORD` y `CONFIGURE_TOTP`: así nadie se quita el celular ni cambia sus datos por su cuenta (specs/009, R32). Un realm creado antes del 30/12/2026 las tiene encendidas: usa `-Actualizar`. Revísalas en Authentication → Required actions después de subir la versión.

Cambiar la contraseña pide siempre la actual. Conectar un celular la pide otra vez si pasaron 12 horas desde el ingreso, lo mismo que dura la sesión del ERP. Cada cambio deja el evento `UPDATE_CREDENTIAL` durante un día: de ahí el servidor cierra las demás sesiones.

## Código del celular y bloqueo

El flujo `techstore-ingreso` pide contraseña y, si la cuenta pertenece al grupo `codigo-celular` (accesos delicados, FR-024) o ya tiene un celular conectado, exige un código TOTP de 6 dígitos que cambia cada 30 segundos y sirve una sola vez; el token informa el método en `amr`. Cinco intentos fallidos seguidos, de contraseña o código, bloquean la cuenta 15 minutos y registran `USER_DISABLED_BY_TEMPORARY_LOCKOUT` durante un día.

«Crea tu contraseña» y «Conecta tu celular» vencen a los 5 minutos sin recargarlas (`accessCodeLifespanUserAction`). Recargarlas vuelve a empezar la cuenta: el riesgo que queda está en `specs/007-cu-19-usuarios-perfiles/research.md`, R13.
