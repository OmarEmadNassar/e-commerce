import { HttpClient } from '@angular/common/http';
import { inject, Injectable, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CheckoutSessionResponse, Order, ShippingAddress } from '../models/order.interface';

@Injectable({
  providedIn: 'root'
})
export class OrdersService {
  private readonly http = inject(HttpClient);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly apiUrl = `${environment.apiUrl}/orders`;

  createCashOrder(cartId: string, shippingAddress: ShippingAddress): Observable<any> {
    return this.http.post(`${this.apiUrl}/${cartId}`, { shippingAddress });
  }

  createCheckoutSession(cartId: string, shippingAddress: ShippingAddress): Observable<CheckoutSessionResponse> {
    let returnUrl = 'http://localhost:4200';
    if (isPlatformBrowser(this.platformId)) {
      returnUrl = window.location.origin;
    }
    return this.http.post<CheckoutSessionResponse>(
      `${this.apiUrl}/checkout-session/${cartId}?url=${encodeURIComponent(returnUrl)}`,
      { shippingAddress }
    );
  }

  getUserOrders(userId: string): Observable<Order[]> {
    return this.http.get<Order[]>(`${this.apiUrl}/user/${userId}`);
  }
}
