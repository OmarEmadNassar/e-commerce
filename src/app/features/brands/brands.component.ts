import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Brand } from '../../core/models/brand.interface';
import { BrandsService } from '../../core/services/brands.service';

@Component({
  selector: 'app-brands',
  imports: [RouterLink],
  templateUrl: './brands.component.html'
})
export class BrandsComponent implements OnInit {
  private readonly brandsService = inject(BrandsService);

  readonly brands = signal<Brand[]>([]);
  readonly isLoading = signal<boolean>(true);

  ngOnInit(): void {
    this.brandsService.getBrands().subscribe({
      next: (res) => {
        this.brands.set(res.data || []);
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false)
    });
  }
}
