package com.midas.api.common.error;

public class AccountAlreadyExistsException extends RuntimeException {
    private final String accountNumber;

    public AccountAlreadyExistsException(String accountNumber) {
        super("Account with accountNumber='%s' already exists".formatted(accountNumber));
        this.accountNumber = accountNumber;
    }

    public String getAccountNumber() {
        return accountNumber;
    }
}
