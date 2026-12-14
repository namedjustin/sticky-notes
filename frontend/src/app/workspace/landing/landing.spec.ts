import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { Landing } from './landing';
import { WORKSPACE_PERSISTENCE } from '../workspace-persistence';

describe('Landing', () => {
  let component: Landing;
  let fixture: ComponentFixture<Landing>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Landing],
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

    fixture = TestBed.createComponent(Landing);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
