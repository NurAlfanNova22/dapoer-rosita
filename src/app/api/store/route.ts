import { NextResponse } from "next/server";
import { getPublicStoreData } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await getPublicStoreData();
    return NextResponse.json(data);
  } catch (error) {
    console.error("GET /api/store failed:", error);
    return NextResponse.json(
      { error: "Gagal memuat data menu Dapoer Rosita." },
      { status: 500 }
    );
  }
}
