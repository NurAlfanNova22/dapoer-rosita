import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { deleteCategory, moveCategory, updateCategory } from "@/lib/db";
import type { Category } from "@/types/menu";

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
    const body = (await request.json()) as Partial<Category> & { move?: "up" | "down" };

    const result =
      body.move === "up" || body.move === "down"
        ? await moveCategory(id, body.move)
        : await updateCategory(id, {
            name: body.name,
            subtitle: body.subtitle,
          });

    if (!result) {
      return NextResponse.json({ error: "Kategori tidak ditemukan." }, { status: 404 });
    }

    return NextResponse.json({ category: result });
  } catch (error) {
    if (error instanceof Error && error.message === "INVALID_NAME") {
      return NextResponse.json({ error: "Nama kategori tidak boleh kosong." }, { status: 400 });
    }
    console.error("PATCH /api/admin/categories/[id] failed:", error);
    return NextResponse.json({ error: "Gagal mengubah kategori." }, { status: 500 });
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
    const outcome = await deleteCategory(id);

    if (outcome === "NOT_FOUND") {
      return NextResponse.json({ error: "Kategori tidak ditemukan." }, { status: 404 });
    }
    if (outcome.startsWith("IN_USE:")) {
      const count = outcome.split(":")[1];
      return NextResponse.json(
        { error: `Kategori masih dipakai oleh ${count} menu. Pindahkan atau hapus menunya terlebih dahulu.` },
        { status: 400 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/admin/categories/[id] failed:", error);
    return NextResponse.json({ error: "Gagal menghapus kategori." }, { status: 500 });
  }
}
