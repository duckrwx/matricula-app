import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, firstValueFrom, of, tap } from 'rxjs';
import { Matricula } from '../interfaces/matricula';
import { Matriculas } from '../interfaces/matriculas';
import { Turma } from '../interfaces/turma';

@Injectable({
  providedIn: 'root',
})
export class MatriculaService {
  private http = inject(HttpClient);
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

  // confirmação final da fase: aqui entraria o envio ao backend; no protótipo só guarda a data em memória
  async confirmarMatriculas(matriculaAluno: string): Promise<string> {
    await this.getMatriculas(matriculaAluno);
    this.confirmacao = new Date().toISOString();

    return this.confirmacao;
  }

  getConfirmacao(): string | null {
    return this.confirmacao;
  }
}
