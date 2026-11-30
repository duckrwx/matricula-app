import {
  CUSTOM_ELEMENTS_SCHEMA,
  provideZonelessChangeDetection,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RouteReuseStrategy, Router } from '@angular/router';
import { ActionSheetController, IonicRouteStrategy, provideIonicAngular } from '@ionic/angular';

import { ConferenceService } from '../../providers/conference.service';
import { MatriculaListPage } from './matricula-list.page';

const confDataSub = {};

describe('MatriculaListPage', () => {
  let fixture, app: MatriculaListPage;
  beforeEach(async () => {
    const actionSheetSpy = jasmine.createSpyObj('ActionSheetController', [
      'create',
    ]);
    const routerSpy = jasmine.createSpyObj('Router', ['navigateByUrl']);

    await TestBed.configureTestingModule({
      declarations: [],
      imports: [MatriculaListPage],
      schemas: [CUSTOM_ELEMENTS_SCHEMA],
      providers: [
        provideZonelessChangeDetection(),
        provideIonicAngular({ useSetInputAPI: true }),
        { provide: RouteReuseStrategy, useClass: IonicRouteStrategy },
        { provide: ActionSheetController, useValue: actionSheetSpy },
        { provide: Router, useValue: routerSpy },
        { provide: ConferenceService, useValue: confDataSub },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(MatriculaListPage);
    app = fixture.debugElement.componentInstance;
    fixture.detectChanges();
  });

  it('should create the speaker list page', () => {
    expect(app).toBeTruthy();
  });
});
