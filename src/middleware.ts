import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Middleware for route protection
export function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;

  // Public routes that don't require authentication
  if (path === '/' || path === '/sign-in' || path === '/sign-up') {
    return NextResponse.next();
  }

  // Protected app routes
  if (path.startsWith('/app/')) {
    // In a real implementation, we would check authentication here
    // For now, we'll just allow access for demo purposes
    return NextResponse.next();
  }

  // Default behavior is to allow the request
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.png$).*)'],
};
