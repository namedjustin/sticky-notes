import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { Editor } from './editor';
import { WORKSPACE_PERSISTENCE } from '../workspace-persistence';

describe('Editor', () => {
  let component: Editor;
  let fixture: ComponentFixture<Editor>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Editor],
      providers: [
        provideRouter([]),
        {
          provide: WORKSPACE_PERSISTENCE,
          useValue: {
            listWorkspaces: vi.fn().mockResolvedValue([]),
            getWorkspaceNotes: vi.fn().mockResolvedValue([]),
            createWorkspace: vi.fn().mockResolvedValue('workspace-id'),
            deleteWorkspace: vi.fn().mockResolvedValue(undefined),
            createNote: vi.fn().mockResolvedValue('note-id'),
            updateNote: vi.fn().mockResolvedValue(undefined),
            deleteNote: vi.fn().mockResolvedValue(undefined),
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Editor);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
