import {
  AfterViewInit,
  Component,
  computed,
  CUSTOM_ELEMENTS_SCHEMA,
  DestroyRef,
  ElementRef,
  inject,
  OnInit,
  signal,
  ViewChild
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Category } from '../../core/models/category.interface';
import { Product } from '../../core/models/product.interface';
import { CategoriesService } from '../../core/services/categories.service';
import { ProductsService } from '../../core/services/products.service';
import { ProductCardComponent } from '../../shared/components/product-card/product-card.component';
import { MatButtonModule } from '@angular/material/button';
import { getProductSkus } from '../../core/utils/product-sku';
import type { Swiper } from 'swiper';

type SwiperElementWithInstance = HTMLElement & { swiper: Swiper };

@Component({
  selector: 'app-home',
  imports: [FormsModule, RouterLink, ProductCardComponent, MatButtonModule],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './home.component.html'
})
export class HomeComponent implements OnInit, AfterViewInit {
  private readonly productsService = inject(ProductsService);
  private readonly categoriesService = inject(CategoriesService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  @ViewChild('heroSwiper') private heroSwiper?: ElementRef<SwiperElementWithInstance>;
  @ViewChild('promoBanners') private promoBanners?: ElementRef<HTMLElement>;
  @ViewChild('newsletterSection') private newsletterSection?: ElementRef<HTMLElement>;

  readonly products = signal<Product[]>([]);
  readonly categories = signal<Category[]>([]);
  readonly isLoading = signal<boolean>(true);
  readonly isCategoriesLoading = signal(true);
  readonly promoBannersVisible = signal(false);
  readonly newsletterVisible = signal(false);
  readonly searchQuery = signal<string>('');
  readonly selectedCategory = signal<string>('all');

  readonly filteredProducts = computed(() => {
    let result = this.products();
    const query = this.searchQuery().toLowerCase().trim();
    const cat = this.selectedCategory();

    if (cat !== 'all') {
      result = result.filter((p) => p.category?._id === cat);
    }

    if (query) {
      result = result.filter((p) =>
        p.title.toLowerCase().includes(query) ||
        p.category?.name.toLowerCase().includes(query) ||
        getProductSkus(p).some((sku) => sku.toLowerCase().includes(query))
      );
    }

    return result;
  });

  ngOnInit(): void {
    this.loadData();
  }

  ngAfterViewInit(): void {
    this.revealWhenVisible(
      this.promoBanners?.nativeElement,
      () => this.promoBannersVisible.set(true)
    );
    this.revealWhenVisible(
      this.newsletterSection?.nativeElement,
      () => this.newsletterVisible.set(true)
    );
  }

  private revealWhenVisible(target: HTMLElement | undefined, reveal: () => void): void {
    if (!target || typeof IntersectionObserver === 'undefined') {
      reveal();
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting) {
        reveal();
        observer.disconnect();
      }
    }, { threshold: 0.15 });

    observer.observe(target);
    this.destroyRef.onDestroy(() => observer.disconnect());
  }

  private loadData(): void {
    this.isLoading.set(true);
    this.isCategoriesLoading.set(true);

    this.categoriesService.getCategories().subscribe({
      next: (res) => {
        this.categories.set(res.data || []);
        this.isCategoriesLoading.set(false);
      },
      error: () => this.isCategoriesLoading.set(false)
    });

    this.productsService.getProducts(1, 40).subscribe({
      next: (res) => {
        this.products.set(res.data || []);
        this.isLoading.set(false);
      },
      error: () => {
        this.isLoading.set(false);
      }
    });
  }

  filterByCategory(categoryId: string): void {
    if (this.selectedCategory() === categoryId) {
      this.selectedCategory.set('all');
    } else {
      this.selectedCategory.set(categoryId);
    }
  }

  searchFeaturedProducts(): void {
    const term = this.searchQuery().trim();
    this.searchQuery.set(term);
    this.router.navigate(['/search'], {
      queryParams: { q: term || null }
    });
  }

  resetFilters(): void {
    this.searchQuery.set('');
    this.selectedCategory.set('all');
  }

  showPreviousHeroSlide(): void {
    const swiper = this.heroSwiper?.nativeElement.swiper;
    if (swiper && !swiper.destroyed) {
      swiper.slidePrev();
    }
  }

  showNextHeroSlide(): void {
    const swiper = this.heroSwiper?.nativeElement.swiper;
    if (swiper && !swiper.destroyed) {
      swiper.slideNext();
    }
  }

  showPreviousCategory(element: SwiperElementWithInstance): void {
    const swiper = element.swiper;
    if (swiper && !swiper.destroyed) {
      swiper.slidePrev();
    }
  }

  showNextCategory(element: SwiperElementWithInstance): void {
    const swiper = element.swiper;
    if (swiper && !swiper.destroyed) {
      swiper.slideNext();
    }
  }
}
