// middleware.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
    const token = request.cookies.get('auth_token')?.value;
    const tokenType = request.cookies.get('token_type')?.value;
    const pathname = request.nextUrl.pathname;

    // Redirect root to /home
    if (pathname === '/') {
        return NextResponse.redirect(new URL('/home', request.url));
    }

    // Public routes that don't require authentication
    const publicRoutes = ['/login', '/register', '/forgot-password', '/home'];
    const isPublicRoute = publicRoutes.some(route => pathname.startsWith(route));

    // If user is on a public route, allow access
    if (isPublicRoute) {
        return NextResponse.next();
    }

    // If no token exists, allow as guest (guest token will be set in layout)
    if (!token) {
        return NextResponse.next();
    }

    // If token exists, allow access
    return NextResponse.next();
}

export const config = {
    matcher: [
        /*
         * Match all request paths except for the ones starting with:
         * - api (API routes)
         * - _next/static (static files)
         * - _next/image (image optimization files)
         * - favicon.ico (favicon file)
         */
        '/((?!api|_next/static|_next/image|favicon.ico).*)',
    ],
};