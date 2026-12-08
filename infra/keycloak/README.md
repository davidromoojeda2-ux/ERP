# Cuentas de ingreso

Realm `techstore` de Keycloak, sin usuarios ni secretos, y las cuentas ficticias de H1. Keycloak solo guarda el usuario y la contraseña; el nombre, las sucursales y los permisos viven en el ERP (ADR-014).

Con el [entorno local](../compose/README.md) iniciado, crea las cuentas:

```powershell
powershell -NoProfile -File infra/keycloak/crear-cuentas.ps1
```

Si cambia `realm-techstore.json`, créalas otra vez. Cierra las sesiones abiertas y conserva las contraseñas:

```powershell
powershell -NoProfile -File infra/keycloak/crear-cuentas.ps1 -Recrear
```

| Usuario | Para probar |
|---|---|
| `ana` | Dos sucursales |
| `luis` | Una sucursal |
| `rocio` | Sin sucursal |
| `pedro` | Cuenta desactivada: no entra |
| `solo-keycloak` | Entra, pero no está en el ERP |

Las contraseñas y el secreto de la web se generan en `infra/keycloak/.env`, dentro de la carpeta principal del proyecto. No los copies ni los subas a git.

| Cliente | Tipo | Regresa a |
|---|---|---|
| `techstore-web` | Confidencial, con PKCE | `http://localhost:4200/login/oauth2/code/keycloak` |
| `techstore-app` | Público, con PKCE | `com.techstore.app:/oauth2redirect` |

Todo cliente nuevo declara `optionalClientScopes: []`: si no, Keycloak le permite pedir sesiones sin vencimiento (`offline_access`). Solo `techstore-app` recibe el destinatario `techstore-mobile-api` (ADR-004, control 1). Cinco contraseñas equivocadas bloquean la cuenta un minuto, o más si siguen los intentos.
