import { HttpClient } from '@angular/common/http';
import { inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Observable, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CartData, CartItem, CartResponse } from '../models/cart.interface';
import { Product } from '../models/product.interface';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class CartService {
  private readonly http = inject(HttpClient);
  private readonly authService = inject(AuthService);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly apiUrl = `${environment.baseUrl}/api/v2/cart`;

  readonly cartCount = signal<number>(0);
  readonly cartId = signal<string>('');
  readonly cartData = signal<CartData | null>(null);
  private readonly couponApiUrl = `${this.apiUrl}/applyCoupon`;

  constructor() {
    this.initCart();
  }

  private initCart(): void {
    if (!isPlatformBrowser(this.platformId)) return;

    if (this.authService.getToken()) {
      this.getCart().subscribe({ error: () => {} });
    } else {
      this.loadGuestCart();
    }
  }

  // --- GUEST CART HELPERS (LocalStorage) ---
  private getLocalGuestCart(): CartData {
    if (!isPlatformBrowser(this.platformId)) {
      return { _id: 'guest', cartOwner: 'guest', products: [], totalCartPrice: 0 };
    }
    const saved = localStorage.getItem('guestCart');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        // fallback
      }
    }
    return { _id: 'guest', cartOwner: 'guest', products: [], totalCartPrice: 0 };
  }

  private saveLocalGuestCart(cart: CartData): void {
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem('guestCart', JSON.stringify(cart));
    }
    this.cartData.set(cart);
    const count = cart.products.reduce((acc, item) => acc + item.count, 0);
    this.cartCount.set(count);
    this.cartId.set('guest');
  }

  private loadGuestCart(): void {
    const cart = this.getLocalGuestCart();
    this.cartData.set(cart);
    const count = cart.products.reduce((acc, item) => acc + item.count, 0);
    this.cartCount.set(count);
    this.cartId.set('guest');
  }

  // --- PUBLIC CART API METHODS ---
  getCart(): Observable<CartResponse> {
    if (this.authService.getToken()) {
      return this.http.get<CartResponse>(this.apiUrl).pipe(
        tap((res) => {
          this.cartCount.set(res.numOfCartItems || 0);
          this.cartId.set(res.cartId || res.data?._id || '');
          this.cartData.set(res.data);
        })
      );
    } else {
      const guestCart = this.getLocalGuestCart();
      const count = guestCart.products.reduce((acc, item) => acc + item.count, 0);
      const res: CartResponse = {
        status: 'success',
        numOfCartItems: count,
        cartId: 'guest',
        data: guestCart
      };
      this.cartData.set(guestCart);
      this.cartCount.set(count);
      this.cartId.set('guest');
      return of(res);
    }
  }

  addToCart(productOrId: string | Product): Observable<CartResponse> {
    if (this.authService.getToken()) {
      const productId = typeof productOrId === 'string' ? productOrId : (productOrId._id || productOrId.id || '');
      return this.http.post<CartResponse>(this.apiUrl, { productId }).pipe(
        tap((res) => {
          this.cartCount.set(res.numOfCartItems || 0);
          this.cartId.set(res.cartId || res.data?._id || '');
          this.cartData.set(res.data);
        })
      );
    } else {
      // Guest Cart addition
      const guestCart = this.getLocalGuestCart();
      const productId = typeof productOrId === 'string' ? productOrId : (productOrId._id || productOrId.id || '');
      const existing = guestCart.products.find((p) => (p.product._id || p.product.id) === productId);

      if (existing) {
        existing.count += 1;
      } else {
        const itemProduct = typeof productOrId === 'string'
          ? { _id: productOrId, title: 'Product', imageCover: '', ratingsAverage: 0 }
          : {
              _id: productOrId._id || productOrId.id || '',
              title: productOrId.title,
              sku: productOrId.sku,
              imageCover: productOrId.imageCover,
              category: productOrId.category,
              ratingsAverage: productOrId.ratingsAverage
            };

        const price = typeof productOrId === 'string' ? 0 : (productOrId.priceAfterDiscount || productOrId.price);

        guestCart.products.push({
          _id: productId,
          count: 1,
          price: price,
          product: itemProduct
        });
      }

      guestCart.totalCartPrice = guestCart.products.reduce((acc, p) => acc + (p.price * p.count), 0);
      this.saveLocalGuestCart(guestCart);

      const count = guestCart.products.reduce((acc, p) => acc + p.count, 0);
      return of({
        status: 'success',
        message: 'Product added successfully to guest cart',
        numOfCartItems: count,
        cartId: 'guest',
        data: guestCart
      });
    }
  }

  updateQuantity(productId: string, count: number): Observable<CartResponse> {
    if (count <= 0) {
      return this.removeItem(productId);
    }

    if (this.authService.getToken()) {
      return this.http.put<CartResponse>(`${this.apiUrl}/${productId}`, { count }).pipe(
        tap((res) => {
          this.cartCount.set(res.numOfCartItems || 0);
          this.cartData.set(res.data) ;
        })
      );
    } else {
      const guestCart = this.getLocalGuestCart();
      const item = guestCart.products.find((p) => (p.product._id || p.product.id) === productId);
      if (item) {
        item.count = count;
        guestCart.totalCartPrice = guestCart.products.reduce((acc, p) => acc + (p.price * p.count), 0);
        this.saveLocalGuestCart(guestCart);
      }
      return of({
        status: 'success',
        numOfCartItems: guestCart.products.reduce((acc, p) => acc + p.count, 0),
        cartId: 'guest',
        data: guestCart
      });
    }
  }

  removeItem(productId: string): Observable<CartResponse> {
    if (this.authService.getToken()) {
      return this.http.delete<CartResponse>(`${this.apiUrl}/${productId}`).pipe(
        tap((res) => {
          this.cartCount.set(res.numOfCartItems || 0);
          this.cartData.set(res.data);
        })
      );
    } else {
      const guestCart = this.getLocalGuestCart();
      guestCart.products = guestCart.products.filter((p) => (p.product._id || p.product.id) !== productId);
      guestCart.totalCartPrice = guestCart.products.reduce((acc, p) => acc + (p.price * p.count), 0);
      this.saveLocalGuestCart(guestCart);

      return of({
        status: 'success',
        numOfCartItems: guestCart.products.reduce((acc, p) => acc + p.count, 0),
        cartId: 'guest',
        data: guestCart
      });
    }
  }

  clearCart(): Observable<any> {
    if (this.authService.getToken()) {
      return this.http.delete(this.apiUrl).pipe(
        tap(() => {
          this.cartCount.set(0);
          this.cartId.set('');
          this.cartData.set(null);
        })
      );
    } else {
      const emptyCart: CartData = { _id: 'guest', cartOwner: 'guest', products: [], totalCartPrice: 0 };
      this.saveLocalGuestCart(emptyCart);
      return of({ message: 'Guest cart cleared' });
    }
  }

  applyCoupon(coupon: string): Observable<CartResponse> {
    if (!this.authService.getToken()) {
      return of({
        status: 'fail',
        message: 'Please log in to apply a coupon',
        numOfCartItems: this.cartCount(),
        data: this.cartData() || { _id: 'guest', cartOwner: 'guest', products: [], totalCartPrice: 0 }
      });
    }

    return this.http.put<CartResponse>(this.couponApiUrl, { coupon }).pipe(
      tap((res) => {
        this.cartCount.set(res.numOfCartItems || res.data?.products?.reduce((sum, item) => sum + item.count, 0) || 0);
        this.cartId.set(res.cartId || res.data?._id || this.cartId());
        this.cartData.set(res.data);
      })
    );
  }

  // Sync Guest Cart into Backend upon login
  syncGuestCartToBackend(): void {
    if (!isPlatformBrowser(this.platformId) || !this.authService.getToken()) return;

    const guestCart = this.getLocalGuestCart();
    if (guestCart.products.length > 0) {
      guestCart.products.forEach((item) => {
        const id = item.product._id || item.product.id;
        if (id) {
          this.addToCart(id).subscribe({ error: () => {} });
        }
      });
      localStorage.removeItem('guestCart');
    }
  }
}
