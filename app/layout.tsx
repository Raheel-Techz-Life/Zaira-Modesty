import type { Metadata } from 'next';
import { CartProvider } from '@/components/cart-provider';
import './globals.css';
export const metadata: Metadata = {
  title: 'Zaira Modesty | Hijabs for Your Everyday',
  description: 'Thoughtful hijabs, easy-to-love colours and comforting textures for every version of your day. Find your everyday hijab at Zaira Modesty.',
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en" data-scroll-behavior="smooth"><body><CartProvider>{children}</CartProvider></body></html>;
}
