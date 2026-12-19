import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { CartData, CartItem } from '../../core/models/cart.interface';
import { formatProductSku } from '../../core/utils/product-sku';
import { AuthService } from '../../core/services/auth.service';
import { CartService } from '../../core/services/cart.service';
import { MatButtonModule } from '@angular/material/button';
import { FormsModule } from '@angular/forms';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-cart',
  imports: [RouterLink, MatButtonModule, DecimalPipe, FormsModule],
  templateUrl: './cart.component.html'
})
export class CartComponent implements OnInit {
  readonly authService = inject(AuthService);
  private readonly cartService = inject(CartService);
  private readonly router = inject(Router);
  private readonly toastService = inject(ToastService);

  readonly isLoading = signal<boolean>(true);
  readonly isClearing = signal<boolean>(false);
  readonly updatingProductIds = signal<string[]>([]);
  readonly removingProductIds = signal<string[]>([]);
  readonly errorMessage = signal('');
  readonly couponCode = signal('');
  readonly isApplyingCoupon = signal(false);
  readonly couponMessage = signal('');
  readonly couponApplied = signal(false);

  readonly cartData = this.cartService.cartData;
  readonly cartCount = this.cartService.cartCount;

  readonly cartItems = computed<CartItem[]>(() => {
    return this.cartData()?.products || [];
  });

  readonly totalPrice = computed<number>(() => {
    return this.cartData()?.totalCartPrice || 0;
  });

  readonly discountedPrice = computed<number>(() => {
    return this.cartData()?.totalPriceAfterDiscount ?? this.totalPrice();
  });

  ngOnInit(): void {
    this.loadCart();
  }

  loadCart(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.cartService.getCart().subscribe({
      next: () => this.isLoading.set(false),
      error: (error) => {
        this.errorMessage.set(error.error?.message || 'We could not load your cart. Please try again.');
        this.isLoading.set(false);
      }
    });
  }

  handleUpdateQuantity(productId: string, newCount: number): void {
    if (
      !productId ||
      newCount < 1 ||
      this.isClearing() ||
      this.isUpdatingProduct(productId) ||
      this.isRemovingProduct(productId)
    ) {
      return;
    }

    this.updatingProductIds.update((ids) => [...ids, productId]);
    this.errorMessage.set('');
    this.cartService.updateQuantity(productId, newCount).subscribe({
      next: () => this.finishProductAction('update', productId),
      error: (error) => {
        const message = error.error?.message || 'We could not update this item.';
        this.errorMessage.set(message);
        this.toastService.show(message, 'error');
        this.finishProductAction('update', productId);
      }
    });
  }

  handleRemoveItem(productId: string): void {
    if (
      !productId ||
      this.isClearing() ||
      this.isUpdatingProduct(productId) ||
      this.isRemovingProduct(productId)
    ) {
      return;
    }

    this.removingProductIds.update((ids) => [...ids, productId]);
    this.errorMessage.set('');
    this.cartService.removeItem(productId).subscribe({
      next: () => {
        this.finishProductAction('remove', productId);
        this.toastService.show('Item removed from cart.');
      },
      error: (error) => {
        const message = error.error?.message || 'We could not remove this item.';
        this.errorMessage.set(message);
        this.toastService.show(message, 'error');
        this.finishProductAction('remove', productId);
      }
    });
  }

  handleClearCart(): void {
    if (this.isClearing() || this.updatingProductIds().length || this.removingProductIds().length) {
      return;
    }

    this.isClearing.set(true);
    this.errorMessage.set('');
    this.cartService.clearCart().subscribe({
      next: () => {
        this.isClearing.set(false);
        this.errorMessage.set('');
        this.toastService.show('Cart cleared.');
      },
      error: (error) => {
        const message = error.error?.message || 'We could not clear your cart.';
        this.errorMessage.set(message);
        this.toastService.show(message, 'error');
        this.isClearing.set(false);
      }
    });
  }

  handleApplyCoupon(): void {
    const coupon = this.couponCode().trim();
    if (!coupon || this.isApplyingCoupon()) {
      return;
    }

    this.isApplyingCoupon.set(true);
    this.couponMessage.set('');
    this.couponApplied.set(false);
    this.errorMessage.set('');

    this.cartService.applyCoupon(coupon).subscribe({
      next: (res) => {
        this.isApplyingCoupon.set(false);
        this.couponApplied.set(true);
        this.couponMessage.set(res.message || 'Coupon applied successfully.');
      },
      error: (error) => {
        this.isApplyingCoupon.set(false);
        this.couponApplied.set(false);
        this.couponMessage.set(error.error?.message || 'We could not apply this coupon.');
      }
    });
  }

  proceedToCheckout(): void {
    const id = this.cartService.cartId() || this.cartData()?._id;
    if (id && id !== 'guest') {
      this.router.navigate(['/checkout', id]);
    }
  }

  redirectToLogin(): void {
    this.router.navigate(['/login']);
  }

  isUpdatingProduct(productId: string): boolean {
    return this.updatingProductIds().includes(productId);
  }

  isRemovingProduct(productId: string): boolean {
    return this.removingProductIds().includes(productId);
  }

  productSku(productId: string | undefined): string {
    return formatProductSku(productId);
  }

  private finishProductAction(action: 'update' | 'remove', productId: string): void {
    if (action === 'update') {
      this.updatingProductIds.update((ids) => ids.filter((id) => id !== productId));
      return;
    }
    this.removingProductIds.update((ids) => ids.filter((id) => id !== productId));
  }
}
