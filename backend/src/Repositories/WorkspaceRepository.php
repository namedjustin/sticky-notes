<?php

declare(strict_types=1);

namespace App\Repositories;

use App\Utility\Uuid;

final readonly class WorkspaceRepository extends BaseRepository
{
    private const string CREATE_WORKSPACE_QUERY = <<<'SQL'
        INSERT INTO workspaces (id, name, user_id)
        VALUES (:id, :name, :userId)
        SQL;

    private const string FIND_ALL_WORKSPACES_BY_USER_ID_QUERY = <<<'SQL'
        SELECT id, name
        FROM workspaces
        WHERE user_id = :userId
        ORDER BY workspaces.id DESC
        SQL;

    private const string FIND_NOTES_BY_WORKSPACE_ID_QUERY = <<<'SQL'
        SELECT sticky_notes.id, content, x, y, width, height
        FROM sticky_notes
        INNER JOIN workspaces
            ON sticky_notes.workspace_id = workspaces.id
        WHERE workspaces.id = :workspaceId
            AND workspaces.user_id = :userId
        SQL;

    private const string DELETE_WORKSPACE_QUERY = <<<'SQL'
        DELETE FROM workspaces
        WHERE id = :id
            AND user_id = :userId
        SQL;

    public function findAllByUserId(string $userId): array
    {
        $stmt = $this->prepare(self::FIND_ALL_WORKSPACES_BY_USER_ID_QUERY);

        $stmt->execute([
            'userId' => $userId,
        ]);

        return $stmt->fetchAll();
    }

    public function findNotesByWorkspaceId(string $userId, string $id): array
    {
        $stmt = $this->prepare(self::FIND_NOTES_BY_WORKSPACE_ID_QUERY);

        $stmt->execute([
            'workspaceId' => $id,
            'userId' => $userId,
        ]);

        return $stmt->fetchAll();
    }

    public function create(string $name, string $userId): string
    {
        $id = Uuid::generateUuidV4();
        $stmt = $this->prepare(self::CREATE_WORKSPACE_QUERY);

        $stmt->execute([
            'id' => $id,
            'name' => $name,
            'userId' => $userId,
        ]);

        return $id;
    }

    public function delete(string $userId, string $id): bool
    {
        $stmt = $this->prepare(self::DELETE_WORKSPACE_QUERY);

        $stmt->execute([
            'id' => $id,
            'userId' => $userId,
        ]);

        return $stmt->rowCount() > 0;
    }
}
