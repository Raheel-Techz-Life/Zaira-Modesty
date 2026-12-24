export type ProductKind = 'abaya' | 'hijab' | 'accessory' | 'hamper';
export const PRODUCT_KIND_VALUES = ['abaya', 'hijab', 'accessory', 'hamper'] as const;

export const PRODUCT_KINDS: { value: ProductKind; label: string; plural: string }[] = [
  { value: 'abaya', label: 'Abaya', plural: 'Abayas' },
  { value: 'hijab', label: 'Hijab', plural: 'Hijabs & scarves' },
  { value: 'accessory', label: 'Accessory', plural: 'Accessories' },
  { value: 'hamper', label: 'Gift hamper', plural: 'Gift hampers' },
];

/** Common abaya size sets the owner can pick in one tap. Lengths are in inches. */
export const SIZE_PRESETS: { label: string; sizes: string[] }[] = [
  { label: 'Lengths 52–60', sizes: ['52', '54', '56', '58', '60'] },
  { label: 'S – XXL', sizes: ['S', 'M', 'L', 'XL', 'XXL'] },
  { label: 'Free size', sizes: [] },
];

/** General abaya length guide (height → length in inches), shown on product pages. */
export const LENGTH_GUIDE: { height: string; length: string }[] = [
  { height: "4'10\" – 5'0\"", length: '52' },
  { height: "5'1\" – 5'3\"", length: '54' },
  { height: "5'4\" – 5'6\"", length: '56' },
  { height: "5'7\" – 5'9\"", length: '58' },
  { height: "5'10\" and above", length: '60' },
];

/** Cleans an owner-entered size list: trimmed, unique, short, at most 12. */
export function normaliseSizes(input: unknown): string[] {
  const list = Array.isArray(input) ? input : typeof input === 'string' ? input.split(',') : [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of list) {
    const size = String(raw).trim().replace(/\s+/g, ' ').slice(0, 12);
    if (!size || seen.has(size.toLowerCase())) continue;
    seen.add(size.toLowerCase());
    out.push(size);
    if (out.length >= 12) break;
  }
  return out;
}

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
  /** Sizes customers must choose from. Empty means one size / free size. */
  sizes: string[];
  inStock: boolean;
  createdAt?: string;
};

export const money = (amount: number) => `₹${amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
export const moneyPaise = (paise: number) => money(paise / 100);
