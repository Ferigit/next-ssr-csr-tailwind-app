// lib/auth/token-manager-server.ts
import { getCookie, setCookie, deleteCookie } from 'cookies-next';
import { cookies } from 'next/headers';
import type { LoginCredentials } from '@/types/auth.types';

const TOKEN_KEY = 'auth_token';
const CREDENTIALS_KEY = 'user_credentials';
const ONE_YEAR = 365 * 24 * 60 * 60;

interface CookieOptions {
    maxAge?: number;
    expires?: Date;
    path?: string;
    domain?: string;
    secure?: boolean;
    httpOnly?: boolean;
    sameSite?: 'strict' | 'lax' | 'none' | boolean;
    cookies?: () => any;
}

export class TokenManagerServer {
    static async getToken(): Promise<string | null> {
        const cookieStore = await cookies();
        return getCookie(TOKEN_KEY, { cookies: () => cookieStore as any }) as string | null;
    }

    static async setToken(token: string, isGuest: boolean = false): Promise<void> {
        const cookieStore = await cookies();
        const options: CookieOptions = {
            cookies: () => cookieStore,
            maxAge: ONE_YEAR,
            path: '/',
            sameSite: 'lax',
            secure: process.env.NODE_ENV === 'production',
        };

        setCookie(TOKEN_KEY, token, options);
        setCookie('token_type', isGuest ? 'guest' : 'user', options);
    }

    static async deleteToken(): Promise<void> {
        const cookieStore = await cookies();
        deleteCookie(TOKEN_KEY, { cookies: () => cookieStore as any });
        deleteCookie('token_type', { cookies: () => cookieStore as any });
    }

    static async getCredentials(): Promise<LoginCredentials | null> {
        const cookieStore = await cookies();
        const creds = getCookie(CREDENTIALS_KEY, { cookies: () => cookieStore as any });
        if (!creds) return null;

        try {
            return JSON.parse(creds as string);
        } catch {
            return null;
        }
    }

    static async setCredentials(credentials: LoginCredentials): Promise<void> {
        const cookieStore = await cookies();
        const options: CookieOptions = {
            cookies: () => cookieStore,
            maxAge: ONE_YEAR,
            path: '/',
            sameSite: 'lax',
            secure: process.env.NODE_ENV === 'production',
            httpOnly: true,
        };

        setCookie(CREDENTIALS_KEY, JSON.stringify(credentials), options);
    }

    static async deleteCredentials(): Promise<void> {
        const cookieStore = await cookies();
        deleteCookie(CREDENTIALS_KEY, { cookies: () => cookieStore as any });
    }

    static async isGuest(): Promise<boolean> {
        const cookieStore = await cookies();
        const tokenType = getCookie('token_type', { cookies: () => cookieStore as any });
        return tokenType === 'guest';
    }
}