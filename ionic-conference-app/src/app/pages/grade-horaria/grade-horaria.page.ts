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
      const [dados, fase, turmas] = await Promise.all([
        this.matriculaService.getMatriculas(matricula),
        this.faseService.getFaseAtual(),
        this.turmaService.getTurmas(),
      ]);
      this.periodo.set(dados.periodoLetivo);
      this.matriculas.set([...dados.matricula]);
      this.fase.set(fase);
      this.turmas.set(turmas);
    } catch {
      this.erro.set('Não foi possível carregar a grade horária do aluno.');
    } finally {
      this.carregando.set(false);
    }
  }

  // linhas = faixas de horário, colunas = dias; mostra matrículas, pré-matrículas e pedidos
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
