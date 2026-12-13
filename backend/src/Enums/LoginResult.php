<?php

declare(strict_types=1);

namespace App\Enums;

enum LoginResult
{
    case Success;
    case IncorrectPassword;
    case Locked;
}
