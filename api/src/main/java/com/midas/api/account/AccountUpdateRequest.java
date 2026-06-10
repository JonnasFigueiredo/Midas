package com.midas.api.account;

import com.fasterxml.jackson.annotation.JsonInclude;
import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Size;

@JsonInclude(JsonInclude.Include.NON_NULL)
@Schema(description = "Payload para atualizar campos editaveis de uma conta. O balance NAO pode ser alterado por aqui — apenas via transacoes.")
public record AccountUpdateRequest(
        @Schema(example = "Helena Martins Silva")
        @Size(min = 2, max = 120)
        String holderName,

        @Schema(example = "BLOCKED")
        AccountStatus status
) {
}
