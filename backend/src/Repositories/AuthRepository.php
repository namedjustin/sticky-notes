<?php

declare(strict_types=1);

namespace App\Repositories;

use App\DTO\LoginAttempt;
use App\Enums\LoginResult;
use Closure;
use LogicException;
use RuntimeException;
use PDOStatement;

final readonly class AuthRepository extends BaseRepository
{
    private const string FIND_BY_USERNAME_QUERY = <<<'SQL'
        SELECT id, password_hash
        FROM users
        WHERE username = :username
        SQL;

    private const string ENSURE_LOGIN_ATTEMPT_RECORD_QUERY = <<<'SQL'
        INSERT IGNORE INTO login_attempts (
            ip_address,
            failed_attempts,
            last_attempt_at
        )
        VALUES (
            :ipAddress,
            0,
            CURRENT_TIMESTAMP
        )
        SQL;

    private const string FIND_LOGIN_ATTEMPT_RECORD_QUERY = <<<'SQL'
        SELECT failed_attempts, last_attempt_at, locked_until
        FROM login_attempts
        WHERE ip_address = :ipAddress
        SQL;

    private const string FIND_LOGIN_ATTEMPT_RECORD_FOR_UPDATE_QUERY
        = self::FIND_LOGIN_ATTEMPT_RECORD_QUERY . "\nFOR UPDATE";

    private const string RECORD_FAILED_LOGIN_ATTEMPT_QUERY = <<<'SQL'
        UPDATE login_attempts
        SET failed_attempts = failed_attempts + 1,
            last_attempt_at = CURRENT_TIMESTAMP
        WHERE ip_address = :ipAddress
        SQL;

    private const string RESET_LOGIN_ATTEMPTS_QUERY = <<<'SQL'
        UPDATE login_attempts
        SET failed_attempts = 1,
            last_attempt_at = CURRENT_TIMESTAMP,
            locked_until = NULL
        WHERE ip_address = :ipAddress
        SQL;

    private const string DELETE_LOGIN_ATTEMPTS_QUERY = <<<'SQL'
        DELETE FROM login_attempts
        WHERE ip_address = :ipAddress
        SQL;

    private const string UPDATE_LOCKED_UNTIL_QUERY = <<<'SQL'
        UPDATE login_attempts
        SET locked_until = :lockedUntil
        WHERE ip_address = :ipAddress
        SQL;

    /**
     * @return array{
     *      id: string,
     *      password_hash: string
     * }|null
     */
    public function findByUsername(string $username): ?array
    {
        $stmt = $this->prepare(self::FIND_BY_USERNAME_QUERY);

        $stmt->execute([
            'username' => $username,
        ]);

        $result = $stmt->fetch();

        return is_array($result) ? $result : null;
    }

    public function ensureLoginAttemptRecord(string $ipAddress): void
    {
        $stmt = $this->prepare(self::ENSURE_LOGIN_ATTEMPT_RECORD_QUERY);

        $stmt->execute(['ipAddress' => $ipAddress]);
    }

    public function findLoginAttemptRecord(string $ipAddress): ?LoginAttempt
    {
        $stmt = $this->prepare(self::FIND_LOGIN_ATTEMPT_RECORD_QUERY);

        return $this->fetchLoginAttemptRecord($stmt, $ipAddress);
    }

    public function findLoginAttemptRecordForUpdate(string $ipAddress): ?LoginAttempt
    {
        if (!$this->connection->inTransaction()) {
            throw new LogicException(
                'This method must be called within a transaction.',
            );
        }

        $stmt = $this->prepare(self::FIND_LOGIN_ATTEMPT_RECORD_FOR_UPDATE_QUERY);

        return $this->fetchLoginAttemptRecord($stmt, $ipAddress);
    }

    public function recordFailedLoginAttempt(string $ipAddress): void
    {
        $stmt = $this->prepare(self::RECORD_FAILED_LOGIN_ATTEMPT_QUERY);

        $stmt->execute(['ipAddress' => $ipAddress]);
    }

    public function updateLockedUntil(string $ipAddress, string $lockedUntil): void
    {
        $stmt = $this->prepare(self::UPDATE_LOCKED_UNTIL_QUERY);

        $stmt->execute([
            'ipAddress' => $ipAddress,
            'lockedUntil' => $lockedUntil,
        ]);
    }

    public function resetLoginAttempts(string $ipAddress): void
    {
        $stmt = $this->prepare(self::RESET_LOGIN_ATTEMPTS_QUERY);

        $stmt->execute(['ipAddress' => $ipAddress]);
    }

    public function deleteLoginAttempts(string $ipAddress): void
    {
        $stmt = $this->prepare(self::DELETE_LOGIN_ATTEMPTS_QUERY);

        $stmt->execute(['ipAddress' => $ipAddress]);
    }

    /**
     * @param Closure(LoginAttempt): LoginResult $callback
     */
    public function withLockedLoginAttempt(
        string $ipAddress,
        Closure $callback,
    ): LoginResult {
        $this->connection->beginTransaction();
        try {
            $this->ensureLoginAttemptRecord($ipAddress);
            $loginAttempt = $this->findLoginAttemptRecordForUpdate($ipAddress);
            if ($loginAttempt === null) {
                throw new RuntimeException('Missing login attempt record.');
            }

            $result = $callback($loginAttempt);
            $this->connection->commit();

            return $result;
        } finally {
            if ($this->connection->inTransaction()) {
                $this->connection->rollBack();
            }
        }
    }

    private function fetchLoginAttemptRecord(
        PDOStatement $stmt,
        string $ipAddress,
    ): ?LoginAttempt {
        $stmt->execute(['ipAddress' => $ipAddress]);

        $result = $stmt->fetch();
        if (!is_array($result)) {
            return null;
        }

        return new LoginAttempt(
            (int) $result['failed_attempts'],
            (string) $result['last_attempt_at'],
            $result['locked_until'] === null
                ? null
                : (string) $result['locked_until'],
        );
    }
}
