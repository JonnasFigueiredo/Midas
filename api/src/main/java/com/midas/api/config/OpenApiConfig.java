package com.midas.api.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI midasOpenAPI() {
        return new OpenAPI().info(new Info()
                .title("Midas API")
                .description("API de servicos financeiros (contas e transacoes) — estilo SAP BTP")
                .version("0.1.0")
                .contact(new Contact().name("Midas").url("https://github.com/"))
                .license(new License().name("MIT")));
    }
}
