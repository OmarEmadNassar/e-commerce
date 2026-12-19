import { formatProductSku } from './product-sku';

describe('formatProductSku', () => {
  it('creates a display SKU from the product ID', () => {
    expect(formatProductSku('abc123')).toBe('SKU-abc123');
  });

  it('returns an empty string when the product has no ID', () => {
    expect(formatProductSku(undefined)).toBe('');
  });
});
