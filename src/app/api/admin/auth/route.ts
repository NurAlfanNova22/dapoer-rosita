import { NextResponse } from "next/server";
import {
  clearAdminSessionCookie,
  getAuthenticatedAdmin,
  setAdminSessionCookie,
  verifyAdminCredentials,
} from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }
  return NextResponse.json({ authenticated: true, username: admin.username });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { username?: string; password?: string };
    const username = (body.username || "").trim();
    const password = body.password || "";

    if (!username || !password) {
      return NextResponse.json(
        { error: "Username dan password wajib diisi." },
        { status: 400 }
      );
    }

    const valid = await verifyAdminCredentials(username, password);
    if (!valid) {
      return NextResponse.json(
        { error: "Username atau password salah." },
        { status: 401 }
      );
    }

    const proto = request.headers.get("x-forwarded-proto") || new URL(request.url).protocol.replace(":", "");
    await setAdminSessionCookie(username, proto === "https");
    return NextResponse.json({ authenticated: true, username });
  } catch (error) {
    console.error("POST /api/admin/auth failed:", error);
    return NextResponse.json({ error: "Gagal memproses login." }, { status: 500 });
  }
}

export async function DELETE() {
  await clearAdminSessionCookie();
  return NextResponse.json({ ok: true });
}
