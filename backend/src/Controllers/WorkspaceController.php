<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Response;
use App\Core\Request;
use App\Core\Session;
use App\Exceptions\BadRequestException;
use App\Exceptions\ForbiddenException;
use App\Services\WorkspaceService;

final readonly class WorkspaceController implements BaseController
{
    public function __construct(
        private Session $session,
        private Request $request,
        private WorkspaceService $service,
    ) {}

    public function index(): Response
    {
        $userId = $this->session->getString('user_id');
        if ($userId === null) {
            throw new ForbiddenException('Authentication required.');
        }

        return Response::json([
            'workspaces' => $this->service->getAllWorkspaces($userId),
        ]);
    }

    public function create(): Response
    {
        $data = $this->request->getJsonBody();

        $name = (isset($data['name']) && is_string($data['name']))
            ? trim($data['name'])
            : null;

        if ($name === null
            || $name === ''
            || mb_strlen($name) > 64
        ) {
            throw new BadRequestException('Invalid workspace name.');
        }

        $userId = $this->session->getString('user_id');
        if ($userId === null) {
            throw new ForbiddenException('Authentication required.');
        }

        $id = $this->service->createWorkspace($name, $userId);

        return Response::json(
            ['id' => $id],
            201,
        );
    }

    public function show(
        string $id,
    ): Response {
        $userId = $this->session->getString('user_id');
        if ($userId === null) {
            throw new ForbiddenException('Authentication required.');
        }

        return Response::json([
            'notes' => $this->service->getNotes($userId, $id),
        ]);
    }

    // No updates until I decide to allow user to configure things about their workspace.
    /*
    public function update(
        string $id,
    ): Response {
        $data = $this->request->getJsonBody();
    }
    */

    public function delete(
        string $id,
    ): Response {
        $userId = $this->session->getString('user_id');
        if ($userId === null) {
            throw new ForbiddenException('Authentication required.');
        }

        if (!$this->service->deleteWorkspace($userId, $id)) {
            return Response::json(['error' => 'Not Found'], 404);
        }

        return new Response(204, [], '');
    }
}
