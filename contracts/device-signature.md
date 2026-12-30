# Firma del equipo, versión 1

Cómo demuestra la app que una solicitud sale de un equipo registrado (CU-08). La usarán el registro del equipo con la historia 1, todas las operaciones de `/mobile/**` con la historia 2 y `/sync/**` desde el Sprint 12. Motivos en [research.md](../specs/009-cu-08-equipos-mi-cuenta/research.md), R1 a R3.

## Cabeceras

```text
X-Device-Signature: v=1;k=<huella>;t=<segundos>;n=<número>;s=<firma>
X-Device-Key: <clave pública>          (solo en POST /mobile/devices)
```

| Dato | Qué es |
|---|---|
| `k` | SHA-256 de la clave pública (SPKI, DER) en base64url sin relleno: 43 caracteres |
| `t` | Hora del equipo, en segundos desde 1970 (UTC) |
| `n` | 16 bytes al azar en base64url sin relleno: 22 caracteres. Distinto en cada envío |
| `s` | Firma ECDSA P-256 con SHA-256, en DER y base64url sin relleno |
| `X-Device-Key` | Clave pública en SPKI, DER y base64url sin relleno: 122 caracteres. Su huella debe ser `k` |

## Texto que se firma

Once líneas en UTF-8, unidas con `\n` y sin salto final:

1. `TECHSTORE-EQUIPO-1`
2. `k`
3. Método, en mayúsculas
4. Dirección tal como se envía, sin servidor y con `?` y los parámetros si los hay
5. `t`
6. `n`
7. SHA-256 del cuerpo, en hexadecimal minúscula; sin cuerpo, el de cero bytes
8. SHA-256 del valor de `Authorization`, en hexadecimal minúscula, o `-` si no va
9. Valor de `Idempotency-Key`, o `-`
10. Valor de `If-Match`, o `-`
11. Valor de `Content-Type` tal como se envía, con su `charset` si lo lleva, o `-`

El `-` marca lo que no va. Una solicitud que mande `-` como valor de `Idempotency-Key`, de `If-Match` o de `Content-Type` se rechaza con `DEVICE_UNVERIFIED`: su texto sería igual al de una sin esa cabecera. Una cabecera vacía no es lo mismo que ausente: su línea queda vacía. Los valores van sin espacios al principio ni al final.

El tipo de contenido va en el texto porque decide cómo se lee el cuerpo: sin él, alguien podría cambiarlo en el camino sin que se note. Se firma el valor final, porque la librería que envía puede agregarle el `charset`.

La huella va en el texto porque, sin ella, de una firma se puede calcular otra clave con la que también vale.

`Authorization`, `Idempotency-Key`, `If-Match`, `Content-Type`, `X-Device-Signature` y `X-Device-Key` van una sola vez. Con dos valores de cualquiera, la solicitud se rechaza con `DEVICE_UNVERIFIED`: se revisaría uno y se usaría otro.

El servidor no va en el texto: cada entorno tiene sus propios equipos registrados, y una clave de staging no existe en producción.

## Ejemplo comprobado

Clave creada solo para este ejemplo; su parte privada no se guardó. El servidor y la app lo prueban con el mismo archivo, `contracts/examples/device-signature.json`; la app, desde la historia 1.

| Dato | Valor |
|---|---|
| Clave pública | `MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEEfDJ6n4qTpXYCt7NQ3Z0ipi0loJqEWifPMa3mGd1wgP6_TdDlpNhDF5UoruIjUVOWM4V_-kW5WQQnzBWjTzItQ` |
| `k` | `OTH0WCOYTEZ4DZ-I44-0Xmd-ciO3buo_BiwfUKJ7UnY` |
| Palabras | carreta, lente, arte |
| Solicitud | `POST /mobile/devices` |
| Cuerpo | `{"code":"K7M492QX","model":"Motorola Moto G84"}` |
| `Content-Type` | `application/json; charset=utf-8` |
| `t` | `1803222000` |
| `n` | `ABEiM0RVZneImaq7zN3u_w` |
| `s` | `MEUCIQDRjbYYB2EP7OFVT_cMwOZh9Vhn97ZcwQcdRc-0iKP4bgIgI50RxwePU10uYPcxqCzEmJkvlj-DY7EbtLcVzX78VsY` |

```text
TECHSTORE-EQUIPO-1
OTH0WCOYTEZ4DZ-I44-0Xmd-ciO3buo_BiwfUKJ7UnY
POST
/mobile/devices
1803222000
ABEiM0RVZneImaq7zN3u_w
621f7c2e64339aa2b2d1d6a341956133b8ecb5a4292b8fe29cc4ac3bc577e189
-
-
-
application/json; charset=utf-8
```

**Palabras:** los primeros 33 bits de la huella, en tres grupos de 11. Cada grupo es la posición, desde 0, en `identity/palabras-contrasena.txt`. Esa lista no puede cambiar de orden mientras haya equipos por aprobar.

## Límites
- 5 minutos de diferencia con la hora del servidor, hacia atrás o hacia adelante.
- Cuerpo de hasta 4 KB en las dos operaciones de registro, porque se lee antes de saber quién lo envía, y de hasta 1 MB en las demás; más que eso, `413`. Quien agregue subida de fotos desde la app revisa este límite.
- Otra versión de `v` se rechaza con `DEVICE_UNVERIFIED`.
