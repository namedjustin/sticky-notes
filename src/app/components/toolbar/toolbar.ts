import { Component, output } from '@angular/core';

@Component({
  imports: [],
  selector: 'app-toolbar',
  styleUrl: './toolbar.css',
  templateUrl: './toolbar.html',
})
export class Toolbar {
  readonly addNote = output<void>();
}
