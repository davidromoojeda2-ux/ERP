"""Un equipo de la tienda sin la app: firma como ella (contracts/device-signature.md) y habla con el servidor real."""
import base64
import hashlib
import json
import os
import time
import urllib.error
import urllib.request

from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import ec

from entorno_prueba import RAIZ

PALABRAS = (RAIZ / "backend/src/main/resources/identity/palabras-contrasena.txt").read_text(encoding="utf-8").split()
CONTENIDO = "application/json; charset=utf-8"


def base64url(datos):
    return base64.urlsafe_b64encode(datos).rstrip(b"=").decode()


def texto_por_firmar(huella, metodo, ruta, segundos, numero, cuerpo, contenido):
    # Sin sesión, sin repetición segura y sin versión: el registro del equipo no los envía
    return "\n".join(["TECHSTORE-EQUIPO-1", huella, metodo, ruta, str(segundos), numero,
                      hashlib.sha256(cuerpo).hexdigest(), "-", "-", "-", contenido or "-"])


def palabras_de(clave_publica):
    """Las calcula el equipo, no el servidor: por eso sirven para compararlas."""
    bits = int.from_bytes(hashlib.sha256(clave_publica).digest()[:5], "big") >> 7
    return [PALABRAS[bits >> salto & 0x7FF] for salto in (22, 11, 0)]


class Equipo:
    def __init__(self, servidor, modelo="Lenovo Tab M11"):
        self.url, self.modelo = f"http://localhost:{servidor.puerto}", modelo
        self.clave = ec.generate_private_key(ec.SECP256R1())
        self.publica = self.clave.public_key().public_bytes(
            serialization.Encoding.DER, serialization.PublicFormat.SubjectPublicKeyInfo)
        self.palabras = palabras_de(self.publica)

    def usar_codigo(self, codigo):
        cuerpo = json.dumps({"code": codigo.replace(" ", ""), "model": self.modelo}).encode()
        return self._enviar("POST", "/mobile/devices", cuerpo, {"X-Device-Key": base64url(self.publica)})

    def comprobar(self):
        """«Comprobar ahora»."""
        return self._enviar("GET", "/mobile/devices/current")

    def _enviar(self, metodo, ruta, cuerpo=b"", cabeceras=None):
        huella = base64url(hashlib.sha256(self.publica).digest())
        segundos, numero = int(time.time()), base64url(os.urandom(16))
        contenido = CONTENIDO if cuerpo else None
        texto = texto_por_firmar(huella, metodo, ruta, segundos, numero, cuerpo, contenido)
        firma = base64url(self.clave.sign(texto.encode(), ec.ECDSA(hashes.SHA256())))
        solicitud = urllib.request.Request(self.url + ruta, data=cuerpo or None, method=metodo, headers={
            **(cabeceras or {}), **({"Content-Type": contenido} if contenido else {}),
            "X-Device-Signature": f"v=1;k={huella};t={segundos};n={numero};s={firma}"})
        try:
            with urllib.request.urlopen(solicitud, timeout=30) as r:
                return r.status, json.loads(r.read())
        except urllib.error.HTTPError as e:
            return e.code, json.loads(e.read())
