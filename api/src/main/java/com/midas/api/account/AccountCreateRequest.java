package com.midas.api.account;

import com.fasterxml.jackson.annotation.JsonInclude;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

@JsonInclude(JsonInclude.Include.NON_NULL)
@Schema(description = "Payload para criar uma nova conta financeira")
public record AccountCreateRequest(
        @Schema(example = "200001", description = "Numero unico da conta (6 digitos)")
        @NotBlank
        @Pattern(regexp = "\\d{6}", message = "deve conter exatamente 6 digitos")
        String accountNumber,

        @Schema(example = "Helena Martins")
        @NotBlank
        @Size(min = 2, max = 120)
        String holderName,

        @Schema(example = "BRL")
        @NotNull
        Currency currency,

        @Schema(example = "1000.00", description = "Saldo inicial (>= 0)")
        @NotNull
        @DecimalMin(value = "0.00", message = "deve ser maior ou igual a zero")
        @Digits(integer = 15, fraction = 4)
        BigDecimal initialBalance
) {
}
