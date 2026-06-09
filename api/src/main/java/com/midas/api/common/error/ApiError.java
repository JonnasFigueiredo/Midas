package com.midas.api.common.error;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.time.OffsetDateTime;
import java.util.List;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record ApiError(
        String code,
        String message,
        String target,
        OffsetDateTime timestamp,
        String traceId,
        List<ApiErrorDetail> details
) {
}
