<?php

declare(strict_types=1);

namespace App\Core;

use PDO;
use PDOException;

final class Database
{
    public const int SUCCESS = 0;
    public const int ERROR_DUPLICATE_ENTRY = 1062;

    private ?PDO $pdo = null;

    public function __construct(
        private readonly string $host,
        private readonly string $name,
        private readonly string $user,
        private readonly string $password,
    ) {}

    public function getConnection(): PDO
    {
        if ($this->pdo === null) {
            $this->pdo = new PDO(
                "mysql:host={$this->host};dbname={$this->name};charset=utf8mb4",
                $this->user,
                $this->password,
                [
                    Pdo\Mysql::ATTR_ERRMODE            => Pdo\Mysql::ERRMODE_EXCEPTION,
                    Pdo\Mysql::ATTR_DEFAULT_FETCH_MODE => Pdo\Mysql::FETCH_ASSOC,
                    Pdo\Mysql::ATTR_EMULATE_PREPARES   => false,
                    Pdo\Mysql::ATTR_FOUND_ROWS         => true,
                ],
            );
        }

        return $this->pdo;
    }

    public static function isDuplicateEntry(PDOException $ex): bool
    {
        return ($ex->errorInfo[1] ?? null) === self::ERROR_DUPLICATE_ENTRY;
    }
}
