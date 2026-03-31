import { kv } from '@vercel/kv';
import { defaultProducts } from './defaultProducts.js';

const PRODUCTS_KEY = 'florvia:products';

export async function getProducts() {
  const existing = await kv.get(PRODUCTS_KEY);
  if (Array.isArray(existing) && existing.length > 0) return existing;
  await kv.set(PRODUCTS_KEY, defaultProducts);
  return defaultProducts;
}

export async function saveProducts(products) {
  await kv.set(PRODUCTS_KEY, products);
  return products;
}

export async function resetProducts() {
  await kv.set(PRODUCTS_KEY, defaultProducts);
  return defaultProducts;
}
