import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { WorkspaceSelector } from './workspace-selector';
import { WORKSPACE_PERSISTENCE } from '../../workspace-persistence';

describe('WorkspaceSelector', () => {
  let component: WorkspaceSelector;
  let fixture: ComponentFixture<WorkspaceSelector>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WorkspaceSelector],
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

    fixture = TestBed.createComponent(WorkspaceSelector);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('focuses the workspace name input when opening the new workspace form', async () => {
    const newWorkspaceButton = fixture.nativeElement.querySelector(
      'button',
    ) as HTMLButtonElement;

    newWorkspaceButton.click();
    fixture.detectChanges();
    await fixture.whenStable();

    const workspaceNameInput = fixture.nativeElement.querySelector(
      '#workspace-name',
    ) as HTMLInputElement;
    expect(document.activeElement).toBe(workspaceNameInput);
  });
});
