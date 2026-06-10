package com.midas.api.common.error;

public class CurrencyMismatchException extends RuntimeException {
    private final String fromCurrency;
    private final String toCurrency;

    public CurrencyMismatchException(String fromCurrency, String toCurrency) {
        super("Currency mismatch between accounts: %s vs %s".formatted(fromCurrency, toCurrency));
        this.fromCurrency = fromCurrency;
        this.toCurrency = toCurrency;
    }

    public String getFromCurrency() { return fromCurrency; }
    public String getToCurrency() { return toCurrency; }
}
