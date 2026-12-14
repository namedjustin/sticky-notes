import { Routes } from '@angular/router';
import { authGuard } from './auth/auth-guard';
import { Login } from './auth/login/login';
import { Landing } from './workspace/landing/landing';
import { Editor } from './workspace/editor/editor';
import { editorGuard } from './workspace/editor/editor-guard';
import { WorkspaceApi } from './workspace/workspace-api';
import { WorkspaceLocalStorage } from './workspace/workspace-local-storage';
import { WORKSPACE_PERSISTENCE } from './workspace/workspace-persistence';
import { WorkspaceService } from './workspace/workspace-service';
import {
  localModeGuard,
  workspaceLandingGuard,
} from './workspace/workspace-mode.guard';

export const routes: Routes = [
  {
    path: 'login',
    component: Login,
  },
  {
    path: 'local',
    providers: [
      { provide: WORKSPACE_PERSISTENCE, useExisting: WorkspaceLocalStorage },
      WorkspaceService,
    ],
    canActivate: [localModeGuard],
    children: [
      {
        path: '',
        component: Landing,
      },
      {
        path: 'workspace',
        component: Editor,
        canActivate: [editorGuard],
      },
    ],
  },
  {
    path: '',
    providers: [
      { provide: WORKSPACE_PERSISTENCE, useExisting: WorkspaceApi },
      WorkspaceService,
    ],
    children: [
      {
        path: '',
        component: Landing,
        canActivate: [workspaceLandingGuard],
      },
      {
        path: 'workspace',
        component: Editor,
        canActivate: [authGuard, editorGuard],
      },
    ],
  },
  {
    path: '**',
    redirectTo: '',
  },
];
