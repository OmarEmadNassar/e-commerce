import { Pipe, PipeTransform } from '@angular/core';
import { Product } from '../../core/models/product.interface';

@Pipe({
  name: 'search',
  standalone: true
})
export class SearchPipe implements PipeTransform {
  transform(products: Product[] | null, term: string): Product[] {
    if (!products) return [];
    if (!term || !term.trim()) return products;

    const normalized = term.toLowerCase().trim();
    return products.filter((product) =>
      product.title.toLowerCase().includes(normalized) ||
      product.category?.name.toLowerCase().includes(normalized)
    );
  }
}
