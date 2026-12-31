# Staging en Dokploy

PostgreSQL, MongoDB y Keycloak de staging (H1-20), con datos ficticios. El servidor se suma en H1-21 y la web en H1-22.

**Estado:** probado en local; todavía no está instalado en el VPS.

| Archivo | Qué es |
|---|---|
| `servicios.yml` | Las dos bases y Keycloak. Solo Keycloak está en la red de Traefik |
| `traefik/estatico.yml` | Registro de visitas. Vale para todos los proyectos del VPS |
| `traefik/dynamic/techstore-staging.yml` | Direcciones, HTTPS y límites de peticiones |

## Antes de instalar

- [ ] VPS ampliado a 16 GB (ADR-015). El 07/12/2026 tenía 7,8 GiB, con otros proyectos dentro.
- [ ] VPS asegurado: doble factor en Dokploy, entrada por Tailscale, puerto 3000 cerrado y SSH solo con llave.
- [ ] Dominio propio, con `erp-staging` y `login-staging` apuntando al VPS.
- [ ] Decisión sobre el WAF (abajo).
- [ ] Imagen de Keycloak publicada en `ghcr.io` (H1-21), con una versión sin vulnerabilidades altas que ya tengan arreglo. La 26.8.2 las tiene; la 26.8.4, no.

### Memoria

| Servicio | En reposo, medido en local | Límite |
|---|---|---|
| Keycloak | 465 MiB | 1 GiB |
| MongoDB | 221 MiB | 512 MiB |
| PostgreSQL | 55 MiB | 512 MiB |

Falta sumar las dos copias del servidor, la web y la observabilidad. Mide el VPS antes de instalar:

```bash
free -h; docker stats --no-stream
```

## Instalar

1. En `traefik/dynamic/techstore-staging.yml` cambia el dominio, en la línea `$dominio`, y guárdalo con un commit.
2. En Dokploy crea un Compose con `servicios.yml` y completa **Environment**. Genera una contraseña distinta para cada una:

   | Variable | Valor |
   |---|---|
   | `TECHSTORE_DOMINIO` | El dominio, sin `https://` |
   | `TECHSTORE_KEYCLOAK_IMAGE` | La imagen con su digest (`@sha256:...`) |
   | `TECHSTORE_PG_ADMIN_PASSWORD`, `TECHSTORE_PG_ERP_PASSWORD`, `TECHSTORE_PG_KEYCLOAK_PASSWORD` | Contraseñas |
   | `TECHSTORE_MONGO_ADMIN_PASSWORD`, `TECHSTORE_MONGO_ERP_PASSWORD` | Contraseñas |
   | `TECHSTORE_KEYCLOAK_ADMIN_PASSWORD` | Contraseña |

3. Copia `traefik/dynamic/techstore-staging.yml` a `/etc/dokploy/traefik/dynamic/`. Traefik lo lee solo.
4. Agrega `traefik/estatico.yml` al final del `traefik.yml` de Dokploy. Si ya tenía `accessLog`, reemplázalo. Hay que reiniciar Traefik, y **eso corta unos segundos todos los proyectos del VPS**.

## Entrar a la administración de Keycloak

No está en internet. Abre un túnel por Tailscale y déjalo abierto:

```powershell
ssh -N -L 18081:127.0.0.1:18081 <usuario>@<vps en Tailscale>
```

Después entra a `http://localhost:18081/admin/`.

## Crear las cuentas ficticias

Con el túnel abierto. `staging.env` va fuera del proyecto y lleva `TECHSTORE_KEYCLOAK_PORT=18081`, `TECHSTORE_KEYCLOAK_ADMIN_PASSWORD`, `TECHSTORE_KEYCLOAK_ADMIN_SECRET` y `TECHSTORE_KEYCLOAK_CODE_CHECK_SECRET` (los mismos que usará el servidor). El otro archivo lo crea el comando con las contraseñas de cada cuenta:

```powershell
powershell -NoProfile -File infra/keycloak/crear-cuentas.ps1 -UrlWeb https://erp-staging.<dominio> -ArchivoClaves <carpeta>\staging.env -ArchivoCuentas <carpeta>\cuentas-staging.env
```

Si después cambia `realm-techstore.json`, llévalo sin borrar las cuentas:

```powershell
powershell -NoProfile -File infra/keycloak/crear-cuentas.ps1 -Actualizar -UrlWeb https://erp-staging.<dominio> -ArchivoClaves <carpeta>\staging.env
```

## Qué se registra

- **Traefik:** hora, servicio, estado y duración. Nunca la dirección, sus parámetros, las cabeceras ni la IP.
- **Keycloak:** no escribe quién falló al ingresar. Los bloqueos quedan un día en su base, como en local.

## WAF pendiente de decisión

El plugin de ADR-018 (Coraza 0.3.0) no se puede usar hoy. Medido en local el 22/12/2026, con un límite de 2 GB:

| Traefik | Resultado |
|---|---|
| 3.5.6, 3.6.7 (la de Dokploy 0.29.7) y 3.7.23 | Se cae al cargar el plugin, con cualquier regla ([traefik/traefik#14499](https://github.com/traefik/traefik/issues/14499)) |
| 3.8.3 | 1,1 GB con una visita a la vez; se cae con cuatro. Sin ninguna regla usa 1,3 GB con ocho |

Si Traefik se cae, se caen todos los proyectos del VPS. Reducir las reglas no alcanza, y para ese caso ADR-018 prevé el plan B: CrowdSec. Además, el plugin escribe en su registro la dirección con sus parámetros y parte de lo que la persona envió.

## Probar

```powershell
python -m pytest tests/infra/test_h1_20_staging.py
```

Levanta todo en Docker, con un Traefik como el de Dokploy, y lo borra al terminar. Tarda un minuto. No toca el VPS ni pide certificados.
