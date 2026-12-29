# Reglas del negocio por confirmar

Son reglas que los documentos o los prototipos ya dan por hechas. Aquí no hay ninguna nueva.

**Cómo usarla:** haga primero la pregunta abierta. Lea la columna «Qué dice hoy» solo después de escuchar la respuesta. Anote la respuesta en la [hoja de resultados](hoja-de-resultados.md), con el número de la regla.

- **Solo prototipo** quiere decir que la regla se ve en la pantalla, pero no está en `docs/01` ni en `docs/02`.
- **Se contradice** quiere decir que un documento y un prototipo dicen cosas distintas. Alguien debe decidir.

## Vender
| N.º | Pregunta | Qué dice hoy | De dónde sale | A quién |
|---|---|---|---|---|
| R-01 | ¿Cuánto descuento puede dar cada puesto sin pedir permiso? | Cajero 5 %, supervisor 15 %, gerente 30 %. Si pasa, aprueba alguien con un límite mayor | `docs/02` §3.2, RF-SEC-05, RN-06 | Cajero, supervisor, administrador, gerencia |
| R-02 | Cuando hay descuento, ¿el precio queda con céntimos o en soles enteros? | En soles enteros, al sol más cercano, con cualquier forma de pago | RF-POS-04 | Gerencia |
| R-03 | ¿En qué ventas se pide el nombre y el DNI? | Cuando la boleta pasa de S/ 700 | ADR-017, CU-14 (4a) | Cajero: qué hace hoy. Contador: si es correcto |
| R-04 | ¿Cómo se comprueba quién vendió? | Cada vendedor pone su PIN en cada venta, también si es la misma persona que cobra. Vale 5 minutos | RF-SEC-13, RN-20 | Cajero, vendedor, gerencia |
| R-05 | Si alguien se equivoca varias veces con su PIN, ¿qué debe pasar? | Con 5 errores seguidos se bloquea en esa caja y lo desbloquea un supervisor. Con 8 errores en un día se bloquea en todas y solo lo levanta la propia persona, entrando con su cuenta | RF-SEC-14, ADR-012 | Vendedor, supervisor |
| R-06 | Cuando venden dos, ¿cómo se reparte y quién lo decide? | Suma 100 %. En la pantalla empieza en mitad y mitad, y cambia de 10 en 10 | RN-17. Lo de 10 en 10 es solo prototipo | Vendedor, gerencia |
| R-07 | ¿Quién puede ver cuánto ganó el vendedor por una venta? | Sale en la caja al terminar y se borra solo. La empresa puede ocultarlo | RF-REM-14 | Vendedor, gerencia |
| R-08 | ¿Cuánto tiempo se guarda un producto para un cliente que está en la caja? | 15 minutos; después queda libre para otra venta | RF-INV-08 | Gerencia |
| R-29 | ¿Hasta qué monto puede cada puesto anular una venta o aprobar una devolución? | Supervisor S/ 3 000; gerente S/ 20 000 | RF-SEC-05 dice que hay límites. Los montos son solo prototipo | Supervisor, administrador, gerencia |

## Vender sin internet
| N.º | Pregunta | Qué dice hoy | De dónde sale | A quién |
|---|---|---|---|---|
| R-09 | Sin internet, ¿se acepta Yape, Plin o transferencia? ¿Quién lo revisa después? | Se aceptan y quedan por revisar. Los revisa el supervisor | RF-OFF-05, `docs/02` §4.2 | Cajero, supervisor, gerencia |
| R-10 | ¿Cuánto tiempo y hasta qué monto se puede vender sin internet? | 12 horas como máximo. Dice que hay un monto máximo, pero **no dice cuál** | RF-OFF-08 | Gerencia |
| R-11 | Si se acaban las boletas guardadas para vender sin internet, ¿se sigue vendiendo? | Hay dos caminos: dar un papel interno, si la norma lo permite, o dejar de vender. La pantalla deja de vender | CU-02 (3a) | Contador, gerencia |

## Caja
| N.º | Pregunta | Qué dice hoy | De dónde sale | A quién |
|---|---|---|---|---|
| R-12 | ¿Quién firma al abrir, al cerrar y al sacar dinero? ¿Qué pasa si esa persona no está? | Al cerrar firma el supervisor. En la pantalla también firma al abrir y al sacar, pero no al poner dinero | CU-10 para el cierre. Lo demás es solo prototipo | Cajero, supervisor, gerencia |
| R-13 | ¿Quien cuenta el dinero debe saber antes cuánto debería haber? | No. La diferencia sale al terminar de contar | Solo prototipo (`pos-caja.html`) | Cajero, supervisor, gerencia |
| R-14 | ¿Cuánto queda en la caja para mañana? ¿Para qué se saca dinero? ¿Por qué suele faltar? | Quedan S/ 200, otro monto o nada. Se saca para movilidad, pagar un envío, útiles o entregar dinero. Motivos de diferencia: «Di mal un vuelto», «Cobré mal» y «No sé» | Solo prototipo. RF-FIN-02 pide anotar lo que entra y sale | Cajero, supervisor, gerencia |

## Inventario
| N.º | Pregunta | Qué dice hoy | De dónde sale | A quién |
|---|---|---|---|---|
| R-15 | ¿El almacenero debe ver cuánto hay en las otras tiendas? | Sí, para saber a quién pedir | Solo prototipo: «Propuesta» en `web-inventario.html` | Almacenero, gerencia |
| R-16 | Si algo no llega en un envío entre tiendas, ¿qué se hace y hasta cuándo se espera? | Sigue en camino hasta que llegue. **No dice hasta cuándo** | Solo prototipo: «propuesta» en `app-inventario.html` | Almacenero, gerencia |
| R-17 | ¿Quién aprueba corregir el stock después de un conteo? | El gerente. El supervisor no puede. Nadie aprueba lo que él mismo contó | `docs/02` §3.2, RF-INV-07, RN-26 | Almacenero, supervisor, gerencia |
| R-18 | ¿Quién anota que algo se malogró, se perdió o apareció? | **Se contradice.** En la pantalla lo anota el almacenero. En la lista de permisos de su puesto no aparece | `web-inventario.html` y `docs/02` §3.2 | Almacenero, gerencia |
| R-19 | ¿Cuándo y a quién se avisa que un producto se acaba? | Al llegar al mínimo de cada tienda: al celular, de 8 a. m. a 9 p. m., y un correo a las 8 a. m. El mínimo lo fija el comprador. Sin movimiento son más de 90 días | RF-INV-09, RN-41, `specs/003` | Comprador, gerencia |

## Compras
| N.º | Pregunta | Qué dice hoy | De dónde sale | A quién |
|---|---|---|---|---|
| R-20 | ¿Hasta qué monto aprueba cada puesto una compra? | **Se contradice.** En la pantalla, el comprador aprueba hasta S/ 5 000 lo que pidió otra persona, y el gerente hasta S/ 50 000. `docs/02` pone un límite al comprador sin decir cuánto, y al gerente solo le deja hacer borradores. Nadie aprueba su propia compra | `web-compras.html`, `docs/02` §3.2, RF-PUR-03, RN-26 | Comprador, gerencia |
| R-21 | Si llega de más o algo llega roto, ¿quién decide y qué se hace? | Lo que sobra lo aprueba otra persona. Lo roto no entra para vender: se da de baja o vuelve al proveedor | CU-04 | Almacenero, comprador, gerencia |
| R-22 | Si la factura no coincide con lo que llegó, ¿se registra igual? | Se registra, pero con un motivo | Solo prototipo. RF-PUR-08 pide registrar la factura | Comprador, contador |
| R-23 | ¿Quién puede ver cuánto cuesta cada producto? | Solo quien tenga ese permiso. El almacenero no lo ve al recibir | RF-CAT-11 y `app-recepcion.html` | Almacenero, comprador, gerencia |

## Accesos
Las de esta parte que están en `specs/007` ya se aprobaron. Se pregunta para saber si funcionan en el día a día.

| N.º | Pregunta | Qué dice hoy | De dónde sale | A quién |
|---|---|---|---|---|
| R-24 | ¿Quién debe usar un código del celular para entrar? | Quien pueda hacer cosas delicadas, como administrador, gerente y contador. Los demás eligen. En la misma computadora se puede no pedir por 7 días | RF-SEC-02 | Administrador, gerencia |
| R-25 | ¿Cómo debe ser una contraseña y cuánto sirve la primera? | 8 caracteres o más y sin el nombre de usuario. La primera vence en 24 horas y se ve una sola vez | RF-SEC-09, `specs/007` (CU-19-E18) | Administrador |
| R-26 | ¿Cuánto tiempo puede quedar abierta una cuenta sin usarse? | 30 minutos en la computadora. En la caja, el turno dura 12 horas como máximo | RNF-09 | Administrador, gerencia |
| R-27 | ¿Quién aprueba una tablet o un celular nuevo? | El administrador, con un código que sirve una vez. La pantalla agrega tres palabras para comprobar por teléfono, y el código vence en 15 minutos | `docs/02` §3.1. Las palabras y los 15 minutos son solo prototipo | Administrador |
| R-28 | ¿Quién más puede cambiar lo que hace cada puesto? ¿Se debe escribir por qué? | A quien el administrador elija, en todas o en algunas tiendas. El motivo es obligatorio | RF-SEC-17, RF-SEC-20 | Administrador, gerencia |

## Para el contador
Envíele por escrito R-03, R-11 y R-22. `docs/01` §2.2 pide validar las reglas de impuestos con un contador antes del Sprint 10. La gente de tienda cuenta cómo lo hace hoy, pero no decide estas reglas.
