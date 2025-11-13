// lib/api/client.ts
'use client';

import { TokenManagerClient } from '../auth/token-manager-client';
import { AuthService } from '../auth/auth-service';
import { useSessionStore } from '../auth/session-manager';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'https://api.yourapp.com';

interface ApiOptions extends RequestInit {
  skipAuth?: boolean;
  skipRetry?: boolean;
}

export class ClientApiClient {
  private static async handleTokenExpiry(
    endpoint: string,
    options: ApiOptions
  ): Promise<any> {
    console.log('CSR: Token expired (401), attempting auto-login...');

    const loginResult = await AuthService.autoLogin();

    // Case 1: Auto-login successful - retry request
    if (loginResult.success && loginResult.token) {
      console.log('CSR: Auto-login successful, saving token and retrying request');
      TokenManagerClient.setToken(loginResult.token, false);
      return await this.fetch(endpoint, { ...options, skipRetry: true });
    }

    // Case 2: Sessions exceeded - show popup
    if (loginResult.sessionsExceeded && loginResult.tempToken) {
      console.log('CSR: Auto-login got 412 (sessions exceeded), showing popup...');
      
      // Fetch sessions with temp token from 412 response
      const sessions = await AuthService.getDevices(loginResult.tempToken);
      
      const store = useSessionStore.getState();
      store.setSessions(sessions);
      store.setTempToken(loginResult.tempToken);
      store.setTriggeredFrom('app'); // Mark as triggered from app
      store.setShowSessionsPopup(true);
      
      // Store the pending request to retry after session replacement
      store.setPendingRequest(() => this.fetch(endpoint, options));
      
      throw new Error('SESSIONS_EXCEEDED');
    }

    // Case 3: Auto-login failed (no credentials or other error)
    console.error('CSR: Auto-login failed - no credentials or error');
    throw new Error('AUTH_REQUIRED');
  }

  static async fetch<T>(
    endpoint: string,
    options: ApiOptions = {}
  ): Promise<T> {
    const { skipAuth, skipRetry, ...fetchOptions } = options;

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...fetchOptions.headers,
    };

    if (!skipAuth) {
      const token = TokenManagerClient.getToken();
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }
    }

    try {
      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...fetchOptions,
        headers,
      });

      if (response.status === 401 && !skipRetry) {
        return await this.handleTokenExpiry(endpoint, options);
      }

      if (response.status === 412) {
        throw new Error('SESSIONS_EXCEEDED');
      }

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Client API error:', error);
      throw error;
    }
  }

  static async initializeGuestToken(): Promise<void> {
    const existingToken = TokenManagerClient.getToken();
    
    if (existingToken) {
      return;
    }

    const guestToken = await AuthService.fetchGuestToken();
    
    if (guestToken) {
      TokenManagerClient.setToken(guestToken, true);
    }
  }
}