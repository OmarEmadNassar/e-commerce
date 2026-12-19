export interface CartProduct {
  _id: string;
  id?: string;
  sku?: string;
  title: string;
  imageCover: string;
  category?: {
    _id: string;
    name: string;
    slug?: string;
    image?: string;
  };
  brand?: {
    _id: string;
    name: string;
    slug?: string;
    image?: string;
  };
  ratingsAverage?: number;
}

export interface CartItem {
  _id: string;
  count: number;
  price: number;
  product: CartProduct;
}

export interface CartData {
  _id: string;
  cartOwner: string;
  products: CartItem[];
  totalCartPrice: number;
  totalPriceAfterDiscount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CartResponse {
  status: string;
  message?: string;
  numOfCartItems?: number;
  cartId?: string;
  data: CartData;
}
