import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { BrandResponse, SingleBrandResponse } from '../models/brand.interface';

@Injectable({
  providedIn: 'root'
})
export class BrandsService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/brands`;

  getBrands(): Observable<BrandResponse> {
    return this.http.get<BrandResponse>(this.apiUrl);
  }

  getBrandById(id: string): Observable<SingleBrandResponse> {
    return this.http.get<SingleBrandResponse>(`${this.apiUrl}/${id}`);
  }
}
