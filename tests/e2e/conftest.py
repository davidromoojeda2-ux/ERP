import os
import subprocess
import sys
from pathlib import Path

import pytest
from playwright.sync_api import Error, sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import sistema  # noqa: E402
from entorno_prueba import RAIZ, docker, entorno_nuevo  # noqa: E402

KEYCLOAK = RAIZ / "infra" / "keycloak"
AXE = RAIZ / "web" / "node_modules" / "axe-core" / "axe.min.js"
REGLAS_AXE = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]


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

    def clave(self, usuario):
        return self.valores()[f"TECHSTORE_{usuario.upper().replace('-', '_')}_PASSWORD"]


def sql(k, consulta):
    return docker("exec", k.entorno.contenedor("postgres"), "psql", "-h", "127.0.0.1", "-U", "techstore", "-d",
                  "techstore", "-qtA", "-c", consulta)


def escribir(pagina, usuario, clave):
    """Llena y envía la página de ingreso."""
    __tracebackhide__ = True
    if usuario:
        pagina.fill("#username", usuario)
    try:
        pagina.fill("#password", clave)
    except Error:
        # El error de Playwright repite el valor escrito: la contraseña no debe salir en la salida
        raise AssertionError("No se pudo escribir la contraseña en la página de ingreso") from None
    pagina.click("#kc-login", no_wait_after=True)


def mensaje_de_rechazo(pagina, usuario):
    """Desde una página de ingreso limpia: si ya hubiera un error, se leería el del intento anterior."""
    error = pagina.locator("#input-error, #input-error-username, .kc-feedback-text").first
    assert not error.is_visible()
    escribir(pagina, usuario, "equivocada-123")
    error.wait_for()
    return error.inner_text()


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
def playwright():
    with sync_playwright() as p:
        yield p


@pytest.fixture(scope="session")
def chromium(playwright):
    navegador = playwright.chromium.launch()
    yield navegador
    navegador.close()


@pytest.fixture
def pagina(chromium):
    """Un navegador limpio por prueba, sin cookies de otra."""
    contexto = chromium.new_context(locale="en-US")
    yield contexto.new_page()
    contexto.close()


@pytest.fixture(scope="session")
def servidor(keycloak, tmp_path_factory):
    proceso = sistema.servidor(keycloak, tmp_path_factory.mktemp("servidor"))
    try:
        proceso.iniciar()
        yield proceso
    finally:
        proceso.detener()


@pytest.fixture(scope="session")
def web(servidor, tmp_path_factory):
    proceso = sistema.web(servidor.puerto, tmp_path_factory.mktemp("web"))
    try:
        proceso.iniciar()
        yield proceso
    finally:
        proceso.detener()


def abrir_erp(playwright, web, **opciones):
    """Abre el ERP en su dirección de siempre, aunque la web de prueba use un puerto libre."""
    return playwright.chromium.launch(
        args=[f"--host-resolver-rules=MAP localhost:4200 127.0.0.1:{web.puerto}"], **opciones)


def pagina_erp(navegador):
    contexto = navegador.new_context(base_url=sistema.DIRECCION, locale="en-US", viewport={"width": 1440, "height": 900})
    contexto.set_default_timeout(15_000)
    yield contexto.new_page()
    contexto.close()


@pytest.fixture(scope="session")
def chromium_erp(playwright, web):
    navegador = abrir_erp(playwright, web)
    yield navegador
    navegador.close()


@pytest.fixture
def erp(chromium_erp):
    yield from pagina_erp(chromium_erp)


@pytest.fixture(scope="session")
def navegador_real(playwright, web):
    """Edge o Chrome: al volver con «Atrás» muestran la página guardada. El Chromium de Playwright no lo hace."""
    for canal in ("msedge", "chrome"):
        try:
            navegador = abrir_erp(playwright, web, channel=canal, ignore_default_args=["--disable-back-forward-cache"])
            break
        except Error:
            continue
    else:
        pytest.fail("Hace falta Edge o Chrome instalado")
    yield navegador
    navegador.close()


@pytest.fixture
def erp_real(navegador_real):
    yield from pagina_erp(navegador_real)
