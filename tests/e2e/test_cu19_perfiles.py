"""CU-19, historia 2: los perfiles, un módulo a la vez, y su efecto en quien los usa (specs/007, T062).

Hoy solo existen los módulos Usuarios y Perfiles y permisos, y los dos piden el código del celular. Por eso
quien usa el perfil es Beatriz, que puede entrar con código: durante la prueba deja de ser Administradora.
"""
import json

import pytest
from playwright.sync_api import expect

from conftest import RAIZ, escribir, pagina_erp, sql
from test_cu19_ingreso import (  # noqa: F401 (fixtures)
    BEATRIZ, beatriz_sin_celular, clave_manual, codigo, secreto_elena, teclear)
from test_cu19_menu import MIRAFLORES, menu, titulo
from test_cu19_usuarios import entrar_elena, interruptor, ventana
from test_h1_web import cerrar, pagina_de_ingreso, revisar_accesibilidad

TEXTOS = json.loads((RAIZ / "web/projects/erp-admin/src/i18n/es-PE.json").read_text(encoding="utf-8"))
PERFILES = TEXTOS["profiles"]
EDITOR, NIVELES = PERFILES["editor"], PERFILES["editor"]["levels"]
REVISAR, CREAR, APAGAR = PERFILES["reviewDialog"], PERFILES["createDialog"], PERFILES["deactivateDialog"]
INICIALES = ["Administrador", "Gerente", "Supervisor", "Cajero", "Vendedor", "Almacenero", "Técnico", "Comprador",
             "Contador", "Recursos humanos"]


def permisos(keycloak, clave):
    """Los permisos guardados de un perfil, por su nombre sin tildes ni mayúsculas."""
    return sql(keycloak, f"""select permission_code from identity.profile_permission
        join identity.profile on profile.id = profile_id where name_key = '{clave}' order by 1""").split()


def limites(keycloak, clave):
    """Los que rigen: uno de un módulo que la tienda no tiene se guarda, pero no vale ni se copia (T057)."""
    return sql(keycloak, f"""select limit_type, value from identity.v_profile_limit
        join identity.profile on profile.id = profile_id where name_key = '{clave}' order by 1""").split()


def anotar_errores(pagina):
    errores = []
    pagina.on("console", lambda m: errores.append(m.text) if m.type in ("error", "warning") else None)
    pagina.on("pageerror", lambda e: errores.append(str(e)))
    return errores


def abrir_perfiles(erp):
    erp.get_by_role("navigation").get_by_role("link", name=PERFILES["title"]).click()
    expect(titulo(erp)).to_have_text(PERFILES["title"])
    return erp.get_by_role("table", name=PERFILES["list"])


def abrir_modulo(erp, nombre):
    erp.get_by_role("navigation", name=EDITOR["modules"]).get_by_role("button", name=nombre).click()
    modulo = erp.get_by_role("region", name=nombre, exact=True)
    expect(modulo).to_be_visible()
    return modulo


def nivel(modulo, nombre):
    return modulo.get_by_role("radio", name=NIVELES[nombre], exact=True)


def revisar(erp, nombre):
    revisar_accesibilidad(erp, nombre)
    erp.set_viewport_size({"width": 1440, "height": 900})


def guardar(erp, perfil, motivo):
    erp.get_by_role("button", name=EDITOR["review"]).click()
    resumen = ventana(erp, REVISAR["heading"].format(name=perfil))
    resumen.get_by_label(PERFILES["reason"]).fill(motivo)
    resumen.get_by_role("button", name=REVISAR["submit"]).click()
    expect(resumen).to_be_hidden()
    expect(erp.get_by_text(EDITOR["saved"])).to_be_visible()


@pytest.fixture
def otra(chromium_erp):
    """El navegador de la otra persona."""
    yield from pagina_erp(chromium_erp)


@pytest.fixture
def beatriz_con(keycloak, beatriz_sin_celular):  # noqa: F811
    """Cambia el perfil de Beatriz por otro, solo en Miraflores; al terminar vuelve a ser Administradora."""
    def cambiar(clave):
        sql(keycloak, f"""update identity.user_profile set branch_id = '{MIRAFLORES}',
            profile_id = (select id from identity.profile where name_key = '{clave}') where user_id = '{BEATRIZ}'""")

    sql(keycloak, f"update identity.app_user set phone_connected_at = null where id = '{BEATRIZ}'")
    yield cambiar
    sql(keycloak, f"""update identity.user_profile set branch_id = null,
        profile_id = (select id from identity.profile where code = 'ADMIN') where user_id = '{BEATRIZ}'""")


def test_CU_19_E8_E11_y_E15_ve_los_perfiles_cambia_acciones_y_las_descarta(
        keycloak, erp, secreto_elena):  # noqa: F811
    entrar_elena(keycloak, erp, secreto_elena)
    errores = anotar_errores(erp)
    antes = permisos(keycloak, "cajero")

    # CU-19-E8: los doce iniciales, con sus módulos, cuántos los usan y si están activos
    lista = abrir_perfiles(erp)
    assert erp.title() == PERFILES["tab"]
    expect(lista.locator("tbody tr")).to_have_count(12)
    expect(erp.get_by_text("12 perfiles")).to_be_visible()
    for nombre in INICIALES:
        expect(lista.get_by_role("button", name=nombre, exact=True)).to_be_visible()
        expect(interruptor(lista, f"{nombre} activo")).to_be_checked()
    fila = lista.get_by_role("row").filter(has=erp.get_by_role("button", name="Administrador", exact=True))
    expect(fila.get_by_role("cell")).to_have_text(["Usuarios y Perfiles y permisos", "2 usuarios", ""])
    revisar(erp, "cu-19-perfiles")

    # El que administra no se apaga: lo dice y sigue encendido
    interruptor(lista, "Administrador activo").click()
    expect(erp.get_by_text(PERFILES["alwaysActive"].format(name="Administrador"))).to_be_visible()
    expect(interruptor(lista, "Administrador activo")).to_be_checked()

    erp.get_by_label(PERFILES["search"]).fill("tecnico")
    expect(lista.locator("tbody tr")).to_have_count(1)
    erp.get_by_label(PERFILES["search"]).fill("")

    # CU-19-E11: «Crear» enciende «Ver»; apagar «Ver» apaga el módulo entero
    lista.get_by_role("button", name="Cajero", exact=True).click()
    expect(titulo(erp)).to_have_text("Cajero")
    modulo = abrir_modulo(erp, "Usuarios")
    expect(nivel(modulo, "none")).to_be_checked()
    interruptor(modulo, "Crear").check()
    expect(interruptor(modulo, "Ver")).to_be_checked()
    expect(nivel(modulo, "custom")).to_be_checked()
    expect(erp.get_by_text(EDITOR["changes"].format(count=2))).to_be_visible()
    revisar(erp, "cu-19-perfil")
    interruptor(modulo, "Ver").uncheck()
    expect(modulo.get_by_role("switch", checked=True)).to_have_count(0)
    expect(nivel(modulo, "none")).to_be_checked()

    # El nivel también se elige solo con el teclado
    nivel(modulo, "none").focus()
    erp.keyboard.press("ArrowRight")
    expect(nivel(modulo, "view")).to_be_checked()
    expect(interruptor(modulo, "Ver")).to_be_checked()

    # CU-19-E15: descartar, o salir de la pantalla, deja el perfil como estaba
    erp.get_by_role("button", name=EDITOR["discard"]).click()
    expect(nivel(modulo, "none")).to_be_checked()
    expect(erp.get_by_text(EDITOR["unchanged"])).to_be_visible()
    expect(erp.get_by_role("button", name=EDITOR["review"])).to_be_disabled()
    interruptor(modulo, "Ver").check()
    erp.get_by_role("link", name=EDITOR["back"]).click()
    lista.get_by_role("button", name="Cajero", exact=True).click()
    modulo = abrir_modulo(erp, "Usuarios")
    expect(interruptor(modulo, "Ver")).not_to_be_checked()
    assert permisos(keycloak, "cajero") == antes
    assert not errores


def test_CU_19_E9_E14_y_E17_crea_copiando_guarda_con_motivo_y_apaga(
        keycloak, erp, otra, secreto_elena, beatriz_con):  # noqa: F811
    entrar_elena(keycloak, erp, secreto_elena)
    errores = anotar_errores(erp)
    lista = abrir_perfiles(erp)

    # CU-19-E10: el nombre repetido se avisa al salir del campo
    erp.get_by_role("button", name=PERFILES["create"]).click()
    crear = ventana(erp, CREAR["heading"])
    crear.get_by_label(CREAR["name"]).fill("CAJERO")
    crear.get_by_label(CREAR["name"]).press("Tab")
    expect(crear.get_by_text(PERFILES["errors"]["exists"].format(name="Cajero"))).to_be_visible()
    revisar(erp, "cu-19-crear-perfil")

    # CU-19-E9: nace con lo mismo que Cajero
    crear.get_by_label(CREAR["name"]).fill("Cajero de campaña")
    copiar = crear.get_by_label(CREAR["copyFrom"])
    copiar.click()
    assert copiar.evaluate("e => getComputedStyle(e, '::picker(select)').borderRadius") == "18px", "lista de la marca"
    erp.keyboard.press("Escape")
    expect(crear, "Escape cierra la lista, no la ventana").to_be_visible()
    copiar.select_option(label="Cajero")
    crear.get_by_role("button", name=CREAR["submit"]).click()
    expect(titulo(erp)).to_have_text("Cajero de campaña")
    assert permisos(keycloak, "cajero de campana") == permisos(keycloak, "cajero")
    assert limites(keycloak, "cajero de campana") == limites(keycloak, "cajero")

    # CU-19-E14: sin motivo no se guarda. El botón se anuncia apagado, pero al pulsarlo dice qué falta
    modulo = abrir_modulo(erp, "Usuarios")
    nivel(modulo, "view").check()
    erp.get_by_role("button", name=EDITOR["review"]).click()
    resumen = ventana(erp, REVISAR["heading"].format(name="Cajero de campaña"))
    expect(resumen.get_by_text(REVISAR["nobody"])).to_be_visible()
    resumen.get_by_role("button", name=REVISAR["submit"]).press("Enter")
    expect(resumen.get_by_text(PERFILES["errors"]["reason"])).to_be_visible()
    erp.keyboard.press("Escape")
    expect(resumen).to_be_hidden()
    expect(erp.get_by_role("button", name=EDITOR["review"])).to_be_focused()
    assert permisos(keycloak, "cajero de campana") == permisos(keycloak, "cajero")
    guardar(erp, "Cajero de campaña", "Revisan quién trabaja en la campaña")

    # CU-19-E9: cambiar la copia no cambia a Cajero, y copiar la copia trae sus permisos
    assert permisos(keycloak, "cajero de campana") == [*permisos(keycloak, "cajero"), "user:view"]
    assert "user:view" not in permisos(keycloak, "cajero")

    # Beatriz entra con ese perfil: ve Usuarios y no Perfiles
    beatriz_con("cajero de campana")
    otra.goto("/")
    pagina_de_ingreso(otra)
    escribir(otra, "beatriz", keycloak.clave("beatriz"))
    expect(otra.get_by_role("heading", level=1)).to_have_text("Conecta tu celular")
    teclear(otra, codigo(clave_manual(otra)))
    otra.keyboard.press("Enter")
    expect(titulo(otra)).to_have_text("Hola, Beatriz Luna")
    assert "Usuarios" in menu(otra) and PERFILES["title"] not in menu(otra)

    # CU-19-E14: al guardar, su menú cambia sin volver a entrar
    modulo = abrir_modulo(erp, PERFILES["title"])
    nivel(modulo, "view").check()
    erp.get_by_role("button", name=EDITOR["review"]).click()
    resumen = ventana(erp, REVISAR["heading"].format(name="Cajero de campaña"))
    expect(resumen.get_by_text("Beatriz Luna")).to_be_visible()
    revisar(erp, "cu-19-revisar-cambios")
    resumen.get_by_role("button", name=PERFILES["cancel"]).click()
    guardar(erp, "Cajero de campaña", "Consultan los perfiles")
    volver_a_la_pestana(otra)
    expect(otra.get_by_role("navigation").get_by_role("link", name=PERFILES["title"])).to_be_visible()

    # Beatriz lo mira, pero no puede cambiar nada
    abrir_perfiles(otra)
    expect(otra.get_by_role("button", name=PERFILES["create"])).to_have_count(0)
    otra.get_by_role("button", name="Cajero de campaña", exact=True).click()
    expect(otra.get_by_text(EDITOR["readOnly"])).to_be_visible()
    expect(otra.get_by_role("button", name=EDITOR["review"])).to_have_count(0)
    revisar(otra, "cu-19-perfil-solo-ver")

    # CU-19-E17: apagarlo nombra a quien lo usa y pide el motivo; ella pierde el acceso
    erp.get_by_role("link", name=EDITOR["back"]).click()
    activo = interruptor(lista, "Cajero de campaña activo")
    activo.click()
    apagar = ventana(erp, APAGAR["heading"].format(name="Cajero de campaña"))
    expect(apagar.get_by_text(APAGAR["one"].format(names="Beatriz Luna"))).to_be_visible()
    apagar.get_by_role("button", name=APAGAR["submit"]).press("Enter")
    expect(apagar.get_by_text(PERFILES["errors"]["reason"])).to_be_visible()
    revisar(erp, "cu-19-apagar-perfil")
    apagar.get_by_label(PERFILES["reason"]).fill("Terminó la campaña")
    apagar.get_by_role("button", name=APAGAR["submit"]).click()
    expect(apagar).to_be_hidden()
    expect(activo).not_to_be_checked()
    volver_a_la_pestana(otra)
    expect(otra.get_by_text(EDITOR["readOnly"])).to_have_count(0)
    expect(titulo(otra)).to_have_text(TEXTOS["session"]["notices"]["NO_PROFILE"]["heading"])

    # Encenderlo no pide motivo y ella lo recupera
    activo.click()
    expect(activo).to_be_checked()
    volver_a_la_pestana(otra)
    expect(otra.get_by_role("navigation").get_by_role("link", name="Usuarios")).to_be_visible()
    assert not errores

    erp.get_by_role("navigation").get_by_role("link", name=TEXTOS["menu"]["home"]).click()
    cerrar(erp)


def volver_a_la_pestana(pagina):
    """Pregunta por sus permisos sin recargar ni entrar otra vez, como al volver a la pestaña."""
    with pagina.expect_response("**/api/me/authorization"):
        pagina.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
