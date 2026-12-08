"""Entorno de prueba aparte para H1-01: otro proyecto, otros puertos y otras contraseñas.

Cada corrida lleva su número de proceso en el nombre, para que dos a la vez no se estropeen.
"""
import os
import re
import shutil
import socket
import subprocess
from pathlib import Path

import pytest

RAIZ = Path(__file__).resolve().parents[2]
COMPOSE = RAIZ / "infra" / "compose"
SCRIPT = COMPOSE / "entorno.ps1"
PREFIJO = "techstore-prueba"
CORRIDA = f"{PREFIJO}-{os.getpid()}"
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


def borrar_proyecto(proyecto, check=True):
    contenedores, volumenes = del_proyecto(proyecto)
    if contenedores:
        docker("rm", "-f", *contenedores, check=check)
    if volumenes:
        docker("volume", "rm", *volumenes, check=check)
    for red in docker("network", "ls", "-q", "--filter", f"label=com.docker.compose.project={proyecto}").split():
        docker("network", "rm", red, check=check)


def en_marcha(pid):
    # os.kill(pid, 0) no sirve para preguntar: en Windows termina el proceso
    r = subprocess.run(["tasklist", "/FI", f"PID eq {pid}", "/FO", "CSV", "/NH"], capture_output=True, text=True, errors="replace")
    return r.returncode != 0 or f'"{pid}"' in r.stdout


def borrar_abandonados():
    """Quita lo que dejó una corrida interrumpida; nunca lo de una que sigue en marcha."""
    etiqueta = "com.docker.compose.project"
    proyectos = set()
    for lista in (["ps", "-a"], ["volume", "ls"], ["network", "ls"]):
        proyectos |= set(docker(*lista, "--filter", f"label={etiqueta}", "--format", f'{{{{.Label "{etiqueta}"}}}}').split())
    for proyecto in proyectos:
        m = re.fullmatch(rf"{PREFIJO}-(\d+)(-[a-z]+)?", proyecto)
        if m and not en_marcha(m[1]):
            # Otra corrida puede estar borrando lo mismo
            borrar_proyecto(proyecto, check=False)
    for claves in COMPOSE.glob(".env.prueba-*"):
        if not en_marcha(claves.name.rpartition("-")[2]):
            claves.unlink(missing_ok=True)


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
        borrar_proyecto(self.proyecto)
        self.claves.unlink(missing_ok=True)


@pytest.fixture(scope="session", autouse=True)
def entorno_de_la_persona_intacto():
    antes = del_proyecto("techstore-local")
    yield
    assert del_proyecto("techstore-local") == antes, "las pruebas tocaron el entorno de la persona"


@pytest.fixture(scope="session")
def entorno(entorno_de_la_persona_intacto):
    # Dentro del repositorio a propósito: así H1-01-E7 comprueba que git lo ignora
    borrar_abandonados()
    e = Entorno(CORRIDA, COMPOSE / f".env.prueba-{os.getpid()}")
    e.limpiar()
    yield e
    e.limpiar()


@pytest.fixture
def otro(tmp_path):
    e = Entorno(f"{CORRIDA}-b", tmp_path / "claves.env")
    e.limpiar()
    yield e
    e.limpiar()
