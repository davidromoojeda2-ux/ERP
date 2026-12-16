<#import "template.ftl" as layout>
<@layout.registrationLayout displayMessage=false; section>
    <#if section = "header">
        ${msg("errorTitle")}
    <#elseif section = "form">
        <#-- El detalle de Keycloak es técnico y queda en su registro -->
        <p>${msg("abreOtraVez")}</p>
    </#if>
</@layout.registrationLayout>
