# Guion de almacenero

- **Tiempo:** 60 min
- **Equipos:** celular y laptop
- **Prepárese:** lea [guia-para-quien-dirige.md](guia-para-quien-dirige.md).
- La persona hace de **Pedro Huamán**, almacenero de la tienda de Miraflores.
- Antes de la tarea 2, diga: «En esta muestra, tocar el recuadro grande es como leer un código con la cámara».

| Parte | Minutos |
|---|---|
| Bienvenida | 5 |
| Preguntas de su trabajo | 5 |
| Tareas | 39 |
| Reglas y despedida | 11 |

## Preguntas de su trabajo
1. Cuénteme la última vez que llegó mercadería. ¿Qué revisó y dónde lo anotó?
2. ¿Cada cuánto cuentan los productos? ¿Quiénes cuentan?
3. Cuénteme la última vez que algo faltó o llegó roto.

## Tareas

### 1. ¿Cuántos hay? (3 min)
- **Abra antes:** `app/app-inventario.html`
- **Lea:** «Le preguntan cuántos Galaxy A55 hay en su tienda y cuántos en las otras. Averígüelo».
- **Se logra cuando:** dice 5 en Miraflores, 0 en Centro y 10 en San Isidro.
- **Mire:** ¿qué escribe? Hay que tocar la tecla de buscar del teclado; ¿lo descubre?

### 2. Recibir lo que mandó otra tienda (5 min)
- **Abra antes:** `app/app-inventario.html`
- **Lea:** «Llegó la caja que mandó la tienda Centro. Ya leyó 2 productos. Lea uno más. Lo último no vino en la caja. Termine de recibir».
- **Se logra cuando:** sale «Recibiste 3 productos» y dice que falta 1.
- **Mire:** ¿nota qué falta? ¿Entiende qué pasa con lo que no llegó? ¿A quién avisaría?
- **Solo para usted:** «Recibir», un toque en el recuadro, «Recibir 3 de 4», «Recibir 3».

### 3. Enviar lo que pide otra tienda (4 min)
- **Abra antes:** `app/app-inventario.html`
- **Lea:** «La tienda Centro le pidió 3 productos. Envíeselos».
- **Se logra cuando:** sale «En camino a Centro».
- **Mire:** ¿encuentra el pedido? ¿Entiende qué falta leer?
- **Solo para usted:** «Centro te pide 3», un toque en el recuadro, «Enviar 3 productos».

### 4. Contar (8 min)
- **Abra antes:** `app/app-inventario.html`
- **Lea primero:** «Cuente las computadoras y los monitores de la tienda. Hay 5 cajas. Lea cada una y termine».
- **Se logra cuando:** sale «Todo cuadra» y toca «Guardar conteo».
- **Recargue y lea después:** «Ahora cuente los accesorios. De cargadores Samsung hay 7. Anótelo y dígame cuándo está listo».
- **Se logra cuando:** la pantalla dice 7.
- **Mire:** ¿busca cuántos debería haber? En los accesorios hay que tocar «+» una vez por cada unidad: ¿intenta escribir el número? ¿Se cansa o se pierde?
- **Solo para usted:** «Contar», «Computadoras», 5 toques, «Terminar», «Guardar conteo». Después «Contar», «Accesorios», 6 toques en «+».
- **Si sobra tiempo:** abra `app/app-inventario.html?vista=contar-duda` y pregunte: «¿Qué le está diciendo? ¿Qué haría?».

### 5. Llegó una compra (10 min)
- **Abra antes:** `app/app-recepcion.html`
- **Lea:** «Llegó hoy la compra de Intcomex. Recíbala. Uno de los Galaxy A55 tiene la caja rota. De los cargadores llegaron 9, no 10».
- **Se logra cuando:** sale «Ya está en tu stock», con 14 unidades que entraron y 1 que falta.
- **Mire:** ¿marca el dañado en el equipo correcto? ¿Pone la foto? ¿Revisa las diferencias antes de terminar? ¿Entiende por qué entran 14 y no 15?
- **Solo para usted:** «Intcomex», «Escanea para empezar», 4 toques en el recuadro. En cualquiera: «Llegó dañado», «Caja rota», «Agregar» la foto y «Guardar». «Seguir». «Motorola G84», 2 toques, «Seguir». «Cargador Samsung», quitar uno, «Guardar». «Revisar y terminar», «Recibir 15 unidades».

### 6. Se malogró un equipo (5 min)
- **Equipo:** laptop
- **Abra antes:** `web/web-inventario.html`
- **Lea:** «Se cayó un Redmi Note 13 Pro de su tienda y ya no se puede vender. Déjelo anotado».
- **Se logra cuando:** sale «Ajuste enviado. El stock cambia cuando lo aprueben».
- **Mire:** ¿entra al producto o busca en otro lado? ¿Sabe cuál equipo elegir? ¿Entiende que falta que otra persona lo apruebe?
- **Solo para usted:** buscar «redmi», abrir el producto, «Registrar ajuste», «Dañado», cualquier equipo, «Enviar para aprobar».

### 7. Pedir a otra tienda (4 min)
- **Equipo:** laptop
- **Abra antes:** `web/web-inventario.html`
- **Lea:** «Un cliente quiere una funda de silicona para el Galaxy S21 y en su tienda no hay. Pida una a otra tienda».
- **Se logra cuando:** sale «Pedido enviado a San Isidro».
- **Mire:** ¿busca en «Traslados»? ¿Entiende esa palabra?
- **Solo para usted:** «Traslados», «Pedir traslado», elegir la funda, «Pedir 1».

## Reglas por confirmar
Haga la pregunta; no lea la regla hasta que responda. El detalle está en [reglas-por-confirmar.md](reglas-por-confirmar.md).

1. ¿Puede ver hoy cuánto hay en las otras tiendas? ¿Para qué le sirve? → R-15
2. Si algo no llega en un envío entre tiendas, ¿qué hacen? ¿Hasta cuándo lo esperan? → R-16
3. Cuando el conteo no cuadra, ¿quién decide que se corrija? → R-17
4. Si se malogra o se pierde algo, ¿quién lo anota y quién lo aprueba? → R-18
5. ¿Qué hacen si el proveedor manda de más, o si algo llega roto? → R-21
6. ¿Ve usted cuánto costó lo que recibe? ¿Lo necesita? → R-23
