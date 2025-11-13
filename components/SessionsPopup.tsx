// components/SessionsPopup.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSessionStore } from '@/lib/auth/session-manager';
import { useAuthStore } from '@/lib/store/auth-store';
import { AuthService } from '@/lib/auth/auth-service';
import { TokenManagerClient } from '@/lib/auth/token-manager-client';

export function SessionsPopup() {
  const router = useRouter();
  const { 
    showSessionsPopup, 
    sessions, 
    pendingRequest, 
    tempToken,
    triggeredFrom, // Get the origin
    setShowSessionsPopup, 
    reset 
  } = useSessionStore();
  const { login } = useAuthStore();
  const [isReplacing, setIsReplacing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!showSessionsPopup) return null;

  const handleReplaceSession = async (deviceId: string) => {
    setIsReplacing(true);
    setError(null);

    try {
      console.log('Popup: Starting session replacement for device:', deviceId);
      
      // Step 1: Verify credentials exist
      const credentials = TokenManagerClient.getCredentials();

      if (!credentials) {
        console.error('Popup: Credentials not found in cookies');
        setError('Session expired. Please login again.');
        setIsReplacing(false);
        
        setTimeout(() => {
          reset();
          window.location.href = '/login';
        }, 2000);
        return;
      }

      console.log('Popup: Credentials found:', { username: credentials.username });

      // Step 2: Replace the device using temp token from 412 response
      console.log('Popup: Calling replace device API...');
      const replaceSuccess = await AuthService.replaceDevice(
        deviceId, 
        tempToken || undefined
      );

      if (!replaceSuccess) {
        console.error('Popup: Replace device API failed');
        setError('Failed to replace session. Please try again.');
        setIsReplacing(false);
        return;
      }

      console.log('Popup: Session replaced successfully');

      // Step 3: Login again with stored credentials
      console.log('Popup: Attempting login with stored credentials...');
      const loginResult = await login(credentials);

      // Case 1: Login successful
      if (loginResult.success) {
        console.log('Popup: Login successful after session replacement');
        console.log('Popup: Triggered from:', triggeredFrom);
        
        // Close popup
        reset();
        
        // Handle redirect based on where popup was triggered from
        if (triggeredFrom === 'login') {
          // If triggered from login page, redirect to home
          console.log('Popup: Redirecting to home page...');
          router.push('/');
          router.refresh();
        } else {
          // If triggered from app (token expiry), execute pending request if any
          if (pendingRequest) {
            console.log('Popup: Executing pending request...');
            try {
              await pendingRequest();
            } catch (err) {
              console.error('Popup: Pending request failed:', err);
            }
          }
          
          // Reload the page to refresh all data
          console.log('Popup: Reloading page...');
          window.location.reload();
        }
        return;
      }

      // Case 2: Still sessions exceeded
      if (loginResult.sessionsExceeded && loginResult.tempToken) {
        console.log('Popup: Sessions still exceeded after replacement');
        
        // Fetch updated sessions list with new temp token
        const newSessions = await AuthService.getDevices(loginResult.tempToken);
        console.log('Popup: Fetched new sessions list:', newSessions.length);
        
        useSessionStore.setState({ 
          sessions: newSessions,
          tempToken: loginResult.tempToken
        });
        
        setError('Sessions still exceeded. Please remove another session.');
        setIsReplacing(false);
        return;
      }

      // Case 3: Login failed for other reasons
      console.error('Popup: Login failed after session replacement');
      setError('Login failed after session replacement. Please try logging in again.');
      
      setTimeout(() => {
        reset();
        window.location.href = '/login';
      }, 2000);
      
    } catch (err) {
      console.error('Popup: Session replacement error:', err);
      setError('An error occurred. Please try again.');
    } finally {
      setIsReplacing(false);
    }
  };

  const handleClose = () => {
    if (!isReplacing) {
      console.log('Popup: User closed popup');
      reset();
      
      // If on login page and user cancels, stay on login
      // If in app and user cancels, they can try again later
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
        <h2 className="text-xl font-bold mb-4">Active Sessions Limit Reached</h2>
        <p className="text-gray-600 mb-4">
          You've reached the maximum number of active sessions. Please remove one to continue.
        </p>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        <div className="space-y-2 mb-4 max-h-64 overflow-y-auto">
          {sessions.length === 0 ? (
            <p className="text-gray-500 text-center py-4">No sessions found</p>
          ) : (
            sessions?.deviceList?.map((session:any) => (
              <div
                key={session.deviceID}
                className="border rounded p-3 flex items-center justify-between"
              >
                <div className="flex-1">
                  <p className="font-medium">{session.deviceName}</p>
                  <p className="text-sm text-gray-500">Last active: {session.lastActive}</p>
                  {session.current && (
                    <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded mt-1 inline-block">
                      Current Device
                    </span>
                  )}
                </div>
                <button
                  onClick={() => handleReplaceSession(session.deviceID)}
                  disabled={isReplacing || session.current}
                  className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-sm ml-2"
                >
                  {isReplacing ? 'Removing...' : 'Remove'}
                </button>
              </div>
            ))
          )}
        </div>

        <button
          onClick={handleClose}
          disabled={isReplacing}
          className="w-full px-4 py-2 border border-gray-300 rounded hover:bg-gray-50 disabled:bg-gray-100 disabled:cursor-not-allowed"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}