export interface WorkspaceData {
    readonly user_id: number;
    readonly workspace_id: string;
    readonly background_color: string;
}

export function createWorkspaceData(): WorkspaceData {
    return {
        user_id: 1,
        workspace_id: crypto.randomUUID(),
        background_color: "#d1d1d1"
    };
}

export function updateWorkspaceData(
    workspace: WorkspaceData,
    updates: Partial<Omit<WorkspaceData, 'workspace_id'>>
)