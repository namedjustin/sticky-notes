<?php

declare(strict_types=1);

use App\Controllers\AuthController;
use App\Controllers\StickyNoteController;
use App\Controllers\WorkspaceController;
use App\Core\Database;
use App\Core\Environment;
use App\Core\Paths;
use App\Core\Request;
use App\Core\Router;
use App\Core\Session;
use App\DTO\BootstrapData;
use App\Repositories\AuthRepository;
use App\Repositories\StickyNoteRepository;
use App\Repositories\WorkspaceRepository;
use App\Services\AuthService;
use App\Services\StickyNoteService;
use App\Services\WorkspaceService;

Environment::load(dirname(__DIR__) . '/.env');

$db = new Database(
    host: Environment::getString('DB_HOST')
        ?? throw new RuntimeException('Missing DB_HOST.'),
    name: Environment::getString('DB_NAME')
        ?? throw new RuntimeException('Missing DB_NAME.'),
    user: Environment::getString('DB_USER')
        ?? throw new RuntimeException('Missing DB_USER.'),
    password: Environment::getString('DB_PASSWORD')
        ?? throw new RuntimeException('Missing DB_PASSWORD.'),
);

$connection = $db->getConnection();

$session = new Session();
$session->start();

$request = new Request();

$routes = [
    // workspace routes
    ['GET', Paths::WORKSPACES, [WorkspaceController::class, 'index']],
    ['POST', Paths::WORKSPACES, [WorkspaceController::class, 'create']],
    ['GET', Paths::WORKSPACES . Paths::PARAMETER, [WorkspaceController::class, 'show']],
    ['DELETE', Paths::WORKSPACES . Paths::PARAMETER, [WorkspaceController::class, 'delete']],

    // sticky-note routes
    ['POST', Paths::WORKSPACES . Paths::PARAMETER . '/notes', [StickyNoteController::class, 'create']],
    ['PATCH', Paths::NOTES . Paths::PARAMETER, [StickyNoteController::class, 'update']],
    ['DELETE', Paths::NOTES . Paths::PARAMETER, [StickyNoteController::class, 'delete']],

    // auth routes
    ['POST', Paths::AUTH . '/login', [AuthController::class, 'login']],
    ['POST', Paths::AUTH . '/logout', [AuthController::class, 'logout']],
    ['GET', Paths::AUTH . '/session', [AuthController::class, 'session']],
];

$authController
    = new AuthController(
        $session,
        $request,
        new AuthService(
            $session,
            new AuthRepository($connection),
        ),
    );

$workspaceController
    = new WorkspaceController(
        $session,
        $request,
        new WorkspaceService(
            new WorkspaceRepository($connection),
        ),
    );

$stickyNoteController
    = new StickyNoteController(
        $session,
        $request,
        new StickyNoteService(
            new StickyNoteRepository($connection),
        ),
    );

$controllers = [
    WorkspaceController::class => $workspaceController,
    StickyNoteController::class => $stickyNoteController,
    AuthController::class => $authController,
];

$router = new Router($routes, $controllers);

return new BootstrapData(
    session: $session,
    router: $router,
);
