<?php

declare(strict_types=1);

namespace App\Core;

use App\Exceptions\BadRequestException;
use JsonException;
use RuntimeException;

final class Request
{
    public function getJsonBody(): array
    {
        $body = file_get_contents('php://input');

        if ($body === false) {
            throw new RuntimeException('Failed to read request body.');
        }

        try {
            $data = json_decode(
                json: $body,
                associative: true,
                flags: JSON_THROW_ON_ERROR,
            );
        } catch (JsonException) {
            throw new BadRequestException('Invalid JSON.');
        }

        if (!is_array($data)) {
            throw new BadRequestException('Expected a JSON array or object.');
        }

        return $data;
    }

    public function getHeader(string $name): ?string
    {
        $header = 'HTTP_' . strtoupper(str_replace('-', '_', $name));
        $value = $_SERVER[$header] ?? null;

        return is_string($value) ? $value : null;
    }
}
