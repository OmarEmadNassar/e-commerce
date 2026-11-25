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
          this.router.navigate(['/login']);
        }
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(err.error?.message || 'An unexpected error occurred. Please try again.');
      }
    });
  }
}
