<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Request;
use App\Core\Response;
use App\Core\Session;
use App\Core\Turnstile;
use App\DTO\LoginData;
use App\Exceptions\BadRequestException;
use App\Exceptions\ForbiddenException;
use App\Enums\LoginResult;
use App\Services\AuthService;

final readonly class AuthController
{
    private const int USERNAME_MAX_LENGTH = 32;
    private const int PASSWORD_MAX_BYTES = 72;

    public function __construct(
        private Session $session,
        private Request $request,
        private AuthService $service,
    ) {}

    public function login(): Response
    {
        $this->requireCsrf();

        $data = $this->request->getJsonBody();

        $username = $data['username'] ?? null;
        if (!is_string($username)
            || $username === ''
            || mb_strlen($username) > self::USERNAME_MAX_LENGTH
        ) {
            throw new BadRequestException('Invalid username input.');
        }

        $password = $data['password'] ?? null;
        if (!is_string($password)
            || $password === ''
            || strlen($password) > self::PASSWORD_MAX_BYTES
        ) {
            throw new BadRequestException('Invalid password input.');
        }

        $clientIp = $this->request->getHeader('CF-Connecting-IP');
        if ($clientIp === null || filter_var($clientIp, FILTER_VALIDATE_IP) === false) {
            throw new ForbiddenException('Unable to verify client IP address.');
        }

        $turnstileToken = $data['turnstileToken']
            ?? $data['cf-turnstile-response']
            ?? null;
        if (!is_string($turnstileToken)
            || !(new Turnstile())->verify(
                $turnstileToken,
                $clientIp,
            )
        ) {
            throw new ForbiddenException('Turnstile verification failed.');
        }

        $loginResult = $this->service->login(new LoginData(
            username: $username,
            password: $password,
            ipAddress: $clientIp,
            captchaToken: $turnstileToken,
        ));

        return match ($loginResult) {
            LoginResult::Success => Response::json([
                'success' => true,
                'csrfToken' => $this->session->getCsrfToken(),
            ]),
            LoginResult::IncorrectPassword => Response::json([
                'success' => false,
                'error' => 'Incorrect username or password.',
            ], 401),
            LoginResult::Locked => Response::json([
                'success' => false,
                'error' => 'Too many login attempts.',
            ], 429),
        };
    }

    public function logout(): Response
    {
        $this->requireCsrf();

        $this->service->logout();

        return Response::json([
            'success' => true,
        ]);
    }

    public function session(): Response
    {
        return Response::json([
            'authenticated' => $this->session->getString('user_id') !== null,
            'csrfToken' => $this->session->getCsrfToken(),
        ]);
    }

    private function requireCsrf(): void
    {
        $submittedToken = $this->request->getHeader('X-CSRF-Token');
        if (!$this->session->verifyCsrfToken($submittedToken)) {
            throw new ForbiddenException('CSRF token mismatch.');
        }
    }
}
