import { Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

@Component({
  selector: 'app-auth-navbar',
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './auth-navbar.component.html'
})
export class AuthNavbarComponent {}
