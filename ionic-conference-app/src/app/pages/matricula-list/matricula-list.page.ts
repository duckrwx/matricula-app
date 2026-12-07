import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  AlertController,
  IonButton,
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
  ToastController,
} from '@ionic/angular';
import { FaseMatricula } from '../../interfaces/faseMatricula';
import { Matricula } from '../../interfaces/matricula';
import { PeriodoLetivo } from '../../interfaces/periodoLetivo';
import { Turma } from '../../interfaces/turma';
import { FaseMatriculaService } from '../../providers/faseMatricula.service';
import { MatriculaService } from '../../providers/matricula.service';
import { TurmaService } from '../../providers/turma.service';
import { UserService } from '../../providers/user.service';
import { MatriculaDetailPage } from '../matricula-detail/matricula-detail.page';

// textos do caso de negócio (R1 a R4) para cada motivo de indeferimento
const MOTIVOS: Record<string, string> = {
  NAO_ELEGIVEL: 'Aluno não pode se matricular nesta disciplina',
  CREDITOS_EXCEDIDOS: 'Aluno excede a quantidade máxima de créditos em um período',
  JA_MATRICULADO: 'Aluno já matriculado nesta disciplina no período',
  CONFLITO_HORARIO: 'Turma com conflito de horário',
  SEM_VAGAS: 'Não há vagas disponíveis para esta turma',
};

// novo status para cada ação do popup (máquina de estados de Matricula::status)
const NOVO_STATUS: Record<string, string> = {
  aceitar: 'MATRICULADA',
  rejeitar: 'REJEITADA',
  cancelar: 'CANCELADA',
};

interface ItemGrade {
  codigo: string;
  pedido: boolean;
}

@Component({
    selector: 'app-matricula-list',
    templateUrl: './matricula-list.page.html',
    styleUrls: ['./matricula-list.page.scss'],
    imports: [
        IonHeader,
        IonToolbar,
        IonButtons,
        IonButton,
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
    providers: [ModalController, AlertController, ToastController]
})
export class MatriculaListPage {
  private router = inject(Router);
  private matriculaService = inject(MatriculaService);
  private faseService = inject(FaseMatriculaService);
  private turmaService = inject(TurmaService);
  private userService = inject(UserService);
  private modalCtrl = inject(ModalController);
  private alertCtrl = inject(AlertController);
  private toastCtrl = inject(ToastController);

  matriculas =signal<Matricula[]>([]);
  turmas = signal<Turma[]>([]);
  fase = signal<FaseMatricula | null>(null);
  periodo = signal<PeriodoLetivo | null>(null);
  confirmacao = signal<string | null>(null);
  verGrade = signal(false);
  erro = signal('');
  carregando = signal(true);

  periodoTexto = computed(() => {
    const periodo = this.periodo();
    return periodo ? `${periodo.ano}.${periodo.periodo}` : '';
  });
  // ações só nas fases do aluno (2, 4 e 6) e enquanto a fase não foi confirmada
  podeAgir = computed(() => {
    const fase = this.fase();
    return !!fase && this.faseService.alunoPodeAgir(fase) && !this.confirmacao();
  });
  // a fase 6 processa cada pedido na hora, então só matrícula (2) e rematrícula (4) têm confirmação final
  textoConfirmar = computed(() => {
    const numero = this.fase()?.numero;
    return numero === 2 ? 'Confirmar matrícula' : numero === 4 ? 'Confirmar rematrícula' : '';
  });
  grade = computed(() => this.montarGrade());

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
      const [dados, fase, turmas] = await Promise.all([
        this.matriculaService.getMatriculas(matricula),
        this.faseService.getFaseAtual(),
        this.turmaService.getTurmas(),
      ]);
      this.periodo.set(dados.periodoLetivo);
      this.matriculas.set([...dados.matricula]);
      this.fase.set(fase);
      this.turmas.set(turmas);
      this.confirmacao.set(this.matriculaService.getConfirmacao());
    } catch {
      this.erro.set('Não foi possível carregar as matrículas do aluno.');
    } finally {
      this.carregando.set(false);
    }
  }

  horario(matricula: Matricula): string {
    const turma = this.turmas().find(item => item.codigo === matricula.turma?.codigo);
    return this.turmaService.descreverHorario(turma?.horario);
  }

  motivo(matricula: Matricula): string {
    const codigo = matricula.motivoIndeferimento ?? '';
    return MOTIVOS[codigo] ?? codigo;
  }

  dataConfirmacao(): string {
    const data = this.confirmacao();
    return data ? new Date(data).toLocaleString('pt-BR') : '';
  }

  async abrirMatricula(matricula: Matricula) {
    const modal = await this.modalCtrl.create({
      component: MatriculaDetailPage,
      componentProps: {
        matricula,
        fase: this.fase(),
        podeAgir: this.podeAgir(),
        prioridades: this.matriculaService.prioridadesLivres(this.matriculas(), matricula.turma?.codigo),
      },
    });
    await modal.present();

    const { data } = await modal.onWillDismiss();
    if (!data) {
      return;
    }

    const matriculaAluno = await this.userService.getUsername();
    const codigoTurma = matricula.turma?.codigo ?? '';

    try {
      if (data.acao === 'excluir') {
        await this.matriculaService.excluirMatricula(matriculaAluno, codigoTurma);
      } else if (data.acao === 'prioridade') {
        await this.matriculaService.alterarMatricula(matriculaAluno, codigoTurma, { prioridade: data.prioridade });
      } else {
        await this.matriculaService.alterarMatricula(matriculaAluno, codigoTurma, { status: NOVO_STATUS[data.acao] });
      }
    } catch (e) {
      await this.avisar((e as Error).message);
    }

    // a lista é uma cópia: precisa de um array novo para redesenhar (app sem zone.js)
    const dados = await this.matriculaService.getMatriculas(matriculaAluno);
    this.matriculas.set([...dados.matricula]);
  }

  adicionarTurma() {
    this.router.navigateByUrl('/app/tabs/oferta-list');
  }

  async confirmar() {
    const alerta = await this.alertCtrl.create({
      header: this.textoConfirmar(),
      message: 'Depois de confirmar, as escolhas desta fase não podem mais ser alteradas.',
      buttons: [
        { text: 'Voltar', role: 'cancel' },
        { text: 'Confirmar', role: 'confirm' },
      ],
    });
    await alerta.present();

    const { role } = await alerta.onDidDismiss();
    if (role !== 'confirm') {
      return;
    }

    const matriculaAluno = await this.userService.getUsername();
    this.confirmacao.set(await this.matriculaService.confirmarMatriculas(matriculaAluno));
  }

  private async avisar(mensagem: string) {
    const toast = await this.toastCtrl.create({ message: mensagem, duration: 3000, position: 'top' });
    await toast.present();
  }

  // grade horária: linhas = faixas de horário, colunas = dias; mostra matrículas, pré-matrículas e pedidos
  private montarGrade() {
    const dias = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex'];
    const celulas: { dia: string; faixa: string; item: ItemGrade }[] = [];

    for (const matricula of this.matriculas()) {
      if (!['MATRICULADA', 'PRE_MATRICULA', 'SOLICITADA'].includes(matricula.status)) {
        continue;
      }

      const turma = this.turmas().find(item => item.codigo === matricula.turma?.codigo);
      for (const horario of turma?.horario ?? []) {
        celulas.push({
          dia: this.turmaService.diaCurto(horario.dia),
          faixa: `${horario.horaInicio}–${horario.horaFim}`,
          item: { codigo: matricula.turma?.disciplina?.codigo ?? '', pedido: matricula.status !== 'MATRICULADA' },
        });
      }
    }

    if (celulas.some(celula => celula.dia === 'Sáb')) {
      dias.push('Sáb');
    }

    const faixas = [...new Set(celulas.map(celula => celula.faixa))].sort();

    return {
      dias,
      linhas: faixas.map(faixa => ({
        faixa,
        celulas: dias.map(dia =>
          celulas.filter(celula => celula.faixa === faixa && celula.dia === dia).map(celula => celula.item)
        ),
      })),
    };
  }
}
