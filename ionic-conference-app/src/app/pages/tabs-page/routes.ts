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
        ],
      },
      {
        path: 'oferta-list',
        children: [
          {
            path: '',
            loadComponent: () =>
              import('../oferta-list/oferta-list.page').then(
                m => m.OfertaListPage
              ),
          },
        ],
      },
      {
        path: 'grade-horaria',
        children: [
          {
            path: '',
            loadComponent: () =>
              import('../grade-horaria/grade-horaria.page').then(
                m => m.GradeHorariaPage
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
