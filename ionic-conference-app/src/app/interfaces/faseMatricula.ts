export interface FaseMatricula {
  numero: number;
  nome: string;
}

export interface FaseMatriculaData {
  faseAtual: number;
  fases: FaseMatricula[];
}
