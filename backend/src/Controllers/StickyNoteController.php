<?php

declare(strict_types=1);

namespace App\Controllers;

use App\Core\Response;
use App\Core\Request;
use App\Core\Session;
use App\Exceptions\BadRequestException;
use App\Exceptions\ForbiddenException;
use App\DTO\StickyNoteData;
use App\Services\StickyNoteService;

final readonly class StickyNoteController implements BaseController
{
    public function __construct(
        private Session $session,
        private Request $request,
        private StickyNoteService $service,
    ) {}

    public function create(
        string $workspaceId,
    ): Response {
        $data = $this->request->getJsonBody();
        $allowedFields = ['content', 'x', 'y', 'width', 'height'];

        if (array_diff(array_keys($data), $allowedFields) !== []) {
            throw new BadRequestException('Invalid sticky note fields.');
        }

        if (
            !isset($data['content'])
            || !is_string($data['content'])
            || mb_strlen($data['content']) > 5000

            || !isset($data['x'])
            || !is_int($data['x'])
            || $data['x'] < 0
            || $data['x'] > 2000

            || !isset($data['y'])
            || !is_int($data['y'])
            || $data['y'] < 0
            || $data['y'] > 2000

            || !isset($data['width'])
            || !is_int($data['width'])
            || $data['width'] < 100
            || $data['width'] > 500

            || !isset($data['height'])
            || !is_int($data['height'])
            || $data['height'] < 100
            || $data['height'] > 500
        ) {
            throw new BadRequestException('Invalid sticky note input.');
        }

        $userId = $this->session->getString('user_id');
        if ($userId === null) {
            throw new ForbiddenException('Authentication required.');
        }

        $noteData = new StickyNoteData(
            workspaceId: $workspaceId,
            content: $data['content'],
            x: $data['x'],
            y: $data['y'],
            width: $data['width'],
            height: $data['height'],
        );

        $id = $this->service->createNote($userId, $noteData);

        return Response::json(
            ['id' => $id],
            201,
        );
    }

    public function update(
        string $id,
    ): Response {
        $data = $this->request->getJsonBody();
        $updateData = [];
        $allowedFields = ['content', 'x', 'y', 'width', 'height'];

        if (array_diff(array_keys($data), $allowedFields) !== []) {
            throw new BadRequestException('Invalid sticky note fields.');
        }

        if (array_key_exists('content', $data)) {
            if (
                !is_string($data['content'])
                || mb_strlen($data['content']) > 5000
            ) {
                throw new BadRequestException('Invalid sticky note content.');
            }

            $updateData['content'] = $data['content'];
        }

        if (array_key_exists('x', $data)) {
            if (
                !is_int($data['x'])
                || $data['x'] < 0
                || $data['x'] > 2000
            ) {
                throw new BadRequestException('Invalid sticky note x position.');
            }

            $updateData['x'] = $data['x'];
        }

        if (array_key_exists('y', $data)) {
            if (
                !is_int($data['y'])
                || $data['y'] < 0
                || $data['y'] > 2000
            ) {
                throw new BadRequestException('Invalid sticky note y position.');
            }

            $updateData['y'] = $data['y'];
        }

        if (array_key_exists('width', $data)) {
            if (
                !is_int($data['width'])
                || $data['width'] < 100
                || $data['width'] > 500
            ) {
                throw new BadRequestException('Invalid sticky note width.');
            }

            $updateData['width'] = $data['width'];
        }

        if (array_key_exists('height', $data)) {
            if (
                !is_int($data['height'])
                || $data['height'] < 100
                || $data['height'] > 500
            ) {
                throw new BadRequestException('Invalid sticky note height.');
            }

            $updateData['height'] = $data['height'];
        }

        $userId = $this->session->getString('user_id');
        if ($userId === null) {
            throw new ForbiddenException('Authentication required.');
        }

        if ($updateData === []) {
            throw new BadRequestException('No sticky note fields provided.');
        }

        if (!$this->service->updateNote($userId, $id, $updateData)) {
            return Response::json(['error' => 'Not Found'], 404);
        }

        return new Response(204, [], '');
    }

    public function delete(
        string $id,
    ): Response {
        $userId = $this->session->getString('user_id');
        if ($userId === null) {
            throw new ForbiddenException('Authentication required.');
        }

        if (!$this->service->deleteNote($userId, $id)) {
            return Response::json(['error' => 'Not Found'], 404);
        }

        return new Response(204, [], '');
    }
}
