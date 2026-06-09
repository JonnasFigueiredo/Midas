package com.midas.api.account;

import com.midas.api.common.paging.PageResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/Accounts")
@Validated
@Tag(name = "Accounts", description = "Operacoes sobre contas financeiras")
public class AccountController {

    private final AccountService service;

    public AccountController(AccountService service) {
        this.service = service;
    }

    @GetMapping
    @Operation(summary = "Lista contas com paginacao estilo SAP ($top/$skip)")
    public ResponseEntity<PageResponse<AccountResponse>> list(
            @Parameter(description = "Quantidade maxima de itens (1-100)")
            @RequestParam(name = "$top", defaultValue = "20") @Min(1) @Max(100) int top,
            @Parameter(description = "Quantidade de itens a pular")
            @RequestParam(name = "$skip", defaultValue = "0") @Min(0) int skip,
            @Parameter(description = "Filtrar por status (ACTIVE, BLOCKED, CLOSED)")
            @RequestParam(name = "status", required = false) AccountStatus status
    ) {
        return ResponseEntity.ok(service.list(top, skip, status));
    }

    @GetMapping("/{accountNumber}")
    @Operation(summary = "Recupera uma conta pelo numero")
    public ResponseEntity<AccountResponse> getByAccountNumber(@PathVariable String accountNumber) {
        return ResponseEntity.ok(service.findByAccountNumber(accountNumber));
    }
}
