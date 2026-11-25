import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Order } from '../../core/models/order.interface';
import { AuthService } from '../../core/services/auth.service';
import { OrdersService } from '../../core/services/orders.service';

@Component({
  selector: 'app-orders',
  imports: [RouterLink, DatePipe, DecimalPipe],
  templateUrl: './orders.component.html'
})
export class OrdersComponent implements OnInit {
  private readonly ordersService = inject(OrdersService);
  private readonly authService = inject(AuthService);

  readonly orders = signal<Order[]>([]);
  readonly isLoading = signal<boolean>(true);
  readonly errorMessage = signal('');
  readonly expandedOrderIds = signal<string[]>([]);

  ngOnInit(): void {
    this.loadOrders();
  }

  loadOrders(): void {
    this.isLoading.set(true);
    this.errorMessage.set('');
    const user = this.authService.currentUser();
    const userId = user?._id;
    if (userId) {
      this.ordersService.getUserOrders(userId).subscribe({
        next: (res) => {
          this.orders.set(res || []);
          this.isLoading.set(false);
        },
        error: (error) => {
          this.errorMessage.set(error.error?.message || 'We could not load your orders. Please try again.');
          this.isLoading.set(false);
        }
      });
    } else {
      this.isLoading.set(false);
    }
  }

  getItemCount(order: Order): number {
    return order.cartItems.reduce((count, item) => count + item.count, 0);
  }

  getOrderStatus(order: Order): string {
    if (order.isDelivered) return 'Delivered';
    return order.isPaid ? 'On the way' : 'Processing';
  }

  getOrderStatusClass(order: Order): string {
    if (order.isDelivered) return 'bg-emerald-100 text-emerald-800';
    return order.isPaid ? 'bg-blue-100 text-blue-800' : 'bg-amber-100 text-amber-800';
  }

  isExpanded(orderId: string): boolean {
    return this.expandedOrderIds().includes(orderId);
  }

  toggleDetails(orderId: string): void {
    this.expandedOrderIds.update((ids) =>
      ids.includes(orderId) ? ids.filter((id) => id !== orderId) : [...ids, orderId]
    );
  }
}
