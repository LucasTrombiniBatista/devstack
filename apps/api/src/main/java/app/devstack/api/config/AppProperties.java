package app.devstack.api.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** Endereços para onde o navegador volta depois do login (ver application.yaml). */
@ConfigurationProperties(prefix = "app")
public record AppProperties(String loginSuccessUrl, String loginFailureUrl) {}
