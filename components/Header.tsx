// components/Header.tsx
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuthStore } from '@/lib/store/auth-store';
import { useSessionStore } from '@/lib/auth/session-manager';
import { AuthService } from '@/lib/auth/auth-service';
import { TokenManagerClient } from '@/lib/auth/token-manager-client';
import type { NavbarData } from '@/lib/api/navbar';
import { ClientApiClient } from '@/lib/api/client';

interface HeaderProps {
  navbarData?: NavbarData;
  needsAuth?: boolean;
  needsSessionManagement?: boolean;
}

export function Header({ navbarData: initialNavbarData, needsAuth, needsSessionManagement }: HeaderProps) {
  const pathname = usePathname();
  const { isAuthenticated, isGuest, logout, checkAuth } = useAuthStore();
  const { setShowSessionsPopup, setSessions, setTempToken } = useSessionStore();
  
  const [navbarData, setNavbarData] = useState<NavbarData | undefined>(initialNavbarData);
  const [isLoadingNavbar, setIsLoadingNavbar] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  // Handle navbar auth issues
  useEffect(() => {
    if (needsSessionManagement) {
      handleNavbarSessionManagement();
    } else if (needsAuth) {
      handleNavbarReauth();
    }
  }, [needsAuth, needsSessionManagement]);

  const handleNavbarSessionManagement = async () => {
    try {
      console.log('Navbar: Handling session management...');
      
      const loginResult = await AuthService.autoLogin();

      if (loginResult.success && loginResult.token) {
        TokenManagerClient.setToken(loginResult.token, false);
        // Reload navbar data
        await loadNavbarData();
        return;
      }

      if (loginResult.sessionsExceeded && loginResult.tempToken) {
        const sessions = await AuthService.getDevices(loginResult.tempToken);
        setSessions(sessions);
        setTempToken(loginResult.tempToken);
        setShowSessionsPopup(true);
      }
    } catch (err) {
      console.error('Navbar session management error:', err);
    }
  };

  const handleNavbarReauth = async () => {
    try {
      const loginResult = await AuthService.autoLogin();

      if (loginResult.success && loginResult.token) {
        TokenManagerClient.setToken(loginResult.token, false);
        await loadNavbarData();
        return;
      }

      if (loginResult.sessionsExceeded && loginResult.tempToken) {
        const sessions = await AuthService.getDevices(loginResult.tempToken);
        setSessions(sessions);
        setTempToken(loginResult.tempToken);
        setShowSessionsPopup(true);
      }
    } catch (err) {
      console.error('Navbar reauth error:', err);
    }
  };

  const loadNavbarData = async () => {
    setIsLoadingNavbar(true);
    try {
      const data = await ClientApiClient.fetch<NavbarData>('/vodaod/navigationbar');
      setNavbarData(data);
    } catch (err: any) {
      console.error('Failed to load navbar:', err);
      if (err.message === 'SESSIONS_EXCEEDED') {
        // Popup will be shown automatically
        return;
      }
    } finally {
      setIsLoadingNavbar(false);
    }
  };

  const handleLogout = async () => {
    await logout();
  };

  const toggleDropdown = (itemId: string) => {
    setOpenDropdown(openDropdown === itemId ? null : itemId);
  };

  return (
    <header className="bg-white shadow-md sticky top-0 z-40">
      <nav className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/home" className="flex items-center space-x-2">
            <span className="text-2xl">🎬</span>
            <span className="text-xl font-bold text-gray-900">Video Player</span>
          </Link>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-1">
            {navbarData?.items?.map((item) => (
              <div key={item.id} className="relative">
                {item.children && item.children.length > 0 ? (
                  // Dropdown Menu
                  <div className="relative">
                    <button
                      onClick={() => toggleDropdown(item.id)}
                      className={`px-4 py-2 rounded-md text-gray-700 hover:bg-gray-100 transition-colors flex items-center space-x-1 ${
                        pathname.startsWith(item.url || '') ? 'bg-blue-50 text-blue-600' : ''
                      }`}
                    >
                      {item.icon && <span className="text-lg">{item.icon}</span>}
                      <span>{item.title}</span>
                      <svg
                        className={`w-4 h-4 transition-transform ${
                          openDropdown === item.id ? 'rotate-180' : ''
                        }`}
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>

                    {/* Dropdown Content */}
                    {openDropdown === item.id && (
                      <div className="absolute top-full left-0 mt-1 w-48 bg-white rounded-md shadow-lg py-1 border border-gray-200">
                        {item.children.map((child) => (
                          <Link
                            key={child.id}
                            href={child.url}
                            className="block px-4 py-2 text-gray-700 hover:bg-gray-100 transition-colors"
                            onClick={() => setOpenDropdown(null)}
                          >
                            {child.title}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  // Regular Link
                  <Link
                    href={item.url || '#'}
                    className={`px-4 py-2 rounded-md text-gray-700 hover:bg-gray-100 transition-colors flex items-center space-x-1 ${
                      pathname === item.url ? 'bg-blue-50 text-blue-600' : ''
                    }`}
                  >
                    {item.icon && <span className="text-lg">{item.icon}</span>}
                    <span>{item.title}</span>
                  </Link>
                )}
              </div>
            ))}
          </div>

          {/* User Actions */}
          <div className="hidden md:flex items-center space-x-4">
            {isAuthenticated ? (
              <>
                {navbarData?.user && (
                  <div className="flex items-center space-x-2">
                    {navbarData.user.avatar ? (
                      <img
                        src={navbarData.user.avatar}
                        alt={navbarData.user.name}
                        className="w-8 h-8 rounded-full"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white font-semibold">
                        {navbarData.user.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <span className="text-sm font-medium text-gray-700">
                      {navbarData.user.name}
                    </span>
                  </div>
                )}
                <button
                  onClick={handleLogout}
                  className="px-4 py-2 bg-red-500 text-white rounded-md hover:bg-red-600 transition-colors"
                >
                  Logout
                </button>
              </>
            ) : !isGuest ? (
              <Link
                href="/login"
                className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors"
              >
                Login
              </Link>
            ) : null}
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="md:hidden p-2 rounded-md text-gray-700 hover:bg-gray-100"
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              {isMobileMenuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden py-4 border-t border-gray-200">
            <div className="space-y-2">
              {navbarData?.items?.map((item) => (
                <div key={item.id}>
                  {item.children && item.children.length > 0 ? (
                    <div>
                      <button
                        onClick={() => toggleDropdown(item.id)}
                        className="w-full text-left px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-md flex items-center justify-between"
                      >
                        <span className="flex items-center space-x-2">
                          {item.icon && <span className="text-lg">{item.icon}</span>}
                          <span>{item.title}</span>
                        </span>
                        <svg
                          className={`w-4 h-4 transition-transform ${
                            openDropdown === item.id ? 'rotate-180' : ''
                          }`}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                      {openDropdown === item.id && (
                        <div className="pl-8 space-y-2 mt-2">
                          {item.children.map((child) => (
                            <Link
                              key={child.id}
                              href={child.url}
                              className="block px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-md"
                              onClick={() => {
                                setIsMobileMenuOpen(false);
                                setOpenDropdown(null);
                              }}
                            >
                              {child.title}
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  ) : (
                    <Link
                      href={item.url || '#'}
                      className="block px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-md"
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      <span className="flex items-center space-x-2">
                        {item.icon && <span className="text-lg">{item.icon}</span>}
                        <span>{item.title}</span>
                      </span>
                    </Link>
                  )}
                </div>
              ))}

              {/* Mobile User Actions */}
              <div className="pt-4 border-t border-gray-200 space-y-2">
                {isAuthenticated ? (
                  <>
                    {navbarData?.user && (
                      <div className="px-4 py-2 flex items-center space-x-2">
                        {navbarData.user.avatar ? (
                          <img
                            src={navbarData.user.avatar}
                            alt={navbarData.user.name}
                            className="w-8 h-8 rounded-full"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white font-semibold">
                            {navbarData.user.name.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <span className="text-sm font-medium text-gray-700">
                          {navbarData.user.name}
                        </span>
                      </div>
                    )}
                    <button
                      onClick={handleLogout}
                      className="w-full px-4 py-2 bg-red-500 text-white rounded-md hover:bg-red-600 transition-colors"
                    >
                      Logout
                    </button>
                  </>
                ) : !isGuest ? (
                  <Link
                    href="/login"
                    className="block w-full px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors text-center"
                    onClick={() => setIsMobileMenuOpen(false)}
                  >
                    Login
                  </Link>
                ) : null}
              </div>
            </div>
          </div>
        )}
      </nav>

      {/* Loading Indicator */}
      {isLoadingNavbar && (
        <div className="h-1 bg-blue-500 animate-pulse"></div>
      )}
    </header>
  );
}