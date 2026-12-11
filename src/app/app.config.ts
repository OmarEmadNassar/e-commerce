import { ApplicationConfig, importProvidersFrom, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { provideClientHydration } from '@angular/platform-browser';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { routes } from './app.routes';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { errorInterceptor } from './core/interceptors/error.interceptor';
import {CookieService} from 'ngx-cookie-service';
import { ngxSpinnerInterceptor, provideNgxSpinnerHttpConfig } from 'ngx-spinner';


export const appConfig: ApplicationConfig = {
  providers: [
    importProvidersFrom(CookieService),
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'top' })
    ),
    provideClientHydration(),
    provideHttpClient(withFetch(), withInterceptors([authInterceptor, ngxSpinnerInterceptor, errorInterceptor])),
    provideNgxSpinnerHttpConfig({
      spinner: { type: 'ball-scale-multiple', color: '#059669' }
    })
  ]
};
