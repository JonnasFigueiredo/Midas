package com.midas.api.account;

import com.midas.api.common.error.ResourceNotFoundException;
import com.midas.api.common.paging.PageResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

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
    public AccountResponse findByAccountNumber(String accountNumber) {
        Account account = repository.findByAccountNumber(accountNumber)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Account", "accountNumber", accountNumber));
        return AccountResponse.from(account);
    }
}
