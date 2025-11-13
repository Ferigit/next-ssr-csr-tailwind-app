// components/AuthProvider.tsx
'use client';

import { useEffect } from 'react';
import { useAuthStore } from '@/lib/store/auth-store';
import { ClientApiClient } from '@/lib/api/client';

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const checkAuth = useAuthStore((state) => state.checkAuth);

    useEffect(() => {
        // Check authentication status
        checkAuth();

        // Initialize guest token if needed (client-side fallback)
        ClientApiClient.initializeGuestToken();
    }, [checkAuth]);

    return <>{children}</>;
}