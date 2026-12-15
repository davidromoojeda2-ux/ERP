"""Servidor y web de esta carpeta, en puertos libres, contra el entorno de prueba de conftest.py."""
import os
import shutil
import subprocess
import time
import urllib.error
import urllib.request
from pathlib import Path

from entorno_prueba import RAIZ, puerto_libre

BACKEND, WEB = RAIZ / "backend", RAIZ / "web"
JDK = next((c for c in (r"D:\dev\jdk\temurin-25", os.environ.get("JAVA_HOME")) if c and Path(c).is_dir()), None)
# Dirección que conocen el realm y el servidor; el navegador de prueba la lleva al puerto libre
DIRECCION = "http://localhost:4200"


def responde(url):
    try:
        with urllib.request.urlopen(url, timeout=2) as r:
            return r.status == 200
    except (urllib.error.URLError, OSError):
        return False


class Proceso:
    """Un programa propio de la prueba: solo se detiene el que ella inició."""

    def __init__(self, comando, carpeta, registro, listo, env=None):
        self.comando, self.carpeta, self.registro, self.listo = comando, carpeta, registro, listo
        self.env = {**os.environ, **(env or {})}
        self.proceso = None

    def iniciar(self, espera=120):
        with open(self.registro, "ab") as salida:
            self.proceso = subprocess.Popen(self.comando, cwd=self.carpeta, env=self.env,
                                            stdin=subprocess.DEVNULL, stdout=salida, stderr=subprocess.STDOUT)
        limite = time.monotonic() + espera
        while not responde(self.listo):
            assert self.proceso.poll() is None and time.monotonic() < limite, self.final()
            time.sleep(0.5)

    def detener(self):
        if self.proceso and self.proceso.poll() is None:
            # Con sus hijos: ng serve deja otros programas abiertos
            subprocess.run(["taskkill", "/PID", str(self.proceso.pid), "/T", "/F"], capture_output=True)
            self.proceso.wait(30)

    def final(self):
        return Path(self.registro).read_text(encoding="utf-8", errors="replace")[-4000:]


def servidor(keycloak, carpeta):
    assert JDK, "Falta el JDK 25 (CLAUDE.md, «Entorno local»)"
    construir = subprocess.run([str(BACKEND / "gradlew.bat"), "--no-daemon", "-q", "bootJar"], cwd=BACKEND,
                               env={**os.environ, "JAVA_HOME": JDK}, stdin=subprocess.DEVNULL,
                               capture_output=True, text=True, errors="replace", timeout=600)
    assert construir.returncode == 0, construir.stdout + construir.stderr
    jar = max((BACKEND / "build" / "libs").glob("techstore-backend-*.jar"), key=lambda x: x.stat().st_mtime)
    claves, puerto = keycloak.entorno.valores(), puerto_libre()
    proceso = Proceso(
        [str(Path(JDK) / "bin" / "java.exe"), "-jar", str(jar)], carpeta, carpeta / "servidor.log",
        f"http://localhost:{puerto}/health",
        {"SPRING_PROFILES_ACTIVE": "local", "SERVER_PORT": str(puerto),
         "TECHSTORE_PG_PORT": str(keycloak.entorno.pg), "TECHSTORE_MONGO_PORT": str(keycloak.entorno.mongo),
         "TECHSTORE_KEYCLOAK_PORT": str(keycloak.entorno.keycloak),
         "TECHSTORE_PG_ERP_PASSWORD": claves["TECHSTORE_PG_ERP_PASSWORD"],
         "TECHSTORE_MONGO_ERP_PASSWORD": claves["TECHSTORE_MONGO_ERP_PASSWORD"],
         "TECHSTORE_WEB_CLIENT_SECRET": keycloak.valores()["TECHSTORE_WEB_CLIENT_SECRET"]})
    proceso.puerto = puerto
    return proceso


def web(puerto_servidor, carpeta):
    assert (WEB / "node_modules").is_dir(), "Ejecuta `npm ci` en web/"
    # El mismo proxy del repositorio; solo cambia el puerto del servidor
    original = (WEB / "proxy.conf.json").read_text(encoding="utf-8")
    assert "http://localhost:8080" in original
    proxy = carpeta / "proxy.conf.json"
    proxy.write_text(original.replace("http://localhost:8080", f"http://localhost:{puerto_servidor}"), encoding="utf-8")
    puerto = puerto_libre()
    proceso = Proceso(
        [shutil.which("node"), str(WEB / "node_modules" / "@angular" / "cli" / "bin" / "ng.js"), "serve", "erp-admin",
         "--host", "127.0.0.1", "--port", str(puerto), "--proxy-config", str(proxy),
         # Sin recarga automática: su conexión abierta impide que «Atrás» muestre la página guardada
         "--no-live-reload", "--no-hmr"],
        WEB, carpeta / "web.log", f"http://127.0.0.1:{puerto}/", {"NG_CLI_ANALYTICS": "false"})
    proceso.puerto = puerto
    return proceso
