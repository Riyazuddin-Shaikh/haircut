import type { Metadata } from 'next';
import Navbar from '@/components/Navbar/Navbar';
import HFooter from '@/components/Footer/H-footer';
import './globals.css';

export const metadata: Metadata = {
  title: 'HairCut3D Salon',
  description: 'Modern hair & beard salon',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <Navbar />
        {children}
        <HFooter />
      </body>
    </html>
  );
}