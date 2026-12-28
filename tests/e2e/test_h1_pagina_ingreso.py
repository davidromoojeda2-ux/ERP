"""H1-17: página de ingreso con la vista aprobada de prototipos-v2/web/web-acceso.html (specs/005, T049)."""
import re
import urllib.parse

import pytest
from playwright.sync_api import expect

from conftest import AXE, RAIZ, REGLAS_AXE, escribir
from test_h1_keycloak import WEB, direccion, escuchar_vuelta, esperar, ingresar

CAPTURAS = RAIZ / "test-results" / "h1-17"
TAMANOS = {"escritorio": (1440, 900), "laptop": (1024, 700), "celular": (412, 915), "angosto": (320, 640)}
RECHAZO = "El usuario o la contraseña no coinciden."
ESTILOS = RAIZ / "infra" / "keycloak" / "themes" / "techstore" / "login" / "resources" / "css" / "ingreso.css"


@pytest.fixture
def ingreso(keycloak, pagina):
    """La página limpia. Falla si el navegador anota un error o pide algo fuera de Keycloak."""
    problemas = []
    pagina.on("console", lambda m: problemas.append(m.text) if m.type == "error" else None)
    pagina.on("pageerror", lambda e: problemas.append(str(e)))
    pagina.on("requestfailed", lambda r: problemas.append(f"{r.url}: {r.failure}"))
    pagina.on("request", lambda r: None if r.url.startswith((keycloak.url, "data:")) else problemas.append(r.url))
    pagina.set_viewport_size({"width": 1440, "height": 900})
    pagina.goto(direccion(keycloak, WEB))
    yield pagina
    assert not problemas


def rechazar(pagina, usuario="nadie"):
    escribir(pagina, usuario, "equivocada-123")
    expect(pagina.get_by_role("alert")).to_be_visible()


def revisar(pagina, nombre):
    """Sin faltas de WCAG 2.2 AA, incluido el contraste, ni contenido que se salga (RNF-13)."""
    pagina.evaluate("document.fonts.ready")
    pagina.add_script_tag(path=str(AXE))
    CAPTURAS.mkdir(parents=True, exist_ok=True)
    for tamano, (ancho, alto) in TAMANOS.items():
        pagina.set_viewport_size({"width": ancho, "height": alto})
        pagina.screenshot(path=CAPTURAS / f"{nombre}-{tamano}.png", animations="disabled", full_page=True)
        faltas = pagina.evaluate("reglas => axe.run({ runOnly: reglas })", REGLAS_AXE)["violations"]
        assert not [(f["id"], [n["target"] for n in f["nodes"]]) for f in faltas], tamano
        assert not pagina.evaluate("document.documentElement.scrollWidth > innerWidth"), tamano


def test_vista_aprobada(ingreso):
    expect(ingreso).to_have_title("Inicia sesión en Tech Solutions")
    expect(ingreso.get_by_role("heading", level=1)).to_have_text("Inicia sesión")
    expect(ingreso.get_by_label("Usuario")).to_be_focused()
    expect(ingreso.get_by_label("Contraseña", exact=True)).to_have_attribute("autocomplete", "current-password")
    # Al mostrarla es un campo de texto: el navegador no debe corregirla ni aprenderla
    expect(ingreso.locator("#password")).to_have_attribute("spellcheck", "false")
    expect(ingreso.get_by_role("button", name="Iniciar sesión")).to_be_visible()
    expect(ingreso.get_by_text("Nunca des tu contraseña ni tu código.")).to_be_visible()
    # La recuperación llega en el Sprint 3
    expect(ingreso.get_by_text("Olvidé")).to_have_count(0)
    assert ingreso.evaluate("document.fonts.ready.then(() => document.fonts.check('600 16px Barlow'))")
    assert ingreso.evaluate("[...document.fonts].some(f => f.family === 'Barlow' && f.status === 'loaded')")


def test_H1_E3_mismo_aviso_en_ambos_errores(keycloak, ingreso):
    avisos = []
    for usuario in ("nadie", "rocio"):
        ingreso.goto(direccion(keycloak, WEB))
        expect(ingreso.get_by_role("alert")).to_have_count(0)
        rechazar(ingreso, usuario)
        avisos.append(ingreso.get_by_role("alert").inner_text())
        for campo in ("Usuario", "Contraseña"):
            expect(ingreso.get_by_label(campo, exact=True)).to_have_attribute("aria-invalid", "true")
        expect(ingreso.get_by_label("Usuario")).to_have_value(usuario)
        expect(ingreso.get_by_label("Contraseña", exact=True)).to_have_value("")
    assert avisos == [RECHAZO, RECHAZO]


def test_FR_002_una_contrasena_equivocada_no_revela_una_cuenta_desactivada(ingreso):
    rechazar(ingreso, "pedro")
    expect(ingreso.get_by_role("alert")).to_have_text(RECHAZO)


def test_se_usa_solo_con_el_teclado(keycloak, ingreso):
    vueltas = escuchar_vuelta(ingreso, WEB)
    ingreso.keyboard.type("ana")
    orden = []
    for _ in range(3):
        ingreso.keyboard.press("Tab")
        orden.append(ingreso.evaluate("document.activeElement.id"))
        assert ingreso.evaluate("getComputedStyle(document.activeElement).outlineStyle") == "solid"
    assert orden == ["password", "mostrar", "kc-login"]
    ingreso.focus("#password")
    ingreso.evaluate("clave => document.activeElement.value = clave", keycloak.clave("ana"))
    ingreso.keyboard.press("Enter")
    assert esperar(ingreso, vueltas)["code"]


def test_mostrar_contrasena(keycloak, ingreso):
    clave, mostrar = ingreso.get_by_label("Contraseña", exact=True), ingreso.get_by_role("switch", name="Mostrar contraseña")
    clave.fill("equivocada-123")
    expect(clave).to_have_attribute("type", "password")
    mostrar.check()
    expect(clave).to_have_attribute("type", "text")
    mostrar.uncheck()
    expect(clave).to_have_attribute("type", "password")


def test_la_contrasena_visible_se_oculta_al_enviar(ingreso):
    """Como texto, el navegador la guardaría entre sus sugerencias."""
    ingreso.fill("#username", "ana")
    ingreso.fill("#password", "inventada-123")
    ingreso.get_by_role("switch", name="Mostrar contraseña").check()
    ingreso.evaluate("""() => document.forms[0].addEventListener('submit', (e) => {
        e.preventDefault(); document.body.dataset.tipo = document.getElementById('password').type; })""")
    ingreso.click("#kc-login")
    assert ingreso.evaluate("document.body.dataset.tipo") == "password"


def test_los_colores_son_los_de_la_direccion_visual():
    """Keycloak no puede usar los tokens de la web: su copia se compara con la de los prototipos (docs/04)."""
    def colores(archivo):
        pares = re.findall(r"--([\w-]+):\s*(#[0-9a-f]{3,6})", archivo.read_text(encoding="utf-8").lower())
        return {n: "#" + "".join(c * 2 for c in v[1:]) if len(v) == 4 else v for n, v in pares}
    pagina, prototipo = colores(ESTILOS), colores(RAIZ / "prototipos-v2" / "compartido" / "styles.css")
    comunes = pagina.keys() & prototipo.keys()
    assert {"grafito", "rojo", "falla"} <= comunes
    assert {n: pagina[n] for n in comunes} == {n: prototipo[n] for n in comunes}


def test_el_error_va_en_rojo_entero_y_con_letra_blanca(ingreso):
    """docs/04, «Jerarquía del color»: el error lleva color entero y su «!», que el lector de pantalla no lee."""
    rechazar(ingreso)
    aviso = ingreso.get_by_role("alert")
    expect(aviso).to_have_css("background-color", "rgb(217, 45, 32)")
    expect(aviso).to_have_css("color", "rgb(255, 255, 255)")
    assert aviso.evaluate("e => getComputedStyle(e, '::before').content") == '"!" / ""'
    expect(aviso).to_have_text(RECHAZO)


def test_H1_E26_apagado_dice_que_falta_y_se_enciende_al_completar(ingreso):
    envios = []
    ingreso.on("request", lambda r: envios.append(r.url) if r.method == "POST" else None)
    usuario, clave, boton = ingreso.locator("#username"), ingreso.locator("#password"), ingreso.locator("#kc-login")
    expect(boton).to_have_attribute("aria-disabled", "true")
    expect(boton).to_have_css("border-style", "dashed")
    # Playwright no toca un botón con aria-disabled; una persona sí
    boton.click(force=True)
    expect(usuario).to_be_focused()
    expect(usuario).to_have_accessible_description("Escribe tu usuario.")
    expect(clave).to_have_accessible_description("Escribe tu contraseña.")
    expect(clave).to_have_accessible_name("Contraseña")
    expect(clave).to_have_css("box-shadow", "rgb(180, 35, 24) 0px 0px 0px 1px inset")
    revisar(ingreso, "login-falta")
    usuario.fill("ana")
    expect(ingreso.get_by_text("Escribe tu usuario.")).to_have_count(0)
    usuario.press("Enter")
    expect(clave).to_be_focused()
    assert not envios
    clave.fill("equivocada-123")
    expect(boton).not_to_have_attribute("aria-disabled", "true")
    expect(ingreso.locator(".aviso-campo")).to_have_count(0)
    clave.fill("")
    expect(boton).to_have_attribute("aria-disabled", "true")


def test_H1_E26_lo_que_rellena_el_navegador_enciende_el_boton(keycloak, ingreso):
    """Sin `input` ni `change`, como algunos gestores: el toque vuelve a leer los campos y no estorba."""
    vueltas = escuchar_vuelta(ingreso, WEB)
    ingreso.evaluate("""clave => { document.getElementById('username').value = 'ana';
        document.getElementById('password').value = clave; }""", keycloak.clave("ana"))
    ingreso.locator("#kc-login").click(force=True)
    assert esperar(ingreso, vueltas)["code"]


def test_H1_E26_un_campo_rellenado_que_aun_no_se_puede_leer_no_cuenta_como_vacio(ingreso):
    """Chrome guarda lo rellenado hasta el primer toque: solo lo delata `:autofill`."""
    ingreso.evaluate("""() => { for (const id of ['username', 'password']) {
        const campo = document.getElementById(id), original = campo.matches.bind(campo);
        campo.matches = (s) => s === ':autofill' || original(s); }
        document.getElementById('password').dispatchEvent(new AnimationEvent('animationstart', { bubbles: true })); }""")
    expect(ingreso.locator("#kc-login")).not_to_have_attribute("aria-disabled", "true")


@pytest.mark.parametrize("vista", ["login", "login-error"])
def test_RNF_13_contraste_y_tamanos(ingreso, vista):
    if vista == "login-error":
        rechazar(ingreso, "jramos")
    revisar(ingreso, vista)


def test_en_el_celular_queda_el_formulario(ingreso):
    """La app abre esta misma página en el navegador del equipo (prototipo app-acceso.html)."""
    expect(ingreso.locator(".placa")).to_be_visible()
    ingreso.set_viewport_size({"width": 412, "height": 915})
    expect(ingreso.locator(".placa")).to_be_hidden()
    expect(ingreso.get_by_text("Tech Solutions", exact=True).locator("visible=true")).to_have_count(1)
    boton = ingreso.locator("#kc-login").bounding_box()
    assert boton["height"] >= 48 and boton["width"] > 340
    assert boton["y"] + boton["height"] < 915


def test_quien_ya_ingreso_puede_entrar_con_otra_cuenta(keycloak, ingreso):
    ingresar(keycloak, ingreso, WEB, "ana")
    escuchar_vuelta(ingreso, WEB)
    ingreso.goto(direccion(keycloak, WEB))
    expect(ingreso.get_by_label("Usuario")).to_have_value("ana")
    expect(ingreso.get_by_label("Contraseña", exact=True)).to_be_focused()
    expect(ingreso.get_by_text("Escribe tu contraseña para seguir.")).to_be_visible()
    revisar(ingreso, "otra-vez")
    ingreso.get_by_role("link", name="Entrar con otra cuenta").click()
    expect(ingreso.get_by_label("Usuario")).to_have_value("")


def test_H1_E20_con_su_contrasena_la_cuenta_desactivada_lee_que_hacer(keycloak, ingreso):
    """Solo quien sabe la contraseña lo lee: con otra, el aviso es el de siempre (FR-002)."""
    escribir(ingreso, "pedro", keycloak.clave("pedro"))
    expect(ingreso.get_by_role("alert")).to_have_text("Tu cuenta no tiene acceso. Pide al administrador que la active.")


def test_al_volver_con_atras_la_contrasena_esta_oculta(keycloak, ingreso):
    """Otra persona escribiría la suya a la vista de todos."""
    ingreso.fill("#password", "inventada-123")
    ingreso.get_by_role("switch", name="Mostrar contraseña").check()
    ingreso.goto(f"{keycloak.url}/realms/techstore")
    ingreso.go_back()
    expect(ingreso.get_by_role("switch", name="Mostrar contraseña")).not_to_be_checked()
    expect(ingreso.locator("#password")).to_have_attribute("type", "password")
    expect(ingreso.locator("#password")).to_have_value("")


def test_pagina_vencida(ingreso):
    """Keycloak la muestra cuando el formulario ya no corresponde al paso en que va el ingreso."""
    accion = ingreso.locator("#kc-form-login").get_attribute("action")
    ingreso.goto(re.sub(r"execution=[^&]+", "execution=otro", accion))
    expect(ingreso.get_by_role("heading", level=1)).to_have_text("Esta página venció")
    revisar(ingreso, "vencida")
    ingreso.get_by_role("link", name="Volver a entrar").click()
    expect(ingreso.locator("#kc-login")).to_be_visible()


def test_cierre_por_confirmar(keycloak, ingreso):
    """Aparece si el cierre no lleva la credencial de la sesión (research R5, plan B)."""
    ingresar(keycloak, ingreso, WEB, "ana")
    salida = urllib.parse.urlencode({"client_id": WEB, "post_logout_redirect_uri": "http://localhost:4200/ingreso"})
    escuchar_vuelta(ingreso, WEB)
    ingreso.goto(f"{keycloak.url}/realms/techstore/protocol/openid-connect/logout?{salida}")
    expect(ingreso.get_by_role("heading", level=1)).to_have_text("Cierra la sesión anterior")
    expect(ingreso.get_by_role("button", name="Cerrar sesión")).to_be_visible()
    revisar(ingreso, "cerrar")


def test_direccion_no_permitida(keycloak, pagina):
    pagina.goto(direccion(keycloak, WEB, redirect_uri="https://otro.example/"))
    expect(pagina.get_by_role("heading", level=1)).to_have_text("No se pudo abrir esta página")
    expect(pagina.locator("#kc-login")).to_have_count(0)
    revisar(pagina, "error")
    expect(pagina.get_by_text("redirect_uri")).to_have_count(0)
