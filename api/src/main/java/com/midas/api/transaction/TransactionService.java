package com.midas.api.transaction;

import com.midas.api.account.Account;
import com.midas.api.account.AccountRepository;
import com.midas.api.account.AccountStatus;
import com.midas.api.common.error.AccountNotActiveException;
import com.midas.api.common.error.CurrencyMismatchException;
import com.midas.api.common.error.InsufficientFundsException;
import com.midas.api.common.error.InvalidRequestException;
import com.midas.api.common.error.ResourceNotFoundException;
import com.midas.api.common.paging.PageResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
public class TransactionService {

    private final TransactionRepository transactionRepository;
    private final AccountRepository accountRepository;

    public TransactionService(TransactionRepository transactionRepository, AccountRepository accountRepository) {
        this.transactionRepository = transactionRepository;
        this.accountRepository = accountRepository;
    }

    @Transactional
    public TransactionBatchResponse execute(TransactionRequest request) {
        return switch (request.type()) {
            case DEBIT -> singleEntry(request, TransactionType.DEBIT);
            case CREDIT -> singleEntry(request, TransactionType.CREDIT);
            case TRANSFER -> transfer(request);
        };
    }

    @Transactional(readOnly = true)
    public PageResponse<TransactionResponse> listByAccount(String accountNumber, int top, int skip) {
        Account account = accountRepository.findByAccountNumber(accountNumber)
                .orElseThrow(() -> new ResourceNotFoundException("Account", "accountNumber", accountNumber));

        int pageNumber = skip / Math.max(top, 1);
        Pageable pageable = PageRequest.of(pageNumber, top, Sort.by("createdAt").descending().and(Sort.by("id").descending()));
        Page<Transaction> page = transactionRepository.findAllByAccount(account, pageable);

        return PageResponse.of(
                page.map(TransactionResponse::from).getContent(),
                page.getTotalElements(),
                top,
                skip
        );
    }

    private TransactionBatchResponse singleEntry(TransactionRequest request, TransactionType type) {
        Account account = loadActiveAccount(request.accountNumber());
        ensureCurrency(account, request.currency(), "accountNumber");

        if (type == TransactionType.DEBIT) {
            ensureSufficientFunds(account, request.amount());
            account.setBalance(account.getBalance().subtract(request.amount()));
        } else {
            account.setBalance(account.getBalance().add(request.amount()));
        }
        account.setUpdatedAt(OffsetDateTime.now());
        accountRepository.save(account);

        String referenceId = UUID.randomUUID().toString();
        Transaction tx = persistLeg(referenceId, account, null, type, request);

        return new TransactionBatchResponse(referenceId, List.of(TransactionResponse.from(tx)));
    }

    private TransactionBatchResponse transfer(TransactionRequest request) {
        if (request.counterpartyAccountNumber() == null || request.counterpartyAccountNumber().isBlank()) {
            throw new InvalidRequestException("counterpartyAccountNumber e obrigatorio para TRANSFER", "counterpartyAccountNumber");
        }
        if (request.accountNumber().equals(request.counterpartyAccountNumber())) {
            throw new InvalidRequestException("Conta de origem e destino nao podem ser iguais", "counterpartyAccountNumber");
        }

        Account from = loadActiveAccount(request.accountNumber());
        Account to = loadActiveAccount(request.counterpartyAccountNumber());

        ensureCurrency(from, request.currency(), "accountNumber");
        ensureCurrency(to, request.currency(), "counterpartyAccountNumber");
        if (from.getCurrency() != to.getCurrency()) {
            throw new CurrencyMismatchException(from.getCurrency().name(), to.getCurrency().name());
        }

        ensureSufficientFunds(from, request.amount());

        OffsetDateTime now = OffsetDateTime.now();
        from.setBalance(from.getBalance().subtract(request.amount()));
        from.setUpdatedAt(now);
        to.setBalance(to.getBalance().add(request.amount()));
        to.setUpdatedAt(now);
        accountRepository.save(from);
        accountRepository.save(to);

        String referenceId = UUID.randomUUID().toString();
        Transaction debitLeg = persistLeg(referenceId, from, to, TransactionType.TRANSFER, request);
        Transaction creditLeg = persistLeg(referenceId, to, from,
                TransactionType.TRANSFER,
                new TransactionRequest(TransactionType.TRANSFER, to.getAccountNumber(), from.getAccountNumber(),
                        request.amount(), request.currency(), request.description()));
        // a perna de credito grava DEBIT/CREDIT pela perspectiva da conta destino; aqui mantemos TRANSFER em ambas
        // pois o referenceId distingue a operacao logica. O sinal e dado pelo campo accountNumber vs counterparty.

        List<TransactionResponse> legs = new ArrayList<>();
        legs.add(TransactionResponse.from(debitLeg));
        legs.add(TransactionResponse.from(creditLeg));
        return new TransactionBatchResponse(referenceId, legs);
    }

    private Account loadActiveAccount(String accountNumber) {
        Account account = accountRepository.findByAccountNumber(accountNumber)
                .orElseThrow(() -> new ResourceNotFoundException("Account", "accountNumber", accountNumber));
        if (account.getStatus() != AccountStatus.ACTIVE) {
            throw new AccountNotActiveException(accountNumber, account.getStatus().name());
        }
        return account;
    }

    private void ensureCurrency(Account account, com.midas.api.account.Currency requested, String target) {
        if (account.getCurrency() != requested) {
            throw new InvalidRequestException(
                    "Moeda da transacao (%s) nao bate com a moeda da conta %s (%s)"
                            .formatted(requested, account.getAccountNumber(), account.getCurrency()),
                    target
            );
        }
    }

    private void ensureSufficientFunds(Account account, BigDecimal amount) {
        if (account.getBalance().compareTo(amount) < 0) {
            throw new InsufficientFundsException(account.getAccountNumber(), account.getBalance(), amount);
        }
    }

    private Transaction persistLeg(String referenceId, Account account, Account counterparty,
                                   TransactionType type, TransactionRequest request) {
        Transaction tx = Transaction.builder()
                .referenceId(referenceId)
                .account(account)
                .counterpartyAccount(counterparty)
                .type(type)
                .amount(request.amount())
                .currency(request.currency())
                .description(request.description())
                .status(TransactionStatus.COMPLETED)
                .createdAt(OffsetDateTime.now())
                .build();
        return transactionRepository.save(tx);
    }
}
