# Documentación — Plataforma TechStore

| # | Entregable | Archivo |
|---|---|---|
| 1 | Especificación técnica (requisitos funcionales y no funcionales, casos de uso, reglas de negocio, calendario y prioridades de sprints) | [01-especificacion-tecnica.md](01-especificacion-tecnica.md) |
| 2 | Diseño del sistema (arquitectura, seguridad, resiliencia offline, garantías, remuneraciones, voz, app Kotlin, web Angular) | [02-diseno-sistema.md](02-diseno-sistema.md) |
| 3 | Plan de orquestación para acelerar la construcción | [03-plan-orquestacion.md](03-plan-orquestacion.md) |
| 4 | Diagramas UML (PlantUML) | [uml/](uml/) |
| 5 | Prototipos visuales v2 | Figma: [TechStore – Prototipos Fase 1](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4); fuente HTML/CSS en [../prototipos-v2/](../prototipos-v2/) |
| 6 | Dirección visual v2 (skill frontend-design) | [04-direccion-visual-v2.md](04-direccion-visual-v2.md) |
| 7 | Registros de decisión (ADR-013 Spec Kit, ADR-014 perfiles, ADR-015 despliegue en la nube, ADR-016 marketing, leads con bots de IA, separaciones y remarketing; los ADR 001–012 figuran en §12 del diseño) | [adr/](adr/) |
| 8 | Especificaciones por historia (Spec Kit) y constitución | [../specs/](../specs/), [../.specify/memory/constitution.md](../.specify/memory/constitution.md) |
| 9 | Índice de la especificación (generado: mapa de secciones e IDs con su línea, para leer por partes) | [indice-spec.md](indice-spec.md), se genera con `python tools/docs/generar_indice.py` |
| 10 | Levantamiento de requisitos (planes, cuestionarios, hallazgos y actas de `/levantar-requisitos`) | [levantamiento/](levantamiento/) |
| — | Análisis del plan v1.1 (antecedente) | [analisis-mejoras-plan-v1.1.md](analisis-mejoras-plan-v1.1.md) |

## Diagramas UML

| Archivo | Tipo | Contenido |
|---|---|---|
| `01-casos-de-uso.puml` | Casos de uso | Actores y casos de uso de la Fase 1 |
| `02-componentes.puml` | Componentes | Módulos Spring Modulith, canales, eventos, infraestructura |
| `03-despliegue.puml` | Despliegue | Antecedente, reemplazado por `14-despliegue-nube.puml` (ADR-015): sucursal, VPS único con Nginx, backups |
| `04-clases-dominio.puml` | Clases | Modelo de dominio: catálogo, inventario, ventas, garantías, servicio, identidad (perfiles, permisos, verificación del vendedor), remuneraciones |
| `05-secuencia-venta-pos.puml` | Secuencia | Venta con IMEI en línea, autenticación del vendedor, comisión ganada, garantía y comprobante |
| `06-secuencia-sincronizacion-offline.puml` | Secuencia | Venta en contingencia con PIN del vendedor verificado localmente y sincronización idempotente |
| `07-secuencia-comando-voz.puml` | Secuencia | Comando de voz en el POS |
| `08-estado-garantia.puml` | Estados | Ciclo de vida y plazos de la garantía |
| `09-estado-orden-servicio.puml` | Estados | Orden de servicio técnico |
| `10-estado-venta-comprobante.puml` | Estados | Venta y comprobante electrónico |
| `11-actividad-contingencia.puml` | Actividad | Plan de resiliencia ante caída de internet |
| `12-secuencia-autenticacion.puml` | Secuencia | Autenticación (BFF web, AppAuth móvil) y autorización |
| `13-actividad-liquidacion.puml` | Actividad | Comisiones por venta y liquidación del periodo (sueldo fijo, por porcentaje o mixto) |
| `14-despliegue-nube.puml` | Despliegue | Vigente (ADR-015): Dokploy con panel, staging y observabilidad en un VPS, Traefik con réplicas, segundo servidor con la réplica de PostgreSQL desde el Sprint 14 y MongoDB para sesiones y caché; la tienda sin servidor local (nodo local diferido) |
| `15-secuencia-lead-bot.puml` | Secuencia | Lead por WhatsApp atendido por el bot de IA, derivado a un vendedor y atribuido a una venta (stream H) |
| `16-estado-lead.puml` | Estados | Ciclo de vida del lead (RN-35) |
| `17-estado-separacion.puml` | Estados | Separación con adelanto: pago, confirmación, vencimiento y paso a venta (CU-23) |
| `18-secuencia-stock-bajo.puml` | Secuencia | Stock mínimo, aviso de stock bajo una vez por caída, resumen diario y sugerencias de mínimo, reposición y descarte (CU-25) |

**SVG generados:** [uml/svg/](uml/svg/) (se abren en el navegador). Para regenerarlos tras editar un `.puml` (PlantUML 1.2026.10 en `tools/plantuml/`, motor de diseño Smetana, no requiere Graphviz):

```powershell
java -jar tools/plantuml/plantuml.jar -charset UTF-8 -Playout=smetana -tsvg -o svg docs/uml/*.puml
```

El `plantuml.jar` (27 MB) no se versiona: descárgalo de las [versiones de PlantUML](https://github.com/plantuml/plantuml/releases) y guárdalo en `tools/plantuml/`.

También se pueden previsualizar con la extensión *PlantUML* de VS Code o IntelliJ.

## Prototipos en Figma

### v2 (vigente)
Concepto «etiqueta técnica»: máscara verde de circuito, etiqueta amarilla solo para lo que requiere atención, Barlow / Barlow Semi Condensed y una regla de garantía de 12 meses con aguja en «hoy». Detalle en [04-direccion-visual-v2.md](04-direccion-visual-v2.md).

- Página **v2, Diseño y prototipos**: colección de variables `TechStore v2` y componentes `Botón`, `Estado`, `Riel/Ítem`, `Campo de escaneo`.
- Pantallas (capturadas desde HTML como capas editables):

| Pantalla | Tamaño | Figma | HTML |
|---|---|---|---|
| Web, garantías | 1440 × 900 | [11-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=11-2) | `web-garantias.html` |
| Web, servicio técnico | 1440 × 900 | [12-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=12-2) | `web-servicio.html` |
| POS, venta con voz | 1280 × 800 | [13-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=13-2) | `pos-venta-voz.html` |
| POS, contingencia sin internet | 1280 × 800 | [14-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=14-2) | `pos-contingencia.html` |
| POS, ¿Quién vendió? (PIN del vendedor) | 1280 × 800 | [18-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=18-2) | `pos-quien-vendio.html` |
| App, PIN de turno | 412 × 915 | [15-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=15-2) (versión anterior, con fondo verde) | `app-pin.html`, con fondo claro por aprobar |
| App, consulta de garantía | 412 × 915 | [16-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=16-2) | `app-garantia.html` |
| App, proyecciones | 412 × 915 | [17-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=17-2) | `app-proyecciones.html` |
| App, mis comisiones | 412 × 915 | [19-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=19-2) | `app-comisiones.html` |
| Web, campañas de marketing (MKT-01): lista, formulario y detalle con enlaces | 1440 × 900 | `lista` [23-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=23-2), `lista-supervisor` [25-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=25-2), `lista-sin-resultados` [26-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=26-2), `lista-vacia` [27-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=27-2), `lista-error` [28-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=28-2), `nueva` [29-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=29-2), `nueva-errores` [31-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=31-2), `editar` [32-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=32-2), `editar-conflicto` [33-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=33-2), `detalle` [34-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=34-2), `detalle-supervisor` [35-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=35-2), `detalle-borrador` [36-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=36-2), `detalle-pausada` [37-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=37-2), `detalle-cerrada` [38-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=38-2), `detalle-avisos` [39-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=39-2), `detalle-pausar` [40-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=40-2), `detalle-cerrar` [41-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=41-2), `detalle-eliminar` [42-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=42-2) | `web-campanas.html` (18 vistas con `?vista=`, listadas al pie de la página), aprobado el 2026-12-04 |
| Web, stock mínimo, stock bajo y sin movimiento (CU-25, Sprint 6) | 1440 × 900 | `minimos` [43-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=43-2), `minimos-almacenero` [44-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=44-2), `minimos-conflicto` [45-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=45-2), `minimos-valor-invalido` [46-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=46-2), `minimos-sin-reposicion` [47-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=47-2), `minimos-dejar-de-reponer` [48-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=48-2), `minimos-error` [49-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=49-2), `stock-bajo` [50-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=50-2), `stock-bajo-comprador` [51-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=51-2), `stock-bajo-vacio` [52-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=52-2), `sin-movimiento` [53-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=53-2), `sin-movimiento-60` [54-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=54-2), `sin-movimiento-vacio` [55-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=55-2) | `web-stock-minimo.html` (13 vistas con `?vista=`, listadas al pie de la página), aprobado el 2026-12-05 |
| Web, acceso (CU-08, Sprint 3): inicio de sesión, recuperación, código del celular, sesión vencida y sin acceso | 1440 × 900 | Pendiente de aprobar | `web-acceso.html` (12 vistas con `?vista=`) |
| Web, perfiles y permisos (CU-19, Sprint 3) | 1440 × 900 | Pendiente de aprobar | `web-perfiles.html` (15 vistas con `?vista=`) |
| Web, usuarios y dispositivos (CU-08 y CU-19, Sprint 3) | 1440 × 900 | Pendiente de aprobar | `web-usuarios.html` (12 vistas con `?vista=`) |
| Web, Mi cuenta (CU-08, Sprint 3) | 1440 × 900 | Pendiente de aprobar | `web-mi-cuenta.html` (4 vistas con `?vista=`) |
| App, registro del equipo, ingreso, PIN y Mi cuenta (CU-08, Sprints 3 y 9) | 412 × 915 | Pendiente de aprobar | `app-acceso.html` (10 vistas con `?vista=`) |
| POS, autorización de supervisor (CU-09, Sprints 9 y 12) | 1280 × 800 | Pendiente de aprobar | `pos-autorizacion.html` (5 vistas con `?vista=`) |
| Web, bandeja de leads (RF-MKT-11, CU-20, CU-21 y CU-23, Sprints 3 a 11): lista, conversación, adelantos por confirmar y minutos para responder | 1440 × 900 | Pendiente de aprobar (segunda versión) | `web-leads.html` (38 vistas con `?vista=`) |
| Web, catálogo y precios (RF-CAT-01 a 12, Sprints 4 y 5): productos, precios, categorías, marcas, garantías e importación | 1440 × 900 | `lista` [72-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=72-2), `lista-sin-resultados` [74-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=74-2), `lista-vacia` [75-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=75-2), `lista-comprador` [77-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=77-2), `lista-consulta` [78-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=78-2), `desactivar` [79-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=79-2), `nuevo` [80-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=80-2), `nuevo-datos` [81-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=81-2), `nuevo-variantes` [83-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=83-2), `nuevo-precios` [84-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=84-2), `nuevo-fotos` [85-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=85-2), `nuevo-listo` [86-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=86-2), `nuevo-sin-precio` [87-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=87-2), `editar` [88-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=88-2), `editar-variantes` [89-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=89-2), `editar-errores` [90-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=90-2), `editar-precios` [91-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=91-2), `editar-ganancia` [92-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=92-2), `editar-stock` [93-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=93-2), `editar-garantia` [94-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=94-2), `editar-fotos` [95-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=95-2), `editar-cambios` [96-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=96-2), `editar-comprador` [97-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=97-2), `editar-conflicto` [98-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=98-2), `eliminar` [99-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=99-2), `precios` [100-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=100-2), `precios-ganancia` [101-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=101-2), `precios-porcentaje` [102-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=102-2), `precios-aplicado` [103-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=103-2), `precios-cambio` [104-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=104-2), `precios-sin-cambio` [105-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=105-2), `precios-lista` [106-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=106-2), `categorias` [107-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=107-2), `categoria-nueva` [108-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=108-2), `marcas` [109-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=109-2), `garantias` [110-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=110-2), `garantia-editar` [111-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=111-2), `importar` [112-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=112-2), `importar-revision` [113-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=113-2), `importar-listo` [114-2](https://www.figma.com/design/TB8X3Umzn2QqvpvvkTtDS4?node-id=114-2) | `web-catalogo.html` (46 vistas con `?vista=`; aprobadas el 2026-12-07 y sin capturar en Figma: `editar-dato-nuevo`, `lista-eliminados`, `nuevo-valor`, `categoria-dato`, `importar-comprador` e `importar-comprador-listo`) |

Para verlas o volver a capturarlas: `python -m http.server 4173 --directory prototipos-v2` y abrir `http://localhost:4173/`. Cada HTML incluye el script de captura de Figma, cuya barra permite recapturar a mano.

**Agentes y skills de desarrollo:** 13 agentes en `.claude/agents/` (analista-requisitos, arquitecto, disenador-sistema, spec-writer, contract-designer, backend-implementer, angular-implementer, android-implementer, qa-engineer, reviewer, security-reviewer, devops-agent, ux-designer) y 12 skills de proyecto en `.claude/skills/` (dominio-techstore, levantar-requisitos, revisar-consistencia, disenar-arquitectura, modelar-sistema, nuevo-modulo, nuevo-caso-uso, endpoint, pantalla-crud, feature-android, historia, adr), más las `speckit-*` de Spec Kit y las importadas `frontend-design` y `webapp-testing`. Las reglas globales están en `CLAUDE.md`; detalle en §5 del [plan de orquestación](03-plan-orquestacion.md).

**Pruebas en navegador** (Playwright para Python + Chromium, ver §5.6 del [plan de orquestación](03-plan-orquestacion.md)):

```powershell
pip install playwright
playwright install chromium
python tests/prototipos/verificar_prototipos.py
```

**Límite:** el plan Starter de Figma (asiento View) permite 20 llamadas MCP al mes; la cuota se agotó en esta iteración. Las capturas HTML a Figma no consumen cuota, pero editar el archivo con el agente sí.

### v1 (antecedente)
- Página **Sistema de diseño**: tokens de color, componentes `Button`, `Badge`, `Input`, `NavItem` (Inter).
- Página **Prototipos**: las mismas 7 pantallas con el kit genérico anterior.
