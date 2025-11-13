// components/ClientHomeContent.tsx
'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { ClientApiClient } from '@/lib/api/client';
import { useSessionStore } from '@/lib/auth/session-manager';
import { AuthService } from '@/lib/auth/auth-service';
import { TokenManagerClient } from '@/lib/auth/token-manager-client';

interface Props {
  topData?: any;
  leftData?: any;
  needsReauth?: boolean;
  needsSessionManagement?: boolean;
}

export function ClientHomeContent({
  topData: initialTopData,
  leftData: initialLeftData,
  needsReauth,
  needsSessionManagement
}: Props) {
  const [topData, setTopData] = useState(initialTopData);
  const [leftData, setLeftData] = useState(initialLeftData);
  const [isLoading, setIsLoading] = useState(needsReauth || needsSessionManagement || false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { setShowSessionsPopup, setSessions, setTempToken } = useSessionStore();
  console.log('client topData: ', topData)
  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const [hasMoreContent, setHasMoreContent] = useState(true);
  const [currentPage, setCurrentPage] = useState(0);

  useEffect(() => {
    if (needsSessionManagement) {
      handleSessionManagement();
    } else if (needsReauth) {
      handleReauth();
    }
  }, [needsReauth, needsSessionManagement]);

  // Intersection Observer for infinite scroll (if left data wasn't loaded in SSR)
  useEffect(() => {
    if (!leftData && topData && hasMoreContent) {
      loadLeftData();
    }
  }, [topData, leftData]);

  // Setup intersection observer for loading more content
  useEffect(() => {
    if (!loadMoreRef.current || !hasMoreContent) return;

    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !isLoadingMore && hasMoreContent) {
          loadMoreContent();
        }
      },
      { threshold: 0.1 }
    );

    observerRef.current.observe(loadMoreRef.current);

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [isLoadingMore, hasMoreContent]);

  const loadLeftData = async () => {
    if (isLoadingMore || leftData) return;

    setIsLoadingMore(true);
    try {
      console.log('Loading left section data...');
      const data = await ClientApiClient.fetch('/vodaod/homes/webLanding/1/0/20');
      setLeftData(data);
      setCurrentPage(1);
    } catch (err: any) {
      console.error('Failed to load left data:', err);
      if (err.message === 'SESSIONS_EXCEEDED') {
        // Sessions popup will be shown automatically
        return;
      }
      if (err.message === 'AUTH_REQUIRED') {
        window.location.href = '/login';
        return;
      }
    } finally {
      setIsLoadingMore(false);
    }
  };

  const loadMoreContent = async () => {
    if (isLoadingMore || !hasMoreContent) return;

    setIsLoadingMore(true);
    try {
      const nextPage = currentPage + 1;
      console.log(`Loading more content (page ${nextPage})...`);

      // Load next page - adjust endpoint as needed
      const data = await ClientApiClient.fetch(`/vodaod/homes/webLanding/1/${nextPage * 20}/20`);

      if (data && data.items && data.items.length > 0) {
        // Append new data to existing left data
        setLeftData((prev: any) => ({
          ...data,
          items: [...(prev?.items || []), ...data.items]
        }));
        setCurrentPage(nextPage);
      } else {
        // No more content
        setHasMoreContent(false);
      }
    } catch (err: any) {
      console.error('Failed to load more content:', err);
      if (err.message === 'SESSIONS_EXCEEDED') {
        return;
      }
      if (err.message === 'AUTH_REQUIRED') {
        window.location.href = '/login';
        return;
      }
      setHasMoreContent(false);
    } finally {
      setIsLoadingMore(false);
    }
  };

  const handleSessionManagement = async () => {
    try {
      setIsLoading(true);
      console.log('Client: Handling session management (SSR detected 412)...');

      const loginResult = await AuthService.autoLogin();

      if (loginResult.success && loginResult.token) {
        console.log('Client: Auto-login successful after SSR 412');
        TokenManagerClient.setToken(loginResult.token, false);
        window.location.reload();
        return;
      }

      if (loginResult.sessionsExceeded && loginResult.tempToken) {
        console.log('Client: Sessions exceeded, showing popup...');
        const sessions = await AuthService.getDevices(loginResult.tempToken);
        setSessions(sessions);
        setTempToken(loginResult.tempToken);
        setShowSessionsPopup(true);
      } else {
        console.error('Client: No credentials for auto-login');
        setError('Session expired. Please login again.');
        setTimeout(() => {
          window.location.href = '/login';
        }, 2000);
      }
    } catch (err) {
      setError('Failed to re-authenticate');
      console.error('Session management error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleReauth = async () => {
    try {
      setIsLoading(true);

      const loginResult = await AuthService.autoLogin();

      if (loginResult.success && loginResult.token) {
        TokenManagerClient.setToken(loginResult.token, false);
        window.location.reload();
        return;
      }

      if (loginResult.sessionsExceeded && loginResult.tempToken) {
        const sessions = await AuthService.getDevices(loginResult.tempToken);
        setSessions(sessions);
        setTempToken(loginResult.tempToken);
        setShowSessionsPopup(true);
      } else {
        window.location.href = '/login';
      }
    } catch (err) {
      setError('Failed to re-authenticate');
      console.error('Reauth error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-red-600 mb-4">{error}</p>
        </div>
      </div>
    );
  }

  if (!topData) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-gray-600">No data available</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top Section - Hero/Featured Content */}
      <section className="bg-gradient-to-r from-blue-600 to-purple-600 text-white">
        <div className="container mx-auto px-4 py-12">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            {topData.title || 'Welcome to Video Player'}
          </h1>
          <p className="text-xl mb-8 opacity-90">
            {topData.description || 'Discover amazing content'}
          </p>

          {/* Featured Content Grid */}
          {topData.featured && topData.featured.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-8">
              {topData.featured.map((item: any, index: number) => (
                <div
                  key={index}
                  className="bg-white/10 backdrop-blur-sm rounded-lg overflow-hidden hover:bg-white/20 transition-all cursor-pointer"
                >
                  <div className="aspect-video bg-gray-800/50">
                    {item.thumbnail ? (
                      <img
                        src={item.thumbnail}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="flex items-center justify-center h-full">
                        <span className="text-4xl">🎬</span>
                      </div>
                    )}
                  </div>
                  <div className="p-4">
                    <h3 className="font-semibold text-lg mb-2">{item.title}</h3>
                    <p className="text-sm opacity-75 line-clamp-2">{item.description}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Left Section - Main Content List */}
      <section className="container mx-auto px-4 py-12">
        <h2 className="text-2xl font-bold mb-6">All Videos</h2>

        {leftData ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {leftData.items?.map((item: any, index: number) => (
                <div
                  key={`${item.id}-${index}`}
                  className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-xl transition-shadow cursor-pointer"
                >
                  <div className="aspect-video bg-gray-200">
                    {item.thumbnail ? (
                      <img
                        src={item.thumbnail}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="flex items-center justify-center h-full">
                        <span className="text-5xl">🎥</span>
                      </div>
                    )}
                  </div>
                  <div className="p-4">
                    <h3 className="font-semibold text-lg mb-2 line-clamp-2">
                      {item.title || 'Untitled Video'}
                    </h3>
                    <p className="text-gray-600 text-sm line-clamp-2">
                      {item.description || 'No description available'}
                    </p>
                    {item.duration && (
                      <p className="text-xs text-gray-500 mt-2">{item.duration}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Load More Trigger */}
            {hasMoreContent && (
              <div
                ref={loadMoreRef}
                className="flex items-center justify-center py-8"
              >
                {isLoadingMore ? (
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
                    <p className="text-gray-600 text-sm">Loading more...</p>
                  </div>
                ) : (
                  <div className="h-8"></div>
                )}
              </div>
            )}

            {!hasMoreContent && leftData.items?.length > 0 && (
              <div className="text-center py-8">
                <p className="text-gray-500">No more content to load</p>
              </div>
            )}
          </>
        ) : (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading content...</p>
            </div>
          </div>
        )}
      </section>

      {/* Debug Info - Remove in production */}
      <details className="container mx-auto px-4 pb-8">
        <summary className="cursor-pointer text-sm text-gray-500 hover:text-gray-700">
          Debug Info
        </summary>
        <div className="mt-4 space-y-4">
          <div>
            <h3 className="font-semibold mb-2">Top Section Data:</h3>
            <pre className="bg-gray-100 p-4 rounded overflow-auto text-xs">
              {JSON.stringify(topData, null, 2)}
            </pre>
          </div>
          {leftData && (
            <div>
              <h3 className="font-semibold mb-2">Left Section Data:</h3>
              <pre className="bg-gray-100 p-4 rounded overflow-auto text-xs">
                {JSON.stringify(leftData, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </details>
    </div>
  );
}