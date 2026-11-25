import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Category, Subcategory } from '../../../core/models/category.interface';
import { Product } from '../../../core/models/product.interface';
import { CategoriesService } from '../../../core/services/categories.service';
import { ProductsService } from '../../../core/services/products.service';
import { ProductCardComponent } from '../../../shared/components/product-card/product-card.component';

@Component({
  selector: 'app-category-details',
  imports: [RouterLink, ProductCardComponent],
  templateUrl: './category-details.component.html'
})
export class CategoryDetailsComponent implements OnInit {
  readonly id = input.required<string>();

  private readonly categoriesService = inject(CategoriesService);
  private readonly productsService = inject(ProductsService);

  readonly category = signal<Category | null>(null);
  readonly subcategories = signal<Subcategory[]>([]);
  readonly products = signal<Product[]>([]);
  readonly selectedSubcategoryId = signal<string | null>(null);

  readonly isLoading = signal(true);
  readonly isProductsLoading = signal(true);
  readonly errorMessage = signal('');

  // Only subcategories that belong to this category (filtered from API + products)
  readonly availableSubcategories = computed(() => {
    const categoryId = this.id();
    const subMap = new Map<string, { _id: string; name: string }>();

    // 1. From the subcategories API response for this category
    this.subcategories()
      .filter((s) => s.category === categoryId)
      .forEach((s) => subMap.set(s._id, { _id: s._id, name: s.name }));

    // 2. Also ensure any subcategory found on this category's products is included
    this.products().forEach((p) => {
      const subs = p.subcategory || p.subcategories || [];
      subs.forEach((sub: any) => {
        if (sub && sub._id && !subMap.has(sub._id)) {
          subMap.set(sub._id, { _id: sub._id, name: sub.name });
        }
      });
    });

    return Array.from(subMap.values());
  });

  // Filter products by selected subcategory (supports both .subcategory and .subcategories)
  readonly filteredProducts = computed(() => {
    const list = this.products();
    const subId = this.selectedSubcategoryId();
    if (!subId) return list;

    return list.filter((p) => {
      const subs = p.subcategory || p.subcategories || [];
      return Array.isArray(subs) && subs.some((s: any) => s._id === subId || s.id === subId);
    });
  });

  ngOnInit(): void {
    this.loadCategoryData();
  }

  loadCategoryData(): void {
    const categoryId = this.id();
    this.isLoading.set(true);
    this.isProductsLoading.set(true);
    this.errorMessage.set('');
    this.selectedSubcategoryId.set(null);

    // Fetch single category details
    this.categoriesService.getCategoryById(categoryId).subscribe({
      next: (res) => {
        this.category.set(res.data);
        this.isLoading.set(false);
      },
      error: (error) => {
        this.errorMessage.set(error.error?.message || 'Could not load category details.');
        this.isLoading.set(false);
      }
    });

    // Fetch subcategories
    this.categoriesService.getSubcategories(categoryId).subscribe({
      next: (res) => {
        this.subcategories.set(res.data || []);
      },
      error: () => {}
    });

    // Fetch products belonging to this category
    this.productsService.getProducts(1, 40, categoryId).subscribe({
      next: (res) => {
        this.products.set(res.data || []);
        this.isProductsLoading.set(false);
      },
      error: () => this.isProductsLoading.set(false)
    });
  }

  selectSubcategory(subcategoryId: string | null): void {
    if (this.selectedSubcategoryId() === subcategoryId) {
      this.selectedSubcategoryId.set(null);
    } else {
      this.selectedSubcategoryId.set(subcategoryId);
    }
  }

  getSubcategoryProductCount(subcategoryId: string): number {
    return this.products().filter((p) => {
      const subs = p.subcategory || p.subcategories || [];
      return Array.isArray(subs) && subs.some((s: any) => s._id === subcategoryId || s.id === subcategoryId);
    }).length;
  }
}
