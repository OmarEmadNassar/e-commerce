export interface PaginationMetadata {
  currentPage: number;
  numberOfPages: number;
  limit: number;
  nextPage?: number;
  prevPage?: number;
}

export interface Category {
  _id: string;
  name: string;
  slug: string;
  image: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Subcategory {
  _id: string;
  name: string;
  slug: string;
  category: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CategoryResponse {
  results: number;
  metadata: PaginationMetadata;
  data: Category[];
}

export interface SingleCategoryResponse {
  data: Category;
}

export interface SubcategoryResponse {
  results: number;
  metadata?: PaginationMetadata;
  data: Subcategory[];
}
