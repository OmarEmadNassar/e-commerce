import { CartItem } from './cart.interface';
import { User } from './auth.interface';

export interface ShippingAddress {
  details: string;
  phone: string;
  city: string;
}

export interface Order {
  _id: string;
  id?: number;
  user: User;
  cartItems: CartItem[];
  taxPrice: number;
  shippingPrice: number;
  totalOrderPrice: number;
  paymentMethodType: 'cash' | 'card';
  isPaid: boolean;
  isDelivered: boolean;
  paidAt?: string;
  createdAt: string;
  updatedAt: string;
  shippingAddress?: ShippingAddress;
}

export interface CheckoutSessionResponse {
  status: string;
  session: {
    url: string;
    success_url?: string;
    cancel_url?: string;
  };
}
