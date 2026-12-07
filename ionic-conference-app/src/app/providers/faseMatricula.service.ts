import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, firstValueFrom, of, tap } from 'rxjs';
import { FaseMatricula, FaseMatriculaData } from '../interfaces/faseMatricula';

@Injectable({
  providedIn: 'root',
})
export class FaseMatriculaService {
  private http = inject(HttpClient);
  private data: FaseMatriculaData | null = null;

  load(): Observable<FaseMatriculaData> {
    if (this.data) {
      return of(this.data);
    }

    return this.http
      .get<FaseMatriculaData>('assets/data/faseMatricula.json')
      .pipe(tap(data => (this.data = data)));
  }

  async getFaseAtual(): Promise<FaseMatricula> {
    const data = await firstValueFrom(this.load());
    const fase = data.fases.find(item => item.numero === data.faseAtual);

    if (!fase) {
      return Promise.reject(new Error(`Fase ${data.faseAtual} não encontrada.`));
    }

    return fase;
  }

  // o aluno só age nas fases 2, 4 e 6; as fases 1, 3 e 5 são processadas pelo SIGAA e a 7 é só comprovação
  alunoPodeAgir(fase: FaseMatricula): boolean {
    return [2, 4, 6].includes(fase.numero);
  }
}
