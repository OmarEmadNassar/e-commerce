import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-forgot-password',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './forgot-password.component.html'
})
export class ForgotPasswordComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toastService = inject(ToastService);

  readonly currentStep = signal<1 | 2 | 3>(1);
  readonly isLoading = signal<boolean>(false);
  readonly isResending = signal<boolean>(false);
  readonly errorMessage = signal<string>('');
  readonly statusMessage = signal<string>('');
  readonly userEmail = signal<string>('');

  readonly step1Form = new FormGroup({
    email: new FormControl('', [Validators.required, Validators.email])
  });

  readonly step2Form = new FormGroup({
    resetCode: new FormControl('', [Validators.required, Validators.minLength(6), Validators.maxLength(6)])
  });

  readonly step3Form = new FormGroup({
    newPassword: new FormControl('', [Validators.required, Validators.minLength(6)])
  });

  handleSendCode(): void {
    if (this.step1Form.invalid) return;
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.statusMessage.set('');

    const email = this.step1Form.value.email!;
    this.userEmail.set(email);

    this.authService.forgotPassword({ email }).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        if (res.statusMsg === 'success') {
          this.currentStep.set(2);
          this.toastService.show('Password reset code sent.');
        } else {
          const message = res.message || 'Failed to send reset code. Please check your email.';
          this.errorMessage.set(message);
          this.toastService.show(message, 'error');
        }
      },
      error: (err) => {
        this.isLoading.set(false);
        const message = err.error?.message || 'Failed to send reset code. Please check your email.';
        this.errorMessage.set(message);
        this.toastService.show(message, 'error');
      }
    });
  }

  handleResendCode(): void {
    const email = this.userEmail();
    if (!email || this.isResending()) return;

    this.isResending.set(true);
    this.errorMessage.set('');
    this.statusMessage.set('');

    this.authService.forgotPassword({ email }).subscribe({
      next: () => {
        this.isResending.set(false);
        this.statusMessage.set('A new verification code was sent.');
        this.toastService.show('A new verification code was sent.');
      },
      error: (err) => {
        this.isResending.set(false);
        const message = err.error?.message || 'Failed to resend the code. Please try again.';
        this.errorMessage.set(message);
        this.toastService.show(message, 'error');
      }
    });
  }

  changeEmailAddress(): void {
    this.step1Form.patchValue({ email: this.userEmail() });
    this.step2Form.reset();
    this.errorMessage.set('');
    this.statusMessage.set('');
    this.currentStep.set(1);
  }

  handleVerifyCode(): void {
    if (this.step2Form.invalid) return;
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.statusMessage.set('');

    const resetCode = this.step2Form.value.resetCode!;

    this.authService.verifyResetCode({ resetCode }).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        if (res.status === 'Success') {
          this.currentStep.set(3);
          this.toastService.show('Verification code confirmed.');
        } else {
          const message = res.message || 'Reset code is invalid or has expired.';
          this.errorMessage.set(message);
          this.toastService.show(message, 'error');
        }
      },
      error: (err) => {
        this.isLoading.set(false);
        const message = err.error?.message || 'Reset code is invalid or has expired.';
        this.errorMessage.set(message);
        this.toastService.show(message, 'error');
      }
    });
  }

  handleResetPassword(): void {
    if (this.step3Form.invalid) return;
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.statusMessage.set('');

    const payload = {
      email: this.userEmail(),
      newPassword: this.step3Form.value.newPassword!
    };

    this.authService.resetPassword(payload).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.toastService.show('Your password has been reset successfully.');
        // authService.resetPassword() automatically saves token and navigates to /home
      },
      error: (err) => {
        this.isLoading.set(false);
        const message = err.error?.message || 'Failed to reset password. Please try again.';
        this.errorMessage.set(message);
        this.toastService.show(message, 'error');
      }
    });
  }
}
