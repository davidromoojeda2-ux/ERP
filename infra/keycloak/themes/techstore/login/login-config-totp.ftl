<#import "template.ftl" as layout>
<#assign falla = messagesPerField.existsError('totp', 'userLabel')>
<#-- Mi cuenta abre esta página con su propio cliente (specs/009, R17) -->
<#assign cuenta = ((client.clientId)!'')?ends_with('-account')>
<#assign otro = cuenta && (totp.otpCredentials)?? && totp.otpCredentials?size gt 0>
<#-- El aviso propio de Keycloak repite el título -->
<@layout.registrationLayout displayMessage=(!falla && message?? && message.type == 'error'); section>
    <#if section = "header">
        ${msg(otro?then("celularNuevoTitle", "loginTotpTitle"))}
    <#elseif section = "form">
        <p>${msg(otro?then("celularNuevoSubtitulo", cuenta?then("encenderSubtitulo", "loginTotpSubtitulo")))}</p>
        <#if falla>
            <@layout.aviso id="input-error">${kcSanitize(messagesPerField.getFirstError('totp', 'userLabel'))?no_esc}</@layout.aviso>
        </#if>
        <form id="kc-totp-settings-form" action="${url.loginAction}" method="post" novalidate>
            <div class="enrolar">
                <div class="qr">
                    <#if mode?? && mode = "manual">
                        <p>${msg("loginTotpManualStep2")}</p>
                        <b id="kc-totp-secret-key">${totp.totpSecretEncoded}</b>
                        <a class="enlace" id="mode-barcode" href="${totp.qrUrl}">${msg("loginTotpScanBarcode")}</a>
                    <#else>
                        <img id="kc-totp-secret-qr-code" src="data:image/png;base64, ${totp.totpSecretQrCode}" alt="${msg("qrAlt")}">
                        <a class="enlace" id="mode-manual" href="${totp.manualUrl}">${msg("loginTotpUnableToScan")}</a>
                    </#if>
                </div>
                <ol>
                    <li>${msg("loginTotpPaso1")}</li>
                    <li>${msg(((mode!) = "manual")?then("loginTotpPaso2Manual", "loginTotpPaso2"))}</li>
                    <li>${msg("loginTotpPaso3")}<@layout.codigo campo="totp" falla=falla/></li>
                </ol>
            </div>
            <input type="hidden" name="totpSecret" value="${totp.totpSecret}">
            <#-- Keycloak no acepta dos celulares con el mismo nombre: la hora los distingue y nadie la ve -->
            <input type="hidden" name="userLabel" value="Celular ${.now?string("yyyy-MM-dd HH:mm:ss.SSS")}">
            <#if otro>
                <input type="hidden" name="logout-sessions" value="on">
            </#if>
            <#if mode??><input type="hidden" name="mode" value="${mode}"></#if>
            <div class="acciones">
                <button class="boton" id="saveTOTPBtn" type="submit">${msg("conectarCelular")}</button>
                <#if isAppInitiatedAction??>
                    <button class="boton boton--sec" id="cancelar" type="submit" form="salir" name="cancel-aia" value="true">${msg("cancelar")}</button>
                </#if>
            </div>
        </form>
        <#if isAppInitiatedAction??>
            <form id="salir" action="${url.loginAction}" method="post"></form>
        </#if>
    </#if>
</@layout.registrationLayout>
