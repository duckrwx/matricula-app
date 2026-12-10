import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  IonButtons,
  IonContent,
  IonHeader,
  IonMenuButton,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { FaseMatricula } from '../../interfaces/faseMatricula';
import { Matricula } from '../../interfaces/matricula';
import { PeriodoLetivo } from '../../interfaces/periodoLetivo';
import { Turma } from '../../interfaces/turma';
import { FaseMatriculaService } from '../../providers/faseMatricula.service';
import { MatriculaService } from '../../providers/matricula.service';
import { TurmaService } from '../../providers/turma.service';
import { UserService } from '../../providers/user.service';

interface ItemGrade {
  codigo: string;
  pedido: boolean;
}

// horários de aula da UnB, como na tabela de horários do SIGAA (manhã M1–M5, tarde T1–T6, noite N1–N4)
const HORARIOS_UNB = [
  ['08:00', '08:55'], ['08:55', '09:50'], ['10:00', '10:55'], ['10:55', '11:50'], ['12:00', '12:55'],
  ['12:55', '13:50'], ['14:00', '14:55'], ['14:55', '15:50'], ['16:00', '16:55'], ['16:55', '17:50'], ['18:00', '18:55'],
  ['19:00', '19:50'], ['19:50', '20:40'], ['20:50', '21:40'], ['21:40', '22:30'],
];

@Component({
  selector: 'app-grade-horaria',
  templateUrl: './grade-horaria.page.html',
  styleUrls: ['./grade-horaria.page.scss'],
  imports: [
    IonHeader,
    IonToolbar,
    IonButtons,
    IonMenuButton,
    IonTitle,
    IonContent,
    IonSpinner,
  ]
})
export class GradeHorariaPage {
  private router = inject(Router);
  private matriculaService = inject(MatriculaService);
  private faseService = inject(FaseMatriculaService);
  private turmaService = inject(TurmaService);
  private userService = inject(UserService);

  matriculas = signal<Matricula[]>([]);
  turmas = signal<Turma[]>([]);
  fase = signal<FaseMatricula | null>(null);
  periodo = signal<PeriodoLetivo | null>(null);
  erro = signal('');
  carregando = signal(true);

  periodoTexto = computed(() => {
    const periodo = this.periodo();
    return periodo ? `${periodo.ano}.${periodo.periodo}` : '';
  });
  grade = computed(() => this.montarGrade());

  // roda toda vez que a aba aparece, então a grade acompanha o que mudou na lista de matrículas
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
      const composicoes = await this.matriculaService.getComposicoes(matricula, fase);
      this.periodo.set(proposta.periodoLetivo);
      this.matriculas.set([...composicoes.matriculas, ...composicoes.proposta, ...composicoes.pedidos]);
      this.fase.set(fase);
      this.turmas.set(turmas);
    } catch {
      this.erro.set('Não foi possível carregar a grade horária do aluno.');
    } finally {
      this.carregando.set(false);
    }
  }

  // "ENE0276" → "ENE" e "0276": em tela estreita o bloco quebra entre as letras e os números em vez de sair da tela
  letras(codigo: string): string {
    return codigo.replace(/\d.*$/, '');
  }

  numeros(codigo: string): string {
    return codigo.slice(this.letras(codigo).length);
  }

  // linhas = horários da UnB (manhã e tarde sempre; noite só até a última aula), colunas = dias;
  // cada turma ocupa todos os horários que o bloco dela cobre e a grade mostra matrículas, pré-matrículas e pedidos
  private montarGrade() {
    const dias = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
    const celulas: { dia: string; inicio: string; fim: string; item: ItemGrade }[] = [];

    for (const matricula of this.matriculas()) {
      if (!['MATRICULADA', 'PRE_MATRICULA', 'SOLICITADA'].includes(matricula.status)) {
        continue;
      }
      // pré-matrícula que o aluno escolheu rejeitar já sai da grade
      if (matricula.status === 'PRE_MATRICULA' && this.matriculaService.getEscolha(matricula.turma?.codigo ?? '') === 'rejeitar') {
        continue;
      }

      const turma = this.turmas().find(item => item.codigo === matricula.turma?.codigo);
      for (const horario of turma?.horario ?? []) {
        celulas.push({
          dia: this.turmaService.diaCurto(horario.dia),
          inicio: horario.horaInicio,
          fim: horario.horaFim,
          item: { codigo: matricula.turma?.disciplina?.codigo ?? '', pedido: matricula.status !== 'MATRICULADA' },
        });
      }
    }

    if (!celulas.length) {
      return { dias, linhas: [] };
    }

    const ultimoFim = celulas.reduce((maior, celula) => (celula.fim > maior ? celula.fim : maior), '');
    const horarios = HORARIOS_UNB.filter(([inicio]) => inicio < '19:00' || inicio < ultimoFim);

    return {
      dias,
      linhas: horarios.map(([inicio, fim]) => ({
        faixa: `${inicio}–${fim}`,
        celulas: dias.map(dia =>
          celulas
            .filter(celula => celula.dia === dia && celula.inicio < fim && inicio < celula.fim)
            .map(celula => celula.item)
        ),
      })),
    };
  }
}
