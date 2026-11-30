import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatriculaDetailPage } from './matricula-detail.page';

describe('MatriculaDetailPage', () => {
  let component: MatriculaDetailPage;
  let fixture: ComponentFixture<MatriculaDetailPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(MatriculaDetailPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
