# ADR-002 Angular para la web: ERP de back-office y, en la Fase 3, tienda con SSR

| Campo | Valor |
|---|---|
| Estado | Aceptada (decisión fijada por el negocio, `docs/01` §1.3) |
| Fecha | 2026-12-04 (se registra por escrito; la decisión figura en `docs/02` §12 desde la v1.0) |
| Requisitos | RF-SEC-16, RNF-13, RNF-14, RNF-23, RNF-24; `docs/02` §9 |
| Relacionados | ADR-004 (BFF), ADR-008 (Angular Material y CDK envueltos en `ui`), ADR-014 (interfaz según permisos) |

## Contexto
El ERP web es una aplicación interna con muchas pantallas de datos: listas con filtros, formularios largos con validaciones peruanas (RUC, DNI, IMEI), matrices de permisos y paneles. En la Fase 3 se suma una tienda pública que necesita renderizado en el servidor para SEO. Restricciones:
- Una sola librería de componentes (`ui`) con los tokens v2 y cero estilos literales (RNF-23).
- Accesibilidad WCAG 2.2 AA y las últimas dos versiones de Chrome, Edge y Firefox (RNF-13, RNF-14).
- Código escrito en buena parte por agentes: conviene un framework con convenciones fuertes y poca libertad de estructura.

## Opciones
| Opción | A favor | En contra | Costo / riesgo |
|---|---|---|---|
| **Angular** | Framework completo (router, formularios reactivos tipados, inyección de dependencias, cliente HTTP, pruebas) con CLI y estructura uniforme; componentes standalone y signals; SSR propio para la tienda; workspace con librerías compartidas | Curva de aprendizaje más alta; actualizaciones mayores cada seis meses | Bajo: el negocio ya lo fijó y el equipo lo conoce |
| React con Next.js | Ecosistema enorme; SSR maduro | Hay que elegir y mantener cada pieza (estado, formularios, enrutado, DI); más variación entre pantallas escritas por agentes distintos | Mayor divergencia de estilos y patrones |
| Vue con Nuxt | Sencillo y con SSR | Ecosistema más chico para componentes empresariales de datos; menos experiencia del equipo | Medio |

## Decisión
Se usa **Angular 22 con TypeScript** para el ERP de back-office y, en la Fase 3, para la tienda con Angular SSR:
- Workspace de Angular CLI con el proyecto `erp-admin` (fase 1), `storefront` (fase 3) y las librerías compartidas `ui`, `api-client` y `auth`.
- Componentes standalone, signals y control de flujo nativo; NgRx SignalStore solo en vistas complejas.
- Patrón de pantalla contenedor + presentación; las pantallas usan `ui`, nunca el kit de componentes directo (ADR-008).
- El cliente de API se genera desde `contracts/openapi/` con OpenAPI Generator; no se escribe a mano.

**Versión (2026-12-15):** Angular 22, con soporte hasta junio de 2028. La 21, en fase LTS, lo pierde en junio de 2027, antes de la salida a producción. Se sube a otra versión mayor antes de que venza el soporte de la que se usa.

## Consecuencias
- Más fácil: pantallas CRUD uniformes con `/pantalla-crud`; compartir `ui`, `api-client` y `auth` entre el ERP y la tienda; formularios tipados con validadores comunes.
- Más difícil: seguir el ritmo de versiones mayores de Angular y de sus dependencias (kit de componentes incluido).
- Vigilar: que ninguna pantalla importe el kit directo ni defina estilos fuera de los tokens (regla de lint); el tamaño de los paquetes iniciales; la accesibilidad en el catálogo de Storybook.
- Revisar antes de la Fase 3, al diseñar `storefront`.
