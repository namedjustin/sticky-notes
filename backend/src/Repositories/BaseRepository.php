<?php

declare(strict_types=1);

namespace App\Repositories;

use PDO;
use PDOStatement;

abstract readonly class BaseRepository
{
    public function __construct(protected PDO $connection) {}

    protected function prepare(string $query): PDOStatement
    {
        $stmt = $this->connection->prepare($query);

        assert($stmt instanceof PDOStatement);

        return $stmt;
    }
}
