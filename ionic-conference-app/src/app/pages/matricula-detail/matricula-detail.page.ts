import { Component, OnInit, inject, input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonItem,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToolbar,
  ModalController,
} from '@ionic/angular';
import { FaseMatricula } from '../../interfaces/faseMatricula';
import { Matricula } from '../../interfaces/matricula';
import { Turma } from '../../interfaces/turma';
import { TurmaService } from '../../providers/turma.service';

@Component({
  selector: 'app-matricula-detail',
  templateUrl: './matricula-detail.page.html',
  styleUrls: ['./matricula-detail.page.scss'],
  imports: [
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    IonButtons,
    IonButton,
    IonItem,
    IonSelect,
    IonSelectOption,
    CommonModule,
    FormsModule,
  ],
  providers: [ModalController]
})
export class MatriculaDetailPage implements OnInit {
  private modalCtrl = inject(ModalController);
  private turmaService = inject(TurmaService);

  matricula = input<Matricula>();
  fase = input<FaseMatricula | null>(null);
  podeAgir = input(false);
  escolha = input<string | undefined>();
  prioridades = input<number[]>([]);

  turma = signal<Turma | null>(null);
  prioridade = signal(0);
  erro = signal('');

  constructor() { }

  async ngOnInit() {
    this.prioridade.set(this.matricula()?.prioridade ?? 0);

    const codigo = this.matricula()?.turma?.codigo;
    if (!codigo) {
      return;
    }

    try {
      this.turma.set(await this.turmaService.getTurma(codigo));
    } catch {
      this.erro.set('Não foi possível carregar os horários da turma.');
    }
  }

  professores(): string {
    return (this.turma()?.professor ?? []).map(professor => professor.nome).join(', ');
  }

  // fecha o popup devolvendo a ação (aceitar, rejeitar, cancelar, excluir ou prioridade) para a lista alterar a cópia;
  // aceitar e rejeitar ficam só como escolha até a confirmação da matrícula
  dismiss(acao?: string) {
    this.modalCtrl.dismiss(acao ? { acao, prioridade: this.prioridade() } : undefined);
  }

}
