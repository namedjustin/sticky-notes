<?php

declare(strict_types=1);

namespace App\Services;

use App\Core\Session;
use App\DTO\LoginAttempt;
use App\DTO\LoginData;
use App\Enums\LoginResult;
use App\Repositories\AuthRepository;
use DateTimeImmutable;
use RuntimeException;

final readonly class AuthService
{
    private const string DUMMY_PASSWORD_HASH = '$2y$12$kNxvsSjlSzEEoKABNjueEeHSGQyiStS9RrwohmKnbYx8X7cYU/v5G';
    private const string FAILED_ATTEMPT_WINDOW = '+15 minutes';
    private const string LOCKED_UNTIL_DURATION = '+30 minutes';
    private const int MAX_FAILED_ATTEMPTS = 5;
    private const string DATETIME_FORMAT = 'Y-m-d H:i:s';


    public function __construct(
        private Session $session,
        private AuthRepository $repository,
    ) {}

    public function logout(): void
    {
        $this->session->destroy();
    }

    public function login(LoginData $loginData): LoginResult
    {
        $loginAttempt = $this->repository->findLoginAttemptRecord($loginData->ipAddress);

        if ($loginAttempt !== null && $this->isUserLockedOut($loginAttempt)) {
            return LoginResult::Locked;
        }

        $user = $this->repository->findByUsername($loginData->username);

        if ($user === null) {
            $correctPassword = false;
            password_verify($loginData->password, self::DUMMY_PASSWORD_HASH);
        } else {
            $correctPassword = password_verify($loginData->password, $user['password_hash']);
        }

        $loginResult = $this->repository->withLockedLoginAttempt(
            $loginData->ipAddress,
            function (LoginAttempt $loginAttempt) use ($loginData, $correctPassword): LoginResult {
                return $this->processLoginAttempt(
                    $loginAttempt,
                    $loginData,
                    $correctPassword,
                );
            },
        );

        if ($loginResult === LoginResult::Success) {
            if ($user === null) {
                throw new RuntimeException('User was unexpectedly null');
            }

            $this->session->regenerateId();
            $this->session->rotateCsrfToken();
            $this->session->set('user_id', $user['id']);
        }

        return $loginResult;
    }

    private function processLoginAttempt(
        LoginAttempt $loginAttempt,
        LoginData $loginData,
        bool $correctPassword,
    ): LoginResult {
        // Check if the user is locked out again, inside the transaction.
        if ($this->isUserLockedOut($loginAttempt)) {
            return LoginResult::Locked;
        }

        if ($correctPassword) {
            $this->repository->deleteLoginAttempts($loginData->ipAddress);
            return LoginResult::Success;
        }

        if ($this->hasAttemptWindowExpired($loginAttempt)) {
            $this->repository->resetLoginAttempts($loginData->ipAddress);
            return LoginResult::IncorrectPassword;
        }

        $this->repository->recordFailedLoginAttempt($loginData->ipAddress);

        if ($loginAttempt->failedAttempts + 1 >= self::MAX_FAILED_ATTEMPTS) {
            $lockedUntil = (new DateTimeImmutable())
                ->modify(self::LOCKED_UNTIL_DURATION)
                ->format(self::DATETIME_FORMAT);

            $this->repository->updateLockedUntil(
                $loginData->ipAddress,
                $lockedUntil,
            );
        }

        return LoginResult::IncorrectPassword;
    }

    private function isUserLockedOut(LoginAttempt $loginAttempt): bool
    {
        if ($loginAttempt->lockedUntil === null) {
            return false;
        }

        $lockedUntil = new DateTimeImmutable($loginAttempt->lockedUntil);

        return $lockedUntil > new DateTimeImmutable();
    }

    private function hasAttemptWindowExpired(LoginAttempt $loginAttempt): bool
    {
        $now = new DateTimeImmutable();

        if ($loginAttempt->lockedUntil !== null) {
            $expirationTime = new DateTimeImmutable($loginAttempt->lockedUntil);
        } else {
            $lastAttempt = new DateTimeImmutable($loginAttempt->lastAttemptAt);
            $expirationTime = $lastAttempt->modify(self::FAILED_ATTEMPT_WINDOW);
        }

        return $expirationTime <= $now;
    }
}
