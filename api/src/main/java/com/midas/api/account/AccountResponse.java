package com.midas.api.account;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

public record AccountResponse(
        String accountNumber,
        String holderName,
        BigDecimal balance,
        Currency currency,
        AccountStatus status,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt
) {
    public static AccountResponse from(Account account) {
        return new AccountResponse(
                account.getAccountNumber(),
                account.getHolderName(),
                account.getBalance(),
                account.getCurrency(),
                account.getStatus(),
                account.getCreatedAt(),
                account.getUpdatedAt()
        );
    }
}
