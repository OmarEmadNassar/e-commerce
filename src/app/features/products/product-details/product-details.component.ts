import { Component, computed, inject, input, OnChanges, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { concatMap, finalize, from, Subscription } from 'rxjs';
import { Product } from '../../../core/models/product.interface';
import { formatProductSku } from '../../../core/utils/product-sku';
import { CartService } from '../../../core/services/cart.service';
import { ProductsService } from '../../../core/services/products.service';
import { WishlistService } from '../../../core/services/wishlist.service';
import { ProductCardComponent } from '../../../shared/components/product-card/product-card.component';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-product-details',
  imports: [DecimalPipe, RouterLink, ProductCardComponent],
  templateUrl: './product-details.component.html'
})
export class ProductDetailsComponent implements OnChanges {
  readonly id = input.required<string>();

  private readonly productsService = inject(ProductsService);
  private readonly cartService = inject(CartService);
  private readonly wishlistService = inject(WishlistService);
  private readonly router = inject(Router);
  private readonly toastService = inject(ToastService);
  private productRequest = new Subscription();

  readonly product = signal<Product | null>(null);
  readonly sku = computed(() => {
    const product = this.product();
    return formatProductSku(product?._id || product?.id);
  });
  readonly relatedProducts = signal<Product[]>([]);
  readonly isRelatedProductsLoading = signal(false);
  readonly activeImage = signal<string>('');
  readonly isLoading = signal<boolean>(true);
  readonly isAddingToCart = signal<boolean>(false);
  readonly isWishlistLoading = signal<boolean>(false);
  readonly justAdded = signal<boolean>(false);
  readonly quantity = signal(1);
  readonly activeTab = signal<'details' | 'reviews' | 'shipping'>('details');
  readonly isReviewModalOpen = signal(false);
  readonly userReviewRating = signal(5);
  readonly userReviewComment = signal('');
  readonly isSubmittingReview = signal(false);

  readonly starBreakdown = computed(() => {
    const prod = this.product();
    const avg = prod?.ratingsAverage ? Math.round(prod.ratingsAverage) : 4;

    if (avg >= 5) {
      return [
        { star: 5, percent: 80 },
        { star: 4, percent: 15 },
        { star: 3, percent: 5 },
        { star: 2, percent: 0 },
        { star: 1, percent: 0 }
      ];
    }
    if (avg === 4) {
      return [
        { star: 5, percent: 25 },
        { star: 4, percent: 60 },
        { star: 3, percent: 25 },
        { star: 2, percent: 5 },
        { star: 1, percent: 5 }
      ];
    }
    if (avg === 3) {
      return [
        { star: 5, percent: 10 },
        { star: 4, percent: 25 },
        { star: 3, percent: 50 },
        { star: 2, percent: 10 },
        { star: 1, percent: 5 }
      ];
    }
    return [
      { star: 5, percent: 5 },
      { star: 4, percent: 10 },
      { star: 3, percent: 20 },
      { star: 2, percent: 35 },
      { star: 1, percent: 30 }
    ];
  });

  readonly totalPrice = computed(() => {
    const prod = this.product();
    return prod ? (prod.priceAfterDiscount || prod.price) * this.quantity() : 0;
  });

  readonly isInWishlist = computed(() => {
    const p = this.product();
    const id = p?._id || p?.id || '';
    return this.wishlistService.isInWishlist(id);
  });

  readonly discountPercent = computed(() => {
    const p = this.product();
    if (p && p.priceAfterDiscount && p.priceAfterDiscount < p.price) {
      return Math.round(((p.price - p.priceAfterDiscount) / p.price) * 100);
    }
    return 0;
  });

  ngOnChanges(): void {
    this.productRequest.unsubscribe();
    this.productRequest = new Subscription();
    this.loadProductDetails(this.id(), this.productRequest);
  }

  loadProductDetails(prodId: string, subscriptions: Subscription): void {
    this.isLoading.set(true);
    this.quantity.set(1);
    this.product.set(null);
    this.activeImage.set('');
    this.relatedProducts.set([]);
    this.isRelatedProductsLoading.set(false);

    subscriptions.add(this.productsService.getProductById(prodId).subscribe({
      next: (res) => {
        const prod = res.data;
        this.product.set(prod);
        this.activeImage.set(prod.imageCover);
        this.isLoading.set(false);

        // Fetch related products in the same category
        if (prod.category?._id) {
          this.isRelatedProductsLoading.set(true);
          subscriptions.add(this.productsService.getProducts(1, 10, prod.category._id).subscribe({
            next: (relRes) => {
              const filtered = (relRes.data || []).filter(
                (p) => (p._id || p.id) !== prodId
              ).slice(0, 5);
              this.relatedProducts.set(filtered);
              this.isRelatedProductsLoading.set(false);
            },
            error: () => this.isRelatedProductsLoading.set(false)
          }));
        }
      },
      error: () => {
        this.isLoading.set(false);
      }
    }));
  }

  handleAddToCart(prod: Product): void {
    this.isAddingToCart.set(true);
    from(Array.from({ length: this.quantity() })).pipe(
      concatMap(() => this.cartService.addToCart(prod)),
      finalize(() => this.isAddingToCart.set(false))
    ).subscribe({
      complete: () => {
        this.justAdded.set(true);
        setTimeout(() => this.justAdded.set(false), 2000);
      },
      error: () => this.toastService.show('Could not add item to cart', 'error')
    });
  }

  buyNow(prod: Product): void {
    this.isAddingToCart.set(true);
    from(Array.from({ length: this.quantity() })).pipe(
      concatMap(() => this.cartService.addToCart(prod)),
      finalize(() => this.isAddingToCart.set(false))
    ).subscribe({
      complete: () => this.router.navigate(['/cart']),
      error: () => this.toastService.show('Could not add item to cart', 'error')
    });
  }

  openWriteReview(): void {
    this.userReviewRating.set(5);
    this.userReviewComment.set('');
    this.isReviewModalOpen.set(true);
  }

  closeWriteReview(): void {
    this.isReviewModalOpen.set(false);
  }

  submitReview(): void {
    if (!this.userReviewComment().trim()) {
      this.toastService.show('Please write a short review comment', 'info');
      return;
    }
    this.isSubmittingReview.set(true);
    setTimeout(() => {
      this.isSubmittingReview.set(false);
      this.isReviewModalOpen.set(false);
      this.toastService.show('Thank you! Your review has been submitted.', 'success');
    }, 600);
  }

  decreaseQuantity(): void {
    this.quantity.update((current) => Math.max(1, current - 1));
  }

  increaseQuantity(prod: Product): void {
    this.quantity.update((current) =>
      prod.quantity > 0 ? Math.min(prod.quantity, current + 1) : current
    );
  }

  toggleWishlist(prod: Product): void {
    const id = prod._id || prod.id;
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
