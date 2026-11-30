import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { deleteOrder } from "@/lib/db";

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const success = await deleteOrder(params.id);
    if (!success) {
      return NextResponse.json({ error: "Pesanan tidak ditemukan" }, { status: 404 });
    }
    return NextResponse.json({ message: "Pesanan dihapus" });
  } catch (error) {
    console.error("DELETE /api/admin/orders/[id] failed:", error);
    return NextResponse.json(
      { error: "Gagal menghapus pesanan." },
      { status: 500 }
    );
  }
}
