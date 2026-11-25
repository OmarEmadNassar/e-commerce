import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { CartService } from '../../../core/services/cart.service';
import { CategoriesService } from '../../../core/services/categories.service';
import { WishlistService } from '../../../core/services/wishlist.service';
import { MatButtonModule } from '@angular/material/button';

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive, FormsModule, MatButtonModule],
  styles: [`
    :host {
      display: block;
      position: sticky;
      top: 0;
      z-index: 50;
    }
  `],
  templateUrl: './navbar.component.html'
})
export class NavbarComponent {
  readonly authService = inject(AuthService);
  readonly cartService = inject(CartService);
  readonly wishlistService = inject(WishlistService);
  private readonly categoriesService = inject(CategoriesService);
  private readonly router = inject(Router);

  readonly isMobileMenuOpen = signal<boolean>(false);
  readonly isUserMenuOpen = signal<boolean>(false);
  readonly isCategoriesOpen = signal<boolean>(false);
  readonly isCategoriesLoading = signal(true);
  readonly categoriesError = signal('');
  readonly searchKeyword = signal<string>('');
  readonly categories = signal<any[]>([]);

  constructor() {
    this.categoriesService.getCategories().subscribe({
      next: (res) => {
        this.categories.set((res.data || []).slice(0, 8));
        this.isCategoriesLoading.set(false);
      },
      error: (error) => {
        this.categoriesError.set(error.error?.message || 'Categories could not be loaded.');
        this.isCategoriesLoading.set(false);
      }
    });
  }

  handleSearch(): void {
    const term = this.searchKeyword().trim();
    this.searchKeyword.set(term);
    this.router.navigate(['/search'], {
      queryParams: { q: term || null }
    });
    this.isMobileMenuOpen.set(false);
  }
}
