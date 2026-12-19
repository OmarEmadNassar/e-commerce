import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Product } from '../../../core/models/product.interface';
import { formatProductSku } from '../../../core/utils/product-sku';
import { CartService } from '../../../core/services/cart.service';
import { ToastService } from '../../../core/services/toast.service';
import { WishlistService } from '../../../core/services/wishlist.service';
import { MatCardModule } from '@angular/material/card';

@Component({
  selector: 'app-product-card',
  imports: [RouterLink, MatCardModule],
  templateUrl: './product-card.component.html'
})
export class ProductCardComponent {
  readonly product = input.required<Product>();
  readonly sku = computed(() =>
    formatProductSku(this.product()._id || this.product().id)
  );

  private readonly cartService = inject(CartService);
  private readonly wishlistService = inject(WishlistService);
  private readonly toastService = inject(ToastService);

  readonly isAddingToCart = signal<boolean>(false);
  readonly isWishlistLoading = signal<boolean>(false);
  readonly justAdded = signal<boolean>(false);
  readonly imageIndex = signal(0);

  readonly productImages = computed(() =>
    Array.from(new Set([this.product().imageCover, ...(this.product().images ?? [])].filter(Boolean)))
  );
  readonly activeImage = computed(
    () => this.productImages()[this.imageIndex()] || this.product().imageCover
  );

  readonly isInWishlist = computed(() => {
    const p = this.product();
    const id = p._id || p.id || '';
    return this.wishlistService.isInWishlist(id);
  });

  readonly discountPercent = computed(() => {
    const p = this.product();
    if (p.priceAfterDiscount && p.priceAfterDiscount < p.price) {
      return Math.round(((p.price - p.priceAfterDiscount) / p.price) * 100);
    }
    return 0;
  });

  addToCart(): void {
    const prod = this.product();
    if (!prod) return;

    this.isAddingToCart.set(true);
    this.cartService.addToCart(prod).subscribe({
      next: () => {
        this.isAddingToCart.set(false);
        this.justAdded.set(true);
        this.toastService.show('Item added to\' cart!');
        setTimeout(() => this.justAdded.set(false), 2000);
      },
      error: () => {
        this.isAddingToCart.set(false);
        this.toastService.show('Couldn\'t add item to cart', 'error');
      }
    });
  }

  showNextImage(): void {
    const imageCount = this.productImages().length;
    if (imageCount > 1) {
      this.imageIndex.update((index) => (index + 1) % imageCount);
    }
  }

  toggleWishlist(event: MouseEvent): void {
    event.stopPropagation();
    const id = this.product()._id || this.product().id;
    if (!id) return;

    this.isWishlistLoading.set(true);

    if (this.isInWishlist()) {
      this.wishlistService.removeFromWishlist(id).subscribe({
        next: () => {
          this.isWishlistLoading.set(false);
          this.toastService.show('Item removed from wishlist.');
        },
        error: (error) => {
          this.isWishlistLoading.set(false);
          this.toastService.show(
            error.error?.message || 'We could not remove this item from your wishlist.',
            'error'
          );
        }
      });
    } else {
      this.wishlistService.addToWishlist(id).subscribe({
        next: () => {
          this.isWishlistLoading.set(false);
          this.toastService.show('Item added to wishlist.');
        },
        error: (error) => {
          this.isWishlistLoading.set(false);
          this.toastService.show(
            error.error?.message || 'We could not add this item to your wishlist.',
            'error'
          );
        }
      });
    }
  }
}
