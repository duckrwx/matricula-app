import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, firstValueFrom, map, of, tap } from 'rxjs';
import { FaseMatricula } from '../interfaces/faseMatricula';
import { Matricula } from '../interfaces/matricula';
import { Matriculas } from '../interfaces/matriculas';
import { Turma } from '../interfaces/turma';
import { TurmaService } from './turma.service';

// status que ocupam a disciplina e o horário do aluno (CANCELADA, REJEITADA e INDEFERIDA liberam)
const STATUS_ATIVOS = ['SOLICITADA', 'PRE_MATRICULA', 'MATRICULADA'];

// escolha do aluno para cada pré-matrícula; só vira status (MATRICULADA ou REJEITADA) na confirmação
export type EscolhaPreMatricula = 'aceitar' | 'rejeitar';

// o que a tela de matrícula mostra em cada fase, vindo das composições do modelo
export interface ComposicoesDaFase {
  matriculas: Matricula[]; // comprovante (fases 4 a 7) ou pré-matrículas aceitas depois da confirmação (fase 2)
  proposta: Matricula[]; // pré-matrículas da proposta: só leitura na fase 1, aceitar ou rejeitar na fase 2
  pedidos: Matricula[]; // solicitação da fase (2 a 6)
  historico: Matricula[]; // resultado do processamento (fases 4 e 7)
}

@Injectable({
  providedIn: 'root',
})
export class MatriculaService {
  private http = inject(HttpClient);
  private turmaService = inject(TurmaService);
  // cada composição vem do seu JSON uma vez só; daí em diante as alterações ficam nessa cópia em memória
  private data = new Map<string, Matriculas>();
  private escolhas = new Map<string, EscolhaPreMatricula>();
  private confirmacoes = new Map<number, string>();

  load(arquivo: string): Observable<Matriculas> {
    const dados = this.data.get(arquivo);
    if (dados) {
      return of(dados);
    }

    return this.http
      .get<Matriculas & { matriculas?: Matriculas }>(`assets/data/${arquivo}`)
      .pipe(
        // a PropostaMatricula do modelo guarda a composição dentro de "matriculas"
        map(json => json.matriculas ?? json),
        tap(matriculas => this.data.set(arquivo, matriculas)),
      );
  }

  getProposta(matriculaAluno: string): Promise<Matriculas> {
    return this.getComposicao(matriculaAluno, 'PropostaMatricula.json');
  }

  getHistorico(matriculaAluno: string): Promise<Matriculas> {
    return this.getComposicao(matriculaAluno, 'HistoricoProcessamento.json');
  }

  getComprovante(matriculaAluno: string): Promise<Matriculas> {
    return this.getComposicao(matriculaAluno, 'ComprovanteMatricula.json');
  }

  // a solicitação do JSON é a da fase 2 (processada na 3); a da rematrícula (4, processada na 5)
  // e a da matrícula extraordinária (6) começam vazias
  async getSolicitacao(matriculaAluno: string, fase: number): Promise<Matriculas | null> {
    if (fase === 2 || fase === 3) {
      return this.getComposicao(matriculaAluno, 'SolicitacaoMatricula.json');
    }
    if (fase < 4 || fase > 6) {
      return null;
    }

    const chave = `SolicitacaoMatricula-fase-${fase === 6 ? 6 : 4}`;
    if (!this.data.has(chave)) {
      const comprovante = await this.getComprovante(matriculaAluno);
      this.data.set(chave, { periodoLetivo: comprovante.periodoLetivo, aluno: comprovante.aluno, matricula: [] });
    }

    return this.data.get(chave)!;
  }

  // composições de acordo com a fase do caso de negócio; nas fases 1, 3 e 5 quem trabalha é o SIGAA
  async getComposicoes(matriculaAluno: string, fase: FaseMatricula): Promise<ComposicoesDaFase> {
    const numero = fase.numero;
    const solicitacao = await this.getSolicitacao(matriculaAluno, numero);
    const composicoes: ComposicoesDaFase = {
      matriculas: [],
      proposta: [],
      pedidos: solicitacao ? [...solicitacao.matricula] : [],
      historico: [],
    };

    if (numero === 1 || numero === 2) {
      const proposta = (await this.getProposta(matriculaAluno)).matricula;
      composicoes.proposta = proposta.filter(item => item.status === 'PRE_MATRICULA');
      composicoes.matriculas = proposta.filter(item => item.status === 'MATRICULADA');
    } else if (numero >= 4) {
      composicoes.matriculas = [...(await this.getComprovante(matriculaAluno)).matricula];
    }

    if (numero === 4 || numero === 7) {
      composicoes.historico = [...(await this.getHistorico(matriculaAluno)).matricula];
    }

    return composicoes;
  }

  async getMatricula(matriculaAluno: string, fase: FaseMatricula, codigoTurma: string): Promise<Matricula> {
    const { matriculas, proposta, pedidos } = await this.getComposicoes(matriculaAluno, fase);
    const matricula = [...matriculas, ...proposta, ...pedidos].find(item => item.turma?.codigo === codigoTurma);

    if (!matricula) {
      return Promise.reject(new Error(`Matrícula na turma ${codigoTurma} não encontrada.`));
    }

    return matricula;
  }

  async alterarMatricula(matriculaAluno: string, fase: FaseMatricula, codigoTurma: string, alteracao: Partial<Matricula>): Promise<Matricula> {
    const matricula = await this.getMatricula(matriculaAluno, fase, codigoTurma);
    Object.assign(matricula, alteracao);

    return matricula;
  }

  // aceitar ou rejeitar a pré-matrícula é só uma escolha até a confirmação: dá para trocar antes de confirmar
  async escolherPreMatricula(matriculaAluno: string, fase: FaseMatricula, codigoTurma: string, escolha: EscolhaPreMatricula): Promise<void> {
    const { proposta } = await this.getComposicoes(matriculaAluno, fase);
    const matricula = proposta.find(item => item.turma?.codigo === codigoTurma);
    if (!matricula) {
      return Promise.reject(new Error(`Pré-matrícula na turma ${codigoTurma} não encontrada.`));
    }

    // voltar a aceitar não pode bater com um pedido feito depois de rejeitar
    if (escolha === 'aceitar' && this.escolhas.get(codigoTurma) === 'rejeitar') {
      const outras = (await this.ativas(matriculaAluno, fase)).filter(item => item !== matricula);
      const problema = await this.conflito(outras, await this.turmaService.getTurma(codigoTurma));
      if (problema) {
        return Promise.reject(new Error(problema));
      }
    }

    this.escolhas.set(codigoTurma, escolha);
  }

  getEscolha(codigoTurma: string): EscolhaPreMatricula | undefined {
    return this.escolhas.get(codigoTurma);
  }

  // pedido novo entra como SOLICITADA na solicitação da fase, com o mesmo resumo de turma das composições
  async incluirMatricula(matriculaAluno: string, fase: FaseMatricula, turma: Turma, prioridade: number): Promise<Matricula> {
    const solicitacao = await this.getSolicitacao(matriculaAluno, fase.numero);
    if (!solicitacao) {
      return Promise.reject(new Error('Nesta fase não é possível pedir matrícula.'));
    }

    const ativas = await this.ativas(matriculaAluno, fase);
    if (ativas.some(item => item.turma?.codigo === turma.codigo)) {
      return Promise.reject(new Error(`A turma ${turma.codigo} já está na lista de matrículas.`));
    }

    const problema = await this.conflito(ativas, turma);
    if (problema) {
      return Promise.reject(new Error(problema));
    }

    if (!this.prioridadesLivres(solicitacao.matricula).includes(prioridade)) {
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
    solicitacao.matricula.push(matricula);

    return matricula;
  }

  // só pedidos (SOLICITADA) podem ser excluídos; matrícula deferida é cancelada pelo alterarMatricula
  async excluirMatricula(matriculaAluno: string, fase: FaseMatricula, codigoTurma: string): Promise<void> {
    const solicitacao = await this.getSolicitacao(matriculaAluno, fase.numero);
    const matricula = solicitacao?.matricula.find(item => item.turma?.codigo === codigoTurma);

    if (!solicitacao || !matricula || matricula.status !== 'SOLICITADA') {
      return Promise.reject(new Error('Só é possível excluir um pedido (SOLICITADA).'));
    }

    solicitacao.matricula.splice(solicitacao.matricula.indexOf(matricula), 1);
  }

  // prioridades de 1 a 10 ainda livres entre os pedidos; codigoTurma devolve a do próprio pedido
  prioridadesLivres(matriculas: Matricula[], codigoTurma?: string): number[] {
    const usadas = matriculas
      .filter(item => item.status === 'SOLICITADA' && item.turma?.codigo !== codigoTurma)
      .map(item => item.prioridade);

    return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter(prioridade => !usadas.includes(prioridade));
  }

  // pré-matrículas que o aluno ainda não aceitou nem rejeitou
  preMatriculasPendentes(proposta: Matricula[]): Matricula[] {
    return proposta.filter(item => item.status === 'PRE_MATRICULA' && !this.escolhas.has(item.turma?.codigo ?? ''));
  }

  // confirmação final da fase (2 ou 4): as escolhas da pré-matrícula viram status, como na máquina de estados
  // (confirmar → MATRICULADA, rejeitar → REJEITADA), e a solicitação fica enviada; aqui entraria o envio ao backend
  // como no projeto da aula, não confirma com pré-matrícula pendente
  async confirmarMatriculas(matriculaAluno: string, fase: FaseMatricula): Promise<string> {
    const { proposta } = await this.getComposicoes(matriculaAluno, fase);
    const pendentes = this.preMatriculasPendentes(proposta);
    if (pendentes.length) {
      return Promise.reject(new Error(
        `Aceite ou rejeite as pré-matrículas antes de confirmar: ${pendentes.map(item => item.turma?.codigo).join(', ')}.`
      ));
    }

    const confirmacao = new Date().toISOString();
    for (const item of proposta) {
      const status = this.escolhas.get(item.turma?.codigo ?? '') === 'aceitar' ? 'MATRICULADA' : 'REJEITADA';
      Object.assign(item, { status, data: confirmacao });
    }
    this.confirmacoes.set(fase.numero, confirmacao);

    return confirmacao;
  }

  getConfirmacao(fase: FaseMatricula | null): string | null {
    return fase ? this.confirmacoes.get(fase.numero) ?? null : null;
  }

  private async getComposicao(matriculaAluno: string, arquivo: string): Promise<Matriculas> {
    const matriculas = await firstValueFrom(this.load(arquivo));

    if (matriculas.aluno.matricula !== matriculaAluno) {
      throw new Error(`Aluno ${matriculaAluno} não encontrado.`);
    }
    return matriculas;
  }

  // o que ocupa disciplina e horário do aluno na fase; a pré-matrícula que ele escolheu rejeitar já libera
  private async ativas(matriculaAluno: string, fase: FaseMatricula): Promise<Matricula[]> {
    const { matriculas, proposta, pedidos } = await this.getComposicoes(matriculaAluno, fase);

    return [...matriculas, ...proposta, ...pedidos].filter(item =>
      STATUS_ATIVOS.includes(item.status) &&
      !(item.status === 'PRE_MATRICULA' && this.escolhas.get(item.turma?.codigo ?? '') === 'rejeitar')
    );
  }

  // regras vindas do projeto feito em aula: uma turma por disciplina e nada de choque de horário
  private async conflito(ativas: Matricula[], turma: Turma): Promise<string | null> {
    const mesmaDisciplina = ativas.find(item => item.turma?.disciplina?.codigo === turma.disciplina.codigo);
    if (mesmaDisciplina) {
      return `Você já tem ${turma.disciplina.codigo} na lista (turma ${mesmaDisciplina.turma?.codigo}, ${mesmaDisciplina.status}).`;
    }

    const turmas = await this.turmaService.getTurmas();
    const horarioDe = (codigo?: string) => turmas.find(item => item.codigo === codigo)?.horario ?? [];
    const choque = ativas.find(item => this.turmaService.temChoqueDeHorario(horarioDe(item.turma?.codigo), turma.horario));
    if (choque) {
      return `Choque de horário com ${choque.turma?.disciplina?.codigo} (turma ${choque.turma?.codigo}, ` +
        `${this.turmaService.descreverHorario(horarioDe(choque.turma?.codigo))}).`;
    }

    return null;
  }
}
