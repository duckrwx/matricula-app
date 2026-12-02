import { Component, OnInit, inject, input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonButton, IonButtons, IonContent, IonHeader, IonTitle, IonToolbar, ModalController } from '@ionic/angular';
import { Matricula } from '../../interfaces/matricula';
import { Turma } from '../../interfaces/turma';
import { TurmaService } from '../../providers/turma.service';

@Component({
  selector: 'app-matricula-detail',
  templateUrl: './matricula-detail.page.html',
  styleUrls: ['./matricula-detail.page.scss'],
  imports: [IonContent, IonHeader, IonTitle, IonToolbar, IonButtons, IonButton, CommonModule, FormsModule],
  providers: [ModalController]
})
export class MatriculaDetailPage implements OnInit {
  private modalCtrl = inject(ModalController);
  private turmaService = inject(TurmaService);

  matricula = input<Matricula>();
  turma = signal<Turma | null>(null);
  erro = signal('');

  constructor() { }

  async ngOnInit() {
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

  // fecha o popup devolvendo a escolha ('matricular' ou 'rejeitar') para a lista alterar a copia
  dismiss(escolha?: string) {
    this.modalCtrl.dismiss(escolha);
  }

}
