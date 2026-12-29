# Guion de cajero

- **Tiempo:** 60 min
- **Equipo:** tablet acostada
- **Prepárese:** lea [guia-para-quien-dirige.md](guia-para-quien-dirige.md). Imprima las tarjetas del final.
- La persona hace de **Lucía Vargas**, de la Caja 2. Usted hace de **Patricia**, su supervisora, cuando la pantalla pida el PIN de Patricia.

| Parte | Minutos |
|---|---|
| Bienvenida | 5 |
| Preguntas de su trabajo | 5 |
| Tareas | 39 |
| Reglas y despedida | 11 |

## Preguntas de su trabajo
1. Cuénteme cómo fue la última vez que abrió la caja. ¿Qué hizo primero?
2. ¿Qué es lo que más le demora al cobrar?
3. Cuénteme la última vez que la caja no cuadró. ¿Qué pasó después?

## Tareas

### 1. Abrir la caja (5 min)
- **Abra antes:** `app/pos-caja.html`
- **Entregue:** tarjeta A
- **Lea:** «Es lunes y empieza su turno. En el cajón hay lo que dice la tarjeta. Deje la caja lista para vender».
- **Se logra cuando:** queda anotado S/ 190 y sale la pantalla «Escanea el producto».
- **Mire:** ¿cuenta antes de responder si están los S/ 200? ¿Entiende que debe llamar a su supervisora?
- **Solo para usted:** «Hay otro monto», 3 billetes de 50, 2 de 20, «Abrir caja». Usted pone el PIN de Patricia.

### 2. Una venta corta (5 min)
- **Abra antes:** `app/pos-venta.html`
- **Entregue:** tarjeta B
- **Lea:** «Un cliente se lleva dos cables USB-C de un metro y paga con un billete de S/ 100. Usted lo atendió. No tiene el lector a la mano».
- **Se logra cuando:** sale «Entrega el vuelto S/ 22.00».
- **Mire:** ¿busca por nombre o por dibujo? ¿Entiende por qué le piden su PIN si ya está en la caja? ¿Dice bien el vuelto?
- **Solo para usted:** «Buscar», escribir «cable», tocar el cable, «+», «Cobrar», «Efectivo», «S/ 100», la foto de Lucía, PIN, «Confirmar venta». Son 8 toques. La meta de 5 (RNF-12) se cuenta desde que el producto ya está en la pantalla: «Cobrar», «Efectivo», el monto, la foto y «Confirmar venta».

### 3. Un celular, con dos formas de pago (8 min)
- **Abra antes:** `app/pos-venta.html`
- **Entregue:** tarjetas B y C
- **Lea:** «Un cliente se lleva este iPhone 15. En esta muestra, tocar el dibujo del lector es como pasar la caja por el lector. El cliente le da su DNI. Paga S/ 1 000 en efectivo y lo demás con tarjeta. Lo vendió Diego, que está a su lado».
- **Se logra cuando:** sale «Venta lista», con S/ 1 000.00 en efectivo, S/ 2 599.00 en tarjeta y el nombre de Diego.
- **Mire:** ¿entiende que debe leer dos veces, el producto y su IMEI? ¿Encuentra cómo cobrar solo una parte? ¿Sabe cuánto falta?
- **Solo para usted:** dibujo, dibujo, «Cobrar», DNI, «Efectivo», «Otro monto», 1000, «Recibir», «Tarjeta», «Ya pasó», la foto de Diego, PIN, «Confirmar venta».

### 4. Una factura (5 min)
- **Abra antes:** `app/pos-venta.html`
- **Entregue:** tarjetas B y D
- **Lea:** «Una clienta lleva una funda MagSafe transparente. Quiere factura para su empresa. Paga con Yape y el pago ya llegó. La vendió Diego».
- **Se logra cuando:** sale «Venta lista» y dice Estudio Andes con su RUC.
- **Mire:** ¿pide la factura antes de cobrar? En esta venta, «Cobrar» pasa directo al pago. ¿Encuentra cómo volver al cliente?
- **Solo para usted:** buscar la funda, tocar «Cliente» en la boleta, «Es factura», RUC, «Yape o Plin», «Ya llegó el pago», la foto de Diego, PIN, «Confirmar venta».

### 5. Se fue internet (5 min)
- **Abra antes:** `app/pos-venta.html?vista=sin-internet`
- **Entregue:** tarjeta B
- **Lea:** «Mire la pantalla. ¿Qué está pasando? Ahora atienda: un cliente se lleva un cargador Anker y paga con Yape. Usted lo vendió».
- **Se logra cuando:** dice que puede seguir vendiendo y sale «Venta lista».
- **Mire:** ¿nota que no hay internet? ¿Mira el pago en el celular del cliente? ¿Entiende qué pasa después con la boleta? ¿Nota que arriba ahora faltan enviar 6 ventas?
- **Solo para usted:** «Buscar», «anker», «Cobrar», «Yape o Plin», «Ya pagó», la foto de Lucía, PIN, «Confirmar venta».

### 6. Sacar dinero (3 min)
- **Abra antes:** `app/pos-caja.html?vista=mi-caja`
- **Lea:** «Su supervisora le pide S/ 30 de la caja para comprar útiles. Déjelo anotado».
- **Se logra cuando:** sale «Salieron S/ 30.00».
- **Mire:** ¿elige para qué es? ¿Entiende que debe firmar la supervisora?
- **Solo para usted:** 30, «Útiles», «Sacar». Usted pone el PIN de Patricia.

### 7. Cerrar la caja (8 min)
- **Abra antes:** `app/pos-caja.html?vista=mi-caja`
- **Entregue:** tarjeta E
- **Lea:** «Terminó el día. Contó el dinero y es lo que dice la tarjeta. Cierre la caja. Si algo no cuadra, recuerde que en la mañana dio mal un vuelto. Deje S/ 200 para mañana».
- **Se logra cuando:** sale «Caja cerrada», con S/ 3 692.00 para Patricia y S/ 200.00 en la caja.
- **Mire:** ¿busca cuánto debería haber mientras cuenta? ¿Qué hace al ver «Faltan S/ 10.00»: cuenta otra vez o sigue? ¿Revisa la tarjeta y Yape?
- **Solo para usted:** «Cerrar caja», contar, «Seguir», «Di mal un vuelto», «Cerrar caja». Usted pone el PIN de Patricia.

## Reglas por confirmar
Haga la pregunta; no lea la regla hasta que responda. El detalle está en [reglas-por-confirmar.md](reglas-por-confirmar.md).

1. ¿Cuánto descuento puede dar sin pedir permiso? ¿Qué hace si el cliente quiere más? → R-01
2. ¿En qué ventas pide el DNI? → R-03
3. ¿Cómo se sabe hoy quién vendió? → R-04
4. ¿Qué hacen cuando se va internet? ¿Aceptan Yape o transferencia? → R-09
5. ¿Quién está presente cuando abre y cierra la caja? ¿Quién firma? → R-12
6. Cuando cuenta el dinero, ¿ya sabe cuánto debería haber? → R-13
7. ¿Cuánto dinero queda en la caja de un día para otro? ¿Para qué se saca dinero durante el día? → R-14

## Tarjetas para entregar
> **Tarjeta A.** En el cajón hay: 3 billetes de S/ 50 y 2 billetes de S/ 20.

> **Tarjeta B.** Este es el PIN para hoy: **4 8 2 9 1 5**. No es de nadie. No use el suyo.

> **Tarjeta C.** DNI del cliente: **45871236**

> **Tarjeta D.** RUC de la empresa: **20999000127**

> **Tarjeta E.** Contó esto:
>
> | Billetes | Cuántos | Monedas | Cuántas |
> |---|---|---|---|
> | S/ 200 | 6 | S/ 5 | 10 |
> | S/ 100 | 18 | S/ 2 | 9 |
> | S/ 50 | 10 | S/ 1 | 8 |
> | S/ 20 | 12 | S/ 0.50 | 8 |
> | S/ 10 | 7 | S/ 0.20 | 5 |
> | | | S/ 0.10 | 10 |
