import { PaginationMetadata } from './category.interface';

export interface Brand {
  _id: string;
  name: string;
  slug: string;
  image: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface BrandResponse {
  results: number;
  metadata: PaginationMetadata;
  data: Brand[];
}

export interface SingleBrandResponse {
  data: Brand;
}
