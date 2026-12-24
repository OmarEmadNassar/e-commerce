import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { finalize, TimeoutError, timeout } from 'rxjs';
import { Address } from '../../core/models/address.interface';
import { AuthService } from '../../core/services/auth.service';
import { AddressesService } from '../../core/services/addresses.service';
import { ToastService } from '../../core/services/toast.service';
import { EditableProfile, getProfileUpdatePayload } from '../../core/utils/profile-update';

function passwordMatchValidator(group: AbstractControl) {
  const password = group.get('password')?.value;
  const rePassword = group.get('rePassword')?.value;
  return password && rePassword && password === rePassword ? null : { mismatch: true };
}

@Component({
  selector: 'app-account',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './account.component.html'
})
export class AccountComponent implements OnInit {
  readonly authService = inject(AuthService);
  private readonly addressesService = inject(AddressesService);
  private readonly toastService = inject(ToastService);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);

  readonly addresses = signal<Address[]>([]);
  readonly activeSection = signal<'addresses' | 'settings'>('addresses');
  readonly isLoading = signal(true);
  readonly isAddressFormOpen = signal(false);
  readonly isSavingAddress = signal(false);
  readonly editingAddressId = signal<string | null>(null);
  readonly deletingAddressId = signal<string | null>(null);
  readonly errorMessage = signal('');
  readonly formErrorMessage = signal('');
  readonly isSavingProfile = signal(false);
  readonly isLoadingProfile = signal(true);
  readonly isChangingPassword = signal(false);
  readonly profileLoadErrorMessage = signal('');
  readonly profileErrorMessage = signal('');
  readonly passwordErrorMessage = signal('');
  readonly showCurrentPassword = signal(false);
  readonly showNewPassword = signal(false);
  readonly showConfirmPassword = signal(false);
  private readonly savedProfile = signal<EditableProfile | null>(null);

  readonly addressForm = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    details: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    phone: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^(?=(?:\D*\d){7,15}\D*$)\+?[0-9][0-9\s()-]*$/)]
    }),
    city: new FormControl('', { nonNullable: true, validators: [Validators.required] })
  });

  readonly profileForm = new FormGroup({
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.minLength(3), Validators.maxLength(20)]
    }),
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    phone: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/^01[0125][0-9]{8}$/)]
    })
  });

  readonly changePasswordForm = new FormGroup(
    {
      currentPassword: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
      password: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, Validators.minLength(6)]
      }),
      rePassword: new FormControl('', { nonNullable: true, validators: [Validators.required] })
    },
    { validators: passwordMatchValidator }
  );

  ngOnInit(): void {
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      this.activeSection.set(params.get('section') === 'settings' ? 'settings' : 'addresses');
    });
    this.loadAddresses();
    this.loadProfile();
  }

  loadProfile(): void {
    this.isLoadingProfile.set(true);
    this.profileLoadErrorMessage.set('');
    this.authService.getMe().pipe(
      timeout({ first: 15000 }),
      finalize(() => this.isLoadingProfile.set(false))
    ).subscribe({
      next: (res) => {
        const user = res?.data || res?.user;
        if (!user) {
          this.profileLoadErrorMessage.set('The profile service returned an unexpected response. Please try again.');
          return;
        }
        this.profileForm.patchValue({
          name: user.name,
          email: user.email,
          phone: user.phone ?? ''
        });
        this.savedProfile.set({
          name: user.name,
          email: user.email,
          phone: user.phone ?? ''
        });
      },
      error: (error) => {
        this.profileLoadErrorMessage.set(
          error instanceof TimeoutError
            ? 'Loading your profile timed out. Check your connection and try again.'
            : error.error?.message || 'We could not load your profile information.'
        );
      }
    });
  }

  saveProfile(): void {
    if (this.profileForm.invalid || this.isSavingProfile()) {
      this.profileForm.markAllAsTouched();
      return;
    }

    this.profileErrorMessage.set('');
    const formValue = this.profileForm.getRawValue();
    const profile = {
      name: formValue.name.trim(),
      email: formValue.email.trim(),
      phone: formValue.phone.trim()
    };
    const originalProfile = this.savedProfile();
    const payload = originalProfile
      ? getProfileUpdatePayload(profile, originalProfile)
      : profile;

    if (Object.keys(payload).length === 0) {
      this.toastService.show('No account information changes to save.');
      return;
    }

    this.isSavingProfile.set(true);
    this.authService.updateMe(payload).pipe(
      timeout({ first: 15000 }),
      finalize(() => this.isSavingProfile.set(false))
    ).subscribe({
      next: (res) => {
        const user = res?.data || res?.user;
        if (!user) {
          const message = 'The profile service returned an unexpected response. Please try again.';
          this.profileErrorMessage.set(message);
          this.toastService.show(message, 'error');
          return;
        }
        this.profileForm.patchValue({
          name: user.name ?? profile.name,
          email: user.email ?? profile.email,
          phone: user.phone ?? profile.phone
        });
        this.savedProfile.set({
          name: user.name ?? profile.name,
          email: user.email ?? profile.email,
          phone: user.phone ?? profile.phone
        });
        this.toastService.show('Account information updated successfully.');
      },
      error: (error) => {
        const message =
          error instanceof TimeoutError
            ? 'Saving your profile timed out. Check your connection before trying again.'
            : error.error?.message || 'Failed to update profile';
        this.profileErrorMessage.set(message);
        this.toastService.show(message, 'error');
      }
    });
  }

  changePassword(): void {
    if (this.changePasswordForm.invalid || this.isChangingPassword()) {
      this.changePasswordForm.markAllAsTouched();
      return;
    }

    this.isChangingPassword.set(true);
    this.passwordErrorMessage.set('');
    this.authService.changeMyPassword(this.changePasswordForm.getRawValue()).subscribe({
      next: () => {
        this.changePasswordForm.reset();
        this.toastService.show('Password changed successfully.');
        this.isChangingPassword.set(false);
      },
      error: (error) => {
        const message = error.error?.message || 'We could not change your password. Please try again.';
        this.passwordErrorMessage.set(message);
        this.toastService.show(message, 'error');
        this.isChangingPassword.set(false);
      }
    });
  }

  loadAddresses(showLoading = true): void {
    if (showLoading) {
      this.isLoading.set(true);
    }
    this.errorMessage.set('');
    this.addressesService.getAddresses().subscribe({
      next: (res) => {
        this.addresses.set(res.data ?? []);
        this.isLoading.set(false);
      },
      error: (error) => {
        this.errorMessage.set(error.error?.message || 'We could not load your saved addresses.');
        this.isLoading.set(false);
      }
    });
  }

  openAddressForm(address?: Address): void {
    this.formErrorMessage.set('');
    this.editingAddressId.set(address?._id ?? null);
    this.addressForm.reset();
    if (address) {
      this.addressForm.patchValue({
        name: address.name ?? '',
        details: address.details,
        phone: address.phone,
        city: address.city
      });
    }
    this.isAddressFormOpen.set(true);
  }

  closeAddressForm(): void {
    this.isAddressFormOpen.set(false);
    this.editingAddressId.set(null);
    this.formErrorMessage.set('');
    this.addressForm.reset();
  }

  saveAddress(): void {
    if (this.addressForm.invalid || this.isSavingAddress()) {
      this.addressForm.markAllAsTouched();
      return;
    }

    this.isSavingAddress.set(true);
    this.formErrorMessage.set('');
    const addressId = this.editingAddressId();
    const request = addressId
      ? this.addressesService.updateAddress(addressId, this.addressForm.getRawValue())
      : this.addressesService.addAddress(this.addressForm.getRawValue());

    request.subscribe({
      next: () => {
        this.closeAddressForm();
        this.toastService.show(addressId ? 'Address updated successfully.' : 'Address added successfully.');
        this.isSavingAddress.set(false);
        this.loadAddresses(false);
      },
      error: (error) => {
        const action = addressId ? 'update' : 'save';
        const message = error.error?.message || `We could not ${action} this address. Please try again.`;
        this.formErrorMessage.set(message);
        this.toastService.show(message, 'error');
        this.isSavingAddress.set(false);
      }
    });
  }

  removeAddress(addressId: string): void {
    this.deletingAddressId.set(addressId);
    this.errorMessage.set('');
    this.addressesService.deleteAddress(addressId).subscribe({
      next: () => {
        this.addresses.update((addresses) => addresses.filter((address) => address._id !== addressId));
        this.toastService.show('Address removed successfully.');
        this.deletingAddressId.set(null);
      },
      error: (error) => {
        const message = error.error?.message || 'We could not remove this address. Please try again.';
        this.errorMessage.set(message);
        this.toastService.show(message, 'error');
        this.deletingAddressId.set(null);
      }
    });
  }
}