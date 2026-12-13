<?php

declare(strict_types=1);

namespace App\Exceptions;

use RuntimeException;

abstract class HttpException extends RuntimeException
{
    public function __construct(
        string $message,
    ) {
        parent::__construct($message);
    }

    abstract public function getStatusCode(): int;
}
