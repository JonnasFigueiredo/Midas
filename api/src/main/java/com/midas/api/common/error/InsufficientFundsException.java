package com.midas.api.common.error;

import java.math.BigDecimal;

public class InsufficientFundsException extends RuntimeException {
    private final String accountNumber;
    private final BigDecimal currentBalance;
    private final BigDecimal requestedAmount;

    public InsufficientFundsException(String accountNumber, BigDecimal currentBalance, BigDecimal requestedAmount) {
        super("Insufficient funds in account '%s'. Balance=%s, requested=%s"
                .formatted(accountNumber, currentBalance, requestedAmount));
        this.accountNumber = accountNumber;
        this.currentBalance = currentBalance;
        this.requestedAmount = requestedAmount;
    }

    public String getAccountNumber() { return accountNumber; }
    public BigDecimal getCurrentBalance() { return currentBalance; }
    public BigDecimal getRequestedAmount() { return requestedAmount; }
}
