import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { Address } from '../../core/models/address.interface';
import { CartService } from '../../core/services/cart.service';
import { OrdersService } from '../../core/services/orders.service';
import { AddressesService } from '../../core/services/addresses.service';

@Component({
  selector: 'app-checkout',
  imports: [ReactiveFormsModule, RouterLink, MatButtonModule, DecimalPipe],
  templateUrl: './checkout.component.html'
})
export class CheckoutComponent implements OnInit {
  readonly cartId = input.required<string>();

  private readonly ordersService = inject(OrdersService);
  private readonly cartService = inject(CartService);
  private readonly addressesService = inject(AddressesService);
  private readonly router = inject(Router);

  readonly paymentMethod = signal<'cash' | 'card'>('cash');
  readonly addresses = signal<Address[]>([]);
  readonly selectedAddressId = signal<string | null>(null);
  readonly cartData = this.cartService.cartData;
  readonly cartCount = this.cartService.cartCount;
  readonly subtotal = computed(() => this.cartData()?.totalCartPrice || 0);
  readonly total = computed(() => this.cartData()?.totalPriceAfterDiscount ?? this.subtotal());
  readonly isLoading = signal(false);
  readonly isLoadingAddresses = signal(true);
  readonly isSavingAddress = signal(false);
  readonly isUsingNewAddress = signal(false);
  readonly errorMessage = signal('');
  readonly addressErrorMessage = signal('');
  readonly addressSuccessMessage = signal('');

  readonly checkoutForm = new FormGroup({
    details: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    phone: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.pattern(/^(?=(?:\D*\d){7,15}\D*$)\+?[0-9][0-9\s()-]*$/)
      ]
    }),
    city: new FormControl('', { nonNullable: true, validators: [Validators.required] })
  });

  readonly addressName = new FormControl('', { nonNullable: true, validators: [Validators.required] });

  ngOnInit(): void {
    this.loadAddresses();
    this.cartService.getCart().subscribe({ error: () => {} });
  }

  loadAddresses(): void {
    this.isLoadingAddresses.set(true);
    this.addressErrorMessage.set('');
    this.addressesService.getAddresses().subscribe({
      next: (res) => {
        const addresses = res.data ?? [];
        this.addresses.set(addresses);
        this.isLoadingAddresses.set(false);
        if (addresses.length) {
          this.selectAddress(addresses[0]);
        } else {
          this.useNewAddress();
        }
      },
      error: (error) => {
        this.isLoadingAddresses.set(false);
        this.useNewAddress();
        this.addressErrorMessage.set(error.error?.message || 'We could not load your saved addresses.');
      }
    });
  }

  selectAddress(address: Address): void {
    this.selectedAddressId.set(address._id);
    this.isUsingNewAddress.set(false);
    this.addressSuccessMessage.set('');
    this.addressName.setValue(address.name ?? '');
    this.checkoutForm.patchValue({
      details: address.details,
      phone: address.phone,
      city: address.city
    });
    this.checkoutForm.markAsPristine();
    this.checkoutForm.markAsUntouched();
  }

  useNewAddress(): void {
    this.selectedAddressId.set(null);
    this.isUsingNewAddress.set(true);
    this.addressName.reset('');
    this.checkoutForm.reset({ details: '', phone: '', city: '' });
    this.addressErrorMessage.set('');
    this.addressSuccessMessage.set('');
  }

  saveAddress(): void {
    if (this.checkoutForm.invalid || this.addressName.invalid || this.isSavingAddress()) {
      this.checkoutForm.markAllAsTouched();
      this.addressName.markAsTouched();
      return;
    }

    this.isSavingAddress.set(true);
    this.addressErrorMessage.set('');
    this.addressSuccessMessage.set('');
    this.addressesService.addAddress({
      name: this.addressName.value.trim(),
      ...this.checkoutForm.getRawValue()
    }).subscribe({
      next: ({ data }) => {
        this.addresses.update((addresses) => [...addresses, data]);
        this.selectAddress(data);
        this.addressSuccessMessage.set('Address saved to your profile.');
        this.isSavingAddress.set(false);
      },
      error: (error) => {
        this.addressErrorMessage.set(error.error?.message || 'We could not save this address.');
        this.isSavingAddress.set(false);
      }
    });
  }

  isFieldInvalid(fieldName: string): boolean {
    const field = this.checkoutForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  handleCheckout(): void {
    if (this.checkoutForm.invalid || this.isLoading()) {
      this.checkoutForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');
    const shippingAddress = this.checkoutForm.getRawValue();
    const cartId = this.cartId();

    if (this.paymentMethod() === 'cash') {
      this.ordersService.createCashOrder(cartId, shippingAddress).subscribe({
        next: () => {
          this.isLoading.set(false);
          this.cartService.cartCount.set(0);
          this.cartService.cartData.set(null);
          this.router.navigate(['/allorders']);
        },
        error: (error) => {
          this.isLoading.set(false);
          this.errorMessage.set(error.error?.message || 'Failed to place cash order. Please try again.');
        }
      });
    } else {
      this.ordersService.createCheckoutSession(cartId, shippingAddress).subscribe({
        next: (res) => {
          this.isLoading.set(false);
          if (res.session?.url) {
            window.location.href = res.session.url;
          } else {
            this.errorMessage.set('The payment provider did not return a checkout link.');
          }
        },
        error: (error) => {
          this.isLoading.set(false);
          this.errorMessage.set(error.error?.message || 'Failed to initialize online payment session.');
        }
      });
    }
  }
}
