<?php

declare(strict_types=1);

namespace App\Core;

final class Paths
{
    private function __construct() {}

    public const string ROOT = __DIR__ . '/..';

    // File system paths
    private const string CONFIG = self::ROOT . '/config';
    public const string DB_CONFIG = self::CONFIG . '/database.php';
    public const string ROUTES = self::CONFIG . '/routes.php';

    // Routes
    public const string WORKSPACES = '/api/workspaces';
    public const string NOTES = '/api/notes';
    public const string AUTH = '/api/auth';
    public const string PARAMETER = '/([^/]+)';
}
