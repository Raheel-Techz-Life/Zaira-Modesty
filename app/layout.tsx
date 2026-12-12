import type { Metadata, Viewport } from 'next';
import { Cormorant_Garamond, Jost } from 'next/font/google';
import { CartProvider } from '@/components/cart-provider';
import './globals.css';

const serif = Cormorant_Garamond({ subsets: ['latin'], weight: ['400', '500', '600'], style: ['normal', 'italic'], variable: '--font-serif', display: 'swap' });
const sans = Jost({ subsets: ['latin'], weight: ['300', '400', '500', '600'], variable: '--font-sans', display: 'swap' });

export const metadata: Metadata = {
  title: 'Zaira Modesty | Hijabs, Accessories & Gift Hampers',
  description: 'Thoughtful hijabs, finishing accessories and gift hampers in easy-to-love colours and comforting fabrics.',
};
export const viewport: Viewport = { themeColor: '#FBF7F2', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`}>
      <body><CartProvider>{children}</CartProvider></body>
    </html>
  );
}
