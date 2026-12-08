import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, firstValueFrom, of, tap } from 'rxjs';
import { Matricula } from '../interfaces/matricula';
import { Matriculas } from '../interfaces/matriculas';
import { Turma } from '../interfaces/turma';
import { TurmaService } from './turma.service';

// status que ocupam a disciplina e o horário do aluno (CANCELADA e REJEITADA liberam)
const STATUS_ATIVOS = ['SOLICITADA', 'PRE_MATRICULA', 'MATRICULADA'];

@Injectable({
  providedIn: 'root',
})
export class MatriculaService {
  private http = inject(HttpClient);
  private turmaService = inject(TurmaService);
  private data: Matriculas | null = null;
  private confirmacao: string | null = null;

  load(): Observable<Matriculas> {
    if (this.data) {
      return of(this.data);
    }

    return this.http
      .get<Matriculas>('assets/data/Matriculas.json') 
      .pipe(tap(matriculas => (this.data = matriculas)));
  }

  async getMatriculas(matriculaAluno: string): Promise<Matriculas> {
    const matriculas = await firstValueFrom(this.load());

    if (matriculas.aluno.matricula !== matriculaAluno) {
      throw new Error(`Aluno ${matriculaAluno} não encontrado.`);
    }
    return matriculas;
    }

  async getMatricula(matriculaAluno: string, codigoTurma: string): Promise<Matricula> {
    const matriculas = await this.getMatriculas(matriculaAluno);
    const matricula = matriculas.matricula.find(item => item.turma?.codigo === codigoTurma);

    if (!matricula) {
      return Promise.reject(new Error(`Matrícula na turma ${codigoTurma} não encontrada.`));
    }

    return matricula;
  }
  
  async alterarMatricula(matriculaAluno: string, codigoTurma: string, alteracao: Partial<Matricula>): Promise<Matricula> {
    const matricula = await this.getMatricula(matriculaAluno, codigoTurma);
    Object.assign(matricula, alteracao);

    return matricula;
  }

  // pedido novo entra como SOLICITADA, com o mesmo resumo de turma do Matriculas.json
  async incluirMatricula(matriculaAluno: string, turma: Turma, prioridade: number): Promise<Matricula> {
    const matriculas = await this.getMatriculas(matriculaAluno);

    if (matriculas.matricula.some(item => item.turma?.codigo === turma.codigo)) {
      return Promise.reject(new Error(`A turma ${turma.codigo} já está na lista de matrículas.`));
    }

    // regras vindas do projeto feito em aula: uma turma por disciplina e nada de choque de horário
    const ativas = matriculas.matricula.filter(item => STATUS_ATIVOS.includes(item.status));
    const mesmaDisciplina = ativas.find(item => item.turma?.disciplina?.codigo === turma.disciplina.codigo);
    if (mesmaDisciplina) {
      return Promise.reject(new Error(
        `Você já tem ${turma.disciplina.codigo} na lista (turma ${mesmaDisciplina.turma?.codigo}, ${mesmaDisciplina.status}).`
      ));
    }

    const turmas = await this.turmaService.getTurmas();
    const horarioDe = (codigo?: string) => turmas.find(item => item.codigo === codigo)?.horario ?? [];
    const choque = ativas.find(item => this.turmaService.temChoqueDeHorario(horarioDe(item.turma?.codigo), turma.horario));
    if (choque) {
      return Promise.reject(new Error(
        `Choque de horário com ${choque.turma?.disciplina?.codigo} (turma ${choque.turma?.codigo}, ` +
        `${this.turmaService.descreverHorario(horarioDe(choque.turma?.codigo))}).`
      ));
    }

    if (!this.prioridadesLivres(matriculas.matricula).includes(prioridade)) {
      return Promise.reject(new Error(`A prioridade ${prioridade} não está disponível.`));
    }

    const matricula: Matricula = {
      prioridade,
      status: 'SOLICITADA',
      data: new Date().toISOString(),
      motivoIndeferimento: null,
      turma: {
        codigo: turma.codigo,
        disciplina: { codigo: turma.disciplina.codigo, nome: turma.disciplina.nome },
      } as Turma,
    };
    matriculas.matricula.push(matricula);

    return matricula;
  }

  // só pedidos (SOLICITADA) podem ser excluídos; matrícula deferida é cancelada pelo alterarMatricula
  async excluirMatricula(matriculaAluno: string, codigoTurma: string): Promise<void> {
    const matriculas = await this.getMatriculas(matriculaAluno);
    const matricula = await this.getMatricula(matriculaAluno, codigoTurma);

    if (matricula.status !== 'SOLICITADA') {
      return Promise.reject(new Error('Só é possível excluir um pedido (SOLICITADA).'));
    }

    matriculas.matricula.splice(matriculas.matricula.indexOf(matricula), 1);
  }

  // prioridades de 1 a 10 ainda livres entre os pedidos; codigoTurma devolve a do próprio pedido
  prioridadesLivres(matriculas: Matricula[], codigoTurma?: string): number[] {
    const usadas = matriculas
      .filter(item => item.status === 'SOLICITADA' && item.turma?.codigo !== codigoTurma)
      .map(item => item.prioridade);

    return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter(prioridade => !usadas.includes(prioridade));
  }

  // pré-matrículas que o aluno ainda precisa aceitar ou rejeitar
  preMatriculasPendentes(matriculas: Matricula[]): Matricula[] {
    return matriculas.filter(item => item.status === 'PRE_MATRICULA');
  }

  // confirmação final da fase: aqui entraria o envio ao backend; no protótipo só guarda a data em memória
  // como no projeto da aula, não confirma com pré-matrícula pendente
  async confirmarMatriculas(matriculaAluno: string): Promise<string> {
    const matriculas = await this.getMatriculas(matriculaAluno);
    const pendentes = this.preMatriculasPendentes(matriculas.matricula);
    if (pendentes.length) {
      return Promise.reject(new Error(
        `Aceite ou rejeite as pré-matrículas antes de confirmar: ${pendentes.map(item => item.turma?.codigo).join(', ')}.`
      ));
    }
    this.confirmacao = new Date().toISOString();

    return this.confirmacao;
  }

  getConfirmacao(): string | null {
    return this.confirmacao;
  }
}
