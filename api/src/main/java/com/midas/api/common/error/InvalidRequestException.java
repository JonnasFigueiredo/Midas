package com.midas.api.common.error;

public class InvalidRequestException extends RuntimeException {
    private final String target;

    public InvalidRequestException(String message, String target) {
        super(message);
        this.target = target;
    }

    public String getTarget() {
        return target;
    }
}
