"""CU-19, historia 1: menú según el perfil, direcciones ajenas y personas sin perfil (specs/007)."""
import json

import pytest
from playwright.sync_api import expect

from conftest import RAIZ, escribir, sql
from test_h1_web import pagina_de_ingreso, revisar_accesibilidad, sucursales

TEXTOS = json.loads((RAIZ / "web/projects/erp-admin/src/i18n/es-PE.json").read_text(encoding="utf-8"))
INICIO, SIN_ACCESO, SIN_PERFIL = TEXTOS["menu"]["home"], TEXTOS["denied"], TEXTOS["session"]["notices"]["NO_PROFILE"]
CUENTA = TEXTOS["menu"]["account"]
MIRAFLORES, SAN_ISIDRO = "01940000-0000-7000-8000-000000000101", "01940000-0000-7000-8000-000000000102"
ANA, ROCIO = "01940000-0000-7000-8000-000000000001", "01940000-0000-7000-8000-000000000003"


def entrar(keycloak, erp, usuario):
    """Llega a la pantalla que le toque, tenga o no perfil."""
    erp.goto("/")
    pagina_de_ingreso(erp)
    escribir(erp, usuario, keycloak.clave(usuario))
    expect(erp.get_by_role("main").get_by_role("heading", level=1)).to_be_visible()


def menu(erp):
    return [x.strip() for x in erp.get_by_role("navigation").get_by_role("link").all_text_contents()]


def titulo(erp):
    return erp.get_by_role("main").get_by_role("heading", level=1)


@pytest.fixture
def perfil_de_rocio(keycloak):
    """Da a Rocío el perfil Cajero en Miraflores y, al terminar, lo quita."""
    def dar():
        sql(keycloak, f"""insert into identity.user_profile (id, user_id, profile_id, branch_id)
            select gen_random_uuid(), '{ROCIO}', id, '{MIRAFLORES}' from identity.profile where name_key = 'cajero'""")

    yield dar
    sql(keycloak, f"delete from identity.user_profile where user_id = '{ROCIO}'")


def test_el_menu_no_ofrece_modulos_que_todavia_no_tienen_pantalla(keycloak, erp):
    """CU-19-E1 y CU-19-E2 los cubre shell.spec.ts hasta que haya una primera pantalla (T052)."""
    entrar(keycloak, erp, "ana")
    expect(titulo(erp)).to_have_text("Hola, Ana Torres")
    assert menu(erp) == [INICIO, CUENTA]


@pytest.mark.parametrize("ruta", ["/perfiles", "/usuarios/nuevo"])
def test_CU_19_E3_una_direccion_que_no_abre_dice_sin_acceso_y_ofrece_volver(keycloak, erp, ruta):
    errores = []
    entrar(keycloak, erp, "luis")
    erp.on("console", lambda m: errores.append(m.text) if m.type in ("error", "warning") else None)
    erp.on("pageerror", lambda e: errores.append(str(e)))
    erp.goto(ruta)
    expect(titulo(erp)).to_have_text(SIN_ACCESO["heading"])
    expect(erp.get_by_text(SIN_ACCESO["message"])).to_be_visible()
    assert erp.url.endswith(ruta) and erp.title() == SIN_ACCESO["tab"]
    assert "Luis Rojas" not in erp.inner_text("body")
    revisar_accesibilidad(erp, "cu-19-sin-acceso")

    erp.get_by_role("link", name=SIN_ACCESO["action"]).click()
    expect(titulo(erp)).to_have_text("Hola, Luis Rojas")
    assert not errores


def test_CU_19_E4_sin_perfil_lo_explica_y_comprobar_de_nuevo_abre_su_menu(keycloak, erp, perfil_de_rocio):
    entrar(keycloak, erp, "rocio")
    expect(titulo(erp)).to_have_text(SIN_PERFIL["heading"])
    expect(erp.get_by_text(SIN_PERFIL["message"])).to_be_visible()
    assert menu(erp) == [INICIO]
    revisar_accesibilidad(erp, "cu-19-sin-perfil")

    comprobar = erp.get_by_role("button", name=SIN_PERFIL["action"])
    with erp.expect_response("**/api/me/authorization"):
        comprobar.click()
    expect(titulo(erp)).to_have_text(SIN_PERFIL["heading"])

    perfil_de_rocio()
    comprobar.click()
    expect(titulo(erp)).to_have_text("Hola, Rocío Salinas")
    assert sucursales(erp) == ["Miraflores"]


def test_CU_19_E4_sin_perfil_tambien_puede_cerrar_su_sesion(keycloak, erp):
    entrar(keycloak, erp, "rocio")
    erp.get_by_role("button", name=TEXTOS["session"]["close"]).click()
    pagina_de_ingreso(erp)


def test_FR_004_si_le_quitan_el_perfil_la_pantalla_abierta_se_entera(keycloak, erp, perfil_de_rocio):
    perfil_de_rocio()
    entrar(keycloak, erp, "rocio")
    expect(titulo(erp)).to_have_text("Hola, Rocío Salinas")
    sql(keycloak, f"delete from identity.user_profile where user_id = '{ROCIO}'")
    # Al volver a la pestaña, sin recargar ni entrar otra vez
    erp.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
    expect(titulo(erp)).to_have_text(SIN_PERFIL["heading"])


def test_FR_004_si_le_quitan_una_sucursal_sale_de_la_lista_abierta(keycloak, erp):
    entrar(keycloak, erp, "ana")
    expect(titulo(erp)).to_have_text("Hola, Ana Torres")
    assert sucursales(erp) == ["Miraflores", "San Isidro"]
    asignacion = f"user_id = '{ANA}' and branch_id = '{SAN_ISIDRO}'"
    perfil = sql(keycloak, f"delete from identity.user_profile where {asignacion} returning profile_id").strip()
    try:
        erp.evaluate("document.dispatchEvent(new Event('visibilitychange'))")
        expect(erp.get_by_text("San Isidro")).to_have_count(0)
        expect(titulo(erp)).to_have_text("Hola, Ana Torres")
        assert sucursales(erp) == ["Miraflores"]
    finally:
        sql(keycloak, f"""insert into identity.user_profile (id, user_id, profile_id, branch_id)
            values (gen_random_uuid(), '{ANA}', '{perfil}', '{SAN_ISIDRO}')""")
