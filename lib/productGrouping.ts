export interface GroupableProduct {
  id: string;
  name?: string;
  title?: string;
  image_url: string;
  category?: string;
  price?: number;
  color_variants?: Array<{ colorName: string; imageUrl: string; imageUrls?: string[] }>;
}

export interface ProductVariant {
  colorName: string;
  imageUrl: string;
  productId: string;
  name: string;
  price?: number;
  category?: string;
  imageUrls?: string[];
}

export interface ProductGroup<T extends GroupableProduct> {
  key: string;
  representative: T;
  variants: ProductVariant[];
}

const COLOR_WORDS = [
  'multicolor',
  'navy',
  'cream',
  'beige',
  'purple',
  'orange',
  'yellow',
  'brown',
  'pink',
  'white',
  'black',
  'green',
  'grey',
  'gray',
  'blue',
  'red',
];

export function extractColor(name?: string): string | undefined {
  if (!name) return undefined;
  const normalized = name.toLowerCase();
  return COLOR_WORDS.find((color) =>
    new RegExp(`(^|[^a-z])${color}([^a-z]|$)`, 'i').test(normalized)
  );
}

export function getModelKey(name?: string, title?: string): string {
  const source = name || title || '';
  let normalized = source.toLowerCase();
  for (const color of COLOR_WORDS) {
    normalized = normalized.replace(new RegExp(`(^|[^a-z])${color}([^a-z]|$)`, 'gi'), ' ');
  }
  return normalized
    .replace(/[-_/|]+/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function getProductVariants<T extends GroupableProduct>(product: T): ProductVariant[] {
  const name = product.name || product.title || 'Piece';
  if (product.color_variants && product.color_variants.length > 0) {
    return product.color_variants.map((variant) => ({
      colorName: variant.colorName,
      imageUrl: variant.imageUrl,
      productId: product.id,
      name,
      price: product.price,
      category: product.category,
      imageUrls: variant.imageUrls,
    }));
  }

  return [{
    colorName: extractColor(name) || 'Default',
    imageUrl: product.image_url,
    productId: product.id,
    name,
    price: product.price,
    category: product.category,
    imageUrls: [product.image_url],
  }];
}

export function groupProducts<T extends GroupableProduct>(products: T[]): Array<ProductGroup<T>> {
  const groups = new Map<string, ProductGroup<T>>();

  for (const product of products) {
    const key = getModelKey(product.name, product.title) || product.id;
    const existing = groups.get(key);
    const variants = getProductVariants(product);

    if (existing) {
      existing.variants.push(...variants);
    } else {
      groups.set(key, {
        key,
        representative: product,
        variants,
      });
    }
  }

  return Array.from(groups.values());
}
