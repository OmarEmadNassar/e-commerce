import { formatProductSku, getProductSkus } from './product-sku';

describe('formatProductSku', () => {
  it('creates a display SKU from the product ID', () => {
    expect(formatProductSku('abc123')).toBe('SKU-abc123');
  });

  it('returns an empty string when the product has no ID', () => {
    expect(formatProductSku(undefined)).toBe('');
  });

  it('includes both the API SKU and displayed SKU when searching products', () => {
    expect(getProductSkus({ _id: 'abc123', sku: '  STORE-42 ' })).toEqual([
      'STORE-42',
      'SKU-abc123'
    ]);
  });

  it('uses the available product ID when building the displayed SKU', () => {
    expect(getProductSkus({ id: 'abc123' })).toEqual(['SKU-abc123']);
  });
});
