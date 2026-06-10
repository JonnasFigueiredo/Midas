package com.midas.api.common.error;

public class StaleResourceException extends RuntimeException {
    private final String resource;
    private final String identifier;
    private final String currentETag;
    private final String providedIfMatch;

    public StaleResourceException(String resource, String identifier, String currentETag, String providedIfMatch) {
        super("%s '%s' has been modified. Current ETag is %s, you provided %s"
                .formatted(resource, identifier, currentETag, providedIfMatch));
        this.resource = resource;
        this.identifier = identifier;
        this.currentETag = currentETag;
        this.providedIfMatch = providedIfMatch;
    }

    public String getResource() { return resource; }
    public String getIdentifier() { return identifier; }
    public String getCurrentETag() { return currentETag; }
    public String getProvidedIfMatch() { return providedIfMatch; }
}
