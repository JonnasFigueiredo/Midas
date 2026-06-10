package com.midas.api.transaction;

import com.midas.api.common.paging.PageResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Validated
@Tag(name = "Transactions", description = "Operacoes financeiras: debito, credito e transferencia")
public class TransactionController {

    private final TransactionService service;

    public TransactionController(TransactionService service) {
        this.service = service;
    }

    @PostMapping("/api/v1/Transactions")
    @Operation(summary = "Executa uma transacao financeira atomica (DEBIT, CREDIT ou TRANSFER)")
    public ResponseEntity<TransactionBatchResponse> create(@Valid @RequestBody TransactionRequest request) {
        TransactionBatchResponse result = service.execute(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(result);
    }

    @GetMapping("/api/v1/Accounts/{accountNumber}/Transactions")
    @Operation(summary = "Lista o extrato de uma conta (paginacao SAP-style $top/$skip)")
    public ResponseEntity<PageResponse<TransactionResponse>> listByAccount(
            @PathVariable String accountNumber,
            @Parameter(description = "Quantidade maxima de itens (1-100)")
            @RequestParam(name = "$top", defaultValue = "20") @Min(1) @Max(100) int top,
            @Parameter(description = "Quantidade de itens a pular")
            @RequestParam(name = "$skip", defaultValue = "0") @Min(0) int skip
    ) {
        return ResponseEntity.ok(service.listByAccount(accountNumber, top, skip));
    }
}
