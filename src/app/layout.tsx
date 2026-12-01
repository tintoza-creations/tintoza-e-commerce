import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';

export const metadata: Metadata = {
  title: 'TINTOZA — Owner Management Portal',
  description: 'Owner portal for managing inventory, item counts, orders, expenses, clients, and revenue.',
  icons: {
    icon: '/images/logo/logo.png',
    apple: '/images/logo/logo.png',
  },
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
