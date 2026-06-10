package com.midas.api.common.error;

public class AccountNotActiveException extends RuntimeException {
    private final String accountNumber;
    private final String currentStatus;

    public AccountNotActiveException(String accountNumber, String currentStatus) {
        super("Account '%s' is not ACTIVE (current status: %s)".formatted(accountNumber, currentStatus));
        this.accountNumber = accountNumber;
        this.currentStatus = currentStatus;
    }

    public String getAccountNumber() { return accountNumber; }
    public String getCurrentStatus() { return currentStatus; }
}
