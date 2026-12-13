<?php

declare(strict_types=1);

namespace App\Core;

use RuntimeException;

final readonly class Response
{
    public function __construct(
        private int $statusCode,
        private array $headers,
        private string $body,
    ) {}

    public function send(bool $headRequest): void
    {
        http_response_code($this->statusCode);

        foreach ($this->headers as $name => $value) {
            header("$name: $value");
        }

        if (!$headRequest) {
            echo $this->body;
        }
    }

    public static function json(
        mixed $data,
        int $statusCode = 200,
    ): self {
        $body = json_encode($data, JSON_THROW_ON_ERROR);

        if ($body === false) {
            throw new RuntimeException('Failed to encode JSON response.');
        }

        return new self(
            statusCode: $statusCode,
            headers: ['Content-Type' => 'application/json'],
            body: $body,
        );
    }
}
