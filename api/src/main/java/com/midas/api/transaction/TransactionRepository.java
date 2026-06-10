package com.midas.api.transaction;

import com.midas.api.account.Account;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TransactionRepository extends JpaRepository<Transaction, Long> {

    Page<Transaction> findAllByAccount(Account account, Pageable pageable);

    List<Transaction> findAllByReferenceId(String referenceId);
}
