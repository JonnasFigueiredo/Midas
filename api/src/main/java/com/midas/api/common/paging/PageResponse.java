package com.midas.api.common.paging;

import java.util.List;

public record PageResponse<T>(
        List<T> value,
        long count,
        int top,
        int skip
) {
    public static <T> PageResponse<T> of(List<T> value, long count, int top, int skip) {
        return new PageResponse<>(value, count, top, skip);
    }
}
