import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TurmaDetailPage } from './turma-detail.page';

describe('TurmaDetailPage', () => {
  let component: TurmaDetailPage;
  let fixture: ComponentFixture<TurmaDetailPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(TurmaDetailPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
