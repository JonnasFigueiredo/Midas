package com.midas.api.transaction;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.midas.api.account.Currency;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record TransactionResponse(
        Long id,
        String referenceId,
        String accountNumber,
        String counterpartyAccountNumber,
        TransactionType type,
        BigDecimal amount,
        Currency currency,
        String description,
        TransactionStatus status,
        OffsetDateTime createdAt
) {
    public static TransactionResponse from(Transaction tx) {
        return new TransactionResponse(
                tx.getId(),
                tx.getReferenceId(),
                tx.getAccount().getAccountNumber(),
                tx.getCounterpartyAccount() != null ? tx.getCounterpartyAccount().getAccountNumber() : null,
                tx.getType(),
                tx.getAmount(),
                tx.getCurrency(),
                tx.getDescription(),
                tx.getStatus(),
                tx.getCreatedAt()
        );
    }
}
