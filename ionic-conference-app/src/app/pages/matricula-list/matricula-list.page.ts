import { Component, OnInit, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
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
import { Matricula } from '../../interfaces/matricula';
import { MatriculaService } from '../../providers/matricula.service';
import { UserService } from '../../providers/user.service';

@Component({
    selector: 'app-matricula-list',
    templateUrl: './matricula-list.page.html',
    styleUrls: ['./matricula-list.page.scss'],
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
        RouterLink,
    ]
})
export class MatriculaListPage implements OnInit {
  private router = inject(Router);
  private matriculaService = inject(MatriculaService);
  private userService = inject(UserService);

  matriculas =signal<Matricula[]>([]);
  erro = signal('');
  carregando = signal(true);

  async ngOnInit() {
    const [matricula, loggedIn] = await Promise.all([
      this.userService.getUsername(),
      this.userService.isLoggedIn(),
    ]);

    if (!loggedIn || !matricula) {
      this.carregando.set(false);
      await this.router.navigateByUrl('/login');
      return;
    }

    try {
      const dados = await this.matriculaService.getMatriculas(matricula);
      this.matriculas.set(dados.matricula);
    } catch {
      this.erro.set('Não foi possível carregar as matrículas do aluno.');
    } finally {
      this.carregando.set(false);
    }
  }
}
