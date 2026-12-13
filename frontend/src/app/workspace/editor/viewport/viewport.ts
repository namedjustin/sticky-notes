import { Component, signal, viewChild, ElementRef, inject } from '@angular/core';
import { StickyNote } from '../sticky-note/sticky-note';
import { WorkspaceService } from '../../workspace-service';

const MAX_ZOOM = 5;
const ZOOM_FACTOR = 1.1;

@Component({
  imports: [StickyNote],
  selector: 'app-viewport',
  host: {
    '(pointerdown)': 'onPanWorkspaceStart($event)',
    '(pointermove)': 'doPanWorkspace($event)',
    '(pointerup)': 'onPanWorkspaceStop()',
    '(pointercancel)': 'onPanWorkspaceStop()',
    '(lostpointercapture)': 'onPanWorkspaceStop()',
    '(wheel)': 'onZoom($event)',
  },
  styleUrl: './viewport.css',
  templateUrl: './viewport.html',
})
export class Viewport {
  protected readonly workspaceService = inject(WorkspaceService);
  private readonly elementRef = inject(ElementRef);

  protected readonly workspaceOffset = signal({ x: 0, y: 0 });
  protected readonly zoom = signal(1);
  private readonly viewport = this.elementRef.nativeElement;
  private readonly workspace = viewChild.required<ElementRef<HTMLDivElement>>('workspace');

  private isPanning = false;

  getViewportCenterPosition(): { x: number; y: number } {
    const viewportRect = this.viewport.getBoundingClientRect();
    const viewportCenter = {
      x: viewportRect.width / 2,
      y: viewportRect.height / 2,
    };
    return this.viewportToWorkspacePosition(viewportCenter);
  }

  getMouseWorkspacePosition(event: MouseEvent): { x: number; y: number } {
    const viewportPosition = this.getMouseViewportPosition(event);
    return this.viewportToWorkspacePosition(viewportPosition);
  }

  getWorkspaceDimensions(): { width: number; height: number } {
    return {
      width: this.workspace().nativeElement.offsetWidth,
      height: this.workspace().nativeElement.offsetHeight,
    };
  }

  protected doPanWorkspace(event: PointerEvent): void {
    if (!this.isPanning) {
      return;
    }

    const workspaceMaxOffset = this.getWorkspaceMaxOffset();
    this.workspaceOffset.update((position) => ({
      x: Math.min(0, Math.max(workspaceMaxOffset.x, position.x + event.movementX)),
      y: Math.min(0, Math.max(workspaceMaxOffset.y, position.y + event.movementY)),
    }));
  }

  protected onPanWorkspaceStop(): void {
    this.isPanning = false;
  }

  protected onZoom(event: WheelEvent): void {
    event.preventDefault();
    const newZoom = event.deltaY < 0 ? this.zoom() * ZOOM_FACTOR : this.zoom() / ZOOM_FACTOR;
    const clampedZoom = Math.max(this.getMinZoom(), Math.min(MAX_ZOOM, newZoom));
    const mouseViewportPosition = this.getMouseViewportPosition(event);
    const mouseWorkspacePosition = this.getMouseWorkspacePosition(event);

    this.zoom.set(clampedZoom);

    const workspaceMaxOffset = this.getWorkspaceMaxOffset();

    this.workspaceOffset.update(() => ({
      x: Math.min(
        0,
        Math.max(
          workspaceMaxOffset.x,
          mouseViewportPosition.x - mouseWorkspacePosition.x * clampedZoom,
        ),
      ),
      y: Math.min(
        0,
        Math.max(
          workspaceMaxOffset.y,
          mouseViewportPosition.y - mouseWorkspacePosition.y * clampedZoom,
        ),
      ),
    }));
  }

  protected onPanWorkspaceStart(event: PointerEvent): void {
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    this.isPanning = true;
  }

  private getMouseViewportPosition(event: MouseEvent): { x: number; y: number } {
    return this.screenToViewportPosition({ x: event.clientX, y: event.clientY });
  }

  private getMinZoom(): number {
    const viewportRect = this.viewport.getBoundingClientRect();
    const minZoomX = viewportRect.width / this.workspace().nativeElement.offsetWidth;
    const minZoomY = viewportRect.height / this.workspace().nativeElement.offsetHeight;

    return Math.max(minZoomX, minZoomY);
  }

  private getWorkspaceMaxOffset(): { x: number; y: number } {
    const viewportRect = this.viewport.getBoundingClientRect();
    const maxOffsetX =
      viewportRect.width - this.workspace().nativeElement.offsetWidth * this.zoom();
    const maxOffsetY =
      viewportRect.height - this.workspace().nativeElement.offsetHeight * this.zoom();

    return { x: maxOffsetX, y: maxOffsetY };
  }

  private screenToViewportPosition(position: { x: number; y: number }) {
    const viewportRect = this.viewport.getBoundingClientRect();
    return {
      x: position.x - viewportRect.left,
      y: position.y - viewportRect.top,
    };
  }

  private viewportToWorkspacePosition(position: { x: number; y: number }) {
    return {
      x: (position.x - this.workspaceOffset().x) / this.zoom(),
      y: (position.y - this.workspaceOffset().y) / this.zoom(),
    };
  }
}
