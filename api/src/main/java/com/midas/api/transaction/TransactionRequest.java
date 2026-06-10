package com.midas.api.transaction;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.midas.api.account.Currency;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

@JsonInclude(JsonInclude.Include.NON_NULL)
@Schema(description = "Payload para criar uma transacao (DEBIT, CREDIT ou TRANSFER).")
public record TransactionRequest(
        @Schema(example = "TRANSFER", description = "DEBIT | CREDIT | TRANSFER")
        @NotNull
        TransactionType type,

        @Schema(example = "100001", description = "Numero da conta de origem (para DEBIT/TRANSFER) ou destino (para CREDIT)")
        @NotBlank
        @Pattern(regexp = "\\d{6}", message = "deve conter exatamente 6 digitos")
        String accountNumber,

        @Schema(example = "100002", description = "Conta contraparte. Obrigatorio quando type=TRANSFER, ignorado caso contrario.")
        @Pattern(regexp = "\\d{6}", message = "deve conter exatamente 6 digitos")
        String counterpartyAccountNumber,

        @Schema(example = "150.00")
        @NotNull
        @DecimalMin(value = "0.01", message = "deve ser maior que zero")
        @Digits(integer = 15, fraction = 4)
        BigDecimal amount,

        @Schema(example = "BRL")
        @NotNull
        Currency currency,

        @Schema(example = "Pagamento de aluguel")
        @Size(max = 255)
        String description
) {
}
