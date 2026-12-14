import { Injectable, signal } from '@angular/core';
import { JsonParser } from './json-parser';

export type WorkspaceModeType = 'api' | 'local';

const MODE_KEY = 'sticky-notes.mode';

@Injectable({ providedIn: 'root' })
export class WorkspaceMode {
  private readonly state = signal<WorkspaceModeType | null>(this.readMode());
  readonly current = this.state.asReadonly();

  clear(): void {
    localStorage.removeItem(MODE_KEY);
    this.state.set(null);
  }

  setMode(mode: WorkspaceModeType): void {
    localStorage.setItem(MODE_KEY, mode);
    this.state.set(mode);
  }

  private readMode(): WorkspaceModeType | null {
    const value = localStorage.getItem(MODE_KEY);
    if (value === 'api' || value === 'local') {
      return value;
    }

    if (value === null) {
      return null;
    }

    const parsed: unknown = JsonParser.parse(value);
    if (
      JsonParser.isRecord(parsed) &&
      (parsed['mode'] === 'api' || parsed['mode'] === 'local')
    ) {
      localStorage.setItem(MODE_KEY, parsed['mode']);
      return parsed['mode'];
    }

    return null;
  }
}
