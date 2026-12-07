# Feature Specification: Catálogo, precios y garantías (RF-CAT, Sprints 4 y 5)

**Feature Branch**: `feat/rf-cat-catalogo` (carpeta `specs/004-rf-cat-catalogo`)

**Created**: 2026-12-07

**Status**: Aprobada por la persona responsable del proyecto el 2026-12-07, con el prototipo `web-catalogo.html` y los cinco puntos de Assumptions. El mismo día pidió corregir FR-006 para que agregar un dato no apague variantes con stock; FR-006, RF-CAT-E59 y RF-CAT-E60 esperan su visto bueno.

**Input**: User description: "Catálogo y precios (RF-CAT-01 a 12, Sprint 4; costo, ganancia y stock en la ficha desde el Sprint 5), según el prototipo aprobado prototipos-v2/web-catalogo.html."

**Cubre**: RF-CAT-01 a RF-CAT-12; RN-05 (días para «por vencer»), RN-11 (costo), RN-12 (tipo de cambio), RN-23, RN-24 y RN-27; RF-WAR-02 en lo que toca a la política; RF-SEC-15 y RF-SEC-16 (permisos del módulo Catálogo); RNF-22, RNF-23 y RNF-29; diseño en `docs/02` §2.1, §2.4 y §3.2. Prototipo: `prototipos-v2/web-catalogo.html` (40 vistas, marcos de Figma en `docs/README.md`).

**Por qué**: todo lo demás (inventario, compras, ventas, garantías) trabaja sobre los productos. Con un solo catálogo, la tienda sabe qué vende, a cuánto y con qué garantía, y nadie cambia un precio sin tener permiso.

## User Scenarios & Testing *(mandatory)*

Formato de los escenarios: **Dado** / **Cuando** / **Entonces**, con ID `RF-CAT-E<n>` que cada prueba debe citar. Datos de ejemplo, con fecha 22/02/2027:

- Elena Paredes, Administradora, con todos los permisos del catálogo.
- Jorge Ramos, Comprador, con `product:view`, `product:create`, `product:edit` y `product:export`.
- Ana Torres, Supervisora, solo con `product:view`.
- Producto «iPhone 15» con cuatro variantes; la de 128 GB negro tiene el código IP15-128-NG, precio Público S/ 3 599.00 y Mayorista US$ 760.00 sin IGV.
- Tipo de cambio del día: 3.742.

### User Story 1 - Encontrar un producto y ver sus datos (Priority: P1)

Cualquier persona con acceso al catálogo busca por nombre, código, código de barras o color, filtra por categoría y marca, y ve la etiqueta de precio y los datos del producto.

**Why this priority**: es la consulta que usan todas las áreas y la base de las demás historias.

**Independent Test**: con 19 productos activos y uno inactivo, buscar, filtrar, pasar de página y entrar con tres personas de distintos permisos.

**Acceptance Scenarios**:

1. **RF-CAT-E1** **Dado** el catálogo, **Cuando** Ana escribe «iphone azul», **Entonces** ve el iPhone 15 con la variante azul que coincide, su código y su precio; las mayúsculas y las tildes no importan.
2. **RF-CAT-E2** **Dado** el catálogo, **Cuando** Ana escanea el código de barras de una variante, **Entonces** ve ese producto y la etiqueta muestra esa variante.
3. **RF-CAT-E3** **Dado** el filtro de categoría «Computadoras», **Cuando** Ana lo aplica, **Entonces** ve también los productos de Laptops y Monitores, que están dentro de ella.
4. **RF-CAT-E4** **Dado** que el Galaxy S24 FE está inactivo, **Cuando** Ana abre el catálogo, **Entonces** no lo ve; **Cuando** enciende «Ver inactivos», **Entonces** aparece.
5. **RF-CAT-E5** **Dado** que nada coincide con «galaxy s30», **Cuando** Ana lo busca, **Entonces** ve «Ningún producto coincide» y el botón «Ver todos».
6. **RF-CAT-E6** **Dado** que Ana solo tiene `product:view`, **Cuando** abre el catálogo, **Entonces** no ve botones para crear, importar ni editar; y si su sesión envía igual un cambio, el servidor lo rechaza y no cambia nada.

---

### User Story 2 - Crear un producto paso a paso (Priority: P1)

Elena o Jorge crean un producto en cinco pasos: categoría, datos, variantes, precios, y fotos con garantía. Quien no puede cambiar precios se salta ese paso.

**Why this priority**: sin productos no hay inventario ni ventas.

**Independent Test**: crear un celular con dos variantes como Elena y otro como Jorge, y probar los errores de cada paso.

**Acceptance Scenarios**:

1. **RF-CAT-E7** **Dado** que Elena crea un producto, **Cuando** elige la categoría Celulares, **Entonces** el control de cada unidad queda propuesto en «Dos IMEI» y puede cambiarlo a sin serie, serie o un IMEI.
2. **RF-CAT-E8** **Dado** el paso de variantes, **Cuando** Elena enciende 128 GB, 256 GB y Negro, **Entonces** se forman dos variantes, cada una con un código propuesto que puede cambiar.
3. **RF-CAT-E9** **Dado** que el nombre está vacío, **Cuando** Elena toca «Siguiente», **Entonces** sigue en el mismo paso, con «Escribe el nombre.» junto al campo.
4. **RF-CAT-E10** **Dado** el paso de precios, **Cuando** Elena escribe el precio Público, **Entonces** el precio Web toma el mismo valor mientras no lo cambie a mano; y si deja el Público en 0, ve «Falta el precio.» y no avanza.
5. **RF-CAT-E11** **Dado** que Jorge no tiene `price:edit`, **Cuando** crea un producto, **Entonces** ve cuatro pasos, sin el de precios; el producto queda creado como «Sin precio» y la pantalla le dice que el Administrador debe ponerlo.
6. **RF-CAT-E12** **Dado** que Elena toca «Crear producto» y la respuesta se pierde, **Cuando** el sistema reintenta, **Entonces** queda un solo producto.
7. **RF-CAT-E13** **Dado** que falta el valor «1 TB» en Almacenamiento, **Cuando** Jorge lo agrega desde el paso de variantes, **Entonces** puede usarlo en ese momento y queda disponible para los demás productos.

---

### User Story 3 - Editar un producto por partes (Priority: P1)

Elena o Jorge abren un producto y cambian una parte a la vez: datos, variantes, precios, garantía o fotos. Nada se aplica hasta guardar.

**Why this priority**: los productos cambian de color, código o foto todo el tiempo; los códigos repetidos causan ventas equivocadas.

**Independent Test**: editar el iPhone 15, agregar y quitar un color, repetir un código a propósito y guardar desde dos sesiones a la vez.

**Acceptance Scenarios**:

1. **RF-CAT-E14** **Dado** el iPhone 15 con los colores negro y azul, **Cuando** Jorge enciende Rosado y guarda, **Entonces** se agregan sus variantes y las anteriores conservan sus códigos y precios.
2. **RF-CAT-E15** **Dado** que una variante ya se guardó antes, **Cuando** Jorge apaga su color, **Entonces** la variante queda inactiva y no se borra; si lo vuelve a encender, recupera sus códigos.
3. **RF-CAT-E16** **Dado** que el código IP15-128-NG ya existe, **Cuando** Jorge lo escribe en otra variante, **Entonces** ve «Ya es de iPhone 15 128 GB negro.» y no puede guardar.
4. **RF-CAT-E17** **Dado** un código de barras con el último dígito mal, **Cuando** Jorge lo escribe, **Entonces** ve «Revisa los números.» y no puede guardar.
5. **RF-CAT-E18** **Dado** que Jorge y Elena abrieron el mismo producto, **Cuando** Jorge guarda primero y después guarda Elena, **Entonces** el cambio de Elena no se aplica, ve quién lo cambió y a qué hora, y puede cargar esa versión.
6. **RF-CAT-E19** **Dado** que el producto ya tuvo movimientos de inventario, **Cuando** Jorge intenta cambiar cómo se controla cada unidad, **Entonces** el sistema no lo permite y le dice que el producto ya tiene unidades registradas.
7. **RF-CAT-E59** **Dado** que el iPhone 15 no usa Memoria y tiene 9 unidades, **Cuando** Jorge enciende «8 GB», **Entonces** ve «Tus variantes pasan a ser 8 GB y conservan su stock.»; al guardar, siguen activas con su nombre nuevo, como «128 GB negro 8 GB», y con los mismos códigos, precios y unidades. Si también enciende «12 GB», se agregan variantes nuevas para ese valor.
8. **RF-CAT-E60** **Dado** que «8 GB» es el único valor de Memoria que usa el iPhone 15, **Cuando** Jorge lo apaga y guarda, **Entonces** sus variantes pierden ese dato del nombre y siguen activas, con los mismos códigos, precios y unidades.

---

### User Story 4 - Poner y cambiar precios (Priority: P1)

Elena trabaja los precios de todas las variantes en una tabla con tres listas: Público, Mayorista y Web. Los productos sin precio salen primero.

**Why this priority**: un precio equivocado cuesta dinero en cada venta; sin precio no se vende.

**Independent Test**: poner el precio a un producto que lo espera, cambiar otros, registrar el tipo de cambio y comparar los montos en soles con un cálculo a mano.

**Acceptance Scenarios**:

1. **RF-CAT-E20** **Dado** que el Motorola Edge 50 está sin precio, **Cuando** Elena abre Precios, **Entonces** sale primero con «Falta el precio»; **Cuando** escribe S/ 1 499.00 en Público y guarda, **Entonces** ya se puede vender.
2. **RF-CAT-E21** **Dado** un producto sin precio Público, **Cuando** una venta pide su precio, **Entonces** el sistema responde que no tiene precio y no se puede vender.
3. **RF-CAT-E22** **Dado** el precio Mayorista US$ 760.00 sin IGV y el tipo de cambio 3.742, **Cuando** Elena lo mira, **Entonces** debajo ve S/ 3 355.83 con IGV.
4. **RF-CAT-E23** **Dado** que hoy no se registró el tipo de cambio, **Cuando** Elena abre Precios, **Entonces** ve el aviso «Falta el tipo de cambio de hoy para vender en dólares.» y los precios en dólares no muestran su monto en soles; al registrarlo, el aviso desaparece.
5. **RF-CAT-E24** **Dado** un precio que ya existía, **Cuando** Elena lo deja en 0 o escribe letras, **Entonces** ve «Escribe un precio» y no puede guardar.
6. **RF-CAT-E25** **Dado** que Elena cambia la lista Mayorista de dólares a soles, **Cuando** guarda, **Entonces** los montos quedan iguales y la pantalla le avisó antes que no se convierten.
7. **RF-CAT-E26** **Dado** que Jorge no tiene `price:edit`, **Cuando** abre la parte Precios de un producto, **Entonces** los ve sin poder cambiarlos; no tiene la sección Precios en el menú y el servidor rechaza cualquier cambio que envíe.

---

### User Story 5 - Definir garantías por producto, marca o categoría (Priority: P1)

Elena define los meses de garantía de tienda y del fabricante para una categoría, una marca o un solo producto.

**Why this priority**: cada venta crea su garantía con esta regla (RF-WAR-01); si está mal, la tienda promete lo que no puede cumplir.

**Independent Test**: definir las tres garantías, ver cuál vale en cada producto y cambiar una con ventas ya hechas.

**Acceptance Scenarios**:

1. **RF-CAT-E27** **Dado** que Accesorios tiene 3 meses, Samsung no tiene garantía propia y el Cargador Samsung 25 W tiene 6 meses, **Cuando** se consulta la garantía del cargador, **Entonces** es de 6 meses; la de la Funda Galaxy S21, que no tiene una propia, es de 3 meses.
2. **RF-CAT-E28** **Dado** que Lenovo tiene 24 meses del fabricante y Computadoras 12, **Cuando** se consulta la laptop Lenovo, **Entonces** son 24 meses del fabricante: la marca vale sobre la categoría.
3. **RF-CAT-E29** **Dado** que Laptops no tiene garantía propia, **Cuando** se consulta una laptop de una marca sin garantía, **Entonces** vale la de Computadoras, la categoría donde está.
4. **RF-CAT-E30** **Dado** que un iPhone se vendió ayer con 12 meses, **Cuando** Elena cambia hoy la garantía de Apple a 6 meses, **Entonces** la unidad vendida sigue con 12 y las ventas nuevas salen con 6.
5. **RF-CAT-E31** **Dado** que Elena escribe 30 meses de tienda, **Cuando** intenta guardar, **Entonces** el sistema lo rechaza: van de 0 a 24.

---

### User Story 6 - Organizar categorías, marcas y lo que se pide de cada una (Priority: P2)

Elena o Jorge crean categorías de hasta dos niveles, marcas, y eligen qué datos se piden al crear un producto de cada categoría.

**Why this priority**: la tienda puede empezar con las categorías iniciales; esto evita depender de un técnico cuando llega algo nuevo.

**Independent Test**: crear Relojes con sus datos, crear un producto ahí, renombrar la categoría y desactivar una marca.

**Acceptance Scenarios**:

1. **RF-CAT-E32** **Dado** que no existe Relojes, **Cuando** Jorge la crea dentro de Accesorios y enciende Color, **Entonces** al crear un reloj se pide el color.
2. **RF-CAT-E33** **Dado** que ya existe la marca «Samsung», **Cuando** Jorge crea «samsung», **Entonces** el sistema le dice que ya existe.
3. **RF-CAT-E34** **Dado** que Jorge desactiva una marca, **Cuando** alguien crea un producto, **Entonces** esa marca no aparece; los productos que ya la tienen se siguen vendiendo.
4. **RF-CAT-E35** **Dado** que Celulares ya tiene productos, **Cuando** Jorge intenta crear una categoría dentro de ella, **Entonces** el sistema le pide mover antes esos productos.

---

### User Story 7 - Desactivar y eliminar productos (Priority: P2)

Un producto que ya no se vende se desactiva. Solo se elimina el que se creó por error y nunca se usó.

**Why this priority**: evita vender lo descontinuado sin perder su historia.

**Independent Test**: desactivar y reactivar un producto con stock, y probar eliminar uno usado y otro sin uso.

**Acceptance Scenarios**:

1. **RF-CAT-E36** **Dado** que el iPhone 15 tiene 9 unidades, **Cuando** Jorge apaga su interruptor, **Entonces** el sistema le dice «Quedan 9 unidades y ya no se podrán vender.» y lo desactiva solo si lo confirma.
2. **RF-CAT-E37** **Dado** un producto inactivo, **Cuando** Jorge enciende su interruptor, **Entonces** vuelve a venderse con los mismos precios y códigos.
3. **RF-CAT-E38** **Dado** que el Galaxy S24 FE está inactivo y nunca tuvo movimientos, **Cuando** Elena lo elimina, **Entonces** sale del catálogo, queda en la auditoría y se puede recuperar.
4. **RF-CAT-E39** **Dado** un producto con ventas, stock o movimientos, **Cuando** alguien intenta eliminarlo, **Entonces** no ve el botón y el servidor lo rechaza (RN-27).

---

### User Story 8 - Importar productos desde Excel (Priority: P2)

Elena o Jorge suben una lista en Excel o CSV. El sistema separa las filas listas de las que hay que corregir, e importa solo las listas.

**Why this priority**: cargar a mano cientos de productos al inicio toma días.

**Independent Test**: subir un archivo con 248 filas, 6 de ellas con errores distintos; importarlo dos veces y como una persona sin permiso de precios.

**Acceptance Scenarios**:

1. **RF-CAT-E40** **Dado** un archivo con 248 filas y 6 con errores, **Cuando** Elena lo sube, **Entonces** ve «242 listos y 6 por corregir», con la fila, el producto y el problema de cada una, y todavía no se guardó nada.
2. **RF-CAT-E41** **Dado** esa revisión, **Cuando** Elena importa, **Entonces** se guardan 242 y puede descargar las 6 filas para corregirlas.
3. **RF-CAT-E42** **Dado** que «Actualizar los productos que ya existen» está encendido, **Cuando** Elena sube el mismo archivo otra vez, **Entonces** los productos se actualizan por su código y no se duplica ninguno; si está apagado, esas filas salen como «El código ya existe».
4. **RF-CAT-E43** **Dado** que Jorge no tiene `price:edit`, **Cuando** importa un archivo con precios, **Entonces** la revisión le avisa que los precios no se cargarán; los productos nuevos quedan «Sin precio» y los que ya existen conservan el suyo.

---

### User Story 9 - Cambiar precios por porcentaje (Priority: P2)

Elena sube o baja los precios de una lista, de una categoría o de una marca, revisa el resultado en la tabla y recién entonces guarda.

**Why this priority**: ahorra horas en una campaña o cuando sube el dólar; a mano también se puede.

**Independent Test**: bajar 15 % los celulares con y sin redondeo, comparar cada precio con un cálculo a mano, descartar y volver a hacerlo guardando.

**Acceptance Scenarios**:

1. **RF-CAT-E44** **Dado** que 7 precios Público de celulares están puestos, **Cuando** Elena baja 5 % con «A enteros», **Entonces** antes de aplicar ve «Precios que cambian: 7» y «3 599.00 a 3 419.00».
2. **RF-CAT-E45** **Dado** ese cambio en la tabla, **Cuando** Elena sale sin guardar, **Entonces** ningún precio cambió.
3. **RF-CAT-E46** **Dado** el precio S/ 3 599.00, **Cuando** Elena baja 15 % sin redondear a enteros, **Entonces** queda en S/ 3 059.15.
4. **RF-CAT-E47** **Dado** el campo de porcentaje, **Cuando** Elena escribe 0, 51 o «diez», **Entonces** ve «Escribe un porcentaje de 1 a 50.»; 7.5 se acepta.
5. **RF-CAT-E48** **Dado** que un producto está sin precio o inactivo, **Cuando** Elena aplica un porcentaje, **Entonces** ese producto no cambia.
6. **RF-CAT-E49** **Dado** que otra persona cambió uno de esos precios mientras Elena revisaba, **Cuando** Elena guarda, **Entonces** no se guarda ninguno y ve cuáles cambiaron.

---

### User Story 10 - Ver costo, ganancia y stock (Priority: P2, Sprint 5)

Con inventario funcionando, la ficha muestra las unidades por sucursal. Quien tiene el permiso enciende «Ver costo y ganancia» y ve cuánto gana con cada precio.

**Why this priority**: ayuda a no vender a pérdida; depende del costo y del stock del inventario, que llegan en el Sprint 5.

**Independent Test**: con entradas a distinto costo en dos sucursales, comparar costo, ganancia y unidades con un cálculo a mano, con tres personas de distintos permisos.

**Acceptance Scenarios**:

1. **RF-CAT-E50** **Dado** que el iPhone 15 de 128 GB negro cuesta S/ 2 675.00 sin IGV y se vende a S/ 3 599.00, **Cuando** Elena enciende «Ver costo y ganancia», **Entonces** ve «Ganas S/ 375.00 (12 %)»: 3 599.00 sin IGV son 3 050.00.
2. **RF-CAT-E51** **Dado** ese costo, **Cuando** Elena escribe S/ 3 059.00, **Entonces** ve «Pierdes S/ 82.63» en rojo y puede guardar igual.
3. **RF-CAT-E52** **Dado** que una variante nunca se compró, **Cuando** Elena mira su costo, **Entonces** ve «Sin costo aún».
4. **RF-CAT-E53** **Dado** que Elena baja 15 % los celulares, **Cuando** revisa el resumen, **Entonces** ve cuántos precios quedan por debajo del costo.
5. **RF-CAT-E54** **Dado** que Jorge no tiene `product_cost:view`, **Cuando** abre un producto, **Entonces** no ve el interruptor y el servidor no le envía ningún costo ni ganancia.
6. **RF-CAT-E55** **Dado** que Jorge trabaja en Miraflores y San Isidro, **Cuando** abre la parte Stock, **Entonces** ve las unidades de esas dos sucursales y su total, sin poder cambiarlas.

---

### User Story 11 - Dar facultades al Comprador y ver quién cambió qué (Priority: P2)

Elena le da a Jorge, con interruptores en Perfiles, permiso para cambiar precios, ver costos, cambiar garantías o eliminar. Cada producto guarda su historial.

**Why this priority**: el Administrador y el Comprador llevan el catálogo juntos; el historial evita discusiones.

**Independent Test**: dar y quitar cada facultad, entrar como Jorge y revisar el historial después de cambiar precios con y sin motivo.

**Acceptance Scenarios**:

1. **RF-CAT-E56** **Dado** que Elena enciende «Cambiar precios» en el perfil Comprador, **Cuando** pasa un minuto, **Entonces** Jorge ve la sección Precios y puede guardar; al apagarlo, deja de poder.
2. **RF-CAT-E57** **Dado** que Elena cambia un precio y escribe el motivo «Igualamos a la competencia», **Cuando** abre el historial del producto, **Entonces** ve la fecha, su nombre, el precio de antes y el de ahora, y el motivo.
3. **RF-CAT-E58** **Dado** que Elena cambia un precio sin escribir motivo, **Cuando** guarda, **Entonces** el cambio se aplica y el historial dice «Sin motivo».

---

### Edge Cases

- Dos variantes nuevas con el mismo código en un solo guardado: se marca la segunda y no se guarda ninguna.
- Código de un producto inactivo o eliminado: sigue ocupado, para que una búsqueda antigua no lleve a otro producto.
- Cambio de nombre de una variante (RF-CAT-E59 y E60): vale desde que se guarda; los comprobantes emitidos no cambian.
- Variante sin código de barras: se permite; la etiqueta dice «Falta el código de barras» y se busca por su código.
- Producto exonerado o inafecto: su precio no lleva IGV y la ganancia se calcula sobre el precio completo.
- Cambio de impuesto: vale para ventas nuevas; los comprobantes emitidos no cambian.
- Porcentaje con «A enteros» que deja un precio en 0: ese precio se marca con error y no se puede guardar.
- Tipo de cambio corregido el mismo día: vale para las ventas siguientes; las hechas conservan el suyo (RN-12).
- Producto sin garantía propia, ni de su marca, ni de su categoría: se muestra «Sin garantía de tienda».
- Todas las variantes de un producto inactivas: el producto no se vende aunque siga activo.
- Archivo de importación vacío, con otras columnas o demasiado grande: se rechaza completo con una frase que dice qué pasó.
- Dos filas del archivo con el mismo código: la segunda sale como «Código repetido en la fila N».
- La persona pierde un permiso mientras edita: al guardar, el servidor rechaza el cambio y la pantalla se lo dice.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: El sistema DEBE listar los productos con búsqueda por nombre, marca, categoría, variante, código y código de barras, sin distinguir mayúsculas ni tildes; filtros por categoría (con las que están dentro) y por marca; e inactivos solo si se piden.
- **FR-002**: El sistema DEBE permitir categorías de hasta dos niveles, con nombre único en su nivel. Un producto DEBE pertenecer a una categoría que no tenga otras dentro.
- **FR-003**: Cada categoría DEBE indicar hasta tres atributos que se piden al crear un producto (por ejemplo almacenamiento, color y memoria). Quien tiene `product:edit` DEBE poder agregar atributos y valores sin ayuda técnica.
- **FR-004**: El sistema DEBE permitir crear, renombrar, desactivar y reactivar marcas, con nombre único sin distinguir mayúsculas. Una marca inactiva no se ofrece en productos nuevos.
- **FR-005**: Un producto DEBE tener nombre (hasta 120 caracteres), marca, categoría, control de cada unidad (sin serie, serie, un IMEI o dos IMEI), impuesto (con IGV, exonerado o inafecto) y al menos una variante.
- **FR-006**: Las variantes DEBEN formarse al combinar los valores elegidos de los atributos de la categoría. Una variante guardada nunca se borra: al quitar uno de sus valores queda inactiva con sus códigos. Encender el primer valor de un atributo que el producto no usaba, o apagar el único que usaba, NO DEBE apagar variantes: solo cambia su nombre. El valor de una variante guardada NO DEBE cambiarse por otro, porque su stock pasaría a ser de otro producto.
- **FR-007**: Cada variante DEBE tener un código único en todo el catálogo, sin distinguir mayúsculas, y puede tener un código de barras, también único, de 13 dígitos con su dígito de control correcto. Un código de 12 dígitos se completa con un cero delante.
- **FR-008**: El control de cada unidad NO DEBE cambiar cuando el producto ya tiene movimientos de inventario.
- **FR-009**: La creación DEBE ser paso a paso, sin avanzar con errores en el paso actual, y sin el paso de precios para quien no tiene `price:edit`. Reintentar la creación NO DEBE duplicar el producto.
- **FR-010**: El sistema DEBE manejar tres listas de precios: Público, Mayorista y Web. Cada una tiene moneda (soles o dólares) e indica si sus precios incluyen IGV. Al inicio, Público y Web van en soles con IGV, y Mayorista en dólares sin IGV. Cambiar la moneda o el IGV de una lista no convierte los montos.
- **FR-011**: Los precios DEBEN tener dos decimales y ser mayores que 0. Un precio ya puesto no vuelve a quedar vacío. Todo redondeo es al céntimo más cercano, con el medio céntimo hacia arriba.
- **FR-012**: Una variante sin precio Público NO DEBE poder venderse. Los productos en esa situación DEBEN aparecer primero en Precios.
- **FR-013**: El sistema DEBE registrar un tipo de cambio por día (America/Lima), con hasta tres decimales, y avisar cuando falta el de hoy. Sin él no se vende con precios en dólares.
- **FR-014**: Bajo cada precio en dólares o sin IGV, el sistema DEBE mostrar lo que paga el cliente en soles con IGV, según el tipo de cambio del día.
- **FR-015**: El sistema DEBE permitir subir o bajar de 1 % a 50 %, con un decimal como máximo, los precios de una lista o de todas, por categoría y marca, con redondeo opcional a enteros. DEBE mostrar cuántos precios cambian y un ejemplo, y no aplicar nada hasta guardar.
- **FR-016**: Guardar varios precios a la vez DEBE ser todo o nada: si uno tiene error o lo cambió otra persona, no se guarda ninguno y se indica cuál.
- **FR-017**: La garantía DEBE definirse por producto, marca o categoría, con meses de tienda (0 a 24), meses del fabricante (0 a 60), días para marcarla «por vencer» (1 a 90, 30 al inicio) y si se alarga cuando se repara.
- **FR-018**: La garantía de un producto DEBE ser la suya; si no tiene, la de su marca; si no, la de su categoría; y si no, la de la categoría donde está. Un cambio vale solo para ventas nuevas (RF-WAR-02).
- **FR-019**: Desactivar un producto DEBE pedir confirmación con las unidades que quedan, y cerrar sus avisos de stock bajo (CU-25). Reactivarlo no pide confirmación.
- **FR-020**: Solo se DEBE poder eliminar un producto inactivo y sin movimientos (RN-27). Queda auditado y se puede recuperar.
- **FR-021**: El sistema DEBE importar archivos Excel (`.xlsx`) y CSV de hasta 5 000 filas con una plantilla descargable; revisar todas las filas antes de guardar; importar solo las correctas; permitir descargar las que fallaron; y, si se pide, actualizar por código los productos que ya existen.
- **FR-022**: Quien importa sin `price:edit` NO DEBE poder crear ni cambiar precios con el archivo.
- **FR-023**: Cada producto DEBE aceptar hasta 8 fotos JPG, PNG o WebP de hasta 5 MB; la primera es la principal.
- **FR-024**: Desde el Sprint 5, la ficha DEBE mostrar las unidades por variante en las sucursales de la persona, solo de lectura.
- **FR-025**: Desde el Sprint 5, quien tiene `product_cost:view` DEBE poder ver el costo sin IGV de cada variante y la ganancia de cada precio: precio sin IGV en soles menos costo, con su porcentaje sobre el precio sin IGV. Un precio por debajo del costo se marca, pero se puede guardar.
- **FR-026**: Cada operación DEBE declarar y verificar en el servidor su permiso: `product:view` (consultar), `product:create` (crear e importar), `product:edit` (editar productos, categorías, marcas y atributos, desactivar y reactivar), `product:delete` (eliminar), `price:edit` (precios, listas y tipo de cambio), `product_cost:view` (costo y ganancia) y `warranty_policy:edit` (garantías). La pantalla muestra solo lo permitido.
- **FR-027**: El perfil Administrador DEBE empezar con todos esos permisos, y el Comprador con ver, crear, editar y exportar. El Administrador da o quita los demás al Comprador desde Perfiles (CU-19).
- **FR-028**: El sistema DEBE guardar en el historial del producto cada cambio con fecha, persona, antes y después. DEBE ofrecer un motivo opcional, de hasta 300 caracteres, al cambiar precios, listas o garantías y al desactivar o eliminar. Los mismos cambios van a la auditoría.
- **FR-029**: Si otra persona guardó antes el mismo registro, el sistema NO DEBE sobrescribirlo: avisa quién lo cambió y a qué hora.
- **FR-030**: Los errores DEBEN mostrarse junto al campo, en una frase corta, y el servidor DEBE revisar las mismas reglas (RNF-29).

### Key Entities *(include if feature involves data)*

- **Categoría**: nombre, categoría donde está (si tiene) y atributos que se piden.
- **Atributo**: nombre y lista de valores, como Color con negro y azul.
- **Marca**: nombre y si está activa.
- **Producto**: nombre, marca, categoría, control de cada unidad, impuesto, fotos y si está activo.
- **Variante**: lo que se vende y se cuenta; valores de sus atributos, código, código de barras y si está activa. Un producto sin variantes tiene una sola, «Única».
- **Lista de precios**: nombre, moneda y si incluye IGV.
- **Precio**: monto de una variante en una lista.
- **Tipo de cambio**: día y soles por dólar.
- **Garantía**: a qué se aplica (producto, marca o categoría), meses de tienda y del fabricante, días para «por vencer» y si se alarga al reparar.
- **Cambio**: fecha, persona, qué cambió, antes, después y motivo opcional.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: En la prueba con usuarios, Jorge crea un producto con dos variantes en menos de 3 minutos, sin ayuda.
- **SC-002**: Con 5 000 productos y 50 personas a la vez, el 95 % de las búsquedas muestra el resultado en menos de 1 segundo.
- **SC-003**: El 100 % de los montos en soles, porcentajes y ganancias coincide al céntimo con un cálculo independiente de 1 000 casos.
- **SC-004**: Importar 1 000 filas, desde subir el archivo hasta ver el resultado, toma menos de 1 minuto.
- **SC-005**: Ninguna venta de prueba sale con un producto inactivo o sin precio.
- **SC-006**: El 100 % de las operaciones rechaza a quien no tiene el permiso (RNF-22), y ninguna respuesta incluye costos para quien no puede verlos.
- **SC-007**: El 100 % de los cambios de precio y de garantía aparece en el historial con persona, hora, antes y después.
- **SC-008**: Elena cambia los precios de una categoría por porcentaje en menos de 1 minuto, revisión incluida.

## Assumptions

Confirmado al aprobar esta especificación (2026-12-07):

- **Orden de garantías y lista Mayorista**: quedan como en el prototipo aprobado (primero el producto, luego la marca y al final la categoría; Mayorista en dólares sin IGV).
- **Importar sin permiso de precios** (FR-022): el prototipo no lo muestra. Sin esta regla, el Comprador podría cambiar precios con un Excel.
- **Agregar valores y atributos** (FR-003, RF-CAT-E13): el prototipo muestra valores fijos y solo los dos primeros atributos. Antes de construir la pantalla se agrega al prototipo.
- **Costo que se muestra** (FR-025): promedio de lo que costaron las unidades en stock de todas las sucursales; si no quedan, el último costo conocido.
- **Control de cada unidad bloqueado** (FR-008) cuando el producto ya tiene movimientos: cambiarlo dejaría unidades sin serie o sin IMEI.

Dependencias:

- Usuarios, perfiles y permisos existen desde el Sprint 3 (CU-08, CU-19). Sus prototipos todavía esperan aprobación.
- El catálogo es uno para toda la empresa: productos, precios y garantías no cambian por sucursal.
- El inventario guardará stock, unidades y mínimos por variante. `docs/02` §2.4 hoy dice «producto»; el plan de esta historia lo precisa.
- Antes de que exista inventario, ningún producto tiene movimientos y la confirmación de desactivar no muestra unidades. Las pruebas con ventas llegan con el Sprint 9.
- Son dos módulos, `catalog` y `pricing`. El plan divide el trabajo en un PR por historia de usuario.
- Las pantallas usan la librería `ui` y los tokens v2, incluidos los colores de placa por categoría (RNF-23).

## Out of Scope

- Catálogo en la app y sin conexión: llega con la sincronización y el POS (Sprints 8 y 9). Esta historia es solo web.
- Exportar el catálogo a Excel: el permiso `product:export` existe, pero el prototipo no tiene esa pantalla.
- Imprimir etiquetas de precio.
- Precios por sucursal, por cliente o por cantidad, y precios programados para una fecha.
- Promociones, combos y descuentos en la venta.
- Consultar el tipo de cambio a SUNAT o al BCRP: se registra a mano.
- Eliminar categorías, marcas o valores de atributos.
- Códigos de barras de 8 dígitos y más de un código de barras por variante.
