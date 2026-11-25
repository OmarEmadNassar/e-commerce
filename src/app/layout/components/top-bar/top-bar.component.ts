import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { MatButtonModule } from '@angular/material/button';

@Component({
  selector: 'app-top-bar',
  imports: [RouterLink, MatButtonModule],
  templateUrl: './top-bar.component.html'
})
export class TopBarComponent {
  readonly authService = inject(AuthService);
}
