# ADR-016 Módulo `marketing`: campañas y leads por canal con bots de IA, adelantado a la Fase 1 en un stream paralelo

| Campo | Valor |
|---|---|
| Estado | Propuesta (gerencia, `arquitecto` y `security-reviewer`) |
| Fecha | 2026-12-04 |
| Requisitos | RF-MKT-01..17, CU-20..22, RN-29..35, RNF-25..27 |
| Relacionados | ADR-001 (monolito modular), ADR-009 (esquema por módulo), ADR-014 (perfiles), ADR-006 (LLM como respaldo, fase 2) |

## Contexto
El negocio pide que el seguimiento de leads de campañas, captados por canales digitales y atendidos por bots de IA, sea **prioridad desde los primeros sprints**. Hasta ahora marketing estaba en la Fase 4 (Sprints 28–33, 2028) y el calendario de la Fase 1 (Sprints 1–14) está lleno con el camino crítico del POS.

Canales del MVP: **WhatsApp Business**, **Facebook Messenger e Instagram Direct** (más formularios Meta Lead Ads) y **TikTok** (formularios de Lead Generation y, si la API está disponible en Perú, mensajes directos). El canal **web** y la **tienda física** quedan como proyección documentada (`docs/02` §13.7).

Autonomía de los bots decidida por el negocio: **califican y derivan**. Responden preguntas de catálogo, precios de lista, stock, horarios y políticas con datos del ERP, califican al lead y lo derivan a un vendedor. Nunca ofrecen descuentos, confirman reservas, cierran ventas ni toman pagos.

Restricciones:
- Las apps de Meta y TikTok exigen verificación del negocio y revisión de permisos, que toma de 2 a 6 semanas. Hay que empezar el trámite en el Sprint 1, no en el 15 como decía el calendario anterior.
- Ley 29733: aviso de privacidad, finalidad y consentimiento para seguimiento comercial. El cliente debe saber que habla con un asistente automático.
- Antes del go-live (Sprint 14) el ERP no tiene datos reales de catálogo ni de stock en producción.
- El equipo es pequeño. El stream nuevo no puede quitar capacidad a los streams B, C y D del camino crítico.

Si no se decide, el negocio contratará un chatbot externo sin conexión con el ERP. Los leads quedarán fuera del sistema y no se podrá medir qué campaña generó qué venta.

## Opciones
| Opción | A favor | En contra | Costo / riesgo |
|---|---|---|---|
| SaaS de chatbot y CRM conversacional (bandeja multicanal comercial) conectado al ERP por webhook | Salida en días; bandeja multicanal ya hecha | Pago por usuario y por conversación; los leads y las conversaciones viven fuera del ERP; el bot no consulta catálogo ni stock reales sin integración a medida; atribución a ventas manual | Dependencia del proveedor; datos personales con un tercero más (Ley 29733) |
| Microservicio de marketing separado del monolito | Despliegue y escala independientes | Contradice ADR-001; duplica seguridad, auditoría y permisos; más infraestructura para un equipo pequeño | Más operación y más superficie de ataque |
| **Módulo `marketing` en el monolito, con adaptadores oficiales por canal y LLM detrás de un puerto** | Mismos permisos (ADR-014), auditoría y eventos que el resto; el bot consulta el catálogo, los precios y el stock por la API pública de cada módulo; la atribución a ventas sale del evento `SaleConfirmed`; al cambiar el proveedor de LLM solo cambia el adaptador | Hay que construir la bandeja, los adaptadores y la evaluación del bot; dependemos de la revisión de las apps de Meta y TikTok | Respuestas incorrectas del LLM (mitigado: datos solo desde herramientas del ERP, evaluación con 200 conversaciones, derivación por baja confianza) |

## Decisión
Se elige el **módulo `marketing` dentro del monolito** (Spring Modulith, hexagonal, esquema `marketing` en PostgreSQL), construido por un **stream paralelo H "Marketing y leads"** con capacidad propia desde el Sprint 1:

1. **Entrada por webhooks oficiales** (WhatsApp Cloud API, Messenger/Instagram por la Graph API de Meta, Meta Lead Ads, TikTok Lead Generation) en el adaptador `channels.webhooks`. Ese adaptador valida la firma (`X-Hub-Signature-256` de Meta, firma de TikTok), responde en ≤ 2 s y encola el procesamiento. Es idempotente por id de mensaje del proveedor.
2. **Respuesta por un puerto de salida** `ConversationGateway` con un adaptador por canal dentro de `marketing/infrastructure/messaging`. `notifications` sigue a cargo solo de los avisos transaccionales (comprobantes, garantías).
3. **Bot de IA detrás del puerto** `LeadAssistant`. El adaptador llama al proveedor de LLM con **herramientas de solo lectura** sobre la API pública de `catalog`, `pricing` e `inventory` y con la configuración del bot, que es versionada. Todo dato de precio, stock o política sale de una herramienta, nunca del modelo. Proveedor recomendado: Claude (API de Anthropic), con un modelo rápido para clasificar y otro mayor para conversar. Se confirma en el Sprint 1 junto con el presupuesto mensual. En la Fase 2 el puerto pasa al módulo `ai` sin cambiar `marketing`.
4. **Salvaguardas en el caso de uso, no en el prompt** (RN-30..32): un filtro de salida rechaza respuestas con descuentos, montos que no vengan de una herramienta o pedidos de datos de pago. Hay derivación obligatoria por pedido del cliente, baja confianza, reclamo o lead caliente. El bot calla cuando un vendedor toma la conversación.
5. **Atribución por eventos:** `marketing` escucha `SaleConfirmed`, y `sales` no sabe nada de leads. La venta se vincula al lead de forma explícita (el vendedor lo elige en el POS) o por coincidencia de teléfono o documento del cliente dentro de la ventana de atribución (RN-34). La atribución de marketing no cambia la comisión (RN-21).
6. **Permisos del catálogo de `marketing`** (ADR-014): `campaign:*`, `lead:view`, `lead:view:self`, `lead:attend`, `lead:assign`, `lead:export` (sensible), `bot_config:edit` (sensible), `marketing_report:read`. Se agrega la plantilla de perfil MARKETING.
7. **Datos antes del go-live:** la importación del catálogo y de las listas de precios desde el sistema actual se adelanta al Sprint 5 para que el bot responda con datos reales. Hasta que el inventario esté en producción (piloto H2, Sprint 8), el bot no informa stock: deriva la consulta.
8. **Prioridad sin romper el camino crítico:** el stream H tiene su propia capacidad (una persona más los agentes `backend-implementer` y `angular-implementer`). Solo consume las API públicas que entregan los otros streams y no les pide trabajo, salvo la pantalla "Mis leads" y el vínculo en el POS (Sprint 9, con el stream D).

## Consecuencias
- Más fácil: medir costo por lead y por venta por canal y campaña; reutilizar los permisos, la auditoría y la observabilidad; que el bot use los datos del ERP; reutilizar las cuentas conectadas para la publicación de contenido de la Fase 4.
- Más difícil: operar las apps de Meta y TikTok (tokens de sistema, renovación, cambios de versión de la Graph API); evaluar y vigilar la calidad del bot; mantener la producción del módulo antes del go-live del ERP (el stream A debe habilitar producción para `marketing` antes del Sprint 6).
- Vigilar: el costo mensual del LLM y de las plantillas de WhatsApp (alerta al 80 % del presupuesto; al 100 % el bot pasa a respuestas fijas y deriva); el tiempo de primera respuesta humana; el porcentaje de derivaciones; las quejas por spam; el cumplimiento de la ventana de 24 h de WhatsApp.
- Riesgos: rechazo o demora en la revisión de las apps (mitigación: trámite en el Sprint 1, WhatsApp primero y TikTok al final); que la API de mensajería de TikTok no esté disponible en Perú (mitigación: solo formularios de Lead Generation); alucinaciones (mitigación: herramientas, filtro de salida, evaluación y derivación).
- Revisar al cierre del Sprint 6 (piloto H-M1) y del Sprint 12 (H-M2), y antes de la Fase 2, cuando el puerto `LeadAssistant` pasa al módulo `ai`.
