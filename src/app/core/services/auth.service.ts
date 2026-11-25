import { HttpClient } from '@angular/common/http';
import { inject, Injectable, PLATFORM_ID, signal, computed } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AuthResponse,
  ChangePasswordPayload,
  DecodedToken,
  ForgotPasswordPayload,
  LoginPayload,
  RegisterPayload,
  ResetPasswordPayload,
  UpdateUserPayload,
  User,
  UserResponse,
  VerifyResetCodePayload
} from '../models/auth.interface';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly baseUrl = `${environment.apiUrl}/auth`;
  private readonly usersUrl = `${environment.apiUrl}/users`;

  readonly currentUser = signal<User | null>(null);
  readonly userToken = signal<string | null>(null);
  readonly isLoggedIn = computed(() => !!this.userToken());

  constructor() {
    this.restoreSession();
  }

  private restoreSession(): void {
    if (isPlatformBrowser(this.platformId)) {
      const token = localStorage.getItem('userToken');
      if (token) {
        this.saveToken(token, false);
      }
    }
  }

  register(payload: RegisterPayload): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.baseUrl}/signup`, payload);
  }

  login(payload: LoginPayload): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.baseUrl}/signin`, payload).pipe(
      tap((res) => {
        if (res.token) {
          this.saveToken(res.token);
          this.currentUser.set(res.user);
        }
      })
    );
  }

  forgotPassword(payload: ForgotPasswordPayload): Observable<any> {
    return this.http.post(`${this.baseUrl}/forgotPasswords`, payload);
  }

  verifyResetCode(payload: VerifyResetCodePayload): Observable<any> {
    return this.http.post(`${this.baseUrl}/verifyResetCode`, payload);
  }

  resetPassword(payload: ResetPasswordPayload): Observable<AuthResponse> {
    return this.http.put<AuthResponse>(`${this.baseUrl}/resetPassword`, payload).pipe(
      tap((res) => {
        if (res.token) {
          this.saveToken(res.token);
        }
      })
    );
  }

  getMe(): Observable<UserResponse> {
    return this.http.get<UserResponse>(`${this.usersUrl}/getMe`).pipe(
      tap((res) => {
        const user = res.data || res.user;
        if (user) {
          this.currentUser.set(user);
        }
      })
    );
  }

  updateMe(payload: UpdateUserPayload): Observable<UserResponse> {
    return this.http.put<UserResponse>(`${this.usersUrl}/updateMe/`, payload).pipe(
      tap((res) => {
        const user = res.data || res.user;
        if (user) {
          this.currentUser.update((current) => ({
            ...current,
            ...user
          }));
        }
      })
    );
  }

  changeMyPassword(payload: ChangePasswordPayload): Observable<AuthResponse> {
    return this.http.put<AuthResponse>(`${this.usersUrl}/changeMyPassword`, payload).pipe(
      tap((res) => {
        if (res.token) {
          this.saveToken(res.token, false);
        }
        this.currentUser.set(res.user);
      })
    );
  }

  saveToken(token: string, redirect = true): void {
    this.userToken.set(token);
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem('userToken', token);
    }

    const decoded = this.decodeToken(token);
    if (decoded) {
      this.currentUser.set({
        name: decoded.name,
        email: '',
        role: decoded.role,
        _id: decoded.id
      });
    }

    if (redirect) {
      this.router.navigate(['/home']);
    }
  }

  logout(): void {
    this.userToken.set(null);
    this.currentUser.set(null);
    if (isPlatformBrowser(this.platformId)) {
      localStorage.removeItem('userToken');
    }
    this.router.navigate(['/login']);
  }

  getToken(): string | null {
    if (this.userToken()) {
      return this.userToken();
    }
    if (isPlatformBrowser(this.platformId)) {
      return localStorage.getItem('userToken');
    }
    return null;
  }

  private decodeToken(token: string): DecodedToken | null {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) return null;
      const base64Url = parts[1];
      const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split('')
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
      return JSON.parse(jsonPayload) as DecodedToken;
    } catch {
      return null;
    }
  }
}
