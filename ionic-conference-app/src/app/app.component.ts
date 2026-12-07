import { Component, computed, inject, OnInit, signal, ViewEncapsulation } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { SwUpdate } from '@angular/service-worker';
import { addIcons } from 'ionicons';

import { SplashScreen } from '@capacitor/splash-screen';
import { StatusBar } from '@capacitor/status-bar';

import { Storage } from '@ionic/storage-angular';

import {
  IonApp,
  IonContent,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonMenu,
  IonMenuToggle,
  IonRouterOutlet,
  IonSplitPane,
  MenuController,
  Platform,
  ToastController,
} from '@ionic/angular';
import {
  calendarOutline,
  listOutline,
  logIn,
  logOut,
  person,
  schoolOutline,
} from 'ionicons/icons';
import { UserService } from './providers/user.service';

@Component({
    selector: 'app-root',
    templateUrl: './app.component.html',
    styleUrls: ['./app.component.scss'],
    imports: [
        RouterLink,
        RouterLinkActive,
        IonRouterOutlet,
        IonLabel,
        IonIcon,
        IonMenuToggle,
        IonList,
        IonListHeader,
        IonItem,
        IonContent,
        IonMenu,
        IonSplitPane,
        IonApp,
    ],
    providers: [MenuController, ToastController],
    encapsulation: ViewEncapsulation.None
})
export class AppComponent implements OnInit {
  private router = inject(Router);
  private storage = inject(Storage);
  private userService = inject(UserService);
  private swUpdate = inject(SwUpdate);
  private toastCtrl = inject(ToastController);
  private menu = inject(MenuController);
  private platform = inject(Platform);

  // publica: aparece mesmo sem login (a oferta é aberta; matrículas e grade são dados do aluno)
  appPages = [
    {
      title: 'Lista de Matrículas',
      url: '/app/tabs/matricula-list',
      icon: 'list',
      publica: false,
    },
    {
      title: 'Lista de Ofertas',
      url: '/app/tabs/oferta-list',
      icon: 'school',
      publica: true,
    },
    {
      title: 'Grade Horária',
      url: '/app/tabs/grade-horaria',
      icon: 'calendar',
      publica: false,
    },
  ];
  loggedIn = signal(false);
  paginas = computed(() => this.appPages.filter(p => p.publica || this.loggedIn()));

  constructor() {
    addIcons({
      calendarOutline,
      listOutline,
      schoolOutline,
      person,
      logOut,
      logIn,
    });
  }

  async ngOnInit() {
    this.initializeApp();
    await this.storage.create();
    this.checkLoginStatus();
    this.listenForLoginEvents();

    this.swUpdate.versionUpdates.subscribe(async () => {
      const toast = await this.toastCtrl.create({
        message: 'Update available!',
        position: 'bottom',
        buttons: [
          {
            role: 'cancel',
            text: 'Reload',
          },
        ],
      });

      await toast.present();

      toast
        .onDidDismiss()
        .then(() => this.swUpdate.activateUpdate())
        .then(() => window.location.reload());
    });
  }

  initializeApp() {
    this.platform.ready().then(() => {
      if (this.platform.is('hybrid')) {
        StatusBar.hide();
        SplashScreen.hide();
      }
    });
  }

  checkLoginStatus() {
    return this.userService.isLoggedIn().then(loggedIn => {
      return this.updateLoggedInStatus(loggedIn);
    });
  }

  updateLoggedInStatus(loggedIn: boolean) {
    setTimeout(() => {
      this.loggedIn.set(loggedIn);
    }, 300);
  }

  listenForLoginEvents() {
    window.addEventListener('user:login', () => {
      this.updateLoggedInStatus(true);
      this.router.navigateByUrl('/account');
    });

    window.addEventListener('user:loginError', async () => {
      this.updateLoggedInStatus(false);
      const toast = await this.toastCtrl.create({
        message: 'O login falhou! Verifique as informações inseridas e tente novamente.',
        position: 'top',
        duration: 3000,
      });

      await toast.present();
    });

    window.addEventListener('user:signup', () => {
      this.updateLoggedInStatus(true);
    });

    window.addEventListener('user:logout', () => {
      this.updateLoggedInStatus(false);
    });
  }

  logout() {
    this.userService.logout().then(() => {
      return this.router.navigateByUrl('/login');
    });
  }
}
