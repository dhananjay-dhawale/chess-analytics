package com.chessanalytics.service;

import com.chessanalytics.model.*;
import com.chessanalytics.repository.AccountRepository;
import com.chessanalytics.repository.UploadJobRepository;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.io.IOException;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class ChessComApiServiceTest {
    @Test
    void failedMonthRemainsEligibleForRetry() throws Exception {
        var accounts = mock(AccountRepository.class);
        var jobs = mock(UploadJobRepository.class);
        var account = new Account(Platform.CHESS_COM, "sample");
        account.setId(1L);
        var job = new UploadJob(account, "sync");
        when(accounts.findById(1L)).thenReturn(Optional.of(account));
        when(jobs.findById(2L)).thenReturn(Optional.of(job));

        var service = new ChessComApiService(null, null, jobs, accounts) {
            int attempts;

            @Override
            List<String> fetchArchiveList(String username) {
                return List.of("https://api.chess.com/pub/player/sample/games/2025/01");
            }

            @Override
            List<String> fetchMonthlyGames(String url) throws IOException {
                if (++attempts == 1) throw new IOException("Unavailable");
                return List.of();
            }
        };
        ReflectionTestUtils.setField(service, "self", service);

        service.importGamesAsync(2L, account);
        assertEquals(JobStatus.FAILED, job.getStatus());
        assertNull(account.getLastSyncAt());

        var retry = new UploadJob(account, "retry");
        when(jobs.findById(3L)).thenReturn(Optional.of(retry));
        service.importGamesAsync(3L, account);
        assertEquals(2, service.attempts);
        assertEquals(JobStatus.COMPLETED, retry.getStatus());
        assertNotNull(account.getLastSyncAt());
    }
}
