<?php

declare(strict_types=1);

namespace App\Repositories;

use App\DTO\StickyNoteData;
use App\Utility\Uuid;
use InvalidArgumentException;

final readonly class StickyNoteRepository extends BaseRepository
{
    private const array UPDATE_FIELDS = [
        'content',
        'x',
        'y',
        'width',
        'height',
    ];

    private const string CREATE_NOTE_QUERY = <<<'SQL'
        INSERT INTO sticky_notes (id, workspace_id, content, x, y, width, height)
        SELECT :id, workspaces.id, :content, :x, :y, :width, :height
        FROM workspaces
        WHERE workspaces.id = :workspaceId
            AND workspaces.user_id = :userId
        SQL;

    private const string UPDATE_NOTE_QUERY = <<<'SQL'
        UPDATE sticky_notes
        INNER JOIN workspaces ON sticky_notes.workspace_id = workspaces.id
        SET {fields}
        WHERE sticky_notes.id = :id
            AND workspaces.user_id = :userId
        SQL;

    private const string DELETE_NOTE_QUERY = <<<'SQL'
        DELETE sticky_notes
        FROM sticky_notes
        INNER JOIN workspaces
            ON sticky_notes.workspace_id = workspaces.id
        WHERE sticky_notes.id = :id
            AND workspaces.user_id = :userId
        SQL;

    public function create(string $userId, StickyNoteData $noteData): ?string
    {
        $id = Uuid::generateUuidV4();
        $stmt = $this->prepare(self::CREATE_NOTE_QUERY);

        $stmt->execute([
            'id' => $id,
            'workspaceId' => $noteData->workspaceId,
            'content' => $noteData->content,
            'x' => $noteData->x,
            'y' => $noteData->y,
            'width' => $noteData->width,
            'height' => $noteData->height,
            'userId' => $userId,
        ]);

        if ($stmt->rowCount() === 0) {
            return null;
        }

        return $id;
    }

    public function update(string $userId, string $id, array $noteData): bool
    {
        if ($noteData === []) {
            throw new InvalidArgumentException('No update data provided.');
        }

        $columns = array_keys($noteData);
        if (array_diff($columns, self::UPDATE_FIELDS) !== []) {
            throw new InvalidArgumentException('Invalid update field(s).');
        }

        $fields = [];
        foreach ($columns as $field) {
            $fields[] = "$field = :$field";
        }

        $query = str_replace(
            '{fields}',
            implode(', ', $fields),
            self::UPDATE_NOTE_QUERY,
        );

        $stmt = $this->prepare($query);

        $stmt->execute([
            ...$noteData,
            'id' => $id,
            'userId' => $userId,
        ]);

        return $stmt->rowCount() > 0;
    }

    public function delete(string $userId, string $id): bool
    {
        $stmt = $this->prepare(self::DELETE_NOTE_QUERY);

        $stmt->execute([
            'id' => $id,
            'userId' => $userId,
        ]);

        return $stmt->rowCount() > 0;
    }
}
