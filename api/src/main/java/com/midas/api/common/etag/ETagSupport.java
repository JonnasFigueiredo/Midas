package com.midas.api.common.etag;

public final class ETagSupport {

    private ETagSupport() {}

    public static String of(Long version) {
        return "v" + (version == null ? 0 : version);
    }

    /**
     * Compara um header If-Match (que vem com aspas) com o ETag atual (sem aspas).
     * Aceita "*" como wildcard.
     */
    public static boolean matches(String ifMatch, String currentETag) {
        if (ifMatch == null) {
            return false;
        }
        String normalized = ifMatch.trim();
        if (normalized.equals("*")) {
            return true;
        }
        if (normalized.startsWith("\"") && normalized.endsWith("\"") && normalized.length() >= 2) {
            normalized = normalized.substring(1, normalized.length() - 1);
        }
        return normalized.equals(currentETag);
    }
}
