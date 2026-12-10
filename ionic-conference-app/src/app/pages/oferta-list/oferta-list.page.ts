import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  IonButtons,
  IonCard,
  IonCardHeader,
  IonCheckbox,
  IonCol,
  IonContent,
  IonGrid,
  IonHeader,
  IonItem,
  IonLabel,
  IonMenuButton,
  IonRow,
  IonSearchbar,
  IonSelect,
  IonSelectOption,
  IonSpinner,
  IonTitle,
  IonToolbar,
  ModalController,
  ToastController,
} from '@ionic/angular';
import { FaseMatricula } from '../../interfaces/faseMatricula';
import { Matricula } from '../../interfaces/matricula';
import { Turma } from '../../interfaces/turma';
import { Unidade } from '../../interfaces/unidade';
import { FaseMatriculaService } from '../../providers/faseMatricula.service';
import { MatriculaService } from '../../providers/matricula.service';
import { TurmaService } from '../../providers/turma.service';
import { UserService } from '../../providers/user.service';
import { TurmaDetailPage } from '../turma-detail/turma-detail.page';

// busca sem diferenciar maiúsculas nem acentos ("matematica" acha "MATEMÁTICA")
function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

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
        IonSearchbar,
        IonSelect,
        IonSelectOption,
        IonCheckbox,
    ],
    providers: [ModalController, ToastController]
})
export class OfertaListPage {
  private router = inject(Router);
  private turmaService = inject(TurmaService);
  private matriculaService = inject(MatriculaService);
  private faseService = inject(FaseMatriculaService);
  private userService = inject(UserService);
  private modalCtrl = inject(ModalController);
  private toastCtrl = inject(ToastController);

  turmas = signal<Turma[]>([]);
  matriculas = signal<Matricula[]>([]);
  fase = signal<FaseMatricula | null>(null);
  logado = signal(false);
  busca = signal('');
  unidades = signal<Unidade[]>([]);
  unidade = signal('');
  soComVagas = signal(true);
  erro = signal('');
  carregando = signal(true);

  turmasFiltradas = computed(() => {
    const termo = normalizar(this.busca().trim());

    return this.turmas().filter(turma => {
      if (this.soComVagas() && (turma.vagasDisponiveis ?? 0) <= 0) {
        return false;
      }
      if (this.unidade() && turma.disciplina.unidade?.codigo !== this.unidade()) {
        return false;
      }

      return !termo || [turma.codigo, turma.disciplina.codigo, turma.disciplina.nome]
        .some(campo => normalizar(campo).includes(termo));
    });
  });

  // roda toda vez que a aba aparece (o Ionic guarda a pagina e o ngOnInit so rodava na primeira vez)
  // a oferta é aberta: sem login a lista aparece, só o pedido de matrícula pede login
  async ionViewWillEnter() {
    const [matricula, loggedIn] = await Promise.all([
      this.userService.getUsername(),
      this.userService.isLoggedIn(),
    ]);
    this.logado.set(loggedIn && !!matricula);

    this.erro.set('');

    try {
      const [turmas, fase, unidades] = await Promise.all([
        this.turmaService.getTurmas(),
        this.faseService.getFaseAtual(),
        this.turmaService.listarUnidades(),
      ]);
      this.turmas.set(turmas);
      this.unidades.set(unidades);
      this.fase.set(fase);

      const composicoes = this.logado() ? await this.matriculaService.getComposicoes(matricula, fase) : null;
      this.matriculas.set(composicoes ? [...composicoes.matriculas, ...composicoes.proposta, ...composicoes.pedidos] : []);
    } catch {
      this.erro.set('Não foi possível carregar a lista de ofertas.');
    } finally {
      this.carregando.set(false);
    }
  }

  horario(turma: Turma): string {
    return this.turmaService.descreverHorario(turma.horario);
  }

  professores(turma: Turma): string {
    return (turma.professor ?? []).map(professor => professor.nome).join(', ');
  }

  async abrirTurma(turma: Turma) {
    const fase = this.fase();
    const modal = await this.modalCtrl.create({
      component: TurmaDetailPage,
      componentProps: {
        turma,
        prioridades: this.matriculaService.prioridadesLivres(this.matriculas()),
        logado: this.logado(),
        podeAgir: !!fase && this.faseService.alunoPodeAgir(fase) && !this.matriculaService.getConfirmacao(fase),
        naLista: this.matriculas().some(item => item.turma?.codigo === turma.codigo),
      },
    });
    await modal.present();

    const { data } = await modal.onWillDismiss();
    if (!data) {
      return;
    }

    if (data.entrar) {
      await this.router.navigateByUrl('/login');
      return;
    }

    const matriculaAluno = await this.userService.getUsername();

    try {
      if (!fase) {
        return;
      }
      await this.matriculaService.incluirMatricula(matriculaAluno, fase, turma, data.prioridade);
    } catch (e) {
      await this.avisar((e as Error).message);
      return;
    }

    await this.avisar(`Pedido na turma ${turma.codigo} incluído na lista de matrículas.`);
    await this.router.navigateByUrl('/app/tabs/matricula-list');
  }

  private async avisar(mensagem: string) {
    const toast = await this.toastCtrl.create({ message: mensagem, duration: 3000, position: 'top' });
    await toast.present();
  }
}
