export function formatProductSku(productIdentifier: string | null | undefined): string {
  // Original API SKU path, when available: return productIdentifier?.trim() || '';
  const id = productIdentifier?.trim();
  return id ? `SKU-${id}` : '';
}
