CREATE TABLE accounts (
    id              BIGINT          NOT NULL AUTO_INCREMENT,
    account_number  VARCHAR(32)     NOT NULL,
    holder_name     VARCHAR(120)    NOT NULL,
    balance         DECIMAL(19, 4)  NOT NULL DEFAULT 0,
    currency        VARCHAR(3)      NOT NULL,
    status          VARCHAR(16)     NOT NULL,
    created_at      TIMESTAMP(6)    NOT NULL,
    updated_at      TIMESTAMP(6)    NOT NULL,
    version         BIGINT          NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    UNIQUE KEY uk_accounts_account_number (account_number),
    KEY idx_accounts_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
