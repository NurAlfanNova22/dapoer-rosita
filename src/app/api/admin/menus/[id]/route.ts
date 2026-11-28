import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { deleteMenu, updateMenu } from "@/lib/db";
import type { MenuItem } from "@/types/menu";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const body = (await request.json()) as Partial<MenuItem>;
    const updated = await updateMenu(id, body);

    if (!updated) {
      return NextResponse.json({ error: "Menu tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({ item: updated });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "INVALID_PRICE") {
        return NextResponse.json({ error: "Harga tidak valid." }, { status: 400 });
      }
      if (error.message === "INVALID_NAME") {
        return NextResponse.json({ error: "Nama menu wajib diisi." }, { status: 400 });
      }
      if (error.message === "CATEGORY_NOT_FOUND") {
        return NextResponse.json({ error: "Kategori tidak ditemukan." }, { status: 400 });
      }
    }
    console.error("PATCH /api/admin/menus/[id] failed:", error);
    return NextResponse.json({ error: "Gagal mengubah menu." }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const removed = await deleteMenu(id);

    if (!removed) {
      return NextResponse.json({ error: "Menu tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/admin/menus/[id] failed:", error);
    return NextResponse.json({ error: "Gagal menghapus menu." }, { status: 500 });
  }
}
