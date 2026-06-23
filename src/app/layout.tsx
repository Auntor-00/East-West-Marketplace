import type { Metadata } from 'next';
import './globals.css';
import Navbar from '@/components/Navbar';
import Notifications from '@/components/Notifications';

export const metadata: Metadata = {
  title: 'East West Marketplace - Campus Secondhand Marketplace',
  description: 'A secure, closed-ecosystem secondhand marketplace exclusively for East West University students.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-50">
        <Navbar />
        <Notifications />
        <main className="min-h-[calc(100vh-4rem)]">
          {children}
        </main>
      </body>
    </html>
  );
}
