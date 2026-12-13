<?php

declare(strict_types=1);

namespace App\Services;

use App\Repositories\WorkspaceRepository;

final readonly class WorkspaceService
{
    public function __construct(private WorkspaceRepository $repository) {}

    public function getAllWorkspaces(string $userId): array
    {
        return $this->repository->findAllByUserId($userId);
    }

    public function getNotes(string $userId, string $id): array
    {
        return $this->repository->findNotesByWorkspaceId($userId, $id);
    }

    public function createWorkspace(string $name, string $userId): string
    {
        return $this->repository->create($name, $userId);
    }

    public function deleteWorkspace(string $userId, string $id): bool
    {
        return $this->repository->delete($userId, $id);
    }
}
