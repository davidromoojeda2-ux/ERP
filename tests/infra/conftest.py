import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from entorno_prueba import COMPOSE, CORRIDA, RAIZ, Entorno, borrar_proyecto, del_proyecto, docker, entorno_nuevo  # noqa: E402, F401


@pytest.fixture(scope="session", autouse=True)
def entorno_de_la_persona_intacto():
    antes = del_proyecto("techstore-local")
    yield
    assert del_proyecto("techstore-local") == antes, "las pruebas tocaron el entorno de la persona"


@pytest.fixture(scope="session")
def entorno(entorno_de_la_persona_intacto):
    yield from entorno_nuevo()


@pytest.fixture
def otro(tmp_path):
    e = Entorno(f"{CORRIDA}-b", tmp_path / "claves.env")
    e.limpiar()
    yield e
    e.limpiar()
