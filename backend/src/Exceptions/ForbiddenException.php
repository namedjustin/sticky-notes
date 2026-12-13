<?php

declare(strict_types=1);

namespace App\Exceptions;

final class ForbiddenException extends HttpException
{
    public function getStatusCode(): int
    {
        return 403;
    }
}
