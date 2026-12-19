import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';

export const routes: Routes = [
  { path: '', redirectTo: '/home', pathMatch: 'full' },

  // Auth Layout (Guest only for login/register)
  {
    path: '',
    loadComponent: () =>
      import('./layout/auth-layout/auth-layout.component').then((m) => m.AuthLayoutComponent),
    children: [
      {
        path: 'login',
        canActivate: [guestGuard],
        loadComponent: () =>
          import('./features/auth/login/login.component').then((m) => m.LoginComponent),
        title: 'FreshCart - Login'
      },
      {
        path: 'register',
        canActivate: [guestGuard],
        loadComponent: () =>
          import('./features/auth/register/register.component').then((m) => m.RegisterComponent),
        title: 'FreshCart - Register'
      },
      {
        path: 'forgot-password',
        canActivate: [guestGuard],
        loadComponent: () =>
          import('./features/auth/forgot-password/forgot-password.component').then(
            (m) => m.ForgotPasswordComponent
          ),
        title: 'FreshCart - Forgot Password'
      }
    ]
  },

  // Main Layout (Public browsing for Home, Products, Cart, etc.)
  {
    path: '',
    loadComponent: () =>
      import('./layout/main-layout/main-layout.component').then((m) => m.MainLayoutComponent),
    children: [
      {
        path: 'home',
        loadComponent: () =>
          import('./features/home/home.component').then((m) => m.HomeComponent),
        title: 'FreshCart - Home'
      },
      {
        path: 'products',
        loadComponent: () =>
          import('./features/products/products.component').then((m) => m.ProductsComponent),
        title: 'FreshCart - Products'
      },
      {
        path: 'product/:id',
        loadComponent: () =>
          import('./features/products/product-details/product-details.component').then(
            (m) => m.ProductDetailsComponent
          ),
        title: 'FreshCart - Product Details'
      },
      {
        path: 'products/:id',
        loadComponent: () =>
          import('./features/products/product-details/product-details.component').then(
            (m) => m.ProductDetailsComponent
          ),
        title: 'FreshCart - Product Details'
      },
      {
        path: 'search',
        loadComponent: () =>
          import('./features/search/search.component').then((m) => m.SearchComponent),
        title: 'FreshCart - Search Results'
      },
      {
        path: 'categories',
        loadComponent: () =>
          import('./features/categories/categories.component').then((m) => m.CategoriesComponent),
        title: 'FreshCart - Categories'
      },
      {
        path: 'categories/:id',
        loadComponent: () =>
          import('./features/categories/category-details/category-details.component').then(
            (m) => m.CategoryDetailsComponent
          ),
        title: 'FreshCart - Category Details'
      },
      {
        path: 'category/:id',
        redirectTo: 'categories/:id',
        pathMatch: 'full'
      },
      {
        path: 'brands',
        loadComponent: () =>
          import('./features/brands/brands.component').then((m) => m.BrandsComponent),
        title: 'FreshCart - Brands'
      },
      {
        path: 'brands/:id',
        loadComponent: () =>
          import('./features/brands/brand-details/brand-details.component').then(
            (m) => m.BrandDetailsComponent
          ),
        title: 'FreshCart - Brand Details'
      },
      {
        path: 'brand/:id',
        redirectTo: 'brands/:id',
        pathMatch: 'full'
      },
      {
        path: 'contact',
        loadComponent: () =>
          import('./features/contact/contact.component').then((m) => m.ContactComponent),
        title: 'FreshCart - Contact Support'
      },
      {
        path: 'cart',

        loadComponent: () =>
          import('./features/cart/cart.component').then((m) => m.CartComponent),
        title: 'FreshCart - Shopping Cart'
      },
      {
        path: 'account',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/account/account.component').then((m) => m.AccountComponent),
        title: 'FreshCart - My Account'
      },
      {
        path: 'wishlist',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/wishlist/wishlist.component').then((m) => m.WishlistComponent),
        title: 'FreshCart - My Wishlist'
      },
      {
        path: 'checkout/:cartId',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/checkout/checkout.component').then((m) => m.CheckoutComponent),
        title: 'FreshCart - Checkout'
      },
      {
        path: 'allorders',
        canActivate: [authGuard],
        loadComponent: () =>
          import('./features/orders/orders.component').then((m) => m.OrdersComponent),
        title: 'FreshCart - Order History'
      },
      {
        path: 'orders',
        redirectTo: 'allorders',
        pathMatch: 'full'
      },
      {
        path: '**',
        loadComponent: () =>
          import('./features/not-found/not-found.component').then((m) => m.NotFoundComponent),
        title: 'FreshCart - 404 Not Found'
      }
    ]
  }
];
