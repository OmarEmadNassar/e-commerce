import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CategoryResponse, SingleCategoryResponse, SubcategoryResponse } from '../models/category.interface';

@Injectable({
  providedIn: 'root'
})
export class CategoriesService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/categories`;

  getCategories(): Observable<CategoryResponse> {
    return this.http.get<CategoryResponse>(this.apiUrl);
  }

  getCategoryById(id: string): Observable<SingleCategoryResponse> {
    return this.http.get<SingleCategoryResponse>(`${this.apiUrl}/${id}`);
  }

  getSubcategories(categoryId: string): Observable<SubcategoryResponse> {
    return this.http.get<SubcategoryResponse>(`${this.apiUrl}/${categoryId}/subcategories`);
  }
}
