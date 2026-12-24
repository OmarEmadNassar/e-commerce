import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Brand } from '../../core/models/brand.interface';
import { Category } from '../../core/models/category.interface';
import { Product } from '../../core/models/product.interface';
import { BrandsService } from '../../core/services/brands.service';
import { CartService } from '../../core/services/cart.service';
import { CategoriesService } from '../../core/services/categories.service';
import { ProductsService } from '../../core/services/products.service';
import { ProductCardComponent } from '../../shared/components/product-card/product-card.component';
import { ToastService } from '../../core/services/toast.service';
import { getProductSkus } from '../../core/utils/product-sku';

@Component({
  selector: 'app-search',
  imports: [RouterLink, FormsModule, ProductCardComponent, CurrencyPipe],
  templateUrl: './search.component.html'
})
export class SearchComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly productsService = inject(ProductsService);
  private readonly categoriesService = inject(CategoriesService);
  private readonly brandsService = inject(BrandsService);
  readonly cartService = inject(CartService);
  private readonly toastService = inject(ToastService);

  readonly query = signal<string>('');
  readonly searchInput = signal<string>('');

  readonly allProducts = signal<Product[]>([]);
  readonly categories = signal<Category[]>([]);
  readonly brands = signal<Brand[]>([]);

  readonly selectedCategoryIds = signal<string[]>([]);
  readonly selectedBrandIds = signal<string[]>([]);
  readonly minPrice = signal<number | null>(null);
  readonly maxPrice = signal<number | null>(null);
  readonly sortBy = signal<'relevance' | 'price-asc' | 'price-desc' | 'rating'>('relevance');
  readonly viewMode = signal<'grid' | 'list'>('grid');

  readonly isLoading = signal(true);
  readonly isCategoriesLoading = signal(true);
  readonly isBrandsLoading = signal(true);

  readonly filteredProducts = computed(() => {
    let list = [...this.allProducts()];
    const q = this.query().toLowerCase().trim();
    const selectedCats = this.selectedCategoryIds();
    const selectedBrs = this.selectedBrandIds();
    const min = this.minPrice();
    const max = this.maxPrice();
    const sort = this.sortBy();

    // 1. Search Query Filter (Checks title, brand, category, and description)
    if (q) {
      const terms = q.split(/\s+/).filter(Boolean);
      list = list.filter((p) => {
        const title = (p.title || '').toLowerCase();
        const catName = (p.category?.name || '').toLowerCase();
        const brandName = (p.brand?.name || '').toLowerCase();
        const desc = (p.description || '').toLowerCase();
        const sku = getProductSkus(p).join(' ').toLowerCase();
        const combined = `${title} ${catName} ${brandName} ${desc} ${sku}`;

        // Match if all or any key terms appear
        return terms.every((term) => combined.includes(term)) || title.includes(q);
      });
    }

    // 2. Categories Filter (Multi-select)
    if (selectedCats.length > 0) {
      list = list.filter((p) => selectedCats.includes(p.category?._id));
    }

    // 3. Brands Filter (Multi-select)
    if (selectedBrs.length > 0) {
      list = list.filter((p) => selectedBrs.includes(p.brand?._id));
    }

    // 4. Min Price Filter
    if (min !== null && !isNaN(min) && min > 0) {
      list = list.filter((p) => (p.priceAfterDiscount || p.price) >= min);
    }

    // 5. Max Price Filter
    if (max !== null && !isNaN(max) && max > 0) {
      list = list.filter((p) => (p.priceAfterDiscount || p.price) <= max);
    }

    // 6. Sorting
    if (sort === 'price-asc') {
      list.sort((a, b) => (a.priceAfterDiscount || a.price) - (b.priceAfterDiscount || b.price));
    } else if (sort === 'price-desc') {
      list.sort((a, b) => (b.priceAfterDiscount || b.price) - (a.priceAfterDiscount || a.price));
    } else if (sort === 'rating') {
      list.sort((a, b) => (b.ratingsAverage || 0) - (a.ratingsAverage || 0));
    }

    return list;
  });

  readonly hasActiveFilters = computed(() => {
    return (
      this.selectedCategoryIds().length > 0 ||
      this.selectedBrandIds().length > 0 ||
      this.minPrice() !== null ||
      this.maxPrice() !== null ||
      !!this.query().trim()
    );
  });

  ngOnInit(): void {
    // Listen to query params
    this.route.queryParamMap.subscribe((params) => {
      const q = params.get('q') || '';
      this.query.set(q);
      this.searchInput.set(q);
    });

    this.loadInitialData();
  }

  loadInitialData(): void {
    this.isLoading.set(true);

    // Fetch products
    this.productsService.getProducts(1, 50).subscribe({
      next: (res) => {
        this.allProducts.set(res.data || []);
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false)
    });

    // Fetch categories
    this.categoriesService.getCategories().subscribe({
      next: (res) => {
        this.categories.set(res.data || []);
        this.isCategoriesLoading.set(false);
      },
      error: () => this.isCategoriesLoading.set(false)
    });

    // Fetch brands
    this.brandsService.getBrands().subscribe({
      next: (res) => {
        this.brands.set(res.data || []);
        this.isBrandsLoading.set(false);
      },
      error: () => this.isBrandsLoading.set(false)
    });
  }

  handleSearchSubmit(): void {
    const term = this.searchInput().trim();
    this.router.navigate(['/search'], {
      queryParams: { q: term || null }
    });
  }

  toggleCategory(id: string): void {
    this.selectedCategoryIds.update((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    );
  }

  isCategorySelected(id: string): boolean {
    return this.selectedCategoryIds().includes(id);
  }

  toggleBrand(id: string): void {
    this.selectedBrandIds.update((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    );
  }

  isBrandSelected(id: string): boolean {
    return this.selectedBrandIds().includes(id);
  }

  setQuickPrice(max: number): void {
    this.minPrice.set(null);
    this.maxPrice.set(max);
  }

  clearSearchQuery(): void {
    this.router.navigate(['/search'], {
      queryParams: { q: null }
    });
  }

  clearAllFilters(): void {
    this.selectedCategoryIds.set([]);
    this.selectedBrandIds.set([]);
    this.minPrice.set(null);
    this.maxPrice.set(null);
    this.sortBy.set('relevance');
    this.searchInput.set('');
    this.router.navigate(['/search'], { queryParams: {} });
  }

  getCategoryName(id: string): string {
    return this.categories().find((c) => c._id === id)?.name || 'Category';
  }

  getBrandName(id: string): string {
    return this.brands().find((b) => b._id === id)?.name || 'Brand';
  }

  addToCart(product: Product): void {
    this.cartService.addToCart(product).subscribe({
      next: () => this.toastService.show(`Added ${product.title} to your cart`, 'success'),
      error: () => this.toastService.show('Failed to add product to cart', 'error')
    });
  }
}
