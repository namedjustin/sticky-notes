<?php

declare(strict_types=1);

namespace App\Services;

use App\DTO\StickyNoteData;
use App\Repositories\StickyNoteRepository;

final readonly class StickyNoteService
{
    public function __construct(private StickyNoteRepository $repository) {}

    public function createNote(string $userId, StickyNoteData $noteData): ?string
    {
        return $this->repository->create($userId, $noteData);
    }

    public function updateNote(
        string $userId,
        string $noteId,
        array $noteData,
    ): bool {
        return $this->repository->update($userId, $noteId, $noteData);
    }

    public function deleteNote(string $userId, string $id): bool
    {
        return $this->repository->delete($userId, $id);
    }
}
