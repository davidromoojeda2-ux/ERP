# Diseño: asistencia, descuentos y adelantos de sueldo

| Campo | Valor |
|---|---|
| Estado | **Aprobado** por la persona responsable del proyecto el 2026-12-23 (H-17). Siguen abiertas las preguntas de §10 y lo marcado (contador) o (negocio) |
| Fecha | 2026-12-23 |
| Origen | [hallazgos.md](hallazgos.md), H-01 a H-24 |
| Plan de trabajo | [plan-de-trabajo.md](plan-de-trabajo.md) |
| Relacionados | RF-REM-01, 08 a 10; RN-16, 18 y 19; CU-15 y CU-16; ADR-005, 011, 012 y 014; `docs/02` §4.4 y §6 |

Los identificadores nuevos (RF-ASI, RF-REM-15 a 19) son provisionales hasta pasar a `docs/01`. Lo marcado **(propuesta)** lo decidió este diseño y se puede cambiar. Lo marcado **(contador)** o **(negocio)** espera su respuesta.

**Dispositivo maestro:** equipo compartido de la tienda, tablet o celular, registrado en el ERP y sin persona asignada (H-12). No hay que designarlo aparte: lo es todo equipo registrado que no está asignado a una persona, como el teléfono del vendedor del ADR-012. No es el «maestro de sucursal» que descartó el ADR-005: no coordina a los demás equipos. El término entra al glosario de `docs/01` junto con los requisitos.

## 1. Para qué
Hoy RR. HH. escribe a mano las faltas, tardanzas, horas extra y adelantos en la liquidación. Con este cambio el sistema los calcula solo, y cada monto se puede explicar hasta la marca o el adelanto que lo originó.

**Metas**
- Registrar entrada y salida de cada colaborador, también sin internet.
- Llevar a la liquidación faltas, tardanzas, horas extra y cuotas de adelantos, sin escribir montos.
- Tener el registro de asistencia que pide la norma, íntegro y por 5 años.

**Fuera de este diseño:** AFP, ONP, renta de quinta, EsSalud, CTS, gratificaciones, boletas y PLAME (H-02); embargos y descuentos judiciales; descuento automático de faltantes de caja; banco de horas; horarios que se generan solos.

**Sería un fracaso si**
- alguien pierde dinero por un descuento que ninguna persona revisó;
- una marca se puede cambiar o borrar;
- una tienda no puede marcar porque falla un periférico;
- el supervisor ve cuánto gana su gente sin que el Administrador lo haya permitido (§5.5).

## 2. Alternativas
| Alternativa | A favor | En contra |
|---|---|---|
| **A. Asistencia y adelantos en el ERP; la planilla, afuera (elegida, H-02)** | Automatiza lo que hoy es manual; reutiliza PIN, fotocheck y sincronización | El monto del ERP es antes de AFP u ONP |
| B. Sumar AFP y ONP | Muestra un neto estimado | Más reglas legales que mantener; cambia el ADR-011 |
| C. Planilla completa | Todo en un sistema | Proyecto aparte, previsto en la Fase 4 |

**Forma de marcar:**
| Alternativa | Decisión |
|---|---|
| Dispositivo maestro con fotocheck y PIN | **Base**, siempre disponible |
| Periféricos | **Opcionales**, por tienda (H-04, §4) |
| Teléfono propio con ubicación | Descartada: rastrea a la persona y se puede falsear |
| Huellero del propio dispositivo maestro | Descartada (H-15): Android solo confirma que coincide una huella guardada en el equipo, no de quién es |

## 3. Requisitos propuestos
| ID | Requisito | Prio | Sprint |
|---|---|---|---|
| RF-ASI-01 | Registrar el horario semanal de cada colaborador (entrada, salida, minutos de refrigerio y descanso) con fecha de inicio, y los feriados del año. Conservar el historial. | S | 16 |
| RF-ASI-02 | Marcar entrada y salida en un dispositivo maestro, eligiendo el nombre o con el fotocheck, y con el PIN. El servidor rechaza marcas desde un equipo asignado a una persona. La pantalla se abre sin iniciar sesión ni abrir caja. Nadie marca por otro. | S | 16 |
| RF-ASI-03 | Marcar sin internet hasta 72 h. La marca se sincroniza una sola vez y conserva su hora. | S | 16 |
| RF-ASI-04 | Usar periféricos opcionales para marcar, que el Administrador activa por sucursal (§4). Sin periférico, o si falla, siempre se puede marcar con RF-ASI-02. | S | 16 y 17 |
| RF-ASI-05 | Clasificar cada día: puntual, tardanza, salida antes de hora, falta, permiso, descanso, feriado o incompleto. Mostrar primero lo que una persona debe resolver. | S | 16 |
| RF-ASI-06 | Corregir sin tocar la marca original: la corrección guarda la hora correcta, el motivo, quién la hizo y cuándo. El colaborador recibe un aviso. Nadie corrige lo suyo. | S | 16 |
| RF-ASI-07 | Registrar permisos, descansos médicos y vacaciones, indicando si son pagados. | S | 16 |
| RF-ASI-08 | Mostrar el tiempo trabajado de más y resolverlo: se aprueba, o se indica por qué no fue trabajo. Lo no aprobado queda registrado. Nadie aprueba sus propias horas. | S | 17 |
| RF-ASI-09 | Cada colaborador consulta sus marcas, correcciones y días en la app. | S | 17 |
| RF-ASI-10 | Exportar el registro de asistencia por colaborador y periodo, con los datos que pide la norma **(contador)**. Conservarlo 5 años como mínimo. | S | 17 |
| RF-ASI-11 | Ajustar el tiempo ya calculado: perdonar minutos o faltas con un motivo, sin cambiar las marcas y sin mostrar soles (§5.5). Se delega por perfil y sucursal, con un tope de minutos por persona y mes. | S | 17 |
| RF-REM-15 | Elegir los **días del mes** para el cálculo: **30** o **días reales** (28, 29, 30 o 31) (§5.1). | S | 17 |
| RF-REM-16 | Calcular tardanzas, faltas, horas extra y feriados trabajados al preparar la liquidación, con su detalle. | S | 17 |
| RF-REM-17 | Registrar adelantos de sueldo con autorización firmada, aprobación y cuotas, y descontar la cuota de cada mes. | S | 17 |
| RF-REM-18 | Exportar por separado el bruto y las cuotas de adelantos, porque las cuotas no reducen el bruto. | S | 17 |
| RF-REM-19 | Ajustar en soles una línea automática de asistencia antes de enviar el mes, con un motivo, y conservar el monto calculado, el ajuste y el resultado (§5.5). Se delega por perfil y sucursal. | S | 17 |

## 4. Marcar asistencia
### 4.1 Formas de marcar
| Forma | Cómo se identifica | Qué hace falta | Cuándo |
|---|---|---|---|
| **Dispositivo maestro (base)** | Nombre o fotocheck con la cámara, y PIN | Nada nuevo | Sprint 16 |
| Lector de códigos USB, Bluetooth o integrado | Fotocheck, y PIN | El lector escribe como un teclado o usa los lectores integrados que ya prevé el ADR-003 | Sprint 16 |
| Lector de tarjetas o llaveros (NFC o RFID) | Tarjeta, y PIN | Lector que escriba como teclado, o dispositivo maestro con NFC. Se registra la tarjeta de cada persona | Sprint 17 |
| Reloj marcador | Lo que use el equipo: código, tarjeta, huella o rostro | Importar su archivo. La conexión directa se decide cuando haya una marca y un modelo | Sprint 17, solo archivo |

- La tarjeta y el fotocheck reemplazan elegir el nombre, no el PIN: se pueden prestar **(propuesta)**.
- Todas las formas crean el mismo registro. El cálculo no distingue de dónde vino la marca.
- El Administrador activa cada forma por sucursal. La del dispositivo maestro no se puede apagar.
- Si un periférico falla, el dispositivo maestro sigue disponible y RR. HH. ve desde cuándo no llegan marcas.

### 4.2 Reloj marcador
- RR. HH. sube el archivo y ve una vista previa: marcas nuevas, repetidas, códigos sin colaborador y filas con error. Nada se guarda hasta confirmar.
- Una tabla une el código del reloj con el colaborador.
- Repetir el archivo no duplica: equipo, código y hora identifican la marca.
- **Huella y rostro:** apagados por defecto. El ERP nunca recibe ni guarda huellas, rostros ni plantillas, solo el código y la hora. Antes de activarlos, el Administrador confirma que hay un documento que justifica su uso, que se informó al personal y que existe otra forma de marcar. ADR-012 ya descartó la biometría en cada caja y esto no lo cambia.

### 4.3 Reglas de las marcas
- La primera marca del día es la entrada y la última, la salida. Solo se piden esas dos; el refrigerio sale del horario **(propuesta)**.
- **Antes de marcar una salida, se pregunta si falta más de una hora para ella** (H-19): «¿ya te vas?». Con «Todavía no» no se guarda nada. Evita que alguien marque su salida al ir a almorzar.
- **Lo que ve cada persona después de su PIN** (H-19): su hora marcada y una frase, la que más le sirva: minutos después de su hora, si pasó la tolerancia; minutos de más, si llegan al mínimo de horas extra, y quién los revisa; o que ayer faltó su salida y a quién decirle la hora. La lista de fotos está a la vista de todos: solo dice «Ya entró» o «Ya salió», sin horas.
- Dos marcas de la misma persona en menos de 2 minutos cuentan como una; se guardan ambas **(propuesta)**.
- Un solo lado del día (entrada o salida) deja el día **incompleto**: no descuenta hasta que alguien lo resuelva.
- **Un solo camino, con o sin internet:** el dispositivo maestro comprueba el PIN, firma la marca y la envía por `/sync/operations`, que ya acepta la firma del dispositivo sin sesión de usuario. Así no cambia el ADR-004.
- **Pasadas 72 h sin internet, el dispositivo maestro deja de marcar** (H-19). Lo ya marcado queda guardado y se envía al volver internet; mientras tanto, el supervisor registra las horas como corrección.
- Vale la hora del dispositivo maestro, ajustada con el desfase del lote (`docs/02` §4.4). Si el desfase pasa de 5 minutos, el día queda por revisar.
- Todo colaborador con horario necesita usuario y PIN, venda o no. Quien no debe marcar se registra como «No marca asistencia», con su motivo.
- **PIN fallidos al marcar:** tienen su propio contador, con los límites del ADR-012 (5 seguidos en un dispositivo maestro, 8 en 24 h en todos), y solo bloquean marcar. Como la pantalla está abierta a cualquiera, si contaran para las ventas alguien podría dejar a un vendedor sin vender. Con el bloqueo, el supervisor registra una corrección **(propuesta, la revisa `security-reviewer`)**.
- **Una persona, una tienda por día:** cada día del horario lleva su sucursal, y puede cambiar de una semana a otra. Se puede marcar en cualquier sucursal asignada; resuelve el día el supervisor de la sucursal del horario. Un solo turno por día, que empieza y termina en la misma fecha **(propuesta)**.
- Si alguien confirma una venta sin haber marcado entrada, el supervisor ve un aviso. No cambia nada solo.

**Horarios, permisos y feriados** (H-21):
- **Un cambio de horario empieza como pronto al día siguiente.** Vale de ahí en adelante o solo por una semana; después de esa semana vuelve el horario de siempre. Lo que ya pasó no cambia y cada horario anterior queda guardado.
- Quien todavía no tiene horario aparece primero, con la fecha en que entra. Si el horario pasa de 48 horas a la semana se avisa, pero se puede guardar **(contador)**.
- **Vacaciones y descanso médico siempre se pagan; en un permiso se pregunta**, junto con su motivo **(contador)**. Del descanso médico se guardan solo los días, nunca la enfermedad, porque es un dato sensible (Ley 29733).
- **No hay permiso en un día trabajado ni dos permisos el mismo día.** Si otra persona de la misma tienda falta esos días, se avisa y se puede guardar.
- Un permiso no se borra: se anula con su motivo, y la persona vuelve a su horario. Si el mes ya se pagó, la diferencia va en el pago siguiente (§5.4).
- Los feriados nacionales ya vienen puestos en cada año, con Semana Santa en su fecha. Recursos humanos agrega o quita feriados que todavía no llegan, y valen para todas las tiendas **(la lista la confirma el contador)**.

### 4.4 Quién hace qué
| Permiso | Para qué | Por defecto |
|---|---|---|
| `attendance:view:self` | Ver lo suyo | Todo colaborador con usuario |
| `attendance:view` | Ver la asistencia | RR. HH. y Gerente, todas; Supervisor, su sucursal |
| `attendance:review` | Resolver días, corregir, dar permisos, aprobar horas extra y dar por revisado el mes | RR. HH. y Gerente, todas; Supervisor, su sucursal |
| `attendance:adjust` | Perdonar minutos o faltas (§5.5) | RR. HH. y Gerente, todas. Supervisor: **apagado** |
| `attendance:approve` | Aprobar ajustes de tiempo que pasan el tope; quien lo tiene no lleva tope | RR. HH. y Gerente, todas |
| `attendance_pay:adjust` | Ajustar en soles las líneas de asistencia (§5.5) | RR. HH., todas. Supervisor: **apagado** |
| `schedule:edit` | Cambiar horarios y feriados; el supervisor solo los mira, con `attendance:view` (H-21) | RR. HH. |
| `attendance:import` | Subir el archivo del reloj | RR. HH. |
| `attendance_rule:edit` | Tolerancia, minutos mínimos de horas extra y periféricos | Administrador |
| `pay_rule:edit` | Días del mes, tasas y fracciones | Administrador |
| `salary_advance:view` | Ver los adelantos | RR. HH., Gerente, Administrador y Contador |
| `salary_advance:create` | Registrar, entregar o anular un adelanto | RR. HH. |
| `salary_advance:approve` | Aprobarlo | Gerente y Administrador |

Nadie resuelve ni ajusta sus propios días, ni anota o cambia sus propios permisos (H-21), ni aprueba su propio adelanto: los días de RR. HH. los resuelve y ajusta el Gerente, y el adelanto del Gerente lo aprueba el Administrador.

El supervisor ve minutos y días, no soles (RNF-20). La única excepción es que el Administrador le encienda `attendance_pay:adjust`. Ese permiso, los de adelantos y el de reglas de pago son sensibles y piden el código del celular; los demás de asistencia no, porque no muestran montos **(propuesta, la revisa `security-reviewer`)**.

**«Asistencia» es un módulo propio en el menú y en Perfiles y permisos** (H-20), aparte de «Personal y remuneraciones»: así el supervisor entra a la asistencia de su tienda sin acercarse a los sueldos.

## 5. Cálculo
### 5.1 Días del mes: 30 o días reales
El Administrador elige en Sueldos › Reglas:

| Opción | Cómo divide | Valor inicial |
|---|---|---|
| **Mes de 30 días** | Siempre entre 30 | Sí, porque así lo explica el Ministerio de Trabajo (H-08) |
| **Días reales del mes** | Entre 28, 29, 30 o 31, según el mes | No |

- Vale para toda la empresa y para todo el cálculo: prorrateo, faltas, tardanzas, horas extra y feriados **(propuesta)**.
- Se elige desde qué mes rige. No cambia meses en revisión, aprobados ni cerrados, y cada liquidación guarda la opción que usó.
- Antes de guardar, la pantalla compara ambas opciones con un sueldo de ejemplo.
- Un mes completo sin faltas siempre paga el sueldo completo, con cualquiera de las dos.
- Con días reales, en febrero una falta descuenta más (S/ 53.57 en vez de S/ 50.00 con S/ 1 500). El contador confirma si es válido **(contador)**.

### 5.2 Fórmulas
```text
D            = 30 | días reales del mes
valor_dia    = sueldo_mensual / D
valor_hora   = valor_dia / horas de un día normal según su horario
valor_minuto = valor_hora / 60

fijo         = sueldo_mensual                                    mes completo
             | min(sueldo_mensual, valor_dia × días de contrato)  si ingresa o cesa en el mes
             | 0                                                  si no hubo ningún día pagado en el mes
tardanzas    = valor_minuto × minutos no trabajados               sin multas; por día, nunca más que valor_dia
faltas       = valor_dia × días sin pago                          faltas: días de su horario; licencia sin goce: días calendario
descanso     = valor_dia × fracción × faltas injustificadas       fracción 1/30 o 1/6 (contador)
horas_extra  = valor_hora × (1,25 × h25 + 1,35 × h35)             por día: las 2 primeras al 25 %, el resto al 35 %
feriado      = valor_dia × 2 × feriados o descansos trabajados    sin otro día libre a cambio: el trabajo y 100 % más (contador)

bruto        = fijo − tardanzas − faltas − descanso + horas_extra + feriado
             + comisiones + complemento + ajustes                 lo demás, igual que hoy (docs/02 §6.4)
a_pagar      = bruto − quincena pagada − cuotas de adelantos      antes de AFP u ONP
```
- Cada línea de asistencia entra al bruto con su ajuste, si lo tiene (§5.5).
- **Tope:** tardanzas, faltas y descanso juntos nunca pasan del fijo.
- **Cambio de sueldo a mitad de mes:** el fijo suma cada tramo con su sueldo; el último tramo completa hasta D, así un mes completo siempre suma D días. Cada falta o tardanza usa el sueldo vigente ese día **(propuesta)**.
- **Feriado:** el sueldo mensual ya paga el día; se suman el trabajo hecho y el recargo del 100 %. Con S/ 1 500 y mes de 30 son S/ 100.00 más ([El Peruano](https://elperuano.pe/noticia/300665-pago-triple-o-doble-lo-que-realmente-recibiras-si-trabajas-este-jueves-23-de-julio)); otra fuente suma solo el recargo **(contador)**.
- **Horas de un día normal:** horas de la semana entre días de trabajo de la semana, sin refrigerio **(contador)**.
- **Tolerancia:** 5 minutos. Si se pasa, cuenta desde la hora de entrada **(negocio)**. Salir antes de hora descuenta igual que una tardanza.
- **Horas extra:** desde 15 minutos de más **(propuesta)**; solo suman las aprobadas.
- **Redondeo:** se calcula con todos los decimales y se redondea cada línea a 2, mitad hacia arriba (RNF-18). Los segundos no cuentan.
- **Solo comisión (`PORCENTAJE`):** sin descuento por faltas o tardanzas, porque no hay sueldo fijo. Cómo se pagan sus horas extra y feriados lo define el contador **(contador)**; hasta entonces se muestran sin monto y RR. HH. pone el monto con un ajuste en soles de esa línea (§5.5).
- **Mixto:** todo se calcula sobre su parte fija **(contador)**.
- Permisos pagados, vacaciones y descansos médicos no descuentan. Subsidios de EsSalud: los ve el contador.
- Las tasas, la tolerancia y las fracciones son parámetros con fecha de inicio.
- **Periodo:** la asistencia y sus descuentos se calculan siempre por mes calendario. La quincena es opcional (H-23): viene apagada y el Administrador la enciende en las reglas, desde un mes. Es un pago a cuenta el día 15: un porcentaje del fijo que se define una vez, sin autorización cada mes y fuera del tope de adelantos; se propone 40 % **(negocio)**. Con la quincena encendida, RR. HH. puede apagarla a quien prefiera todo a fin de mes **(propuesta)**. No la recibe quien gana solo comisión ni quien entró después del 15 **(propuesta)**. A fin de mes se resta solo lo que se marcó como pagado, y los descuentos van en ese pago.

### 5.3 Ejemplo que deben cumplir las pruebas
Sueldo fijo de S/ 1 500, 8 horas diarias. En el mes: 40 minutos de tardanza, 1 falta injustificada, 3 horas extra en tres días distintos y una cuota de S/ 200. Descanso con la fracción 1/30.

| Línea | Mes de 30 | Días reales, mes de 31 | Días reales, febrero de 28 |
|---|---|---|---|
| Sueldo fijo | 1 500.00 | 1 500.00 | 1 500.00 |
| Tardanzas | −4.17 | −4.03 | −4.46 |
| Falta | −50.00 | −48.39 | −53.57 |
| Descanso semanal | −1.67 | −1.61 | −1.79 |
| Horas extra | +23.44 | +22.68 | +25.11 |
| **Bruto** | **1 467.60** | **1 468.65** | **1 465.29** |
| Cuota de adelanto | −200.00 | −200.00 | −200.00 |
| **A pagar, antes de AFP u ONP** | **1 267.60** | **1 268.65** | **1 265.29** |

### 5.4 De la asistencia a la liquidación
- Al preparar el mes, Sueldos trae cada línea con su detalle: qué días, cuántos minutos, qué adelanto.
- **Nada se descuenta sin que una persona lo vea.** Las faltas y los días incompletos se resuelven uno por uno. Las tardanzas y salidas antes de hora no: el supervisor ve el resumen de su tienda y da el mes por revisado; RR. HH. lo hace con quien no tiene supervisor.
- **El mes se da por revisado desde el día 1 del mes siguiente y solo si no queda nada por resolver** (H-20). Cuenta también el tiempo de más y los días libres trabajados que nadie respondió, y los días del propio supervisor, que resuelve RR. HH.
- **Corregir un día de un mes ya revisado obliga a revisarlo otra vez** (H-20), mientras la liquidación siga abierta. Si ese mes ya se pagó, sigue cerrado y la diferencia va al siguiente.
- **Si faltó la salida, la pantalla recuerda la hora de la última venta de ese día** (H-20). Es solo una ayuda: la hora la elige quien resuelve.
- **Cada quien ve en la app lo suyo, solo para mirar** (H-24): sus marcas, y quién corrigió, perdonó o respondió, cuándo y con qué motivo. Si algo está mal, la pantalla dice a quién avisar; no hay reclamo dentro de la app. También le recuerda su última venta cuando faltó su salida.
- **Una falta perdonada sigue señalada en su día y ya no cuenta en el mes** (H-24).
- Con días por resolver o tiendas sin revisar no se puede enviar a gerencia; el aviso dice cuáles.
- **Correcciones y marcas que llegan tarde:** con el mes abierto, se vuelve a calcular. En revisión, los montos no cambian; se avisa y gerencia puede devolverlo (CU-16 5a). Aprobado o cerrado, el sistema agrega la diferencia al mes siguiente como una línea propia, y RR. HH. la ve antes de enviar.
- «Sumar o descontar» sigue para casos especiales, como un bono. Sus motivos «Faltas», «Tardanzas», «Horas extra» y «Adelanto» se retiran cuando el cálculo automático empiece, para no descontar dos veces: desde entonces se ajusta la línea calculada (§5.5).
- La pantalla dice «antes de AFP u ONP» junto al monto por pagar.

### 5.5 Ajustar lo calculado
Todo monto automático de asistencia se puede ajustar antes de enviar el mes a gerencia (H-11). El ajuste no borra nada: queda unido a su línea y se ven lo calculado, el ajuste y el resultado, con su motivo, quién lo hizo y cuándo.

| Qué se hace | Cuándo se usa | Permiso | Ve soles |
|---|---|---|---|
| **Corregir un hecho** | La marca falta o está mal, o hubo un permiso | `attendance:review` | No |
| **Ajustar el tiempo** | El hecho es correcto, pero se perdona: 20 de 40 minutos, o una falta. El sistema recalcula | `attendance:adjust` | No |
| **Ajustar en soles** | Hay que cambiar el monto de una línea | `attendance_pay:adjust` | Sí, solo las líneas de asistencia de su gente; no el sueldo, las comisiones, los adelantos ni el total |

**Ejemplo para las pruebas** (S/ 1 500, mes de 30): tardanza de 40 minutos, −4.17. Se perdonan 20 minutos. Ajuste +2.09, resultado −2.08.

**Cómo se delega.** En Administración › Perfiles y permisos (CU-19), por perfil y sucursal, sin programar. El Supervisor o encargado empieza con los dos ajustes apagados.
- Al encender el ajuste en soles, la pantalla advierte que esa persona podrá deducir sueldos (RNF-20).
- **Tope de tiempo:** límite nuevo del perfil, en minutos ajustados por persona y mes. La pantalla propone 60 y se puede cambiar. Lo que pasa del tope queda pendiente hasta que lo apruebe alguien con `attendance:approve`.
- Una falta perdonada cuenta por las horas de ese día. Con un tope de 60, perdonar una falta siempre pasa por RR. HH. **(propuesta)**.
- El encargado ajusta solo los días de su sucursal. Si la persona trabajó en dos, el ajuste en soles lo hace RR. HH. **(propuesta)**.

**Fijo para todos los perfiles:** nadie ajusta lo suyo, el motivo es obligatorio y un mes aprobado o cerrado no se ajusta. En revisión tampoco, salvo que gerencia lo devuelva. Los adelantos de sueldo y las comisiones no se ajustan ni se delegan por esta vía.

**Reglas**
- Un ajuste no descuenta más que lo calculado ni paga menos horas extra que las aprobadas. Si el cálculo quedó corto, se corrige el hecho **(propuesta)**.
- Perdonar una falta quita también su parte del descanso semanal.
- Si el cálculo cambia después, el ajuste se conserva y queda **por revisar**.
- RR. HH. ve todos los ajustes y puede revertirlos. Gerencia los ve al aprobar el mes.
- Con ajustes pendientes o por revisar no se puede enviar el mes a gerencia **(propuesta)**.

Estados: `PENDIENTE` → `APLICADO` o `RECHAZADO`; dentro del tope nace `APLICADO`; `APLICADO` → `POR_REVISAR` → `APLICADO`; `APLICADO` o `POR_REVISAR` → `REVERTIDO`.

### 5.6 Adelantos de sueldo
Se llama siempre **adelanto de sueldo**: «adelanto» a secas ya es el pago de una separación (glosario).

1. RR. HH. registra monto, fecha, cuotas y sube la autorización firmada. Sin ella no se guarda.
2. El Gerente aprueba. Nadie aprueba el suyo ni el que registró (RN-26).
3. RR. HH. elige cómo se entrega y la salida queda en Finanzas:
   - **Transferencia:** anota el número de operación.
   - **En la caja de una tienda** (H-22): el adelanto aparece en la caja abierta de esa tienda y la persona firma con su PIN o su fotocheck al recibirlo. Sale como un movimiento más, así que el arqueo lo cuenta. No pide otra firma del encargado, porque gerencia ya lo aprobó **(propuesta)**.
   - No se entrega si no alcanza el efectivo, si no hay internet (para no pagarlo dos veces) ni a la misma persona que está en la caja **(propuesta)**. Mientras nadie lo recoja, RR. HH. puede quitarlo de la caja y nada se descuenta.
4. Cada liquidación descuenta la cuota. El total de cuotas de un mes no pasa del 50 % del bruto **(negocio)** ni de lo que queda después de la quincena; lo que no entra pasa al mes siguiente y se avisa.
5. Si la persona cesa con saldo, la liquidación muestra lo pendiente y el contador decide cómo cobrarlo.

Estados: `REGISTRADO` → `APROBADO` → (`EN_CAJA`) → `ENTREGADO` → `PAGADO`; `RECHAZADO` y `ANULADO` antes de entregar. `EN_CAJA` solo si se recoge en una tienda; desde ahí puede volver a `APROBADO`.

## 6. Módulos y datos
**Módulo nuevo `workforce`** ([ADR-027](../../adr/ADR-027-modulo-workforce.md), aceptado el 2026-12-23) (colaboradores, horarios, marcas, permisos y horas extra), en el nivel 3 de dependencias, junto a `pricing` y `customers`. `compensation` conserva esquemas, comisiones, reglas de cálculo, adelantos y liquidación, y consulta a `WorkforceApi`.

| Alternativa | Por qué no |
|---|---|
| Todo dentro de `compensation` | Mezcla lo que ve un supervisor (minutos) con lo confidencial (sueldos) |
| `workforce` sin mover al colaborador | Marcar necesita al colaborador, que era de `compensation`: marcar dependería de Sueldos |
| **Mover `employee` a `workforce` (elegida)** | `compensation` aún no está construido, así que hoy no cuesta migración. Además `sales` puede usar al colaborador sin depender de un módulo de nivel superior |

Tablas previstas, a detallar en `data-model.md`:

| Tabla | Contenido |
|---|---|
| `workforce.employee` | La que era `compensation.employee`, más `marks_attendance` y su motivo |
| `workforce.work_schedule`, `workforce.holiday` | Horario con fecha de inicio, si vale solo esa semana, y sucursal de cada día; feriados |
| `workforce.time_mark` | Colaborador, sucursal, dispositivo, forma, hora, desfase, sin conexión, firma. Solo inserción, protegida por un disparador como `audit_entry` |
| `workforce.mark_correction` | Hora correcta, motivo, quién y cuándo. Solo inserción |
| `workforce.attendance_day` | Resultado del día; se puede volver a calcular desde marcas, correcciones y horario |
| `workforce.leave`, `workforce.overtime` | Permisos: días, tipo, si se paga, motivo (nunca la enfermedad) y su anulación; tiempo de más y su decisión |
| `workforce.time_adjustment` | Día, minutos perdonados, motivo, estado, quién lo hizo, lo aprobó o lo revirtió, y cuándo. No se borra |
| `workforce.month_review` | Sucursal, mes, quién dio la asistencia por revisada y cuándo (§5.4) |
| `workforce.mark_source`, `workforce.mark_identity` | Periféricos por sucursal; código de tarjeta o reloj de cada colaborador |
| `workforce.attendance_rule` | Tolerancia, minutos mínimos de horas extra y formas de marcar, con vigencia. Va aquí porque `workforce` no puede leer `compensation` |
| `compensation.pay_rule` | Días del mes, tasas y fracciones, con vigencia, y el mes desde el que se descuenta (§9) |
| `compensation.pay_line_adjustment` | Línea, monto calculado al ajustar, ajuste y resultado (cifrados), motivo, estado, quién y cuándo. No se borra |
| `compensation.salary_advance`, `compensation.advance_installment` | Adelanto y sus cuotas, montos cifrados |
| `compensation.settlement_line` | Sigue siendo una por persona y mes; se agrega la copia de la regla usada |
| `compensation.attendance_pay_line` | Una por concepto: tardanza, falta, descanso, horas extra, feriado o diferencia; cantidad y monto calculado (cifrado). Aquí se une cada ajuste en soles |

**Eventos:** `AttendanceCorrected` (auditoría y aviso al colaborador), `AbsenceDetected` (aviso al supervisor), `AttendanceAdjusted` y `PayLineAdjusted` (auditoría; el segundo, sin montos), `SalaryAdvanceApproved` (auditoría). `workforce` escucha `SellerVerified` para el aviso de venta sin entrada y para recordar la hora de la última venta; no lee tablas de `sales`.

**Cambios en lo existente:** `identity` da PIN a quien no vende y envía a cada dispositivo maestro los PIN de todo el personal de la sucursal, no solo de vendedores; marcar tiene su propia constancia firmada y su propio contador de fallos, y no sirve para vender. `sync` suma la operación `ATTENDANCE_MARKED`. `identity.profile_limit` suma el tipo `ATTENDANCE_ADJUST_MINUTES`: cambian la base, el contrato, la pantalla de perfiles, CU-19 (paso 4) y RN-23, que hoy hablan solo de límites por monto. Un límite sin valor vale 0 (spec 007), por eso la pantalla propone 60 al encender el permiso.

**Diagramas UML**
| Diagrama | Qué muestra |
|---|---|
| [19-casos-de-uso-asistencia](../../uml/svg/19-casos-de-uso-asistencia.svg) | Quién hace qué |
| [20-componentes-asistencia](../../uml/svg/20-componentes-asistencia.svg) | `workforce` y los módulos con los que habla |
| [21-clases-asistencia](../../uml/svg/21-clases-asistencia.svg) | Clases y datos de los dos módulos |
| [22-secuencia-marcar-asistencia](../../uml/svg/22-secuencia-marcar-asistencia.svg) | Marcar con o sin internet, y corregir |
| [23-estado-dia-asistencia](../../uml/svg/23-estado-dia-asistencia.svg) | Por qué pasos pasa un día |
| [24-estado-ajuste-asistencia](../../uml/svg/24-estado-ajuste-asistencia.svg) | Ajuste de tiempo o en soles |
| [25-estado-adelanto-sueldo](../../uml/svg/25-estado-adelanto-sueldo.svg) | Adelanto de sueldo |
| [26-actividad-asistencia-liquidacion](../../uml/svg/26-actividad-asistencia-liquidacion.svg) | El mes completo, de la marca al pago |

## 7. Calidad
| Atributo | Medida |
|---|---|
| Sin internet | 72 h marcando sin conexión, 0 marcas perdidas o repetidas |
| Rapidez | Marcar en 5 s o menos con PIN (p95), 3 toques sin contar el PIN |
| Exactitud | Recalcular un mes da el mismo resultado al céntimo, con las tablas de §5.3 y las del contador |
| Integridad | Una prueba intenta cambiar y borrar una marca, y la base lo rechaza |
| Confidencialidad | Una prueba con el perfil Supervisor inicial no encuentra ningún monto en respuestas ni pantallas; con el ajuste en soles encendido, solo las líneas de asistencia de su sucursal |
| Ajustes | Una prueba por cada regla fija de §5.5: lo propio, sin motivo, mes aprobado, tope superado y otra sucursal se rechazan o quedan pendientes |

**Riesgos**
| Riesgo | Cómo se reduce |
|---|---|
| Marcar por otro con su PIN | Fotocheck, PIN personal, aviso de venta sin entrada y revisión del supervisor |
| Alguien se lleva el dispositivo maestro y marca desde fuera; el sistema no avisa | Dejarlo fijo en la tienda. Si se pierde, se anula (`docs/02` §3.1) y el supervisor registra las marcas que falten como corrección |
| Reglas legales mal entendidas | Todo es parámetro; el contador valida antes de construir el cálculo |
| Llega un reloj con formato desconocido | Un adaptador por formato; el primero se hace con un archivo real |
| El PIN se prueba en una pantalla abierta | Contador propio con límite; lo revisa `security-reviewer` antes de construir |
| Corregir una marca o dar un permiso para saltarse el tope de ajustes | RR. HH. ve juntos las correcciones, los permisos y los ajustes de cada persona, con su motivo y su autor |
| Horas extra no aprobadas que igual se deben | Se muestran siempre, con el motivo de quien no las aprobó |

## 8. Pantallas
| Dónde | Qué |
|---|---|
| Dispositivo maestro, «Marcar» | Se abre desde la pantalla de bloqueo. Muestra «Entrada, 8:58» y se cierra sola. Prototipo aprobado el 2026-12-23: `pos-marcar.html` y `app-marcar.html` |
| App, «Mi asistencia» | Cómo va hoy, una casilla por día, lo que salió distinto y mis permisos que vienen; al tocar un día, sus marcas, correcciones y tiempo perdonado. Prototipo aprobado el 2026-12-26: `app-mi-asistencia.html` |
| Web, Asistencia | El día: quién llegó y qué falta resolver. El mes: una casilla por día, y se da por revisado. Prototipo aprobado el 2026-12-23: `web-asistencia.html`. Perdonar una tardanza o una falta está en la misma pantalla, e importar en `web-marcas-reloj.html`: dibujados el 2026-12-26, por aprobar |
| Web, Asistencia › Horarios, Permisos y Feriados | La semana de cada persona, cinco semanas de permisos y los feriados del año. Prototipo aprobado el 2026-12-23: `web-horarios.html` |
| Web, Personal › Adelantos | Lista, saldo y cuotas; registrar en tres pasos, aprobar y entregar. Prototipo aprobado el 2026-12-26: `web-adelantos.html` |
| Caja, «Mi caja» | El adelanto que espera en esa caja y la firma de quien lo recibe. Prototipo aprobado el 2026-12-26: vistas `adelanto` de `pos-caja.html` |
| Web, Sueldos y Reglas, quincena | Encenderla en Reglas; en Sueldos, cuánto recibe cada quien el 15 y quién no la quiere. Prototipo aprobado el 2026-12-26 |
| Web, Sueldos | Líneas automáticas con su detalle y su ajuste; en Reglas, días del mes, tolerancia y tasas |
| Web, Asistencia, con ajuste en soles encendido | El encargado ve ahí los montos de esas líneas, en el mes de `web-asistencia.html`, y los cambia con un motivo; no entra a Sueldos. Dibujado el 2026-12-26, por aprobar |
| Web, Administración › Perfiles y permisos | Los dos ajustes, su tope y la advertencia. Dibujado el 2026-12-26 en `web-perfiles.html`, por aprobar |
| Web, Administración › Dispositivos | Periféricos por sucursal, en la pestaña «Para marcar asistencia». Dibujado el 2026-12-26: `web-formas-de-marcar.html`, por aprobar |

## 9. Entrega
| Cuándo | Qué |
|---|---|
| Enero de 2027 | Respuestas del contador, RR. HH. y supervisores; requisitos en `docs/01`. El ADR-027 (módulo `workforce`) ya está aceptado |
| Desde el Sprint 7 | Fórmulas de §5 como dominio puro, con las tablas del contador, junto al motor de remuneraciones |
| Sprint 9 | `employee` nace en `workforce` y todo el personal recibe PIN |
| Sprint 15 (19/07 al 30/07) | Nada: es el soporte tras la salida, con Fiestas Patrias y la recomendación de congelar cambios |
| Sprint 16 (02/08 al 13/08) | Horarios, dispositivo maestro, lector de códigos, días y correcciones |
| Sprint 17 (16/08 al 27/08) | Cálculo, ajustes delegables, horas extra, adelantos, tarjetas e importación del reloj |
| Septiembre | Prueba: se marca, se revisa y se compara, pero no se descuenta |
| Cierre de octubre | Primera liquidación con descuentos automáticos |

Si el Sprint 17 no alcanza, las tarjetas y la importación del reloj pasan al siguiente, porque son opcionales **(propuesta)**.

**Costo:** el escáner de documentos y la extracción (Sprints 16 y 17, prioridad S) y lo que les sigue se atrasan dos sprints. ERP 1.0 no cambia: hasta octubre se usan los ajustes a mano.

## 10. Preguntas abiertas
| Pregunta | Quién | Qué cambia |
|---|---|---|
| ¿Se pueden usar días reales para descontar, y vale el mismo divisor para horas extra? | Contador | §5.1 |
| ¿Qué fracción del descanso semanal se pierde por una falta? | Contador | §5.2 |
| ¿Cómo se pagan horas extra y feriados a quien gana solo comisión, y qué base usa el mixto? | Contador | §5.2 |
| ¿Un feriado trabajado suma dos días de pago o uno? | Contador | §5.2 |
| ¿Qué porcentaje del fijo va en la quincena? Es opcional (H-23); se propone 40 % | Negocio | §5.2 y el motor desde el Sprint 7 |
| ¿Hay turnos partidos? Lo que rota cada semana ya se cubre con el horario de una sola semana | RR. HH. | Modelo del horario |
| ¿Vale el aviso de 48 horas a la semana, el pago del descanso médico y la lista de feriados del año? | Contador | §4.3 |
| ¿Qué datos exactos debe tener el registro de asistencia? | Contador | RF-ASI-10 |
| ¿Hay ya un reloj o lector? ¿De qué marca? | RR. HH. | Orden y adaptador de §4 |
| ¿Dónde marca la oficina central? | RR. HH. | Si hace falta otro dispositivo maestro |
| ¿El ajuste en soles también lleva un tope? Hoy no tiene; gerencia lo ve al aprobar | Negocio | §5.5 y los límites del perfil |
| ¿Tolerancia de 5 minutos y tope de 50 % para cuotas? | Negocio | Valores iniciales |

## 11. Queda a criterio de quien construye
Nombres finales de tablas y campos, forma de los contratos, disposición de las pantallas (la aprueba el prototipo) y librería para leer tarjetas.
