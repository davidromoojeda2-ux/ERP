import os
import subprocess
import sys
from pathlib import Path

import pytest
from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from entorno_prueba import RAIZ, entorno_nuevo  # noqa: E402

KEYCLOAK = RAIZ / "infra" / "keycloak"


class Keycloak:
    """Keycloak de prueba con el realm y las cuentas del repositorio."""

    def __init__(self, entorno):
        self.entorno = entorno
        self.url = f"http://localhost:{entorno.keycloak}"
        # Dentro del repositorio a propósito: una prueba comprueba que git lo ignora
        self.claves = KEYCLOAK / f".env.prueba-kc-{os.getpid()}"

    def crear_cuentas(self, *extra):
        r = subprocess.run(
            ["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", str(KEYCLOAK / "crear-cuentas.ps1"),
             "-ArchivoClaves", str(self.entorno.claves), "-ArchivoCuentas", str(self.claves), *extra],
            stdin=subprocess.DEVNULL, capture_output=True, text=True, encoding="cp850", errors="replace", timeout=120)
        return r.returncode, r.stdout + r.stderr

    def valores(self):
        lineas = self.claves.read_text(encoding="ascii").splitlines()
        return dict(x.split("=", 1) for x in lineas if "=" in x and not x.startswith("#"))


@pytest.fixture(scope="session")
def keycloak():
    for e in entorno_nuevo("-kc"):
        codigo, salida = e("iniciar")
        assert codigo == 0, salida
        k = Keycloak(e)
        try:
            codigo, salida = k.crear_cuentas()
            assert codigo == 0, salida
            yield k
        finally:
            k.claves.unlink(missing_ok=True)


@pytest.fixture(scope="session")
def chromium():
    with sync_playwright() as p:
        navegador = p.chromium.launch()
        yield navegador
        navegador.close()


@pytest.fixture
def pagina(chromium):
    """Un navegador limpio por prueba, sin cookies de otra."""
    contexto = chromium.new_context(locale="en-US")
    yield contexto.new_page()
    contexto.close()
