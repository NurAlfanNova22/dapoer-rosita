import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { createMenu, getPublicStoreData } from "@/lib/db";
import type { MenuItem } from "@/types/menu";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const data = await getPublicStoreData();
  return NextResponse.json(data);
}

export async function POST(request: Request) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Partial<MenuItem>;
    const name = (body.name || "").trim();
    const categoryId = (body.categoryId || "").trim();
    const price = Number(body.price);

    if (!name) {
      return NextResponse.json({ error: "Nama menu wajib diisi." }, { status: 400 });
    }
    if (!categoryId) {
      return NextResponse.json({ error: "Kategori wajib dipilih." }, { status: 400 });
    }
    if (!Number.isFinite(price) || price < 0) {
      return NextResponse.json({ error: "Harga tidak valid." }, { status: 400 });
    }

    const variants = Array.isArray(body.variants)
      ? body.variants.map((v) => String(v).trim()).filter(Boolean)
      : [];

    const created = await createMenu({
      categoryId,
      name,
      description: (body.description || "").trim(),
      price: Math.round(price),
      imageUrl: body.imageUrl ? String(body.imageUrl).trim() : null,
      variantLabel: (body.variantLabel || "").trim() || (variants.length > 0 ? "Pilihan" : ""),
      variants,
      isAvailable: body.isAvailable !== false,
      isFeatured: Boolean(body.isFeatured),
    });

    return NextResponse.json({ item: created }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "CATEGORY_NOT_FOUND") {
      return NextResponse.json({ error: "Kategori tidak ditemukan." }, { status: 400 });
    }
    console.error("POST /api/admin/menus failed:", error);
    return NextResponse.json({ error: "Gagal menambahkan menu." }, { status: 500 });
  }
}
