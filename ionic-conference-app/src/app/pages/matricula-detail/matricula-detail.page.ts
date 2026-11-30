import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonBackButton, IonButtons, IonContent, IonHeader, IonTitle, IonToolbar } from '@ionic/angular';

@Component({
  selector: 'app-matricula-detail',
  templateUrl: './matricula-detail.page.html',
  styleUrls: ['./matricula-detail.page.scss'],
  imports: [IonContent, IonHeader, IonTitle, IonToolbar, IonButtons, IonBackButton, CommonModule, FormsModule]
})
export class MatriculaDetailPage implements OnInit {

  constructor() { }

  ngOnInit() {
  }

}
