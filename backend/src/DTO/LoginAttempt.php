<?php

declare(strict_types=1);

namespace App\DTO;

final readonly class LoginAttempt
{
    public function __construct(
        public int $failedAttempts,
        public string $lastAttemptAt,
        public ?string $lockedUntil,
    ) {}
}