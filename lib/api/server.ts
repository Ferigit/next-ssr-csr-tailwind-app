// lib/api/server.ts
import { TokenManagerServer } from '../auth/token-manager-server';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'https://api.yourapp.com';

interface ApiOptions extends RequestInit {
    skipAuth?: boolean;
}

export class ServerApiClient {
    private static async getAuthHeaders(): Promise<HeadersInit> {
        const token = await TokenManagerServer.getToken();

        if (!token) {
            return {};
        }

        return {
            'Authorization': `Bearer ${token}`,
        };
    }

    // New: Try auto-login on server side when token expires
    private static async tryAutoLogin(): Promise<{ success: boolean; token?: string }> {
        const credentials = await TokenManagerServer.getCredentials();

        if (!credentials) {
            console.log('SSR: No credentials found for auto-login');
            return { success: false };
        }

        console.log('SSR: Attempting auto-login...');

        try {
            const response = await fetch(`${API_BASE_URL}/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(credentials),
                cache: 'no-store',
            });

            // If 412, we can't handle it on server - need client intervention
            if (response.status === 412) {
                console.log('SSR: Auto-login got 412 (sessions exceeded) - needs client handling');
                return { success: false };
            }

            if (!response.ok) {
                console.error('SSR: Auto-login failed with status:', response.status);
                return { success: false };
            }

            const data = await response.json();
            const headerToken = response.headers.get('Authorization');
            const token = data.token || (headerToken ? headerToken.replace('Bearer ', '') : undefined);

            if (token) {
                console.log('SSR: Auto-login successful, saving new token');
                await TokenManagerServer.setToken(token, false);
                return { success: true, token };
            }

            return { success: false };
        } catch (error) {
            console.error('SSR: Auto-login error:', error);
            return { success: false };
        }
    }

    static async fetch<T>(
        endpoint: string,
        options: ApiOptions = {}
    ): Promise<{
        data?: T;
        error?: string;
        needsAuth?: boolean;
        needsSessionManagement?: boolean; // New flag for client-side session handling
    }> {
        const { skipAuth, ...fetchOptions } = options;

        try {
            const headers: HeadersInit = {
                'Content-Type': 'application/json',
                ...fetchOptions.headers,
            };

            if (!skipAuth) {
                const authHeaders = await this.getAuthHeaders();
                Object.assign(headers, authHeaders);
            }
            console.log('ssr url', `${API_BASE_URL}${endpoint}`)
            const response = await fetch(`${API_BASE_URL}${endpoint}`, {
                ...fetchOptions,
                headers,
                cache: 'no-store',
            });

            // Handle 401 - Token expired
            if (response.status === 401) {
                console.log('SSR: Token expired (401) - attempting auto-login');

                const autoLoginResult = await this.tryAutoLogin();

                if (autoLoginResult.success && autoLoginResult.token) {
                    // Retry the original request with new token
                    console.log('SSR: Auto-login successful, retrying request...');

                    const retryHeaders: HeadersInit = {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${autoLoginResult.token}`,
                        ...fetchOptions.headers,
                    };

                    const retryResponse = await fetch(`${API_BASE_URL}${endpoint}`, {
                        ...fetchOptions,
                        headers: retryHeaders,
                        cache: 'no-store',
                    });

                    if (retryResponse.ok) {
                        const data = await retryResponse.json();
                        return { data };
                    } else {
                        console.error('SSR: Retry request failed:', retryResponse.status);
                        return { error: `Retry failed: ${retryResponse.status}` };
                    }
                } else {
                    // Auto-login failed or got 412 - need client-side handling
                    console.log('SSR: Auto-login failed - flagging for client-side handling');
                    return { needsSessionManagement: true };
                }
            }

            if (!response.ok) {
                throw new Error(`API error: ${response.status}`);
            }

            const data = await response.json();
            return { data };
        } catch (error) {
            console.error('Server API error:', error);
            return { error: error instanceof Error ? error.message : 'Unknown error' };
        }
    }

    static async initializeGuestToken(): Promise<void> {
        const existingToken = await TokenManagerServer.getToken();

        if (existingToken) {
            return;
        }

        try {
            const response = await fetch(`${API_BASE_URL}/vodaod/homes/webLanding/1/0/20`, {
                cache: 'no-store',
            });

            if (response.ok) {
                const guestToken = response.headers.get('Authorization');

                if (guestToken) {
                    const token = guestToken.replace('Bearer ', '');
                    await TokenManagerServer.setToken(token, true);
                }
            }
        } catch (error) {
            console.error('Failed to initialize guest token:', error);
        }
    }

    static async fetchMultiple<T extends Record<string, string>>(
        endpoints: T
    ): Promise<{
        [K in keyof T]: {
            data?: any;
            error?: string;
            needsAuth?: boolean;
            needsSessionManagement?: boolean;
        }
    }> {
        const entries = Object.entries(endpoints);
        const promises = entries.map(([key, endpoint]) =>
            this.fetch(endpoint as string).then(result => ({ key, result }))
        );

        const results = await Promise.all(promises);

        const output: any = {};
        results.forEach(({ key, result }) => {
            output[key] = result;
        });

        return output;
    }
}