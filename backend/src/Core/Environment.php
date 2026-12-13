<?php

declare(strict_types=1);

namespace App\Core;

use RuntimeException;

final readonly class Environment
{
    public static function getString(string $name): ?string
    {
        $value = getenv($name);

        if (is_string($value) && trim($value) !== '') {
            return trim($value);
        }

        $value = $_ENV[$name] ?? null;

        return is_string($value) && trim($value) !== '' ? trim($value) : null;
    }

    public static function load(string $path): void
    {
        if (!file_exists($path)) {
            return;
        }

        if (!is_file($path) || !is_readable($path)) {
            throw new RuntimeException("Environment file is not readable: $path");
        }

        /** @var list<string>|false $lines */
        $lines = file($path, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);

        if ($lines === false) {
            throw new RuntimeException("Failed to read environment file: $path");
        }

        foreach ($lines as $line) {
            $line = trim($line);

            if ($line === '' || str_starts_with($line, '#')) {
                continue;
            }

            $separator = strpos($line, '=');

            if ($separator === false) {
                continue;
            }

            $name = trim(substr($line, 0, $separator));
            $value = trim(substr($line, $separator + 1));

            if (strlen($value) >= 2
                && (($value[0] === '"' && $value[strlen($value) - 1] === '"')
                    || ($value[0] === "'" && $value[strlen($value) - 1] === "'"))
            ) {
                $value = substr($value, 1, -1);
            }

            if ($name !== '' && getenv($name) === false) {
                putenv("$name=$value");
                $_ENV[$name] = $value;
                $_SERVER[$name] = $value;
            }
        }
    }
}
