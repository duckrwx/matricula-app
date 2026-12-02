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
  ModalController,
} from '@ionic/angular';
import { Matricula } from '../../interfaces/matricula';
import { MatriculaService } from '../../providers/matricula.service';
import { UserService } from '../../providers/user.service';
import { MatriculaDetailPage } from '../matricula-detail/matricula-detail.page';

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
    ],
    providers: [ModalController]
})
export class MatriculaListPage {
  private router = inject(Router);
  private matriculaService = inject(MatriculaService);
  private userService = inject(UserService);
  private modalCtrl = inject(ModalController);

  matriculas =signal<Matricula[]>([]);
  erro = signal('');
  carregando = signal(true);

  // roda toda vez que a aba aparece (o Ionic guarda a pagina e o ngOnInit so rodava na primeira vez)
  async ionViewWillEnter() {
    const [matricula, loggedIn] = await Promise.all([
      this.userService.getUsername(),
      this.userService.isLoggedIn(),
    ]);

    if (!loggedIn || !matricula) {
      this.carregando.set(false);
      await this.router.navigateByUrl('/login');
      return;
    }

    this.erro.set('');

    try {
      const dados = await this.matriculaService.getMatriculas(matricula);
      this.matriculas.set(dados.matricula);
    } catch {
      this.erro.set('Não foi possível carregar as matrículas do aluno.');
    } finally {
      this.carregando.set(false);
    }
  }

  async abrirMatricula(matricula: Matricula) {
    const modal = await this.modalCtrl.create({
      component: MatriculaDetailPage,
      componentProps: { matricula },
    });
    await modal.present();

    const { data } = await modal.onWillDismiss();
    if (data) {
      const matriculaAluno = await this.userService.getUsername();
      const status = data === 'matricular' ? 'MATRICULADA' : 'REJEITADA';
      await this.matriculaService.alterarMatricula(matriculaAluno, matricula.turma?.codigo ?? '', { status });
      this.matriculas.set([...this.matriculas()]);
    }
  }
}
