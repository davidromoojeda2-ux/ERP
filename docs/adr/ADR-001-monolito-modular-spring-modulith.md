# ADR-001 Monolito modular con Spring Modulith y arquitectura hexagonal por módulo

| Campo | Valor |
|---|---|
| Estado | Aceptada (decisión fijada por el negocio, `docs/01` §1.3) |
| Fecha | 2026-12-04 (se registra por escrito; la decisión figura en `docs/02` §12 desde la v1.0) |
| Requisitos | RNF-04, RNF-06, RNF-15, RNF-17, RNF-24; `docs/02` §1.1, §2.1, §2.2 |
| Relacionados | ADR-009 (esquema por módulo), ADR-014 (perfiles en `identity`), ADR-015 (2 réplicas tras Traefik), ADR-016 (`marketing` como módulo) |

## Contexto
TechStore necesita un solo backend con todas las reglas de negocio. La web y la app son solo clientes, y la app replica lo justo para operar sin conexión (`docs/02` §1.1). El dominio tiene unos veinte módulos con reglas que se cruzan: una venta confirmada mueve inventario, crea garantías, emite el comprobante, devenga comisiones y atribuye leads. Restricciones:
- Equipo pequeño con un solo perfil DevOps compartido (ADR-015) y desarrollo con agentes que trabajan en paralelo, cada uno en su conjunto de archivos.
- Escala modesta: 10 sucursales, 50 dispositivos y 200 000 unidades serializadas sin cambiar la arquitectura (RNF-17).
- Cero ventas duplicadas por reintentos y consistencia fuerte al vender unidades serializadas (RNF-06, RN-01).

Si no se decide, cada historia elige su propio estilo de dependencias y el código se convierte en un monolito sin límites, difícil de dividir y de probar.

## Opciones
| Opción | A favor | En contra | Costo / riesgo |
|---|---|---|---|
| Monolito en capas tradicional (controladores, servicios, repositorios compartidos) | Lo más simple de empezar | Sin límites entre dominios: cualquier servicio llama a cualquier repositorio; el acoplamiento crece con cada sprint | Alto a mediano plazo: refactor caro y agentes pisándose |
| Microservicios por dominio | Despliegue y escala independientes | Transacciones distribuidas (sagas) para la venta; red, seguridad, auditoría y observabilidad repetidas por servicio; mucha infraestructura | Inviable para el equipo y el presupuesto de la Fase 1 |
| **Monolito modular con Spring Modulith y hexagonal por módulo** | Un despliegue y una base de datos; transacciones locales donde hacen falta; límites verificados en CI (`ApplicationModules.verify()`); eventos con registro persistente (outbox) incluido; pruebas por módulo (`@ApplicationModuleTest`); documentación de módulos generada | Hay que disciplinar las dependencias (solo API pública o eventos); un módulo no escala por separado | Bajo; si un módulo necesitara salir a un servicio aparte, ya tiene API y eventos definidos |

## Decisión
Se adopta un **monolito modular con Spring Boot y Spring Modulith**, con **arquitectura hexagonal dentro de cada módulo** (`api/`, `domain/`, `application/port/`, `infrastructure/`, `docs/02` §2.2):
- Un módulo usa solo la API pública (`api` / `@NamedInterface`) de otro o reacciona a sus eventos. `channels` depende de los módulos y ningún módulo depende de `channels`.
- El dominio no depende de Spring ni de JPA. Los adaptadores de persistencia y web viven en `infrastructure/`.
- Los eventos de dominio se publican con Spring Modulith Events, cuyo registro persistente actúa como outbox transaccional y reintenta a los consumidores que fallan.
- La lista de módulos que manda es `docs/02` §2.1. Un módulo nuevo se crea con `/nuevo-modulo`.

**Precisiones del 2026-12-08** (detalle en `docs/02` §2.1, §2.2 y §11.1):
1. **Sin ciclos.** Escuchar un evento también es depender del módulo que lo publica. Los módulos siguen un orden único: hacia abajo se llama a la API pública, hacia arriba se publica un evento y, si hace falta un dato de arriba, se invierte la dependencia con una interfaz en la `api` propia. Se descartó mover los eventos a `shared`: oculta el ciclo a `verify()`, pero no lo quita.
2. **Stock en la misma transacción.** `sales`, `purchasing` y `service` llaman a `InventoryApi`; `inventory` no escucha sus eventos. Evita descontar dos veces una unidad (RN-01).
3. **Controladores en su módulo.** `channels` queda con sesión, seguridad y webhooks, y solo usa la `api` de los módulos.
4. **Spring en `application`, con límite:** transacción, permiso, publicación de eventos y validación de comandos. Nunca JPA ni HTTP.
5. **Capas verificadas.** ArchUnit comprueba las capas internas desde el esqueleto (H1), no solo los límites entre módulos.

## Consecuencias
- Más fácil: transacciones locales en la venta; un solo pipeline y una sola imagen (ADR-015); pruebas de integración por módulo; agentes trabajando en módulos distintos sin pisarse.
- Más difícil: no hay escala independiente por módulo; los jobs (garantías, outbox, OSE) necesitan un bloqueo distribuido porque corren 2 réplicas; hay que vigilar que la API pública de cada módulo no crezca sin control.
- Vigilar: `ApplicationModules.verify()` y ArchUnit como puerta obligatoria del CI; ciclos entre módulos; eventos sin consumidor o con consumidores que fallan en bucle.
- Revisar si un módulo necesita escalar aparte (candidato natural: `marketing` por el volumen de webhooks) o antes de la Fase 3 (e-commerce).
