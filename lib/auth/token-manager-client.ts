// lib/auth/token-manager-client.ts
'use client';

import { getCookie, setCookie, deleteCookie } from 'cookies-next';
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
}

export class TokenManagerClient {
    static getToken(): string | null {
        return getCookie(TOKEN_KEY) as string | null;
    }

    static setToken(token: string, isGuest: boolean = false): void {
        const options: CookieOptions = {
            maxAge: ONE_YEAR,
            path: '/',
            sameSite: 'lax',
            secure: process.env.NODE_ENV === 'production',
        };

        setCookie(TOKEN_KEY, token, options);
        setCookie('token_type', isGuest ? 'guest' : 'user', options);
        console.log('Token saved:', { isGuest, tokenLength: token.length });
    }

    static deleteToken(): void {
        deleteCookie(TOKEN_KEY);
        deleteCookie('token_type');
        console.log('Token deleted');
    }

    static getCredentials(): LoginCredentials | null {
        const creds = getCookie(CREDENTIALS_KEY);
        console.log('Getting credentials from cookie:', creds ? 'Found' : 'Not found');

        if (!creds) return null;

        try {
            const parsed = JSON.parse(creds as string);
            console.log('Credentials parsed successfully:', { username: parsed.username });
            return parsed;
        } catch (error) {
            console.error('Failed to parse credentials:', error);
            return null;
        }
    }

    static setCredentials(credentials: LoginCredentials): void {
        const options: CookieOptions = {
            maxAge: ONE_YEAR,
            path: '/',
            sameSite: 'lax',
            secure: process.env.NODE_ENV === 'production',
        };

        const credentialsString = JSON.stringify(credentials);
        setCookie(CREDENTIALS_KEY, credentialsString, options);
        console.log('Credentials saved:', {
            username: credentials.username,
            cookieValue: credentialsString
        });

        // Verify the save
        setTimeout(() => {
            const saved = getCookie(CREDENTIALS_KEY);
            console.log('Credentials verification:', saved ? 'Success' : 'Failed');
        }, 100);
    }

    static deleteCredentials(): void {
        deleteCookie(CREDENTIALS_KEY);
        console.log('Credentials deleted');
    }

    static isGuest(): boolean {
        const tokenType = getCookie('token_type');
        return tokenType === 'guest';
    }
}