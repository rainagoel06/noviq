import { NextResponse } from 'next/server';
// Fast gate: full signature verification happens server-side in app/dashboard/layout.js and every API route.
export function middleware(req) {
  if (!req.cookies.get('noviq_session')) return NextResponse.redirect(new URL('/auth', req.url));
  return NextResponse.next();
}
export const config = { matcher: ['/dashboard/:path*'] };
