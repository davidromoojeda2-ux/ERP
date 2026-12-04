# ADR-015 Despliegue híbrido: nube con Dokploy y balanceo, más un nodo local por tienda para operar el ERP sin internet

| Campo | Valor |
|---|---|
| Estado | Propuesta (validar con gerencia: hardware por tienda y licencia de Dokploy; con `security-reviewer`: datos y sesiones en el nodo local). Ya están decididos por el negocio el reemplazo de Redis por MongoDB en el VPS (2026-12-03) y la construcción de las imágenes en GitHub (2026-12-04) |
| Fecha | 2026-12-03 |
| Requisitos | RNF-04, RNF-05, RNF-07, RNF-08, RNF-09, RNF-10, RNF-11, RNF-20, RNF-22, RF-SEC-17, RF-OFF-01..10, ADR-005, ADR-009; nuevo requisito propuesto RF-OFF-11 (ERP web de la tienda sin internet) |

## Contexto
El diseño vigente (`docs/02` §1, §4 y §11; `uml/03-despliegue.puml`) pone todo el servidor en la nube y deja la tienda sin servidor: solo la app Android trabaja sin conexión. La revisión del 3 de diciembre de 2026 encontró cuatro puntos débiles:

1. **No hay ADR de despliegue.** "Solo nube" se adoptó sin compararlo con un servidor local o un modelo híbrido.
2. **Un solo VPS es punto único de falla** (`docs/analisis-mejoras-plan-v1.1.md` §4.5). La réplica o la base gestionada son condicionales ("si el presupuesto lo permite") y la meta es 99,5 % en horario comercial (RNF-04).
3. **No hay balanceador de carga.** Nginx es un proxy inverso de una sola instancia del backend; ningún documento prevé réplicas ni balanceo.
4. **El ERP web de la tienda depende de internet.** La PC de la tienda solo abre el ERP desde la nube; sin conexión no hay recepciones, consultas de stock ni garantías desde la web.

Pedidos del negocio (3 de diciembre de 2026):
- "El ERP en servidor local (PC de tienda) debería seguir funcionando sin internet guardando los datos en local hasta sincronizarse."
- "El proyecto utilizará Dokploy."
- "Reemplaza redis por mongoDB alojado en el vps."

Pedido del negocio (4 de diciembre de 2026): en el CI, las imágenes se construyen en GitHub.

Restricciones:
- Equipo pequeño y un solo perfil DevOps compartido.
- Cada sucursal puede perder internet hasta 72 h (RNF-05).
- Datos personales bajo la Ley 29733 (RNF-11) y remuneraciones confidenciales (RNF-20).
- Auditoría inalterable (RNF-10) y comprobantes de contingencia SUNAT (RF-OFF-04).

Si no se decide, la tienda queda sin ERP web en cada corte y una falla del VPS detiene a todas las sucursales hasta 4 h (RTO).

## Datos verificados de Dokploy (fuentes oficiales, 2026-12-03)
| Tema | Dato | Fuente |
|---|---|---|
| Qué es | PaaS autoalojable sobre Docker y Traefik ("open source alternative to Heroku, Vercel, and Netlify") | docs.dokploy.com/docs/core |
| Licencia | Apache 2.0, salvo la carpeta `/proprietary`, bajo la "Dokploy Source Available license (DSAL) 1.0": su uso en producción exige un acuerdo comercial con Dokploy. La página no dice qué funciones caen ahí | github.com/Dokploy/dokploy (LICENSE.MD, LICENSE_PROPRIETARY.md) |
| Requisitos | ≥ 2 GB de RAM y 30 GB de disco; puertos 80 y 443 (Traefik) y 3000 (panel) | docs/core/installation |
| Sistemas | Probado en Ubuntu 18.04–24.04, Debian 10–12, Fedora 40 y CentOS 8–9. Windows no figura | docs/core/installation |
| Balanceo | Traefik integrado "for routing and load balancing"; el número de réplicas se fija en Cluster Settings | README; docs/core/applications |
| Varios servidores | Despliega por SSH en servidores remotos; recomienda el panel en un servidor aparte, que usa unos 250 MB de RAM si solo gestiona remotos | docs/core/remote-servers |
| Clúster | Docker Swarm: misma arquitectura, registro externo y puertos 2377/tcp, 7946/tcp+udp y 4789/udp abiertos entre nodos. El tráfico de Swarm no va cifrado por defecto: usar una red privada (VPC, WireGuard o Tailscale). No documenta alta disponibilidad del propio panel | docs/core/cluster |
| Compose | Modos "Docker Compose" y "Stack" (Swarm); en Stack no hay build | docs/core/docker-compose |
| Respaldos | Del propio Dokploy (su PostgreSQL y `/etc/dokploy`) a S3, con cron; de bases de datos "to an external storage destination" | docs/core/backups; README |
| Rollback | Automático por health check en Swarm (endpoint `/health`), o manual por registro, a cualquier versión anterior. Documentado para Applications | docs/core/applications/rollbacks |
| Monitoreo | Gráficos por aplicación. El monitoreo de servidores remotos solo está en Dokploy Cloud | docs/core/applications; docs/core/remote-servers |
| Avisos | Slack, Discord, Telegram y correo, entre otros | README |
| Tailscale | Guía para acceder al panel y a las apps por red privada sin abrir puertos. No documenta despliegue a servidores detrás de NAT | docs/core/guides/tailscale |
| Bases que gestiona | MySQL, PostgreSQL, MongoDB, MariaDB, libsql y Redis | README |

## Datos verificados de MongoDB y Spring Session (fuentes oficiales, 2026-12-03)
| Tema | Dato | Fuente |
|---|---|---|
| Licencia | MongoDB Community Server: "Server Side Public License (SSPL)" v1. Ejecutarlo sin distribuirlo no tiene condiciones; la sección 13 obliga a publicar el código del servicio solo si se ofrece "to third parties as a service". El uso interno del ERP no está restringido (lectura del texto; confirmar con asesoría legal si se ofrece a terceros) | mongodb.com/legal/licensing/server-side-public-license |
| Versión | La documentación marca 9.0 como "Current" | mongodb.com/docs/manual |
| Índices TTL | El proceso de borrado corre cada 60 s; un documento vencido puede seguir hasta 60 s o más según la carga | mongodb.com/docs/manual/core/index-ttl |
| Alta disponibilidad | "The standard replica set deployment for a production system is a three-member replica set"; árbitro solo si no se puede agregar otro miembro con datos, y nunca más de uno | mongodb.com/docs/manual/core/replica-set-architectures |
| Seguridad | Antes de producción: activar control de acceso y autenticación (SCRAM), TLS en todas las conexiones, keyfile o X.509 entre miembros, mínimo privilegio y limitar la exposición de red | mongodb.com/docs/manual/administration/security-checklist |
| Sesiones con Spring | Spring Session 4.2.0 solo trae Redis y JDBC como módulos propios; MongoDB figura como extensión de la comunidad. El módulo `spring-session-data-mongodb` está archivado desde el 4 de abril de 2025; su sucesor es `mongodb/mongo-spring-session` (organización MongoDB, Apache 2.0, paquete `org.mongodb.spring.session`). No publica en su README qué versiones de Spring Boot soporta | docs.spring.io/spring-session/reference; github.com/spring-projects/spring-session-data-mongodb; github.com/mongodb/mongo-spring-session |

## Opciones
| Opción | A favor | En contra | Costo / riesgo |
|---|---|---|---|
| A. Solo nube en un VPS + app sin conexión (diseño vigente) | Simple; una sola base | Punto único de falla; sin balanceo; ERP web inutilizable sin internet; no cumple el pedido del negocio | Bajo costo; riesgo alto de parada total |
| B. Nube con alta disponibilidad + ERP web como PWA sin conexión (IndexedDB en el navegador) | Sin hardware nuevo en la tienda | El navegador puede borrar su almacenamiento; datos personales en un perfil de navegador; cada PC con su propia copia; no arbitra entre la PC y las tablets; tampoco es lo que pidió el negocio | Bajo costo; riesgo medio de pérdida o fuga de datos |
| C. Servidor completo por tienda como fuente de verdad, con la nube como consolidador | Cada tienda es autónoma | Replicación multimaestro de todos los módulos; conflictos en catálogo, precios, perfiles y comprobantes; N bases que respaldar y actualizar; choca con ADR-005 y ADR-009 | Costo y riesgo altos para un equipo pequeño |
| **D. Híbrido: nube como fuente de verdad (Dokploy, réplicas tras Traefik, base gestionada) + nodo local por tienda que guarda los datos de la sucursal, sirve el ERP web y sincroniza con el protocolo de operaciones de ADR-005** | Cumple el pedido; reutiliza el protocolo idempotente y la bandeja de conflictos; el nodo local también arbitra entre las tablets de la tienda cuando hay LAN sin internet (el "maestro de sucursal" de `docs/02` §4.3); quita el punto único de falla y agrega balanceo | Un equipo más por tienda que mantener; sesión sin conexión en la web por diseñar; desfase de versiones entre nube y tiendas; licencia de Dokploy por confirmar | Costo medio (mini PC con UPS por tienda, segundo nodo en la nube, base gestionada); riesgo medio, acotado con un piloto |

## Decisión
Se propone la **opción D**, en dos capas.

### Nube
- **Dokploy** instalado en un VPS pequeño propio, solo como panel. Producción y staging son "servidores remotos" separados, como recomienda la documentación. Si el panel cae, las aplicaciones siguen corriendo y solo se detienen los despliegues; el panel se respalda a S3 con su respaldo programado.
- **Traefik**, integrado en Dokploy, reemplaza a Nginx como proxy de entrada: TLS, enrutamiento y **balanceo de carga**. El límite de peticiones usa el middleware de Traefik. El filtro de ataques (WAF), que Nginx tenía previsto, se cubre con un plugin de Traefik o con el WAF del proveedor; queda por elegir en el Sprint 2.
- **Balanceo en dos pasos:**
  1. Desde el Sprint 2: el backend corre con **2 réplicas** tras Traefik en el nodo de producción. Cubre caídas y reinicios del proceso y permite desplegar sin cortar el servicio.
  2. Antes de la salida a producción (Sprint 33): un **segundo nodo de producción** en clúster Docker Swarm. Los nodos se comunican por una red privada cifrada (WireGuard o Tailscale) y descargan las imágenes del registro externo GHCR (ver "Imágenes construidas en GitHub"). El tráfico entra por la IP flotante o el balanceador del proveedor, o en su defecto por un DNS con conmutación por error.
- **PostgreSQL gestionado con alta disponibilidad** como opción por defecto, fuera de Swarm. Si el presupuesto no alcanza: un primario y una réplica en caliente con pgBackRest/WAL-G a S3. Se mantienen RPO ≤ 15 min y RTO ≤ 4 h (RNF-07).
- **Requisitos para tener réplicas:**
  - El backend debe ser sin estado: sesión del BFF en MongoDB con Spring Session (ver "Sesiones y caché").
  - Las tareas programadas y el reenvío del outbox de Spring Modulith deben tener bloqueo distribuido (ShedLock o equivalente).
  - Cada réplica expone `/health` para el rollback automático.
  - Keycloak queda en 1 réplica en la Fase 1; pasa a 2 con su clúster cuando lo pida la disponibilidad medida.
- **Observabilidad propia** (Prometheus, Grafana, Loki y Tempo), como ya prevé `docs/02` §11, porque el monitoreo de servidores remotos de Dokploy solo existe en su versión Cloud. Los avisos de despliegue de Dokploy van a Slack `#techstore-avisos`.

### Imágenes construidas en GitHub (decidido el 2026-12-04)
- **Dónde se construyen:** solo en GitHub Actions. Esto cubre el backend, el ERP web y el backend en modo sucursal. Ningún servidor construye imágenes: ni el panel Dokploy, ni los nodos de producción o staging, ni el nodo de tienda. Los servidores solo descargan y ejecutan.
- **Registro:** GitHub Container Registry (`ghcr.io`), en paquetes privados de la organización. Es el registro externo que exige el clúster Swarm.
- **Etiquetas:** cada imagen lleva el SHA del commit; las versiones llevan además `vX.Y.Z` (SemVer). No se despliega `latest`.
- **Una imagen por versión:** la misma imagen, fijada por su digest, pasa de staging a producción y a las tiendas. Producción no vuelve a construirla.
- **En Dokploy:** cada aplicación usa como fuente "Docker image", no "Git" ni build en el servidor. Descarga con un token de solo lectura (`read:packages`) guardado en el registro de Dokploy, nunca en el repositorio. El rollback vuelve a un digest anterior del registro.
- **Antes de publicar:** el workflow publica la imagen solo si pasan las pruebas y el escaneo de dependencias y de la imagen.
- **Por qué:**
  - Las tiendas reciben una imagen ya probada. Así se evita que el mini PC de la tienda y el VPS gasten CPU y memoria en compilar.
  - El modo Stack de Dokploy no construye.
  - Lo que se probó en staging es exactamente lo que corre en producción.

### Sesiones y caché: MongoDB en el VPS (reemplaza a Redis)
Por decisión del negocio del 3 de diciembre de 2026, **MongoDB alojado en el VPS reemplaza a Redis** en todos sus usos. PostgreSQL sigue siendo la única base de los datos de negocio (ADR-009); MongoDB no guarda datos de negocio ni personales más allá de la sesión.
- **Qué guarda:**
  - Las sesiones del BFF web, con Spring Session sobre la extensión `mongodb/mongo-spring-session`, mantenida por MongoDB.
  - La caché del `AuthorizationContext` (`docs/02` §3.2).
  - Los contadores del límite de peticiones si se hacen en la aplicación.
- **Vida máxima de 60 s de la caché** (RF-SEC-17, RNF-22): un índice TTL no basta, porque borra con hasta 60 s o más de retraso. Cada documento lleva `expiresAt` y la versión del perfil, y la aplicación descarta al leer lo vencido o de otra versión. `ProfileChanged` y `UserProfilesChanged` borran el documento al instante. El índice TTL solo limpia.
- **Despliegue:** contenedor MongoDB gestionado por Dokploy en el VPS de producción y otro en staging. Escucha solo en la red interna de Docker, sin puerto publicado. Tiene autenticación SCRAM, un usuario por aplicación con el mínimo privilegio y TLS cuando cruce nodos. Los respaldos programados de Dokploy van a S3.
- **Alta disponibilidad:**
  - Fase 1: una sola instancia.
  - Antes del Sprint 33, con el segundo nodo: replica set de 3 miembros, como recomienda MongoDB, con keyfile entre miembros. Si solo hay dos nodos con datos, se agrega un único árbitro en el panel de Dokploy.
  - Mientras haya una sola instancia, su caída cierra las sesiones web: los usuarios vuelven a iniciar sesión y la caché se reconstruye desde PostgreSQL. La app Android no usa MongoDB.
- **Desarrollo:** el docker-compose local incluye MongoDB en lugar de Redis (`docs/03` §7, S1 d4–7).
- **Nodo local de tienda:** no lleva MongoDB. Es una sola instancia y guarda su sesión y su caché en su PostgreSQL local.

### Tienda (nodo local)
- **Equipo:** un mini PC Linux (Ubuntu LTS) dedicado como "servidor de tienda", con UPS y disco cifrado (LUKS). La PC de oficina y cualquier equipo de la LAN usan el ERP por navegador contra ese nodo. Dokploy no figura como compatible con Windows, así que usar la PC de oficina como servidor exigiría instalarle Linux; queda como alternativa si el negocio no quiere un equipo extra.
- **Software:**
  - El ERP web (estáticos Angular).
  - El mismo backend en un modo "sucursal" que solo habilita los casos de uso marcados como "disponibles sin conexión".
  - Un PostgreSQL local con los datos de esa sucursal.
  - Una cola de operaciones pendientes.
  Se despliega desde Dokploy como servidor remoto; no se une al clúster Swarm, porque la conexión intermitente lo marcaría caído.
- **Datos:**
  - El nodo recibe por el pull incremental (`/sync/changes`, `scope=branch`) los mismos datos de la sucursal que la app.
  - Cada escritura local se guarda como operación con clave de idempotencia y se sube por `/sync/operations`, firmada con la clave del propio nodo, que se registra como dispositivo.
  - La nube sigue siendo la fuente de verdad, revalida todo y manda los conflictos a la bandeja (RF-OFF-07).
  - Nunca se replican al nodo remuneraciones (RNF-20) ni datos de otras sucursales.
- **Uso:** los usuarios de la tienda trabajan siempre contra el nodo local (primero local), así el comportamiento no cambia al caer internet. Los usuarios centrales (Contador, RR. HH., Gerente) usan la nube. Siguen requiriendo servidor: anulaciones, cambios de precio, alta de usuarios, reportes consolidados y asistente IA (`docs/02` §4.2).
- **Tablets:** sincronizan con la nube como hoy. Si la nube no responde y el nodo sí, lo usan como relevo, que reenvía después sin duplicar gracias a la idempotencia, y como árbitro de unidades serializadas dentro de la tienda (`docs/02` §4.3).
- **Sesión sin conexión en la web:** se mantiene la sesión abierta mientras hubo conexión. Para entrar sin internet, cada usuario desbloquea con su PIN contra un hash Argon2id cifrado en el nodo, con un máximo de 12 h (RNF-09, RF-OFF-08). Lo diseña y revisa `security-reviewer` antes de implementar.
- **Versiones:** el protocolo de sincronización lleva versión y la nube acepta la versión actual y la anterior (N-1), porque una tienda sin internet no recibe el despliegue a tiempo.

## Consecuencias
- **Más fácil:**
  - Seguir operando la tienda (web y POS) sin internet.
  - Desplegar sin cortar el servicio, con rollback por health check.
  - Repartir la carga entre réplicas.
  - Gestionar despliegues, respaldos y avisos desde un solo panel.
  - Bajar el riesgo de doble venta dentro de la tienda.
- **Más difícil:**
  - Mantener un nodo por tienda: hardware, actualizaciones y cifrado.
  - Diseñar qué casos de uso del ERP web corren sin conexión y sus conflictos.
  - Convivir con versiones distintas entre la nube y las tiendas.
  - Hacer el backend sin estado y con bloqueo distribuido.
  - Operar un segundo motor de base de datos (MongoDB) junto a PostgreSQL: respaldos, actualizaciones, usuarios y, más adelante, su replica set.
  - Sostener las sesiones con una extensión de la comunidad (`mongo-spring-session`) en lugar de un módulo propio de Spring Session; hay que confirmar en el Sprint 2 que es compatible con la versión de Spring Boot elegida.
- **Requisitos y documentos que cambian** (primero la especificación, después el código; constitución I):
  - `docs/01`: nuevo RF-OFF-11, ERP web de la tienda sin internet, a levantar con `analista-requisitos`; supuesto §2.2 "Backend centralizado en la nube".
  - `docs/02`: §1, §4.1–4.3 y §11.
  - ADR-005: el nodo local es un dispositivo más.
  - `uml/03-despliegue.puml`: la propuesta está en `uml/14-despliegue-hibrido.puml` y reemplaza al 03 si se acepta.
  - El calendario: el nodo local depende de la cola y el pull del Sprint 12.
- **Vigilar:**
  - Qué funciones de Dokploy caen bajo la licencia DSAL: antes de aceptar, revisar la carpeta `/proprietary` y no depender de ellas sin acuerdo comercial.
  - Que el despliegue por SSH llegue a tiendas detrás de NAT por la red privada: no está documentado; probar en el piloto.
  - Espacio y salud del disco del nodo, y la antigüedad de su última sincronización (alerta si pasan más de 2 h con conexión).
  - Que el nodo no guarde más datos personales que los de su sucursal.
  - Que MongoDB nunca quede expuesto fuera de la red interna y que nadie guarde en él datos de negocio.
  - Que ninguna regla dependa del índice TTL para la vida máxima de 60 s.
- **Plan de prueba:**
  - Un piloto en una sucursal antes de extenderlo.
  - Simulacro de corte de internet de 8 h (web y POS) y de caída de un nodo de producción.
  - Prueba de carga con 2 réplicas (RNF-01).
- **Revisar:** al cierre del Sprint 2 (Dokploy, Traefik y réplicas), del Sprint 12 (nodo local con la contingencia) y antes del Sprint 33 (segundo nodo y base con alta disponibilidad).

## Preguntas abiertas
1. ¿Qué funciones del ERP web deben funcionar sin internet en la tienda (recepciones, transferencias, conteos, órdenes de servicio, caja, consultas)? Las define el negocio con `analista-requisitos`.
2. ¿Mini PC dedicado por tienda o la PC de oficina con Linux?
3. ¿Presupuesto mensual para base gestionada con alta disponibilidad y un segundo nodo? Hay que cotizar con el proveedor del VPS.
4. ¿Se usará alguna función de Dokploy bajo la licencia DSAL o Dokploy Cloud?
