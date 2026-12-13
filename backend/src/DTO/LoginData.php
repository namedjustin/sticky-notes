<?php

declare(strict_types=1);

namespace App\DTO;

final readonly class LoginData
{
    public function __construct(
        public string $username,
        public string $password,
        public string $ipAddress,
        public ?string $captchaToken,
    ) {}
}
