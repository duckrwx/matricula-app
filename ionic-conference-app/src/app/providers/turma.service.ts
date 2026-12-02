import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, firstValueFrom, map, of, tap } from 'rxjs';
import { Turma, TurmaData } from '../interfaces/turma';

@Injectable({
  providedIn: 'root',
})
export class TurmaService {
  private http = inject(HttpClient);
  private data: Turma[] | null = null;

  load(): Observable<Turma[]> {
    if (this.data) {
      return of(this.data);
    }

    return this.http
      .get<TurmaData>('assets/data/Turmas.json')
      .pipe(
        map(data => data.turmas),
        tap(turmas => (this.data = turmas))
      );
  }

  async getTurmas(): Promise<Turma[]> {
    return firstValueFrom(this.load());
  }

  async getTurma(codigo: string): Promise<Turma> {
    const turmas = await firstValueFrom(this.load());
    const turma = turmas.find(item => item.codigo === codigo);

    if (!turma) {
      return Promise.reject(new Error(`Turma ${codigo} não encontrada.`));
    }

    return turma;
  }
}
