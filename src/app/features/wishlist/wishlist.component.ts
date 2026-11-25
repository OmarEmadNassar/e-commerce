import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Product } from '../../core/models/product.interface';
import { CartService } from '../../core/services/cart.service';
import { WishlistService } from '../../core/services/wishlist.service';
import { MatButtonModule } from '@angular/material/button';

@Component({
  selector: 'app-wishlist',
  imports: [RouterLink, MatButtonModule],
  templateUrl: './wishlist.component.html'
})
export class WishlistComponent implements OnInit {
  private readonly wishlistService = inject(WishlistService);
  private readonly cartService = inject(CartService);

  readonly wishlistItems = signal<Product[]>([]);
  readonly isLoading = signal<boolean>(true);
  readonly movingProductIds = signal<string[]>([]);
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
        this.wishlistService.removeFromWishlist(productId).subscribe({
          next: () => {
            this.wishlistItems.set(
              this.wishlistItems().filter((item) => (item._id || item.id) !== productId)
            );
            this.finishMovingToCart(productId);
          },
          error: (error) => {
            const detail = error.error?.message;
            this.errorMessage.set(
              detail
                ? `Added to cart, but could not remove this item from your wishlist: ${detail}`
                : 'Added to cart, but could not remove this item from your wishlist.'
            );
            this.finishMovingToCart(productId);
          }
        });
      },
      error: (error) => {
        this.errorMessage.set(error.error?.message || 'We could not add this item to your cart.');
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
      },
      error: (error) => {
        this.errorMessage.set(error.error?.message || 'We could not remove this item from your wishlist.');
        this.finishRemoving(productId);
      }
    });
  }

  isMovingToCart(productId: string): boolean {
    return this.movingProductIds().includes(productId);
  }

  isRemoving(productId: string): boolean {
    return this.removingProductIds().includes(productId);
  }

  private finishMovingToCart(productId: string): void {
    this.movingProductIds.update((ids) => ids.filter((id) => id !== productId));
  }

  private finishRemoving(productId: string): void {
    this.removingProductIds.update((ids) => ids.filter((id) => id !== productId));
  }
}
