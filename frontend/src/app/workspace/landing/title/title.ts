import { Component, signal } from '@angular/core';

@Component({
  imports: [],
  selector: 'app-title',
  styleUrl: './title.css',
  templateUrl: './title.html',
})
export class Title {
  protected readonly title = signal('Sticky Notes');
}
