package com.midas.api.common.error;

import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleNotFound(ResourceNotFoundException ex, HttpServletRequest req) {
        ApiError error = new ApiError(
                "RESOURCE_NOT_FOUND",
                ex.getMessage(),
                ex.getResource(),
                OffsetDateTime.now(),
                traceId(),
                null
        );
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(new ErrorResponse(error));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleValidation(MethodArgumentNotValidException ex) {
        List<ApiErrorDetail> details = ex.getBindingResult().getFieldErrors().stream()
                .map(fe -> new ApiErrorDetail("INVALID_FIELD", fe.getDefaultMessage(), fe.getField()))
                .toList();

        ApiError error = new ApiError(
                "VALIDATION_FAILED",
                "Um ou mais campos sao invalidos",
                null,
                OffsetDateTime.now(),
                traceId(),
                details
        );
        return ResponseEntity.badRequest().body(new ErrorResponse(error));
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ErrorResponse> handleTypeMismatch(MethodArgumentTypeMismatchException ex) {
        ApiError error = new ApiError(
                "INVALID_PARAMETER",
                "Parametro '%s' invalido: '%s'".formatted(ex.getName(), ex.getValue()),
                ex.getName(),
                OffsetDateTime.now(),
                traceId(),
                null
        );
        return ResponseEntity.badRequest().body(new ErrorResponse(error));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleGeneric(Exception ex) {
        log.error("Erro nao tratado", ex);
        ApiError error = new ApiError(
                "INTERNAL_ERROR",
                "Erro interno do servidor",
                null,
                OffsetDateTime.now(),
                traceId(),
                null
        );
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(new ErrorResponse(error));
    }

    private static String traceId() {
        return UUID.randomUUID().toString();
    }
}
