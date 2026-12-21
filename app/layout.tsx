import type { Metadata } from 'next';
import '@fontsource-variable/dm-sans';
import '@fontsource-variable/manrope';
import { themeBoot } from './theme';
import './ward.css';

export const metadata: Metadata = {
  title: 'WARD — Everyday payments',
  description: 'An interactive UPI-inspired payments demo. Wallet, Activity, Receive, Details.',
  icons: { icon: '/mark.svg' },
};

export default function Layout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en-IN" data-theme="dark" suppressHydrationWarning>
    <head><script dangerouslySetInnerHTML={{ __html: themeBoot }} /></head>
    <body>{children}</body>
  </html>;
}
