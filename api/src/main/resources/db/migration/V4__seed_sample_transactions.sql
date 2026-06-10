-- Seed de transacoes para uso pelos testes da Iteracao 3.
-- IDs de conta dependem da ordem do seed V2 (100001..100007 -> id 1..7).
-- Convencao: cada TRANSFER cria duas linhas com mesmo reference_id (perspectivas de origem e destino).

-- Creditos isolados (salarios, depositos)
INSERT INTO transactions (reference_id, account_id, counterparty_account_id, type, amount, currency, description, status, created_at) VALUES
('a1111111-1111-1111-1111-111111111101', 1, NULL, 'CREDIT', 5000.0000, 'BRL', 'Salario maio',         'COMPLETED', '2026-05-05 09:00:00'),
('a1111111-1111-1111-1111-111111111102', 2, NULL, 'CREDIT', 3200.0000, 'BRL', 'Salario maio',         'COMPLETED', '2026-05-05 09:05:00'),
('a1111111-1111-1111-1111-111111111103', 3, NULL, 'CREDIT', 8500.0000, 'BRL', 'Honorarios',           'COMPLETED', '2026-05-10 14:30:00');

-- Debitos isolados (saques, pagamentos avulsos)
INSERT INTO transactions (reference_id, account_id, counterparty_account_id, type, amount, currency, description, status, created_at) VALUES
('b2222222-2222-2222-2222-222222222201', 1, NULL, 'DEBIT',  200.0000, 'BRL', 'Saque ATM',             'COMPLETED', '2026-05-06 18:15:00'),
('b2222222-2222-2222-2222-222222222202', 3, NULL, 'DEBIT', 1200.0000, 'BRL', 'Pagamento fornecedor',  'COMPLETED', '2026-05-11 11:00:00');

-- Transferencia 100001 -> 100002 de 500 BRL (duas linhas, mesmo reference_id)
INSERT INTO transactions (reference_id, account_id, counterparty_account_id, type, amount, currency, description, status, created_at) VALUES
('c3333333-3333-3333-3333-333333333301', 1, 2, 'TRANSFER', 500.0000, 'BRL', 'Pagamento aluguel', 'COMPLETED', '2026-05-15 10:00:00'),
('c3333333-3333-3333-3333-333333333301', 2, 1, 'TRANSFER', 500.0000, 'BRL', 'Pagamento aluguel', 'COMPLETED', '2026-05-15 10:00:00');

-- Transferencia 100003 -> 100001 de 1500 BRL
INSERT INTO transactions (reference_id, account_id, counterparty_account_id, type, amount, currency, description, status, created_at) VALUES
('c3333333-3333-3333-3333-333333333302', 3, 1, 'TRANSFER', 1500.0000, 'BRL', 'Devolucao emprestimo', 'COMPLETED', '2026-05-20 16:45:00'),
('c3333333-3333-3333-3333-333333333302', 1, 3, 'TRANSFER', 1500.0000, 'BRL', 'Devolucao emprestimo', 'COMPLETED', '2026-05-20 16:45:00');

-- Movimentos em USD/EUR para cobertura de cenarios de moeda
INSERT INTO transactions (reference_id, account_id, counterparty_account_id, type, amount, currency, description, status, created_at) VALUES
('d4444444-4444-4444-4444-444444444401', 5, NULL, 'CREDIT', 1000.0000, 'USD', 'Deposito USD',     'COMPLETED', '2026-04-22 12:00:00'),
('d4444444-4444-4444-4444-444444444402', 6, NULL, 'CREDIT',  500.0000, 'EUR', 'Deposito EUR',     'COMPLETED', '2026-04-25 09:30:00');

-- Tentativa falha (registro historico de erro — bom para testes de filtro/status)
INSERT INTO transactions (reference_id, account_id, counterparty_account_id, type, amount, currency, description, status, created_at) VALUES
('e5555555-5555-5555-5555-555555555501', 2, NULL, 'DEBIT', 50000.0000, 'BRL', 'Tentativa saque alto', 'FAILED', '2026-05-30 22:10:00');
