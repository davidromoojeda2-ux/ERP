# ADR-028 Una instalación por cliente, un solo programa y una licencia firmada que enciende paquetes

| Campo | Valor |
|---|---|
| Estado | **Aceptada** el 2026-12-23 por la persona responsable del proyecto. Los plazos por falta de pago y la licencia de MongoDB los revisa un abogado |
| Fecha | 2026-12-23 |
| Requisitos | RF-SEC-15, RF-SEC-16, RNF-05, RNF-22, RNF-24, CU-19. RF-LIC-01 a 09. [Plan por fases](../levantamiento/04-licencias-por-paquete/plan.md) |
| Relacionados | ADR-001 (módulos), ADR-005 (sin internet), ADR-014 (permisos), ADR-015 (despliegue), ADR-027 (`workforce`) |

## Contexto
El software se va a vender a varios clientes, y cada uno usa solo lo que paga. Hoy está pensado para una sola empresa: los datos no distinguen clientes y ningún mecanismo apaga un módulo.

El Administrador de cada cliente maneja sus perfiles (ADR-014), así que los perfiles no sirven para limitar lo contratado: podría volver a darse el módulo.

El backend solo tiene `shared`, `identity`, `audit` y `channels`. Si el control entra ahora, los demás módulos nacen con él; después habría que revisarlos uno por uno.

## Opciones
**Cómo se separan los clientes**

| Opción | A favor | En contra | Costo / riesgo |
|---|---|---|---|
| Un sistema compartido por todos | Menos memoria; se actualiza una vez | Cambia todas las tablas, el ingreso y la sincronización; un error muestra datos de otro cliente | Alto |
| **Una instalación por cliente** | Datos separados sin cambiar el modelo; respaldo y actualización propios | Más memoria y mantenimiento por cliente | Medio; se reduce automatizando |

**Cómo se enciende lo contratado**

| Opción | A favor | En contra | Costo / riesgo |
|---|---|---|---|
| Un programa distinto por cliente | El cliente no recibe lo que no pagó | Cada combinación se compila y se prueba aparte | Alto |
| No cargar el módulo al arrancar | Simple | Exige reiniciar, falla lo que depende de él y sus eventos pendientes quedan fallidos (Spring Modulith 2.2.0) | Medio |
| Servicio externo de interruptores | Trae panel | Otra dependencia; no resuelve la app sin internet | Medio |
| **Licencia firmada, revisada junto a los permisos** | Un solo programa; se activa sin reinstalar; no se puede alterar | Hay que construirla y custodiar la clave | Bajo ahora; alto si se deja para el final |

## Decisión
1. **Regla:** una persona usa una acción solo si el paquete está contratado **y** su perfil se la permite. El servidor decide.
2. **Se venden paquetes, no módulos.** El Básico siempre está contratado. Los planes comerciales agrupan paquetes, y la licencia guarda los paquetes y el máximo de sucursales, no el nombre del plan. El reparto está en el plan §2.
3. **Módulo nuevo `licensing`, en el nivel 3** de `docs/02` §2.1. Depende de `shared` e `identity`. `identity` declara en su `api` la pregunta «¿este módulo está disponible?» y `licensing` la responde, igual que `SupervisorAuthorizationCheck`. Así `identity` no depende de él.
4. **Cada módulo del catálogo declara su paquete** en `AppModuleDefinition`. Ningún caso de uso compara nombres de paquete.
5. **El módulo apagado sigue cargado.** Se cortan sus permisos, su menú, sus webhooks y sus tareas. Nunca se borran datos ni la asignación de perfiles.
6. **Licencia firmada con Ed25519**, que Java ya incluye. El programa lleva solo la clave pública; la privada nunca entra al repositorio ni a los servidores de los clientes.
7. **Mientras no exista la licencia (Fase 1)**, los paquetes salen de la configuración de cada instalación.

## Consecuencias
- **Más fácil:** vender, probar y actualizar un solo programa; encender un paquete sin reinstalar.
- **Más difícil:** cada módulo, listener, tarea y webhook declara su paquete, y las pruebas cubren encendido y apagado.
- **Límite:** la firma impide alterar la licencia, no modificar el programa. Por eso conviene alojar las instalaciones uno mismo.
- **Vigilar:** la custodia de la clave privada y el costo por cliente.
- **Revisar:** al cerrar la Fase 1 y antes del segundo cliente.
