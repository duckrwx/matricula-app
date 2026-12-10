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
import { ComposicoesDaFase, MatriculaService } from '../../providers/matricula.service';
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

// seções da tela, na ordem em que aparecem; o resultado do processamento é só para leitura
const SECOES: { chave: keyof ComposicoesDaFase; titulo: string; clicavel: boolean }[] = [
  { chave: 'matriculas', titulo: 'Matrículas', clicavel: true },
  { chave: 'proposta', titulo: 'Pré-matrícula', clicavel: true },
  { chave: 'pedidos', titulo: 'Pedidos', clicavel: true },
  { chave: 'historico', titulo: 'Resultado do processamento', clicavel: false },
];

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

  composicoes = signal<ComposicoesDaFase>({ matriculas: [], proposta: [], pedidos: [], historico: [] });
  turmas = signal<Turma[]>([]);
  fase = signal<FaseMatricula | null>(null);
  periodo = signal<PeriodoLetivo | null>(null);
  confirmacao = signal<string | null>(null);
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
  // composições da fase, cada uma na sua seção (seção vazia não aparece)
  secoes = computed(() => {
    const composicoes = this.composicoes();
    return SECOES.map(secao => ({ ...secao, itens: composicoes[secao.chave] })).filter(secao => secao.itens.length);
  });
  // com pré-matrícula sem escolha a confirmação fica travada (regra do projeto da aula)
  pendentes = computed(() => this.matriculaService.preMatriculasPendentes(this.composicoes().proposta));

  // a fase 6 processa cada pedido na hora, então só matrícula (2) e rematrícula (4) têm confirmação final
  textoConfirmar = computed(() => {
    const numero = this.fase()?.numero;
    return numero === 2 ? 'Confirmar matrícula' : numero === 4 ? 'Confirmar rematrícula' : '';
  });

  // fases do SIGAA (1, 3 e 5): o aluno só acompanha
  aviso = computed(() => {
    const numero = this.fase()?.numero;
    if (numero === 1) {
      return 'Esta é a proposta de matrícula do SIGAA. Na fase 2 você aceita ou rejeita cada turma.';
    }
    return numero === 3 || numero === 5 ? 'O SIGAA está processando a sua solicitação.' : '';
  });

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
      const [fase, turmas, proposta] = await Promise.all([
        this.faseService.getFaseAtual(),
        this.turmaService.getTurmas(),
        this.matriculaService.getProposta(matricula),
      ]);
      this.periodo.set(proposta.periodoLetivo);
      this.fase.set(fase);
      this.turmas.set(turmas);
      this.composicoes.set(await this.matriculaService.getComposicoes(matricula, fase));
      this.confirmacao.set(this.matriculaService.getConfirmacao(fase));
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

  escolha(matricula: Matricula): string {
    const escolha = this.matriculaService.getEscolha(matricula.turma?.codigo ?? '');
    return escolha === 'aceitar' ? 'você aceitou' : escolha === 'rejeitar' ? 'você rejeitou' : 'aceite ou rejeite';
  }

  dataConfirmacao(): string {
    const data = this.confirmacao();
    return data ? new Date(data).toLocaleString('pt-BR') : '';
  }

  async abrirMatricula(matricula: Matricula) {
    const codigoTurma = matricula.turma?.codigo ?? '';
    const modal = await this.modalCtrl.create({
      component: MatriculaDetailPage,
      componentProps: {
        matricula,
        fase: this.fase(),
        podeAgir: this.podeAgir(),
        escolha: this.matriculaService.getEscolha(codigoTurma),
        prioridades: this.matriculaService.prioridadesLivres(this.composicoes().pedidos, codigoTurma),
      },
    });
    await modal.present();

    const { data } = await modal.onWillDismiss();
    const fase = this.fase();
    if (!data || !fase) {
      return;
    }

    const matriculaAluno = await this.userService.getUsername();

    try {
      if (data.acao === 'aceitar' || data.acao === 'rejeitar') {
        await this.matriculaService.escolherPreMatricula(matriculaAluno, fase, codigoTurma, data.acao);
      } else if (data.acao === 'excluir') {
        await this.matriculaService.excluirMatricula(matriculaAluno, fase, codigoTurma);
      } else if (data.acao === 'prioridade') {
        await this.matriculaService.alterarMatricula(matriculaAluno, fase, codigoTurma, { prioridade: data.prioridade });
      } else if (data.acao === 'cancelar') {
        await this.matriculaService.alterarMatricula(matriculaAluno, fase, codigoTurma, { status: 'CANCELADA' });
      }
    } catch (e) {
      await this.avisar((e as Error).message);
    }

    // as listas são cópias: precisa de objetos novos para redesenhar (app sem zone.js)
    this.composicoes.set(await this.matriculaService.getComposicoes(matriculaAluno, fase));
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

    const fase = this.fase();
    if (!fase) {
      return;
    }

    const matriculaAluno = await this.userService.getUsername();
    try {
      this.confirmacao.set(await this.matriculaService.confirmarMatriculas(matriculaAluno, fase));
      this.composicoes.set(await this.matriculaService.getComposicoes(matriculaAluno, fase));
    } catch (e) {
      await this.avisar((e as Error).message);
    }
  }

  private async avisar(mensagem: string) {
    const toast = await this.toastCtrl.create({ message: mensagem, duration: 3000, position: 'top' });
    await toast.present();
  }
}
