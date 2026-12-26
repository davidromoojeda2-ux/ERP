# Venta por paquetes: viabilidad y plan por fases

| Campo | Valor |
|---|---|
| Estado | **Aprobado** el 2026-12-23 por la persona responsable del proyecto. Los plazos por falta de pago y la licencia de MongoDB esperan a un abogado; las preguntas 1, 3, 4, 5 y 6 de §6 siguen abiertas |
| Fecha | 2026-12-23 |
| Decisión técnica | [ADR-028](../../adr/ADR-028-licencias-por-paquete.md) |

**Objetivo:** vender el mismo software a varios clientes, cada uno con su instalación, y encender o apagar paquetes según lo que paga.

**No incluye:** un sistema compartido entre clientes, cobro automático ni programas distintos por cliente.

## 1. Viabilidad
**Es viable, y conviene empezar en el Sprint 3.** El control en los permisos es un cambio acotado; lo más costoso es operar varias instalaciones, y eso puede esperar al segundo cliente.

| Punto | Lo que hay hoy | Conclusión |
|---|---|---|
| Permisos | Cada módulo declara su menú y sus permisos; el servidor los lee en cada solicitud | A favor: hay un lugar central donde aplicar la regla |
| Web | El menú y las rutas salen de lo que responde el servidor | A favor: casi no cambia |
| Avance | 4 módulos de backend construidos; Catálogo llega en el Sprint 4 | A favor: los demás nacen con el control |
| Pantalla de perfiles | Pendiente (CU-19, T054 a T062) | A favor: puede nacer sin mostrar lo no contratado |
| Procesos automáticos | No pasan por los permisos | Requiere trabajo: Fase 2 |
| App sin internet | Puede pasar 72 h sin conexión (RNF-05) | Requiere trabajo: Fase 4 |
| Datos de una sola empresa | Sin separación entre clientes | Se resuelve con una instalación por cliente |
| Marca, certificado y WhatsApp | Pensados para TechStore | Deben ser configuración: Fase 5 |
| Servidores | En staging, base, ingreso y sesiones tienen un límite conjunto de 2 GB, sin el backend. El VPS actual tiene 7,8 GiB y es para panel y pruebas | Los clientes necesitan otros servidores |
| Costo | La alta disponibilidad de ADR-015 cuesta unos US$ 59 al mes | Hay que decidir si cada cliente la paga o si varios comparten servidores |

## 2. Paquetes
| Paquete | Módulos | Necesita |
|---|---|---|
| **Básico** (siempre) | `shared`, `identity`, `audit`, `licensing`, `catalog`, `pricing`, `customers`, `inventory`, `pos`, `sales`, `payments`, `invoicing`, `sync`, `notifications`, `channels` y los colaboradores de `workforce` | — |
| Compras | `purchasing` | Básico |
| Garantías y taller | `warranty`, `service` | Básico |
| Finanzas y remuneraciones | `finance`, `compensation` y la asistencia de `workforce` | Básico |
| Marketing | `marketing` | Básico |
| Reportes | `reports` | Básico; solo muestra datos de lo contratado |

Los módulos de las fases 2 a 4 del producto se asignan cuando se especifiquen.

### Los 4 módulos ya construidos
Van en el Básico, siempre encendidos: sin ellos nadie entra ni funciona ningún otro paquete. Se adaptan en las Fases 1 y 2.

| Módulo | Qué hace | Fase 1 | Fase 2 |
|---|---|---|---|
| `shared` | Código común: errores e identificadores | Sin cambios | Sin cambios |
| `identity` | Usuarios, sucursales, perfiles y permisos | Usuarios y Perfiles declaran el Básico; los permisos, el menú y el catálogo de perfiles respetan lo contratado | `KeycloakSyncListener` y `ExpireTemporaryPasswordsJob` declaran el Básico |
| `audit` | Registro de cambios que no se puede alterar | Registra los intentos rechazados por paquete no contratado, como los demás 403 | `IdentityEventsListener` y `AuditReviewJob` declaran el Básico. En la Fase 3 registra cada cambio de licencia |
| `channels` | Entrada de la web y la app, y errores | Responde 403 a lo no contratado | `PendingEventsJob` declara el Básico; los webhooks nuevos revisan su paquete antes de procesar |

**Tres ajustes para que el Básico funcione solo:**
1. **Entrada de mercadería.** La recepción está en `purchasing`. El Básico necesita una entrada simple con series e IMEI, sin proveedor ni orden de compra.
2. **Colaboradores.** La venta necesita al vendedor, pero su ficha se guarda desde `compensation` (CU-15). El Básico necesita crear la ficha sin sueldo.
3. **Resumen diario de stock.** `notifications` le pide sugerencias a `reports`. Sin Reportes, el resumen sale sin ellas.

### Planes comerciales
El cliente elige un plan y puede sumar paquetes sueltos como complemento.

| Paquete | Plan Básico | Plan Negocio | Plan Completo |
|---|---|---|---|
| Básico | Incluido | Incluido | Incluido |
| Compras | Complemento | Incluido | Incluido |
| Garantías y taller | Complemento | Incluido | Incluido |
| Reportes | Complemento | Incluido | Incluido |
| Finanzas y remuneraciones | Complemento | Complemento | Incluido |
| Marketing | Complemento | Complemento | Incluido |
| **Sucursales** | 1 | Hasta 3 | A medida |

- **El plan es solo comercial.** La licencia guarda los paquetes y el máximo de sucursales, no el nombre del plan. Así se cambian los planes sin tocar el programa.
- **Límite de sucursales:** cuenta las activas. Al llegar al máximo no se crea ni se reactiva otra. Si el cliente baja de plan, ninguna se cierra sola: elige cuáles cerrar.
- **Sin límite de usuarios**, para que los vendedores no compartan su PIN (RF-SEC-13).
- **Cobro:** instalación en un solo pago, mensualidad del plan, complementos por mes y consumo de WhatsApp e IA aparte, con un tope mensual incluido.
- **Lanzamiento:** primero Básico y Negocio, con el ERP 1.0 estable. Completo, cuando Marketing y Remuneraciones hayan funcionado en la primera tienda.
- **Precios:** sin definir. Faltan el costo del servidor por cliente, el del proveedor de comprobantes y las horas de soporte.

## 3. Estados de un paquete
| Estado | Qué pasa |
|---|---|
| Activo | Todo funciona |
| En gracia | Todo funciona; el Administrador ve un aviso |
| Solo lectura | Se consulta y se exporta; no se crea ni se cambia |
| Apagado | No se ve en ninguna parte, igual que lo no contratado, y el servidor lo niega. Los datos se conservan |

- Propuesta de plazos, por validar con un abogado: 15 días de gracia y 30 de solo lectura.
- **El Básico no se corta solo.** Suspenderlo lo decide una persona, para no detener ventas ni comprobantes de golpe.
- Lo hecho sin internet antes del corte se acepta al sincronizar.
- Con Garantías apagado, las garantías de cada venta se siguen registrando, para que no falte historial si se contrata después. Marketing apagado no recibe mensajes, no responde y no gasta en IA.

## 4. Fases
Las fechas son del calendario de `docs/01` §7.2. El tamaño se estima al dividir cada fase en tareas.

### Fase 0. Decidir (antes del Sprint 3)
- Aprobar ADR-028, los paquetes, los planes y los estados.
- Requisitos en `docs/01` §3.15 (RF-LIC-01 a 09) y especificación en `specs/008-rf-lic-01-paquetes`.
- **Listo cuando:** la especificación está aprobada.

### Fase 1. Controlar el acceso (Sprint 3, 01/02 a 12/02/2027)
**Desde aquí ya decides qué módulos ve cada instalación.**
- Módulo `licensing` y paquete declarado en cada módulo, empezando por los 4 ya construidos (§2).
- El servidor niega lo no contratado, también al Administrador.
- Lo no contratado no se ve en ninguna parte: menú, perfiles, avisos ni mensajes. Va antes de T059 a T062 de CU-19, para no rehacer esa pantalla.
- Los paquetes salen de la configuración de la instalación; cambiarlos pide reiniciar el servidor.
- Una configuración con un paquete desconocido impide arrancar.
- **Listo cuando:** con un módulo de prueba apagado, no sale en el menú ni en perfiles y una solicitud directa recibe 403; al encenderlo, cada perfil recupera lo que tenía. Los 4 módulos construidos siguen igual y ninguna configuración puede apagarlos.

### Fase 2. Cortar lo automático (Sprint 4, 15/02 a 26/02/2027)
- Cada listener, tarea programada y webhook declara su paquete y qué hace si está apagado: seguir registrando o detenerse.
- Una prueba de arquitectura falla si alguno no lo declara. Hoy son 5 clases.
- Coincide con la llegada de WhatsApp en el stream H.
- **Listo cuando:** con Marketing apagado, un mensaje de prueba no crea un lead ni llama a la IA.

### Fase 3. Licencia firmada (Sprint 5, antes de la primera producción del Sprint 6)
- Licencia con cliente, instalación, paquetes, máximo de sucursales, vencimientos y número de emisión, para rechazar una anterior.
- Herramienta de línea de comandos para emitirla, fuera de los servidores de clientes.
- Se carga sin reiniciar y queda en la auditoría.
- El servidor aplica el máximo de sucursales al crear o reactivar una (§2).
- Una licencia inválida se rechaza y sigue la anterior. Una instalación de producción sin licencia arranca solo con el Básico.
- **Listo cuando:** una licencia alterada, de otra instalación o anterior se rechaza, y una válida enciende el paquete sin reiniciar. Con el máximo de sucursales alcanzado, crear otra se rechaza con un mensaje claro.

### Fase 4. Vencimientos y app (Sprints 9 a 12)
- Gracia y solo lectura, con sus avisos.
- La app recibe los paquetes con la autorización y los respeta sin internet.
- Los tres ajustes del Básico (§2), cada uno en el sprint de su módulo: entrada simple en el 5 o 6, colaboradores en el 9 y resumen en el 14.
- **Listo cuando:** una venta hecha sin internet antes del corte se sincroniza, y una instalación solo con el Básico recibe mercadería, vende y emite comprobantes de principio a fin.

### Fase 5. Segundo cliente (después del Sprint 15)
- Instalación repetible: base, ingreso, dominio, respaldo y claves propias.
- Marca, datos de la empresa, certificado, series y número de WhatsApp como configuración.
- Actualización de todas las instalaciones con la misma versión, empezando por una de prueba.
- **Listo cuando:** se crea una instalación nueva siguiendo solo la guía y ningún dato apunta a TechStore.

### Fase 6. Panel de clientes (cuando la línea de comandos no alcance)
- Clientes, plan, complementos, vencimientos y versión de cada instalación. El registro de pagos es manual al inicio.

## 5. Riesgos
| Riesgo | Respuesta |
|---|---|
| Un módulo nuevo olvida declarar su paquete | El campo es obligatorio y una prueba lo revisa |
| Se filtra la clave privada | Fuera del repositorio y de los servidores; la licencia indica con qué clave se firmó, para poder cambiarla |
| El Sprint 3 se carga más | Si no alcanza, Fase 1 va antes que las historias US7 y US8 de CU-19 |
| Dos trabajos sobre `identity` | Se hace en una sola rama a la vez, coordinada con CU-19 |
| Vender obliga a revisar licencias de terceros | Consulta legal sobre MongoDB (SSPL), que ADR-015 ya pedía si el sistema se ofrece a terceros |

## 6. Decisiones pendientes
| # | Pregunta | Propuesta | Antes de |
|---|---|---|---|
| 1 | ¿Quién aloja las instalaciones? | Tú, con mensualidad | Fase 3 |
| 2 | ¿El Básico incluye una entrada simple de mercadería? | **Resuelta el 2026-12-23:** sí | Fase 0 |
| 3 | ¿Los plazos de gracia y solo lectura son correctos? | 15 y 30 días | Fase 4 |
| 4 | ¿Cada cliente tiene servidores propios? | Compartidos al inicio, con base separada; propios si los paga | Fase 5 |
| 5 | ¿Qué precio tiene cada plan y complemento? | Definirlo con los tres costos de §2 | Fase 5 |
| 6 | ¿Cuál es el tope mensual de WhatsApp e IA? | Fijarlo con el consumo real de la primera tienda | Vender Marketing |
