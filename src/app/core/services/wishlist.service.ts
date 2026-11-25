import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { WishlistActionResponse, WishlistResponse } from '../models/wishlist.interface';

@Injectable({
  providedIn: 'root'
})
export class WishlistService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/wishlist`;

  readonly wishlistCount = signal<number>(0);
  readonly wishlistIds = signal<string[]>([]);

  getWishlist(): Observable<WishlistResponse> {
    return this.http.get<WishlistResponse>(this.apiUrl).pipe(
      tap((res) => {
        this.wishlistCount.set(res.count || 0);
        if (res.data) {
          const ids = res.data.map((item) => item._id || item.id || '');
          this.wishlistIds.set(ids.filter(Boolean));
        }
      })
    );
  }

  addToWishlist(productId: string): Observable<WishlistActionResponse> {
    return this.http.post<WishlistActionResponse>(this.apiUrl, { productId }).pipe(
      tap((res) => {
        if (res.data) {
          this.wishlistIds.set(res.data);
          this.wishlistCount.set(res.data.length);
        }
      })
    );
  }

  removeFromWishlist(productId: string): Observable<WishlistActionResponse> {
    return this.http.delete<WishlistActionResponse>(`${this.apiUrl}/${productId}`).pipe(
      tap((res) => {
        if (res.data) {
          this.wishlistIds.set(res.data);
          this.wishlistCount.set(res.data.length);
        }
      })
    );
  }

  isInWishlist(productId: string): boolean {
    return this.wishlistIds().includes(productId);
  }
}
