import { Component, computed, effect, inject, input, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Category, PaginationMetadata } from '../../core/models/category.interface';
import { Product } from '../../core/models/product.interface';
import { CategoriesService } from '../../core/services/categories.service';
import { ProductsService } from '../../core/services/products.service';
import { ProductCardComponent } from '../../shared/components/product-card/product-card.component';
import { MatButtonModule } from '@angular/material/button';
import { getProductSkus } from '../../core/utils/product-sku';

@Component({
  selector: 'app-products',
  imports: [FormsModule, ProductCardComponent, MatButtonModule],
  templateUrl: './products.component.html'
})
export class ProductsComponent implements OnInit {
  readonly search = input<string>();
  readonly category = input<string>();
  readonly brand = input<string>();

  private readonly productsService = inject(ProductsService);
  private readonly categoriesService = inject(CategoriesService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly products = signal<Product[]>([]);
  readonly categories = signal<Category[]>([]);
  readonly metadata = signal<PaginationMetadata | null>(null);
  readonly currentPage = signal<number>(1);
  readonly isLoading = signal<boolean>(true);

  readonly searchQuery = signal<string>('');
  readonly selectedCategory = signal<string>('all');
  readonly selectedBrand = signal<string>('all');
  readonly sortBy = signal<'default' | 'price-asc' | 'price-desc' | 'rating'>('default');

  readonly selectedCategoryName = computed(() =>
    this.categories().find((category) => category._id === this.selectedCategory())?.name ?? ''
  );
  readonly productsPageTitle = computed(() => {
    if (this.searchQuery().trim()) {
      return 'Search Results';
    }

    if (this.selectedCategoryName()) {
      return this.selectedCategoryName();
    }

    if (this.selectedCategory() !== 'all') {
      return 'Category Products';
    }

    return this.brand() ? 'Brand Products' : 'All Products';
  });
  readonly productsPageDescription = computed(() => {
    const query = this.searchQuery().trim();
    if (query) {
      return `Products matching "${query}"`;
    }

    const categoryName = this.selectedCategoryName();
    if (categoryName) {
      return `Explore our ${categoryName} collection`;
    }

    if (this.selectedCategory() !== 'all') {
      return 'Explore products in this category';
    }

    return this.brand()
      ? 'Explore products from this brand'
      : 'Explore our complete product collection';
  });

  constructor() {
    effect(() => {
      const term = this.search() ?? '';
      const categoryId = this.category() ?? '';
      const brandId = this.brand() ?? '';

      this.searchQuery.set(term);
      this.selectedCategory.set(categoryId || 'all');
      this.selectedBrand.set(brandId || 'all');
      this.loadProducts(1, term, categoryId, brandId);
    });
  }

  readonly filteredAndSortedProducts = computed(() => {
    let list = [...this.products()];
    const query = this.searchQuery().toLowerCase().trim();
    const cat = this.selectedCategory();
    const br = this.selectedBrand();
    const sort = this.sortBy();

    // Category filter
    if (cat !== 'all') {
      list = list.filter((p) => p.category?._id === cat);
    }

    // Brand filter
    if (br !== 'all') {
      list = list.filter((p) => p.brand?._id === br);
    }

    // Search filter
    if (query) {
      list = list.filter((p) =>
        p.title.toLowerCase().includes(query) ||
        p.category?.name.toLowerCase().includes(query) ||
        getProductSkus(p).some((sku) => sku.toLowerCase().includes(query))
      );
    }

    // Sorting
    if (sort === 'price-asc') {
      list.sort((a, b) => (a.priceAfterDiscount || a.price) - (b.priceAfterDiscount || b.price));
    } else if (sort === 'price-desc') {
      list.sort((a, b) => (b.priceAfterDiscount || b.price) - (a.priceAfterDiscount || a.price));
    } else if (sort === 'rating') {
      list.sort((a, b) => b.ratingsAverage - a.ratingsAverage);
    }

    return list;
  });

  ngOnInit(): void {
    this.loadCategories();
  }

  loadCategories(): void {
    this.categoriesService.getCategories().subscribe({
      next: (res) => this.categories.set(res.data || []),
      error: () => {}
    });
  }

  loadProducts(
    page: number,
    keyword = this.searchQuery().trim(),
    categoryId = this.category() ?? '',
    brandId = this.brand() ?? ''
  ): void {
    this.isLoading.set(true);
    this.currentPage.set(page);

    this.productsService.getProducts(
      page,
      40,
      categoryId || undefined,
      brandId || undefined,
      keyword || undefined
    ).subscribe({
      next: (res) => {
        this.products.set(res.data || []);
        this.metadata.set(res.metadata);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
      }
    });
  }

  changePage(page: number): void {
    this.loadProducts(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  searchProducts(): void {
    const term = this.searchQuery().trim();
    this.searchQuery.set(term);
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { search: term || null },
      queryParamsHandling: 'merge'
    });
  }

  clearSearch(): void {
    this.searchQuery.set('');
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { search: null },
      queryParamsHandling: 'merge'
    });
  }

  resetFilters(): void {
    this.clearSearch();
    this.selectedCategory.set('all');
    this.selectedBrand.set('all');
    this.sortBy.set('default');
  }
}
