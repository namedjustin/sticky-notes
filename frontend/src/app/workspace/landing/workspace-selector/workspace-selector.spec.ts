import { ComponentFixture, TestBed } from '@angular/core/testing';
import { WorkspaceSelector } from './workspace-selector';

describe('WorkspaceSelector', () => {
  let component: WorkspaceSelector;
  let fixture: ComponentFixture<WorkspaceSelector>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WorkspaceSelector],
    }).compileComponents();

    fixture = TestBed.createComponent(WorkspaceSelector);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
