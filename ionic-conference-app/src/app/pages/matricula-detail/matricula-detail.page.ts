import { Component, OnInit, inject, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonButton, IonButtons, IonContent, IonHeader, IonTitle, IonToolbar, ModalController } from '@ionic/angular';
import { Matricula } from '../../interfaces/matricula';

@Component({
  selector: 'app-matricula-detail',
  templateUrl: './matricula-detail.page.html',
  styleUrls: ['./matricula-detail.page.scss'],
  imports: [IonContent, IonHeader, IonTitle, IonToolbar, IonButtons, IonButton, CommonModule, FormsModule],
  providers: [ModalController]
})
export class MatriculaDetailPage implements OnInit {
  private modalCtrl = inject(ModalController);

  matricula = input<Matricula>();

  constructor() { }

  ngOnInit() {
  }

  // fecha o popup devolvendo a escolha ('matricular' ou 'rejeitar') para a lista alterar a copia
  dismiss(escolha?: string) {
    this.modalCtrl.dismiss(escolha);
  }

}
