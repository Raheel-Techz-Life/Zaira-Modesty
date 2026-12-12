export type ProductKind = 'hijab' | 'accessory' | 'hamper';

export const PRODUCT_KINDS: { value: ProductKind; label: string; plural: string }[] = [
  { value: 'hijab', label: 'Hijab', plural: 'Hijabs' },
  { value: 'accessory', label: 'Accessory', plural: 'Accessories' },
  { value: 'hamper', label: 'Gift hamper', plural: 'Gift hampers' },
];

export type Product = {
  id: string;
  slug: string;
  name: string;
  category: string;
  kind: ProductKind;
  price: number;
  compareAt?: number;
  description: string;
  color: string;
  pattern: string;
  fabric: string;
  wearInstructions: string;
  careInstructions: string;
  tags: string[];
  badge?: string;
  image: string;
  gallery: string[];
  bundleProductIds: string[];
  inStock: boolean;
  createdAt?: string;
};

export const money = (amount: number) => `₹${amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
export const moneyPaise = (paise: number) => money(paise / 100);
