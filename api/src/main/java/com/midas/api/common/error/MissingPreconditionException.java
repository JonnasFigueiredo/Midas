package com.midas.api.common.error;

public class MissingPreconditionException extends RuntimeException {
    private final String header;

    public MissingPreconditionException(String header) {
        super("Required precondition header '%s' is missing".formatted(header));
        this.header = header;
    }

    public String getHeader() {
        return header;
    }
}
