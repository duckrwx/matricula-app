import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GradeHorariaPage } from './grade-horaria.page';

describe('GradeHorariaPage', () => {
  let component: GradeHorariaPage;
  let fixture: ComponentFixture<GradeHorariaPage>;

  beforeEach(() => {
    fixture = TestBed.createComponent(GradeHorariaPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
