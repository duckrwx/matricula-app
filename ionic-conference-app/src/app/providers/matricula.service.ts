import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, firstValueFrom, of, tap } from 'rxjs';
import { Matricula } from '../interfaces/matricula';
import { Matriculas } from '../interfaces/matriculas';

@Injectable({
  providedIn: 'root',
})
export class MatriculaService {
  private http = inject(HttpClient);
  private data: Matriculas | null = null;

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
}
