<?php

declare(strict_types=1);

namespace App\DTO;

use App\Core\Router;
use App\Core\Session;

final readonly class BootstrapData
{
    public function __construct(
        public Session $session,
        public Router $router,
    ) {}
}
