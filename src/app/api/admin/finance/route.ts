import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { createFinanceEntry, listFinanceEntries } from "@/lib/db";
import type { FinancePaymentMethod, FinanceType } from "@/types/menu";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const entries = await listFinanceEntries();
    return NextResponse.json({ entries });
  } catch (error) {
    console.error("GET /api/admin/finance failed:", error);
    return NextResponse.json(
      { error: "Gagal memuat catatan keuangan." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      entryDate?: string;
      type?: FinanceType;
      category?: string;
      paymentMethod?: FinancePaymentMethod;
      amount?: number;
      description?: string;
    };

    const entryDate = (body.entryDate || "").trim();
    const type: FinanceType = body.type === "expense" ? "expense" : "income";
    const category = (body.category || "").trim();
    const paymentMethod: FinancePaymentMethod =
      body.paymentMethod === "QRIS" || body.paymentMethod === "Transfer"
        ? body.paymentMethod
        : "Cash";
    const amount = Math.round(Number(body.amount));
    const description = (body.description || "").trim();

    if (!/^\d{4}-\d{2}-\d{2}$/.test(entryDate)) {
      return NextResponse.json(
        { error: "Tanggal transaksi tidak valid." },
        { status: 400 }
      );
    }
    if (!category) {
      return NextResponse.json(
        { error: "Kategori transaksi wajib diisi." },
        { status: 400 }
      );
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json(
        { error: "Nominal harus lebih dari Rp 0." },
        { status: 400 }
      );
    }

    const entry = await createFinanceEntry({
      entryDate,
      type,
      category,
      paymentMethod,
      amount,
      description,
    });

    return NextResponse.json({ entry }, { status: 201 });
  } catch (error) {
    console.error("POST /api/admin/finance failed:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan transaksi keuangan." },
      { status: 500 }
    );
  }
}
