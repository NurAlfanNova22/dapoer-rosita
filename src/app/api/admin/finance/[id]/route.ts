import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { deleteFinanceEntry, updateFinanceEntry } from "@/lib/db";
import type { FinanceEntry } from "@/types/menu";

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
    const body = (await request.json()) as Partial<Omit<FinanceEntry, "id" | "createdAt">>;

    if (body.amount !== undefined && Number(body.amount) <= 0) {
      return NextResponse.json(
        { error: "Nominal harus lebih dari Rp 0." },
        { status: 400 }
      );
    }

    const updated = await updateFinanceEntry(id, body);
    if (!updated) {
      return NextResponse.json(
        { error: "Catatan transaksi tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({ entry: updated });
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "INVALID_AMOUNT") {
        return NextResponse.json({ error: "Nominal tidak valid." }, { status: 400 });
      }
      if (error.message === "INVALID_CATEGORY") {
        return NextResponse.json({ error: "Kategori wajib diisi." }, { status: 400 });
      }
      if (error.message === "INVALID_DATE") {
        return NextResponse.json({ error: "Format tanggal tidak valid." }, { status: 400 });
      }
    }
    console.error("PATCH /api/admin/finance/[id] failed:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui transaksi." },
      { status: 500 }
    );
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
    const removed = await deleteFinanceEntry(id);
    if (!removed) {
      return NextResponse.json(
        { error: "Catatan transaksi tidak ditemukan." },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/admin/finance/[id] failed:", error);
    return NextResponse.json(
      { error: "Gagal menghapus transaksi." },
      { status: 500 }
    );
  }
}
