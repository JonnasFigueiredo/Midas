package com.midas.api.common.error;

public class ResourceNotFoundException extends RuntimeException {

    private final String resource;
    private final String field;
    private final String value;

    public ResourceNotFoundException(String resource, String field, String value) {
        super("%s with %s='%s' not found".formatted(resource, field, value));
        this.resource = resource;
        this.field = field;
        this.value = value;
    }

    public String getResource() {
        return resource;
    }

    public String getField() {
        return field;
    }

    public String getValue() {
        return value;
    }
}
