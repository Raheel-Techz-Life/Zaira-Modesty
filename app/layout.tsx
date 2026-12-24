import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import { CartProvider } from '@/components/cart-provider';
import './globals.css';

// Self-hosted (app/fonts) so a Google Fonts hiccup can never break a deploy.
const serif = localFont({
  src: [
    { path: './fonts/BodoniModa-Variable.woff2', weight: '400 600', style: 'normal' },
    { path: './fonts/BodoniModa-Italic-Variable.woff2', weight: '400 600', style: 'italic' },
  ],
  variable: '--font-serif', display: 'swap', fallback: ['Georgia', 'serif'],
});
const sans = localFont({ src: './fonts/Jost-Variable.woff2', weight: '300 600', variable: '--font-sans', display: 'swap', fallback: ['system-ui', 'sans-serif'] });

export const metadata: Metadata = {
  title: 'Zaira Modesty | Abayas, Hijabs & Gift Hampers',
  description: 'Elegant everyday and occasion abayas, matching hijabs, accessories and gift hampers. Flowing fabrics, considered cuts, delivered across India.',
};
export const viewport: Viewport = { themeColor: '#F7F4EE', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`}>
      <body><CartProvider>{children}</CartProvider></body>
    </html>
  );
}
