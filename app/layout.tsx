// app/layout.tsx (Enhanced version)
import { ServerApiClient } from '@/lib/api/server';
import { fetchNavbarData } from '@/lib/api/navbar';
import { SessionsPopup } from '@/components/SessionsPopup';
import { AuthProvider } from '@/components/AuthProvider';
import { Header } from '@/components/Header';
import { HeaderSkeleton } from '@/components/HeaderSkeleton';
import { Suspense } from 'react';
import './globals.css';

export const metadata = {
  title: 'Video Player App',
  description: 'Your video streaming platform',
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Initialize guest token on server if needed
  await ServerApiClient.initializeGuestToken();

  // Fetch navbar data in SSR
  const navbarResult = await fetchNavbarData();
  console.log({ navbarResult })
  // Note: We don't fail the entire page if navbar fails
  // The Header component will handle auth issues on client side

  return (
    <html lang="en">
      <body className="min-h-screen bg-gray-50">
        <AuthProvider>
          <Suspense fallback={<HeaderSkeleton />}>
            <Header
              navbarData={navbarResult.data}
              needsAuth={navbarResult.needsAuth}
              needsSessionManagement={navbarResult.needsSessionManagement}
            />
          </Suspense>
          <main className="min-h-[calc(100vh-4rem)]">
            {children}
          </main>
          <SessionsPopup />
        </AuthProvider>
      </body>
    </html>
  );
}