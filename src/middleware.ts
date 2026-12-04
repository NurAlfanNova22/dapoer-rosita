import { NextResponse, type NextRequest } from "next/server";

// Cookie name harus sama dengan COOKIE_NAME di src/lib/auth.ts.
// Middleware hanya cek keberadaan cookie (verifikasi tanda tangan tetap di halaman admin),
// supaya pengunjung tanpa sesi langsung diarahkan ke /admin/login tanpa menunggu
// cold start serverless + query database.
const COOKIE_NAME = "dr_admin_session";

export function middleware(request: NextRequest) {
  const hasSession = Boolean(request.cookies.get(COOKIE_NAME)?.value);
  if (!hasSession) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin"],
};