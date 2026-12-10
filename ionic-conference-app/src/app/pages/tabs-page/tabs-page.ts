import { Component, inject, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import {
  IonIcon,
  IonLabel,
  IonTabBar,
  IonTabButton,
  IonTabs,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { calendar, list, school } from 'ionicons/icons';
import { UserService } from '../../providers/user.service';

@Component({
    templateUrl: 'tabs-page.html',
    styleUrls: ['./tabs-page.scss'],
    imports: [
        IonTabs,
        IonTabBar,
        IonTabButton,
        IonIcon,
        IonLabel,
        RouterModule,
    ]
})
export class TabsPage {
  private userService = inject(UserService);

  logado = signal(false);

  constructor() {
    addIcons({ list, school, calendar });
  }

  // login e logout sempre passam pelas telas fora das abas, então basta conferir quando as abas aparecem
  async ionViewWillEnter() {
    this.logado.set(await this.userService.isLoggedIn());
  }
}
