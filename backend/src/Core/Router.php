<?php

declare(strict_types=1);

namespace App\Core;

use App\Controllers\BaseController;

final readonly class Router
{
    /**
        * @param array<array{
        *     0: string,
        *     1: string,
        *     2: array{class-string, string}
        * }> $routes
        * @param array<class-string, BaseController> $controllers
        */
    public function __construct(
        private array $routes,
        private array $controllers,
    ) {}

    public function dispatch(
        string $method,
        string $path,
    ): void {
        $pathMatched = false;
        $allowedMethods = [];

        foreach ($this->routes as [$routeMethod, $routePath, $handler]) {
            $pattern = '#^' . $routePath . '$#';

            if (!preg_match($pattern, $path, $matches)) {
                continue;
            }

            $pathMatched = true;
            $allowedMethods[] = $routeMethod;

            $methodMatched = $method === $routeMethod || ($method === 'HEAD' && $routeMethod === 'GET');

            if (!$methodMatched) {
                continue;
            }

            $controller = $this->controllers[$handler[0]];
            $params = array_slice($matches, 1);

            /** @var Response $response */
            $response = $controller->{$handler[1]}(...$params);

            $response->send($method === 'HEAD');
            return;
        }

        if ($pathMatched) {
            http_response_code(405);
            header('Allow: ' . implode(', ', array_unique($allowedMethods)));
        }

        http_response_code(404);
    }
}
