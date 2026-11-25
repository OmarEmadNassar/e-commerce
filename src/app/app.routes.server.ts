import { RenderMode, ServerRoute } from '@angular/ssr';

export const serverRoutes: ServerRoute[] = [
  {
    path: 'product/:id',
    renderMode: RenderMode.Server
  },
  {
    path: 'products/:id',
    renderMode: RenderMode.Server
  },
  {
    path: 'categories/:id',
    renderMode: RenderMode.Server
  },
  {
    path: 'category/:id',
    renderMode: RenderMode.Server
  },
  {
    path: 'brands/:id',
    renderMode: RenderMode.Server
  },
  {
    path: 'brand/:id',
    renderMode: RenderMode.Server
  },
  {
    path: 'checkout/:cartId',
    renderMode: RenderMode.Client
  },
  {
    path: 'search',
    renderMode: RenderMode.Client
  },
  {
    path: 'cart',
    renderMode: RenderMode.Client
  },
  {
    path: 'wishlist',
    renderMode: RenderMode.Client
  },
  {
    path: 'allorders',
    renderMode: RenderMode.Client
  },
  {
    path: '**',
    renderMode: RenderMode.Prerender
  }
];
