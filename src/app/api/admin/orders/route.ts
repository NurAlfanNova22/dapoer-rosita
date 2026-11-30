import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { listOrders } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const orders = await listOrders();
    return NextResponse.json({ orders });
  } catch (error) {
    console.error("GET /api/admin/orders failed:", error);
    return NextResponse.json(
      { error: "Gagal memuat riwayat pesanan." },
      { status: 500 }
    );
  }
}
