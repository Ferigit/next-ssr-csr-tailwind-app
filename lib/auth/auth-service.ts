// lib/auth/auth-service.ts
import { TokenManagerClient } from './token-manager-client';
import type { LoginCredentials, Session, AuthResponse } from '@/types/auth.types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || 'https://api.yourapp.com';

export class AuthService {
  static async login(credentials: LoginCredentials): Promise<{ 
    success: boolean; 
    token?: string; 
    sessionsExceeded?: boolean;
    tempToken?: string; // Token from 412 response for fetching devices
  }> {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(credentials),
      });

      // Handle 412 - Sessions exceeded
      if (response.status === 412) {
        // Extract token from Authorization header for device list API
        const tempToken = response.headers.get('Authorization');
        const token = tempToken ? tempToken.replace('Bearer ', '') : undefined;
        
        return { 
          success: false, 
          sessionsExceeded: true,
          tempToken: token 
        };
      }

      if (!response.ok) {
        throw new Error('Login failed');
      }

      const data: AuthResponse = await response.json();
      
      // Also check for token in Authorization header as fallback
      const headerToken = response.headers.get('Authorization');
      const token = data.token || (headerToken ? headerToken.replace('Bearer ', '') : undefined);
      
      return { success: true, token };
    } catch (error) {
      console.error('Login error:', error);
      return { success: false };
    }
  }

  static async getDevices(token?: string): Promise<Session[]> {
    // Use provided token or fall back to stored token
    const authToken = token || TokenManagerClient.getToken();
    
    if (!authToken) {
      console.error('No token available for fetching devices');
      return [];
    }
    
    try {
      const response = await fetch(`${API_BASE_URL}/auth/devices`, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch devices');
      }

      return await response.json();
    } catch (error) {
      console.error('Get devices error:', error);
      return [];
    }
  }

  static async replaceDevice(deviceId: string, token?: string): Promise<boolean> {
    // Use provided token or fall back to stored token
    const authToken = token || TokenManagerClient.getToken();
    
    if (!authToken) {
      console.error('No token available for replacing device');
      return false;
    }
    
    try {
      const response = await fetch(`${API_BASE_URL}/auth/devices/${deviceId}/replace`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${authToken}`,
        },
      });

      return response.ok;
    } catch (error) {
      console.error('Replace device error:', error);
      return false;
    }
  }

  static async autoLogin(): Promise<{ 
    success: boolean; 
    token?: string; 
    sessionsExceeded?: boolean;
    tempToken?: string;
  }> {
    const credentials = TokenManagerClient.getCredentials();
    
    if (!credentials) {
      return { success: false };
    }

    return await this.login(credentials);
  }

  static async fetchGuestToken(): Promise<string | null> {
    try {
      const response = await fetch(`${API_BASE_URL}/vodaod/homes/webLanding/1/0/20`);
      
      if (!response.ok) {
        throw new Error('Failed to fetch guest token');
      }

      const guestToken = response.headers.get('Authorization');
      
      if (guestToken) {
        return guestToken.replace('Bearer ', '');
      }

      return null;
    } catch (error) {
      console.error('Fetch guest token error:', error);
      return null;
    }
  }

  static async logout(): Promise<void> {
    TokenManagerClient.deleteToken();
    TokenManagerClient.deleteCredentials();
  }
}