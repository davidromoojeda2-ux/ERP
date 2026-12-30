"""Servidor y web de esta carpeta, en puertos libres, contra el entorno de prueba de conftest.py."""
import ctypes
import os
import shutil
import struct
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


class Grupo:
    """Grupo de procesos de Windows: si la prueba termina, aunque sea de golpe, Windows cierra lo que ella abrió."""

    TERMINAR_AL_CERRAR, LIMITES = 0x2000, 9

    def __init__(self):
        self.api = ctypes.WinDLL("kernel32", use_last_error=True)
        self.api.CreateJobObjectW.restype = ctypes.c_void_p
        self.grupo = ctypes.c_void_p(self.api.CreateJobObjectW(None, None))
        # JOBOBJECT_EXTENDED_LIMIT_INFORMATION de 64 bits; solo se usa LimitFlags
        limites = bytearray(144)
        struct.pack_into("<I", limites, 16, self.TERMINAR_AL_CERRAR)
        self.exigir(self.api.SetInformationJobObject(self.grupo, self.LIMITES, bytes(limites), len(limites)))

    def abrir(self, comando, **opciones):
        proceso = subprocess.Popen(comando, stdin=subprocess.DEVNULL, stderr=subprocess.STDOUT, **opciones)
        self.exigir(self.api.AssignProcessToJobObject(self.grupo, ctypes.c_void_p(int(proceso._handle))))
        return proceso

    @staticmethod
    def exigir(resultado):
        if not resultado:
            raise ctypes.WinError(ctypes.get_last_error())


GRUPO = Grupo()


def terminar(proceso):
    if proceso.poll() is None:
        # Con sus hijos: ng serve y Maven dejan otros programas abiertos
        subprocess.run(["taskkill", "/PID", str(proceso.pid), "/T", "/F"], capture_output=True)
        proceso.wait(30)


class Proceso:
    """Un programa propio de la prueba: solo se detiene el que ella inició."""

    def __init__(self, comando, carpeta, registro, listo, env=None):
        self.comando, self.carpeta, self.registro, self.listo = comando, carpeta, registro, listo
        self.env = {**os.environ, **(env or {})}
        self.proceso = None

    def iniciar(self, espera=120):
        with open(self.registro, "ab") as salida:
            self.proceso = GRUPO.abrir(self.comando, cwd=self.carpeta, env=self.env, stdout=salida)
        limite = time.monotonic() + espera
        while not responde(self.listo):
            assert self.proceso.poll() is None and time.monotonic() < limite, self.final()
            time.sleep(0.5)

    def detener(self):
        if self.proceso:
            terminar(self.proceso)

    def final(self):
        return Path(self.registro).read_text(encoding="utf-8", errors="replace")[-4000:]


def servidor(keycloak, carpeta):
    assert JDK, "Falta el JDK 25 (CLAUDE.md, «Entorno local»)"
    construir = GRUPO.abrir(["mvn.cmd" if os.name == "nt" else "mvn", "-B", "-q", "package", "-DskipTests"], cwd=BACKEND,
                            env={**os.environ, "JAVA_HOME": JDK}, stdout=subprocess.PIPE, text=True, errors="replace")
    try:
        salida, _ = construir.communicate(timeout=600)
    finally:
        terminar(construir)
    assert construir.returncode == 0, salida
    jar = max((BACKEND / "target").glob("techstore-backend-*.jar"), key=lambda x: x.stat().st_mtime)
    claves, puerto = keycloak.entorno.valores(), puerto_libre()
    proceso = Proceso(
        [str(Path(JDK) / "bin" / "java.exe"), "-jar", str(jar)], carpeta, carpeta / "servidor.log",
        f"http://localhost:{puerto}/health",
        {"SPRING_PROFILES_ACTIVE": "local", "SERVER_PORT": str(puerto),
         "TECHSTORE_PG_PORT": str(keycloak.entorno.pg), "TECHSTORE_MONGO_PORT": str(keycloak.entorno.mongo),
         "TECHSTORE_KEYCLOAK_PORT": str(keycloak.entorno.keycloak),
         "TECHSTORE_PG_ERP_PASSWORD": claves["TECHSTORE_PG_ERP_PASSWORD"],
         "TECHSTORE_MONGO_ERP_PASSWORD": claves["TECHSTORE_MONGO_ERP_PASSWORD"],
         "TECHSTORE_KEYCLOAK_ADMIN_SECRET": claves["TECHSTORE_KEYCLOAK_ADMIN_SECRET"],
         "TECHSTORE_KEYCLOAK_CODE_CHECK_SECRET": claves["TECHSTORE_KEYCLOAK_CODE_CHECK_SECRET"],
         "TECHSTORE_AUDIT_KEY": claves["TECHSTORE_AUDIT_KEY"],
         "TECHSTORE_DEVICE_CODE_KEY": claves["TECHSTORE_DEVICE_CODE_KEY"],
         "TECHSTORE_WEB_CLIENT_SECRET": keycloak.valores()["TECHSTORE_WEB_CLIENT_SECRET"]})
    proceso.puerto = puerto
    return proceso


def web(puerto_servidor, carpeta):
    assert (WEB / "node_modules").is_dir(), "Ejecuta `pnpm install --frozen-lockfile` en web/"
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
