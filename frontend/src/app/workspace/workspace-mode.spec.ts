import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { WorkspaceMode } from './workspace-mode';

const MODE_KEY = 'sticky-notes.mode';

describe('WorkspaceMode', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
  });

  it('stores the selected mode as a plain string', () => {
    const mode = TestBed.inject(WorkspaceMode);

    mode.setMode('local');

    expect(localStorage.getItem(MODE_KEY)).toBe('local');
    expect(mode.current()).toBe('local');
  });

  it('migrates the previous object format', () => {
    localStorage.setItem(MODE_KEY, JSON.stringify({ mode: 'api' }));

    const mode = TestBed.inject(WorkspaceMode);

    expect(mode.current()).toBe('api');
    expect(localStorage.getItem(MODE_KEY)).toBe('api');
  });
});
