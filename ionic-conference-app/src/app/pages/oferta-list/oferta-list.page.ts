import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  IonButtons,
  IonCard,
  IonCardHeader,
  IonCol,
  IonContent,
  IonGrid,
  IonHeader,
  IonItem,
  IonLabel,
  IonMenuButton,
  IonRow,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { Turma } from '../../interfaces/turma';
import { TurmaService } from '../../providers/turma.service';
import { UserService } from '../../providers/user.service';

@Component({
    selector: 'app-oferta-list',
    templateUrl: './oferta-list.page.html',
    styleUrls: ['./oferta-list.page.scss'],
    imports: [
        IonHeader,
        IonToolbar,
        IonButtons,
        IonMenuButton,
        IonTitle,
        IonContent,
        IonGrid,
        IonRow,
        IonCol,
        IonCard,
        IonCardHeader,
        IonItem,
        IonLabel,
        IonSpinner,
    ]
})
export class OfertaListPage {
  private router = inject(Router);
  private turmaService = inject(TurmaService);
  private userService = inject(UserService);

  turmas = signal<Turma[]>([]);
  erro = signal('');
  carregando = signal(true);

  // roda toda vez que a aba aparece (o Ionic guarda a pagina e o ngOnInit so rodava na primeira vez)
  async ionViewWillEnter() {
    const loggedIn = await this.userService.isLoggedIn();

    if (!loggedIn) {
      this.carregando.set(false);
      await this.router.navigateByUrl('/login');
      return;
    }

    this.erro.set('');

    try {
      this.turmas.set(await this.turmaService.getTurmas());
    } catch {
      this.erro.set('Não foi possível carregar a lista de ofertas.');
    } finally {
      this.carregando.set(false);
    }
  }
}
