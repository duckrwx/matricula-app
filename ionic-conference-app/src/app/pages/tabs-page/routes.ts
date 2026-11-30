import { Routes } from '@angular/router';
import { TabsPage } from './tabs-page';

export const TABS_ROUTES: Routes = [
  {
    path: 'tabs',
    component: TabsPage,
    children: [
      {
        path: 'speakers',
        children: [
          {
            path: '',
            loadComponent: () =>
              import('../speaker-list/speaker-list').then(
                m => m.SpeakerListPage
              ),
          },
          {
            path: 'matricula/:codigo',
            loadComponent: () =>
              import('../matricula-detail/matricula-detail.page').then(
                m => m.MatriculaDetailPage
              ),
          },
        ],
      },
      {
        path: '',
        redirectTo: '/app/tabs/speakers',
        pathMatch: 'full',
      },
    ],
  },
];
