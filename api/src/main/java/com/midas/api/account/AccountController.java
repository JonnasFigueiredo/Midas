package com.midas.api.account;

import com.midas.api.common.etag.ETagSupport;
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
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;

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
    @Operation(summary = "Recupera uma conta pelo numero. Retorna ETag para concorrencia otimista.")
    public ResponseEntity<AccountResponse> getByAccountNumber(@PathVariable String accountNumber) {
        Account account = service.findEntityByAccountNumber(accountNumber);
        return ResponseEntity.ok()
                .eTag(ETagSupport.of(account.getVersion()))
                .body(AccountResponse.from(account));
    }

    @PostMapping
    @Operation(summary = "Cria uma nova conta. Retorna 201 com Location e ETag.")
    public ResponseEntity<AccountResponse> create(@Valid @RequestBody AccountCreateRequest request) {
        Account created = service.create(request);

        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{accountNumber}")
                .buildAndExpand(created.getAccountNumber())
                .toUri();

        return ResponseEntity.status(HttpStatus.CREATED)
                .location(location)
                .eTag(ETagSupport.of(created.getVersion()))
                .body(AccountResponse.from(created));
    }

    @PatchMapping("/{accountNumber}")
    @Operation(summary = "Atualiza holderName/status. Requer If-Match com ETag atual (428 sem header, 412 se stale).")
    public ResponseEntity<AccountResponse> update(
            @PathVariable String accountNumber,
            @RequestHeader(value = "If-Match", required = false) String ifMatch,
            @Valid @RequestBody AccountUpdateRequest request) {

        Account updated = service.update(accountNumber, request, ifMatch);

        return ResponseEntity.ok()
                .eTag(ETagSupport.of(updated.getVersion()))
                .body(AccountResponse.from(updated));
    }
}
