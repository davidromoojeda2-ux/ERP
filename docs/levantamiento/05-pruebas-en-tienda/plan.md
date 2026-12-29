# Plan de levantamiento 05: pruebas de las pantallas con la gente de tienda

## Objetivo y alcance
- **Para qué sirve:** ver si la gente de tienda puede hacer su trabajo con las pantallas, antes de construirlas. También confirmar las reglas del negocio que esas pantallas ya dan por hechas.
- **Cuándo:** del 7 al 12 de enero de 2027 (Sprint 1, `docs/03` §3.3).
- **Qué se prueba:** los prototipos 1 a 5: acceso, perfiles y usuarios; venta en caja; abrir y cerrar caja; inventario; compras y recepción.
- **Qué queda fuera:** devoluciones, garantías, servicio técnico, separaciones, ventas por revisar, adelantos de sueldo y marketing. Tampoco se prueba la voz: en el prototipo, «Hablar» siempre agrega lo mismo.
- **Qué se decide después:** qué se cambia en las pantallas y qué reglas quedan confirmadas.

Se prueban las pantallas, no a las personas.

## Archivos de esta carpeta
| Archivo | Quién lo usa |
|---|---|
| [guia-para-quien-dirige.md](guia-para-quien-dirige.md) | Quien dirige y quien anota: cómo abrir, qué decir, cómo ayudar y qué falla en los prototipos |
| [guion-cajero.md](guion-cajero.md), [guion-vendedor.md](guion-vendedor.md), [guion-almacenero.md](guion-almacenero.md), [guion-comprador.md](guion-comprador.md), [guion-supervisor.md](guion-supervisor.md), [guion-administrador.md](guion-administrador.md) | Quien dirige: un guion por puesto |
| [hoja-de-resultados.md](hoja-de-resultados.md) | Quien anota: una copia por sesión |
| [reglas-por-confirmar.md](reglas-por-confirmar.md) | Quien dirige, al final de cada sesión y en el cierre |
| [hallazgos.md](hallazgos.md) | Quien ordena los resultados, después de las sesiones |

## Lo que ya se sabe
| Fuente | Qué dice | Hueco |
|---|---|---|
| `docs/03` §3.3 | Los prototipos 1 a 5 están aprobados | Los aprobó la persona responsable, no la gente de tienda |
| RNF-12 | Una venta típica se hace en 5 toques o menos, sin contar el PIN ni el documento | No se ha medido con gente de caja |
| RNF-12 | Una persona nueva en caja trabaja sola después de 2 horas de práctica | Se mide con el sistema real; aquí solo se ve dónde duda |
| `docs/02` §3.2 | Qué puede hacer cada puesto | Falta confirmar con la tienda quién hace cada cosa hoy |
| Prototipos | Montos, motivos y firmas de ejemplo | Varios no están en `docs/01` ni en `docs/02`; ver [reglas-por-confirmar.md](reglas-por-confirmar.md) |

## A quién invitar
| Puesto | Interés | Influencia | Conocimiento | Personas | Tiempo de cada sesión | Técnica |
|---|---|---|---|---|---|---|
| Cajero | Cobrar rápido y que la caja cuadre | Media | Alto | 3 | 60 min | Prueba con guion |
| Vendedor | Que la venta quede a su nombre | Media | Alto | 2 | 40 min | Prueba con guion |
| Almacenero | Recibir y contar sin errores | Media | Alto | 2 | 60 min | Prueba con guion |
| Comprador | Pedir a tiempo y pagar lo justo | Media | Alto | 1 | 50 min | Prueba con guion |
| Supervisor | Autorizar sin frenar la caja | Alta | Alto | 2 | 45 min | Prueba con guion |
| Administrador del sistema | Dar y quitar accesos | Alta | Medio | 1 | 60 min | Prueba con guion |
| Gerencia | Decidir las reglas | Alta | Alto | 1 | 60 min | Reunión de cierre |
| Contador | Reglas de boletas y facturas | Alta | Alto | 1 | Por escrito | Preguntas de [reglas-por-confirmar.md](reglas-por-confirmar.md) |

- Son 11 sesiones y una reunión. Es una propuesta: si falta gente, el mínimo es una persona por puesto y dos en caja.
- Invite a quien hace el trabajo todos los días, no solo a su jefe.
- En caja, busque a alguien con experiencia y a alguien nuevo.
- Si hay más de una tienda, mezcle tiendas.
- Si una persona hace dos puestos, use los dos guiones en dos días distintos.
- El jefe directo no entra a la sesión. Con el jefe al lado, la gente duda menos en voz alta.

## Orden por día
Primero va lo que se construye antes (accesos, Sprint 3) y lo que más se usa (caja).

| Día | Sesiones | Tiempo de sesiones |
|---|---|---|
| Miércoles 6 | Ensayo del equipo con el guion de cajero, en los mismos equipos | 60 min |
| Jueves 7 | Administrador; cajero 1 | 2 h |
| Viernes 8 | Cajero 2; supervisor 1; vendedor 1 | 2 h 25 min |
| Sábado 9 y domingo 10 | Sin sesiones, para no quitar gente a la tienda. El sábado queda de reserva | |
| Lunes 11 | Almacenero 1; comprador; almacenero 2 | 2 h 50 min |
| Martes 12 | Cajero 3; vendedor 2; supervisor 2; reunión de cierre con gerencia | 3 h 25 min |

- Deje 20 minutos libres entre sesiones para ordenar las notas y volver a empezar las pantallas.
- Pida a cada tienda su hora más tranquila.
- Al final de cada día, junte las hojas y pase lo importante a [hallazgos.md](hallazgos.md).
- Si el jueves una pantalla confunde a todos, no la cambie durante la semana: así se comparan las sesiones.

## Equipos
| Puesto | Equipo | Pantallas |
|---|---|---|
| Cajero, vendedor y supervisor | Tablet Android de 10 u 11 pulgadas, acostada | `app/pos-venta.html`, `app/pos-caja.html` |
| Vendedor y almacenero | Celular Android | `app/app-acceso.html`, `app/app-inventario.html`, `app/app-recepcion.html` |
| Almacenero, comprador, supervisor, administrador y gerencia | Laptop con mouse | `web/web-inventario.html`, `web/web-compras.html`, `web/web-mi-cuenta.html`, `web/web-acceso.html`, `web/web-usuarios.html`, `web/web-perfiles.html`, `web/web-stock-minimo.html` |

También: cargadores, una red Wi-Fi propia (puede ser el internet compartido de un celular del equipo), un reloj, las tarjetas de cada guion impresas y una hoja de resultados por sesión.

La tablet y el celular abren las pantallas desde la laptop. Los pasos están en [guia-para-quien-dirige.md](guia-para-quien-dirige.md). **Falta probar esa conexión con los equipos reales**; hágalo en el ensayo.

## Quién hace qué
| Rol | Qué hace |
|---|---|
| Quien dirige | Lee las tareas, prepara la pantalla y hace de supervisor cuando el guion lo pide. No explica ni defiende la pantalla |
| Quien anota | Llena la hoja: dónde duda, qué busca, cuántos toques, palabras exactas. No habla durante las tareas |

Una persona del equipo aplica los guiones; el agente no contacta al negocio.

## Reunión de cierre con gerencia (martes 12, 60 min)
1. **Dos tareas (10 min).** Gerencia prueba lo que le toca:
   - Abra `web/web-compras.html?vista=por-aprobar`. Lea: «Tiene compras por revisar. Decida qué hace con la de Deltron». Se logra cuando sale «Compra aprobada», o cuando la devuelve con un motivo.
   - Abra `web/web-inventario.html?vista=conteos&yo=gerente`. Lea: «En Miraflores contaron los celulares y algo no cuadra. Decida qué hace». Se logra cuando dice qué falta y qué sobra, y elige «Corregir el stock» o «Pedir otro conteo».
2. **Qué pasó en las sesiones (15 min).** Las tareas que más costaron, sin decir quién las hizo.
3. **Reglas (30 min).** Las de [reglas-por-confirmar.md](reglas-por-confirmar.md) que tienen respuestas distintas o dicen «Gerencia».
4. **Qué sigue (5 min).** Quién cambia qué y para cuándo.

## Cómo se decide si una pantalla cambia
Propuesta, por aprobar antes del 7 de enero:

| Lo que pasó | Qué se hace |
|---|---|
| Dos o más personas no lograron la misma tarea | Se cambia la pantalla y se vuelve a probar |
| Dos o más la lograron con ayuda en el mismo punto | Se cambia ese punto |
| Le pasó a una sola persona | Se anota y se revisa con el equipo |
| La pantalla dice algo distinto a cómo trabaja la tienda | Se lleva a la reunión de cierre como regla |

En los puestos con una sola persona, basta con que no logre la tarea.

## Lo que hay que conseguir o decidir antes del 7 de enero
| Qué | Quién lo consigue o decide |
|---|---|
| Las 11 personas, con día, hora y tienda | Persona responsable del proyecto, con cada tienda |
| Quién dirige y quién anota | Persona responsable del proyecto |
| Una tablet, un celular y una laptop, y una red Wi-Fi propia | Equipo |
| Un lugar tranquilo en cada tienda, lejos de los clientes | Cada tienda |
| Si se graba o no. Si se graba, cada persona da permiso antes | Persona responsable del proyecto |
| Quién de gerencia va al cierre y puede decidir las reglas | Gerencia |
| Enviar al contador las reglas marcadas «Contador» | Persona responsable del proyecto |
| Aprobar la tabla «Cómo se decide si una pantalla cambia» | Persona responsable del proyecto |
| Decidir si se corrigen antes las fallas de los prototipos | Persona responsable del proyecto. Las sesiones se pueden hacer sin corregirlas |
| Ensayo del miércoles 6 en los equipos reales | Equipo |

## Después de las sesiones
| Paso | Resultado | Cuándo |
|---|---|---|
| 1 | Hojas pasadas a [hallazgos.md](hallazgos.md) | El mismo día de cada sesión |
| 2 | Lista de cambios a los prototipos | 13 de enero |
| 3 | Reglas confirmadas o cambiadas, con el acta de validación | Después del cierre |
| 4 | Cambios en `docs/01`, solo de lo aceptado | Antes de cada sprint que lo use |
