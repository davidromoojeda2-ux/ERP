# ADR-018 WAF gratuito en Traefik: plugin Coraza con el OWASP Core Rule Set, primero en modo de solo detección

| Campo | Valor |
|---|---|
| Estado | Aceptada el 2026-12-05. La persona responsable del proyecto pidió un WAF gratuito y delegó la elección. El modo de bloqueo en producción se activa después de la prueba en staging descrita en "Consecuencias" |
| Fecha | 2026-12-05 |
| Requisitos | RNF-01, RNF-04, RNF-08, RNF-11; `docs/02` §3.4 |
| Relacionados | ADR-015 (Traefik en Dokploy; dejaba el WAF por elegir en el Sprint 2), ADR-016 (webhooks de Meta y TikTok expuestos a internet), ADR-004 (BFF y Keycloak) |

## Contexto
ADR-015 reemplazó Nginx por Traefik, el proxy que trae Dokploy, y dejó el filtro de ataques (WAF) por elegir en el Sprint 2: "un plugin de Traefik o el WAF del proveedor". La persona responsable pidió una opción gratuita y propuso Traefik.

Lo que se verificó el 2026-12-05:
- **Traefik Proxy es libre, pero no trae WAF.** Traefik tiene un middleware WAF propio, pero es exclusivo de Traefik Hub, su producto comercial.
- **Con Traefik Proxy, el WAF se agrega con un plugin.** El catálogo de plugins de Traefik publica el plugin Coraza (WebAssembly, v0.3.0). Coraza es un WAF de OWASP escrito en Go, compatible con las reglas de ModSecurity (SecLang). El plugin trae incluido el OWASP Core Rule Set (CRS). Coraza y el CRS son de código abierto (Apache 2.0).
- **Rendimiento:** Traefik afirma que su middleware de Hub rinde al menos 23 veces más que el plugin WebAssembly. Un usuario del foro de Traefik reportó un consumo alto de CPU y memoria con el CRS completo. Una cifra es del fabricante y la otra es un caso aislado: hay que medir con nuestro tráfico.
- **Otro camino libre: CrowdSec.** Su motor incluye un componente AppSec (reglas de parcheo virtual y genéricas, compatible con reglas de ModSecurity) y se conecta a Traefik con un plugin bouncer mantenido por la comunidad. Suma reputación de IP compartida, pero agrega un contenedor que operar en cada nodo.

Qué hay que proteger: todo el backend está en la nube (ADR-015). Quedan expuestos a internet el BFF web, la API móvil y de sincronización, el login de Keycloak y los webhooks de Meta y TikTok (ADR-016). RNF-08 pide OWASP ASVS nivel 2, y RNF-01 un p95 menor a 300 ms, que el WAF no puede romper.

## Opciones
| Opción | A favor | En contra | Costo / riesgo |
|---|---|---|---|
| **1. Plugin Coraza (WebAssembly) en Traefik Proxy con el OWASP CRS** | Libre; sin contenedores nuevos: es un middleware más del Traefik de Dokploy; reglas estándar con niveles de paranoia y exclusiones; modo de solo detección para probar sin cortar tráfico | Más lento que un WAF nativo; consumo de CPU y memoria con el CRS completo; falsos positivos en API JSON que hay que ajustar; plugin mantenido por la comunidad | Sin licencia; riesgo medio de rendimiento, acotado con la prueba en staging |
| 2. CrowdSec (motor con AppSec) y plugin bouncer de Traefik | Libre; reputación de IP compartida y bloqueo de fuerza bruta además del WAF; el análisis corre fuera del proceso de Traefik | Un contenedor más por nodo con su configuración; bouncer de la comunidad; reglas propias distintas del CRS | Sin licencia; más operación |
| 3. Middleware WAF de Traefik Hub | Nativo y más rápido; soporte del fabricante | De pago; reemplaza la distribución de Traefik que trae Dokploy | Costo de licencia |
| 4. WAF en la nube por delante (proxy tipo Cloudflare, plan gratuito) | Nada que operar; filtra el tráfico antes de llegar al VPS | El TLS termina en un tercero, que vería en claro datos personales, el PIN de los vendedores y las sesiones (RNF-08, Ley 29733); menos reglas y control en el plan gratuito | Sin costo; riesgo alto de privacidad |
| 5. Sin WAF: solo rate limit, cabeceras y validación en la aplicación | Nada que agregar | Incumple lo previsto en `docs/02` §3.4 y ADR-015; webhooks y BFF sin filtro previo | Riesgo medio de seguridad |

## Decisión
Se elige la **opción 1**. La opción 2 queda como plan B si la prueba de rendimiento falla.

- **Instalación.** El plugin Coraza del catálogo de Traefik se declara en la configuración estática de Traefik que administra Dokploy, con la **versión fijada**. La configuración vive versionada en `infra/` y no se edita a mano en el panel.
- **Dónde se aplica.** El middleware `waf` va en todos los routers públicos: BFF web, API móvil y de sincronización, login de Keycloak y webhooks. Orden: límite de peticiones, luego WAF, luego el servicio, para descartar las ráfagas antes de inspeccionarlas. Los chequeos de salud internos (`/health`) no pasan por el WAF.
- **Reglas.**
  - CRS con nivel de paranoia 1 al inicio.
  - Exclusiones por ruta y por regla, versionadas junto a la configuración y con el motivo de cada una.
  - Límite al cuerpo inspeccionado. Las rutas de carga de archivos (por ejemplo, la importación del catálogo) quedan fuera de la inspección del cuerpo y validan el archivo en la aplicación.
- **Modo.**
  - Solo detección (`DetectionOnly`) en staging desde el Sprint 2. Cada detección se registra en Loki con la ruta y la regla, con un panel en Grafana.
  - Bloqueo (`SecRuleEngine On`) en producción después de la prueba, y siempre antes de exponer el primer webhook público en producción, que según ADR-016 es antes del Sprint 6.
- **Defensa en capas.** El WAF no reemplaza la validación en la aplicación, la firma de los webhooks, los permisos (ADR-014), el límite de peticiones ni las cabeceras de seguridad.

## Consecuencias
- **Más fácil:**
  - Un WAF sin costo y sin servicios nuevos.
  - Reglas estándar y conocidas (CRS).
  - Todo se configura en el mismo Traefik de Dokploy.
- **Más difícil:**
  - Ajustar los falsos positivos: el JSON de la sincronización y los textos libres de los clientes que llegan en los webhooks pueden disparar reglas.
  - Traefik consume más CPU y memoria.
- **Prueba en staging (Sprint 2, junto con la prueba de carga):**
  - Medir la latencia que agrega el WAF y el consumo de Traefik con el CRS activo.
  - Criterio: RNF-01 se sigue cumpliendo, el WAF agrega como máximo 20 ms al p95 y Traefik no se reinicia por memoria.
  - Pasar las pruebas E2E (Playwright) y una sincronización de 500 operaciones (RNF-05) sin falsos positivos que bloqueen.
  - Si no cumple: primero se reduce el CRS a los grupos de reglas de mayor riesgo (inyección SQL, XSS, ejecución remota). Si aun así no cumple, se pasa al plan B (CrowdSec).
- **Vigilar:**
  - Las versiones del plugin y del CRS: se revisan en cada sprint de plataforma.
  - Detecciones y bloqueos por ruta, y el consumo de Traefik.
  - Que con el segundo nodo de producción (antes del Sprint 14) cada nodo cargue la misma configuración del WAF.
- **Revisar** al cierre del Sprint 2, con el resultado de la prueba, y antes del segundo nodo de producción.

## Fuentes (consultadas el 2026-12-05)
- Middleware WAF de Traefik, exclusivo de Traefik Hub y comparado con el plugin: doc.traefik.io/traefik/v3.8/reference/routing-configuration/http/middlewares/waf/
- Plugin Coraza en el catálogo de Traefik: plugins.traefik.io/plugins/65f2aea146079255c9ffd1ec/coraza-waf y github.com/jcchavezs/coraza-http-wasm-traefik
- Configuración del plugin y del CRS: traefik.io/blog/traefik-3-deep-dive-into-wasm-support-with-coraza-waf-plugin
- Consumo con el CRS completo: community.traefik.io/t/traefik-v3-coraza-waf-high-resource-usage/22814
- CrowdSec AppSec con Traefik: docs.crowdsec.net/docs/appsec/quickstart/traefik
