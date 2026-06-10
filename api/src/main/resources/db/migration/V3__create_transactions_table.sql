CREATE TABLE transactions (
    id                          BIGINT          NOT NULL AUTO_INCREMENT,
    reference_id                VARCHAR(36)     NOT NULL,
    account_id                  BIGINT          NOT NULL,
    counterparty_account_id     BIGINT          NULL,
    type                        VARCHAR(16)     NOT NULL,
    amount                      DECIMAL(19, 4)  NOT NULL,
    currency                    VARCHAR(3)      NOT NULL,
    description                 VARCHAR(255)    NULL,
    status                      VARCHAR(16)     NOT NULL,
    created_at                  TIMESTAMP(6)    NOT NULL,
    PRIMARY KEY (id),
    KEY idx_tx_account_created (account_id, created_at),
    KEY idx_tx_reference (reference_id),
    KEY idx_tx_type (type),
    CONSTRAINT fk_tx_account FOREIGN KEY (account_id) REFERENCES accounts(id),
    CONSTRAINT fk_tx_counterparty FOREIGN KEY (counterparty_account_id) REFERENCES accounts(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
