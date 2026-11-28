import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { createCategory } from "@/lib/db";
import type { Category } from "@/types/menu";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Partial<Category>;
    const name = (body.name || "").trim();
    if (!name) {
      return NextResponse.json({ error: "Nama kategori wajib diisi." }, { status: 400 });
    }

    const created = await createCategory({
      name,
      subtitle: (body.subtitle || "").trim(),
    });

    return NextResponse.json({ category: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/categories failed:", error);
    return NextResponse.json({ error: "Gagal menambah kategori." }, { status: 500 });
  }
}
