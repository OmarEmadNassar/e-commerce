import { Component, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { TopBarComponent } from '../components/top-bar/top-bar.component';
import { NavbarComponent } from '../components/navbar/navbar.component';
import { FooterComponent } from '../components/footer/footer.component';

@Component({
  selector: 'app-auth-layout',
  imports: [RouterOutlet, TopBarComponent, NavbarComponent, FooterComponent],
  templateUrl: './auth-layout.component.html'
})
export class AuthLayoutComponent {
  private readonly router = inject(Router);

  isResetPage(): boolean {
    return this.router.url.startsWith('/forgot-password');
  }

  isSignupPage(): boolean {
    return this.router.url.startsWith('/register');
  }
}
