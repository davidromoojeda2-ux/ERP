<#import "template.ftl" as layout>
<@layout.registrationLayout; section>
    <#if section = "header">
        ${msg("pageExpiredTitle")}
    <#elseif section = "form">
        <p>${msg("pageExpiredMsg1")}</p>
        <a class="boton" id="loginRestartLink" href="${url.loginRestartFlowUrl}">${msg("doContinue")}</a>
    </#if>
</@layout.registrationLayout>
