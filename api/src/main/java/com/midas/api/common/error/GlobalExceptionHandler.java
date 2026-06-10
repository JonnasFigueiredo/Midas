package com.midas.api.common.error;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolationException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.ConcurrencyFailureException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ErrorResponse> handleNotFound(ResourceNotFoundException ex, HttpServletRequest req) {
        return build(HttpStatus.NOT_FOUND, "RESOURCE_NOT_FOUND", ex.getMessage(), ex.getResource(), null);
    }

    @ExceptionHandler(AccountAlreadyExistsException.class)
    public ResponseEntity<ErrorResponse> handleAlreadyExists(AccountAlreadyExistsException ex) {
        return build(HttpStatus.CONFLICT, "ACCOUNT_ALREADY_EXISTS", ex.getMessage(), "accountNumber", null);
    }

    @ExceptionHandler(MissingPreconditionException.class)
    public ResponseEntity<ErrorResponse> handleMissingPrecondition(MissingPreconditionException ex) {
        return build(HttpStatus.valueOf(428), "PRECONDITION_REQUIRED", ex.getMessage(), ex.getHeader(), null);
    }

    @ExceptionHandler(StaleResourceException.class)
    public ResponseEntity<ErrorResponse> handleStale(StaleResourceException ex) {
        ApiErrorDetail detail = new ApiErrorDetail("CURRENT_ETAG", ex.getCurrentETag(), "ETag");
        return build(HttpStatus.PRECONDITION_FAILED, "PRECONDITION_FAILED", ex.getMessage(),
                "If-Match", List.of(detail));
    }

    @ExceptionHandler(InsufficientFundsException.class)
    public ResponseEntity<ErrorResponse> handleInsufficient(InsufficientFundsException ex) {
        List<ApiErrorDetail> details = List.of(
                new ApiErrorDetail("CURRENT_BALANCE", ex.getCurrentBalance().toPlainString(), "balance"),
                new ApiErrorDetail("REQUESTED_AMOUNT", ex.getRequestedAmount().toPlainString(), "amount")
        );
        return build(HttpStatus.UNPROCESSABLE_ENTITY, "INSUFFICIENT_FUNDS", ex.getMessage(),
                "accountNumber", details);
    }

    @ExceptionHandler(AccountNotActiveException.class)
    public ResponseEntity<ErrorResponse> handleNotActive(AccountNotActiveException ex) {
        ApiErrorDetail detail = new ApiErrorDetail("CURRENT_STATUS", ex.getCurrentStatus(), "status");
        return build(HttpStatus.UNPROCESSABLE_ENTITY, "ACCOUNT_NOT_ACTIVE", ex.getMessage(),
                "accountNumber", List.of(detail));
    }

    @ExceptionHandler(CurrencyMismatchException.class)
    public ResponseEntity<ErrorResponse> handleCurrency(CurrencyMismatchException ex) {
        return build(HttpStatus.UNPROCESSABLE_ENTITY, "CURRENCY_MISMATCH", ex.getMessage(), "currency", null);
    }

    @ExceptionHandler(InvalidRequestException.class)
    public ResponseEntity<ErrorResponse> handleInvalid(InvalidRequestException ex) {
        return build(HttpStatus.UNPROCESSABLE_ENTITY, "INVALID_REQUEST", ex.getMessage(), ex.getTarget(), null);
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleValidation(MethodArgumentNotValidException ex) {
        List<ApiErrorDetail> details = ex.getBindingResult().getFieldErrors().stream()
                .map(fe -> new ApiErrorDetail("INVALID_FIELD", fe.getDefaultMessage(), fe.getField()))
                .toList();
        return build(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "Um ou mais campos sao invalidos",
                null, details);
    }

    /**
     * Colisao de concorrencia otimista (@Version) ou lock do banco.
     * Dois requests modificaram o mesmo registro ao mesmo tempo — o perdedor recebe 409
     * e deve reler o recurso (GET) antes de tentar de novo.
     */
    @ExceptionHandler(ConcurrencyFailureException.class)
    public ResponseEntity<ErrorResponse> handleConcurrency(ConcurrencyFailureException ex) {
        return build(HttpStatus.CONFLICT, "CONCURRENT_MODIFICATION",
                "O recurso foi modificado por outra operacao simultanea. Releia e tente novamente.",
                null, null);
    }

    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<ErrorResponse> handleConstraintViolation(ConstraintViolationException ex) {
        List<ApiErrorDetail> details = ex.getConstraintViolations().stream()
                .map(v -> new ApiErrorDetail("INVALID_PARAMETER", v.getMessage(), v.getPropertyPath().toString()))
                .toList();
        return build(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "Um ou mais parametros sao invalidos",
                null, details);
    }

    @ExceptionHandler(HandlerMethodValidationException.class)
    public ResponseEntity<ErrorResponse> handleHandlerMethodValidation(HandlerMethodValidationException ex) {
        return build(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "Um ou mais parametros sao invalidos",
                null, null);
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ErrorResponse> handleUnreadable(HttpMessageNotReadableException ex) {
        return build(HttpStatus.BAD_REQUEST, "MALFORMED_BODY",
                "Corpo da requisicao invalido ou malformado", null, null);
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ErrorResponse> handleTypeMismatch(MethodArgumentTypeMismatchException ex) {
        return build(HttpStatus.BAD_REQUEST, "INVALID_PARAMETER",
                "Parametro '%s' invalido: '%s'".formatted(ex.getName(), ex.getValue()),
                ex.getName(), null);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleGeneric(Exception ex) {
        log.error("Erro nao tratado", ex);
        return build(HttpStatus.INTERNAL_SERVER_ERROR, "INTERNAL_ERROR", "Erro interno do servidor", null, null);
    }

    private static ResponseEntity<ErrorResponse> build(HttpStatus status, String code, String message,
                                                       String target, List<ApiErrorDetail> details) {
        ApiError error = new ApiError(code, message, target, OffsetDateTime.now(),
                UUID.randomUUID().toString(), details);
        return ResponseEntity.status(status).body(new ErrorResponse(error));
    }
}
