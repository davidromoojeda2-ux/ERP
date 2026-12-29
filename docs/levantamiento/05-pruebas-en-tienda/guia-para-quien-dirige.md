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

## Lo que es de mentira en las pantallas
No es culpa de la persona: siga el guion.

- **Nada queda guardado.** Al recargar la página se borra todo lo hecho.
- **Lector de la caja:** tocar el dibujo es como pasar un producto por el lector. Primero lee un iPhone 15. Después va cambiando: funda MagSafe, monitor LG, cargador Anker y parlante JBL. Los demás productos se buscan por nombre.
- **Lector del celular:** cada toque en el recuadro lee el producto que sigue.
- **Imprimir:** dice que está imprimiendo, pero no sale papel. Diga: «Imaginemos que salió el papel».
- **Código del celular para entrar y código del equipo nuevo:** sirve cualquiera que esté completo.
- **PIN y contraseña:** sirve cualquiera que cumpla lo que pide la pantalla.

## Fallas que ya se corrigieron
Las encontramos el 29 de diciembre de 2026 y las corregimos antes de las sesiones. Si alguna vuelve a pasar, anótela con su número.

| ID | Pantalla | Qué hace ahora |
|---|---|---|
| P-01 | Entrar en la computadora (`web/web-acceso.html`) | Con el código llega a su inicio, con su nombre y sus módulos |
| P-02 | Celular nuevo (`app/app-acceso.html`) | El código del equipo se puede escribir |
| P-03 | Crear el PIN (`app/app-acceso.html`) y PIN de turno (`app/app-pin.html`) | Los números responden. El PIN nuevo se pide dos veces y no puede ser fácil |
| P-04 | Crear usuario (`web/web-usuarios.html`) | Empieza vacío. La persona nueva sale en la lista y la contraseña lleva su nombre |
| P-05 | Cambiar los perfiles de un usuario (`web/web-usuarios.html`) | «Quitar» funciona y lo guardado se ve |
| P-06 | Cambiar un perfil (`web/web-perfiles.html`) | Lo guardado queda y sale en el historial |
| P-07 | Escribir un IMEI a mano (`app/app-recepcion.html`) | Queda el número que se escribió. No acepta el mismo dos veces |
| P-08 | Vender sin internet (`app/pos-venta.html?vista=sin-internet`) | La venta nueva se suma a las que faltan enviar |
| P-09 | Conteos por aprobar (`web/web-inventario.html`) | Al abrir otro conteo sigue lo que ya se aprobó |
| P-10 | Enviar una compra para aprobar (`web/web-compras.html`) | Ya no deja un error escondido |
| P-11 | Stock bajo (`web/web-stock-minimo.html`) | Tiene la misma fecha y las mismas cantidades que Inventario |
| P-12 | Lector de la caja (`app/pos-venta.html`) | Lee productos distintos |
| P-13 | Recibir y enviar entre tiendas (`app/app-inventario.html`) | La lista empieza sin nada leído |
| P-14 | «Imprimir» al cerrar la caja (`app/pos-caja.html`) | Avisa que se está imprimiendo |
| P-15 | Cambiar el PIN o la contraseña (`web/web-mi-cuenta.html`) | Avisa que se guardó |

En la caja y en el PIN de turno sirve cualquier PIN de 6 números, menos `000000`, que siempre sale mal.
