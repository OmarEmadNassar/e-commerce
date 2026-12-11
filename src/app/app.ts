import { Component, DestroyRef, inject, OnInit, PLATFORM_ID, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import {
  NavigationCancel,
  NavigationEnd,
  NavigationError,
  NavigationStart,
  Router,
  RouterOutlet
} from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { register } from 'swiper/element/bundle';
import { ToastContainerComponent } from './shared/components/toast-container/toast-container.component';
import { NgxSpinnerComponent } from 'ngx-spinner';

@Component({
  imports: [RouterOutlet, ToastContainerComponent, NgxSpinnerComponent],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App implements OnInit {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly title = signal('E-commerce-App');
  readonly isRouteLoading = signal(false);
  private routeLoadingTimer: ReturnType<typeof setTimeout> | null = null;

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      register();
    }

    this.router.events.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((event) => {
      if (event instanceof NavigationStart) {
        this.clearRouteLoadingTimer();
        this.isRouteLoading.set(false);
        this.routeLoadingTimer = setTimeout(() => this.isRouteLoading.set(true), 500);
        return;
      }

      if (
        event instanceof NavigationEnd ||
        event instanceof NavigationCancel ||
        event instanceof NavigationError
      ) {
        this.clearRouteLoadingTimer();
        this.isRouteLoading.set(false);
      }
    });

    this.destroyRef.onDestroy(() => this.clearRouteLoadingTimer());
  }

  private clearRouteLoadingTimer(): void {
    if (this.routeLoadingTimer !== null) {
      clearTimeout(this.routeLoadingTimer);
      this.routeLoadingTimer = null;
    }
  }
}
