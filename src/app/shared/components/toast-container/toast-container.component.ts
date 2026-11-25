import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-toast-container',
  imports: [MatButtonModule],
  templateUrl: './toast-container.component.html'
})
export class ToastContainerComponent {
  readonly toastService = inject(ToastService);

  getToastClasses(type: string): string {
    switch (type) {
      case 'success':
        return 'bg-emerald-600 text-white border-emerald-500 shadow-emerald-900/20';
      case 'error':
        return 'bg-rose-600 text-white border-rose-500 shadow-rose-900/20';
      default:
        return 'bg-slate-900 text-white border-slate-800 shadow-slate-900/20';
    }
  }
}
