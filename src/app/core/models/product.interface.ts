import { Brand } from './brand.interface';
import { Category, PaginationMetadata, Subcategory } from './category.interface';
export type { PaginationMetadata };

export interface Product {
  _id: string;
  id?: string;
  sku?: string;
  title: string;
  slug: string;
  description: string;
  quantity: number;
  price: number;
  priceAfterDiscount?: number;
  imageCover: string;
  images: string[];
  category: Category;
  subcategory?: Subcategory[];
  subcategories?: Subcategory[];
  brand: Brand;
  ratingsAverage: number;
  ratingsQuantity: number;
  sold?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProductResponse {
  results: number;
  metadata: PaginationMetadata;
  data: Product[];
}

export interface SingleProductResponse {
  data: Product;
}
