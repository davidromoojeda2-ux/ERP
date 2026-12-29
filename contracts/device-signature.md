# Firma del equipo, versión 1

Cómo demuestra la app que una solicitud sale de un equipo registrado (CU-08). La usan todas las operaciones de `/mobile/**` y, desde el Sprint 12, `/sync/**`. Motivos en [research.md](../specs/009-cu-08-equipos-mi-cuenta/research.md), R1 a R3.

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

Nueve líneas en UTF-8, unidas con `\n` y sin salto final:

1. `TECHSTORE-EQUIPO-1`
2. Método, en mayúsculas
3. Dirección tal como se envía, sin servidor y con `?` y los parámetros si los hay
4. `t`
5. `n`
6. SHA-256 del cuerpo, en hexadecimal minúscula; sin cuerpo, el de cero bytes
7. SHA-256 del valor de `Authorization`, en hexadecimal minúscula, o `-` si no va
8. Valor de `Idempotency-Key`, o `-`
9. Valor de `If-Match`, o `-`

El `-` marca lo que no va. Una solicitud que mande `-` como valor de `Idempotency-Key` o de `If-Match` se rechaza: su texto sería igual al de una sin esa cabecera.

El servidor no va en el texto: cada entorno tiene sus propios equipos registrados, y una clave de staging no existe en producción.

## Ejemplo comprobado

Clave creada solo para este ejemplo; su parte privada no se guardó. Java y Kotlin lo prueban con el mismo archivo, `contracts/examples/device-signature.json`.

| Dato | Valor |
|---|---|
| Clave pública | `MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEUN4nPq7XPgAGI5PEnjLfTfn6PFPoCKCL8xIOgYZfUS06LTsTUjXhuHs8QLndBC4vq_FgsGbzM3xva8Ap2YPhZQ` |
| `k` | `nkvnQeux-4LaV_t2yZ7vzqzPbG_RTdx3gyHZCIZUZIk` |
| Palabras | mate, esbelto, quinoa |
| Solicitud | `POST /mobile/devices` |
| Cuerpo | `{"code":"K7M492QX","model":"Motorola Moto G84"}` |
| `t` | `1803222000` |
| `n` | `ABEiM0RVZneImaq7zN3u_w` |
| `s` | `MEQCIFnhdVdaJ8i2nk0G2TvuCbbe7md4Uu1O7w5SzCSFYoRcAiB-LMHYVu54wgD3YWTi4pJM8-rO1DhUVRcZbt889rohiw` |

```text
TECHSTORE-EQUIPO-1
POST
/mobile/devices
1803222000
ABEiM0RVZneImaq7zN3u_w
621f7c2e64339aa2b2d1d6a341956133b8ecb5a4292b8fe29cc4ac3bc577e189
-
-
-
```

**Palabras:** los primeros 33 bits de la huella, en tres grupos de 11. Cada grupo es la posición, desde 0, en `identity/palabras-contrasena.txt`. Esa lista no puede cambiar de orden mientras haya equipos por aprobar.

## Límites
- 5 minutos de diferencia con la hora del servidor, hacia atrás o hacia adelante.
- Cuerpo de hasta 1 MB; más que eso, `413`. Quien agregue subida de fotos desde la app revisa este límite.
- Otra versión de `v` se rechaza con `DEVICE_UNVERIFIED`.
