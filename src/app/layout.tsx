import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';

export const metadata: Metadata = {
  title: 'TINTOZA — Owner Management App',
  description: 'Owner portal for managing inventory, item counts, products, orders, expenses, clients, and revenue.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'TINTOZA Owner',
  },
  icons: {
    icon: '/images/logo/logo.png',
    apple: '/images/logo/logo.png',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  themeColor: '#4B2E1E',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F8F1E6] text-[#4B2E1E] font-sans antialiased selection:bg-[#E6D5C1] selection:text-[#4B2E1E]">
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
