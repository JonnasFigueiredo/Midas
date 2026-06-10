package com.midas.api.account;

import com.midas.api.common.error.AccountAlreadyExistsException;
import com.midas.api.common.error.MissingPreconditionException;
import com.midas.api.common.error.ResourceNotFoundException;
import com.midas.api.common.error.StaleResourceException;
import com.midas.api.common.etag.ETagSupport;
import com.midas.api.common.paging.PageResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

@Service
public class AccountService {

    private final AccountRepository repository;

    public AccountService(AccountRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public PageResponse<AccountResponse> list(int top, int skip, AccountStatus status) {
        int pageNumber = skip / Math.max(top, 1);
        Pageable pageable = PageRequest.of(pageNumber, top, Sort.by("accountNumber").ascending());

        Page<Account> page = (status == null)
                ? repository.findAll(pageable)
                : repository.findAllByStatus(status, pageable);

        return PageResponse.of(
                page.map(AccountResponse::from).getContent(),
                page.getTotalElements(),
                top,
                skip
        );
    }

    @Transactional(readOnly = true)
    public Account findEntityByAccountNumber(String accountNumber) {
        return repository.findByAccountNumber(accountNumber)
                .orElseThrow(() -> new ResourceNotFoundException("Account", "accountNumber", accountNumber));
    }

    @Transactional(readOnly = true)
    public AccountResponse findByAccountNumber(String accountNumber) {
        return AccountResponse.from(findEntityByAccountNumber(accountNumber));
    }

    @Transactional
    public Account create(AccountCreateRequest request) {
        repository.findByAccountNumber(request.accountNumber())
                .ifPresent(a -> { throw new AccountAlreadyExistsException(request.accountNumber()); });

        OffsetDateTime now = OffsetDateTime.now();
        Account account = Account.builder()
                .accountNumber(request.accountNumber())
                .holderName(request.holderName())
                .balance(request.initialBalance() == null ? BigDecimal.ZERO : request.initialBalance())
                .currency(request.currency())
                .status(AccountStatus.ACTIVE)
                .createdAt(now)
                .updatedAt(now)
                .build();

        return repository.save(account);
    }

    @Transactional
    public Account update(String accountNumber, AccountUpdateRequest request, String ifMatch) {
        if (ifMatch == null || ifMatch.isBlank()) {
            throw new MissingPreconditionException("If-Match");
        }

        Account account = findEntityByAccountNumber(accountNumber);
        String currentETag = ETagSupport.of(account.getVersion());
        if (!ETagSupport.matches(ifMatch, currentETag)) {
            throw new StaleResourceException("Account", accountNumber, currentETag, ifMatch);
        }

        if (request.holderName() != null) {
            account.setHolderName(request.holderName());
        }
        if (request.status() != null) {
            account.setStatus(request.status());
        }
        account.setUpdatedAt(OffsetDateTime.now());

        return repository.save(account);
    }
}
