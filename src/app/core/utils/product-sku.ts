export function formatProductSku(productIdentifier: string | null | undefined): string {
  // Original API SKU path, when available: return productIdentifier?.trim() || '';
  const id = productIdentifier?.trim();
  return id ? `SKU-${id}` : '';
}

export function getProductSkus(product: {
  sku?: string;
  _id?: string;
  id?: string;
}): string[] {
  return [product.sku?.trim(), formatProductSku(product._id || product.id)].filter(
    (sku): sku is string => !!sku
  );
}
