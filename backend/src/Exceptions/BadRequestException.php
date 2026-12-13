<?php

declare(strict_types=1);

namespace App\Exceptions;

final class BadRequestException extends HttpException
{
    public function getStatusCode(): int
    {
        return 400;
    }
}
