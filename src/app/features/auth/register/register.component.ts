import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { MatButtonModule } from '@angular/material/button';
import { ToastService } from '../../../core/services/toast.service';

function passwordMatchValidator(group: AbstractControl) {
  const password = group.get('password')?.value;
  const rePassword = group.get('rePassword')?.value;
  return password && rePassword && password === rePassword ? null : { mismatch: true };
}

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink, MatButtonModule],
  templateUrl: './register.component.html'
})
export class RegisterComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toastService = inject(ToastService);

  readonly isLoading = signal<boolean>(false);
  readonly errorMessage = signal<string>('');
  readonly showPassword = signal<boolean>(false);

  readonly registerForm = new FormGroup(
    {
      name: new FormControl('', [
        Validators.required,
        Validators.minLength(3),
        Validators.maxLength(20)
      ]),
      email: new FormControl('', [Validators.required, Validators.email]),
      password: new FormControl('', [
        Validators.required,
        Validators.minLength(8),
        Validators.pattern(/^(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/)
      ]),
      rePassword: new FormControl('', [Validators.required]),
      phone: new FormControl('', [
        Validators.required,
        Validators.pattern(/^01[0125][0-9]{8}$/)
      ]),
      agreeToTerms: new FormControl(false, [Validators.requiredTrue])
    },
    { validators: passwordMatchValidator }
  );

  passwordStrength(): 'Weak' | 'Fair' | 'Good' | 'Strong' | null {
    const password = this.registerForm.controls.password.value ?? '';
    if (!password) return null;

    const checks = [
      password.length >= 8,
      /\d/.test(password),
      /[^A-Za-z0-9]/.test(password),
      /[A-Za-z]/.test(password)
    ];
    const score = checks.filter(Boolean).length;

    if (score === 4) return 'Strong';
    if (score === 3) return 'Good';
    if (score === 2) return 'Fair';
    return 'Weak';
  }

  isFieldInvalid(fieldName: string): boolean {
    const field = this.registerForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  handleRegister(): void {
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');

    const formVal = this.registerForm.value;
    const payload = {
      name: formVal.name!,
      email: formVal.email!,
      password: formVal.password!,
      rePassword: formVal.rePassword!,
      phone: formVal.phone!
    };

    this.authService.register(payload).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        if (res.message === 'success') {
          this.toastService.show('Account created successfully. Please sign in.');
          this.router.navigate(['/login']);
        } else {
          const message = res.message || 'We could not create your account. Please try again.';
          this.errorMessage.set(message);
          this.toastService.show(message, 'error');
        }
      },
      error: (err) => {
        this.isLoading.set(false);
        const message = err.error?.message || 'An unexpected error occurred. Please try again.';
        this.errorMessage.set(message);
        this.toastService.show(message, 'error');
      }
    });
  }
}
