import crypto from "crypto";
import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { updateAdminPassword, updateStoreSettings } from "@/lib/db";
import { hashPassword } from "@/lib/seed";
import type { StoreSettings } from "@/types/menu";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Partial<StoreSettings> & {
      newPassword?: string;
    };

    if (body.newPassword && body.newPassword.trim().length > 0) {
      if (body.newPassword.trim().length < 6) {
        return NextResponse.json(
          { error: "Password baru minimal 6 karakter." },
          { status: 400 }
        );
      }
      const salt = crypto.randomBytes(16).toString("hex");
      await updateAdminPassword(
        admin.username,
        hashPassword(body.newPassword.trim(), salt),
        salt
      );
    }

    const settings = await updateStoreSettings(body);
    return NextResponse.json({ settings });
  } catch (error) {
    console.error("PATCH /api/admin/settings failed:", error);
    return NextResponse.json({ error: "Gagal menyimpan pengaturan." }, { status: 500 });
  }
}
