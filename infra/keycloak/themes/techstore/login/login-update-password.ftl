<#-- Crea tu contraseña: primer ingreso con la temporal (FR-021, FR-022, CU-19-E19 y E20). Vista aprobada: web-acceso.html «nueva» -->
<#import "template.ftl" as layout>
<#assign falla = messagesPerField.existsError('password','password-confirm')>
<#-- Mi cuenta abre esta página con su propio cliente (specs/009, R17) -->
<#assign cuenta = ((client.clientId)!'')?ends_with('-account')>
<@layout.registrationLayout displayMessage=!falla; section>
    <#if section = "header">
        ${msg(cuenta?then("cambiarTitle", "updatePasswordTitle"))}
    <#elseif section = "form">
        <#if cuenta>
            <p>${msg("cambiarSubtitulo")}</p>
        </#if>
        <#if falla>
            <@layout.aviso id="input-error">${kcSanitize(messagesPerField.getFirstError('password','password-confirm'))?no_esc}</@layout.aviso>
        </#if>
        <#-- Desde Mi cuenta Keycloak no guarda el usuario escrito; `username` viene siempre en esta página -->
        <form id="kc-passwd-update-form" action="${url.loginAction}" method="post" novalidate
              data-reglas data-usuario="${username!((auth.attemptedUsername)!'')}">
            <label class="campo"><span>${msg("passwordNew")}</span>
                <input id="password-new" name="password-new" type="password" autofocus autocomplete="new-password"
                       autocapitalize="none" autocorrect="off" spellcheck="false" aria-describedby="reglas<#if falla> input-error</#if>"
                       <#if falla>aria-invalid="true"</#if>></label>
            <label class="campo"><span>${msg("passwordConfirm")}</span>
                <input id="password-confirm" name="password-confirm" type="password" autocomplete="new-password"
                       autocapitalize="none" autocorrect="off" spellcheck="false" aria-describedby="reglas"
                       <#if falla>aria-invalid="true"</#if>></label>
            <label class="opcion"><input id="mostrar" type="checkbox" role="switch" data-mostrar="password-new password-confirm"><span>${msg("showPassword")}</span></label>
            <ul class="reglas" id="reglas" aria-live="polite">
                <li data-regla="largo">${msg("reglaLargo")}</li>
                <li data-regla="usuario">${msg("reglaUsuario")}</li>
                <li data-regla="igual">${msg("reglaIgual")}</li>
            </ul>
            <#if isAppInitiatedAction??>
                <input type="hidden" name="logout-sessions" value="on">
            </#if>
            <button class="boton" id="kc-update-password" type="submit">${msg("guardarContrasena")}</button>
        </form>
        <#if isAppInitiatedAction??>
            <form action="${url.loginAction}" method="post">
                <button class="enlace" id="cancelar" type="submit" name="cancel-aia" value="true">${msg("cancelar")}</button>
            </form>
        </#if>
    </#if>
</@layout.registrationLayout>
