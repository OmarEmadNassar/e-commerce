import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
// import { CookieService } from 'ngx-cookie-service';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);

  // let cookieService = inject(CookieService);
  // if (req.url.includes('cart')||req.url.includes('cart')||req.url.includes('cart')) {
    
  // }

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      // Don't auto-logout if user is on the login/signup endpoints
      const isAuthEndpoint = req.url.includes('/auth/signin') || req.url.includes('/auth/signup');

      if (error.status === 401 && !isAuthEndpoint) {
        authService.logout();
      }

      return throwError(() => error);
    })
  );
};
