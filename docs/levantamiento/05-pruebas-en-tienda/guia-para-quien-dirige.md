# Guía para quien dirige las sesiones

Lea esta guía y el guion del puesto antes de la sesión. La persona invitada no debe ver ninguno de los dos.

## Cómo abrir las pantallas
1. En la laptop, abra una ventana de comandos en la carpeta del proyecto y escriba:

   ```powershell
   python -m http.server 4173 --directory prototipos-v2
   ```

2. En la laptop, la dirección empieza con `http://localhost:4173/`. Agregue lo que dice el guion. Ejemplo: `http://localhost:4173/app/pos-caja.html`.
3. En la tablet y el celular, conéctese a la misma red Wi-Fi. Cambie `localhost` por el número de la laptop en la red (sale con `ipconfig`, en «Dirección IPv4»). Ejemplo: `http://192.168.1.20:4173/app/pos-caja.html`. Si Windows pregunta, permita la conexión solo en redes privadas.
4. Guarde cada dirección del guion como favorito, en el orden de las tareas.
5. Cuando termine el día, cierre la ventana de comandos.

Las pantallas funcionan sin internet; solo cambia un poco la letra.

## Antes de que llegue la persona
- **Laptop:** pantalla completa (tecla F11). Si se corta el lado derecho, baje el tamaño a 80 % con Ctrl y la tecla menos.
- **Tablet:** acostada y con todo el brillo.
- **Esconda la barra de abajo.** Al final de cada página hay una lista llamada «Vistas del prototipo» o «Para probar». Da pistas. Deje la pantalla arriba y, si la persona baja hasta ahí, súbala usted.
- **Volver a empezar:** recargue la página antes de cada tarea. Se borra todo lo hecho.
- Tenga a mano las tarjetas del guion.

## Qué decir al empezar (5 min)
> Gracias por venir. Estamos preparando un sistema nuevo para la tienda y queremos ver si se entiende.
> Probamos las pantallas, no a usted. Si algo no sale, es la pantalla la que está mal.
> Le voy a leer unas tareas. Haga lo que haría en un día normal y diga en voz alta lo que piensa.
> Los nombres, los precios y los clientes son inventados. Nada se cobra de verdad.
> No escriba sus datos ni su clave de verdad. Le doy una tarjeta con lo que necesita.
> Vamos a tomar notas sin su nombre. Puede parar cuando quiera.

Si van a grabar, pregunte: «¿Me da permiso para grabar? Si prefiere que no, seguimos igual». Sin un sí claro, no se graba.

## Mientras hace las tareas
- Lea la tarea tal como está escrita. Puede leerla otra vez.
- No diga el nombre del botón ni señale la pantalla.
- Si pregunta «¿es aquí?», responda: «¿Usted qué haría?».
- Si se queda en silencio, diga: «¿Qué está buscando?».
- Espere 2 minutos sin avanzar antes de ayudar. Dé una sola pista y anótela.
- Si con esa pista no sigue en 1 minuto, pase a la tarea siguiente. Diga: «Listo, con esto ya aprendimos».
- No explique por qué la pantalla es así.

## Cómo se marca cada tarea
| Marca | Cuándo |
|---|---|
| **Sola** | Llegó al final sin pistas |
| **Con ayuda** | Llegó al final con una pista |
| **No** | No llegó, o creyó que terminó y no era así |

Al terminar cada tarea pregunte: «Del 1 al 5, ¿qué tan fácil fue? 1 es muy difícil y 5 es muy fácil».

**Toques:** cuente cada vez que toca la pantalla o hace clic. No cuente los números del PIN, del documento ni lo que escribe con el teclado.

## Al terminar (los últimos minutos)
1. Haga las preguntas de reglas del guion. Primero la pregunta abierta; después, si hace falta, lea lo que dice hoy el sistema.
2. Pregunte: «Si el sistema hiciera una sola cosa bien para usted, ¿cuál sería?».
3. Pregunte: «¿Hay algo de su trabajo que no vio en estas pantallas?».
4. Agradezca y diga cuándo sabrán qué cambió.

## Lo que ya sabemos que falla o es de mentira
Lo comprobamos en el navegador el 29 de diciembre de 2026. No es culpa de la persona: siga el guion. No se corrigió nada.

| ID | Pantalla | Qué pasa | Qué hacer |
|---|---|---|---|
| P-01 | Entrar en la computadora (`web/web-acceso.html`) | Con el código correcto termina en «Sin acceso», con el nombre de otra persona | La tarea acaba al tocar «Entrar». Diga: «Aquí termina la muestra» |
| P-02 | Celular nuevo (`app/app-acceso.html`) | Las casillas del código no se pueden llenar y «Registrar equipo» no se enciende | Se avanza con «Escanear código QR» |
| P-03 | Crear el PIN (`app/app-acceso.html?vista=crear-pin`) y PIN de turno (`app/app-pin.html`) | Los números no responden | La tarea acaba al llegar a «Crea tu PIN». No use `app-pin.html` |
| P-04 | Crear usuario (`web/web-usuarios.html`) | Sale ya escrito con Rocío Salinas. Al crear otro nombre, la contraseña dice «Rocío» y la persona no aparece en la lista | La tarea usa a Rocío. Acaba al ver la contraseña |
| P-05 | Cambiar los perfiles de un usuario (`web/web-usuarios.html`) | «Quitar» no hace nada y lo guardado no se ve | No está en el guion |
| P-06 | Cambiar un perfil (`web/web-perfiles.html`) | Al guardar, la ventana se cierra y sigue diciendo «1 cambio sin guardar» | La tarea acaba al tocar «Guardar perfil» |
| P-07 | Escribir un IMEI a mano (`app/app-recepcion.html`) | Se agrega un equipo con otro número, no el que se escribió | No está en el guion |
| P-08 | Vender sin internet (`app/pos-venta.html?vista=sin-internet`) | Dice «5 ventas por enviar» y no sube después de vender | Si la persona lo nota, anótelo como acierto |
| P-09 | Conteos por aprobar (`web/web-inventario.html`) | Al abrir otro conteo, se pierde lo que se acaba de corregir | Una sola tarea por vez y recargue |
| P-10 | Enviar una compra para aprobar (`web/web-compras.html`) | La compra se envía bien, pero la página guarda un error que no se ve | Nada |
| P-11 | Stock bajo (`web/web-stock-minimo.html`) | Las fechas son de marzo y el Galaxy A55 tiene 4; en Inventario tiene 5 y es febrero | No compare las dos pantallas |
| P-12 | Lector de la caja (`app/pos-venta.html`) | Siempre lee un iPhone 15 | Los demás productos se buscan por nombre |
| P-13 | Recibir y enviar entre tiendas (`app/app-inventario.html`) | La lista ya empieza con algunos productos leídos | El guion lo tiene en cuenta |
| P-14 | «Imprimir» al cerrar la caja (`app/pos-caja.html`) | No imprime | Diga: «Imaginemos que salió el papel» |
| P-15 | Cambiar el PIN (`web/web-mi-cuenta.html`) | La ventana se cierra sin decir que se guardó | La tarea acaba ahí. Anote si la persona duda de que se guardó |

En la caja sirve cualquier PIN de 6 números, menos `000000`.
