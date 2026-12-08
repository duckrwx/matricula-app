import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, firstValueFrom, map, of, tap } from 'rxjs';
import { Horario, Turma, TurmaData } from '../interfaces/turma';
import { Unidade } from '../interfaces/unidade';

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

  // unidades que têm turma ofertada, para o filtro da lista de ofertas
  async listarUnidades(): Promise<Unidade[]> {
    const turmas = await firstValueFrom(this.load());
    const porCodigo = new Map<string, Unidade>();
    for (const turma of turmas) {
      const unidade = turma.disciplina.unidade;
      if (unidade?.codigo && !porCodigo.has(unidade.codigo)) {
        porCodigo.set(unidade.codigo, unidade);
      }
    }
    return [...porCodigo.values()].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
  }

  // choque = algum par de aulas no mesmo dia com intervalos sobrepostos ("HH:MM" compara como texto)
  temChoqueDeHorario(a: Horario[] = [], b: Horario[] = []): boolean {
    return a.some(x => b.some(y =>
      this.diaCurto(x.dia) === this.diaCurto(y.dia) && x.horaInicio < y.horaFim && y.horaInicio < x.horaFim
    ));
  }

  // "Ter/Qui 10:00–11:50"; faixas de horário diferentes saem separadas por " · "
  descreverHorario(horario: Horario[] = []): string {
    const diasPorFaixa = new Map<string, string[]>();
    for (const item of horario) {
      const faixa = `${item.horaInicio}–${item.horaFim}`;
      diasPorFaixa.set(faixa, [...(diasPorFaixa.get(faixa) ?? []), this.diaCurto(item.dia)]);
    }

    return [...diasPorFaixa].map(([faixa, dias]) => `${dias.join('/')} ${faixa}`).join(' · ');
  }

  // "terça-feira" → "Ter"
  diaCurto(dia: string): string {
    const dias: Record<string, string> = {
      seg: 'Seg', ter: 'Ter', qua: 'Qua', qui: 'Qui', sex: 'Sex', sab: 'Sáb', 'sáb': 'Sáb', dom: 'Dom',
    };

    return dias[dia.slice(0, 3).toLowerCase()] ?? dia;
  }
}
