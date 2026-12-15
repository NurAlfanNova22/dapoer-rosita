import { NextResponse } from "next/server";
import { createOrder } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const order = await createOrder(body);
    return NextResponse.json({ order });
  } catch (error) {
    console.error("POST /api/orders failed:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan pesanan." },
      { status: 500 }
    );
  }
}
