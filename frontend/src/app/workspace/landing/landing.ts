import { Component } from '@angular/core';
import { Title } from './title/title';
import { WorkspaceSelector } from './workspace-selector/workspace-selector';

@Component({
  imports: [Title, WorkspaceSelector],
  selector: 'app-landing',
  styleUrl: './landing.css',
  templateUrl: './landing.html',
})
export class Landing {}
