package com.midas.api.transaction;

import java.util.List;

public record TransactionBatchResponse(
        String referenceId,
        List<TransactionResponse> value
) {
}
