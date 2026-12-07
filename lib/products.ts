export type Product = {
  id: string;
  slug: string;
  name: string;
  category: string;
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
  inStock: boolean;
  published?: boolean;
};
