import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Product } from '../../core/models/product.interface';
import { formatProductSku } from '../../core/utils/product-sku';
import { CartService } from '../../core/services/cart.service';
import { WishlistService } from '../../core/services/wishlist.service';
import { ToastService } from '../../core/services/toast.service';

@Component({
  selector: 'app-wishlist',
  imports: [RouterLink],
  templateUrl: './wishlist.component.html'
})
export class WishlistComponent implements OnInit {
  private readonly wishlistService = inject(WishlistService);
  private readonly cartService = inject(CartService);
  private readonly toastService = inject(ToastService);

  readonly wishlistItems = signal<Product[]>([]);
  readonly isLoading = signal<boolean>(true);
  readonly movingProductIds = signal<string[]>([]);
  readonly addedToCartProductIds = signal<string[]>([]);
  readonly removingProductIds = signal<string[]>([]);
  readonly errorMessage = signal('');

  ngOnInit(): void {
    this.loadWishlist();
  }

  loadWishlist(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.wishlistService.getWishlist().subscribe({
      next: (res) => {
        this.wishlistItems.set(res.data || []);
        this.isLoading.set(false);
      },
      error: (error) => {
        this.errorMessage.set(error.error?.message || 'We could not load your wishlist. Please try again.');
        this.isLoading.set(false);
      }
    });
  }

  moveToCart(prod: Product): void {
    const productId = prod._id || prod.id;
    if (!productId || this.isMovingToCart(productId) || this.isRemoving(productId)) {
      return;
    }

    this.errorMessage.set('');
    this.movingProductIds.update((ids) => [...ids, productId]);
    this.cartService.addToCart(prod).subscribe({
      next: () => {
        this.addedToCartProductIds.update((ids) =>
          ids.includes(productId) ? ids : [...ids, productId]
        );
        this.finishMovingToCart(productId);
        this.toastService.show('Item added to cart.');
      },
      error: (error) => {
        const message = error.error?.message || 'We could not add this item to your cart.';
        this.errorMessage.set(message);
        this.toastService.show(message, 'error');
        this.finishMovingToCart(productId);
      }
    });
  }

  removeItem(productId: string): void {
    if (!productId || this.isMovingToCart(productId) || this.isRemoving(productId)) {
      return;
    }

    this.errorMessage.set('');
    this.removingProductIds.update((ids) => [...ids, productId]);
    this.wishlistService.removeFromWishlist(productId).subscribe({
      next: () => {
        this.wishlistItems.set(
          this.wishlistItems().filter((item) => (item._id || item.id) !== productId)
        );
        this.finishRemoving(productId);
        this.toastService.show('Item removed from wishlist.');
      },
      error: (error) => {
        const message = error.error?.message || 'We could not remove this item from your wishlist.';
        this.errorMessage.set(message);
        this.toastService.show(message, 'error');
        this.finishRemoving(productId);
      }
    });
  }

  isMovingToCart(productId: string): boolean {
    return this.movingProductIds().includes(productId);
  }

  isInCart(productId: string): boolean {
    return (
      this.addedToCartProductIds().includes(productId) ||
      !!this.cartService.cartData()?.products.some(
        (item) => (item.product._id || item.product.id) === productId
      )
    );
  }

  isRemoving(productId: string): boolean {
    return this.removingProductIds().includes(productId);
  }

  productSku(productId: string | undefined): string {
    return formatProductSku(productId);
  }

  private finishMovingToCart(productId: string): void {
    this.movingProductIds.update((ids) => ids.filter((id) => id !== productId));
  }

  private finishRemoving(productId: string): void {
    this.removingProductIds.update((ids) => ids.filter((id) => id !== productId));
  }
}
