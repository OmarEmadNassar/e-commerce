import { Component, inject, input, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Brand } from '../../../core/models/brand.interface';
import { Product } from '../../../core/models/product.interface';
import { BrandsService } from '../../../core/services/brands.service';
import { ProductsService } from '../../../core/services/products.service';
import { ProductCardComponent } from '../../../shared/components/product-card/product-card.component';

@Component({
  selector: 'app-brand-details',
  imports: [RouterLink, ProductCardComponent],
  templateUrl: './brand-details.component.html'
})
export class BrandDetailsComponent implements OnInit {
  readonly id = input.required<string>();

  private readonly brandsService = inject(BrandsService);
  private readonly productsService = inject(ProductsService);

  readonly brand = signal<Brand | null>(null);
  readonly products = signal<Product[]>([]);
  readonly isLoading = signal(true);
  readonly isProductsLoading = signal(true);
  readonly errorMessage = signal('');

  ngOnInit(): void {
    this.loadBrandData();
  }

  loadBrandData(): void {
    const brandId = this.id();
    this.isLoading.set(true);
    this.isProductsLoading.set(true);
    this.errorMessage.set('');

    // Fetch single brand details
    this.brandsService.getBrandById(brandId).subscribe({
      next: (res) => {
        this.brand.set(res.data);
        this.isLoading.set(false);
      },
      error: (error) => {
        this.errorMessage.set(error.error?.message || 'Could not load brand details.');
        this.isLoading.set(false);
      }
    });

    // Fetch products belonging to this brand
    this.productsService.getProducts(1, 40, undefined, brandId).subscribe({
      next: (res) => {
        this.products.set(res.data || []);
        this.isProductsLoading.set(false);
      },
      error: () => this.isProductsLoading.set(false)
    });
  }
}
