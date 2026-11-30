import { Routes } from '@angular/router';
import { TabsPage } from './tabs-page';

export const TABS_ROUTES: Routes = [
  {
    path: 'tabs',
    component: TabsPage,
    children: [
      {
        path: 'matricula-list',
        children: [
          {
            path: '',
            loadComponent: () =>
              import('../matricula-list/matricula-list.page').then(
                m => m.MatriculaListPage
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
        redirectTo: '/app/tabs/matricula-list',
        pathMatch: 'full',
      },
    ],
  },
];
