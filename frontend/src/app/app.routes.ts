import { Routes } from '@angular/router';
import { authGuard } from './auth/auth-guard';
import { Login } from './auth/login/login';
import { Landing } from './workspace/landing/landing';
import { Editor } from './workspace/editor/editor';
import { editorGuard } from './workspace/editor/editor-guard';

export const routes: Routes = [
  {
    path: 'login',
    component: Login,
  },
  {
    path: '',
    component: Landing,
    canActivate: [authGuard],
  },
  {
    path: 'workspace',
    component: Editor,
    canActivate: [authGuard, editorGuard],
  },
  {
    path: '**',
    redirectTo: '',
  },
];
