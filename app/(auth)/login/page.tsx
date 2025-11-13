// app/login/page.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/store/auth-store';
import { useSessionStore } from '@/lib/auth/session-manager';
import { AuthService } from '@/lib/auth/auth-service';
import { TokenManagerClient } from '@/lib/auth/token-manager-client';

export default function LoginPage() {
  const router = useRouter();
  const login = useAuthStore((state) => state.login);
  const { setShowSessionsPopup, setSessions, setTempToken, setTriggeredFrom } = useSessionStore();
  
  const [credentials, setCredentials] = useState({ username: '', password: '' });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      // Save credentials BEFORE login attempt
      TokenManagerClient.setCredentials(credentials);
      
      const result = await login(credentials);

      if (result.success) {
        console.log('Login successful, redirecting to home...');
        router.push('/home');
        router.refresh();
      } else if (result.sessionsExceeded && result.tempToken) {
        console.log('Sessions exceeded, showing popup from login page');
        
        // Mark that popup was triggered from login page
        setTriggeredFrom('login');
        
        // Store the temp token for device list and replacement
        setTempToken(result.tempToken);
        
        // Fetch sessions using the temp token from 412 response
        const sessions = await AuthService.getDevices(result.tempToken);
        setSessions(sessions);
        setShowSessionsPopup(true);
      } else if (result.sessionsExceeded) {
        setError('Sessions exceeded but no token received. Please try again.');
      } else {
        // Login failed - remove the credentials we just saved
        TokenManagerClient.deleteCredentials();
        setError('Login failed. Please check your credentials.');
      }
    } catch (err) {
      // On error, remove the credentials we saved
      TokenManagerClient.deleteCredentials();
      setError('An error occurred. Please try again.');
      console.error('Login error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <form onSubmit={handleSubmit} className="bg-white p-8 rounded-lg shadow-md w-full max-w-md">
        <h1 className="text-2xl font-bold mb-6">Login</h1>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        <div className="mb-4">
          <label className="block text-gray-700 mb-2">Username</label>
          <input
            type="text"
            value={credentials.username}
            onChange={(e) => setCredentials({ ...credentials, username: e.target.value })}
            className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          />
        </div>

        <div className="mb-6">
          <label className="block text-gray-700 mb-2">Password</label>
          <input
            type="password"
            value={credentials.password}
            onChange={(e) => setCredentials({ ...credentials, password: e.target.value })}
            className="w-full px-3 py-2 border rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          />
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full bg-blue-500 text-white py-2 rounded hover:bg-blue-600 disabled:bg-gray-400 disabled:cursor-not-allowed"
        >
          {isLoading ? 'Logging in...' : 'Login'}
        </button>
      </form>
    </div>
  );
}