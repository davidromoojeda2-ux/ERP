"""Entorno de prueba aparte para H1-01: otro proyecto, otros puertos y otras contraseñas."""
import os
import shutil
import socket
import subprocess
from pathlib import Path

import pytest

RAIZ = Path(__file__).resolve().parents[2]
COMPOSE = RAIZ / "infra" / "compose"
SCRIPT = COMPOSE / "entorno.ps1"
DOCKER = shutil.which("docker") or r"D:\dev\docker\bin\docker.exe"
CONEXION = {
    "DOCKER_HOST": "tcp://localhost:2376",
    "DOCKER_TLS_VERIFY": "1",
    "DOCKER_CERT_PATH": r"D:\dev\docker\certs",
    "DOCKER_CONFIG": r"D:\dev\docker\config",
}


def docker(*args, check=True):
    r = subprocess.run([DOCKER, *args], env={**CONEXION, **os.environ}, capture_output=True,
                       text=True, encoding="utf-8", errors="replace", timeout=300)
    if check and r.returncode:
        raise AssertionError(r.stderr)
    return r.stdout + r.stderr if not check else r.stdout.strip()


def del_proyecto(proyecto):
    """Contenedores y volúmenes de un proyecto de Compose, con sus identificadores."""
    filtro = f"label=com.docker.compose.project={proyecto}"
    return (sorted(docker("ps", "-aq", "--no-trunc", "--filter", filtro).split()),
            sorted(docker("volume", "ls", "-q", "--filter", filtro).split()))


def puerto_libre():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


class Entorno:
    def __init__(self, proyecto, claves):
        self.proyecto, self.claves = proyecto, claves
        self.pg, self.keycloak, self.mongo = puerto_libre(), puerto_libre(), puerto_libre()

    def __call__(self, accion, *extra, entrada="", **variables):
        puertos = {"TECHSTORE_PG_PORT": self.pg, "TECHSTORE_KEYCLOAK_PORT": self.keycloak,
                   "TECHSTORE_MONGO_PORT": self.mongo}
        env = {**os.environ, **{k: str(v) for k, v in {**puertos, **variables}.items()}}
        r = subprocess.run(
            ["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", str(SCRIPT), accion,
             "-Proyecto", self.proyecto, "-ArchivoClaves", str(self.claves), *extra],
            env=env, input=entrada, capture_output=True, text=True, encoding="cp850", errors="replace", timeout=600)
        return r.returncode, r.stdout + r.stderr

    def valores(self):
        lineas = self.claves.read_text(encoding="ascii").splitlines()
        return dict(x.split("=", 1) for x in lineas if "=" in x and not x.startswith("#"))

    def contrasenas(self):
        return {k: v for k, v in self.valores().items() if k.endswith("_PASSWORD")}

    def contenedor(self, servicio):
        return f"{self.proyecto}-{servicio}-1"

    def limpiar(self):
        contenedores, volumenes = del_proyecto(self.proyecto)
        if contenedores:
            docker("rm", "-f", *contenedores)
        if volumenes:
            docker("volume", "rm", *volumenes)
        for red in docker("network", "ls", "-q", "--filter", f"label=com.docker.compose.project={self.proyecto}").split():
            docker("network", "rm", red)
        self.claves.unlink(missing_ok=True)


@pytest.fixture(scope="session", autouse=True)
def entorno_de_la_persona_intacto():
    antes = del_proyecto("techstore-local")
    yield
    assert del_proyecto("techstore-local") == antes, "las pruebas tocaron el entorno de la persona"


@pytest.fixture(scope="session")
def entorno(entorno_de_la_persona_intacto):
    # Dentro del repositorio a propósito: así H1-01-E7 comprueba que git lo ignora
    e = Entorno("techstore-prueba", COMPOSE / ".env.prueba")
    e.limpiar()
    yield e
    e.limpiar()


@pytest.fixture
def otro(tmp_path):
    e = Entorno("techstore-prueba-b", tmp_path / "claves.env")
    e.limpiar()
    yield e
    e.limpiar()
