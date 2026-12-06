import type {Metadata} from 'next';
import { DM_Sans, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { FirebaseErrorBoundary } from '@/components/FirebaseErrorBoundary';

const dmSans = DM_Sans({ subsets: ['latin'], variable: '--font-sans' });
const plusJakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-display' });

export const metadata: Metadata = {
  title: 'AsterDrive - Modern Cloud Storage & Sync',
  description: 'Secure cloud storage, backup, and sync for all your files.',
  openGraph: {
    title: 'AsterDrive - Modern Cloud Storage & Sync',
    description: 'Secure cloud storage, backup, and sync for all your files.',
  },
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="en" suppressHydrationWarning className={`${dmSans.variable} ${plusJakarta.variable}`}>
      <body className="font-sans antialiased text-slate-100 bg-[#0c0e14] min-h-screen" suppressHydrationWarning>
        <FirebaseErrorBoundary>{children}</FirebaseErrorBoundary>
      </body>
    </html>
  );
}
