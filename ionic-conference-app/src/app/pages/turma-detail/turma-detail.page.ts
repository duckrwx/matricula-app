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
import { Turma } from '../../interfaces/turma';
import { TurmaService } from '../../providers/turma.service';

@Component({
  selector: 'app-turma-detail',
  templateUrl: './turma-detail.page.html',
  styleUrls: ['./turma-detail.page.scss'],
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
export class TurmaDetailPage implements OnInit {
  private modalCtrl = inject(ModalController);
  private turmaService = inject(TurmaService);

  turma = input<Turma>();
  prioridades = input<number[]>([]);
  logado = input(false);
  podeAgir = input(false);
  naLista = input(false);

  prioridade = signal(0);

  constructor() { }

  ngOnInit() {
    this.prioridade.set(this.prioridades()[0] ?? 0);
  }

  horario(): string {
    return this.turmaService.descreverHorario(this.turma()?.horario);
  }

  professores(): string {
    return (this.turma()?.professor ?? []).map(professor => professor.nome).join(', ');
  }

  // fecha o popup devolvendo a prioridade escolhida para a lista de ofertas incluir o pedido
  dismiss(incluir = false) {
    this.modalCtrl.dismiss(incluir ? { prioridade: this.prioridade() } : undefined);
  }

  // sem login: fecha o popup e a lista de ofertas leva para a tela de login
  entrar() {
    this.modalCtrl.dismiss({ entrar: true });
  }

}
