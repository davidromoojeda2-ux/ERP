<#import "template.ftl" as layout>
<#assign falla = messagesPerField.existsError('totp', 'userLabel')>
<#-- El aviso propio de Keycloak repite el título -->
<@layout.registrationLayout displayMessage=(!falla && message?? && message.type == 'error'); section>
    <#if section = "header">
        ${msg("loginTotpTitle")}
    <#elseif section = "form">
        <p>${msg("loginTotpSubtitulo")}</p>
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
            <input type="hidden" name="userLabel" value="Celular">
            <#if mode??><input type="hidden" name="mode" value="${mode}"></#if>
            <button class="boton" id="saveTOTPBtn" type="submit">${msg("conectarCelular")}</button>
        </form>
    </#if>
</@layout.registrationLayout>
