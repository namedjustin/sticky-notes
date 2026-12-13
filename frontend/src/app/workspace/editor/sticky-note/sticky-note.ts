import {
  Component,
  afterNextRender,
  signal,
  inject,
  Injector,
  input,
  OnInit,
  AfterViewInit,
  ElementRef,
  viewChild,
} from '@angular/core';

import { StickyNoteData, NOTE_BOUNDS, updateStickyNoteData } from '../../sticky-note-data';
import { Viewport } from '../viewport/viewport';
import { WorkspaceService } from '../../workspace-service';
import type { Dimensions, Position } from '../../geometry';

const RESIZE_DIRECTIONS = [
  'top-left',
  'top',
  'top-right',
  'right',
  'bottom-right',
  'bottom',
  'bottom-left',
  'left',
];

type ResizeDirection = (typeof RESIZE_DIRECTIONS)[number];

@Component({
  imports: [],
  selector: 'app-sticky-note',
  host: {
    '[class.active]': 'isDragging()',
    '[style.left.px]': 'position().x',
    '[style.top.px]': 'position().y',
    '[style.width.px]': 'dimensions().width',
    '[style.height.px]': 'dimensions().height',
    '(pointerdown)': '$event.stopPropagation()',
  },
  styleUrl: './sticky-note.css',
  templateUrl: './sticky-note.html',
})
export class StickyNote implements OnInit, AfterViewInit {
  readonly note = input.required<StickyNoteData>();

  private readonly injector = inject(Injector);
  private readonly viewport = inject(Viewport);
  private readonly workspaceService = inject(WorkspaceService);
  private readonly contentElement = viewChild.required<ElementRef<HTMLElement>>('content');

  protected readonly isDragging = signal(false);
  protected readonly isEditing = signal(false);
  protected readonly position = signal<Position>({ x: 0, y: 0 });
  protected readonly dimensions = signal<Dimensions>({
    width: NOTE_BOUNDS.defaultWidth,
    height: NOTE_BOUNDS.defaultHeight,
  });

  protected readonly resizeDirections = RESIZE_DIRECTIONS;
  private noteSnapshot: StickyNoteData | null = null;
  private cachedMousePosition: Position | null = null;

  ngOnInit(): void {
    this.position.set(this.note().position);
    this.dimensions.set(this.note().dimensions);
  }

  ngAfterViewInit(): void {
    this.contentElement().nativeElement.innerText = this.note().content;
  }

  protected onDelete(): void {
    this.workspaceService.deleteNote(this.note().localId);
  }

  protected onEditStart(event: MouseEvent): void {
    const clientX = event.clientX;
    const clientY = event.clientY;
    this.resetMouseStatus();
    this.isEditing.set(true);
    this.workspaceService.bringToFront(this.note().localId);

    afterNextRender(
      () => {
        const position = document.caretPositionFromPoint(clientX, clientY);

        if (position) {
          const range = document.createRange();
          range.setStart(position.offsetNode, position.offset);
          range.collapse(true);

          const selection = window.getSelection();
          selection?.removeAllRanges();
          selection?.addRange(range);
        }
      },
      { injector: this.injector },
    );
  }

  protected onEditEnd(event: FocusEvent): void {
    this.isEditing.set(false);

    const content = (event.target as HTMLElement).innerText;

    if (content === this.note().content) {
      return;
    }

    const updatedNote = {
      ...this.note(),
      content,
    };

    this.workspaceService.updateNote(updatedNote);
  }

  protected onContentInput(event: Event): void {
    const content = (event.target as HTMLElement).innerText;
    if (content === this.note().content) {
      return;
    }

    this.workspaceService.updateNote({
      ...this.note(),
      content,
    });
  }

  protected onDragStart(event: PointerEvent): void {
    if (this.isEditing()) {
      return;
    }

    this.isDragging.set(true);
    const target = event.currentTarget as HTMLElement;
    const pointerId = event.pointerId;
    this.workspaceService.bringToFront(this.note().localId);
    this.noteSnapshot = this.note();
    this.cachedMousePosition = this.viewport.getMouseWorkspacePosition(event);

    afterNextRender(
      () => {
        target.setPointerCapture(pointerId);
      },
      { injector: this.injector },
    );
  }

  protected onResizeStop(): void {
    if (!this.noteSnapshot) {
      return;
    }

    const updatedNote = updateStickyNoteData(this.note(), {
      position: this.position(),
      dimensions: this.dimensions(),
    });
    this.workspaceService.updateNote(updatedNote);
    this.resetMouseStatus();
  }

  protected onDragStop(): void {
    if (!this.noteSnapshot) {
      return;
    }

    this.isDragging.set(false);
    const updatedNote = updateStickyNoteData(this.note(), {
      position: this.position(),
    });
    this.workspaceService.updateNote(updatedNote);
    this.resetMouseStatus();
  }

  protected onResizeStart(event: PointerEvent): void {
    const target = event.currentTarget as HTMLElement;
    const pointerId = event.pointerId;
    this.noteSnapshot = this.note();
    this.cachedMousePosition = this.viewport.getMouseWorkspacePosition(event);
    this.workspaceService.bringToFront(this.note().localId);

    afterNextRender(
      () => {
        target.setPointerCapture(pointerId);
      },
      { injector: this.injector },
    );
  }

  private resetMouseStatus(): void {
    this.noteSnapshot = null;
    this.cachedMousePosition = null;
  }

  private getMouseDisplacement(
    event: PointerEvent,
    startPosition: { x: number; y: number },
  ): { x: number; y: number } {
    const eventWorkspacePosition = this.viewport.getMouseWorkspacePosition(event);
    return {
      x: eventWorkspacePosition.x - startPosition.x,
      y: eventWorkspacePosition.y - startPosition.y,
    };
  }

  protected doResize(event: PointerEvent, resizeDirection: ResizeDirection): void {
    if (!this.noteSnapshot || !this.cachedMousePosition) {
      return;
    }

    const isLeft = resizeDirection.includes('left');
    const isRight = resizeDirection.includes('right');
    const isTop = resizeDirection.includes('top');
    const isBottom = resizeDirection.includes('bottom');

    const delta = this.getMouseDisplacement(event, this.cachedMousePosition);
    const workspaceDimensions = this.viewport.getWorkspaceDimensions();

    // maxWidth and maxHeight need to consider the workspace boundaries.
    const maxWidth = Math.min(
      NOTE_BOUNDS.maxWidth,
      isLeft
        ? this.noteSnapshot.position.x + this.noteSnapshot.dimensions.width
        : workspaceDimensions.width - this.noteSnapshot.position.x,
    );
    const maxHeight = Math.min(
      NOTE_BOUNDS.maxHeight,
      isTop
        ? this.noteSnapshot.position.y + this.noteSnapshot.dimensions.height
        : workspaceDimensions.height - this.noteSnapshot.position.y,
    );

    const addedWidth = isRight ? delta.x : isLeft ? -delta.x : 0;
    const addedHeight = isBottom ? delta.y : isTop ? -delta.y : 0;

    const newWidth = Math.max(
      NOTE_BOUNDS.minWidth,
      Math.min(maxWidth, this.noteSnapshot.dimensions.width + addedWidth),
    );
    const newHeight = Math.max(
      NOTE_BOUNDS.minHeight,
      Math.min(maxHeight, this.noteSnapshot.dimensions.height + addedHeight),
    );

    const dimensionsDelta = {
      width: newWidth - this.noteSnapshot.dimensions.width,
      height: newHeight - this.noteSnapshot.dimensions.height,
    };

    const x = Math.max(
      0,
      Math.min(
        workspaceDimensions.width - newWidth,
        this.noteSnapshot.position.x - (isLeft ? dimensionsDelta.width : 0),
      ),
    );
    const y = Math.max(
      0,
      Math.min(
        workspaceDimensions.height - newHeight,
        this.noteSnapshot.position.y - (isTop ? dimensionsDelta.height : 0),
      ),
    );

    this.position.set({ x, y });
    this.dimensions.set({
      width: newWidth,
      height: newHeight,
    });
  }

  protected doDrag(event: PointerEvent): void {
    if (!this.noteSnapshot || !this.cachedMousePosition) {
      return;
    }

    const delta = this.getMouseDisplacement(event, this.cachedMousePosition);
    const workspaceDimensions = this.viewport.getWorkspaceDimensions();

    this.position.set({
      x: Math.max(
        0,
        Math.min(
          workspaceDimensions.width - this.noteSnapshot.dimensions.width,
          this.noteSnapshot.position.x + delta.x,
        ),
      ),
      y: Math.max(
        0,
        Math.min(
          workspaceDimensions.height - this.noteSnapshot.dimensions.height,
          this.noteSnapshot.position.y + delta.y,
        ),
      ),
    });
  }
}
