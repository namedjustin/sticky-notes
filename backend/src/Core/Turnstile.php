<?php

declare(strict_types=1);

namespace App\Core;

use JsonException;

final readonly class Turnstile
{
    private const string VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

    public function verify(string $token, ?string $remoteIp = null): bool
    {
        $secret = Environment::getString('TURNSTILE_SECRET');
        $hostnames = Environment::getString('TURNSTILE_HOSTNAMES');

        if ($secret === null
            || $hostnames === null
            || $token === ''
            || mb_strlen($token, 'UTF-8') > 2048
        ) {
            return false;
        }

        $fields = [
            'secret' => $secret,
            'response' => $token,
        ];

        if ($remoteIp !== null) {
            $fields['remoteip'] = $remoteIp;
        }

        $response = file_get_contents(
            self::VERIFY_URL,
            false,
            stream_context_create([
                'http' => [
                    'method' => 'POST',
                    'header' => "Content-Type: application/x-www-form-urlencoded\r\n",
                    'content' => http_build_query($fields),
                    'timeout' => 10,
                    'ignore_errors' => true,
                ],
            ]),
        );

        if (!is_string($response)) {
            return false;
        }

        try {
            $result = json_decode($response, true, 512, JSON_THROW_ON_ERROR);
        } catch (JsonException) {
            return false;
        }

        $approvedHostnames = array_filter(array_map(
            trim(...),
            explode(',', $hostnames),
        ));

        return is_array($result)
            && ($result['success'] ?? false) === true
            && ($result['action'] ?? null) === 'login'
            && is_string($result['hostname'] ?? null)
            && in_array($result['hostname'], $approvedHostnames, true);
    }
}
