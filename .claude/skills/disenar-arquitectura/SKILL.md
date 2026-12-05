---
name: disenar-arquitectura
description: Diseña o revisa la arquitectura de un proyecto, fase o módulo grande de TechStore con método - impulsores (requisitos clave, restricciones, escenarios de atributos de calidad), diseño guiado por atributos (ADD), vistas C4 y de despliegue, tácticas, riesgos con una evaluación tipo ATAM ligera, funciones de aptitud (fitness functions) y ADR. Úsala al iniciar una fase o proyecto (por ejemplo el e-commerce de la Fase 2), al agregar un canal, integración o módulo transversal, o cuando un atributo de calidad (offline, seguridad, rendimiento, costo) esté en riesgo.
argument-hint: <proyecto, fase o tema>
---

# /disenar-arquitectura

Argumento: proyecto, fase o tema (`$ARGUMENTS`). Resultado en `docs/02-diseno-sistema.md` (o un documento de arquitectura de la fase enlazado desde él), `docs/adr/` y `docs/uml/`.

## 1. Impulsores de arquitectura
- **Requisitos funcionales clave:** los CU que más pesan en la forma (no todos).
- **Restricciones:** presupuesto y VPS, equipo pequeño, normativa SUNAT y Ley 29733, conexiones inestables, tecnologías ya decididas (ADR vigentes).
- **Escenarios de atributos de calidad**, uno por fila y medibles:

| ID | Atributo | Fuente | Estímulo | Entorno | Respuesta | Medida | RNF |
|---|---|---|---|---|---|---|---|
| QA-1 | Disponibilidad offline | Cajero | Se cae internet | Hora punta | El POS sigue vendiendo con comprobante | 72 h sin conexión, 0 ventas perdidas | RNF-… |

Prioriza los escenarios por valor para el negocio y dificultad técnica (alta/alta primero).

## 2. Diseño guiado por atributos (ADD)
Por iteración, empezando por los escenarios prioritarios:
1. Elige el elemento a descomponer (sistema, contenedor o módulo).
2. Elige conceptos de diseño: estilos (monolito modular, hexagonal, eventos con outbox, BFF, offline-first), tácticas (caché, cola, reintento idempotente, circuit breaker, cifrado, firma) y tecnologías ya probadas en el proyecto antes que nuevas.
3. Instancia elementos, asigna responsabilidades y define interfaces (API pública o eventos, nunca tablas ajenas).
4. Registra cada decisión relevante en un ADR (skill `adr`) con al menos dos opciones comparadas.
5. Revisa qué escenarios quedaron cubiertos y cuáles siguen abiertos.

## 3. Vistas
- **C4:** contexto (nivel 1) y contenedores (nivel 2) los dibuja el `arquitecto`; componentes (nivel 3) en `uml/02-componentes.puml`; el detalle (clases, datos, secuencias) lo modela `disenador-sistema` con `/modelar-sistema`.
- **Despliegue:** `uml/14-despliegue-nube.puml` (sucursal, Dokploy, nodos de producción, registro de imágenes, backups, terceros; ADR-015). `uml/03-despliegue.puml` es antecedente.
- **Dinámica:** al menos una secuencia por escenario de calidad crítico (corte de internet, OSE caída, revocación de dispositivo).
- Cada vista en PlantUML con su SVG regenerado y enlazada desde el documento.

## 4. Evaluación (ATAM ligera)
| Escenario | Decisiones que lo cubren | Punto sensible | Compromiso (trade-off) | Riesgo | No riesgo |
|---|---|---|---|---|---|

Los riesgos pasan a la tabla de riesgos de `docs/03` o al ADR con su mitigación y responsable (cargo).

## 5. Funciones de aptitud
Convierte las reglas en pruebas automáticas que el CI ejecuta:
- Límites de módulo: `ApplicationModules.verify()`; ArchUnit para "el dominio no depende de Spring/JPA" y "todo puerto de entrada declara su permiso".
- Contratos: pruebas de contrato contra `contracts/`.
- Rendimiento y offline: umbrales de los RNF en pruebas de carga y de corte de red.
- Seguridad: análisis de dependencias, ZAP en staging.

## 6. Entrega
- Documento de arquitectura actualizado con impulsores, decisiones, vistas, riesgos y funciones de aptitud; ADR nuevos con estado "Propuesta" hasta que una persona los acepte.
- Trabajo dividido para los demás: `disenador-sistema` (modelos detallados), `contract-designer` (contratos), `devops-agent` (infraestructura), `spec-writer` (historias).
- `/revisar-consistencia` sobre lo tocado, commits atómicos `docs(arch): ...` o `docs(adr): ...` y aviso a `#techstore-avisos`.
