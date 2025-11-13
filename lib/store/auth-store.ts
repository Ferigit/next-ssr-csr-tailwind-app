// lib/store/auth-store.ts
'use client';

import { create } from 'zustand';
import { TokenManagerClient } from '../auth/token-manager-client';
import { AuthService } from '../auth/auth-service';
import type { LoginCredentials } from '@/types/auth.types';

interface AuthState {
    isAuthenticated: boolean;
    isGuest: boolean;
    isLoading: boolean;

    login: (credentials: LoginCredentials) => Promise<{
        success: boolean;
        sessionsExceeded?: boolean;
        tempToken?: string;
    }>;
    logout: () => Promise<void>;
    checkAuth: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
    isAuthenticated: false,
    isGuest: true,
    isLoading: true,

    login: async (credentials) => {
        const result = await AuthService.login(credentials);
        console.log('call login result:', result);
        if (result.success && result.token) {
            TokenManagerClient.setToken(result.token, false);
            // Note: Credentials should already be saved by the caller before login attempt
            // But we ensure they're saved here as well for consistency
            TokenManagerClient.setCredentials(credentials);

            set({
                isAuthenticated: true,
                isGuest: false,
            });

            return { success: true };
        }

        if (result.sessionsExceeded) {
            // Don't save credentials here - they should already be saved by the caller
            return {
                success: false,
                sessionsExceeded: true,
                tempToken: result.tempToken
            };
        }

        // Login failed - credentials should be removed by the caller
        return { success: false };
    },

    logout: async () => {
        await AuthService.logout();
        set({
            isAuthenticated: false,
            isGuest: true,
        });
        if (typeof window !== 'undefined') {
            window.location.href = '/home';
        }
    },

    checkAuth: () => {
        const token = TokenManagerClient.getToken();
        const isGuest = TokenManagerClient.isGuest();

        set({
            isAuthenticated: !!token && !isGuest,
            isGuest: isGuest || !token,
            isLoading: false,
        });
    },
}));