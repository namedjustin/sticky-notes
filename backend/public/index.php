<?php

declare(strict_types=1);

use App\DTO\BootstrapData;
use App\Exceptions\HttpException;

require_once dirname(__DIR__) . '/vendor/autoload.php';

$method = $_SERVER['REQUEST_METHOD'];

if (!in_array($method, ['GET', 'HEAD', 'POST', 'PATCH', 'DELETE'], true)) {
    http_response_code(405);
    header('Allow: GET, HEAD, POST, PATCH, DELETE');
    exit;
}

try {
    /** @var BootstrapData $app */
    $app = require dirname(__DIR__) . '/src/bootstrap.php';

    $path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: '/';
    $path = '/' . trim($path, '/');

    $app->router->dispatch($method, $path);

} catch (Throwable $ex) {
    error_log((string) $ex);

    http_response_code($ex instanceof HttpException ? $ex->getStatusCode() : 500);
    header('Content-Type: application/json');

    if ($ex instanceof HttpException) {
        echo json_encode(['error' => $ex->getMessage()]);
    } else {
        echo json_encode([
            'error' => 'An unexpected error occurred.',
        ]);
    }
}
